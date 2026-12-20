Feature: Go service templ CLI link works
  This feature verifies that the published Go service generator profile links to the live templ CLI documentation page instead of the dead URL.

  Scenario: The profile links to the live page
    Given go-service-templ-link-works: a fresh production build of the site
    Then go-service-templ-link-works: the published "go-service" generator profile contains "https://templ.guide/developer-tools/cli/" and does not contain "https://templ.guide/commands-and-tools/cli"
