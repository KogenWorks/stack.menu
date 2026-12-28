# Drop dead elixir menu links and issue forms

Slug: drop-dead-elixir-menu-links-and-issue-forms
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### drop-dead-elixir-menu-links-and-issue-forms

### Problem
elixir.menu now redirects every path to `https://stack.menu/elixir/`. The `/elixir/` guide still says it does not replace elixir.menu and links `elixir.menu/agents.md`, `elixir.menu/setup.md`, `/#stack` and `/#boundary-checks`, so a reader or agent following them lands back on the same page. The same links are in the generated Markdown, JSON and `llms-full.txt`.

`.github/ISSUE_TEMPLATE/` holds issue forms while GitHub Issues are off for this repository.

### Need
- No built page or file links `https://elixir.menu`, and none says the guide does not replace it.
- Former links point to what exists on stack.menu: agent instructions and the setup recipe to `https://stack.menu/elixir.md`, the stack to `https://stack.menu/elixir/#foundation-stack`, boundary checks to `https://stack.menu/elixir/#boundary-checks`. Links to the elixir.menu home page are removed.
- The Apache 2.0 licence, notice and dated provenance of the imported data stay, naming elixir.menu as plain text.
- stack.menu now owns the copies under `menu/inputs/elixir/`: edit them there and keep `menu/inputs/provenance.json` (hashes and owner) and `scripts/import-inputs.py` consistent.
- `.github/ISSUE_TEMPLATE/` is removed.
- `tests/scenarios/16-elixir-guide.test.js` and the living spec follow. The earlier Intent for the issue forms is history and stays.

### Acceptance
Run from the repository root after `npm ci`. It fails today.

```sh
test ! -d .github/ISSUE_TEMPLATE && npm run build >/dev/null && ! grep -rqE 'https://elixir\.menu|does not replace elixir\.menu' dist
```
