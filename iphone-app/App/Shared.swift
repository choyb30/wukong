import Foundation
import ActivityKit

struct PilgrimState: Codable {
    struct Vow: Codable, Identifiable {
        var id: String
        var title: String
        var done: Bool
    }
    // A coming day, so the widget can turn to it by itself at midnight.
    struct Day: Codable {
        var day: String
        var vows: [Vow]
    }
    var day: String
    var hero: String
    var band: String
    var progress: String
    var vows: [Vow]
    var next: [Day]?
    static func key(_ date: Date) -> String {
        let c = Calendar(identifier: .gregorian)
        let d = c.dateComponents([.year,.month,.day], from: date)
        return String(format:"%04d-%02d-%02d",d.year!,d.month!,d.day!)
    }
    static var today: String { key(Date()) }
    static var shared: UserDefaults? {
        let group = "group.com.wukongsvow.game"
        guard FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) != nil else { return nil }
        return UserDefaults(suiteName: group)
    }
    static func current(on date: Date = Date()) -> Self? {
        guard let data = shared?.data(forKey:"pilgrim.snapshot"),
              let state = try? JSONDecoder().decode(Self.self, from:data) else { return nil }
        return state.on(key(date))
    }
    // The saved day itself, or a coming day with nothing kept yet. The headband of a new day is only known once the app opens.
    func on(_ wanted: String) -> Self? {
        if day == wanted { return self }
        guard let d = next?.first(where: { $0.day == wanted }) else { return nil }
        return Self(day:d.day,hero:hero,band:"",progress:"",vows:d.vows,next:nil)
    }
    func marker(_ id:String) -> String { "pilgrim.check." + day + "." + id }
}
struct MountainFocus: ActivityAttributes {
    struct ContentState: Codable, Hashable { let start: Date; let end: Date }
    let hero: String
    let title: String
}
