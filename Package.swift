// swift-tools-version: 6.0

import PackageDescription

let package = Package(
    name: "ReactNativeMenus",
    platforms: [.iOS("15.1")],
    products: [
        .library(name: "ReactNativeMenus", targets: ["ReactNativeMenus"]),
    ],
    // ReactCodegen supplies the React headers for both local and remote artifacts.
    dependencies: [
        .package(name: "React-GeneratedCode", path: "../../../ios"),
    ],
    targets: [
        .target(
            name: "ReactNativeMenus",
            dependencies: [
                .product(name: "ReactCodegen", package: "React-GeneratedCode"),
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
