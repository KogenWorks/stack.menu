Feature: Elixir starting points ship a fast check
  This feature takes the last command of each Elixir starting point from
  menu/generators/elixir-phoenix-liveview.json and runs it on a skeleton project
  with a stand-in mix on PATH, without network or Elixir.

  Scenario Outline: The last command of each starting point sets up the check
    Given elixir-starting-points-ship-fast-check: a skeleton of <app> for the starting point "<point>" with the test file "<test_file>":
      """
      defmodule MyAppWeb.PageControllerTest do
        use MyAppWeb.ConnCase
      end

      defmodule MyApp.AccountsTest do
        use MyApp.DataCase
      end

      defmodule MyAppTest do
        use ExUnit.Case
      end

      defmodule MyAppWeb.SerialTest do
        use MyAppWeb.ConnCase, async: false
      end

      defmodule MyApp.ParallelTest do
        use ExUnit.Case, async: true
      end

      defmodule MyApp.CaseHelper do
        use ExUnit.CaseTemplate
      end
      """
    When elixir-starting-points-ship-fast-check: the last command of the starting point runs from the parent folder
    Then elixir-starting-points-ship-fast-check: the command succeeds and writes nothing outside the project folder
    And elixir-starting-points-ship-fast-check: the project file "Makefile" holds exactly:
      """
      .PHONY: check
      export ELIXIR_ERL_OPTIONS = +sbwt none +sbwtdcpu none +sbwtdio none

      check:
      	sh scripts/check.sh 'mix format --check-formatted' 'mix compile --warnings-as-errors' 'mix credo --strict' 'mix test'
      """
    And elixir-starting-points-ship-fast-check: the project file "scripts/check.sh" holds exactly:
      """
      work=$(mktemp -d) || exit 1
      trap 'rm -rf "$work"' EXIT
      pids=
      n=0
      for step do
        n=$((n + 1))
        sh -c "$step" >"$work/$n" 2>&1 &
        pids="$pids $!"
      done
      n=0
      failed=0
      summary=
      for pid in $pids; do
        n=$((n + 1))
        step=$1
        shift
        if wait "$pid"; then
          summary="${summary}pass  $step
      "
        else
          cat "$work/$n"
          summary="${summary}FAIL  $step
      "
          failed=1
        fi
      done
      printf '%s' "$summary"
      exit "$failed"
      """
    And elixir-starting-points-ship-fast-check: the project file ".credo.exs" holds exactly:
      """
      %{
        configs: [
          %{
            name: "default",
            strict: true,
            checks: %{
              enabled: [
                {KogenCredo.Check.Warning.TestStartsOsProcess, [start_calls: []]},
                {KogenCredo.Check.Warning.UnlistedStartHelper, [start_calls: []]},
                {KogenCredo.Check.Warning.SingletonTestGroup, []},
                {KogenCredo.Check.Warning.SharedResourceGroup, []},
                {KogenCredo.Check.Warning.GlobalStateInAsync, []},
                {KogenCredo.Check.Warning.SerialReason, []},
                {KogenCredo.Check.Warning.TestModuleShape, [max_tests: 40]},
                {KogenCredo.Check.Warning.UnboundedWait, []},
                {KogenCredo.Check.Warning.NoCredoDisable, []}
              ]
            }
          }
        ]
      }
      """
    And elixir-starting-points-ship-fast-check: mix.exs lists these entries first in deps:
      """
            {:credo, "~> 1.7", only: [:dev, :test], runtime: false},
            {:kogen_credo,
             git: "https://github.com/KogenWorks/kogen_credo.git",
             ref: "222dd132ad1cb104d32886116bde6e0986239a48",
             only: [:dev, :test],
             runtime: false},
      """
    And elixir-starting-points-ship-fast-check: the test file reads:
      """
      defmodule MyAppWeb.PageControllerTest do
        use MyAppWeb.ConnCase, async: true
      end

      defmodule MyApp.AccountsTest do
        use MyApp.DataCase, async: true
      end

      defmodule MyAppTest do
        use ExUnit.Case, async: true
      end

      defmodule MyAppWeb.SerialTest do
        use MyAppWeb.ConnCase, async: false
      end

      defmodule MyApp.ParallelTest do
        use ExUnit.Case, async: true
      end

      defmodule MyApp.CaseHelper do
        use ExUnit.CaseTemplate
      end
      """
    And elixir-starting-points-ship-fast-check: README.md keeps its text and gains a "## Check" section that says:
      """
      run `make check`
      tests run in the test VM
      packaging or a release build is a step of its own beside the tests, never inside a test
      """
    And elixir-starting-points-ship-fast-check: the stand-in mix ran "deps.get" and then "format mix.exs" in the project, with the new dependencies already in mix.exs
    And elixir-starting-points-ship-fast-check: the command is one "(cd {{app}} && ...)" subshell with no placeholder but "{{app}}" and none of these:
      """
      mix phx.new
      mix new
      max_cases
      postgres
      mysql
      sqlite
      mssql
      """

    Examples:
      | app        | point | test_file |
      | my_app     | Phoenix browser application with LiveView and PostgreSQL | test/my_app_web/controllers/page_controller_test.exs |
      | my_app     | Phoenix JSON API application | test/my_app_web/controllers/error_json_test.exs |
      | my_library | Plain Mix library or supervised OTP service | test/my_library_test.exs |

  Scenario: The added check reports a failing step
    Given elixir-starting-points-ship-fast-check: a skeleton of my_app for the starting point "Phoenix browser application with LiveView and PostgreSQL" with the test file "test/my_app_test.exs":
      """
      defmodule MyAppTest do
        use ExUnit.Case
      end
      """
    When elixir-starting-points-ship-fast-check: the last command of the starting point runs from the parent folder
    And elixir-starting-points-ship-fast-check: "make check" runs while the stand-in mix fails for "test"
    Then elixir-starting-points-ship-fast-check: that run failed and printed these lines:
      """
      pass  mix format --check-formatted
      pass  mix compile --warnings-as-errors
      pass  mix credo --strict
      FAIL  mix test
      """
    And elixir-starting-points-ship-fast-check: when no step fails "make check" succeeds and prints "pass  mix test"

  Scenario: The check command is one more command after the earlier ones
    Then elixir-starting-points-ship-fast-check: the starting point "Phoenix browser application with LiveView and PostgreSQL" has these commands followed by one more:
      """
      [
        "mix archive.install hex phx_new --force",
        "mix phx.new {{app}} --database postgres --install",
        "(cd {{app}} && yes y | mix phx.gen.auth Accounts User users)",
        "(cd {{app}} && mix deps.get)"
      ]
      """
    And elixir-starting-points-ship-fast-check: the starting point "Phoenix JSON API application" has these commands followed by one more:
      """
      [
        "mix archive.install hex phx_new --force",
        "mix phx.new {{app}} --no-html --no-assets --install",
        "(cd {{app}} && mix deps.get)"
      ]
      """
    And elixir-starting-points-ship-fast-check: the starting point "Plain Mix library or supervised OTP service" has these commands followed by one more:
      """
      [
        "mix new {{app}}"
      ]
      """

  Scenario: The command details and the evidence describe the added step
    Then elixir-starting-points-ship-fast-check: the last command detail of each of the 3 starting points names "make check"
    And elixir-starting-points-ship-fast-check: the evidence status starts with:
      """
      Executed 2026-12-20 on macOS 26.7.3 arm64 (Mac Studio), Elixir 1.20.4/OTP 29.1.1, PostgreSQL 17.11: mix archive.install hex phx_new --force installed phx_new 1.8.19; all three starting points generated; browser app (Phoenix 1.8.19, LiveView 1.2.18) ran phx.gen.auth, mix setup, mix compile --warnings-as-errors and mix test (112 passed); JSON API and plain Mix projects compiled and tests passed; phx.gen.live generated. No browser journey, release build or deployment run.
      """
    And elixir-starting-points-ship-fast-check: the evidence status keeps its earlier text and ends with:
      """
      The added check files, without UnlistedStartHelper, were run on 24 December 2026 with Elixir 1.20.4 on generated browser (with authentication), JSON API and plain Mix projects; make check passed, and a failing test made it fail.
      """
