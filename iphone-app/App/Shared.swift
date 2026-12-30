import Foundation
import ActivityKit

struct PilgrimState: Codable {
    struct Vow: Codable, Identifiable {
        var id: String
        var title: String
        var done: Bool
    }
    var day: String
    var hero: String
    var band: String
    var progress: String
    var vows: [Vow]
    static var today: String {
        let c = Calendar(identifier: .gregorian)
        let d = c.dateComponents([.year,.month,.day], from: Date())
        return String(format:"%04d-%02d-%02d",d.year!,d.month!,d.day!)
    }
    static var shared: UserDefaults? {
        let group = "group.com.wukongsvow.game"
        guard FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) != nil else { return nil }
        return UserDefaults(suiteName: group)
    }
    static func current() -> Self? {
        guard let data = shared?.data(forKey:"pilgrim.snapshot"),
              let state = try? JSONDecoder().decode(Self.self, from:data), state.day == today else { return nil }
        return state
    }
    func marker(_ id:String) -> String { "pilgrim.check." + day + "." + id }
}
struct MountainFocus: ActivityAttributes {
    struct ContentState: Codable, Hashable { let start: Date; let end: Date }
    let hero: String
    let title: String
}
