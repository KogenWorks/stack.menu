Feature: Context routing and recommendation policy
  Deterministic stack selection, preservation, migration, and HTTP /route behavior.

  @ROUT-1
  Scenario: Task defaults, reviewed overrides, and legacy aliases resolve deterministically
    Then choosing these curated tasks returns the expected primary profile:
      | use_case       | primary                        |
      | content-site   | astro-content                  |
      | web-product    | rails-hotwire-postgresql       |
      | live-web       | elixir-phoenix-liveview        |
      | admin-web      | python-django                  |
      | browser-client | typescript-react-vite-browser  |
      | api-service    | go-service                     |
      | cli            | go-cli                         |
      | automation     | python-scripts-workers         |
    And choosing "cross-platform-mobile" without mobile_platform returns conditional primary "expo-react-native" with a pending question
    And reviewed task overrides return the expected primary profile:
      | use_case              | dimension       | value   | primary                     |
      | web-product           | ecosystem       | python  | python-django               |
      | web-product           | ecosystem       | php     | laravel-livewire-postgresql |
      | web-product           | ecosystem       | elixir  | elixir-phoenix-liveview     |
      | web-product           | ecosystem       | react   | typescript-next-node        |
      | api-service           | ecosystem       | python  | python-fastapi              |
      | api-service           | ecosystem       | rust    | rust-service                |
      | cli                   | ecosystem       | rust    | rust-cli                    |
      | cross-platform-mobile | mobile_platform | ios     | swift-swiftui-ios           |
      | cross-platform-mobile | mobile_platform | android | kotlin-compose-android      |
      | cross-platform-mobile | mobile_platform | shared  | expo-react-native           |
    And legacy aliases map to canonical tasks and reject conflicting preferences:
      | alias           | task                  | primary                | conflict_dimension | conflict_value |
      | python-api      | api-service           | python-fastapi         | ecosystem          | php            |
      | react-fullstack | web-product           | typescript-next-node   | ecosystem          | php            |
      | ios             | cross-platform-mobile | swift-swiftui-ios      | mobile_platform    | android        |
      | android         | cross-platform-mobile | kotlin-compose-android | mobile_platform    | ios            |

  @ROUT-2
  Scenario: Hard constraints never replace the default and UI filters only explicit web
    Then choosing "web-product" with static_only keeps infeasible primary "rails-hotwire-postgresql" and reports a hard-constraint nudge
    And choosing "web-product" with offline_edits keeps infeasible primary "rails-hotwire-postgresql" and reports a hard-constraint nudge
    And UI preference "client" filters candidates for component "web" but leaves component "api" and unspecified component unchanged

  @ROUT-3
  Scenario: Recommendation roles mark feasible primaries and alternatives without reordering
    Then routing choose for every task marks feasible primaries and profile-backed alternatives without dropping or reordering candidates
    And choosing "live-web" with static_only marks no candidate as primary
    And build, migrate, and untasked choose omit recommendation and recommendation_role and keep schema_version "1.1"

  @ROUT-4
  Scenario: Building with any chosen stack preserves it under conflicting hints
    Then every curated profile is preserved under goal "build" even with conflicting task, ecosystem, or component hints
    And building with "expo-react-native" and component "ios" keeps only "expo-react-native" and never injects "swift-swiftui-ios"

  @ROUT-5
  Scenario: Migration evaluates roles, accepts source-only entries as sources, and keeps unlisted sources open
    Then migrating "typescript-next-node" to "typescript-next-node" asks an installed-version question with no recommendation
    And migrating "typescript-next-node" to "go-cli" keeps both guides and reports missing roles and clarification questions
    And every rewrite source in "menu/rewrite-sources.json" is accepted as existing_stack, rejected as target_stack, and omitted from choose candidates
    And migrating an unlisted source "legacy-monolith" returns unknown_source true with research questions and no language-guessed stack guide

  @ROUT-6
  Scenario: Desktop requests return an uncurated lead with empty candidates and no substitute
    Then routing desktop via component "desktop" or use_case "desktop-app" returns uncurated primary "tauri-2-desktop" with empty candidates and a consequential question
    And no curated profile or generator exists for desktop frameworks

  @ROUT-7
  Scenario: HTTP /route handler enforces status codes, HEAD parity, and outbound link tagging
    Then bare GET "/route" returns 200 JSON contract with Cache-Control "no-store" and X-Robots-Tag "noindex"
    And GET queries and POST JSON on "/route" match routeContext with tagged outbound links
    And HEAD "/route" mirrors GET status and headers with an empty body for valid and invalid queries
    And invalid "/route" requests return 400, oversized POST returns 413, non-JSON POST returns 415, and unsupported methods return 405
