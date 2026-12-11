Feature: TypeScript React Vite generator commands
  This feature covers the generator guidance for a new TypeScript React Vite browser project.

  Scenario: The TypeScript React Vite starting point gives the full command sequence
    Then stack-menu-commands-typescript-react-vite: the TypeScript React Vite source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the TypeScript React Vite commands
    Then stack-menu-commands-typescript-react-vite: the existing generator command check accepts the TypeScript React Vite commands and rejects an additional command with "{{name}}"
