Feature: Weekly guide refresh for 2026-12-27
  This feature verifies that the 13 listed guides are refreshed to newer releases with review dates on or after 2026-12-27 in menu/guide-versions.json, that unlisted guides remain unchanged, and that the standalone pre-alpha, alpha, and beta HTML guides reflect their updated dates and versions while preserving maker status warnings.

  Scenario: Manifest records updated versions and review dates for all 13 listed guides while keeping unlisted guides unchanged
    Given weekly-guide-refresh-2026-12-27: the repository contains the menu guide-versions manifest
    When weekly-guide-refresh-2026-12-27: I inspect the menu guide-versions manifest
    Then weekly-guide-refresh-2026-12-27: all 13 listed guides have checked_on on or after "2026-12-27" and updated tool versions
    And weekly-guide-refresh-2026-12-27: all 7 unlisted guides in menu guide-versions remain at their baseline dates and versions

  Scenario: Standalone pre-alpha, alpha, and beta HTML guides refresh versions and dates while preserving maker warnings
    Given weekly-guide-refresh-2026-12-27: the standalone HTML guides exist in the repository
    When weekly-guide-refresh-2026-12-27: I inspect the standalone HTML guides for blood, one, laravel-rust, and laravel-go
    Then weekly-guide-refresh-2026-12-27: each standalone HTML guide states a source review date on or after "2026-12-27"
    And weekly-guide-refresh-2026-12-27: each standalone HTML guide contains its updated manifest version
    And weekly-guide-refresh-2026-12-27: each standalone HTML guide preserves its maker status warning
