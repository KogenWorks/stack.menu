Feature: Blood programming language stack guide page
  This feature verifies that the static site build publishes the standalone /blood/ guide page,
  its Markdown twins, sitemap and header entries, /llms.txt registration, verified technical
  tokens, punctuation rules, outbound link attribution, and unchanged curated profiles.

  Scenario: Build publishes Blood HTML guide, Markdown twins, sitemap, and headers
    Given add-blood-stack-guide: the site is built
    Then add-blood-stack-guide: the Blood HTML page and Markdown twins are published
    And add-blood-stack-guide: the Blood HTML page has a unique title, meta description, canonical URL "https://stack.menu/blood/", and alternate Markdown link "/agent-content/blood.md"
    And add-blood-stack-guide: the sitemap includes "<loc>https://stack.menu/blood/</loc>"
    And add-blood-stack-guide: the Pages headers include canonical Link rules for the Blood Markdown files within 100 rules
    And add-blood-stack-guide: the 16 curated profiles in selection-index and recommendations remain free of Blood

  Scenario: Blood guide states pre-alpha warning, review date, primary sources, outbound tagging, and independence note
    Given add-blood-stack-guide: the site is built
    Then add-blood-stack-guide: the Blood HTML page states the pre-alpha production warning, ownership gaps, unaudited crypto and TLS, and review date "2026-12-26"
    And add-blood-stack-guide: the Blood HTML page and Markdown twins tag primary source links with "utm_source=stackmenu"
    And add-blood-stack-guide: the Blood HTML page states the self-hosted-first independence note with "Paid sponsor of stack.menu"

  Scenario: Blood Markdown guide covers verified technical facts and excludes em dashes and exclamation marks
    Given add-blood-stack-guide: the site is built
    Then add-blood-stack-guide: the Blood Markdown guide contains no em dashes or exclamation marks outside code blocks
    And add-blood-stack-guide: the Blood Markdown guide lists the required technical tokens, HarfBuzz spelling, agent workflow paths, and Go, Rust, and Elixir stack links

  Scenario: Agent index registers Blood under Language stack guides without breaking sponsorship separation
    Given add-blood-stack-guide: the site is built
    Then add-blood-stack-guide: the agent index links "(/blood/)" under "## Language stack guides" outside "## How recommendations and sponsorship work" and "## Public site resources"
