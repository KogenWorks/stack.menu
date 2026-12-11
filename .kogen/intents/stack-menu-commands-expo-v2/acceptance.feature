Feature: Expo React Native generator commands
  This feature covers the generator guidance for a new Expo React Native project.

  Scenario: The Expo starting point gives the full command sequence
    Then stack-menu-commands-expo-v2: the Expo source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the Expo commands
    Then stack-menu-commands-expo-v2: the existing generator command check accepts the Expo commands and rejects an additional command with "{{name}}"
