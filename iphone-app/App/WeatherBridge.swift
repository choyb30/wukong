import Foundation
import WebKit
import CoreLocation

// Free native CoreLocation + CLGeocoder helper for the iPhone app build.
// Weather data itself is fetched via free Open-Meteo in JS (no paid WeatherKit capability required).
@available(iOS 16.0, *)
final class WeatherBridge: NSObject, WKScriptMessageHandlerWithReply, CLLocationManagerDelegate {
    private let manager = CLLocationManager()
    private var locationContinuation: CheckedContinuation<CLLocation, Error>?
    private var authContinuation: CheckedContinuation<CLAuthorizationStatus, Never>?

    override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyKilometer
    }

    @MainActor static func install(on view: WKWebView) {
        view.configuration.userContentController.addScriptMessageHandler(
            WeatherBridge(),
            contentWorld: .page,
            name: "vowWeather"
        )
    }

    private func ensureAuthorized() async -> CLAuthorizationStatus {
        let current = manager.authorizationStatus
        if current != .notDetermined { return current }
        return await withCheckedContinuation { cont in
            self.authContinuation = cont
            self.manager.requestWhenInUseAuthorization()
        }
    }

    private func requestOneLocation(exact: Bool = false) async throws -> CLLocation {
        // One request at a time, or the first caller would wait forever.
        guard locationContinuation == nil, authContinuation == nil else {
            throw NSError(domain: "WeatherBridge", code: 3, userInfo: [NSLocalizedDescriptionKey: "Busy"])
        }
        let status = await ensureAuthorized()
        guard status == .authorizedWhenInUse || status == .authorizedAlways else {
            throw NSError(domain: "WeatherBridge", code: 1, userInfo: [NSLocalizedDescriptionKey: "Location permission denied"])
        }
        return try await withCheckedThrowingContinuation { cont in
            self.locationContinuation = cont
            self.manager.desiredAccuracy = exact ? kCLLocationAccuracyNearestTenMeters : kCLLocationAccuracyKilometer
            self.manager.requestLocation()
        }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        let status = manager.authorizationStatus
        if status != .notDetermined, let cont = authContinuation {
            authContinuation = nil
            cont.resume(returning: status)
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let cont = locationContinuation else { return }
        locationContinuation = nil
        if let loc = locations.last {
            cont.resume(returning: loc)
        } else {
            cont.resume(throwing: NSError(domain: "WeatherBridge", code: 2, userInfo: [NSLocalizedDescriptionKey: "No location returned"]))
        }
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        guard let cont = locationContinuation else { return }
        locationContinuation = nil
        cont.resume(throwing: error)
    }

    @MainActor func userContentController(
        _ controller: WKUserContentController,
        didReceive message: WKScriptMessage,
        replyHandler: @escaping (Any?, String?) -> Void
    ) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame,
              origin.protocol == "capacitor",
              origin.host == "localhost",
              let body = message.body as? [String: Any],
              let action = body["action"] as? String else {
            replyHandler(nil, "Local app only")
            return
        }

        if action == "locate" {
            let exact = body["exact"] as? Bool ?? false
            Task { @MainActor in
                do {
                    let loc = try await self.requestOneLocation(exact: exact)
                    let lat = loc.coordinate.latitude
                    let lon = loc.coordinate.longitude
                    // My gym (my-gym.js) needs how exact the reading is, and no place name: nothing is looked up online.
                    if exact {
                        replyHandler(["lat": lat, "lon": lon, "accuracy": loc.horizontalAccuracy], nil)
                        return
                    }
                    var placeName = "My area"
                    if let marks = try? await CLGeocoder().reverseGeocodeLocation(loc), let first = marks.first {
                        let parts = [first.locality, first.administrativeArea, first.country].compactMap { $0 }.filter { !$0.isEmpty }
                        if !parts.isEmpty { placeName = parts.joined(separator: ", ") }
                    }
                    replyHandler(["name": placeName, "lat": lat, "lon": lon], nil)
                } catch {
                    replyHandler(nil, error.localizedDescription)
                }
            }
            return
        }

        if action == "search" {
            guard let query = (body["query"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines),
                  !query.isEmpty else {
                replyHandler([], nil)
                return
            }
            Task { @MainActor in
                do {
                    let marks = try await CLGeocoder().geocodeAddressString(query)
                    let places: [[String: Any]] = marks.prefix(4).compactMap { m in
                        guard let coord = m.location?.coordinate else { return nil }
                        let parts = [m.locality ?? m.name, m.administrativeArea, m.country]
                            .compactMap { $0 }
                            .filter { !$0.isEmpty }
                        var unique = [String]()
                        for p in parts where !unique.contains(p) { unique.append(p) }
                        return [
                            "name": unique.isEmpty ? query : unique.joined(separator: ", "),
                            "lat": coord.latitude,
                            "lon": coord.longitude
                        ]
                    }
                    replyHandler(places, nil)
                } catch {
                    replyHandler([], nil)
                }
            }
            return
        }

        replyHandler(nil, "Unknown location action")
    }
}
