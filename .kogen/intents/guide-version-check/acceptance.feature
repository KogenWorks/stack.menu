Feature: Guide version manifest and offline checker
  This feature verifies the guide version manifest, the offline and fixture-based checker CLI, all 12 feed parsers, validation errors, and the offline scenario and unit test integration.

  Scenario: Validate the committed guide version manifest
    Given guide-version-check: the repository checkout
    When guide-version-check: I run the manifest validation command
    Then guide-version-check: the command exits with status 0
    And guide-version-check: the manifest has exact formatting, key order, and all 20 guides

  Scenario: Check versions offline with fixtures for up-to-date, outdated, prerelease, and error cases
    Given guide-version-check: the repository checkout
    When guide-version-check: I run the offline fixture check for up-to-date, older, prerelease, outdated, and error cases
    Then guide-version-check: all fixture check assertions succeed

  Scenario: Parse all twelve supported feed formats offline
    Given guide-version-check: the repository checkout
    When guide-version-check: I check a manifest covering all 12 parsers with made-up offline fixtures
    Then guide-version-check: all 12 parsers report their expected latest stable versions

  Scenario: Reject invalid manifest copies during validation
    Given guide-version-check: the repository checkout
    When guide-version-check: I validate temporary manifests with missing version text, unknown parser, non-https feed, or duplicate id
    Then guide-version-check: validation exits with status 1 for each invalid manifest

  Scenario: Run the guide versions scenario and unit tests
    Given guide-version-check: the repository checkout
    When guide-version-check: I run the guide versions scenario test
    Then guide-version-check: the scenario test exits with status 0 and executes at least one test
