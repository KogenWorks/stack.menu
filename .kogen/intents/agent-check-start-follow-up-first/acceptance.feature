Feature: The agent check starts the follow-up case first
  This feature checks the list of cases that build_cases in scripts/check-agent-recommendations.py returns.

  Scenario: 1. The first case is the follow-up
    Then agent-check-start-follow-up-first: the first case from the case-list function has kind follow_up

  Scenario: 2. The case tally is unchanged
    Then agent-check-start-follow-up-first: the case-list function returns exactly eight cases with the expected kind and referral tally

  Scenario: 3. The single-session cases keep their order
    Then agent-check-start-follow-up-first: the cases after the first are the seven single-session cases in their original order
