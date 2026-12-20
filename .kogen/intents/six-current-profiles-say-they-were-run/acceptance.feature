Feature: Six current profiles say they were run
  This feature verifies that the six generator profiles run on 20 Dec 2026 report the new review date and execution evidence in a fresh production build, and that the Elixir and FastAPI notes reflect the run.

  Scenario: Each of the six profiles says when it was run
    Given six-current-profiles-say-they-were-run: a fresh production build of the site
    Then six-current-profiles-say-they-were-run: each of these published profiles has reviewed_on "2026-12-20":
      | go-service              |
      | rust-cli                |
      | rust-service            |
      | elixir-phoenix-liveview |
      | python-fastapi          |
      | python-scripts-workers  |

  Scenario: None of the six still says it was not run
    Given six-current-profiles-say-they-were-run: a fresh production build of the site
    Then six-current-profiles-say-they-were-run: none of these published profiles has evidence_status containing "commands not executed":
      | go-service              |
      | rust-cli                |
      | rust-service            |
      | elixir-phoenix-liveview |
      | python-fastapi          |
      | python-scripts-workers  |

  Scenario: The two notes no longer deny the run
    Then six-current-profiles-say-they-were-run: "menu/generators/elixir-phoenix-liveview.json" does not contain "documentation-reviewed only"
    And six-current-profiles-say-they-were-run: "menu/generators/python-fastapi.json" does not contain "0.0.7 release" and contains "0.0.10 release"
