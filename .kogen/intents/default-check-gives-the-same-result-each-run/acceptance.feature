Feature: Default check does not run the agent recommendation eval
  This feature verifies that the default check script in package.json runs the site build, scenario tests and compiler validation without invoking the Claude-based agent eval, while keeping check:agent unchanged.

  Scenario: The default check does not need a language model
    Given default-check-gives-the-same-result-each-run: a disposable copy of the project
    When default-check-gives-the-same-result-each-run: the check script runs with STACK_MENU_CHECK_AGENT=1 and no claude on PATH
    Then default-check-gives-the-same-result-each-run: the check script exits with status 0
    And default-check-gives-the-same-result-each-run: the check output shows the site build, scenario tests and compiler validation passed

  Scenario: The eval stays available on its own command
    Then default-check-gives-the-same-result-each-run: the check:agent script in package.json is "npm run build && python3 scripts/check-agent-recommendations.py"
    And default-check-gives-the-same-result-each-run: the check script in package.json does not contain "check-agent-recommendations"
