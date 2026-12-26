Feature: GitHub issue intake forms
  This feature gives community requests a structured GitHub intake.
  File names in these scenarios are relative to .github/ISSUE_TEMPLATE/.

  Scenario: Blank issues are off and sponsorship goes to the sponsors page
    Then github-issue-forms: "config.yml" sets "blank_issues_enabled" to false
    And github-issue-forms: a contact link in "config.yml" has the URL "https://stack.menu/sponsors/"
    And github-issue-forms: every contact link in "config.yml" has a name, a url and an about text

  Scenario: Each intake form is a GitHub issue form with its intake label
    Then github-issue-forms: "suggest-tool.yml" is a valid GitHub issue form
    And github-issue-forms: "suggest-tool.yml" has the label "intake:tool"
    And github-issue-forms: "fix-guide.yml" is a valid GitHub issue form
    And github-issue-forms: "fix-guide.yml" has the label "intake:fix"
    And github-issue-forms: "request-stack.yml" is a valid GitHub issue form
    And github-issue-forms: "request-stack.yml" has the label "intake:stack"

  Scenario: A tool suggestion collects the tool facts and a disclosure
    Then github-issue-forms: "suggest-tool.yml" has a dropdown labelled like "stack" offering exactly:
      | Elixir |
      | Blood  |
      | Go     |
      | Rust   |
      | Other  |
    And github-issue-forms: "suggest-tool.yml" has a text field labelled like "layer"
    And github-issue-forms: "suggest-tool.yml" has a text field labelled like "official URL"
    And github-issue-forms: "suggest-tool.yml" has a text field labelled like "GitHub repo"
    And github-issue-forms: "suggest-tool.yml" has a text field labelled like "license"
    And github-issue-forms: "suggest-tool.yml" has a dropdown labelled like "self-hostable" offering exactly:
      | Yes — open-source / self-hostable |
      | No — managed SaaS only            |
    And github-issue-forms: "suggest-tool.yml" has a text field labelled like "trade-off"
    And github-issue-forms: "suggest-tool.yml" has a checkbox about "affiliation" that points to "https://stack.menu/sponsors/"

  Scenario: A guide correction names the page, the error and its proof
    Then github-issue-forms: "fix-guide.yml" has a text field labelled like "stack.menu"
    And github-issue-forms: "fix-guide.yml" has a text field labelled like "wrong"
    And github-issue-forms: "fix-guide.yml" has a text field labelled like "primary-source"

  Scenario: A stack request names the topic, the use case and primary sources
    Then github-issue-forms: "request-stack.yml" has a text field labelled like "topic"
    And github-issue-forms: "request-stack.yml" has a dropdown labelled like "use case" offering exactly:
      | New project          |
      | Rewrite or migration |
    And github-issue-forms: "request-stack.yml" has a text field labelled like "docs"

  Scenario: The four files are added and the site build and checks still pass
    Then github-issue-forms: the template directory holds exactly these files:
      | config.yml        |
      | fix-guide.yml     |
      | request-stack.yml |
      | suggest-tool.yml  |
    And github-issue-forms: no template file mentions "Studio"
    And github-issue-forms: no template file mentions "prompt"
    And github-issue-forms: running "npm run build" exits 0
    And github-issue-forms: running "./spec/check.sh" exits 0
