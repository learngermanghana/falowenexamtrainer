import XCTest

final class FalowenTests: XCTestCase {
    override func tearDown() {
        let app = XCUIApplication()
        if app.state == .runningForeground {
            XCUIDevice.shared.press(.home)
            _ = app.wait(for: .runningBackground, timeout: 3)
        }
        if app.state != .notRunning { app.terminate() }
        super.tearDown()
    }

    private func capture(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }

    func testLevelUpgradeIsUnavailable() {
        let app = launch("-upgrade-test")
        XCTAssertTrue(app.staticTexts["Purchases unavailable in this beta"].waitForExistence(timeout: 10))
        XCTAssertFalse(app.webViews.firstMatch.exists)
    }

    func testCheckoutIsUnavailable() {
        let app = launch("-checkout-test")
        XCTAssertTrue(app.staticTexts["Purchases unavailable in this beta"].waitForExistence(timeout: 10))
        XCTAssertFalse(app.webViews.firstMatch.exists)
        app.buttons["Return to learning"].tap()
        XCTAssertTrue(app.webViews.staticTexts.firstMatch.waitForExistence(timeout: 45))
    }

    func testOfflineLanguageDrills() {
        let app = launch("-offline-test")
        app.buttons["micCheck"].tap()
        let topics = app.segmentedControls.firstMatch
        XCTAssertTrue(topics.waitForExistence(timeout: 8))
        topics.buttons["Kiswahili"].tap()
        XCTAssertTrue(app.staticTexts["Habari yako?"].exists)
        topics.buttons["Deutsch"].tap()
        XCTAssertTrue(app.staticTexts["Hallo, ich heiße Lukas."].exists)
    }

    func testPrivacyMenu() {
        let app = launch("-offline-test")
        app.buttons["Privacy and help"].tap()
        XCTAssertTrue(app.buttons["Account deletion options"].waitForExistence(timeout: 8))
        app.buttons["Privacy policy"].tap()
        let policy = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", "Privacy Policy")).firstMatch
        XCTAssertTrue(policy.waitForExistence(timeout: 45))
    }

    func testMicPracticeIsAvailableOffline() {
        let app = XCUIApplication()
        app.launchArguments = ["-offline-test"]
        app.launch()
        XCTAssertTrue(app.buttons["Try again"].waitForExistence(timeout: 10))
        app.buttons["micCheck"].tap()
        XCTAssertTrue(app.buttons["Record"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["Play recording"].exists)
        sleep(1)
        capture("Falowen-Mic")
        app.buttons["Done"].tap()
        XCTAssertTrue(app.buttons["Try again"].waitForExistence(timeout: 5))
    }

    private func launch(_ argument: String) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = [argument]
        app.launch()
        return app
    }

    private func verifyPage(_ argument: String, _ pattern: String) {
        let app = launch(argument)
        let match = app.webViews.descendants(matching: .any)
            .matching(NSPredicate(format: "label MATCHES[c] %@", pattern)).firstMatch
        XCTAssertTrue(match.waitForExistence(timeout: 45), "Expected page content for " + argument)
        XCTAssertFalse(app.buttons["Try again"].exists)
        XCTAssertTrue(app.buttons["micCheck"].isHittable)
        if ["-games-test", "-exam-test", "-swahili-test"].contains(argument) {
            sleep(3)
            capture("Falowen" + argument)
        }
    }

    func testLoginForm() {
        let app = launch("-login-test")
        XCTAssertTrue(app.webViews.secureTextFields.firstMatch.waitForExistence(timeout: 45))
        XCTAssertTrue(app.webViews.textFields.firstMatch.exists)
    }

    func testRegistrationEntry() {
        verifyPage("-signup-test", ".*(sign up|signup|create.*account|register|enrol|email|start.*trial).*")
    }

    func testGermanExamPractice() {
        verifyPage("-exam-test", ".*(Goethe|A1|Lesen|Hören).*")
    }

    func testKiswahiliLesson() {
        verifyPage("-swahili-test", ".*(Kiswahili|Swahili|Salamu|Habari).*")
    }

    func testGamesEntry() {
        verifyPage("-games-test", ".*(games|Lukas|adventure|play now).*")
    }

    func testRecordingAndDiscard() {
        let app = launch("-offline-test")
        app.buttons["micCheck"].tap()
        let record = app.buttons["Record"]
        XCTAssertTrue(record.waitForExistence(timeout: 8))
        record.tap()
        let stop = app.buttons["Stop"]
        guard stop.waitForExistence(timeout: 10) else {
            XCTFail("Recorder did not start on simulator")
            return
        }
        sleep(2)
        stop.tap()
        let play = app.buttons["Play recording"]
        XCTAssertTrue(play.waitForExistence(timeout: 5))
        play.tap()
        sleep(1)
        XCTAssertFalse(app.staticTexts["Couldn’t play the recording."].exists)
        XCTAssertFalse(app.staticTexts["Please record again."].exists)
        app.buttons["Done"].tap()
        app.buttons["micCheck"].tap()
        XCTAssertTrue(record.waitForExistence(timeout: 5))
        XCTAssertFalse(play.exists)
    }

    func testLandscapeControls() {
        let app = launch("-offline-test")
        defer { XCUIDevice.shared.orientation = .portrait }
        XCUIDevice.shared.orientation = .landscapeLeft
        XCTAssertTrue(app.buttons["micCheck"].waitForExistence(timeout: 8))
        XCTAssertGreaterThan(app.frame.width, app.frame.height)
        XCTAssertTrue(app.buttons["micCheck"].isHittable)
        XCTAssertTrue(app.buttons["Home"].isHittable)
        XCTAssertTrue(app.buttons["Try again"].isHittable)
    }

    func testCampusOpens() {
        let app = XCUIApplication()
        app.launch()
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 10))
        XCTAssertTrue(app.webViews.staticTexts.firstMatch.waitForExistence(timeout: 40))
        XCTAssertFalse(app.buttons["Try again"].exists)
    }
}
