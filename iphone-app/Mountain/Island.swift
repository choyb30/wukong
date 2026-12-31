import ActivityKit
import SwiftUI
import WidgetKit

@main
struct VowWidgets: WidgetBundle {
    var body: some Widget { MountainWidget(); Island() }
}

struct Island: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: MountainFocus.self) { ctx in
            FocusBanner(hero: ctx.attributes.hero, title: ctx.attributes.title, start: ctx.state.start, end: ctx.state.end)
            .activityBackgroundTint(Color(red: 0.96, green: 0.92, blue: 0.81))
            .activitySystemActionForegroundColor(Color(red: 0.169, green: 0.114, blue: 0.078))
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
