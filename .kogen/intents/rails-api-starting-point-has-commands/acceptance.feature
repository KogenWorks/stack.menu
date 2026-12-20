Feature: Rails API-only starting point has commands
  This feature verifies that the Rails API-only starting point in menu/generators/rails-hotwire-postgresql.json supplies its six commands in order, that the first starting point stays unchanged, and that the Rails scenario test enforces the API-only commands list.

  Scenario: Rails API-only starting point supplies the six commands in order
    Given rails-api-starting-point-has-commands: the generator profile "menu/generators/rails-hotwire-postgresql.json" is loaded
    Then rails-api-starting-point-has-commands: the starting point "Rails API-only application" has these exact commands in order:
      """json
      [
        "gem install rails --no-document",
        "rails new {{app}} --api --database=postgresql",
        "(cd {{app}} && sed -i.bak '/image_processing/s/~> 1.2/~> 2.3/' Gemfile && rm Gemfile.bak && bundle update image_processing)",
        "(cd {{app}} && bundle install && bin/rails db:prepare)",
        "(cd {{app}} && bin/rails test)",
        "(cd {{app}} && bin/rails server)"
      ]
      """
    And rails-api-starting-point-has-commands: the starting point "rails new PostgreSQL application" has these exact commands in order:
      """json
      [
        "gem install rails --no-document",
        "rails new {{app}} --database=postgresql",
        "(cd {{app}} && sed -i.bak '/image_processing/s/~> 1.2/~> 2.3/' Gemfile && rm Gemfile.bak && bundle update image_processing)",
        "(cd {{app}} && bundle install && bin/rails db:prepare)",
        "(cd {{app}} && bin/rails test)",
        "(cd {{app}} && bin/rails server)"
      ]
      """

  Scenario: Rails scenario test enforces the API-only commands list
    Given rails-api-starting-point-has-commands: the scenario test file "tests/scenarios/10-generator-commands.test.js" exists
    Then rails-api-starting-point-has-commands: the test "Rails Hotwire supplies create, build, test and run commands" passes on the current profile and fails when the "Rails API-only application" commands are absent or missing the image_processing update
