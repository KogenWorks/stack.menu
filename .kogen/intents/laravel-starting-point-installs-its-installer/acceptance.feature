Feature: Laravel starting point installs its installer
  This feature verifies that in a fresh production build of the site, the first starting point of the laravel-livewire-postgresql profile installs the Laravel installer before running laravel new, and records the 2026-12-20 execution evidence.

  Scenario: The starting point installs the installer first
    Given laravel-starting-point-installs-its-installer: a fresh production build of the site
    Then laravel-starting-point-installs-its-installer: the published "laravel-livewire-postgresql" first starting point has first command "composer global require laravel/installer" followed by the "laravel new" command

  Scenario: The profile says when it was run
    Given laravel-starting-point-installs-its-installer: a fresh production build of the site
    Then laravel-starting-point-installs-its-installer: the published "laravel-livewire-postgresql" profile has reviewed_on "2026-12-20" and evidence_status containing "Executed 2026-12-20"
