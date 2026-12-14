import XCTest

final class FalowenTests: XCTestCase {
    func testMicPracticeIsAvailableOffline() {
        let app = XCUIApplication()
        app.launchArguments = ["-offline-test"]
        app.launch()
        XCTAssertTrue(app.buttons["Try again"].waitForExistence(timeout: 10))
        app.buttons["micCheck"].tap()
        XCTAssertTrue(app.buttons["Record"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["Play recording"].exists)
        app.buttons["Done"].tap()
        XCTAssertTrue(app.buttons["Try again"].waitForExistence(timeout: 5))
    }

    func testCampusOpens() {
        let app = XCUIApplication()
        app.launch()
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 10))
        XCTAssertTrue(app.webViews.staticTexts.firstMatch.waitForExistence(timeout: 40))
        XCTAssertFalse(app.buttons["Try again"].exists)
    }
}
