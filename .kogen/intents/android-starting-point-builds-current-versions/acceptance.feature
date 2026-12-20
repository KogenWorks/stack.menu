Feature: Kotlin Compose Android starting point builds current versions
  This feature verifies that the published Kotlin Compose Android starting point updates generated projects to the current build tools, keeps four commands with assembleDebug second, and records the 2026-12-20 review date.

  Scenario: The created project is moved to the current build tools
    Given android-starting-point-builds-current-versions: a fresh production build of the site
    Then android-starting-point-builds-current-versions: the published "kotlin-compose-android" starting point "Official Android CLI project templates" first command starts with 'android create --name="{{app}}" --output="{{app}}"' and contains 'gradle-9.9.4-bin.zip', 'androidGradlePlugin = "9.5.3"' and 'kotlin = "2.5.0"'

  Scenario: The starting point still has four commands
    Given android-starting-point-builds-current-versions: a fresh production build of the site
    Then android-starting-point-builds-current-versions: the published "kotlin-compose-android" starting point "Official Android CLI project templates" has 4 commands and second command '(cd "{{app}}" && ./gradlew assembleDebug)'

  Scenario: The profile says it was run
    Given android-starting-point-builds-current-versions: a fresh production build of the site
    Then android-starting-point-builds-current-versions: the published "kotlin-compose-android" profile has reviewed_on "2026-12-20"
