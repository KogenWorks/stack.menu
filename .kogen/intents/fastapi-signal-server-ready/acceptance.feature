Feature: FastAPI scaffold run readiness declaration
  This feature covers the run_ready declaration on the first FastAPI starting point in menu/generators/python-fastapi.json and its delivery by the site build.

  Scenario: FastAPI declares run_ready
    Then fastapi-signal-server-ready: the first FastAPI starting point declares run_ready with the loopback URL and the exact Hello World body

  Scenario: Declaration matches the development server command
    Then fastapi-signal-server-ready: the declared run_ready address is the one served by the fourth FastAPI command

  Scenario: Existing FastAPI commands and metadata are preserved
    Then fastapi-signal-server-ready: the four FastAPI commands and the rest of the FastAPI profile are unchanged

  Scenario: Only the first FastAPI starting point is newly marked
    Then fastapi-signal-server-ready: run_ready is declared only on the first FastAPI starting point and the existing Go service declaration

  Scenario: The site build delivers the declaration
    Then fastapi-signal-server-ready: the site build delivers the FastAPI generator JSON with run_ready intact
