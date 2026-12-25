Feature: Editorial independence and sponsorship boundaries
  Self-hosted-first defaults, agent-readable sponsorship copy, and attributed campaign links.

  @SPON-1
  Scenario: Self-hosted-first independence policy is published and defaults never name a paid sponsor
    Given the built Stack Menu site in "dist"
    Then the self-hosted-first policy sentences appear in sponsors HTML, sponsors Markdown, "llms.txt", and "llms-full.txt"
    And no task default or override primary in "dist/recommendations.json" names any active sponsor

  @SPON-2
  Scenario: Agent-readable sponsorship copy stays clean and separated from recommendation instructions
    Given the built Stack Menu site in "dist"
    Then "agent-content/sponsors.md" keeps visitor protections with the offer, omits pricing and analytics vendor names, and uses the contact email
    And "llms.txt" links "/sponsors/" outside the recommendation instructions section

  @SPON-3
  Scenario: Sponsor placements carry campaign parameters and generator commands stay clean
    Given the built Stack Menu site in "dist"
    Then every sponsored placement link in dist carries campaign attribution matching its placement and HTML sponsor links carry rel="sponsored"
    And generator commands in "menu/generators" contain no utm tracking parameters and only the "{{app}}" placeholder
