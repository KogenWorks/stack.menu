# Match SwiftUI iOS starting point to Xcode 27.2

Slug: swiftui-starting-point-matches-current-template
Model: not applicable — static generator profile command and review metadata update with no state transitions
Acceptance:
- .kogen/intents/swiftui-starting-point-matches-current-template/acceptance.feature
- features/steps/swiftui-starting-point-matches-current-template__steps.js

Update `menu/generators/swift-swiftui-ios.json` (`swift-swiftui-ios`) so the create command of starting point `"Xcode iOS App template"` writes a project matching what Xcode 27.2's app template sets on the application target:

- `INFOPLIST_KEY_UIApplicationSceneManifest_Generation: YES`, `INFOPLIST_KEY_UIApplicationSupportsIndirectInputEvents: YES`, and the iPhone and iPad supported orientations;
- `MARKETING_VERSION: "1.0"` and `CURRENT_PROJECT_VERSION: 1`;
- an asset catalog `Sources/Assets.xcassets` with `AccentColor` (including `Sources/Assets.xcassets/AccentColor.colorset/Contents.json`) and `AppIcon`, and `ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME: AccentColor`;
- `SWIFT_APPROACHABLE_CONCURRENCY: YES`, `SWIFT_DEFAULT_ACTOR_ISOLATION: MainActor`, and `SWIFT_UPCOMING_FEATURE_MEMBER_IMPORT_VISIBILITY: YES`;
- `ENABLE_USER_SCRIPT_SANDBOXING: YES`.

Set `reviewed_on` to `2026-12-20` and update `evidence_status` to state what was executed on 20 Dec 2026. Update the create command string for `swift-swiftui-ios` in `tests/scenarios/10-generator-commands.test.js` to the same new command so the existing scenario check keeps describing the profile.

Apply the exact patch `/home/lanes/work.noindex/stack-menu-review/swift-swiftui-ios.patch` on this lane's host (sha256 prefix `cbc122f7c9ee7d7b`) with `git apply`, touching `menu/generators/swift-swiftui-ios.json` and `tests/scenarios/10-generator-commands.test.js` only and changing nothing else in `menu/` or `tests/`.

What stays: the launch screen setting (`INFOPLIST_KEY_UILaunchScreen_Generation: YES`), the iOS `"26.0"` deployment target, the unit-test target, the other three commands (build, test, launch), and `GENERATE_INFOPLIST_FILE: YES` on both targets. Rebuild the site so published outputs (`dist/generators/swift-swiftui-ios.json`, `dist/generators.json`, and `dist/stacks/swift-swiftui-ios/record.json`) stay in step, and keep `make check` passing. This host cannot run Xcode, so acceptance inspects the published create command output and profile metadata.

## Decisions
- Apply /home/lanes/work.noindex/stack-menu-review/swift-swiftui-ios.patch (sha256 prefix cbc122f7c9ee7d7b) with git apply to update menu/generators/swift-swiftui-ios.json and tests/scenarios/10-generator-commands.test.js so the SwiftUI iOS create command sets the Xcode 27.2 application target settings and asset catalog, reviewed_on becomes 2026-12-20, and evidence_status states what was executed on 20 Dec 2026, then rebuild published site outputs (decision: D1, round 1) (constraint: Only menu/generators/swift-swiftui-ios.json and tests/scenarios/10-generator-commands.test.js change in menu/ and tests/) (constraint: INFOPLIST_KEY_UILaunchScreen_Generation: YES, iOS deployment target "26.0", the unit-test target, the other three commands, and GENERATE_INFOPLIST_FILE: YES on both targets stay unchanged) (evidence: menu/generators/swift-swiftui-ios.json; scripts/build-menu.py; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (assumption: This host cannot run Xcode; macOS Xcode 27.2 and XcodeGen 2.49.1 execution and the exact contents of /home/lanes/work.noindex/stack-menu-review/swift-swiftui-ios.patch outside this checkout are taken from the request rather than re-run or read during shaping) (source: request)

## Source comparison
- Addressed: in a fresh production build of the site, the `project.yml` written by the published create command of `swift-swiftui-ios` `"Xcode iOS App template"` sets `SWIFT_DEFAULT_ACTOR_ISOLATION` to `MainActor` and `SWIFT_APPROACHABLE_CONCURRENCY` to `YES` in the application target's base settings (covered by acceptance scenario `"The app takes the template's concurrency settings"`).
- Addressed: in the same `project.yml`, the application target's base settings set `INFOPLIST_KEY_UIApplicationSceneManifest_Generation` to `YES`, and the same create command writes `Sources/Assets.xcassets/AccentColor.colorset/Contents.json` (covered by acceptance scenario `"The app declares its scenes and has an asset catalog"`).
- Addressed: in the same build, the `swift-swiftui-ios` profile has `reviewed_on` equal to `2026-12-20` (covered by acceptance scenario `"The profile says it was run"`).
- Addressed: Build applies `/home/lanes/work.noindex/stack-menu-review/swift-swiftui-ios.patch` (sha256 prefix `cbc122f7c9ee7d7b`) with `git apply`, touching only `menu/generators/swift-swiftui-ios.json` and `tests/scenarios/10-generator-commands.test.js` in `menu/` and `tests/`, adding all Xcode 27.2 application target settings, asset catalog files, `reviewed_on`, and `evidence_status`, while keeping the launch screen setting, iOS `"26.0"` deployment target, test target, other three commands, and `GENERATE_INFOPLIST_FILE: YES` on both targets (stated in prose and D1; existing coverage in `tests/scenarios/10-generator-commands.test.js`, `tests/scenarios/8-representations.test.js`, and earlier intents `swiftui-starting-point-fills-the-screen`, `swiftui-starting-point-tests-run`, and `stack-menu-commands-swift-ios-v2`).

## Tests
- Published create command sets Xcode 27.2 application target concurrency, scene manifest, and asset catalog files and updates reviewed_on to 2026-12-20: update the SwiftUI iOS command assertion in tests/scenarios/10-generator-commands.test.js and verify published output in acceptance.feature (regression)
- Published generator files agree with menu/generators/swift-swiftui-ios.json: tests/scenarios/8-representations.test.js (existing)
- Starting point commands keep only the app placeholder and valid string array shape: tests/scenarios/10-generator-commands.test.js (existing)

## Feasibility
- none
