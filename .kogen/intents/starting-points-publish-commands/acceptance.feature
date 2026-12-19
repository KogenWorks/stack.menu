Feature: Starting points publish runnable commands
  This feature ensures every starting point in the Elixir Phoenix generator file publishes a runnable commands list that agrees with its command details while leaving optional generator choices like the database to the caller.

  Background:
    Given starting-points-publish-commands: a fresh production build of the site

  Scenario: The JSON API starting point publishes commands
    Then starting-points-publish-commands: the built generator file "elixir-phoenix-liveview" has a starting point "Phoenix JSON API application" with a non-empty commands list using "{{app}}"
    And starting-points-publish-commands: the "Phoenix JSON API application" commands create a Phoenix app without HTML and without assets and name no database

  Scenario: The plain Mix starting point publishes commands
    Then starting-points-publish-commands: the built generator file "elixir-phoenix-liveview" has a starting point "Plain Mix library or supervised OTP service" with a non-empty commands list using "{{app}}"

  Scenario: Details and commands agree
    Then starting-points-publish-commands: every starting point in the built generator file "elixir-phoenix-liveview" has app-creation commands in command_details matching commands apart from the app name placeholder
    And starting-points-publish-commands: neither "Phoenix JSON API application" nor "Plain Mix library or supervised OTP service" fixes a database in commands or command_details

  Scenario: The first starting point is unchanged
    Then starting-points-publish-commands: the built generator file "elixir-phoenix-liveview" starting point "Phoenix browser application with LiveView and PostgreSQL" has exactly these commands in order:
      """
      [
        "mix archive.install hex phx_new --force",
        "mix phx.new {{app}} --database postgres --install",
        "cd {{app}}",
        "yes y | mix phx.gen.auth Accounts User users",
        "mix deps.get"
      ]
      """

  Scenario: The repo's own checks still pass
    Then starting-points-publish-commands: the generator validation tests pass on the built site
