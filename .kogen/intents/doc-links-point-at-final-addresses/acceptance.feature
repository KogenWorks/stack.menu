Feature: Documentation links point at final addresses
  This feature verifies that the published Laravel, Phoenix and Expo generator profiles link directly to their final documentation addresses instead of redirecting URLs.

  Scenario: The Laravel profile links to the current documentation path
    Given doc-links-point-at-final-addresses: a fresh production build of the site
    Then doc-links-point-at-final-addresses: the published "laravel-livewire-postgresql" generator profile contains "https://laravel.com/php/docs/13.x/installation" and does not contain "laravel.com/framework/docs"

  Scenario: The Phoenix profile links to the current documentation host
    Given doc-links-point-at-final-addresses: a fresh production build of the site
    Then doc-links-point-at-final-addresses: the published "elixir-phoenix-liveview" generator profile contains "https://phoenix.hexdocs.pm/installation.html" and does not contain "https://hexdocs.pm/"

  Scenario: The Expo profile links to the current submit page
    Given doc-links-point-at-final-addresses: a fresh production build of the site
    Then doc-links-point-at-final-addresses: the published "expo-react-native" generator profile contains "https://docs.expo.dev/deploy/submit-to-app-stores/" and does not contain "docs.expo.dev/submit/introduction"
