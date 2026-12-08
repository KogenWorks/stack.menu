Feature: HEAD on the routing endpoint mirrors GET
  This feature checks that a HEAD request to the routing endpoint is validated like the same GET request and answered with GET's status and headers and no body.

  Scenario: A HEAD request to the routing endpoint with an unknown query field is rejected
    When route-head-mirrors-get-status: HEAD and GET requests are sent to the routing endpoint with the query "?bogus=1"
    Then route-head-mirrors-get-status: the HEAD answer has status 400 and an empty body
    And route-head-mirrors-get-status: the HEAD status and headers equal the GET status and headers

  Scenario: A HEAD request with an unsupported value for a known field is rejected
    When route-head-mirrors-get-status: HEAD and GET requests are sent to the routing endpoint with the query "?goal=nonsense"
    Then route-head-mirrors-get-status: the HEAD answer has status 400 and an empty body
    And route-head-mirrors-get-status: the HEAD status and headers equal the GET status and headers
    When route-head-mirrors-get-status: HEAD and GET requests are sent to the routing endpoint with the query "?goal=choose&use_case=content-site"
    Then route-head-mirrors-get-status: the HEAD answer has status 200 and an empty body
    And route-head-mirrors-get-status: the HEAD status and headers equal the GET status and headers
    When route-head-mirrors-get-status: HEAD and GET requests are sent to the routing endpoint with the query ""
    Then route-head-mirrors-get-status: the HEAD answer has status 200 and an empty body
    And route-head-mirrors-get-status: the HEAD status and headers equal the GET status and headers

  Scenario: A HEAD request that repeats a query field is rejected
    When route-head-mirrors-get-status: HEAD and GET requests are sent to the routing endpoint with the query "?goal=choose&goal=build"
    Then route-head-mirrors-get-status: the HEAD answer has status 400 and an empty body
    And route-head-mirrors-get-status: the HEAD status and headers equal the GET status and headers

  Scenario: A HEAD request whose fields conflict according to the router is rejected
    When route-head-mirrors-get-status: HEAD and GET requests are sent to the routing endpoint with the query "?use_case=content-site&component=ios"
    Then route-head-mirrors-get-status: the GET answer has status 400
    And route-head-mirrors-get-status: the HEAD answer has status 400 and an empty body
    And route-head-mirrors-get-status: the HEAD status and headers equal the GET status and headers
