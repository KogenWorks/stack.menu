Feature: Living specification checked by every build
  This feature verifies that the repository ships a zero-dependency living specification under spec/, automatically rebuilds missing or stale outputs, expresses lasting falsifiable promises, registers the spec check in .kogen/project.yaml, and updates the recorded .kogen/project.yaml SHA-256 in earlier Intent stack-menu-make-check-entry.

  Scenario: Offline traceability and Gherkin scenario verification in spec/spec.test.mjs
    Then living-spec-checked-by-every-build: spec/spec.test.mjs passes offline via sh spec/check.sh with all 15 scenarios and rejects duplicate prose IDs, missing requirement tags, unmatched steps, and tampered dist/ outputs
    And living-spec-checked-by-every-build: spec/README.md maps spec/ and states no Quint model, prose chapters define ROUT-1..ROUT-7, REPR-1..REPR-5, and SPON-1..SPON-3, and spec/ code files have executable spec/check.sh, zero comments or TODOs, and zero third-party imports

  Scenario: Automatic rebuild on missing or stale build outputs in spec/ensure-build.mjs
    Then living-spec-checked-by-every-build: spec/ensure-build.mjs skips rebuild when outputs are fresh, rebuilds when dist/index.html or .generated/build-digest.json is missing or package.json is newer, and fails when the build omits either output

  Scenario: Living specification feature files express lasting falsifiable promises without pinned sponsors or transient marketing copy
    Then living-spec-checked-by-every-build: the three feature files under spec/features/ cover all 15 requirement IDs with 15 falsifiable scenarios and contain no active sponsor names, sponsor domains, or homepage opening marketing sentences

  Scenario: .kogen/project.yaml registers the spec check running sh spec/check.sh
    Then living-spec-checked-by-every-build: .kogen/project.yaml registers the spec check running sh spec/check.sh directly after scenario-checks and has SHA-256 738af2efe74ef54a1e03b07659ac221ce5666b7aaecad187f260cb05c0d71eaa

  Scenario: Earlier Intent stack-menu-make-check-entry records the updated .kogen/project.yaml SHA-256
    Then living-spec-checked-by-every-build: .kogen/intents/stack-menu-make-check-entry/acceptance.feature records SHA-256 738af2efe74ef54a1e03b07659ac221ce5666b7aaecad187f260cb05c0d71eaa
