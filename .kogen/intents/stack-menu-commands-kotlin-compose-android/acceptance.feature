Feature: Kotlin Compose Android generator commands
  This feature covers the generator guidance for a new Kotlin Compose Android project.

  Scenario: The Kotlin Android starting point gives the full command sequence
    Then stack-menu-commands-kotlin-compose-android: the first Kotlin Android starting point supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the Kotlin Android commands
    Then stack-menu-commands-kotlin-compose-android: the existing generator command check accepts the Kotlin Android commands and rejects an additional command with "{{name}}"
