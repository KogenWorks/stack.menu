Feature: Vite starting point uses current TypeScript
  This feature verifies that the published TypeScript React Vite starting point installs the current TypeScript before its first build and records its execution review metadata.

  Scenario: The app takes the current TypeScript before its first build
    Given vite-starting-point-current-typescript: a fresh production build of the site
    Then vite-starting-point-current-typescript: the published "typescript-react-vite-browser" starting point "create-vite React TypeScript template" second command is "(cd {{app}} && npm install && npm install --save-dev typescript@latest && npm run build)"

  Scenario: The profile says it was run
    Given vite-starting-point-current-typescript: a fresh production build of the site
    Then vite-starting-point-current-typescript: the published "typescript-react-vite-browser" profile has reviewed_on "2026-12-20" and evidence_status containing "executed 2026-12-20"
