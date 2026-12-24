import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        GameViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(BackupPlugin())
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
