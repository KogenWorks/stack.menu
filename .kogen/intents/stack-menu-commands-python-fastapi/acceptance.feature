Feature: Python FastAPI generator commands
  This feature covers the generator guidance for a new Python FastAPI project.

  Scenario: The Python FastAPI starting point gives the full command sequence
    Then stack-menu-commands-python-fastapi: the Python FastAPI source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the Python FastAPI commands
    Then stack-menu-commands-python-fastapi: the existing generator command check accepts the Python FastAPI commands and rejects an additional command with "{{name}}"
