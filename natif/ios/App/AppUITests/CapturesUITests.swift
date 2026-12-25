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

    /// Attente large : au premier lancement, une machine de test partagée peut mettre plus d'une minute à démarrer WebKit.
    private func attendre(_ debut: String, _ s: TimeInterval = 120) -> XCUIElement {
        let e = element(debut)
        XCTAssertTrue(e.waitForExistence(timeout: s), "« \(debut) » absent de l'écran")
        return e
    }

    private func toucher(_ debut: String) {
        attendre(debut).tap()
    }

    private func onglet(_ nom: String) {
        let b = app.webViews.buttons.matching(NSPredicate(format: "label == %@", nom)).firstMatch
        XCTAssertTrue(b.waitForExistence(timeout: 60), "onglet \(nom) absent")
        b.tap()
    }

    /// Vrai si l'écran montre autre chose qu'un fond uni (sous l'heure, une couleur différente dans une ligne sur vingt).
    private func peint() -> Bool {
        guard let image = XCUIScreen.main.screenshot().image.cgImage else { return false }
        let l = 40, h = 80
        var px = [UInt8](repeating: 0, count: l * h * 4)
        guard let c = CGContext(data: &px, width: l, height: h, bitsPerComponent: 8, bytesPerRow: l * 4,
                                space: CGColorSpaceCreateDeviceRGB(),
                                bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return false }
        c.draw(image, in: CGRect(x: 0, y: 0, width: l, height: h))
        let fond = (h / 2) * l * 4
        var autres = 0
        for i in stride(from: 8 * l * 4, to: px.count, by: 4)
        where abs(Int(px[i]) - Int(px[fond])) + abs(Int(px[i + 1]) - Int(px[fond + 1])) > 24 { autres += 1 }
        return autres > l * h / 20
    }

    /// Attend que le jeu soit vraiment dessiné, et garde le temps mis depuis `debut` avec les captures.
    private func attendrePeint(depuis debut: Date, _ nom: String) {
        while !peint(), Date().timeIntervalSince(debut) < 180 { Thread.sleep(forTimeInterval: 0.25) }
        XCTAssertTrue(peint(), "l'écran est resté vide")
        let a = XCTAttachment(string: String(format: "%.1f s entre le lancement et le premier écran dessiné", Date().timeIntervalSince(debut)))
        a.name = "temps-" + nom
        a.lifetime = .keepAlways
        add(a)
    }

    /// Première ouverture de la journée : Koï fait le tour de l'écran, et un appui pendant ce temps ne fait que le passer.
    private func finOuverture() {
        Thread.sleep(forTimeInterval: 5)
    }

    private func capture(_ nom: String) {
        Thread.sleep(forTimeInterval: 2) // fin des animations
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
        var vocab: [String: Any] = [:]
        for (i, j) in ["こんにちは", "おはよう", "おやすみなさい", "すみません", "はい", "いいえ", "ごはん", "さかな", "にく", "すし", "しお"].enumerated() {
            vocab[j] = ["box": 1 + i % 5, "due": maintenant + jour * Double(1 + i % 5)]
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
            "scenes": ["d-bonjour": ["n": 2, "at": maintenant]], "vocab": vocab, "at": maintenant,
        ]
        return String(decoding: try JSONSerialization.data(withJSONObject: etat), as: UTF8.self)
    }

    /// Façons d'écrire un texte dans un argument de lancement : iOS lit chaque valeur comme une liste de propriétés, et
    /// une valeur qui commence par « { » n'arrive pas à l'appli comme du texte.
    private func arguments(_ texte: String) -> [String] {
        let echappe = texte.unicodeScalars.map { c -> String in
            switch c {
            case "\"": return "\\\""
            case "\\": return "\\\\"
            default: return c.isASCII ? String(c) : String(format: "\\U%04x", c.value)
            }
        }.joined()
        let xml = texte.replacingOccurrences(of: "&", with: "&amp;").replacingOccurrences(of: "<", with: "&lt;")
        return ["\"\(echappe)\"", "<string>\(xml)</string>"]
    }

    // MARK: - Tests (dans l'ordre alphabétique : le premier part d'une appli neuve)

    func test1PremierLancementEtProgressionGardee() {
        var debut = Date()
        app.launch()
        // « Par où commencer ? » (déjà choisi si le simulateur a dû recommencer ce test)
        let debutant = element("Je débute")
        if debutant.waitForExistence(timeout: 120) {
            attendrePeint(depuis: debut, "premier-lancement")
            finOuverture()
            capture("premier-lancement")
            debutant.tap()
            toucher("Quitter")
        }
        _ = attendre("Commencer la leçon")
        // objectif du jour : la première chose enregistrée (déjà choisi si le simulateur a dû recommencer ce test)
        if element("10 min").waitForExistence(timeout: 10) { element("10 min").tap() }
        _ = attendre("Objectif du jour")
        toucher("Commencer la leçon")
        toucher("Suivant")
        toucher("Tu connais")
        _ = attendre("Comment se lit ce kana")
        app.terminate()

        debut = Date()
        app.launch()
        _ = attendre("Objectif du jour")
        attendrePeint(depuis: debut, "deuxieme-lancement")
        XCTAssertFalse(element("Un objectif pour chaque jour").exists, "l'objectif choisi a été oublié")
    }

    func test2RappelQuotidien() {
        app.launch()
        _ = attendre("Réglages")
        finOuverture()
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

    func test3CapturesAppStore() throws {
        continueAfterFailure = true // une étape ratée n'empêche pas les captures suivantes
        let etat = try progression()
        for a in arguments(etat) {
            app.launchArguments = langue + ["-CapacitorStorage.hanko-kana-v1", a]
            let debut = Date()
            app.launch()
            _ = attendre("Commencer la leçon")
            attendrePeint(depuis: debut, "captures")
            finOuverture()
            if element("12 jours de suite").waitForExistence(timeout: 20) { break }
        }
        _ = attendre("12 jours de suite", 5) // la progression relue dans les préférences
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
        toucher("Lancer Pinceau")
        _ = attendre("Indice")
        let zone = attendre("Zone de dessin")
        zone.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.3))
            .press(forDuration: 0.05, thenDragTo: zone.coordinate(withNormalizedOffset: CGVector(dx: 0.72, dy: 0.34)))
        capture("4-pinceau")
        toucher("Quitter")

        onglet("Dialogues")
        toucher("Au konbini")
        for _ in 0..<3 { toucher("Continuer") }
        capture("5-dialogue")
        toucher("Quitter")

        toucher("Mots")
        _ = attendre("Thèmes")
        capture("7-mots")
        toucher("Apprendre")
        _ = attendre("Écouter")
        capture("8-mot")
        toucher("Quitter")

        onglet("Accueil")
        toucher("Commencer la leçon")
        toucher("Tu connais")
        _ = attendre("Comment se lit ce kana")
        capture("3-quiz")
    }
}
