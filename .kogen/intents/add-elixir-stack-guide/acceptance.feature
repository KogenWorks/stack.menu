Feature: Elixir stack guide page
  This feature publishes a standalone Elixir stack guide at /elixir/ with Markdown twins, sitemap and llms.txt discovery, snapshot reuse, attribution, recommendation policy, and outbound link tagging.

  Scenario: Build publishes Elixir guide HTML, Markdown twins, metadata, sitemap, and headers
    Given add-elixir-stack-guide: the site is built
    Then add-elixir-stack-guide: the Elixir guide HTML and Markdown twins exist and are non-empty
    And add-elixir-stack-guide: the Elixir guide HTML has a unique title, meta description, canonical URL, and alternate Markdown link
    And add-elixir-stack-guide: the sitemap lists the Elixir guide canonical URL
    And add-elixir-stack-guide: the published headers add canonical Link rules for the Elixir Markdown twins within the 100-rule limit

  Scenario: Elixir guide renders verbatim profile overview, snapshot datasets, attribution, and starting commands
    Given add-elixir-stack-guide: the site is built
    Then add-elixir-stack-guide: the Elixir guide includes the verbatim Phoenix profile overview and links to the curated profile
    And add-elixir-stack-guide: the Elixir guide includes all application paths, foundation stack groups, runtime topics, and optional libraries from the Elixir snapshots
    And add-elixir-stack-guide: the Elixir guide preserves snapshot review dates, Apache attribution links, and absolute elixir.menu links
    And add-elixir-stack-guide: the Elixir guide lists these Mix verification commands as starting commands:
      | mix format |
      | mix format --check-formatted |
      | mix compile --warnings-as-errors |
      | mix test |
      | mix phx.server |

  Scenario: Elixir guide states recommendation independence, tags outbound links, and avoids em dashes and exclamation marks
    Given add-elixir-stack-guide: the site is built
    Then add-elixir-stack-guide: the Elixir guide states the self-hosted-first recommendation policy and sponsor labeling rule
    And add-elixir-stack-guide: outbound links in the Elixir HTML and Markdown twins carry the stackmenu source tag
    And add-elixir-stack-guide: newly authored Elixir guide copy contains no em dashes or exclamation marks

  Scenario: Agent index lists the Elixir guide under Language stack guides without altering curated profiles
    Given add-elixir-stack-guide: the site is built
    Then add-elixir-stack-guide: llms.txt lists the Elixir guide only under Language stack guides
    And add-elixir-stack-guide: the 16 curated profiles and Elixir snapshot inputs remain unchanged
