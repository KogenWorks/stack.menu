# Generate Info.plist for SwiftUI unit-test target

Slug: swiftui-starting-point-tests-run
Model: not applicable — static generator profile command change with no state transitions
Acceptance:
- .kogen/intents/swiftui-starting-point-tests-run/acceptance.feature
- features/steps/swiftui-starting-point-tests-run__steps.js

Update starting point 1 ("Xcode iOS App template") of the `swift-swiftui-ios` generator profile in `menu/generators/swift-swiftui-ios.json` so the XcodeGen `project.yml` written by its first (create) command gives the `{{app}}Tests` unit-test target a generated Info.plist, the same way the application target has one. Currently the application target sets:

```yaml
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: com.example.{{app}}
        GENERATE_INFOPLIST_FILE: YES
```

while `{{app}}Tests` has no `settings` block, causing the published test command on macOS to fail:

```text
xcodebuild test -project Halcyon.xcodeproj -scheme Halcyon -destination 'platform=iOS Simulator,name=iPhone 17' -derivedDataPath build
error: Cannot code sign because the target does not have an Info.plist file and one is not being generated automatically.
** TEST FAILED **
(exit 65)
```

Add `settings:` / `base:` / `GENERATE_INFOPLIST_FILE: YES` under `{{app}}Tests` in `project.yml`. Leave the rest of the create command and the build, test and launch commands unchanged, and rebuild so the published generator files (`dist/generators/swift-swiftui-ios.json`, `dist/generators.json`) and the guide's structured record (`dist/stacks/swift-swiftui-ios/record.json`) stay in step. The Build host has no Xcode, so verification inspects what the published commands write rather than running `xcodebuild`.

## Decisions
- Edit starting_points[0].commands[0] in menu/generators/swift-swiftui-ios.json to add settings.base.GENERATE_INFOPLIST_FILE: YES under the {{app}}Tests target in project.yml while keeping the other three commands unchanged and letting npm run build keep published generator outputs and the guide record in step (decision: D1, round 1) (constraint: only {{app}}Tests settings in project.yml change, and build, test and launch commands stay identical) (constraint: {{app}} remains the only placeholder) (evidence: menu/generators/swift-swiftui-ios.json; scripts/build-menu.py; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (assumption: Xcode and XcodeGen are not available on this host; macOS xcodebuild test execution is taken from the request rather than re-run here) (source: request)

## Source comparison
- Addressed: `project.yml` written by the published create command for profile `swift-swiftui-ios`, starting point 1 ("Xcode iOS App template"), sets `GENERATE_INFOPLIST_FILE: YES` under `settings.base` for both the application target and the `{{app}}Tests` unit-test target (covered by acceptance scenario 1).
- Addressed: starting point 1 retains the same four commands in the same order with identical build, test and launch command text, and the published generator outputs and guide record stay in step (covered by acceptance scenario 2 and `tests/scenarios/8-representations.test.js`).
- Addressed: no macOS Xcode execution is required on the Build host; acceptance executes only the shell command that writes `project.yml` with a stubbed `xcodegen`.

## Tests
- Published create command gives both application and unit-test targets a generated Info.plist: add a SwiftUI iOS starting-point regression test in tests/scenarios/10-generator-commands.test.js and verify published output in acceptance.feature (regression)
- Published generator files and guide record stay in step with menu/generators/swift-swiftui-ios.json: tests/scenarios/8-representations.test.js and acceptance.feature (existing)
- Starting point commands keep only the app placeholder and valid string array shape: tests/scenarios/10-generator-commands.test.js (existing)

## Feasibility
- none
