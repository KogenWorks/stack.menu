Feature: Next.js starting point uses current versions
  This feature verifies that the published TypeScript Next.js Node starting point upgrades dependencies right after scaffolding before building and records its execution review metadata.

  Scenario: The app is upgraded right after it is scaffolded
    Given next-starting-point-current-versions: a fresh production build of the site
    Then next-starting-point-current-versions: the published "typescript-next-node" starting point "create-next-app" has second command "(cd {{app}} && npm install --save-dev typescript@6.0 @types/node@latest tailwindcss@latest @tailwindcss/turbopack@latest)" followed by "(cd {{app}} && npm run build)"

  Scenario: The profile says it was run
    Given next-starting-point-current-versions: a fresh production build of the site
    Then next-starting-point-current-versions: the published "typescript-next-node" profile has reviewed_on "2026-12-20" and evidence_status containing "executed 2026-12-20"
