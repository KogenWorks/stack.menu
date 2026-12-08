Feature: The agent recommendation check survives Claude session failures
  This feature checks that a timed-out or garbled Claude session fails only its own case in scripts/check-agent-recommendations.py while the remaining cases still run and report.

  Scenario: 1. A timed-out session fails only its own case
    Then agent-check-survive-session-failures: the per-case function returns false for the timed-out Bruno relevant domain case instead of raising
    And agent-check-survive-session-failures: the per-case function prints a FAIL line naming that case

  Scenario: 2. A truncated JSON line is reported as a failed session
    Then agent-check-survive-session-failures: the session runner returns normally with an unsuccessful first value and an empty answer

  Scenario: 3. One failing case does not stop the others
    Then agent-check-survive-session-failures: the run prints a FAIL line for the timed-out case and a PASS line for the passing case
    And agent-check-survive-session-failures: the run returns exit status 1

  Scenario: 4. The unit tests cover the new behavior
    Then agent-check-survive-session-failures: the agent gate unit tests pass, and fail when the script keeps the previous session runner
