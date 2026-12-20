Feature: Next.js profile names both AGENTS.md switches
  This feature verifies that the published TypeScript Next.js Node generator profile names both agentRules and experimental.agentUpgrade switches.

  Scenario: The profile names the second option
    Given next-profile-names-both-agents-file-switches: a fresh production build of the site
    Then next-profile-names-both-agents-file-switches: the published "typescript-next-node" generator profile contains "experimental.agentUpgrade: false" and contains "agentRules:false and experimental.agentUpgrade:false"
