import XCTest
// Turns a real simulator sideways and checks what the app does with it.
final class TurnTests: XCTestCase {
    @MainActor func testTurning() {
        continueAfterFailure = true
        let app = XCUIApplication(), phone = XCUIDevice.shared
        func at(_ stage: String, wide: Bool) {
            XCTAssert(app.staticTexts["STAGE " + stage].firstMatch.waitForExistence(timeout: 90), "never reached " + stage)
            sleep(3)
            let f = app.frame
            print("TURN \(stage) \(Int(f.width))x\(Int(f.height)) expected \(wide ? "sideways" : "upright") \((f.width > f.height) == wide ? "OK" : "WRONG")")
            XCTAssertEqual(f.width > f.height, wide, stage)
            let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot(), quality: .medium)
            shot.name = stage; shot.lifetime = .keepAlways; add(shot)
        }
        phone.orientation = .landscapeLeft
        app.launch()
        at("home", wide: false)
        phone.orientation = .portrait; sleep(1); phone.orientation = .landscapeRight
        at("home-again", wide: false)
        at("start", wide: false)
        at("game", wide: true)
        phone.orientation = .portrait; sleep(2)
        XCTAssert(app.frame.height > app.frame.width, "the game does not turn upright")
        phone.orientation = .landscapeLeft
        at("pause", wide: true)
        at("back", wide: false)
        phone.orientation = .portrait
    }
}
