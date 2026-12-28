# Surface standalone language guides

Slug: surface-standalone-language-guides
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### surface-standalone-language-guides

### Problem
On main 97d09b0, `/blood/`, `/elixir/`, `/laravel-go/`, `/laravel-rust/`, and `/one/` build into `dist/`, `dist/sitemap.xml`, and `dist/llms.txt`, yet `dist/index.html` and `dist/library/index.html` have 0 links to them and `dist/llms-full.txt` omits all five. Guide lists duplicate in `scripts/design_site.py` and `scripts/build-agent-content.py`.

### Need
Define one registry under `scripts/` for all standalone guides present (these five plus any others like Go/Rust): route, title, summary, maturity (`pre-alpha` Blood, `alpha` One, not for production; `beta` Laravel for Rust and Go; mature guides without a pre-release label), and source/builder.
Remove manual lists in `scripts/design_site.py` and `scripts/build-agent-content.py`; build from it:
- Standalone pages (`data-page="language-guide"`).
- `<section id="language-guides">` headed `Language & framework guides` on `/library/` (`src/design/library.html`, `scripts/design_interactive.py`) outside stack-groups, with link, summary, and maturity.
- A `/` link (`src/design/home.html`, `scripts/design_site.py`) outside the library grid to `/library/#language-guides`.
- `## Language stack guides` in `dist/llms.txt` (guide links in no other section of that file), and each registered guide's content and canonical URL in `dist/llms-full.txt`.
Fail `npm run build` on unregistered `data-page="language-guide"` pages or missing HTML/Markdown; add a dynamic `tests/scenarios/` test without a fixed count.
Leave `menu/`, `lib/`, `package.json`, `package-lock.json`, `spec/`, curated profiles, sponsors, and Kogen settings unchanged. No new dependencies. Earlier Intents are history; `npm run check`, `sh spec/check.sh`, and `dist/_headers` (<=100 rules) pass.

### Acceptance
1. `npm run build && python3 -I -c 'import html,itertools,pathlib,re;r=pathlib.Path("dist");d=lambda x:itertools.accumulate(map(lambda t:1-2*(t[1]=="/"),x),initial=1);out=lambda t,c,p:c>=0 and(p<c or 0 in d(re.findall(r"<div\b|</div>",t[c:p],re.I)));lg=re.search(r"(?ms)^## Language stack guides\n(.*?)(?=^## |\Z)",(r/"llms.txt").read_text());S={"blood","elixir","laravel-go","laravel-rust","one"}|set(map(lambda p:p.parent.name,filter(lambda p:"data-page=\"language-guide\""in p.read_text(),r.glob("*/index.html"))))|set(re.findall(r"\(/([a-z0-9-]+)/\)",lg[1]if lg else""));l=(r/"library/index.html").read_text();m=re.search(r"<section\b[^>]*\bid=\"language-guides\"[^>]*>",l,re.I);assert m and out(l,l.find("id=\"stack-groups\""),m.start());ms=list(re.finditer(r"<section\b|</section>",l[m.end():],re.I));sec=html.unescape(l[m.start():m.end()+ms[list(d(map(lambda x:x[0],ms)))[1:].index(0)].end()]);lm=(r/"library.md").read_text();assert"Language & framework guides"in sec and all(map(lambda s:re.search(rf"<a\b[^>]*\bhref=\"/{re.escape(s)}/\"",sec)and f"(/{s}/)"in lm,S))and re.search(r"\bpre-alpha\b",sec,re.I)and re.search(r"(?<!-)\balpha\b",sec,re.I)and len(re.findall(r"\bbeta\b",sec,re.I))>=2;h=(r/"index.html").read_text();a=re.search(r"<a\b[^>]*\bhref=\"/library/#language-guides\"",h);assert a and out(h,h.find("id=\"library\""),a.start())and"(/library/#language-guides)"in(r/"index.md").read_text()'` exits 0.
2. `npm run build && python3 -I -c 'import pathlib,re;r=pathlib.Path("dist");secs=re.split(r"(?m)^(?=## )",(r/"llms.txt").read_text());lg=list(filter(lambda s:s.splitlines()[0].strip()=="## Language stack guides",secs));assert len(lg)==1;S={"blood","elixir","laravel-go","laravel-rust","one"}|set(map(lambda p:p.parent.name,filter(lambda p:"data-page=\"language-guide\""in p.read_text(),r.glob("*/index.html"))))|set(re.findall(r"\(/([a-z0-9-]+)/\)",lg[0]));assert all(map(lambda s:f"(/{s}/)"in lg[0]and all(map(lambda o:o is lg[0]or f"(/{s}/)"not in o,secs)),S));f=(r/"llms-full.txt").read_text();assert all(map(lambda s:f"https://stack.menu/{s}/"in f and next(filter(lambda l:l.startswith("# "),(r/f"{s}.md").read_text().splitlines()))[2:].strip()in f,S))and"pre-alpha"in f and"One is in alpha."in f and f.count("currently in beta.")>=2'` exits 0.
3. `! grep -qE '\]\(/(blood|elixir|laravel-go|laravel-rust|one)/\)' scripts/build-agent-content.py` exits 0.
