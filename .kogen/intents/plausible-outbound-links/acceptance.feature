Feature: Track outbound link clicks on stack.menu
  This feature turns on Plausible outbound link click tracking and keeps the rest of the tracker as it is.

  Scenario: The production site tracks outbound link clicks and keeps its other settings
    Given plausible-outbound-links: public/analytics.js runs on a page at "https://stack.menu/library/?q=private#top"
    Then plausible-outbound-links: the Plausible options are:
      | outboundLinks        | true  |
      | fileDownloads        | false |
      | formSubmissions      | false |
      | captureOnLocalhost   | false |
      | autoCapturePageviews | true  |
    And plausible-outbound-links: transformRequest sends that visit, referred from "https://example.com/from?secret=1#part", as "https://stack.menu/library/" referred from "https://example.com/from"
    And plausible-outbound-links: on a page at "http://127.0.0.1:8770/library/" it sets up no Plausible tracker

  Scenario: The requested file and project checks succeed
    Then plausible-outbound-links: this command exits 0:
      """
      grep -q 'outboundLinks: true' public/analytics.js
      """
    And plausible-outbound-links: this command exits 0:
      """
      grep -q 'fileDownloads: false' public/analytics.js && grep -q 'formSubmissions: false' public/analytics.js && grep -q 'captureOnLocalhost: false' public/analytics.js && grep -q 'autoCapturePageviews: true' public/analytics.js
      """
    And plausible-outbound-links: this command exits 0:
      """
      node --check public/analytics.js
      """
    And plausible-outbound-links: this command exits 0:
      """
      npm run build
      """
    And plausible-outbound-links: this command exits 0:
      """
      ./spec/check.sh
      """
