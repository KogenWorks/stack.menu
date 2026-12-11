Feature: Python scripts and workers generator commands
  This feature covers the generator guidance for a new Python scripts and workers project.

  Scenario: The Python scripts and workers starting point gives the full command sequence
    Then stack-menu-commands-python-scripts-workers: the Python scripts and workers source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the Python scripts and workers commands
    Then stack-menu-commands-python-scripts-workers: the existing generator command check accepts the Python scripts and workers commands and rejects an additional command with "{{name}}"
