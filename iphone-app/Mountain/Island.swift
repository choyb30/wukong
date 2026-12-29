import ActivityKit
import SwiftUI
import WidgetKit

@main
struct VowWidgets: WidgetBundle {
    var body: some Widget { MountainWidget(); Island() }
}

private struct GoldenCrownShape: Shape {
    func path(in rect: CGRect) -> Path {
        let sx = rect.width / 80.0
        let sy = rect.height / 24.0
        let tx = rect.minX
        let ty = rect.minY
        func pt(_ x: CGFloat, _ y: CGFloat) -> CGPoint {
            CGPoint(x: tx + x * sx, y: ty + y * sy)
        }
        var p = Path()
        p.move(to: pt(3, 14))
        p.addQuadCurve(to: pt(36, 17), control: pt(16, 19))
        p.addLine(to: pt(36, 5))
        p.addLine(to: pt(25, 5))
        p.addLine(to: pt(25, 11))
        p.addLine(to: pt(31, 11))
        p.move(to: pt(77, 14))
        p.addQuadCurve(to: pt(44, 17), control: pt(64, 19))
        p.addLine(to: pt(44, 5))
        p.addLine(to: pt(55, 5))
        p.addLine(to: pt(55, 11))
        p.addLine(to: pt(49, 11))
        return p.strokedPath(StrokeStyle(lineWidth: max(2.8, rect.height * 0.17), lineCap: .round, lineJoin: .round))
    }
}

private struct FillingCrownProgress: View {
    let start: Date
    let end: Date
    var body: some View {
        ZStack {
            GoldenCrownShape()
                .fill(Color(red: 0.96, green: 0.80, blue: 0.34).opacity(0.28))
            ProgressView(timerInterval: start...end, countsDown: false) {
                EmptyView()
            } currentValueLabel: {
                EmptyView()
            }
            .progressViewStyle(.linear)
            .tint(Color(red: 0.98, green: 0.82, blue: 0.30))
            .scaleEffect(x: 1, y: 8, anchor: .center)
            .mask(GoldenCrownShape())
        }
        .frame(width: 66, height: 28)
        .shadow(color: Color(red: 1.0, green: 0.84, blue: 0.30).opacity(0.4), radius: 4, y: 1)
    }
}

struct Island: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: MountainFocus.self) { ctx in
            ZStack {
                HStack(spacing: 0) {
                    Image(ctx.attributes.hero + "Face")
                        .resizable()
                        .scaledToFit()
                        .frame(width: 64, height: 64)
                        .shadow(color: .black.opacity(0.45), radius: 4, y: 2)
                    Spacer()
                    FillingCrownProgress(start: ctx.state.start, end: ctx.state.end)
                }
                .padding(.horizontal, 16)

                VStack(alignment: .center, spacing: 2) {
                    Image("mountainFocusTitle")
                        .resizable()
                        .scaledToFit()
                        .frame(height: 22)
                        .accessibilityLabel(ctx.attributes.title)
                    Text(timerInterval: ctx.state.start...ctx.state.end, countsDown: true)
                        .monospacedDigit()
                        .font(.system(size: 32, weight: .bold, design: .rounded))
                        .multilineTextAlignment(.center)
                        .shadow(color: .black.opacity(0.6), radius: 3, y: 1)
                }
                .padding(.horizontal, 84)
            }
            .frame(maxWidth: .infinity)
            .frame(height: 96)
            .background {
                ZStack {
                    Color(red: 0.06, green: 0.14, blue: 0.11)
                    Image("focusBg")
                        .resizable()
                        .scaledToFill()
                    LinearGradient(
                        colors: [
                            Color(red: 0.05, green: 0.13, blue: 0.10).opacity(0.42),
                            Color(red: 0.04, green: 0.11, blue: 0.09).opacity(0.28),
                            Color(red: 0.04, green: 0.10, blue: 0.08).opacity(0.50)
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                }
                .clipped()
            }
            .activityBackgroundTint(Color(red: 0.06, green: 0.14, blue: 0.11))
            .foregroundStyle(.white)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Image(ctx.attributes.hero + "Face")
                        .resizable()
                        .scaledToFit()
                        .frame(width: 48, height: 48)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(timerInterval: ctx.state.start...ctx.state.end, countsDown: true)
                        .monospacedDigit()
                        .font(.system(size: 20, weight: .bold, design: .rounded))
                        .foregroundStyle(Color(red: 1.0, green: 0.93, blue: 0.72))
                        .multilineTextAlignment(.trailing)
                        .frame(width: 70, alignment: .trailing)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 6) {
                        Image("mountainFocusTitle")
                            .resizable()
                            .scaledToFit()
                            .frame(height: 18)
                        ProgressView(timerInterval: ctx.state.start...ctx.state.end, countsDown: false) {
                            EmptyView()
                        } currentValueLabel: {
                            EmptyView()
                        }
                        .tint(Color(red: 0.98, green: 0.82, blue: 0.30))
                    }
                    .padding(.horizontal, 6)
                }
            } compactLeading: {
                Image(ctx.attributes.hero + "Face")
                    .resizable()
                    .scaledToFit()
                    .frame(width: 22, height: 22)
            } compactTrailing: {
                Text(timerInterval: ctx.state.start...ctx.state.end, countsDown: true)
                    .monospacedDigit()
                    .font(.system(size: 13, weight: .semibold, design: .rounded))
                    .foregroundStyle(Color(red: 1.0, green: 0.91, blue: 0.62))
                    .multilineTextAlignment(.trailing)
                    .frame(width: 46, alignment: .trailing)
            } minimal: {
                Image(ctx.attributes.hero + "Face")
                    .resizable()
                    .scaledToFit()
                    .frame(width: 20, height: 20)
            }
            .keylineTint(Color(red: 0.98, green: 0.82, blue: 0.30))
        }
    }
}
