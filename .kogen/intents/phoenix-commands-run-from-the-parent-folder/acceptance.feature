Feature: Phoenix commands run from the parent folder
  This feature verifies that no starting point of the published Elixir and Phoenix generator profile uses a standalone cd command and that post-creation commands run from the parent folder.

  Background:
    Given phoenix-commands-run-from-the-parent-folder: a fresh production build of the site

  Scenario: No starting point changes folder with a command of its own
    Then phoenix-commands-run-from-the-parent-folder: no starting point of the published "elixir-phoenix-liveview" profile has a command equal to "cd {{app}}"

  Scenario: The commands after project creation run from the parent folder
    Then phoenix-commands-run-from-the-parent-folder: the published "elixir-phoenix-liveview" first starting point commands end with:
      """
      [
        "(cd {{app}} && yes y | mix phx.gen.auth Accounts User users)",
        "(cd {{app}} && mix deps.get)",
        "(cd {{app}} && ...)"
      ]
      """
    And phoenix-commands-run-from-the-parent-folder: the published "elixir-phoenix-liveview" starting point "Phoenix JSON API application" has exact commands:
      """
      [
        "mix archive.install hex phx_new --force",
        "mix phx.new {{app}} --no-html --no-assets --install",
        "(cd {{app}} && mix deps.get)",
        "(cd {{app}} && ...)"
      ]
      """
    And phoenix-commands-run-from-the-parent-folder: the published "elixir-phoenix-liveview" starting point "Plain Mix library or supervised OTP service" has exact commands:
      """
      [
        "mix new {{app}}",
        "(cd {{app}} && ...)"
      ]
      """
