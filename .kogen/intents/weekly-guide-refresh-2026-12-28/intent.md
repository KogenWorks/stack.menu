# Weekly guide refresh 2026 12 28

Slug: weekly-guide-refresh-2026-12-28
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### weekly-guide-refresh-2026-12-28

### Problem
On 2026-12-28 (KogenWorks/stack.menu main 0cf8a49), scripts/check-guide-versions.py found official newer releases than the versions currently stated in these guides:
- python-fastapi (menu/generators/python-fastapi.json, checked 2026-12-27): fastapi 0.168.5 -> 0.169.1 (https://pypi.org/pypi/fastapi/json)
- one (src/design/one.html, checked 2026-12-27): One 3.26.4 -> 3.27.0 (https://registry.npmjs.org/one/latest)

### Need
Recheck the official primary sources that ONLY the listed guides link.
- Update each listed guide's stated versions, commands/pins where primary docs changed, review date, and corresponding entry in menu/guide-versions.json (version and checked_on).
- A statement of what was executed or checked on a date stays true: change it only for commands this Build ran. For a release it cannot run, keep that statement and add the new version with its source and date, marked as not executed.
- Update any scenario tests under tests/scenarios/ that pin a replaced version or review date for those listed guides.
- Preserve maker status warnings on pre-alpha, alpha, and beta guides, and leave all unlisted guides, package.json, package-lock.json, spec/, and Kogen settings files unchanged. Add no dependencies.

### Acceptance
1. `python3 -I scripts/check-guide-versions.py --validate` exits 0.
2. `python3 -I -c 'import json,sys; d=json.load(open("menu/guide-versions.json")); g=dict((x["id"],x) for x in d["guides"]); req=json.loads(sys.argv[1]); assert all(g[i]["checked_on"]>=sys.argv[2] and next(t["version"] for t in g[i]["tools"] if t["name"]==n)!=v for i,n,v in req)' '[["python-fastapi","fastapi","0.168.5"],["one","One","3.26.4"]]' 2026-12-28` exits 0.
3. `npm run check && sh spec/check.sh` exits 0.
