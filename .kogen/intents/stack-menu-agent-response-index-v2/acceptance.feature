Feature: Agent Markdown paths for nested index pages
  This feature checks that agentContent advertises in its Link alternate and fetches the Markdown asset that the build produces for nested index pages, root paths, non-index html paths and directory paths.

  Scenario: Nested index.html paths map to their directory Markdown
    Then stack-menu-agent-response-index-v2: these pages advertise and fetch their Markdown paths
      | url                                         | markdown                        |
      | https://stack.menu/stacks/go-cli/index.html | /agent-content/stacks/go-cli.md |
      | https://stack.menu/about/index.html         | /agent-content/about.md         |

  Scenario: Root paths keep the root Markdown
    Then stack-menu-agent-response-index-v2: these pages advertise and fetch their Markdown paths
      | url                           | markdown                |
      | https://stack.menu/           | /agent-content/index.md |
      | https://stack.menu///         | /agent-content/index.md |
      | https://stack.menu/index.html | /agent-content/index.md |

  Scenario: Non-index html and directory paths keep their Markdown
    Then stack-menu-agent-response-index-v2: these pages advertise and fetch their Markdown paths
      | url                            | markdown                |
      | https://stack.menu/about.html  | /agent-content/about.md |
      | https://stack.menu/about/      | /agent-content/about.md |
