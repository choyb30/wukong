import Foundation
import WebKit
import CoreMotion
import UIKit

// Native CoreMotion bridge for Living 3D Parallax Backgrounds, shifting golden scroll light,
// Focus Mode face-down auto-start, and CMAltimeter real-world climbing mist.
// Requires ZERO paid entitlements (100% free Apple Developer account).
@available(iOS 16.0, *)
final class MotionBridge: NSObject, WKScriptMessageHandler {
    private let manager = CMMotionManager()
    private let altimeter = CMAltimeter()
    private weak var webView: WKWebView?
    private var enabled = true
    private var running = false
    private var altimeterRunning = false
    private var observers: [NSObjectProtocol] = []

    // Smoothed gravity-relative baseline so holding the phone at any comfortable angle feels centered
    private var baseGX: Double?
    private var baseGY: Double?
    private var smoothX: Double = 0
    private var smoothY: Double = 0
    private var lastPush: TimeInterval = 0

    // Face-down steady-hold detector (gravity.z > 0.85 for 1.15s triggers once until picked back up)
    private var faceDownSince: TimeInterval?
    private var faceDownFired = false

    // CMAltimeter smooth elevation climb detector (real stairs / uphill detection)
    private var smoothAlt: Double?
    private var pendingClimbM: Double = 0
    private var lastClimbTrigger: TimeInterval = 0
    private var lastClimbSample: TimeInterval = 0
    private static let climbDayKey = "wv.altimeter.day"
    private static let climbMetersKey = "wv.altimeter.meters"

    @MainActor static func install(on view: WKWebView) {
        let bridge = MotionBridge()
        bridge.webView = view
        view.configuration.userContentController.add(bridge, name: "vowMotion")
        bridge.installLifecycleObservers()
        if !UIAccessibility.isReduceMotionEnabled {
            bridge.startIfAllowed()
        }
    }

    private func installLifecycleObservers() {
        let nc = NotificationCenter.default
        observers.append(
            nc.addObserver(forName: UIApplication.willResignActiveNotification, object: nil, queue: .main) { [weak self] _ in
                self?.stopUpdates()
            }
        )
        observers.append(
            nc.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
                self?.resetBaseline()
                self?.startIfAllowed()
            }
        )
        observers.append(
            nc.addObserver(forName: UIAccessibility.reduceMotionStatusDidChangeNotification, object: nil, queue: .main) { [weak self] _ in
                if UIAccessibility.isReduceMotionEnabled {
                    self?.stopUpdates()
                } else {
                    self?.startIfAllowed()
                }
            }
        )
    }

    private func resetBaseline() {
        baseGX = nil
        baseGY = nil
        smoothX = 0
        smoothY = 0
        faceDownSince = nil
    }

    private func startIfAllowed() {
        guard enabled, !UIAccessibility.isReduceMotionEnabled,
              UIApplication.shared.applicationState == .active else { return }

        if !running, manager.isDeviceMotionAvailable {
            running = true
            manager.deviceMotionUpdateInterval = 1.0 / 45.0
            manager.startDeviceMotionUpdates(to: .main) { [weak self] motion, _ in
                guard let self, let motion else { return }
                self.handle(motion)
            }
        }
        startAltimeterIfAllowed()
    }

    private func startAltimeterIfAllowed() {
        guard enabled, !altimeterRunning, !UIAccessibility.isReduceMotionEnabled,
              UIApplication.shared.applicationState == .active,
              CMAltimeter.isRelativeAltitudeAvailable() else { return }

        let auth = CMAltimeter.authorizationStatus()
        guard auth != .denied && auth != .restricted else { return }

        altimeterRunning = true
        smoothAlt = nil
        pendingClimbM = 0
        lastClimbSample = CACurrentMediaTime()
        pushAltitudeState(gainM: 0, climbing: false, pressureKpa: nil)

        altimeter.startRelativeAltitudeUpdates(to: .main) { [weak self] data, error in
            guard let self else { return }
            if error != nil {
                self.stopAltimeter()
                return
            }
            guard let data else { return }
            self.handleAltitude(data)
        }
    }

    private func stopAltimeter() {
        guard altimeterRunning else { return }
        altimeterRunning = false
        altimeter.stopRelativeAltitudeUpdates()
        smoothAlt = nil
        pendingClimbM = 0
    }

    private func stopUpdates() {
        if running {
            running = false
            manager.stopDeviceMotionUpdates()
            faceDownSince = nil
        }
        stopAltimeter()
    }

    private func currentDayStamp() -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: Date())
    }

    private func loadTodayClimbMeters() -> Double {
        let ud = UserDefaults.standard
        let today = currentDayStamp()
        if ud.string(forKey: Self.climbDayKey) != today {
            ud.set(today, forKey: Self.climbDayKey)
            ud.set(0.0, forKey: Self.climbMetersKey)
            return 0
        }
        return max(0, ud.double(forKey: Self.climbMetersKey))
    }

    private func addTodayClimbMeters(_ meters: Double) -> Double {
        let ud = UserDefaults.standard
        let next = loadTodayClimbMeters() + max(0, meters)
        ud.set(currentDayStamp(), forKey: Self.climbDayKey)
        ud.set(next, forKey: Self.climbMetersKey)
        return next
    }

    private func handleAltitude(_ data: CMAltitudeData) {
        let rawAlt = data.relativeAltitude.doubleValue
        let pressure = data.pressure.doubleValue
        let now = CACurrentMediaTime()

        guard let prev = smoothAlt else {
            smoothAlt = rawAlt
            lastClimbSample = now
            return
        }

        // Smooth barometric jitter (~0.1m sensor noise)
        let next = prev * 0.72 + rawAlt * 0.28
        let delta = next - prev
        smoothAlt = next

        // Reset stale partial climb after 45s of flat rest
        if now - lastClimbSample > 45 {
            pendingClimbM = 0
        }
        lastClimbSample = now

        // Reject sudden door-slam / elevator pressure spikes (>3.5m in one sample)
        if abs(delta) > 3.5 { return }

        if delta > 0.04 {
            pendingClimbM += delta
        } else if delta < -0.18 {
            pendingClimbM = max(0, pendingClimbM + delta * 0.65)
        }

        // ~2.4m ≈ one flight of stairs or noticeable uphill stretch
        if pendingClimbM >= 2.4 && (now - lastClimbTrigger) >= 2.5 {
            let gain = pendingClimbM
            pendingClimbM = 0
            lastClimbTrigger = now
            _ = addTodayClimbMeters(gain)
            pushAltitudeState(gainM: gain, climbing: true, pressureKpa: pressure)
        }
    }

    private func pushAltitudeState(gainM: Double, climbing: Bool, pressureKpa: Double?) {
        let todayM = loadTodayClimbMeters()
        let gainStr = String(format: "%.1f", gainM)
        let todayStr = String(format: "%.1f", todayM)
        let pStr = pressureKpa.map { String(format: "%.2f", $0) } ?? "null"
        let flag = climbing ? "true" : "false"
        let js = "window.dispatchEvent(new CustomEvent('wv:altitude',{detail:{gainM:\(gainStr),todayM:\(todayStr),climbing:\(flag),pressureKpa:\(pStr)}}))"
        webView?.evaluateJavaScript(js, completionHandler: nil)
    }

    private func handle(_ motion: CMDeviceMotion) {
        let g = motion.gravity
        let now = CACurrentMediaTime()

        // 1. Face-down detection (iPhone screen facing straight down: gravity.z approaches +1.0)
        if g.z > 0.85 && abs(g.x) < 0.35 && abs(g.y) < 0.35 {
            if faceDownSince == nil { faceDownSince = now }
            if !faceDownFired, let since = faceDownSince, (now - since) >= 1.15 {
                faceDownFired = true
                dispatchFaceDown(true)
            }
        } else if g.z < 0.65 {
            faceDownSince = nil
            if faceDownFired {
                faceDownFired = false
                dispatchFaceDown(false)
            }
        }

        // 2. Adaptive-center tilt in [-1, 1] using gravity vector (no gimbal lock at any holding angle!)
        let gx = g.x
        let gy = g.y
        if baseGX == nil || baseGY == nil {
            baseGX = gx
            baseGY = gy
        } else {
            // Very gently drift baseline toward resting posture so lying down or sitting upright both feel centered
            baseGX = baseGX! * 0.992 + gx * 0.008
            baseGY = baseGY! * 0.992 + gy * 0.008
        }

        // ~0.28g (~16 degrees tilt) reaches full [-1, 1] parallax travel
        let rawX = max(-1.0, min(1.0, (gx - baseGX!) / 0.28))
        let rawY = max(-1.0, min(1.0, -(gy - baseGY!) / 0.28))

        // Low-pass filter for buttery storybook feel
        smoothX = smoothX * 0.80 + rawX * 0.20
        smoothY = smoothY * 0.80 + rawY * 0.20

        // Throttle JS bridge pushes to ~30fps
        if now - lastPush < 0.032 { return }
        lastPush = now
        let xStr = String(format: "%.3f", smoothX)
        let yStr = String(format: "%.3f", smoothY)
        webView?.evaluateJavaScript("window.__wvApplyMotion&&window.__wvApplyMotion(\(xStr),\(yStr))", completionHandler: nil)
    }

    private func dispatchFaceDown(_ isDown: Bool) {
        let flag = isDown ? "true" : "false"
        webView?.evaluateJavaScript(
            "window.dispatchEvent(new CustomEvent('wv:facedown',{detail:{faceDown:\(flag)}}))",
            completionHandler: nil
        )
    }

    @MainActor func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame,
              origin.protocol == "capacitor",
              origin.host == "localhost",
              let action = message.body as? String else { return }

        switch action {
        case "start":
            enabled = true
            startIfAllowed()
        case "stop":
            enabled = false
            stopUpdates()
            webView?.evaluateJavaScript("window.__wvApplyMotion&&window.__wvApplyMotion(0,0)", completionHandler: nil)
        case "recenter":
            resetBaseline()
        case "altitudeSync":
            pushAltitudeState(gainM: 0, climbing: false, pressureKpa: nil)
        default:
            break
        }
    }

    deinit {
        manager.stopDeviceMotionUpdates()
        altimeter.stopRelativeAltitudeUpdates()
        for o in observers { NotificationCenter.default.removeObserver(o) }
    }
}
