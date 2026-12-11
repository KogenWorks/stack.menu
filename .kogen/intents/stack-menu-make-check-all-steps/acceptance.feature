Feature: Make check runs every step
  This feature makes make check run every check step in one pass, report every failure and a summary, and exit non-zero if any step failed.

  Scenario: make check exits 0 when every check passes
    Given stack-menu-make-check-all-steps: a scratch project with syntax errors in "none" and failing npm scripts "none"
    When stack-menu-make-check-all-steps: make check runs in the scratch project
    Then stack-menu-make-check-all-steps: make check exited with status zero
    And stack-menu-make-check-all-steps: every JS file was syntax-checked once and then the other three steps ran in order
    And stack-menu-make-check-all-steps: the last line of the output is "summary: 0 of 4 steps failed"

  Scenario: Two JS files with syntax errors
    Given stack-menu-make-check-all-steps: a scratch project with syntax errors in "functions/bad-one.js,lib/bad-two.js" and failing npm scripts "none"
    When stack-menu-make-check-all-steps: make check runs in the scratch project
    Then stack-menu-make-check-all-steps: make check exited non-zero
    And stack-menu-make-check-all-steps: every JS file was syntax-checked once and then the other three steps ran in order
    And stack-menu-make-check-all-steps: the output reports "js-syntax,functions/bad-one.js,lib/bad-two.js"
    And stack-menu-make-check-all-steps: the last line of the output is "summary: 1 of 4 steps failed"

  Scenario: JS and Python syntax both fail
    Given stack-menu-make-check-all-steps: a scratch project with syntax errors in "lib/bad-js.js,scripts/bad-py.py" and failing npm scripts "none"
    When stack-menu-make-check-all-steps: make check runs in the scratch project
    Then stack-menu-make-check-all-steps: make check exited non-zero
    And stack-menu-make-check-all-steps: every JS file was syntax-checked once and then the other three steps ran in order
    And stack-menu-make-check-all-steps: the output reports "js-syntax,lib/bad-js.js,py-compile"
    And stack-menu-make-check-all-steps: the last line of the output is "summary: 2 of 4 steps failed"

  Scenario: A failing build does not stop the later step
    Given stack-menu-make-check-all-steps: a scratch project with syntax errors in "none" and failing npm scripts "build"
    When stack-menu-make-check-all-steps: make check runs in the scratch project
    Then stack-menu-make-check-all-steps: make check exited non-zero
    And stack-menu-make-check-all-steps: every JS file was syntax-checked once and then the other three steps ran in order
    And stack-menu-make-check-all-steps: the output reports "build"
    And stack-menu-make-check-all-steps: the last line of the output is "summary: 1 of 4 steps failed"
