Feature: Expo guide states current SDK facts
  This feature verifies that the published Expo generator profile and migration notes reflect the 20 Dec 2026 SDK 58 run.

  Scenario: The profile no longer claims the unqualified command creates the previous SDK
    Given expo-guide-states-current-sdk-facts: a fresh production build of the site
    Then expo-guide-states-current-sdk-facts: the published "expo-react-native" generator profile does not contain "creates SDK 57" and contains "also creates SDK 58"

  Scenario: The profile says it was run
    Given expo-guide-states-current-sdk-facts: a fresh production build of the site
    Then expo-guide-states-current-sdk-facts: the published "expo-react-native" generator profile has reviewed_on "2026-12-20" and evidence_status starting with "Executed 20 December 2026"

  Scenario: The migration notes no longer say the generated checks fail
    Then expo-guide-states-current-sdk-facts: "menu/migrations/expo-react-native.json" does not contain "failed at Expo CLI" and contains "both passed on that starter"
