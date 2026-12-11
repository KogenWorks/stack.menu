Feature: Go service generator commands
  This feature covers the generator guidance for a new Go HTTP service project, using the command format of /home/lanes/work.noindex/loops/stack_menu/menu/generators/rails-hotwire-postgresql.json.

  Scenario: A Go service profile exposes the complete non-interactive workflow. Outcome: the first starting point in `/home/lanes/work.noindex/loops/stack_menu/menu/generators/go-service.json` has create, build, test, and run commands in that order; a profile with only setup instructions or missing any of those commands fails this outcome.
    Then stack-menu-commands-go-service: the Go service source supplies non-interactive create, build, test and run commands in that order with only the app placeholder

  Scenario: Commands operate on the generated project directory. Outcome: each command uses `{{app}}` to target the project; commands that build, test, or run outside that directory fail this outcome.
    Then stack-menu-commands-go-service: every Go service command after creation runs inside the generated project directory

  Scenario: Unsupported command placeholders are rejected. Outcome: the generator command check accepts `{{app}}` and rejects any other placeholder in the command array; accepting an additional placeholder fails this outcome.
    Then stack-menu-commands-go-service: the existing generator command check accepts the Go service commands and rejects an additional command with "{{name}}"

  Scenario: Repository checks pass after the profile change. Outcome: every check defined in `/home/lanes/work.noindex/loops/stack_menu/.kogen/project.yaml` passes, including js-syntax, py-compile, build, and scenario-checks.
    Then stack-menu-commands-go-service: the generator command tests pin the Go service commands and the fast repository checks pass
