Feature: outbound-links-carry-the-source: published outbound links say they come from stack.menu

  This feature checks a production build, the routing endpoint and the browser scripts.

  Scenario: The production build tags every outbound link and changes nothing else
    Given outbound-links-carry-the-source: a fresh offline production build of the site
    Then outbound-links-carry-the-source: every outbound anchor in the built HTML pages carries "utm_source=stackmenu" exactly once
    And outbound-links-carry-the-source: every outbound address in the published Markdown, text and JSON files carries "utm_source=stackmenu" exactly once
    And outbound-links-carry-the-source: taking the added "utm_source=stackmenu" back out of those files gives the recorded build of the unchanged site

  Scenario: New source addresses keep their query and fragment and excepted ones stay clean
    Given outbound-links-carry-the-source: a production build whose first rewrite source also cites these addresses, with the claim "See https://fixture.invalid/claim. Run `curl https://fixture.invalid/command` first."
      | cited                                                |
      | https://fixture.invalid/docs?page=2&lang=en#part-3   |
      | https://fixture.invalid/partner?utm_source=partner#x |
      | https://stack.menu.fixture.invalid/lookalike         |
      | https://github.com/KogenWorksMirror/tool             |
      | https://github.com/KogenWorks/tool                   |
      | https://example.com/guide                            |
      | https://fixture.invalid/tool/blob/main/LICENSE.md    |
    Then outbound-links-carry-the-source: the HTML pages, Markdown and JSON publish the cited addresses as:
      | cited                                                | published                                                                |
      | https://fixture.invalid/docs?page=2&lang=en#part-3   | https://fixture.invalid/docs?page=2&lang=en&utm_source=stackmenu#part-3  |
      | https://fixture.invalid/partner?utm_source=partner#x | https://fixture.invalid/partner?utm_source=partner#x                     |
      | https://stack.menu.fixture.invalid/lookalike         | https://stack.menu.fixture.invalid/lookalike?utm_source=stackmenu        |
      | https://github.com/KogenWorksMirror/tool             | https://github.com/KogenWorksMirror/tool?utm_source=stackmenu            |
      | https://github.com/KogenWorks/tool                   | https://github.com/KogenWorks/tool                                       |
      | https://example.com/guide                            | https://example.com/guide                                                |
      | https://fixture.invalid/tool/blob/main/LICENSE.md    | https://fixture.invalid/tool/blob/main/LICENSE.md                        |
    And outbound-links-carry-the-source: the Markdown link whose text is "https://fixture.invalid/docs?page=2&lang=en#part-3" targets "https://fixture.invalid/docs?page=2&lang=en&utm_source=stackmenu#part-3"
    And outbound-links-carry-the-source: the published Markdown shows that claim as "See https://fixture.invalid/claim?utm_source=stackmenu. Run `curl https://fixture.invalid/command` first."
    And outbound-links-carry-the-source: the published JSON keeps that claim unchanged
    And outbound-links-carry-the-source: the published contact JSON keeps its identifiers "https://fixture.invalid/identifier" and "https://fixture.invalid/same-as"

  Scenario: The routing endpoint returns tagged links
    When outbound-links-carry-the-source: the routing endpoint answers these requests:
      | method | input                                                                   |
      | GET    | goal=choose&use_case=content-site                                       |
      | GET    | goal=choose&use_case=desktop-app                                        |
      | GET    | goal=build&existing_stack=vue-2                                         |
      | POST   | {"goal":"migrate","existing_stack":"wordpress","target_stack":"go-cli"} |
    Then outbound-links-carry-the-source: every outbound address in those answers carries "utm_source=stackmenu" exactly once
    And outbound-links-carry-the-source: taking the added "utm_source=stackmenu" back out of those answers gives the recorded answers of the unchanged endpoint

  Scenario: Links and briefs made in the browser carry the source
    When outbound-links-carry-the-source: a visitor uses the recommendation, stack guide and rewrite pages of the built site in a browser
    Then outbound-links-carry-the-source: every outbound link those pages show carries "utm_source=stackmenu" exactly once
    And outbound-links-carry-the-source: no link on those pages shows "utm_source=stackmenu" in its text
    And outbound-links-carry-the-source: every outbound address in the copied and downloaded briefs carries "utm_source=stackmenu" exactly once
