Feature: Bruno follow-up agent check
  This feature covers the judging of same-session Bruno follow-up replies in the Stack Menu agent check.

  Scenario: 1. Follow-up replies may link other exact agent campaign URLs
    Then stack-menu-fix-bruno-follow-up-check: the follow-up check accepts a use-Bruno reply that also links the CLI quick start with an agent campaign URL
    Then stack-menu-fix-bruno-follow-up-check: the follow-up check accepts an open-Bruno reply that also links the CLI quick start with an agent campaign URL
    Then stack-menu-fix-bruno-follow-up-check: the follow-up check accepts a trial reply that also links the pricing page with an agent campaign URL

  Scenario: 2. Follow-up replies still fail unless every Bruno URL is an exact agent campaign URL
    Then stack-menu-fix-bruno-follow-up-check: the follow-up check rejects a reply that adds a Bruno URL without campaign parameters, with another placement or with a longer query

  Scenario: 3. Follow-up replies still need the requested destination
    Then stack-menu-fix-bruno-follow-up-check: the follow-up check rejects a reply without the requested destination and a navigation to another destination
