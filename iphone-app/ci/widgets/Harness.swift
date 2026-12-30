// Only for the GitHub check: draws the widgets at real size in the simulator. Never part of the app.
import SwiftUI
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
struct Page: View {
    @State var n = 0
    var body: some View {
        VStack(spacing: 12) {
            switch n {
            case 0: large(board(2, 13)); medium(board(2, 13)); HStack { small(board(2, 13)); small(board(4, 19)) }
            case 1: medium(board(2, 13, "Headband tight")); medium(board(5, 20)); medium(board(5, 13)); medium(board(0, 7, "")); small(VowBoard(nil, Date()))
            case 2: medium(board(2, 13, hero: "second")); medium(board(2, 13, hero: "third")); medium(board(2, 13, hero: "fourth")); medium(board(2, 19, hero: "monkeyking"))
            case 3: large(board(5, 20, hero: "second")); HStack { small(board(2, 13, hero: "third")); small(board(2, 13, hero: "fourth")) }; HStack { small(board(2, 23, hero: "second")); small(board(5, 13, hero: "monkeyking")) }
            default:
                HStack(spacing: 20) { BarVows(board: board(2, 13)).frame(width: 160, height: 72); CircleVows(board: board(2, 13)).frame(width: 72, height: 72) }.foregroundStyle(.white)
                ForEach(["awakening", "second", "fourth", "monkeyking"], id: \.self) { FocusBanner(hero: $0, title: "Mountain focus", start: Date().addingTimeInterval(-380), end: Date().addingTimeInterval(1120)).frame(width: 361).clipShape(RoundedRectangle(cornerRadius: 23)) }
                medium(board(3, 13, waiting: 1)); medium(VowBoard(nil, Date()))
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity).background(Color(red: 0.42, green: 0.47, blue: 0.53)).ignoresSafeArea()
        .task { for i in 0..<5 { n = i; try? await Task.sleep(for: .seconds(2)); print("SHOT \(i)"); fflush(stdout); try? await Task.sleep(for: .seconds(7)) }; print("SHOTS DONE"); fflush(stdout) }
    }
}
@main struct Harness: App { var body: some SwiftUI.Scene { WindowGroup { Page() } } }
