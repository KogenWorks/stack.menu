Feature: Rails starting point installs Rails and audits clean
  This feature verifies that in a fresh production build of the site, the first starting point of the rails-hotwire-postgresql profile installs Rails first, updates image_processing after rails new, and records the 2026-12-20 execution evidence.

  Scenario: The starting point installs Rails first
    Given rails-starting-point-installs-rails-audit-clean: a fresh production build of the site
    Then rails-starting-point-installs-rails-audit-clean: the published "rails-hotwire-postgresql" first starting point has first command "gem install rails --no-document"

  Scenario: The starting point raises the vulnerable gem
    Given rails-starting-point-installs-rails-audit-clean: a fresh production build of the site
    Then rails-starting-point-installs-rails-audit-clean: the published "rails-hotwire-postgresql" first starting point has a command containing "bundle update image_processing" after the "rails new" command

  Scenario: The profile says when it was run
    Given rails-starting-point-installs-rails-audit-clean: a fresh production build of the site
    Then rails-starting-point-installs-rails-audit-clean: the published "rails-hotwire-postgresql" profile has reviewed_on "2026-12-20" and evidence_status containing "Executed 2026-12-20"
