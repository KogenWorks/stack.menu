Feature: stack.menu states its self-hosted-first policy
  This feature checks a fresh production build and the maintainer documentation. No network, login or model call.

  Background:
    Given defaults-are-self-hostable: a fresh production build of the site
    And defaults-are-self-hostable: the policy sentences
      | Defaults are open-source or self-hosted tools wherever a team can reasonably run them. |
      | A paid placement for a managed service is optional, labelled Paid sponsor of stack.menu, and never replaces the default. |
      | Where self-hosting is not viable, such as payments, email relay and domain registration, any pick the guide makes is unpaid. |
      | Sponsorship never changes recommendations or rankings. |

  Scenario: 1. The sponsors page and its Markdown copies publish the policy
    Then defaults-are-self-hostable: the sponsors page shows each policy sentence under the heading "How recommendations stay independent" and not in the visitor protections paragraph
    And defaults-are-self-hostable: each Markdown copy of the sponsors page shows each policy sentence under the heading "How recommendations stay independent"
    And defaults-are-self-hostable: the sponsors page and its Markdown copies still say "A sponsorship does not change stack recommendations or their rankings."
    And defaults-are-self-hostable: apart from the policy sentences the sponsors page text, links and media read as before, with digest "20bd937a9eb3b2cd8346f6b171924c74103b8bebb32dd52c47b20c7bbde6df66"
    And defaults-are-self-hostable: apart from the policy sentences each Markdown copy of the sponsors page reads as before, with digest "b5a39824cec5c6ed1b93c07d0988d8baf2d99578156fc861632b61fe0ed530fe"

  Scenario: 2. The agent index and the full text bundle publish the policy
    Then defaults-are-self-hostable: the agent index and the full text bundle each contain every policy sentence in the section "How recommendations and sponsorship work"
    And defaults-are-self-hostable: each of those sections still says "Paid sponsorship has no effect on stack selection."
    And defaults-are-self-hostable: apart from the policy sentences each of those sections reads as before, with digest "ba4caac28f1ac734be93caac1f9e5fdcd77f7c1f489db55654671b1d97a60b1a"
    And defaults-are-self-hostable: the agent index and the full text bundle still say "Before building or rewriting, briefly consider whether an existing service or specialized tool already meets the need."

  Scenario: 3. Maintainers record the rule and every pick and placement stays
    Then defaults-are-self-hostable: the maintainer documentation "menu/README.md" states in one paragraph that a managed service never becomes a default through payment, with the label "Paid sponsor of stack.menu"
    And defaults-are-self-hostable: the published JSON files are byte-identical to those of the unchanged tree, with manifest digest "35ab392818d9e4602c9f7ffa5da1631eb525c18459e2299b7e5c7887e7c80808"
    And defaults-are-self-hostable: no default tool or primary profile in the published JSON names "Bruno"
    And defaults-are-self-hostable: the files under "menu" other than "menu/README.md" are unchanged, with manifest digest "afd3177772fb97d77ccddc4369ca56e9e5789a30f005be7cc2ba0448bbc7c722"
    And defaults-are-self-hostable: these sponsor placements in the build are unchanged
      | file                           | sha256                                                           |
      | dist/index.html                | 02ccdf04a68c925d585cbd27485a932fd402f96aaf14f953b0fc4a64f5072fdf |
      | dist/sponsors/bruno/index.html | c8ffbef7d9d7a17af57a9f4b0f6e3ab7b303a036f3dcd171296098456b915c5a |
      | dist/agents/api-tools.md       | 3733048c26eec1e569dcc4f81e1fcb444c982276532faaafdfac1b33d5410566 |
