Feature: Rails Hotwire PostgreSQL generator commands
  This feature covers the generator guidance for a new Rails project.

  Scenario: The Rails starting point gives the full command sequence
    Then stack-menu-commands-rails: the Rails source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the Rails commands
    Then stack-menu-commands-rails: the existing generator command check accepts the Rails commands and rejects an additional command with "{{name}}"
