Feature: Agent Markdown negotiation ignores Content-Type case and normalizes root paths
  This feature checks that Markdown negotiation recognises text/html and text/markdown media types in any letter case and that a multi-slash root path yields the same Markdown path for the Link alternate header and the fetched asset.

  Scenario Outline: A page with a mixed-case HTML Content-Type negotiates Markdown
    Given stack-menu-agent-response-root-link-and-ct: the page responds with Content-Type "<pageType>"
    When stack-menu-agent-response-root-link-and-ct: an agent requests "https://stack.menu/" with Accept "text/markdown"
    Then stack-menu-agent-response-root-link-and-ct: the response body is the Markdown asset
    And stack-menu-agent-response-root-link-and-ct: the response status is 200
    And stack-menu-agent-response-root-link-and-ct: the response Content-Type is "text/markdown; charset=utf-8"

    Examples:
      | pageType                 |
      | text/html; charset=utf-8 |
      | Text/HTML; charset=utf-8 |
      | TEXT/HTML                |

  Scenario Outline: A mixed-case Markdown asset Content-Type is accepted
    Given stack-menu-agent-response-root-link-and-ct: the Markdown asset responds with Content-Type "<assetType>"
    When stack-menu-agent-response-root-link-and-ct: an agent requests "https://stack.menu/" with Accept "text/markdown"
    Then stack-menu-agent-response-root-link-and-ct: the response body is the Markdown asset
    And stack-menu-agent-response-root-link-and-ct: the response status is 200

    Examples:
      | assetType                    |
      | text/markdown; charset=utf-8 |
      | Text/Markdown; charset=utf-8 |

  Scenario Outline: Multi-slash root paths give the Link alternate the fetched Markdown path
    When stack-menu-agent-response-root-link-and-ct: an agent requests "<url>" with Accept "text/html"
    Then stack-menu-agent-response-root-link-and-ct: the Link alternate target is "https://stack.menu/agent-content/index.md"

    Examples:
      | url                    |
      | https://stack.menu/    |
      | https://stack.menu//   |
      | https://stack.menu///  |

  Scenario Outline: Multi-slash root paths fetch the root Markdown asset
    When stack-menu-agent-response-root-link-and-ct: an agent requests "<url>" with Accept "text/markdown"
    Then stack-menu-agent-response-root-link-and-ct: the Markdown asset was fetched once at "/agent-content/index.md"
    And stack-menu-agent-response-root-link-and-ct: the response body is the Markdown asset
    And stack-menu-agent-response-root-link-and-ct: the response status is 200

    Examples:
      | url                    |
      | https://stack.menu/    |
      | https://stack.menu//   |
      | https://stack.menu///  |
