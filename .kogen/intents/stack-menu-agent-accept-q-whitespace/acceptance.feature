Feature: Accept quality parameters with whitespace around the equals sign
  This feature checks that Markdown negotiation reads Accept quality values written with optional whitespace around the equals sign and still negotiates standard quality values, wildcards and a missing header as before.

  Scenario Outline: Quality values with whitespace around the equals sign are honoured
    When stack-menu-agent-accept-q-whitespace: wantsMarkdown is called with the Accept header "<accept>"
    Then stack-menu-agent-accept-q-whitespace: wantsMarkdown returns <result>

    Examples:
      | accept                                       | result |
      | text/markdown; q = 0, text/html              | false  |
      | text/markdown; q =0, text/html               | false  |
      | text/markdown; q= 0, text/html               | false  |
      | text/markdown; q = 0.9, text/html; q = 0.5   | true   |
      | text/markdown; q = 0.5, text/html; q = 0.9   | false  |

  Scenario Outline: Standard Accept negotiation is unchanged
    When stack-menu-agent-accept-q-whitespace: wantsMarkdown is called with the Accept header "<accept>"
    Then stack-menu-agent-accept-q-whitespace: wantsMarkdown returns <result>

    Examples:
      | accept                                 | result |
      | text/markdown; q=0, text/html          | false  |
      | text/markdown; q=0.5, text/html        | false  |
      | text/markdown; q=0.9, text/html; q=0.5 | true   |
      | text/markdown, text/html               | true   |
      | */*                                    | false  |
      | text/*; q=0.5, text/html; q=0.1        | true   |

  Scenario: A missing Accept header does not select Markdown
    When stack-menu-agent-accept-q-whitespace: wantsMarkdown is called without an Accept header
    Then stack-menu-agent-accept-q-whitespace: wantsMarkdown returns false
