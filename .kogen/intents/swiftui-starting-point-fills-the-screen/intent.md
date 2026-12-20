# Set SwiftUI iOS launch screen and iOS 26 target

Slug: swiftui-starting-point-fills-the-screen
Model: not applicable — static generator profile command change with no state transitions
Acceptance:
- .kogen/intents/swiftui-starting-point-fills-the-screen/acceptance.feature
- features/steps/swiftui-starting-point-fills-the-screen__steps.js

Update the `project.yml` text written by the first (create) command of starting point `"Xcode iOS App template"` in `menu/generators/swift-swiftui-ios.json` (`swift-swiftui-ios`) so that apps generated from it fill the iPhone screen without letterboxing and target iOS 26.0:

- add `INFOPLIST_KEY_UILaunchScreen_Generation: YES` to the application target's `settings.base`;
- change `options.deploymentTarget.iOS` from `"17.0"` to `"26.0"`.

Nothing else in the starting point changes: the other three commands (build, test, launch), the `{{app}}Tests` unit-test target (which must not receive `INFOPLIST_KEY_UILaunchScreen_Generation`), and `GENERATE_INFOPLIST_FILE: YES` on both targets stay as they are. Update the exact command assertion for `swift-swiftui-ios` in `tests/scenarios/10-generator-commands.test.js` and rebuild the site so published outputs (`dist/generators/swift-swiftui-ios.json`, `dist/generators.json`, and `dist/stacks/swift-swiftui-ios/record.json`) stay in step. This host cannot run Xcode, so verification inspects the `project.yml` written by the published create command.

## Decisions
- Update starting_points[0].commands[0] in menu/generators/swift-swiftui-ios.json so project.yml sets INFOPLIST_KEY_UILaunchScreen_Generation: YES under the application target's settings.base and options.deploymentTarget.iOS to "26.0", update the exact command assertion in tests/scenarios/10-generator-commands.test.js, and rebuild published generator outputs (decision: D1, round 1) (constraint: INFOPLIST_KEY_UILaunchScreen_Generation: YES appears only in the application target's settings.base, not in the test target) (constraint: options.deploymentTarget.iOS is "26.0") (constraint: the other three commands, the test target, and GENERATE_INFOPLIST_FILE: YES on both targets stay unchanged) (evidence: menu/generators/swift-swiftui-ios.json; scripts/build-menu.py; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (assumption: This host cannot run Xcode; macOS Xcode 27.2 generation and Info.plist verification are taken from the request rather than re-run here) (source: request)

## Source comparison
- Addressed: `project.yml` written by the published create command of `swift-swiftui-ios` `"Xcode iOS App template"` sets `INFOPLIST_KEY_UILaunchScreen_Generation` to `YES` in the application target's `settings.base` and omits it from the test target (covered by acceptance scenario 1).
- Addressed: `options.deploymentTarget.iOS` in the same `project.yml` is `"26.0"` instead of `"17.0"` (covered by acceptance scenario 2).
- Addressed: the other three commands, the test target, and `GENERATE_INFOPLIST_FILE: YES` on both targets stay unchanged, and `tests/scenarios/10-generator-commands.test.js` and published site outputs stay in step (covered by `tests/scenarios/10-generator-commands.test.js`, `tests/scenarios/8-representations.test.js`, and earlier intent `swiftui-starting-point-tests-run`).
- Addressed: this host cannot run Xcode; acceptance inspects the `project.yml` written by the published create command using a stubbed `xcodegen`.

## Tests
- Published create command sets INFOPLIST_KEY_UILaunchScreen_Generation to YES on the application target only and targets iOS 26.0: update the SwiftUI iOS command assertion in tests/scenarios/10-generator-commands.test.js and verify published output in acceptance.feature (regression)
- Published generator files and guide record stay in step with menu/generators/swift-swiftui-ios.json: tests/scenarios/8-representations.test.js (existing)
- Starting point commands keep only the app placeholder and valid string array shape: tests/scenarios/10-generator-commands.test.js (existing)

## Feasibility
- none
