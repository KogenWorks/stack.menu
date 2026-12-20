Feature: Django profile cites current documentation
  This feature verifies that the published Python Django generator profile cites the Django 6.1 documentation and states the review date and execution evidence from the 20 Dec 2026 run.

  Scenario: The profile cites the documentation of the release it installs
    Given django-profile-cites-current-documentation: a fresh production build of the site
    Then django-profile-cites-current-documentation: the published "python-django" profile contains "docs.djangoproject.com/en/6.1/" and does not contain "docs.djangoproject.com/en/6.0/"

  Scenario: The profile says when it was run
    Given django-profile-cites-current-documentation: a fresh production build of the site
    Then django-profile-cites-current-documentation: the published "python-django" profile has reviewed_on "2026-12-20" and evidence_status containing "Executed 2026-12-20"
