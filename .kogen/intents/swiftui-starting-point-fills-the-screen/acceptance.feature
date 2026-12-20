Feature: SwiftUI iOS starting point launch screen and iOS 26 target
  This feature verifies that the published SwiftUI iOS starting point create command declares a launch screen on the application target only and targets iOS 26.0.

  Scenario: The starting point's app declares a launch screen
    Given swiftui-starting-point-fills-the-screen: a fresh production build of the site
    Then swiftui-starting-point-fills-the-screen: the published "swift-swiftui-ios" starting point "Xcode iOS App template" create command writes a project.yml with "INFOPLIST_KEY_UILaunchScreen_Generation" set to "YES" in the application target base settings and absent from the test target

  Scenario: The starting point targets iOS 26
    Given swiftui-starting-point-fills-the-screen: a fresh production build of the site
    Then swiftui-starting-point-fills-the-screen: the published "swift-swiftui-ios" starting point "Xcode iOS App template" create command writes a project.yml with iOS deployment target "26.0"
