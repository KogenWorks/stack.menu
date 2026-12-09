Feature: One make check entry point
  This feature gives the repository a single make target that runs the configured checks in order and stops at the first failure.

  Scenario: `make check` runs the listed checks in order
    Then stack-menu-make-check-entry: make -n check prints exactly these commands in order, also when a file named check exists:
      """
      for f in functions/*.js lib/*.js public/*.js public/design/*.js scripts/*.mjs; do node --check "$f" || exit 1; done
      python3 -m py_compile scripts/*.py
      npm run build
      STACK_MENU_CHECK_AGENT=1 npm run check
      """

  Scenario: It stops at the first failure
    Given stack-menu-make-check-entry: a scratch directory with source files for every listed glob and stub programs node, python3 and npm that log each call, node failing
    Then stack-menu-make-check-entry: make check in the scratch directory exits non-zero and runs only the failing first command

  Scenario: The README names it
    Then stack-menu-make-check-entry: README.md tells the reader to run `make check` before finishing a change

  Scenario: Nothing else changes
    Then stack-menu-make-check-entry: .kogen/project.yaml has the SHA-256 4e0b2b460b66419850ecf2645e0178dfbb01a91aa069e3478514249072a20b73
