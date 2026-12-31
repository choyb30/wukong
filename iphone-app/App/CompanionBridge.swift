import Foundation
import WebKit
import WidgetKit
import ActivityKit

@available(iOS 17.0, *)
@MainActor
final class CompanionBridge: NSObject, WKScriptMessageHandlerWithReply {
    static func install(_ view:WKWebView) {
        guard let url = Bundle.main.url(forResource:"companion",withExtension:"js"),
              let source = try? String(contentsOf:url,encoding:.utf8) else { return }
        // ROAD_ALERTS_V1
        RoadAlerts.shared.start()
        QuietVow.shared.attach(view)
        let c = view.configuration.userContentController
        c.addScriptMessageHandler(CompanionBridge(),contentWorld:.page,name:"vowCompanion")
        c.addUserScript(WKUserScript(source:source,injectionTime:.atDocumentEnd,forMainFrameOnly:true))
    }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?,String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame,origin.protocol=="capacitor",origin.host=="localhost",
              let body = message.body as? [String:Any],let action=body["action"] as? String else {
            replyHandler(nil,"Invalid origin"); return
        }
        if action == "roadNotice" {
            RoadAlerts.shared.handle(body,replyHandler)
            return
        }
        if action == "quiet" { QuietVow.shared.handle(body,replyHandler); return }
        if action=="share" {
            guard let prefs=PilgrimState.shared else { replyHandler([],nil); return }
            guard let raw=try? JSONSerialization.data(withJSONObject:body),
                  let s=try? JSONDecoder().decode(PilgrimState.self,from:raw),s.day==PilgrimState.today else {
                replyHandler(nil,"Day changed"); return
            }
            var pending=[String]()
            for v in s.vows {
                let k=s.marker(v.id)
                if prefs.string(forKey:k)==v.title {
                    if v.done { prefs.removeObject(forKey:k) } else { pending.append(v.id) }
                }
            }
            for k in prefs.dictionaryRepresentation().keys where k.hasPrefix("pilgrim.check.") && !k.hasPrefix("pilgrim.check."+s.day+".") {
                prefs.removeObject(forKey:k)
            }
            let enc=JSONEncoder()
            enc.outputFormatting = .sortedKeys
            if let data=try? enc.encode(s),data != prefs.data(forKey:"pilgrim.snapshot") {
                prefs.set(data,forKey:"pilgrim.snapshot")
                WidgetCenter.shared.reloadTimelines(ofKind:"MountainVows")
            }
            replyHandler(pending,nil); return
        }
        // WV_QUIET_1 owns Activity<MountainFocus>; ignore legacy timer polls so they never end or hijack it.
        if action == "status" { replyHandler(0.0, nil); return }
        Task { @MainActor in
            let requestedAt = Date()
            for a in Activity<MountainFocus>.activities {
                if action=="stop" || a.content.state.end <= Date() {
                    await a.end(nil,dismissalPolicy:.immediate)
                } else { replyHandler(a.content.state.end.timeIntervalSince1970,nil); return }
            }
            guard action=="start" else {
                replyHandler(action == "stop" ? -requestedAt.timeIntervalSince1970 : 0.0,nil)
                return
            }
            let minutes = body["minutes"] as? Int ?? 25
            guard (5...120).contains(minutes) else { replyHandler(nil,"Invalid duration"); return }
            guard ActivityAuthorizationInfo().areActivitiesEnabled else { replyHandler(nil,"Enable Live Activities in iPhone Settings"); return }
            let start=Date(), end=start.addingTimeInterval(Double(minutes * 60))
            let attrs=MountainFocus(hero:body["hero"] as? String ?? "awakening",title:"Mountain focus")
            do {
                _ = try Activity.request(attributes:attrs,content:ActivityContent(state:.init(start:start,end:end),staleDate:end),pushType:nil)
                replyHandler(end.timeIntervalSince1970,nil)
            } catch { replyHandler(nil,error.localizedDescription) }
        }
    }
}


@preconcurrency import UserNotifications
@preconcurrency import HealthKit
import UIKit

@available(iOS 17.0, *)
@MainActor final class RoadAlerts: NSObject, UNUserNotificationCenterDelegate {
    static let shared = RoadAlerts()
    private let center = UNUserNotificationCenter.current()
    private let prefs = UserDefaults.standard
    private let store = HKHealthStore()
    private var observer: HKObserverQuery?
    private var background = false
    private let prefix = "spirit.road."
    private let milestones = [1000,5000,10000,25000,50000,100000]
    private let places = ["Pine Gate","Reed Crossing","Peach Hollow","Shrine of Rain","Cloud Stair","Eastern Sea"]
    private let titles = ["The Spirit Road","Bamboo Ambush","Lantern at the Shrine","Mist-Sealed Hollow","Watcher in the Clouds"]
    private let lines = ["A discovery awaits on the mountain.","A mountain spirit blocks your path.","A stranger tends the shrine lantern.","A sealed chest lies beneath the roots.","A watcher stirs above the mountain."]
    private var options: [Bool] {
        get {
            if let a = prefs.array(forKey:prefix+"settings") as? [Bool], a.count == 7 { return a }
            return [false,true,true,true,true,true,true]
        }
        set { prefs.set(newValue,forKey:prefix+"settings") }
    }
    private var health: Bool { prefs.bool(forKey:"vow.health.enabled") }
    private var enabled: Bool { options[0] && health }
    func start() {
        center.delegate = self
        watch()
    }
    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner,.list,.sound])
    }
    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void) {
        if response.actionIdentifier == UNNotificationDefaultActionIdentifier,
           response.notification.request.identifier.hasPrefix("spirit.road.") {
            UserDefaults.standard.set(response.notification.request.content.userInfo["at"] as? Int ?? -1,forKey:"spirit.road.open")
        }
        completionHandler()
    }
    func handle(_ body:[String:Any], _ reply:@escaping (Any?,String?)->Void) {
        let op = body["op"] as? String
        if op == "route" { reply(prefs.integer(forKey:prefix+"open"),nil); return }
        if op == "ack" {
            if let at = body["at"] as? Int, at == prefs.integer(forKey:prefix+"open") { prefs.removeObject(forKey:prefix+"open") }
            reply(true,nil); return
        }
        Task { @MainActor in
            var note = ""
            do {
                if op == "set", var a = body["options"] as? [Bool], a.count == 7 {
                    if a[0] {
                        a[0] = try await center.requestAuthorization(options:[.alert,.sound])
                        if !a[0] { note = "Allow notifications in iPhone Settings for this app." }
                    }
                    options = a
                    center.removePendingNotificationRequests(withIdentifiers:[prefix+"morning",prefix+"test"])
                    if !a[0] {
                        let ids = await center.deliveredNotifications().map { $0.request.identifier }.filter { $0.hasPrefix(prefix) }
                        center.removeDeliveredNotifications(withIdentifiers:ids)
                    }
                }
                if op == "test" && options[0] {
                    try await send("The Spirit Road","Tap to open Pilgrimage.",-1,0,true)
                    note = "Test scheduled. Lock your phone now."
                }
                if let state = body["state"] as? [String:Any], let total = state["total"] as? Int,
                   let serial = state["serial"] as? Int, let items = state["items"] as? [[String:Int]] {
                    let old = prefs.dictionary(forKey:prefix+"state")
                    prefs.set(state,forKey:prefix+"state")
                    if !enabled { center.removePendingNotificationRequests(withIdentifiers:[prefix+"morning"]) }
                    watch()
                    if op == "sync", enabled, let oldTotal = old?["total"] as? Int, let oldSerial = old?["serial"] as? Int {
                        let seen = prefs.integer(forKey:prefix+"seen")
                        var events = [(String,String,Int,Int)]()
                        for v in items {
                            guard let id = v["id"],id > oldSerial,let k = v["kind"],(1...4).contains(k),options[k],let at = v["at"],at > seen else { continue }
                            events.append((titles[k],lines[k],at,k))
                        }
                        for (i,n) in milestones.enumerated() where options[5] && n > max(seen,oldTotal) && n <= total {
                            events.append((places[i]+" reached","Win a fight to claim your seal.",-1,0))
                        }
                        if total >= seen || total < oldTotal { prefs.removeObject(forKey:prefix+"seen") }
                        if let first = events.first {
                            if events.count == 1 { try await send(first.0,first.1,first.2,first.3) }
                            else { try await send("The Spirit Road","\(events.count) discoveries await. Open your pilgrimage.",-1,0) }
                        }
                    }
                }
            } catch { note = "Could not schedule alerts. Check iPhone notification permissions." }
            if note.isEmpty {
                if !options[0] { note = "Alerts are off." }
                else if !health { note = "Turn on Apple Health sync to discover encounters." }
                else { note = background ? "Background step checks enabled. Delivery can take time." : "Alerts on step sync. Background delivery is unconfirmed." }
            }
            reply(["options":options,"note":note],nil)
        }
    }
    private func send(_ title:String,_ line:String,_ at:Int,_ art:Int,_ test:Bool = false) async throws {
        let c = UNMutableNotificationContent()
        c.title = title
        c.body = line
        c.sound = .default
        c.threadIdentifier = prefix+"discoveries"
        c.userInfo = ["at":at]
        var id = prefix+UUID().uuidString
        var trigger: UNNotificationTrigger?
        let hour = Calendar.current.component(.hour,from:Date())
        if test {
            id = prefix+"test"
            trigger = UNTimeIntervalNotificationTrigger(timeInterval:5,repeats:false)
        } else if options[6] && (hour >= 22 || hour < 7) {
            id = prefix+"morning"
            c.title = "The Spirit Road"
            c.body = "Check the mountain for overnight discoveries."
            c.userInfo = ["at":-1]
            trigger = UNCalendarNotificationTrigger(dateMatching:DateComponents(hour:7,minute:0),repeats:false)
        } else if let url = Bundle.main.url(forResource:String(art),withExtension:"webp",subdirectory:"public/art/spirit-road"),
                  let image = UIImage(contentsOfFile:url.path), let data = image.jpegData(compressionQuality:0.82) {
            let tmp = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString+".jpg")
            defer { try? FileManager.default.removeItem(at:tmp) }
            if (try? data.write(to:tmp)) != nil, let a = try? UNNotificationAttachment(identifier:"road",url:tmp) { c.attachments = [a] }
            if enabled { try await center.add(UNNotificationRequest(identifier:id,content:c,trigger:nil)) }
            return
        }
        if test || enabled { try await center.add(UNNotificationRequest(identifier:id,content:c,trigger:trigger)) }
    }
    private func watch() {
        guard HKHealthStore.isHealthDataAvailable() else { return }
        let type = HKQuantityType(.stepCount)
        guard enabled else {
            if let q = observer {
                store.stop(q)
                observer = nil
                background = false
                store.disableBackgroundDelivery(for:type) { _,_ in }
            }
            return
        }
        guard observer == nil else { return }
        let query = HKObserverQuery(sampleType:type,predicate:nil) { _,done,error in
            guard error == nil else { done(); return }
            Task { @MainActor in
                defer { done() }
                await RoadAlerts.shared.checkSteps()
            }
        }
        observer = query
        store.execute(query)
        store.enableBackgroundDelivery(for:type,frequency:.hourly) { ok,_ in
            Task { @MainActor in RoadAlerts.shared.background = ok }
        }
    }
    private func checkSteps() async {
        guard enabled, UIApplication.shared.applicationState == .background else { return }
        let cal = Calendar.current, now = Date()
        let range = HKQuery.predicateForSamples(withStart:cal.startOfDay(for:now),end:now,options:.strictStartDate)
        let q = HKStatisticsQueryDescriptor(predicate:.quantitySample(type:HKQuantityType(.stepCount),predicate:range),options:.cumulativeSum)
        guard let result = try? await q.result(for:store),let count = result.sumQuantity()?.doubleValue(for:.count()),
              enabled,cal.isDateInToday(now),UIApplication.shared.applicationState == .background,
              let state = prefs.dictionary(forKey:prefix+"state"),let base = state["total"] as? Int,
              let next = state["next"] as? Int,let today = state["today"] as? Int else { return }
        let day = [Calendar.Component.year,.month,.day].map { String(cal.component($0,from:now)) }.joined(separator:"-")
        let total = base + max(0,Int(count) - ((state["day"] as? String) == day ? today : 0))
        let seen = prefs.integer(forKey:prefix+"seen")
        guard seen == 0 else { return }
        let discovery = options[1...4].allSatisfy { $0 } && next > base && total >= next
        let milestone = options[5] && milestones.contains { $0 > base && $0 <= total }
        guard discovery || milestone else { return }
        prefs.set(total,forKey:prefix+"seen")
        do { try await send(titles[0],lines[0],discovery ? next : -1,0) }
        catch { prefs.removeObject(forKey:prefix+"seen") }
    }
}


// WV_QUIET_1. Unified 1-button Focus: tap Start Focus, keep screen dim OR lock phone freely.
@available(iOS 17.0, *)
@MainActor private final class QuietVow: NSObject {
    static let shared = QuietVow()
    private struct Session: Codable {
        var id = UUID().uuidString
        var phase = "idle"       // idle | running | complete | broken | cancelled
        var seconds = 1500
        var startedAt = 0.0
        var focusEndTime = 0.0
        var away = 0.0
        var warned = false
        var phoneLocked = false
        var resultAt = 0.0
        var alerts = false
        var reason = ""
        var hero: String? = nil
    }
    private let storage = "wv.quiet.session.2"
    private let lockCheckDelay = 12.0   // wait for iOS ~10s Data Protection lock signal before assuming user switched apps
    private let returnGrace = 5.0       // 5s grace after leave-app warning before breaking
    private var s = Session()
    private weak var page: WKWebView?
    private var alarm: Task<Void, Never>?
    private var grace: UIBackgroundTaskIdentifier = .invalid
    private var previousIdle: Bool?
    private let notifications = UNUserNotificationCenter.current()
    private var now: Double { Date().timeIntervalSince1970 }
    private var app: UIApplication { UIApplication.shared }
    private var running: Bool { s.phase == "running" }
    private var identifier: String { "wv.quiet." + s.id }
    private var leaveId: String { "wv.quiet.leave." + s.id }
    private var brokenId: String { "wv.quiet.broken." + s.id }

    private override init() {
        super.init()
        if let data = UserDefaults.standard.data(forKey: storage),
           let saved = try? JSONDecoder().decode(Session.self, from: data) {
            s = saved
        }
        let c = NotificationCenter.default
        for name in [UIApplication.willResignActiveNotification,
                     UIApplication.didEnterBackgroundNotification,
                     UIApplication.willEnterForegroundNotification,
                     UIApplication.didBecomeActiveNotification,
                     UIApplication.protectedDataWillBecomeUnavailableNotification,
                     UIApplication.protectedDataDidBecomeAvailableNotification] {
            c.addObserver(self, selector: #selector(change(_:)), name: name, object: nil)
        }
        reconcile()
        if s.phase == "running" {
            if s.away > 0 && !s.phoneLocked {
                wake(at: min(s.focusEndTime, s.away + lockCheckDelay + (s.warned ? returnGrace : 0)))
            } else {
                wake(at: s.focusEndTime)
            }
        }
    }

    func attach(_ view: WKWebView) { page = view }

    private func save() {
        if let data = try? JSONEncoder().encode(s) {
            UserDefaults.standard.set(data, forKey: storage)
        }
        if app.applicationState == .active {
            page?.evaluateJavaScript("window.dispatchEvent(new Event('wv:quiet'))", completionHandler: nil)
        }
    }

    private func idle(_ on: Bool) {
        if on {
            if previousIdle == nil { previousIdle = app.isIdleTimerDisabled }
            app.isIdleTimerDisabled = true
        } else if let last = previousIdle {
            app.isIdleTimerDisabled = last
            previousIdle = nil
        }
    }

    private func cancelAlerts() {
        notifications.removePendingNotificationRequests(withIdentifiers: [identifier, leaveId, brokenId])
        notifications.removeDeliveredNotifications(withIdentifiers: [identifier, leaveId, brokenId])
    }

    private func clearLeaveAlert() {
        notifications.removePendingNotificationRequests(withIdentifiers: [leaveId])
        notifications.removeDeliveredNotifications(withIdentifiers: [leaveId])
    }

    private func notifyNow(id: String, title: String, body: String) {
        guard s.alerts else { return }
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 0.2, repeats: false)
        notifications.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger), withCompletionHandler: nil)
    }

    private func scheduleCompleteAlert() {
        guard s.alerts, s.focusEndTime > now else { return }
        let content = UNMutableNotificationContent()
        content.title = "Focus Complete"
        content.body = "Wukong's mind is clear."
        content.sound = .default
        let id = identifier
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(0.5, s.focusEndTime - now), repeats: false)
        let request = UNNotificationRequest(identifier: id, content: content, trigger: trigger)
        notifications.add(request) { [weak self] error in
            guard let self, error != nil else { return }
            Task { @MainActor in
                if id == self.identifier { self.s.alerts = false; self.save() }
            }
        }
    }

    private func startLiveActivity(start: Date, end: Date) {
        guard ActivityAuthorizationInfo().areActivitiesEnabled, end > start else { return }
        let state = MountainFocus.ContentState(start: start, end: end)
        let content = ActivityContent(state: state, staleDate: end)
        let heroName = s.hero ?? "awakening"
        Task { @MainActor in
            for existing in Activity<MountainFocus>.activities {
                await existing.end(nil, dismissalPolicy: .immediate)
            }
            guard UIApplication.shared.applicationState == .active else { return }
            let attrs = MountainFocus(hero: heroName, title: "Mountain Focus")
            do {
                _ = try Activity.request(attributes: attrs, content: content, pushType: nil)
            } catch {
                print("QuietVow LiveActivity request failed:", error.localizedDescription)
            }
        }
    }

    private func endLiveActivity(immediate: Bool) {
        let policy: ActivityUIDismissalPolicy = immediate ? .immediate : .after(Date().addingTimeInterval(30))
        Task { @MainActor in
            for a in Activity<MountainFocus>.activities {
                await a.end(nil, dismissalPolicy: policy)
            }
        }
    }

    private func releaseGrace() {
        if grace != .invalid {
            let ticket = grace
            grace = .invalid
            app.endBackgroundTask(ticket)
        }
    }

    private func holdBriefly() {
        if grace != .invalid { return }
        grace = app.beginBackgroundTask(withName: "Focus monitor") { [weak self] in
            Task { @MainActor in self?.releaseGrace() }
        }
    }

    private func wake(at date: Double) {
        alarm?.cancel()
        let delay = max(0.05, min(7300, date - now))
        alarm = Task { @MainActor [weak self] in
            do { try await Task.sleep(nanoseconds: UInt64(delay * 1_000_000_000)) }
            catch { return }
            self?.reconcile()
        }
    }

    private func finish(_ phase: String, _ reason: String = "", at: Double? = nil) {
        s.phase = phase
        s.resultAt = at ?? now
        s.reason = reason
        s.away = 0
        s.warned = false
        s.phoneLocked = false
        alarm?.cancel()
        idle(false)
        clearLeaveAlert()
        if phase != "complete" { cancelAlerts() }
        endLiveActivity(immediate: phase != "complete")
        if phase == "broken" && app.applicationState != .active {
            notifyNow(id: brokenId, title: "Focus Broken", body: reason.isEmpty ? "You left your Focus session. The Golden Band tightened." : reason)
        }
        save()
        releaseGrace()
    }

    private func reconcile() {
        guard s.phase == "running" else { return }
        let t = now
        if t >= s.focusEndTime {
            finish("complete", at: s.focusEndTime)
            return
        }
        if !app.isProtectedDataAvailable {
            s.phoneLocked = true
            clearLeaveAlert()
            releaseGrace()
            save()
            return
        }
        // Only warn/break if user left the app while UNLOCKED (did not lock their phone)
        if s.away > 0 && !s.phoneLocked && app.applicationState != .active {
            let warnAt = s.away + lockCheckDelay
            let breakAt = warnAt + returnGrace
            if t >= breakAt && breakAt < s.focusEndTime {
                finish("broken", "You left Wukong's Vow during Focus.", at: breakAt)
            } else if t >= warnAt && !s.warned && warnAt < s.focusEndTime {
                s.warned = true
                notifyNow(id: leaveId, title: "Return to Wukong's Vow", body: "You left your Focus session. Come back within 5 seconds or the Golden Band tightens.")
                save()
                wake(at: min(breakAt, s.focusEndTime))
            }
        }
    }

    @objc private func change(_ event: Notification) {
        guard s.phase == "running" else { return }
        switch event.name {
        case UIApplication.protectedDataWillBecomeUnavailableNotification:
            // Phone is locked! Keep Focus + Live Activity running quietly with zero interruption.
            s.phoneLocked = true
            s.warned = false
            clearLeaveAlert()
            releaseGrace()
            save()
            return
        case UIApplication.didEnterBackgroundNotification:
            reconcile()
            guard s.phase == "running" else { return }
            idle(false)
            if !app.isProtectedDataAvailable {
                s.phoneLocked = true
                save()
            } else if s.away == 0 {
                s.away = now
                s.warned = false
                holdBriefly()
                save()
                wake(at: min(s.away + lockCheckDelay, s.focusEndTime))
            }
        case UIApplication.protectedDataDidBecomeAvailableNotification:
            // Picking up or unlocking the phone never breaks Focus by itself.
            // Only leaving Wukong's Vow for another app while unlocked triggers the warning.
            reconcile()
            guard s.phase == "running" else { return }
            s.phoneLocked = false
            s.warned = false
            clearLeaveAlert()
            if app.applicationState != .active {
                s.away = now
                holdBriefly()
                save()
                wake(at: min(s.away + lockCheckDelay, s.focusEndTime))
            }
        case UIApplication.didBecomeActiveNotification:
            reconcile()
            guard s.phase == "running" else { return }
            // Returned to Wukong's Vow — keep running smoothly!
            s.away = 0
            s.warned = false
            s.phoneLocked = false
            clearLeaveAlert()
            idle(true)
            releaseGrace()
            save()
            wake(at: s.focusEndTime)
        default:
            break
        }
    }

    func handle(_ body: [String: Any], _ reply: @escaping (Any?, String?) -> Void) {
        let op = body["op"] as? String ?? ""
        if op == "permission" {
            Task { @MainActor in
                let ok = (try? await notifications.requestAuthorization(options: [.alert, .sound])) ?? false
                reply(ok, nil)
            }
            return
        }
        reconcile()
        if op == "start" && s.phase == "idle" {
            let seconds = body["seconds"] as? Int ?? 1500
            let validSec = (seconds == 15 || ((300...7200).contains(seconds) && seconds % 60 == 0)) ? seconds : 1500
            let startDate = Date()
            let endDate = startDate.addingTimeInterval(Double(validSec))
            s = Session()
            s.phase = "running"
            s.seconds = validSec
            s.startedAt = startDate.timeIntervalSince1970
            s.focusEndTime = endDate.timeIntervalSince1970
            s.alerts = body["alerts"] as? Bool ?? false
            s.hero = body["hero"] as? String ?? "awakening"
            idle(true)
            startLiveActivity(start: startDate, end: endDate)
            scheduleCompleteAlert()
            wake(at: s.focusEndTime)
            save()
        } else if body["id"] as? String == s.id {
            if op == "break" && running {
                finish("broken", "You ended your session early.")
            } else if op == "ack" && ["complete", "broken", "cancelled"].contains(s.phase) {
                s = Session()
                save()
            }
        }
        if let data = try? JSONEncoder().encode(s), let object = try? JSONSerialization.jsonObject(with: data) {
            reply(object, nil)
        } else {
            reply(nil, "Unable to read Focus.")
        }
    }
}
