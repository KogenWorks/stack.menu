Feature: SwiftUI iOS starting point Info.plist generation
  This feature verifies that the published SwiftUI iOS starting point create command generates Info.plist for both targets without changing the rest of the starting point.

  Scenario: The published create command gives both targets a generated Info.plist
    Given swiftui-starting-point-tests-run: a fresh production build of the site
    Then swiftui-starting-point-tests-run: the published "swift-swiftui-ios" starting point "Xcode iOS App template" create command writes a project.yml with "GENERATE_INFOPLIST_FILE" set to "YES" for the application target and the unit-test target

  Scenario: The rest of the starting point is unchanged
    Given swiftui-starting-point-tests-run: a fresh production build of the site
    Then swiftui-starting-point-tests-run: the published "swift-swiftui-ios" starting point "Xcode iOS App template" has 4 commands and keeps these build, test and launch commands in order:
      """
      [
        "(cd {{app}} && xcodebuild build -project {{app}}.xcodeproj -scheme {{app}} -destination 'generic/platform=iOS Simulator' -derivedDataPath build)",
        "(cd {{app}} && xcodebuild test -project {{app}}.xcodeproj -scheme {{app}} -destination 'platform=iOS Simulator,name=iPhone 17' -derivedDataPath build)",
        "(cd {{app}} && xcrun simctl bootstatus 'iPhone 17' -b && xcrun simctl install 'iPhone 17' build/Build/Products/Debug-iphonesimulator/{{app}}.app && xcrun simctl launch 'iPhone 17' com.example.{{app}})"
      ]
      """
