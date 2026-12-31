module rewrite_planner {
  val SOURCES = Set("fit", "gap", "other")
  val TARGETS = Set("", "target")
  val MODES = Set("compatible", "incremental", "target")
  val SCOPES = Set("extract", "redesign")

  var source: str
  var target: str
  var named: bool
  var mode: str
  var scope: str
  var confirmed: bool
  var assessment: bool

  val pairNeedsScope = source != "" and target != "" and source != "fit"

  action init = all {
    source' = "",
    target' = "",
    named' = false,
    mode' = "incremental",
    scope' = "",
    confirmed' = false,
    assessment' = false,
  }

  action pickSource(choice: str): bool = all {
    choice != source,
    source' = choice,
    target' = target,
    named' = named,
    mode' = mode,
    scope' = "",
    confirmed' = false,
    assessment' = false,
  }

  action pickTarget(choice: str): bool = all {
    choice != target,
    target' = choice,
    source' = source,
    named' = named,
    mode' = mode,
    scope' = "",
    confirmed' = false,
    assessment' = false,
  }

  action nameOtherSource(present: bool): bool = all {
    source == "other",
    named' = present,
    source' = source,
    target' = target,
    mode' = mode,
    scope' = scope,
    confirmed' = false,
    assessment' = false,
  }

  action chooseScope(choice: str): bool = all {
    pairNeedsScope,
    not(confirmed),
    not(assessment),
    scope' = choice,
    confirmed' = false,
    source' = source,
    target' = target,
    named' = named,
    mode' = mode,
    assessment' = assessment,
  }

  action submitScope = all {
    pairNeedsScope,
    not(confirmed),
    not(assessment),
    scope != "",
    confirmed' = true,
    mode' = if (scope == "redesign") "target" else mode,
    source' = source,
    target' = target,
    named' = named,
    scope' = scope,
    assessment' = assessment,
  }

  action editScope = all {
    confirmed,
    not(assessment),
    confirmed' = false,
    source' = source,
    target' = target,
    named' = named,
    mode' = mode,
    scope' = scope,
    assessment' = assessment,
  }

  action pickMode(choice: str): bool = all {
    not(assessment),
    not(pairNeedsScope) or confirmed,
    not(confirmed and scope == "redesign") or choice == "target",
    mode' = choice,
    source' = source,
    target' = target,
    named' = named,
    scope' = scope,
    confirmed' = confirmed,
    assessment' = assessment,
  }

  action prepareAssessment = all {
    not(assessment),
    source != "",
    source != "other" or named,
    assessment' = true,
    target' = "",
    scope' = "",
    confirmed' = false,
    source' = source,
    named' = named,
    mode' = mode,
  }

  action step = any {
    nondet choice = SOURCES.oneOf()
    pickSource(choice),
    nondet choice = TARGETS.oneOf()
    pickTarget(choice),
    nondet present = Set(true, false).oneOf()
    nameOtherSource(present),
    nondet choice = SCOPES.oneOf()
    chooseScope(choice),
    submitScope,
    editScope,
    nondet choice = MODES.oneOf()
    pickMode(choice),
    prepareAssessment,
  }

  val confirmedScopeIsComplete = confirmed implies (pairNeedsScope and scope != "")

  val assessmentHasNoTarget = assessment implies and {
    target == "",
    scope == "",
    not(confirmed),
    source != "",
    source != "other" or named,
  }

  val redesignUsesTargetMode = (confirmed and scope == "redesign") implies mode == "target"
}
