import XCTest

/// Lance la vraie appli dans un simulateur : premier lancement, progression gardée, rappel quotidien, et captures
/// d'écran pour l'App Store. Lancé par .github/workflows/ios.yml, qui récupère les captures.
final class CapturesUITests: XCTestCase {
    private let app = XCUIApplication()
    private let langue = ["-AppleLanguages", "(fr)", "-AppleLocale", "fr_FR"]

    override func setUp() {
        continueAfterFailure = false
        app.launchArguments = langue
    }

    // MARK: - Outils

    private func element(_ debut: String) -> XCUIElement {
        app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", debut)).firstMatch
    }

    private func attendre(_ debut: String, _ s: TimeInterval = 30) -> XCUIElement {
        let e = element(debut)
        XCTAssertTrue(e.waitForExistence(timeout: s), "« \(debut) » absent de l'écran")
        return e
    }

    private func toucher(_ debut: String) {
        attendre(debut).tap()
    }

    private func onglet(_ nom: String) {
        let b = app.webViews.buttons.matching(NSPredicate(format: "label == %@", nom)).firstMatch
        XCTAssertTrue(b.waitForExistence(timeout: 30), "onglet \(nom) absent")
        b.tap()
    }

    private func capture(_ nom: String) {
        Thread.sleep(forTimeInterval: 1.2) // fin des animations
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = nom
        a.lifetime = .keepAlways
        add(a)
    }

    /// Une progression réaliste, datée d'aujourd'hui. Passée comme préférence : c'est la copie que l'appli relit à
    /// l'ouverture (src/native/coffre.js).
    private func progression() throws -> String {
        let maintenant = Date().timeIntervalSince1970 * 1000, jour = 86_400_000.0
        var learned: [String: Any] = [:]
        for (i, c) in "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげご".enumerated() {
            let box = 1 + (i * 7) % 6
            learned[String(c)] = ["box": box, "due": i % 6 == 0 ? maintenant - 1000 : maintenant + jour * Double(1 + i % 5)]
        }
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        let date = { (d: Double) in f.string(from: Date(timeIntervalSinceNow: d * 86_400)) }
        let done = ["h-a", "h-ka", "h-sa", "h-ta", "h-na", "h-ha", "h-ma", "h-ya", "h-ra", "h-wa", "h-ga"]
        let etat: [String: Any] = [
            "learned": learned,
            "done": Dictionary(uniqueKeysWithValues: done.map { ($0, true) }),
            "tests": ["h1": 93], "xp": 1240, "streak": 12, "last": date(-1), "goal": 10,
            "days": [date(0): 372], "stamps": [date(-1): true, date(-2): true, date(-3): true],
            "scenes": ["d-bonjour": ["n": 2, "at": maintenant]], "at": maintenant,
        ]
        return String(decoding: try JSONSerialization.data(withJSONObject: etat), as: UTF8.self)
    }

    // MARK: - Tests

    func testPremierLancementEtProgressionGardee() {
        app.launch()
        _ = attendre("Commencer la leçon")
        capture("premier-lancement")
        toucher("10 min") // objectif du jour : la première chose enregistrée
        _ = attendre("Objectif du jour")
        toucher("Commencer la leçon")
        toucher("Suivant")
        toucher("Tu connais")
        _ = attendre("Comment se lit ce kana")
        app.terminate()

        app.launch()
        _ = attendre("Objectif du jour")
        XCTAssertFalse(element("Un objectif pour chaque jour").exists, "l'objectif choisi a été oublié")
    }

    func testRappelQuotidien() {
        app.launch()
        toucher("Réglages")
        let rappel = attendre("Rappel quotidien")
        rappel.tap()
        let alerte = XCUIApplication(bundleIdentifier: "com.apple.springboard").alerts.firstMatch
        if alerte.waitForExistence(timeout: 10) {
            let oui = alerte.buttons.matching(NSPredicate(format: "label IN %@", ["Autoriser", "Allow"])).firstMatch
            XCTAssertTrue(oui.exists)
            oui.tap()
        }
        _ = attendre("Heure du rappel")
        capture("rappel")
    }

    func testCapturesAppStore() throws {
        app.launchArguments = langue + ["-CapacitorStorage.hanko-kana-v1", try progression()]
        app.launch()
        _ = attendre("Commencer la leçon")
        XCTAssertTrue(element("12 jours de suite").exists, "progression pas relue depuis les préférences")
        capture("1-accueil")

        onglet("Tableau")
        attendre("ma, ").press(forDuration: 0.9)
        _ = attendre("Le kana")
        Thread.sleep(forTimeInterval: 3) // tracé animé du kana
        capture("2-carte")
        toucher("Fermer")
        Thread.sleep(forTimeInterval: 1)
        capture("6-tableau")

        onglet("Entraîner")
        onglet("Pinceau")
        toucher("Prendre le pinceau")
        _ = attendre("Indice")
        let zone = attendre("Zone de dessin")
        zone.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.3))
            .press(forDuration: 0.05, thenDragTo: zone.coordinate(withNormalizedOffset: CGVector(dx: 0.72, dy: 0.34)))
        capture("4-pinceau")
        toucher("Quitter")

        onglet("Dialogues")
        toucher("Au konbini")
        toucher("Continuer")
        capture("5-dialogue")
        toucher("Quitter")

        onglet("Accueil")
        toucher("Commencer la leçon")
        toucher("Tu connais")
        _ = attendre("Comment se lit ce kana")
        capture("3-quiz")
    }
}
