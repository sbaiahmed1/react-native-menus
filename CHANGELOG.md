# Changelog

## [1.0.0](https://github.com/sbaiahmed1/react-native-menus/compare/v0.6.0...v1.0.0) (2026-12-27)


### Features

* add keyboard typeahead to Android and web menus ([c53cc12](https://github.com/sbaiahmed1/react-native-menus/commit/c53cc126cdd31f0f6b6de5519cdc44eeacd1790f))
* add opt-in touch search to iOS, Android and web menus ([c142476](https://github.com/sbaiahmed1/react-native-menus/commit/c142476d9f8b9fc4973cfd0012e953f7e1817fe4))
* add remote search, image icons, previews and controlled menus ([e08ef03](https://github.com/sbaiahmed1/react-native-menus/commit/e08ef03b894e5667ebf9a81afc0f84386856f65d))
* load menu items on demand on iOS, Android and web ([304daee](https://github.com/sbaiahmed1/react-native-menus/commit/304daeeeb3df8d72932937db60dc22e684caf0b7))
* mix actions, checkboxes and radio buttons in one menu ([996bab4](https://github.com/sbaiahmed1/react-native-menus/commit/996bab4634b2c53560283e2c7825827fa7b626e6))
* support inline menu sections on iOS, Android and web ([3aa5194](https://github.com/sbaiahmed1/react-native-menus/commit/3aa51940ab8cd17aa9ac8301467d648ad2f97603))
* support primary taps on long-press menu triggers ([94ea033](https://github.com/sbaiahmed1/react-native-menus/commit/94ea0331f64dfa07a473a73833f9fa90806e1106))


### Bug Fixes

* **android:** move accessibility focus to empty menu results ([f6c031d](https://github.com/sbaiahmed1/react-native-menus/commit/f6c031d7af3048b56715ea25f8bef17d90c6e317))
* **android:** retain keyboard focus on Back when disabled rows refresh ([f0aa06c](https://github.com/sbaiahmed1/react-native-menus/commit/f0aa06c09b7957e0bce56cc3d6f332dbee31526c))
* deliver pending close on unmount and stabilize touch test interactions ([f688456](https://github.com/sbaiahmed1/react-native-menus/commit/f6884561e2dee96d142bf086f6b7862dab0a16bb))
* **example:** use the default width for Android dialogs ([73a8186](https://github.com/sbaiahmed1/react-native-menus/commit/73a818698cef6c8f95eb860a8d97597b143b7548))
* expose inline section hints and restore preview separators ([3251f6d](https://github.com/sbaiahmed1/react-native-menus/commit/3251f6d494ee1a59c7a2c68b77c8dc35a1094f6d))
* handle AltGr and multiword menu searches ([6b9fe6f](https://github.com/sbaiahmed1/react-native-menus/commit/6b9fe6f3b5899d5eff6c877a54240b8d0445bf63))
* handle style-only iOS anchors and bound remote menu data ([f8b7af3](https://github.com/sbaiahmed1/react-native-menus/commit/f8b7af363a7d7dfca00fd494ea739960e923d369))
* **ios:** reset menu state when Fabric recycles a trigger ([78f7387](https://github.com/sbaiahmed1/react-native-menus/commit/78f73875ad77706aa546813ea7613dba0c28e5cf))
* **ios:** use the laid-out host as the menu anchor ([42027e7](https://github.com/sbaiahmed1/react-native-menus/commit/42027e7f4d79d38c44e0dfe1f6f3a926d3046294))
* isolate async menu dismissals and preserve focus and selection labels ([53ffc20](https://github.com/sbaiahmed1/react-native-menus/commit/53ffc20de22f127a244b4e5bc0e623d96dd16624))
* keep clear and cancel tappable in narrow search panels ([50edad4](https://github.com/sbaiahmed1/react-native-menus/commit/50edad41bb223d4789969725b02742cde27eb482))
* preserve search callbacks and refs, support rotation and radio navigation ([0ac5d5b](https://github.com/sbaiahmed1/react-native-menus/commit/0ac5d5b0aa65dd639c8039e1127a21ba61d3528e))
* preserve selection and improve menu accessibility ([83043e9](https://github.com/sbaiahmed1/react-native-menus/commit/83043e9c6c2d369e20bcf25127d065efa3714227))
* preserve tap and hold during unrelated scrolling ([21c7414](https://github.com/sbaiahmed1/react-native-menus/commit/21c7414c20c3221087286cb629b0c2d85633f09b))
* publish compatible menu types and speed up large searches ([efe63f5](https://github.com/sbaiahmed1/react-native-menus/commit/efe63f5d5beb372fb91c4c0f747f35fb707e48a4))
* recover menu visibility and keep remote search available ([5804db8](https://github.com/sbaiahmed1/react-native-menus/commit/5804db895c1c59ec71882da69e087b606efcc13b))
* **types:** preserve compatibility with existing MenuCapabilities objects ([58b2d10](https://github.com/sbaiahmed1/react-native-menus/commit/58b2d10eec33e37cdee32b90f58459e89787ea1d))
* **web:** cancel holds across shadow boundaries ([142b3c4](https://github.com/sbaiahmed1/react-native-menus/commit/142b3c45b9a829e4e82d4e9f4b3e7efe7fbef805))

## [0.6.0](https://github.com/sbaiahmed1/react-native-menus/compare/v0.5.1...v0.6.0) (2026-12-24)


### Features

* add disabled menu items, separators, lifecycle events and long press ([a89f3cf](https://github.com/sbaiahmed1/react-native-menus/commit/a89f3cfd71227c4ef68891fc0cb4666ab1973011))
* add inline iOS sections and configurable native menu presentation ([1208963](https://github.com/sbaiahmed1/react-native-menus/commit/1208963f398797025627a7c3e326efe4b6e0378d))
* add nested menus, multi-selection and anchored menu styling ([b89c709](https://github.com/sbaiahmed1/react-native-menus/commit/b89c7095ac4067be43919c4d5ec364d5718ade1e))
* expose menu capabilities and optional native haptics ([633fb01](https://github.com/sbaiahmed1/react-native-menus/commit/633fb01a8878e2c26a6bbcd74ca9408840602cd2))
* **ios:** support React Native Swift Package Manager autolinking ([16bd7fb](https://github.com/sbaiahmed1/react-native-menus/commit/16bd7fbfcf2526c42aa3aceb6f275af7398ad03d))
* support controlled on, off and mixed states for menu actions ([e6b1475](https://github.com/sbaiahmed1/react-native-menus/commit/e6b1475b9bfbb2e05d495dcaecf9f68ed73f74ef))
* support MenuView on React Native Web ([4c19f21](https://github.com/sbaiahmed1/react-native-menus/commit/4c19f21022fc4689d33e56fe1e0594ac4e70e70d))
* support native drawable and asset catalog menu icons ([143b6b4](https://github.com/sbaiahmed1/react-native-menus/commit/143b6b4cde61bacc0ade4542a0f7b21cbfe7edbb))
* support native drawable and asset catalog menu icons ([6b90436](https://github.com/sbaiahmed1/react-native-menus/commit/6b90436c09106b1f59ecfc12a1442236f96c44e8))
* **web:** refine submenu spacing, selection marks and hover transitions ([686c2da](https://github.com/sbaiahmed1/react-native-menus/commit/686c2da44b40fa6bc3668e8e739ca354f0e4ecf8))


### Bug Fixes

* **android:** carry pending menu scroll through successive layouts ([936e669](https://github.com/sbaiahmed1/react-native-menus/commit/936e669e1e8bdbd108c045e551651d47f5be6507))
* **android:** focus the first enabled action independently of touch mode ([546c966](https://github.com/sbaiahmed1/react-native-menus/commit/546c9662f88a0e2d0c24301925486e165fa7cb3e))
* **android:** focus the first readable menu row when all actions are disabled ([68688ae](https://github.com/sbaiahmed1/react-native-menus/commit/68688ae3ce59bb922fc6dbf0d1b767129ba7ad6f))
* **android:** resolve the current accessibility target after menu updates ([06514f6](https://github.com/sbaiahmed1/react-native-menus/commit/06514f6217963dff92968f6592e6c9a9bab7d02c))
* **android:** restore keyboard focus by identifier across menu updates ([aaa3c01](https://github.com/sbaiahmed1/react-native-menus/commit/aaa3c0150f16d4b0a6d351e8f3e2795f23f10a9a))
* **android:** update mixed indicators in place and avoid conflicting announcements ([c273f80](https://github.com/sbaiahmed1/react-native-menus/commit/c273f80858fa0166084a03d695e1124443cc9029))
* apply anchor offsets on mount and size changes to visible menus ([280ba4b](https://github.com/sbaiahmed1/react-native-menus/commit/280ba4b9dc5dcdaac69091f568786bf7fbe46509))
* distinguish empty identifiers from an absent selection ([c0f9d96](https://github.com/sbaiahmed1/react-native-menus/commit/c0f9d96e526f5026a06f994d95e55e72b1601a8e))
* **docs:** scope copy button styles to preserve picker contrast ([0d461c8](https://github.com/sbaiahmed1/react-native-menus/commit/0d461c8dc1048666675ef8d87198ac26a3dad2fa))
* guard iOS subtitles and improve menu accessibility guidance and controls ([5f2a229](https://github.com/sbaiahmed1/react-native-menus/commit/5f2a2292c0daf214a3328ef1dfe9a18e352a98ef))
* improve native menu focus, scrolling, theming and keyboard controls ([7a5ea36](https://github.com/sbaiahmed1/react-native-menus/commit/7a5ea36967a971ea245696b5d40d63d3e6985c45))
* **ios:** resolve React headers through codegen for remote SwiftPM builds ([fb9d675](https://github.com/sbaiahmed1/react-native-menus/commit/fb9d675030241df4d5adeaf753875344781c9625))
* **ios:** retain the accessibility label for an empty selection ID ([3305477](https://github.com/sbaiahmed1/react-native-menus/commit/33054774fa32522ce486dc543385f7450ce30c7c))
* keep actions reachable and update open menu presentation ([6ddc30f](https://github.com/sbaiahmed1/react-native-menus/commit/6ddc30f7f1d9fdcfe1f9d569d82f0d0052ef340a))
* preserve asset colors and handle absent icon sizes ([428a36b](https://github.com/sbaiahmed1/react-native-menus/commit/428a36b2c66e644363394e5df46706b84c6a5870))
* preserve asset colors and handle absent icon sizes ([2645908](https://github.com/sbaiahmed1/react-native-menus/commit/264590848be226dd8c5ba56939d3f8d043ace94e))
* preserve mixed selection scroll, popup state and trigger labels ([2da38b7](https://github.com/sbaiahmed1/react-native-menus/commit/2da38b78cfb217275440af5c152a47868f5e3f74))
* respect trigger layout direction without losing the Android touch overlay ([6577a31](https://github.com/sbaiahmed1/react-native-menus/commit/6577a313cb115bc2cd12a09ccd9e0a9dba45a830))
* **web:** preserve menu focus and honor trigger, dialog and selection semantics ([88762fa](https://github.com/sbaiahmed1/react-native-menus/commit/88762fad93b71ceb63c983ebba93850cc9cdccdb))
* **web:** preserve viewport positioning in transformed dialogs and avoid SSR layout effects ([2aadfd6](https://github.com/sbaiahmed1/react-native-menus/commit/2aadfd630854b39552979146d91e2f5b1ebb41f6))
* **website:** improve theme contrast, mobile controls and keyboard navigation ([e605e7e](https://github.com/sbaiahmed1/react-native-menus/commit/e605e7eb498e1e6b91846e165c8d3402cfe15fcd))


### Documentation

* announce web support, nested menus and multi-select in 0.6.0 ([0ec2adb](https://github.com/sbaiahmed1/react-native-menus/commit/0ec2adb80e543c3e24b58f488b665f7f8b1e42bc))
* clarify Android tooltip divider support on separatorBefore ([f002898](https://github.com/sbaiahmed1/react-native-menus/commit/f002898ef7f84b5e9903e5fac9913c7a2ab76e71))
* explain when to choose React Native Menus and compare alternatives ([f787546](https://github.com/sbaiahmed1/react-native-menus/commit/f7875465e4a999cfc6f33dfc11ebac0647f8d5dd))
* publish menus website, playground and API reference with GitHub Pages ([661077b](https://github.com/sbaiahmed1/react-native-menus/commit/661077bac9e95fdf69016553c53bc1cffe0f5126))
* show iOS and Android menu interactions in the README ([d38ad50](https://github.com/sbaiahmed1/react-native-menus/commit/d38ad502d4ff847de72eed1c174188d5983d3fac))
* show menu selection in the SwiftPM test app ([d12a56d](https://github.com/sbaiahmed1/react-native-menus/commit/d12a56d680da48d0f402ca377fc40986794f4f43))
