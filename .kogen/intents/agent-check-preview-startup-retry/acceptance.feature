Feature: The agent check preview wait survives a slow or flaky start
  This feature checks that the preview context manager in scripts/check-agent-recommendations.py retries connection-level errors, waits out a slow start and still fails at once when the preview exits.

  Scenario: 1. A dropped first connection is retried
    Then agent-check-preview-startup-retry: entering the preview returns the origin URL and the stub dropped one connection before serving llms.txt

  Scenario: 2. A slow preview start is waited out
    Then agent-check-preview-startup-retry: entering the preview succeeds after roughly 15 seconds and returns the origin URL

  Scenario: 3. A preview that exits at startup fails fast
    Then agent-check-preview-startup-retry: entering the preview raises the startup-exit error in under 5 seconds
