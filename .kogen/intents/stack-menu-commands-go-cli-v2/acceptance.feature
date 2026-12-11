Feature: Go CLI generator commands
  This feature covers the generator guidance for a new Go CLI project.

  Scenario: The Go CLI starting point gives the full command sequence
    Then stack-menu-commands-go-cli-v2: the Go CLI source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the Go CLI commands
    Then stack-menu-commands-go-cli-v2: the existing generator command check accepts the Go CLI commands and rejects an additional command with "{{name}}"
