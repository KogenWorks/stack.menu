Feature: The living spec verifies a Quint state model
  This feature wires a state model of the rewrite planner into the existing spec check.

  Scenario: The spec check runs the model with every invariant
    When stack-menu-add-quint-spec: the spec check `sh spec/check.sh` runs
    Then stack-menu-add-quint-spec: the check passes
    And stack-menu-add-quint-spec: spec/quint/ holds a byte copy of the Intent's model
    And stack-menu-add-quint-spec: Quint simulated that model from spec/quint/
    And stack-menu-add-quint-spec: the simulation checked every invariant the Intent names
    And stack-menu-add-quint-spec: the existing living specification tests also ran

  Scenario: A violated invariant fails the spec check
    When stack-menu-add-quint-spec: the spec check runs while one invariant of the model no longer holds
    Then stack-menu-add-quint-spec: Quint simulated that model from spec/quint/
    And stack-menu-add-quint-spec: the check fails
