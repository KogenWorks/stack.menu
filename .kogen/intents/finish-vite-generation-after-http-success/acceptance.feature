Feature: Vite generation finishes after an HTTP success
  This feature covers the fourth command of the first starting point in menu/generators/typescript-react-vite-browser.json, run against local fixtures that use the Vite package installed in this repository.

  Scenario: The first three Vite commands and the rest of the profile are unchanged
    Then finish-vite-generation-after-http-success: the first three Vite commands and the rest of the Vite profile are unchanged

  Scenario: Every other generator file is unchanged
    Then finish-vite-generation-after-http-success: every other generator file is unchanged

  Scenario: The fourth Vite command is a one-shot run of the installed Vite
    Then finish-vite-generation-after-http-success: the fourth Vite command starts no development script, installs nothing and uses no sleep or fixed deadline

  Scenario: The fourth Vite command finishes after an HTTP success on an owned loopback port
    Then finish-vite-generation-after-http-success: the fourth Vite command exits 0 on a local fixture after serving from a loopback listener on an ephemeral port

  Scenario: A page without the React mount element fails the generation
    Then finish-vite-generation-after-http-success: the fourth Vite command exits nonzero when the page has no React mount element

  Scenario: A redirect from the root fails the generation
    Then finish-vite-generation-after-http-success: the fourth Vite command exits nonzero when the root answers with a redirect

  Scenario: A non-200 response fails the generation
    Then finish-vite-generation-after-http-success: the fourth Vite command exits nonzero when the root answers with a non-200 status that carries the React mount element

  Scenario: A server error is propagated
    Then finish-vite-generation-after-http-success: the fourth Vite command exits nonzero and reports the error when the Vite configuration fails to load
