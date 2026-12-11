# Add Swift SwiftUI iOS generator commands

Slug: stack-menu-commands-swift-ios-v2
Model: not applicable — this changes static generator guidance, not meaningful evolving state.
Acceptance:
- .kogen/intents/stack-menu-commands-swift-ios-v2/acceptance.feature
- features/steps/stack-menu-commands-swift-ios-v2__steps.js

`menu/generators/swift-swiftui-ios.json` lacks non-interactive create, build, test and run commands for `kogen-setup` (decision "[kogen-setup] Setup covers every stack in stack.menu; no starter product"). Provide them as the ordered string `commands` array of the only starting point, "Xcode iOS App template", matching the schema used by `menu/generators/rails-hotwire-postgresql.json`. The commands are, in order, create, build, test and run; create makes the new `{{app}}` project directory, and build, test and run each work inside it. The only placeholder is `{{app}}`. Existing guidance in the record stays unchanged. The existing generator-command check in `tests/scenarios/10-generator-commands.test.js`, which already covers every file in `menu/generators`, must accept the new commands and reject a command with another placeholder; it is unchanged. The checks in `.kogen/project.yaml` (js-syntax, py-compile, build, scenario-checks) must pass. No comments, fallbacks or options are added, and nothing beyond these outcomes. No AGENTS.md or GEMINI.md file is added. This Intent supersedes the stopped item stack-menu-commands-swift-ios (95cff4e0).

## Decisions
- Add the `commands` array to the only starting point, "Xcode iOS App template"; follow-up generators keep their object-form `commands`. (constraint: {{app}} is the only placeholder) (constraint: existing guidance and the existing generator-command check stay unchanged) (evidence: menu/generators/swift-swiftui-ios.json; menu/generators/rails-hotwire-postgresql.json; menu/generators/README.md; tests/scenarios/10-generator-commands.test.js) (source: request)
- The only placeholder in the commands is `{{app}}`; the existing check that rejects any other placeholder stays unchanged. (evidence: tests/scenarios/10-generator-commands.test.js; menu/generators/README.md) (source: request)
- Shaper choice, not stated by the request and not asserted by acceptance: neither Xcode nor `swift package init` offers a non-interactive iOS app initializer (the profile says so), so the Builder's create command may use XcodeGen, generating the Xcode project from a `project.yml` the command writes, with a SwiftUI app source and a Swift Testing test file; this contradicts the profile's note against unreviewed third-party generators, which stays unchanged because the request limits the change to the commands array. (decision: D3, round 1) (evidence: menu/generators/swift-swiftui-ios.json) (assumption: the user accepts XcodeGen (installed by the operator, for example with Homebrew) as the create tool and the contradiction with the unchanged note; the commands were not executed because this environment has no Swift, Xcode or XcodeGen, and web lookup was denied in this session) (source: request)
- Shaper choice, not stated by the request and not asserted by acceptance: build uses `xcodebuild build` for the generic iOS Simulator, test uses `xcodebuild test` on the `iPhone 17` simulator, run uses `xcrun simctl` to boot, install and launch the app with bundle identifier `com.example.{{app}}`, using `-derivedDataPath build`; deployment target 17.0; `{{app}}` must be a valid Swift module name. (decision: D4, round 1) (evidence: menu/generators/swift-swiftui-ios.json) (assumption: the user accepts the fixed `iPhone 17` simulator name, the `com.example` prefix and iOS 17.0; none was verified against an installed Xcode) (source: request)
- The `evidence_status` of the record stays unchanged because no command was newly run. (decision: D5, round 1) (evidence: menu/generators/swift-swiftui-ios.json) (source: request)
- No AGENTS.md or GEMINI.md file is added, and no starter product: only command strings are added. (decision: D6, round 1) (evidence: menu/generators/swift-swiftui-ios.json) (source: request)
- Add string commands to the only starting point 'Xcode iOS App template' of menu/generators/swift-swiftui-ios.json: create, build, test, run with {{app}} as sole placeholder (decision: D1, round 1) (constraint: {{app}} is the only placeholder) (constraint: existing guidance and existing check unchanged) (evidence: menu/generators/swift-swiftui-ios.json; menu/generators/rails-hotwire-postgresql.json; menu/generators/README.md; tests/scenarios/10-generator-commands.test.js) (source: request)
- Create uses XcodeGen with a command-written project.yml because no official non-interactive iOS app initializer exists (decision: D2, round 1) (evidence: menu/generators/swift-swiftui-ios.json) (assumption: Commands not executed: no Swift/Xcode/XcodeGen here and web lookup was denied; simulator name iPhone 17, iOS 17.0 and com.example prefix unverified.) (source: request)

## Source comparison
- Addressed: the request's `commands` array of non-interactive create, build, test and run commands in `menu/generators/swift-swiftui-ios.json`, matching the schema of `menu/generators/rails-hotwire-postgresql.json`, is covered by the first scenario.
- Addressed: `{{app}}` as the only placeholder, with any other placeholder rejected by the generator command check, is covered by the first scenario (placeholder inspection) and the second scenario, which runs the existing check on a disposable copy with and without an added command containing `{{name}}`.
- Addressed: all `.kogen/project.yaml` checks (js-syntax, py-compile, build, scenario-checks) must pass; Kogen runs them and acceptance does not duplicate them.
- Addressed: the two stated decisions (no AGENTS.md or GEMINI.md files; setup covers every stack, no starter product).
- Omitted intentionally: any change to other profiles, to the check itself, to evidence status, to rendered guidance, to existing tests, and any comment, fallback or option. The earlier item stack-menu-commands-swift-ios (95cff4e0), stopped after an authentication error, is superseded by this Intent and is not reused.

## Tests
- Swift iOS starting point supplies non-interactive create, build, test and run commands with only the app placeholder: inspect the command strings in the source record (integration)
- Existing generator-command check accepts the Swift iOS commands and rejects another placeholder: run the existing check on clean and modified copies of the source record (regression)
- Configured project checks remain passing: run the `.kogen/project.yaml` checks (existing)

## Feasibility
- none
