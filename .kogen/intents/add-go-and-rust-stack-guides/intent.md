# Add go and rust stack guides

Slug: add-go-and-rust-stack-guides
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### add-go-and-rust-stack-guides

Depends-on: surface-standalone-language-guides

### Problem
stack.menu has curated profiles `/stacks/go-service/`, `/stacks/go-cli/`, `/stacks/rust-service/`, and `/stacks/rust-cli/`, but `/go/` and `/rust/` return 404. Weekly refresh only updates existing versions.

### Need
Add standalone guides `/go/` (canonical `https://stack.menu/go/`) and `/rust/` (canonical `https://stack.menu/rust/`), Markdown twins (`/go.md`, `/agent-content/go.md`, `/rust.md`, `/agent-content/rust.md`), sitemap entries, and links under `## Language stack guides` in `/llms.txt` only.
Build both directly from existing `menu/` records (`go-service`, `go-cli`, `rust-service`, `rust-cli` in `menu/profiles.json`, `menu/inputs/research/go-rust.json`, `menu/generators/`) without duplicating data so weekly refreshes keep both current.
Register both in the standalone guide registry under scripts/ as mature guides (no pre-release label), as `data-page="language-guide"` pages, so the library section, `/llms.txt` and `/llms-full.txt` list them from that registry with no hand-written list.
Include in initial HTML with unique titles and descriptions: overview, choose-when and avoid-when lists, curated profile links, tool defaults with limits and sources, starting and verification commands with recorded review dates and evidence status, and the independence note (self-hosted defaults, no active sponsor, future placements labeled `Paid sponsor of stack.menu`).
Use plain prose without em dashes or exclamation marks outside code; store clean source URLs so the build adds `utm_source=stackmenu`.
Update `spec/prose/`, `spec/features/`, and `spec/steps.mjs` for `/go/`, `/rust/`, twins, sitemap, `/llms.txt`, and `dist/_headers` within 100 rules. Leave menu/, lib/, package.json, package-lock.json, and sponsors unchanged; add no dependencies. Earlier Intents are history; `npm run check` and the other existing checks stay green.

### Acceptance
- `python3 -c 'import pathlib;t="\n".join(p.read_text(errors="ignore") for p in pathlib.Path("spec").rglob("*") if p.is_file());assert "/go/" in t and "/rust/" in t' && npm run build && python3 -c 'import pathlib,re;r=pathlib.Path("dist");assert all((r/f).is_file() and len((r/f).read_text().split())>=200 for f in ("go/index.html","go.md","agent-content/go.md","rust/index.html","rust.md","agent-content/rust.md"));g=(r/"go/index.html").read_text();rs=(r/"rust/index.html").read_text();assert all(k in g for k in ("https://stack.menu/go/","/stacks/go-service/","/stacks/go-cli/","Paid sponsor of stack.menu","utm_source=stackmenu"));assert all(k in rs for k in ("https://stack.menu/rust/","/stacks/rust-service/","/stacks/rust-cli/","Paid sponsor of stack.menu","utm_source=stackmenu"));assert all(chr(8212) not in (r/f).read_text() for f in ("go.md","rust.md"));sm=(r/"sitemap.xml").read_text();assert "https://stack.menu/go/" in sm and "https://stack.menu/rust/" in sm;secs=re.split(r"(?m)^(?=## )",(r/"llms.txt").read_text());lg=[s for s in secs if s.startswith("## Language stack guides")];assert len(lg)==1 and "(/go/)" in lg[0] and "(/rust/)" in lg[0] and all("(/go/)" not in s and "(/rust/)" not in s for s in secs if s!=lg[0]);hd=(r/"_headers").read_text();assert hd.count("\n/")+hd.count("\nhttps:")+1<=100'` exits 0.
