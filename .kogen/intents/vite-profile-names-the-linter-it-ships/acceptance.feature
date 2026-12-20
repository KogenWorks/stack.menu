Feature: Vite profile names the linter it ships
  This feature verifies that the published TypeScript React Vite generator profile names oxlint configuration instead of ESLint configuration.

  Scenario: The profile names the linter the template ships
    Given vite-profile-names-the-linter-it-ships: a fresh production build of the site
    Then vite-profile-names-the-linter-it-ships: the published "typescript-react-vite-browser" generator profile contains "oxlint configuration" and does not contain "ESLint configuration"
