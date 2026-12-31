import SwiftUI
import WidgetKit
import AppIntents

// WIDGET TUNING. Sizes are for a 338 point wide widget (158 for the small one); other iPhones scale from there.
private enum Look {
    static let ink = Color(red: 0.169, green: 0.114, blue: 0.078)      // #2b1d14
    static let paper = Color(red: 0.953, green: 0.902, blue: 0.784)    // #f3e6c8
    static let red = Color(red: 0.702, green: 0.149, blue: 0.118)      // #b3261e
    static let night = Color(red: 0.80, green: 0.84, blue: 0.90)       // tint on Wukong after dark
    static let morning = 5, day = 10, evening = 18, sleep = 22         // hours
    static func title(_ size: CGFloat) -> Font { .custom("WukongWei-Regular", fixedSize: size) }
    static func note(_ size: CGFloat) -> Font { .custom("AlegreyaSans-Bold", fixedSize: size) }
}

// What the widgets show at one moment.
struct VowBoard {
    static let turns = [0, Look.morning, Look.day, Look.evening, Look.sleep]
    struct Row: Identifiable { let id: String, title: String, kept: Bool }
    var known = true
    var day = ""
    var hero = "awakening"
    var band = ""
    var xp = ""
    var waiting = 0          // tapped here, not counted by the app yet
    var rows: [Row] = []
    var hour = 12

    var kept: Int { rows.filter(\.kept).count }
    var total: Int { rows.count }
    var allKept: Bool { total > 0 && kept == total }
    var night: Bool { hour >= Look.evening || hour < Look.morning }
    var nextVow: String? { rows.first { !$0.kept }?.title }
    // Open vows first; kept ones fill what is left.
    func pick(_ n: Int) -> [Row] { Array((rows.filter { !$0.kept } + rows.filter(\.kept)).prefix(n)) }
    var note: String {
        if waiting > 0 { return "Open the app to collect" }
        return [xp, band].filter { !$0.isEmpty }.joined(separator: " · ")
    }
    var headline: String { !known ? "Open the app" : total == 0 ? "Rest day" : allKept ? "All kept" : "\(kept) of \(total)" }
    var inline: String { !known ? "Open Wukong’s Vow" : total == 0 ? "No vows today" : allKept ? "All vows kept" : "\(kept) of \(total) vows kept" }
    var pose: Pose {
        let mood: String
        if band.lowercased().contains("tight") { mood = "tight" }
        else if hour >= Look.sleep || hour < Look.morning || (night && allKept) { mood = "sleep" }
        else if allKept { mood = "peach" }
        else if night { mood = "yawn" }
        else { mood = hour < Look.day ? "morning" : "day" }
        return Pose(hero, mood)
    }
}
extension VowBoard {
    init(_ s: PilgrimState?, _ date: Date) {
        hour = Calendar.current.component(.hour, from: date)
        guard let s else { known = false; return }
        day = s.day; hero = s.hero; band = s.band
        let tapped = Set(s.vows.filter { !$0.done && PilgrimState.shared?.string(forKey: s.marker($0.id)) == $0.title }.map(\.id))
        waiting = tapped.count
        rows = s.vows.map { Row(id: $0.id, title: $0.title, kept: $0.done || tapped.contains($0.id)) }
        // The app sends "2 / 5 vows · +20 / 50 XP".
        if let part = s.progress.components(separatedBy: " · ").last, part.contains("XP") {
            xp = part.components(separatedBy: " / ").first.map { $0.hasSuffix("XP") ? $0 : $0 + " XP" } ?? ""
        }
    }
    static var sample: VowBoard {
        var b = VowBoard()
        b.band = "Headband loose"; b.xp = "+20 XP"
        b.rows = [("Drink water", true), ("Exercise", false), ("Read 10 pages", false), ("Meditate", true), ("Complete daily priorities", false)]
            .enumerated().map { Row(id: "\($0.offset)", title: $0.element.0, kept: $0.element.1) }
        return b
    }
}

// Which picture of Wukong, and where he sits in it: x = his middle, y = his feet, size = scale beside the small Wukong.
struct Pose {
    let image: String
    var x: CGFloat = 410, y: CGFloat = 530, w: CGFloat = 880, h: CGFloat = 660, size: CGFloat = 1
    var lying = false
    init(_ hero: String, _ mood: String) {
        switch hero {
        case "fourth":       // one film, two moments
            image = mood == "peach" ? "fourth-peach" : "fourth-day"
            x = 490; y = 690; h = 720; size = 0.62
        case "third", "monkeyking":   // no tree film yet: his painting
            image = hero + "-day"
            x = hero == "third" ? 205 : 225; y = 408; w = 420; h = 420; size = 0.88
        default:
            image = (hero == "second" ? "second-" : "awakening-") + mood
            if mood == "sleep" { x = hero == "second" ? 300 : 295; lying = true }
        }
    }
}
private extension Image {
    // Keep the painting's own colours when the iPhone's icons are tinted or clear.
    @ViewBuilder func painted() -> some View {
        if #available(iOS 18.0, *) { self.resizable().widgetAccentedRenderingMode(.fullColor) } else { self.resizable() }
    }
}
private struct Hero: View {
    let board: VowBoard
    let scale: CGFloat, x: CGFloat, y: CGFloat
    var body: some View {
        let p = board.pose, s = scale * p.size
        Image(p.image).painted()
            .frame(width: p.w * s, height: p.h * s)
            .colorMultiply(board.night ? Look.night : .white)
            .position(x: x + (p.w / 2 - p.x) * s, y: y + (p.h / 2 - p.y) * s)
            .accessibilityHidden(true)
    }
}
// Lays a drawing made for `width` points out on any size of widget.
private struct Fit<Content: View>: View {
    let width: CGFloat
    @ViewBuilder let content: (CGFloat, CGFloat) -> Content
    var body: some View {
        GeometryReader { g in content(g.size.width / width, g.size.height) }
    }
}
private struct Scene_: View {
    let name: String
    let night: Bool
    var body: some View {
        GeometryReader { g in
            Image(night ? name + "Night" : name).resizable().scaledToFill().frame(width: g.size.width, height: g.size.height).clipped()
        }
    }
}
struct SmallScene: View {
    let board: VowBoard
    var body: some View { Scene_(name: "sceneSmall", night: board.night) }
}
struct MediumScene: View {
    let board: VowBoard
    var body: some View { Scene_(name: "sceneMedium", night: board.night) }
}
struct LargeScene: View {
    let board: VowBoard
    var body: some View { Scene_(name: "sceneLarge", night: board.night) }
}

private struct InkText: ViewModifier {
    @Environment(\.widgetRenderingMode) private var mode
    let night: Bool
    func body(content: Content) -> some View {
        content.foregroundStyle(mode == .fullColor ? (night ? Look.paper : Look.ink) : .primary)
    }
}
private struct Mark: View {
    let kept: Bool, index: Int, size: CGFloat
    var body: some View {
        if kept { Image("seal\(index % 3)").painted().frame(width: size, height: size) }
        else { Circle().strokeBorder(style: StrokeStyle(lineWidth: 1.6, dash: [3, 2.4])).opacity(0.6).frame(width: size, height: size) }
    }
}
// One vow on one of Hayden's bamboo slats.
private struct Slat: View {
    @Environment(\.widgetRenderingMode) private var mode
    let row: VowBoard.Row, day: String
    let index: Int
    let w: CGFloat, h: CGFloat, font: CGFloat
    var body: some View {
        if row.kept { face.accessibilityLabel("Kept: \(row.title)") }
        else { Button(intent: KeepVow(row.id, day)) { face }.buttonStyle(.plain).accessibilityLabel("Keep vow, \(row.title)") }
    }
    private var face: some View {
        HStack(spacing: 5) {
            Text(row.title).font(Look.title(font)).lineLimit(1).minimumScaleFactor(0.75).opacity(row.kept ? 0.55 : 1)
            Spacer(minLength: 0)
            Mark(kept: row.kept, index: index, size: h * 0.6)
        }
        .foregroundStyle(mode == .fullColor ? Look.ink : .primary)
        .padding(.leading, w * 0.125).padding(.trailing, w * 0.05)
        .frame(width: w, height: h)
        .background {
            if mode == .fullColor { Image(index % 2 == 0 ? "slat1" : "slat3").resizable() }
            else { RoundedRectangle(cornerRadius: 7).fill(Color.primary.opacity(0.12)) }
        }
        .contentShape(Rectangle())
    }
}
private struct Seals: View {
    let board: VowBoard
    let size: CGFloat
    var body: some View {
        HStack(spacing: size * 0.2) {
            ForEach(0..<min(board.total, 7), id: \.self) { i in
                Image("seal\(i % 3)").painted().frame(width: size, height: size)
                    .background(Look.paper, in: RoundedRectangle(cornerRadius: size * 0.22))
            }
        }
    }
}

struct SmallVows: View {
    let board: VowBoard
    var body: some View {
        Fit(width: 158) { k, h in
            Hero(board: board, scale: 0.36 * k, x: (board.pose.lying ? 50 : 66) * k, y: h - 12 * k)
            Group {
                if board.known && board.total > 0 && !board.allKept {
                    (Text("\(board.kept)").font(Look.title(31 * k)) + Text("/\(board.total)").font(Look.title(20 * k)))
                } else {
                    Text(board.headline).font(Look.title(18 * k))
                }
            }
            .modifier(InkText(night: board.night))
            .frame(maxWidth: .infinity, alignment: .trailing).padding(.trailing, 13 * k).padding(.top, 9 * k)
            .accessibilityLabel(board.inline)
        }
    }
}
struct MediumVows: View {
    let board: VowBoard
    var body: some View {
        Fit(width: 338) { k, h in
            if board.known && !board.allKept && board.total > 0 {
                Hero(board: board, scale: 0.33 * k, x: (board.pose.lying ? 46 : 57) * k, y: h - 12 * k)
                VStack(spacing: 0) {
                    HStack(alignment: .firstTextBaseline) {
                        Text(board.headline).font(Look.title(19 * k))
                        Spacer(minLength: 6)
                        Text(board.note).font(Look.note(13 * k)).minimumScaleFactor(0.8)
                    }
                    .lineLimit(1).modifier(InkText(night: board.night))
                    .padding(.leading, 8 * k).padding(.trailing, 5 * k).frame(height: 25 * k)
                    ForEach(Array(board.pick(3).enumerated()), id: \.element.id) { i, row in
                        Slat(row: row, day: board.day, index: i, w: 220 * k, h: 39 * k, font: 17 * k)
                    }
                    Spacer(minLength: 0)
                }
                .frame(width: 220 * k, height: h - 8 * k).offset(x: 112 * k, y: 8 * k)
            } else {
                Hero(board: board, scale: 0.33 * k, x: (board.pose.lying ? 92 : 80) * k, y: h - 10 * k)
                VStack(alignment: .trailing, spacing: 2 * k) {
                    Text(board.headline).font(Look.title(25 * k))
                    Text(board.known ? board.note : "to see today’s vows").font(Look.note(13 * k))
                    if board.allKept { Seals(board: board, size: 24 * k).padding(.top, 5 * k) }
                }
                .lineLimit(1).modifier(InkText(night: board.night))
                .frame(maxWidth: .infinity, alignment: .trailing).padding(.trailing, 16 * k).padding(.top, 13 * k)
            }
        }
    }
}
struct LargeVows: View {
    let board: VowBoard
    var body: some View {
        Fit(width: 338) { k, h in
            Hero(board: board, scale: 0.365 * k, x: (board.pose.lying ? 70 : 92) * k, y: 146 * k)
                .frame(height: 200 * k).clipped()
                .mask(LinearGradient(stops: [.init(color: .black, location: 0.75), .init(color: .clear, location: 1)], startPoint: .top, endPoint: .bottom))
            VStack(alignment: .trailing, spacing: 1) {
                Text(board.headline).font(Look.title(30 * k))
                if board.waiting > 0 || !board.known { Text(board.known ? board.note : "to see today’s vows").font(Look.note(13.5 * k)) }
                else {
                    Text(board.xp).font(Look.note(13.5 * k))
                    Text(board.band).font(Look.note(13.5 * k))
                }
            }
            .lineLimit(1).modifier(InkText(night: board.night))
            .frame(maxWidth: .infinity, alignment: .trailing).padding(.trailing, 17 * k).padding(.top, 13 * k)
            VStack(spacing: 0) {
                ForEach(Array(board.pick(5).enumerated()), id: \.element.id) { i, row in
                    Slat(row: row, day: board.day, index: i, w: 314 * k, h: 39 * k, font: 18 * k)
                }
                Spacer(minLength: 0)
            }
            .frame(width: 314 * k, height: max(0, h - 149 * k)).offset(x: 12 * k, y: 149 * k)
        }
    }
}

// Lock Screen: the iPhone paints these in one colour.
struct CircleVows: View {
    let board: VowBoard
    var body: some View {
        ZStack {
            Circle().stroke(Color.primary.opacity(0.28), lineWidth: 5.5)
            Circle().trim(from: 0, to: board.total > 0 ? CGFloat(board.kept) / CGFloat(board.total) : 0)
                .stroke(.primary, style: StrokeStyle(lineWidth: 5.5, lineCap: .round)).rotationEffect(.degrees(-90))
            VStack(spacing: 1) {
                Image("crownMark").resizable().scaledToFit().frame(width: 27)
                Text(board.known ? "\(board.kept)/\(board.total)" : "–").font(Look.title(19))
            }
        }
        .padding(3).accessibilityElement(children: .ignore).accessibilityLabel(board.inline)
    }
}
struct BarVows: View {
    let board: VowBoard
    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            HStack(spacing: 6) {
                Image("crownMark").resizable().scaledToFit().frame(width: 26)
                Text(board.headline).font(Look.title(19)).lineLimit(1)
            }
            if board.total > 0 && board.total <= 8 {
                HStack(spacing: 5) {
                    ForEach(0..<board.total, id: \.self) { i in
                        RoundedRectangle(cornerRadius: 4).strokeBorder(lineWidth: 1.6)
                            .background(i < board.kept ? AnyShapeStyle(.primary) : AnyShapeStyle(.clear), in: RoundedRectangle(cornerRadius: 4))
                            .opacity(i < board.kept ? 1 : 0.6).frame(width: 14, height: 14)
                    }
                }
            }
            if board.waiting > 0 && board.allKept { Text("Open the app to collect").font(Look.note(14)).lineLimit(1) }
            else if let next = board.nextVow { Text("Next: " + next).font(Look.note(15)).lineLimit(1) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore).accessibilityLabel(board.inline)
    }
}

// The Focus timer on the Lock Screen.
struct BrushProgress: View {
    let start: Date, end: Date
    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 3).fill(Look.ink.opacity(0.15))
            ProgressView(timerInterval: start...end, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
                .progressViewStyle(.linear).tint(Look.red).scaleEffect(x: 1, y: 8, anchor: .center)
                .mask(Image("brush").resizable())
        }
        .frame(height: 13)
    }
}
struct FocusBanner: View {
    let hero: String, title: String
    let start: Date, end: Date
    var body: some View {
        HStack(alignment: .bottom, spacing: 12) {
            Image(hero + "Face").resizable().scaledToFit().frame(width: 92, height: 92)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 1) {
                Text("Mountain Focus").font(Look.title(17)).accessibilityLabel(title)
                Text(timerInterval: start...end, countsDown: true)
                    .monospacedDigit().font(.system(size: 36, weight: .semibold, design: .rounded))
                    .frame(maxWidth: .infinity, alignment: .leading)
                BrushProgress(start: start, end: end)
            }
            .padding(.bottom, 10).padding(.trailing, 6)
        }
        .foregroundStyle(Look.ink)
        .padding(.leading, 10).padding(.trailing, 10)
        .frame(maxWidth: .infinity).frame(height: 100)
        .background { GeometryReader { g in Image("sceneFocus").resizable().scaledToFill().frame(width: g.size.width, height: g.size.height).clipped() } }
    }
}
