Feature: Python Django generator commands
  This feature covers the generator guidance for a new Python Django project.

  Scenario: The Python Django starting point gives the full command sequence
    Then stack-menu-commands-python-django: the Python Django source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the Python Django commands
    Then stack-menu-commands-python-django: the existing generator command check accepts the Python Django commands and rejects an additional command with "{{name}}"
