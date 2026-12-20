Feature: Go CLI starting point formats its output
  This feature verifies that the published Go CLI starting point create command runs gofmt before go mod tidy and records its execution review metadata.

  Scenario: The created project is formatted
    Given go-cli-starting-point-formats-its-output: a fresh production build of the site
    Then go-cli-starting-point-formats-its-output: the published "go-cli" starting point "Go module plus Cobra generator" first command contains "init && gofmt -w . && go mod tidy"

  Scenario: The profile says it was run
    Given go-cli-starting-point-formats-its-output: a fresh production build of the site
    Then go-cli-starting-point-formats-its-output: the published "go-cli" profile has reviewed_on "2026-12-20" and evidence_status starting with "executed 2026-12-20"
