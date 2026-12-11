Feature: Rust CLI generator commands
  This feature covers the generator guidance for a new Rust CLI project.

  Scenario: The Rust CLI starting point gives the full command sequence
    Then stack-menu-commands-rust-cli: the Rust CLI source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the Rust CLI commands
    Then stack-menu-commands-rust-cli: the existing generator command check accepts the Rust CLI commands and rejects an additional command with "{{name}}"
