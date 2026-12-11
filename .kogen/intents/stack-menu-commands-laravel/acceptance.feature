Feature: Laravel Livewire PostgreSQL generator commands
  Scenario: The Laravel profile provides its executable command guidance
    Then stack-menu-commands-laravel: the Laravel starting point supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The generator command check handles the Laravel profile
    Then stack-menu-commands-laravel: the existing generator command check accepts the Laravel commands and rejects an additional command with "{{name}}"
