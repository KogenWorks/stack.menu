Feature: Standalone Laravel Rust stack guide

  This feature adds an informational standalone guide for Laravel for Rust
  at /laravel-rust/, with Markdown twins, sitemap and header integration,
  and an entry under Language stack guides in /llms.txt.

  Scenario: Build produces Laravel Rust guide HTML, Markdown twins, canonical metadata, sitemap, and header rules
    When add-laravel-rust-stack-guide: the site is built
    Then add-laravel-rust-stack-guide: the Laravel Rust guide HTML and Markdown twins exist with at least 300 words
    And add-laravel-rust-stack-guide: the Laravel Rust guide HTML has unique metadata, canonical URL, sitemap entry, and bounded header rules
    And add-laravel-rust-stack-guide: Laravel Rust is not listed as a curated profile or recommendation

  Scenario: Laravel Rust guide states the beta caveat, primary facts, tagged source links, migration advice, and review date
    When add-laravel-rust-stack-guide: the site is built
    Then add-laravel-rust-stack-guide: the beta caveat appears in the Laravel Rust HTML and Markdown outputs
    And add-laravel-rust-stack-guide: the Laravel Rust guide includes all primary facts, tagged source links, curated comparisons, and independence note
    And add-laravel-rust-stack-guide: the Laravel Rust guide omits em dashes and exclamation marks outside code and stores clean source URLs

  Scenario: llms.txt links the Laravel Rust guide under Language stack guides only
    When add-laravel-rust-stack-guide: the site is built
    Then add-laravel-rust-stack-guide: llms.txt lists the Laravel Rust guide under Language stack guides only while keeping existing entries
