Feature: Rust service generator commands
  This feature covers the generator guidance for a new Rust binary service project.

  Scenario: The Rust service starting point gives the full command sequence
    Then stack-menu-commands-rust-service: the Rust service source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the Rust service commands
    Then stack-menu-commands-rust-service: the existing generator command check accepts the Rust service commands and rejects an additional command with "{{name}}"
