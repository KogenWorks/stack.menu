# Update Android starting point to current versions

Slug: android-starting-point-builds-current-versions
Model: not applicable — static generator profile command and review metadata update with no state transitions
Acceptance:
- .kogen/intents/android-starting-point-builds-current-versions/acceptance.feature
- features/steps/android-starting-point-builds-current-versions__steps.js

Update `menu/generators/kotlin-compose-android.json` (`kotlin-compose-android`) so the create command of starting point `"Official Android CLI project templates"` updates the created project to the current releases before anything is built:

- the Gradle wrapper to `9.9.4` with its checksum (`gradle-9.9.4-bin.zip`);
- the versions in `gradle/libs.versions.toml` (Android Gradle Plugin `9.5.3`, Kotlin `2.5.0`, Compose BOM `2026.12.00`, and the AndroidX and coroutines versions the patch names);
- `compileSdk` to `37.2`, which the current Compose needs.

The create step stays one command, the starting point keeps exactly four commands, and the other three commands stay unchanged. Set `reviewed_on` to `2026-12-20` and update `evidence_status` to state what was executed on 20 Dec 2026. Update the create command string for `kotlin-compose-android` in `tests/scenarios/10-generator-commands.test.js` to the same new command so the existing scenario check keeps describing the profile.

Apply the exact patch `/home/lanes/work.noindex/stack-menu-review/kotlin-compose-android.patch` on this lane's host (whose sha256 starts with `58a5d25a5495baf7`) with `git apply`, touching `menu/generators/kotlin-compose-android.json` and `tests/scenarios/10-generator-commands.test.js` only and changing nothing else in `menu/` or `tests/`.

Rebuild the site so published outputs (`dist/generators/kotlin-compose-android.json`, `dist/generators.json`, and `dist/stacks/kotlin-compose-android/record.json`) stay in step, and keep `make check` passing. This host has no Android tools, so acceptance reads the published command text and profile metadata.

## Decisions
- Apply /home/lanes/work.noindex/stack-menu-review/kotlin-compose-android.patch (sha256 prefix 58a5d25a5495baf7) with git apply to update menu/generators/kotlin-compose-android.json and tests/scenarios/10-generator-commands.test.js so starting point "Official Android CLI project templates" updates generated projects to Gradle 9.9.4 with its checksum, Android Gradle Plugin 9.5.3, Kotlin 2.5.0, Compose BOM 2026.12.00, the AndroidX and coroutines versions the patch names, and compileSdk 37.2 within the single create command, keeps four commands with the other three unchanged, sets reviewed_on to 2026-12-20, and updates evidence_status to state what was executed on 20 Dec 2026, then rebuild published site outputs (decision: D1, round 1) (constraint: Only menu/generators/kotlin-compose-android.json and tests/scenarios/10-generator-commands.test.js change in menu/ and tests/) (constraint: The starting point keeps exactly four commands and the other three commands stay unchanged) (evidence: menu/generators/kotlin-compose-android.json; tests/scenarios/10-generator-commands.test.js; scripts/build-menu.py; scripts/generator_content.py; tests/scenarios/8-representations.test.js) (assumption: This host has no Android tools; macOS execution with Android CLI 1.1.17205650 and JDK 21 and the exact contents of /home/lanes/work.noindex/stack-menu-review/kotlin-compose-android.patch outside this checkout are taken from the request rather than re-run or read during shaping) (source: request)

## Source comparison
- Addressed: in a fresh production build of the site, the first command of `kotlin-compose-android` starting point `"Official Android CLI project templates"` starts with `android create --name="{{app}}" --output="{{app}}"` and contains `gradle-9.9.4-bin.zip`, `androidGradlePlugin = "9.5.3"`, and `kotlin = "2.5.0"` (covered by acceptance scenario `"The created project is moved to the current build tools"`).
- Addressed: in the same build, that starting point has exactly four commands and the second is `(cd "{{app}}" && ./gradlew assembleDebug)` (covered by acceptance scenario `"The starting point still has four commands"`).
- Addressed: in the same build, the `kotlin-compose-android` profile has `reviewed_on` equal to `2026-12-20` (covered by acceptance scenario `"The profile says it was run"`).
- Addressed: Build applies `/home/lanes/work.noindex/stack-menu-review/kotlin-compose-android.patch` (sha256 prefix `58a5d25a5495baf7`) with `git apply`, touching only `menu/generators/kotlin-compose-android.json` and `tests/scenarios/10-generator-commands.test.js` in `menu/` and `tests/`, updating the Gradle wrapper, `gradle/libs.versions.toml`, `compileSdk`, `reviewed_on`, `evidence_status`, and the scenario test pin while keeping the other three commands unchanged (stated in prose and D1).
- Verified unaffected: earlier Intents `stack-menu-commands-kotlin-android` and `stack-menu-commands-kotlin-compose-android` validate create, build, test, run, `{{app}}`-only placeholder, four-command length, and non-interactive `cd "{{app}}"` commands, all of which continue to hold with the updated create command.

## Tests
- Published Kotlin Compose Android starting point first command updates generated projects to current build tools and keeps four commands with assembleDebug second: acceptance scenarios verifying the published starting point commands in a fresh production build (regression)
- Published Kotlin Compose Android profile records the 2026-12-20 review date: acceptance scenario verifying reviewed_on in a fresh production build (regression)
- Generator command pin for Kotlin Compose Android matches the updated create command: update `Kotlin Android CLI supplies create, build, test and run commands` in `tests/scenarios/10-generator-commands.test.js` (existing)
- Published generator files agree with menu/generators/kotlin-compose-android.json: tests/scenarios/8-representations.test.js (existing)

## Feasibility
- none
