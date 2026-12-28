Feature: Built representations, attribution, negotiation, and edge headers

  @REPR-1
  Scenario: Built catalogue, generators, choose guide, and shared browser scripts match sources
    Given the site build outputs are present
    Then dist/recommendations.json and dist/generators.json agree with authored menu sources
    And dist/choose.md matches every task default, override, and alternative from the resolver
    And every curated profile and rewrite source publishes HTML, Markdown, and JSON outputs
    And shared browser scripts under dist/design/ are byte-identical to lib/

  @REPR-2
  Scenario: Outbound links carry utm_source=stackmenu with defined exceptions
    When outbound link tagging runs across external, excepted, HTML, JSON, and Markdown inputs
    Then external links receive utm_source=stackmenu before any fragment
    And excepted hosts, trees, policy pages, licenses, already-sourced URLs, identifier JSON keys, and code blocks remain unchanged

  @REPR-3
  Scenario: Accept negotiation serves Markdown 200, 404, and 503 responses
    When content negotiation evaluates Accept headers and HTML/Markdown asset states
    Then Accept quality weights with whitespace and mixed-case media types negotiate Markdown accurately
    And negotiated pages emit Vary Accept and Link headers and return Markdown 200, 404, or 503 according to page and asset status

  @REPR-4
  Scenario: Middleware redirects www to apex, sets security headers, and adds noindex off production
    When the Pages middleware handles www, production apex, and preview hostnames
    Then www.stack.menu redirects with 301 to https://stack.menu
    And served responses include X-Content-Type-Options, Referrer-Policy, and Content-Security-Policy
    And non-production hostnames receive X-Robots-Tag noindex, nofollow while production apex omits it

  @REPR-5
  Scenario: Built site publishes crawlable compare entry, sitemap, robots, headers limit, and routes exclusion
    Given the site build outputs are present
    Then dist/library/index.html contains a crawlable link to /compare/ and dist/compare/index.html has one canonical URL listed once in dist/sitemap.xml
    And dist/robots.txt allows crawling and advertises https://stack.menu/sitemap.xml
    And dist/_headers stays within 100 rules and dist/_routes.json excludes static assets while keeping /route included

  @REPR-6
  Scenario: Built site publishes standalone Go and Rust stack guides, twins, sitemap, and llms.txt entries
    Given the site build outputs are present
    Then /go/ and /rust/ publish data-page language-guide HTML, Markdown twins, sitemap entries, and canonical headers within 100 rules
    And dist/llms.txt links /go/ and /rust/ only under Language stack guides
    And /go/ and /rust/ include profile links, tool defaults, commands, review dates, independence policy, tagged source URLs, and plain prose
