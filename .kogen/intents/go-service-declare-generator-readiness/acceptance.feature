Feature: Go service run readiness declaration
  This feature covers the run_ready declaration on the first Go service starting point in menu/generators/go-service.json, its README description and its delivery by the site build.

  Scenario: Go service declares run_ready
    Then go-service-declare-generator-readiness: the Go service first starting point declares run_ready with exactly the loopback URL and body ok

  Scenario: Declaration matches the generated service
    Then go-service-declare-generator-readiness: the declared run_ready matches the address and response of the generated Go service

  Scenario: Existing Go service commands and metadata are preserved
    Then go-service-declare-generator-readiness: the four Go service commands and the rest of the Go service profile are unchanged

  Scenario: Only the first Go service starting point is marked
    Then go-service-declare-generator-readiness: run_ready is declared only on the first Go service starting point and the Go CLI profile has none

  Scenario: The README describes run_ready
    Then go-service-declare-generator-readiness: the generator README describes run_ready as optional readiness evidence without implying published Kogen support

  Scenario: The site build delivers the declaration
    Then go-service-declare-generator-readiness: the site build delivers the Go service generator JSON with run_ready intact
