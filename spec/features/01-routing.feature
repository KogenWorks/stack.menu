Feature: Deterministic context routing

  @ROUT-1
  Scenario: Task defaults, overrides, legacy aliases, and conflict rejection
    When routing chooses across every task default, reviewed override, and legacy alias
    Then each task default resolves to its curated primary profile
    And each reviewed ecosystem and mobile override resolves to its override primary
    And each legacy alias maps to its neutral task with recorded constraints and rejects conflicting preferences

  @ROUT-2
  Scenario: Hard constraints preserve infeasible primaries and ui filters only web
    When routing applies static_only and offline_edits hard constraints and ui filters
    Then infeasible task primaries stay identified with feasible false and a conflict nudge
    And ui filters candidates only when component is explicitly web

  @ROUT-3
  Scenario: Recommendation roles mark every candidate in catalogue order
    When routing chooses a stack for each curated task
    Then every feasible candidate carries primary, alternative, or null in selection-index order

  @ROUT-4
  Scenario: Explicit chosen stack is preserved under conflicting hints
    When routing builds with each curated profile alongside conflicting task, ecosystem, and component hints
    Then the chosen profile remains the sole candidate with no recommendation override and a preservation nudge

  @ROUT-5
  Scenario: Migration checks roles, accepts rewrite sources as existing only, and keeps unlisted sources unmapped
    When routing evaluates same-stack, role-mismatched, rewrite-source, and unlisted migrations
    Then same-stack migration asks about installed-version changes with no candidates
    And role-mismatched migration reports missing roles while retaining both source and target resources
    And rewrite sources are accepted as existing_stack and rejected as target_stack
    And unlisted sources record unknown_source true without substituting a curated guide by language

  @ROUT-6
  Scenario: Desktop choice returns an uncurated research lead without substitution
    When routing chooses for desktop component or desktop-app task
    Then the response returns an uncurated research lead with feasible null, a clarifying question, and zero curated candidates

  @ROUT-7
  Scenario: Route HTTP handler enforces status codes, HEAD parity, and outbound tagging
    When HTTP requests hit the /route handler across invalid, unsupported, oversized, and valid inputs
    Then /route returns 400, 405 with Allow, 413, and 415 for rejected requests
    And valid GET responses match routeContext with outbound links tagged utm_source=stackmenu
    And HEAD responses mirror GET status and headers with an empty body
