# Add GitHub issue intake forms

Slug: github-issue-forms
Model: not applicable — four static configuration files with no state
Acceptance:
- .kogen/intents/github-issue-forms/acceptance.feature
- features/steps/github-issue-forms__steps.js

`stack_menu` has no `.github/ISSUE_TEMPLATE/` directory, so community tool suggestions, guide corrections, stack requests and sponsorship inquiries have no structured GitHub intake. Add four GitHub issue form files there:

- `config.yml`: `blank_issues_enabled: false`, plus `contact_links` pointing sponsorship inquiries to `https://stack.menu/sponsors/`.
- `suggest-tool.yml`: label `intake:tool`; fields for target stack dropdown (`Elixir`, `Blood`, `Go`, `Rust`, `Other`), layer/job replaced, official URL, GitHub repo URL, license, self-hostable dropdown (`Yes — open-source / self-hostable`, `No — managed SaaS only`), concrete trade-off vs current default, and an affiliation/sponsor disclosure checkbox pointing paid placements to `https://stack.menu/sponsors/`.
- `fix-guide.yml`: label `intake:fix`; fields for `stack.menu` page URL, what is wrong, and primary-source URL proving the correction.
- `request-stack.yml`: label `intake:stack`; fields for stack/comparison topic, use case (`New project` / `Rewrite or migration`), and primary docs/repos.

Zero prompts, secrets, or Studio routing instructions inside any template. The existing site build and checks remain unchanged.

Each form is a valid GitHub issue form: a `name`, a `description`, a non-empty `body` of supported element types with unique ids and labels, and dropdown options that are distinct strings. Each contact link has a `name`, a `url` and an `about` text. The acceptance feature fixes the words each field label must contain.

## Decisions
- Zero prompts, secrets, or Studio routing instructions inside any template. (source: request)
- The acceptance steps check the request's three `ruby -ryaml` predicates with the project's locked `yaml` package in YAML 1.1 mode instead of running `ruby` (decision: D1, round 1) (evidence: package-lock.json) (assumption: a shaping session command found no ruby executable on this host, so the three ruby one-liners have not been run here) (source: request)
- Build adds only the four files under `.github/ISSUE_TEMPLATE/`; the existing site build and checks remain unchanged (decision: D2, round 1) (evidence: spec/check.sh; .kogen/project.yaml) (source: request)
- The forms declare the labels `intake:tool`, `intake:fix` and `intake:stack`; creating those labels on GitHub is outside this change (decision: D3, round 1) (assumption: GitHub's issue form documentation says a label that does not already exist in the repository is not added, and the checkout cannot show whether these three labels exist) (source: request)

## Source comparison
- Reproducing example, addressed by adding the file: `ruby -ryaml -e 'YAML.load_file(".github/ISSUE_TEMPLATE/config.yml")'` fails with ENOENT on the unchanged tree according to the request.
- Request acceptance 1, addressed by the scenario "Blank issues are off and sponsorship goes to the sponsors page": `ruby -ryaml -e 'c = YAML.load_file(".github/ISSUE_TEMPLATE/config.yml"); raise "blank" unless c["blank_issues_enabled"] == false; raise "contact" unless c["contact_links"].any? { |l| l["url"] == "https://stack.menu/sponsors/" }'` exits 0.
- Request acceptance 2, addressed by the scenario "Each intake form is a GitHub issue form with its intake label": `ruby -ryaml -e '["suggest-tool.yml", "fix-guide.yml", "request-stack.yml"].each { |f| d = YAML.load_file(".github/ISSUE_TEMPLATE/#{f}"); raise f unless d["labels"].is_a?(Array) && d["body"].is_a?(Array) && !d["body"].empty? }'` exits 0.
- Request acceptance 3, addressed by the same scenario: `ruby -ryaml -e 'd = YAML.load_file(".github/ISSUE_TEMPLATE/suggest-tool.yml"); raise "label" unless d["labels"].include?("intake:tool"); raise "fix" unless YAML.load_file(".github/ISSUE_TEMPLATE/fix-guide.yml")["labels"].include?("intake:fix"); raise "req" unless YAML.load_file(".github/ISSUE_TEMPLATE/request-stack.yml")["labels"].include?("intake:stack")'` exits 0.
- Request acceptance 4, addressed by the scenario "The four files are added and the site build and checks still pass": `npm run build` and `./spec/check.sh` pass unchanged.

## Tests
- Blank issues are off and sponsorship inquiries link to the sponsors page: scenario "Blank issues are off and sponsorship goes to the sponsors page" (scenario)
- Three forms are GitHub issue forms with their intake labels: scenario "Each intake form is a GitHub issue form with its intake label" (scenario)
- Tool suggestion fields, options and disclosure: scenario "A tool suggestion collects the tool facts and a disclosure" (scenario)
- Guide correction fields: scenario "A guide correction names the page, the error and its proof" (scenario)
- Stack request fields: scenario "A stack request names the topic, the use case and primary sources" (scenario)
- No prompts or Studio routing in any template: scenario "The four files are added and the site build and checks still pass" (scenario)
- Site build and living specification stay green: `npm run build` and `./spec/check.sh` (existing)

## Feasibility
- none
