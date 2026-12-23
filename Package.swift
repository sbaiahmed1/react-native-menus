// swift-tools-version: 6.0

import PackageDescription

let package = Package(
    name: "ReactNativeMenus",
    platforms: [.iOS("15.1")],
    products: [
        .library(name: "ReactNativeMenus", targets: ["ReactNativeMenus"]),
    ],
    // React Native resolves these relative to the app's autolinked package.
    dependencies: [
        .package(name: "ReactNative", path: "../../../../xcframeworks"),
        .package(name: "React-GeneratedCode", path: "../../../ios"),
    ],
    targets: [
        .target(
            name: "ReactNativeMenus",
            dependencies: [
                .product(name: "ReactHeaders", package: "ReactNative"),
                .product(name: "ReactNativeHeaders", package: "ReactNative"),
                .product(name: "ReactNativeDependenciesHeaders", package: "ReactNative"),
                .product(name: "ReactAppHeaders", package: "React-GeneratedCode"),
            ],
            path: "ios",
            sources: ["MenuView.mm"],
            cxxSettings: [
                .define("DEBUG", .when(configuration: .debug)),
                .define("NDEBUG", .when(configuration: .release)),
            ]
        ),
    ],
    cxxLanguageStandard: .cxx20
)
