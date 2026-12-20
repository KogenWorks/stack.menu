# Update Django profile to 6.1 documentation

Slug: django-profile-cites-current-documentation
Model: not applicable — static generator profile source URLs and review metadata update with no state transitions
Acceptance:
- .kogen/intents/django-profile-cites-current-documentation/acceptance.feature
- features/steps/django-profile-cites-current-documentation__steps.js

Update `menu/generators/python-django.json` (`python-django`) so its sources cite the Django 6.1 documentation instead of Django 6.0 (replacing the title "Django 6.0 project bootstrap and supported Python version" and the five URLs under `https://docs.djangoproject.com/en/6.0/` with `https://docs.djangoproject.com/en/6.1/`) and its review metadata reflects the 20 Dec 2026 run on macOS with uv 0.14.0 and Python 3.15.0 (Lab run `stack-review-python-django-20261220`), where `uv add django` installs Django 6.1.4:

- `sources` cite Django 6.1 documentation (`docs.djangoproject.com/en/6.1/`) and do not cite `docs.djangoproject.com/en/6.0/`;
- `reviewed_on` becomes `2026-12-20` (replacing `2026-10-23`);
- `evidence_status` says what was executed on 20 Dec 2026 and contains `Executed 2026-12-20` (replacing `"documentation-reviewed; commands not executed"`).

Apply the exact patch `/home/lanes/work.noindex/stack-menu-review/python-django.patch` (whose sha256 starts with `a39ff94d8fc11969`) with `git apply`, touching `menu/generators/python-django.json` only and changing nothing else in `menu/`. No command of the starting point changes. Rebuild the site so published outputs (`dist/generators/python-django.json`, `dist/generators.json` and `dist/stacks/python-django/record.json`) stay in step, and keep `make check` passing.

## Decisions
- Apply /home/lanes/work.noindex/stack-menu-review/python-django.patch (sha256 prefix a39ff94d8fc11969) with git apply to update menu/generators/python-django.json so its sources cite Django 6.1 documentation (docs.djangoproject.com/en/6.1/ and not docs.djangoproject.com/en/6.0/), reviewed_on is 2026-12-20 and evidence_status contains Executed 2026-12-20, then rebuild published site outputs (decision: D1, round 1) (constraint: Only menu/generators/python-django.json changes in menu/) (constraint: No command of the starting point changes) (evidence: menu/generators/python-django.json; scripts/build-menu.py; scripts/generator_content.py; tests/scenarios/8-representations.test.js; tests/scenarios/10-generator-commands.test.js) (assumption: Mac execution with uv 0.14.0 and Python 3.15.0 installing Django 6.1.4 (Lab run stack-review-python-django-20261220) and the exact contents of /home/lanes/work.noindex/stack-menu-review/python-django.patch outside this checkout are taken from the request rather than re-run or read during shaping) (source: request)
- Update the earlier Intent step file features/steps/finish-django-generation-after-http-success__steps.js via protected-changes.json so its profile digest covers the unchanged fields while asserting reviewed_on is 2026-12-20, evidence_status contains Executed 2026-12-20, and sources cite docs.djangoproject.com/en/6.1/ rather than docs.djangoproject.com/en/6.0/ (decision: D2, round 1) (constraint: Keep every other assertion in finish-django-generation-after-http-success unchanged and equally strict) (evidence: features/steps/finish-django-generation-after-http-success__steps.js; menu/generators/python-django.json) (assumption: The exact source title and evidence_status wording inside the external patch file are not read during shaping, so the updated earlier step asserts the required 6.1/6.0 URLs, reviewed_on 2026-12-20, and Executed 2026-12-20 substring while hashing the remaining fields of the profile excluding reviewed_on, evidence_status, sources, the fourth command and the fourth note) (source: request)

## Source comparison
- Addressed: in a fresh production build of the site, the `python-django` profile contains `docs.djangoproject.com/en/6.1/` and does not contain `docs.djangoproject.com/en/6.0/` (covered by acceptance scenario `"The profile cites the documentation of the release it installs"`).
- Addressed: in the same fresh production build, the `python-django` profile has `reviewed_on` equal to `2026-12-20` and an `evidence_status` that contains `Executed 2026-12-20` (covered by acceptance scenario `"The profile says when it was run"`).
- Addressed: Build applies `/home/lanes/work.noindex/stack-menu-review/python-django.patch` (sha256 prefix `a39ff94d8fc11969`) with `git apply`, touching only `menu/generators/python-django.json` in `menu/`, updating the sources to Django 6.1 documentation, `reviewed_on` to `2026-12-20` and `evidence_status` to state what was executed on 20 Dec 2026, leaving all starting-point commands unchanged (stated in prose and D1).
- Addressed: earlier Intent `finish-django-generation-after-http-success` pinned a digest of `menu/generators/python-django.json` covering `reviewed_on`, `evidence_status` and `sources`; its step file is updated via `protected-changes.json` (D2) while keeping every other assertion unchanged.

## Tests
- Published Python Django profile cites docs.djangoproject.com/en/6.1/ and does not cite docs.djangoproject.com/en/6.0/: acceptance scenario verifying the documentation URLs in the fresh production build (regression)
- Published Python Django profile records reviewed_on 2026-12-20 and evidence_status containing Executed 2026-12-20: acceptance scenario verifying reviewed_on and evidence_status in the fresh production build (regression)
- Published generator files agree with menu/generators/python-django.json: tests/scenarios/8-representations.test.js (existing)
- Python Django starting point commands remain unchanged: tests/scenarios/10-generator-commands.test.js (existing)

## Feasibility
- none
