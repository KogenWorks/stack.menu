Feature: Swift SwiftUI iOS generator commands
  This feature covers the generator guidance for a new Swift SwiftUI iOS project.

  Scenario: The Swift iOS starting point gives the full command sequence
    Then stack-menu-commands-swift-ios-v2: the Swift iOS source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the Swift iOS commands
    Then stack-menu-commands-swift-ios-v2: the existing generator command check accepts the Swift iOS commands and rejects an additional command with "{{name}}"
