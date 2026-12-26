Feature: Standalone One framework stack guide

  This feature adds an informational standalone guide for the One framework (onestack.dev)
  at /one/, with Markdown twins, sitemap and header integration, and an entry under
  Language stack guides in /llms.txt.

  Scenario: Build produces One guide HTML, Markdown twins, canonical metadata, sitemap, and header rules
    When add-one-framework-stack-guide: the site is built
    Then add-one-framework-stack-guide: the One guide HTML and Markdown twins exist with at least 300 words
    And add-one-framework-stack-guide: the One guide HTML has unique metadata, canonical URL, sitemap entry, and bounded header rules
    And add-one-framework-stack-guide: One is not listed as a curated profile or recommendation

  Scenario: One guide states the alpha caveat, per-platform status table, primary sources, quick start, and review date
    When add-one-framework-stack-guide: the site is built
    Then add-one-framework-stack-guide: the alpha caveat appears in the One HTML and Markdown outputs
    And add-one-framework-stack-guide: the One guide includes all primary facts, tagged source links, curated comparisons, and independence note
    And add-one-framework-stack-guide: the One guide omits em dashes and exclamation marks outside code and stores clean source URLs

  Scenario: llms.txt links the One guide under Language stack guides only
    When add-one-framework-stack-guide: the site is built
    Then add-one-framework-stack-guide: llms.txt lists the One guide under Language stack guides only while keeping existing entries
