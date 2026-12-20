Feature: Go CLI details include format step
  This feature verifies that the published Go CLI starting point command_details includes the gofmt -w . entry directly after cobra-cli init.

  Scenario: The details include the format step
    Given go-cli-details-include-format-step: a fresh production build of the site
    Then go-cli-details-include-format-step: the published "go-cli" first starting point command_details has an entry directly after "cobra-cli init" with run "gofmt -w .", cwd "/path/to/workspace/project", and purpose "Format the generated Go source."
