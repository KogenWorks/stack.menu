Feature: Kotlin Compose Android generator commands
  The generator guidance supplies commands for a new Android project.

  Scenario: The Kotlin Android starting point gives the full command sequence
    Then stack-menu-commands-kotlin-android: the Kotlin Android source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the Kotlin Android commands
    Then stack-menu-commands-kotlin-android: the existing generator command check accepts the Kotlin commands and rejects an additional command with "{{name}}"
