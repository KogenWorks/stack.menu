Feature: Built representations, outbound links, and HTTP middleware
  Build parity, outbound attribution, Accept negotiation, and Pages security headers.

  @REPR-1
  Scenario: Built catalogue, generators, choose guide, and shared browser scripts agree with sources
    Given the built Stack Menu site in "dist"
    Then built "recommendations.json" and every generator JSON match "menu/" sources after removing outbound tags
    And every curated profile and rewrite source has built HTML, Markdown, and JSON files in dist
    And built "choose.md" matches resolver primaries and override alternatives with no finalist wording
    And built "design/recommendation-policy.js" and "design/migration-fit.js" are byte-identical to "lib/"

  @REPR-2
  Scenario: Outbound link attribution tags external links while preserving exceptions and code
    Given the built Stack Menu site in "dist"
    Then outbound tagAddress preserves excepted hosts, legal pages, licenses, and already-tagged links
    And outbound tagAddress inserts "utm_source=stackmenu" before fragments on external addresses
    And outbound tagHtml, tagJson, and tagMarkdown skip code blocks and JSON identifier keys
    And published external anchors in built stack guides and URLs in "dist/recommendations.json" carry "utm_source=stackmenu"

  @REPR-3
  Scenario: Accept negotiation and agentContent handle whitespace q-values, mixed case, and failure codes
    Given the built Stack Menu site in "dist"
    Then Accept negotiation on Stack Menu yields:
      | accept                                   | markdown |
      | text/markdown                            | true     |
      | text/markdown, text/html                 | true     |
      | text/markdown; q = 0.9, text/html; q = 0.5 | true   |
      | text/markdown; q = 0, text/html          | false    |
      | text/markdown; q = 0.5, text/html; q = 0.9 | false  |
      | */*                                      | false    |
      |                                          | false    |
    And agentContent serves built Markdown for root, nested index.html, and mixed-case Content-Type with Link, Vary, and Cache-Control headers
    And agentContent returns Markdown 404 for missing pages and Markdown 503 when an asset is missing

  @REPR-4
  Scenario: Pages middleware redirects www, sets security headers, and marks non-production hosts noindex
    Given the built Stack Menu site in "dist"
    Then middleware redirects "http://www.stack.menu/choose/?use_case=api-service" with 301 to "https://stack.menu/choose/?use_case=api-service"
    And middleware sets nosniff, Referrer-Policy, and configured CSP on "https://stack.menu/" without X-Robots-Tag
    And middleware adds "noindex, nofollow" X-Robots-Tag on "https://preview.stack-menu.pages.dev/"

  @REPR-5
  Scenario: Crawlable compare entry, sitemap, robots, _headers, and _routes.json are valid
    Given the built Stack Menu site in "dist"
    Then "sitemap.xml" includes every canonical built HTML page and excludes "404.html"
    And "robots.txt" allows crawling and points to "https://stack.menu/sitemap.xml"
    And "library/index.html" links "/compare/" and "compare/index.html" declares canonical "https://stack.menu/compare/"
    And "_headers" stays within 100 rules and sets security, MIME, and canonical Link headers
    And "_routes.json" includes "/*" and excludes static assets while keeping "/route" handled by Functions
