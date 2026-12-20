Feature: Astro profile states current tested versions
  This feature verifies that the published Astro content generator profile states the versions and execution review metadata from the 20 Dec 2026 run.

  Scenario: The profile names the versions of the current run
    Given astro-profile-states-current-versions: a fresh production build of the site
    Then astro-profile-states-current-versions: the published "astro-content" profile contains "create-astro 5.3.3" and "Astro 7.5.2", and contains neither "create-astro 5.3.1" nor "Astro 7.4.2"

  Scenario: The profile says when it was run
    Given astro-profile-states-current-versions: a fresh production build of the site
    Then astro-profile-states-current-versions: the published "astro-content" profile has reviewed_on "2026-12-20" and evidence_status containing "executed 2026-12-20"
