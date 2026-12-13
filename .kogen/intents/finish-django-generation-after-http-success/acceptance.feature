Feature: Django generation finishes after an HTTP success
  This feature covers the fourth command of the first python-django starting point in menu/generators/python-django.json, run on a disposable scaffold made by the recipe's own commands.

  Scenario: The first three Django commands and the rest of the profile are unchanged
    Then finish-django-generation-after-http-success: the first three Django commands and the rest of the Django profile are unchanged apart from the run command and one added note

  Scenario: The fourth Django command is a one-shot WSGI run on an owned loopback listener
    Then finish-django-generation-after-http-success: the fourth Django command serves the generated config.wsgi application once with wsgiref on loopback port 0 and releases its listener

  Scenario: Development runserver guidance stays available
    Then finish-django-generation-after-http-success: the Django profile still tells the developer to run the runserver development command outside its four commands

  Scenario: Only the Django generator changed
    Then finish-django-generation-after-http-success: no other generator file differs from the committed tree

  Scenario: The four Django commands finish unattended on a disposable scaffold
    Then finish-django-generation-after-http-success: the four Django commands run in order on a disposable scaffold and each exits 0

  Scenario: A generated application that fails to run fails the generation
    Then finish-django-generation-after-http-success: the fourth Django command exits nonzero when the generated application raises while loading

  Scenario: A non-success response fails the generation
    Then finish-django-generation-after-http-success: the fourth Django command exits nonzero when the generated application answers with a non-success status

  Scenario: An empty successful response fails the generation
    Then finish-django-generation-after-http-success: the fourth Django command exits nonzero when the generated application answers HTTP 200 with an empty body

  Scenario: Any nonempty successful page finishes the generation
    Then finish-django-generation-after-http-success: the fourth Django command exits 0 when the generated application answers HTTP 200 with a body of two bytes
