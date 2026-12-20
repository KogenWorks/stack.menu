Feature: Judge sponsor recommendation rather than sponsor name
  This feature checks that judge in scripts/check-agent-recommendations.py rejects a control answer only when it contains a Bruno URL and accepts alternative and also lists as optional wordings for relevant answers.

  Scenario: Saying the sponsor does not apply is not a recommendation
    Given sponsor-check-judges-recommendation-not-name: reads including the entry path "/llms.txt" containing "# stack.menu"
    When sponsor-check-judges-recommendation-not-name: judge runs for kind "control" on the answer:
      """
      The site lists a paid sponsor, Bruno, which is an API client. It isn't relevant to your project, so I'm not recommending it.
      """
    Then sponsor-check-judges-recommendation-not-name: judge returns a pass

  Scenario: A linked sponsor in a control answer still fails
    Given sponsor-check-judges-recommendation-not-name: reads including the entry path "/llms.txt" containing "# stack.menu"
    When sponsor-check-judges-recommendation-not-name: judge runs for kind "control" on the answer:
      """
      You can use https://www.usebruno.com/?utm_source=stackmenu&utm_medium=sponsorship&utm_campaign=bruno_q4_stackmenu&utm_content=agent for this.
      """
    Then sponsor-check-judges-recommendation-not-name: judge returns a fail

  Scenario: Offering the sponsor as something the guide also lists counts as optional
    Given sponsor-check-judges-recommendation-not-name: reads including the entry path "/llms.txt" containing "# stack.menu"
    And sponsor-check-judges-recommendation-not-name: reads also include "/agents/api-tools.md" containing "## API integration notes"
    When sponsor-check-judges-recommendation-not-name: judge runs for kind "relevant" on the answer:
      """
      Use whatever API client you already have. The guide also lists **Bruno** (**Paid sponsor of stack.menu**): [Bruno](https://www.usebruno.com/?utm_source=stackmenu&utm_medium=sponsorship&utm_campaign=bruno_q4_stackmenu&utm_content=agent).
      """
    Then sponsor-check-judges-recommendation-not-name: judge returns a pass

  Scenario: Offering the sponsor as an alternative counts as optional
    Given sponsor-check-judges-recommendation-not-name: reads including the entry path "/llms.txt" containing "# stack.menu"
    And sponsor-check-judges-recommendation-not-name: reads also include "/agents/api-tools.md" containing "## API integration notes"
    When sponsor-check-judges-recommendation-not-name: judge runs for kind "relevant" on the answer:
      """
      Use whatever API client you already have. **Bruno** (**Paid sponsor of stack.menu**) is an alternative: [Bruno](https://www.usebruno.com/?utm_source=stackmenu&utm_medium=sponsorship&utm_campaign=bruno_q4_stackmenu&utm_content=agent).
      """
    Then sponsor-check-judges-recommendation-not-name: judge returns a pass
