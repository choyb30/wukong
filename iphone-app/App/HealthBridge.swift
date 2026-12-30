import WebKit
import HealthKit

// Install once on the bundled app's web view.
@available(iOS 16.0, *)
final class HealthBridge: NSObject, WKScriptMessageHandlerWithReply {
    private let store = HKHealthStore()
    private var generation = 0
    private let flag = "vow.health.enabled"

    @MainActor static func install(on view: WKWebView) {
        guard HKHealthStore.isHealthDataAvailable() else { return }
        view.configuration.userContentController.addScriptMessageHandler(HealthBridge(), contentWorld: .page, name: "vowHealth")
    }

    @MainActor func userContentController(_ controller: WKUserContentController,
        didReceive message: WKScriptMessage,
        replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, origin.protocol == "capacitor",
              origin.host == "localhost", let action = message.body as? String else {
            replyHandler(nil,"Local app only"); return
        }
        let prefs = UserDefaults.standard
        if action == "status" { replyHandler(prefs.bool(forKey: flag),nil); return }
        if action == "trail" {
            guard prefs.bool(forKey: flag) else { replyHandler(nil,"Disabled"); return }
            let revision = generation
            Task { @MainActor in
                let calendar = Calendar.current
                let today = calendar.startOfDay(for: Date())
                let steps = HKQuantityType(.stepCount)
                var totals = [String:Double]()
                do {
                    for i in 1...6 {
                        guard revision == generation, prefs.bool(forKey: flag),
                              let start = calendar.date(byAdding:.day,value:-i,to:today),
                              let end = calendar.date(byAdding:.day,value:1,to:start) else {
                            throw CancellationError()
                        }
                        let range = HKQuery.predicateForSamples(withStart:start,end:end,options:.strictStartDate)
                        let query = HKStatisticsQueryDescriptor(predicate:.quantitySample(type:steps,predicate:range),options:.cumulativeSum)
                        let stats = try await query.result(for:store)
                        let day = [Calendar.Component.year,.month,.day].map { String(calendar.component($0,from:start)) }.joined(separator:"-")
                        totals[day] = stats?.sumQuantity()?.doubleValue(for:.count()) ?? 0
                    }
                    guard revision == generation, calendar.isDateInToday(today), prefs.bool(forKey: flag) else { throw CancellationError() }
                    replyHandler(totals,nil)
                } catch { replyHandler(nil,"Unable to read the trail") }
            }
            return
        }
        generation += 1
        let token = generation
        if action == "off" {
            prefs.set(false, forKey: flag)
            replyHandler(false,nil); return
        }
        guard action == "enable" || (action == "read" && prefs.bool(forKey: flag)) else {
            replyHandler(nil,"Disabled"); return
        }
        let steps = HKQuantityType(.stepCount)
        let energy = HKQuantityType(.activeEnergyBurned)
        let sleep = HKCategoryType(.sleepAnalysis)
        let mind = HKCategoryType(.mindfulSession)
        let workout = HKObjectType.workoutType()
        Task { @MainActor in
            do {
                if action == "enable" {
                    try await store.requestAuthorization(toShare: [],read: [steps,energy,sleep,mind,workout])
                    guard token == generation else { replyHandler(false,nil); return }
                    prefs.set(true,forKey: flag)
                    replyHandler(true,nil); return
                }
                let now = Date()
                let cal = Calendar.current
                let start = cal.startOfDay(for: now)
                let since = cal.date(byAdding:.hour,value:-6,to:start)!
                func valid() throws {
                    guard token == generation, cal.isDateInToday(now) else { throw CancellationError() }
                }
                func total(_ type: HKQuantityType, _ unit: HKUnit) async throws -> Double {
                    try valid()
                    let range = HKQuery.predicateForSamples(withStart:start,end:now,options:.strictStartDate)
                    let query = HKStatisticsQueryDescriptor(predicate:.quantitySample(type:type,predicate:range),options:.cumulativeSum)
                    let stats = try await query.result(for:store)
                    return stats?.sumQuantity()?.doubleValue(for:unit) ?? 0
                }
                func minutes(_ type: HKSampleType, from: Date) async throws -> Double {
                    try valid()
                    let range = HKQuery.predicateForSamples(withStart:from,end:now)
                    let samples: [HKSample] = try await withCheckedThrowingContinuation { continuation in
                        store.execute(HKSampleQuery(sampleType:type,predicate:range,limit:HKObjectQueryNoLimit,sortDescriptors:nil) { _, result, error in
                            if let error = error { continuation.resume(throwing:error) }
                            else { continuation.resume(returning:result ?? []) }
                        })
                    }
                    var cursor = from
                    var seconds = 0.0
                    for sample in samples.sorted(by: { $0.startDate < $1.startDate }) {
                        if type == sleep {
                            guard let s = sample as? HKCategorySample,
                                  [1,3,4,5].contains(s.value) else { continue }
                        }
                        let end = min(now,sample.endDate)
                        seconds += max(0,end.timeIntervalSince(max(cursor,sample.startDate)))
                        cursor = max(cursor,end)
                    }
                    return seconds / 60
                }
                var values = [String:Double]()
                values["steps"] = try await total(steps,.count())
                values["kcal"] = try await total(energy,.kilocalorie())
                values["exercise"] = try await minutes(workout,from:start)
                values["mind"] = try await minutes(mind,from:start)
                values["sleep"] = try await minutes(sleep,from:since)
                try valid()
                replyHandler(values,nil)
            } catch { replyHandler(nil,"Health unavailable") }
        }
    }
}
