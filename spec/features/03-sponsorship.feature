Feature: Editorial independence and sponsorship boundaries

  @SPON-1
  Scenario: Self-hosted-first independence policy is published and defaults never name active sponsors
    Given the site build outputs are present
    Then published sponsorship pages and agent entry files state the self-hosted-first independence policy
    And no task default or override primary names any active sponsor discovered from the built site

  @SPON-2
  Scenario: Agent sponsorship copies keep visitor protections, verified contact, exclusions, and index separation
    Given the site build outputs are present
    Then agent-readable sponsorship copies retain the visitor protections paragraph and sole verified contact inquiry link
    And agent-readable sponsorship copies omit pricing figures, traffic claims, and analytics vendor or dashboard names
    And dist/llms.txt links /sponsors/ only in its public site resources section separate from recommendation instructions

  @SPON-3
  Scenario: Sponsored placement links carry placement attribution and generator commands stay clean
    Given the site build outputs are present
    Then every sponsored placement link discovered on the built site carries campaign attribution matching its placement and rel="sponsored" on HTML anchors
    And every generator command contains no utm_ parameters and uses only the {{app}} placeholder
