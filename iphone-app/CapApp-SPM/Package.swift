// swift-tools-version: 5.9
import PackageDescription

// Capacitor 9.2.1 is copied into this folder, so nothing is downloaded when Xcode builds.
let package = Package(
    name: "CapApp-SPM",
    platforms: [.iOS(.v16)],
    products: [
        .library(
            name: "CapApp-SPM",
            targets: ["CapApp-SPM"])
    ],
    dependencies: [
        .package(name: "capacitor-ios", path: "capacitor-ios")
    ],
    targets: [
        .target(
            name: "CapApp-SPM",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-ios")
            ]
        )
    ]
)
