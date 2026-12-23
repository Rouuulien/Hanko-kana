import Capacitor
import UIKit

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }
        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = HankoViewController()
        window?.makeKeyAndVisible()
        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: options)
    }

    func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: contexts)
    }

    func scene(_ scene: UIScene, continue activity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: activity)
    }
}

/// Le jeu en plein écran. Entre l'écran d'ouverture et le premier affichage, et derrière un défilement tiré trop loin,
/// on voit l'eau du bassin (couleur « Eau », jour et soir), jamais un écran blanc.
final class HankoViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        let eau = UIColor(named: "Eau")
        webView?.isOpaque = false
        webView?.backgroundColor = eau
        webView?.scrollView.backgroundColor = eau
    }
}
