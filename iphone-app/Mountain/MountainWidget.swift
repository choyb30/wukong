import WidgetKit
import SwiftUI
import AppIntents

struct KeepVow: AppIntent {
    static var title: LocalizedStringResource { "Keep a vow" }
    @Parameter(title:"Vow") var record: String
    @Parameter(title:"Date") var day: String
    init() {}
    init(_ id:String, _ date:String) { record=id; day=date }
    func perform() async throws -> some IntentResult {
        if let s = PilgrimState.current(), s.day == day,
           let vow = s.vows.first(where: { $0.id == record && !$0.done }) {
            PilgrimState.shared?.set(vow.title,forKey:s.marker(record))
            WidgetCenter.shared.reloadTimelines(ofKind:"MountainVows")
        }
        return .result()
    }
}
struct MountainEntry: TimelineEntry {
    let date: Date
    let board: VowBoard
}
struct MountainProvider: TimelineProvider {
    func placeholder(in context:Context) -> MountainEntry { MountainEntry(date:Date(),board:.sample) }
    func getSnapshot(in context:Context, completion:@escaping (MountainEntry)->Void) {
        let now = Date(), s = PilgrimState.current()
        completion(MountainEntry(date:now,board:s == nil && context.isPreview ? .sample : VowBoard(s,now)))
    }
    func getTimeline(in context:Context, completion:@escaping (Timeline<MountainEntry>)->Void) {
        let now = Date(), cal = Calendar.current
        var dates = [now]
        for offset in 0...2 {
            guard let day = cal.date(byAdding:.day,value:offset,to:cal.startOfDay(for:now)) else { continue }
            for hour in VowBoard.turns {
                if let t = cal.date(bySettingHour:hour,minute:0,second:1,of:day), t > now { dates.append(t) }
            }
        }
        completion(Timeline(entries:dates.map { MountainEntry(date:$0,board:VowBoard(PilgrimState.current(on:$0),$0)) },policy:.atEnd))
    }
}
private struct MountainEntryView: View {
    @Environment(\.widgetFamily) private var family
    let entry: MountainEntry
    var body: some View {
        switch family {
        case .systemSmall:
            SmallVows(board:entry.board).containerBackground(for:.widget) { SmallScene(board:entry.board) }
        case .systemLarge:
            LargeVows(board:entry.board).containerBackground(for:.widget) { LargeScene(board:entry.board) }
        case .accessoryCircular:
            CircleVows(board:entry.board).containerBackground(for:.widget) { AccessoryWidgetBackground() }
        case .accessoryRectangular:
            BarVows(board:entry.board).containerBackground(for:.widget) { Color.clear }
        case .accessoryInline:
            Text(entry.board.inline)
        default:
            MediumVows(board:entry.board).containerBackground(for:.widget) { MediumScene(board:entry.board) }
        }
    }
}
struct MountainWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind:"MountainVows",provider:MountainProvider()) { entry in
            MountainEntryView(entry:entry)
        }
        .configurationDisplayName("Mountain vows")
        .description("Your vows for today, with Wukong on his tree. Tap a vow to keep it.")
        .supportedFamilies([.systemSmall,.systemMedium,.systemLarge,.accessoryRectangular,.accessoryCircular,.accessoryInline])
        .contentMarginsDisabled()
    }
}
