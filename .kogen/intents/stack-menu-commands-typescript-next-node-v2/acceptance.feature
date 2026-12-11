Feature: TypeScript Next.js Node generator commands
  This feature covers the generator guidance for a new TypeScript Next.js Node project.

  Scenario: The TypeScript Next.js Node starting point gives the full command sequence
    Then stack-menu-commands-typescript-next-node-v2: the TypeScript Next.js Node source supplies non-interactive create, build, test and run commands with only the app placeholder

  Scenario: The existing checker validates the TypeScript Next.js Node commands
    Then stack-menu-commands-typescript-next-node-v2: the existing generator command check accepts the TypeScript Next.js Node commands and rejects an additional command with "{{name}}"
