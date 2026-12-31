// Only for the check: draws the widgets to pictures on a Mac, no simulator. Never part of the app.
import SwiftUI
import AppKit
import CoreText
import WidgetKit
func board(_ kept: Int, _ hour: Int, _ band: String = "Headband loose", hero: String = "awakening", waiting: Int = 0) -> VowBoard {
    var b = VowBoard.sample; b.hour = hour; b.band = band; b.hero = hero; b.waiting = waiting; b.xp = "+\(kept)0 XP"
    b.rows = b.rows.enumerated().map { .init(id: $1.id, title: $1.title, kept: kept >= 5 || (kept == 2 ? $1.kept : $0 < kept)) }
    return b
}
struct Shell<A: View, B: View>: View {
    let w: CGFloat, h: CGFloat; let front: A, back: B
    var body: some View { ZStack { back; front }.frame(width: w, height: h).clipShape(RoundedRectangle(cornerRadius: 23)) }
}
func small(_ b: VowBoard) -> some View { Shell(w: 158, h: 158, front: SmallVows(board: b), back: SmallScene(board: b)) }
func medium(_ b: VowBoard) -> some View { Shell(w: 338, h: 158, front: MediumVows(board: b), back: MediumScene(board: b)) }
func large(_ b: VowBoard) -> some View { Shell(w: 338, h: 354, front: LargeVows(board: b), back: LargeScene(board: b)) }
@MainActor func save(_ name: String, _ v: some View) {
    let r = ImageRenderer(content: v.padding(14).background(Color(red: 0.42, green: 0.47, blue: 0.53)).environment(\.colorScheme, .light)); r.scale = 2
    guard let c = r.cgImage, let d = NSBitmapImageRep(cgImage: c).representation(using: .png, properties: [:]) else { print("FAILED", name); return }
    try! d.write(to: URL(fileURLWithPath: CommandLine.arguments[1] + "/" + name + ".png")); print("OK", name)
}
@main struct Harness {
    @MainActor static func main() {
        _ = NSApplication.shared
        for f in ["WukongWei", "AlegreyaSans-Bold"] { print("font", CTFontManagerRegisterFontsForURL(Bundle.main.url(forResource: f, withExtension: "ttf")! as CFURL, .process, nil)) }
        save("1", HStack(alignment: .top, spacing: 12) { large(board(2, 13)); VStack(spacing: 12) { medium(board(2, 13)); HStack { small(board(2, 13)); small(board(4, 19)) } } })
        save("2", HStack(alignment: .top, spacing: 12) { VStack(spacing: 12) { medium(board(2, 13, "Headband tight")); medium(board(5, 20)); medium(board(5, 13)) }; VStack(spacing: 12) { medium(board(0, 7, "")); medium(board(3, 13, waiting: 1)); medium(VowBoard(nil, Date())) } })
        save("3", HStack(alignment: .top, spacing: 12) { VStack(spacing: 12) { medium(board(2, 13, hero: "second")); medium(board(2, 13, hero: "third")) }; VStack(spacing: 12) { medium(board(2, 13, hero: "fourth")); medium(board(2, 19, hero: "monkeyking")) } })
        save("4", HStack(alignment: .top, spacing: 12) { large(board(5, 20, hero: "second")); VStack(spacing: 12) { HStack { small(board(2, 13, hero: "third")); small(board(2, 13, hero: "fourth")) }; HStack { small(board(2, 23, hero: "second")); small(board(5, 13, hero: "monkeyking")) } } })
        save("5", VStack(spacing: 12) {
            HStack(spacing: 20) { BarVows(board: board(2, 13)).frame(width: 160, height: 72); CircleVows(board: board(2, 13)).frame(width: 72, height: 72) }.foregroundStyle(.white)
            ForEach(["awakening", "second", "fourth", "monkeyking"], id: \.self) { FocusBanner(hero: $0, title: "Mountain focus", start: Date().addingTimeInterval(-380), end: Date().addingTimeInterval(1120)).frame(width: 361).clipShape(RoundedRectangle(cornerRadius: 23)) }
        })
    }
}
