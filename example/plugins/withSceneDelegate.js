const { withAppDelegate, withInfoPlist } = require('expo/config-plugins');

// Expo SDK 57 still starts the window in AppDelegate. iOS 27 requires a scene.
module.exports = function withSceneDelegate(config) {
  config = withInfoPlist(config, (mod) => {
    mod.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default',
            UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
          },
        ],
      },
    };
    return mod;
  });

  return withAppDelegate(config, (mod) => {
    const source = mod.modResults.contents;
    if (source.includes('class SceneDelegate:')) return mod;

    const startup =
      / {4}window = UIWindow\(frame: UIScreen.main.bounds\)[\s\S]*?launchOptions: launchOptions\)/;
    if (!startup.test(source)) {
      throw new Error(
        'Review scene setup for the new Expo AppDelegate template'
      );
    }
    mod.modResults.contents =
      source.replace(startup, '') +
      `
final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
             options connectionOptions: UIScene.ConnectionOptions) {
    guard let scene = scene as? UIWindowScene,
          let app = UIApplication.shared.delegate as? AppDelegate else { return }
    let window = UIWindow(windowScene: scene)
    self.window = window
    app.window = window
    app.reactNativeFactory?.startReactNative(withModuleName: "main", in: window, launchOptions: nil)
    self.scene(scene, openURLContexts: connectionOptions.urlContexts)
  }

  func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
    for context in contexts {
      _ = UIApplication.shared.delegate?.application?(
        UIApplication.shared, open: context.url, options: [:])
    }
  }
}
`;
    return mod;
  });
};
