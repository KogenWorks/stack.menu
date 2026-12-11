Feature: Astro content generator commands
  This feature covers the generator guidance for a new Astro content site.

  Scenario: The Astro content starting point gives the full command sequence
    Then stack-menu-commands-astro-content: the Astro source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the Astro commands
    Then stack-menu-commands-astro-content: the existing generator command check accepts the Astro commands and rejects an additional command with "{{name}}"
