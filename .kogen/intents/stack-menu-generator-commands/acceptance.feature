Feature: Fetchable generator commands per stack
  This feature gives tools exact starting commands for the Phoenix stack, publishes every generator file at a stable address and keeps bad commands out of the catalogue.

  Background:
    Given stack-menu-generator-commands: a fresh production build

  Scenario: The Phoenix entry carries exact commands
    Then stack-menu-generator-commands: the first starting point of "elixir-phoenix-liveview" has exactly these commands in order:
      """
      [
        "mix archive.install hex phx_new --force",
        "mix phx.new {{app}} --database postgres --install",
        "cd {{app}}",
        "yes y | mix phx.gen.auth Accounts User users",
        "mix deps.get"
      ]
      """

  Scenario: Every generator file is published
    Then stack-menu-generator-commands: every generator source file is published in the build output as a generators directory file named after its profile with identical JSON

  Scenario: Bad commands are caught
    Then stack-menu-generator-commands: in a scratch copy a commands entry containing "mix phx.new {{name}}" makes the scenario checks fail and name "elixir-phoenix-liveview.json"
    And stack-menu-generator-commands: in a scratch copy a commands entry that is the number 42 makes the scenario checks fail and name "elixir-phoenix-liveview.json"

  Scenario: Existing pages are unchanged
    Then stack-menu-generator-commands: each guide page still shows every command object of its generator file with its working directory and purpose
    And stack-menu-generator-commands: the combined generators.json lists each profile exactly as its published file
