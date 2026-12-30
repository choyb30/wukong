import AppIntents
struct KeepVow: AppIntent { static var title: LocalizedStringResource { "Keep" }; init() {}; init(_ a: String, _ b: String) {}; func perform() async throws -> some IntentResult { .result() } }
