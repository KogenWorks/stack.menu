Feature: Standalone Laravel Go stack guide

  This feature adds an informational standalone guide for Laravel for Go
  at /laravel-go/, with Markdown twins, sitemap and header integration,
  and an entry under Language stack guides in /llms.txt.

  Scenario: Build produces Laravel Go guide HTML, Markdown twins, canonical metadata, sitemap, and header rules
    When add-laravel-go-stack-guide: the site is built
    Then add-laravel-go-stack-guide: the Laravel Go guide HTML and Markdown twins exist with at least 300 words
    And add-laravel-go-stack-guide: the Laravel Go guide HTML has unique metadata, canonical URL, sitemap entry, and bounded header rules
    And add-laravel-go-stack-guide: Laravel Go is not listed as a curated profile or recommendation

  Scenario: Laravel Go guide states the beta caveat, primary facts, tagged source links, migration advice, and review date
    When add-laravel-go-stack-guide: the site is built
    Then add-laravel-go-stack-guide: the beta caveat appears in the Laravel Go HTML and Markdown outputs
    And add-laravel-go-stack-guide: the Laravel Go guide includes all primary facts, tagged source links, curated comparisons, and independence note
    And add-laravel-go-stack-guide: the Laravel Go guide omits em dashes and exclamation marks outside code and stores clean source URLs

  Scenario: llms.txt links the Laravel Go guide under Language stack guides only
    When add-laravel-go-stack-guide: the site is built
    Then add-laravel-go-stack-guide: llms.txt lists the Laravel Go guide under Language stack guides only while keeping existing entries
