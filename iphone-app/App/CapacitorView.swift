import SwiftUI
import UIKit
import WebKit
import Capacitor


// Vow tactile feedback. UIKit honours the phone's system haptic settings.
@MainActor private final class VowTaps: NSObject, WKScriptMessageHandler {
    private var last = Date.distantPast
    private var sequence = 0
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, origin.protocol == "capacitor", origin.host == "localhost",
              let body = message.body as? [String:Any], let cue = body["cue"] as? String else { return }
        if cue == "stop" { sequence += 1; return }
        guard let amount = body["strength"] as? NSNumber,
              Date().timeIntervalSince(last) >= 0.08 else { return }
        let strength = CGFloat(min(1.0, max(0,amount.doubleValue)))
        let beats: [(Double, CGFloat, UIImpactFeedbackGenerator.FeedbackStyle)]
        switch cue {
        case "stamp": beats = [(0,0.8,.rigid)]
        case "dodge": beats = [(0,0.6,.light),(0.085,0.9,.light)]
        case "slam": beats = [(0,1,.heavy)]
        case "band": beats = [(0,0.4,.soft),(0.14,0.7,.medium),(0.26,1,.rigid)]
        case "relief": beats = [(0,0.8,.medium),(0.14,0.45,.soft)]
        default: return
        }
        last = Date()
        sequence += 1
        let ticket = sequence
        for (delay,weight,style) in beats {
            DispatchQueue.main.asyncAfter(deadline: .now()+delay) { [weak self] in
                guard self?.sequence == ticket, UIApplication.shared.applicationState == .active else { return }
                UIImpactFeedbackGenerator(style:style).impactOccurred(intensity:strength*weight)
            }
        }
    }
}

// Told by upright.js in the game: 'game' while playing, 'home' everywhere else. Only the game may be sideways.
@MainActor private final class ScreenTurn: NSObject, WKScriptMessageHandler {
    weak var page: GameViewController?
    init(_ page: GameViewController) { self.page = page }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, origin.protocol == "capacitor", origin.host == "localhost",
              let place = message.body as? String else { return }
        page?.playing = place == "game"
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        GameViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// No media player on the Dynamic Island or lock screen after leaving the game (Hayden, 2026-12-31).
/// The page only hears that it is hidden while iOS is already freezing it, so its own switch (sound-rest.js) sometimes
/// comes too late. Suspending the web view's media also makes WebKit give up its place as the phone's media player.
/// It happens as he starts to leave, so the game is also quiet while Control Centre or notifications are open.
@MainActor private final class LeaveQuietly {
    private let secondsToFinish = 2.0   // iOS keeps the app awake this long, so that the player is really gone
    private weak var view: WKWebView?
    private var quiet = false
    private var task = UIBackgroundTaskIdentifier.invalid
    private var watching: [NSObjectProtocol] = []

    init(_ view: WKWebView) {
        self.view = view
        for (name, on) in [(UIApplication.willResignActiveNotification, true),
                           (UIApplication.didEnterBackgroundNotification, true),
                           (UIApplication.didBecomeActiveNotification, false)] {
            watching.append(NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
                MainActor.assumeIsolated { self?.set(on) }
            })
        }
    }

    private func set(_ on: Bool) {
        guard on != quiet, let view else { return }
        quiet = on
        view.setAllMediaPlaybackSuspended(on, completionHandler: nil)
        release()
        guard on else { return }
        task = UIApplication.shared.beginBackgroundTask(withName: "Leave quietly") { [weak self] in
            MainActor.assumeIsolated { self?.release() }
        }
        let mine = task
        DispatchQueue.main.asyncAfter(deadline: .now() + secondsToFinish) { [weak self] in
            if self?.task == mine { self?.release() }
        }
    }

    private func release() {
        guard task != .invalid else { return }
        let old = task
        task = .invalid
        UIApplication.shared.endBackgroundTask(old)
    }
}

class GameViewController: CAPBridgeViewController {
    private var leaveQuietly: LeaveQuietly?

    /// Upright until the game says that he is playing. AppDelegate passes this on to iOS.
    var playing = false {
        didSet {
            guard playing != oldValue else { return }
            turn()
        }
    }

    /// iOS only looks again when the phone is moved, so a phone that is already held another way is turned here.
    private func turn() {
        setNeedsUpdateOfSupportedInterfaceOrientations()
        view.window?.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations()
        guard UIDevice.current.userInterfaceIdiom == .phone else { return }
        DispatchQueue.main.async { [weak self] in
            guard let self, let scene = self.view.window?.windowScene else { return }
            var way = UIInterfaceOrientationMask.portrait
            if self.playing {
                switch UIDevice.current.orientation {
                case .landscapeLeft: way = .landscapeRight   // the phone turned left shows the screen turned right
                case .landscapeRight: way = .landscapeLeft
                default: return
                }
            }
            scene.requestGeometryUpdate(.iOS(interfaceOrientations: way))
        }
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        turn()   // opened with the phone held sideways
    }

    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        guard UIDevice.current.userInterfaceIdiom == .phone else { return super.supportedInterfaceOrientations }
        return playing ? .allButUpsideDown : .portrait
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(BackupPlugin())
        if let view = self.webView {
            leaveQuietly = LeaveQuietly(view)
            view.configuration.userContentController.add(ScreenTurn(self), name: "vowTurn")
            if #available(iOS 16.0, *) {
                HealthBridge.install(on: view)
                WeatherBridge.install(on: view)
                MotionBridge.install(on: view)
                view.configuration.userContentController.add(VowTaps(), name: "vowTaps")
                if let url = Bundle.main.url(forResource: "health", withExtension: "js"),
                   let js = try? String(contentsOf: url, encoding: .utf8) {
                    view.configuration.userContentController.addUserScript(
                        WKUserScript(source: js, injectionTime: .atDocumentEnd, forMainFrameOnly: true)
                    )
                }
            }
            if #available(iOS 17.0, *) {
                CompanionBridge.install(view)
            }
        }
    }
}


/// Opens the iPhone share sheet with the backup file. A web page inside an app
/// can't save a download by itself. Called from app-shell.js.
@objc(BackupPlugin)
class BackupPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "BackupPlugin"
    let jsName = "Backup"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "share", returnType: CAPPluginReturnPromise)
    ]

    @objc func share(_ call: CAPPluginCall) {
        guard let name = call.getString("name"), let text = call.getString("text") else {
            call.reject("Nothing to back up")
            return
        }
        let file = FileManager.default.temporaryDirectory
            .appendingPathComponent((name as NSString).lastPathComponent)
        do {
            try text.write(to: file, atomically: true, encoding: .utf8)
        } catch {
            call.reject("Could not write the backup file")
            return
        }
        DispatchQueue.main.async { [weak self] in
            guard let page = self?.bridge?.viewController, let view = page.view else {
                call.reject("No screen to show the share sheet on")
                return
            }
            let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            // iPad shows the sheet as a bubble and crashes without a place to point it.
            sheet.popoverPresentationController?.sourceView = view
            sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            page.present(sheet, animated: true) { call.resolve() }
        }
    }
}
