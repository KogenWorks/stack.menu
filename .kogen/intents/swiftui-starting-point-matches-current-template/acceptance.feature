Feature: SwiftUI iOS starting point matches Xcode 27.2 template
  This feature verifies that the published SwiftUI iOS starting point create command sets the Xcode 27.2 application target concurrency and scene manifest settings, writes the asset catalog AccentColor contents file, and records the 2026-12-20 review date.

  Scenario: The app takes the template's concurrency settings
    Given swiftui-starting-point-matches-current-template: a fresh production build of the site
    Then swiftui-starting-point-matches-current-template: the published "swift-swiftui-ios" starting point "Xcode iOS App template" create command writes a project.yml with "SWIFT_DEFAULT_ACTOR_ISOLATION" set to "MainActor" and "SWIFT_APPROACHABLE_CONCURRENCY" set to "YES" in the application target base settings

  Scenario: The app declares its scenes and has an asset catalog
    Given swiftui-starting-point-matches-current-template: a fresh production build of the site
    Then swiftui-starting-point-matches-current-template: the published "swift-swiftui-ios" starting point "Xcode iOS App template" create command writes a project.yml with "INFOPLIST_KEY_UIApplicationSceneManifest_Generation" set to "YES" in the application target base settings and writes "Sources/Assets.xcassets/AccentColor.colorset/Contents.json"

  Scenario: The profile says it was run
    Given swiftui-starting-point-matches-current-template: a fresh production build of the site
    Then swiftui-starting-point-matches-current-template: the published "swift-swiftui-ios" profile has reviewed_on "2026-12-20"
