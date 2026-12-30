from html.parser import HTMLParser
from pathlib import Path
import fnmatch
import json
import re
import subprocess
import sys


class VisibleTextParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip_depth = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style"}:
            self.skip_depth += 1

    def handle_endtag(self, tag):
        if tag in {"script", "style"} and self.skip_depth > 0:
            self.skip_depth -= 1

    def handle_data(self, data):
        if self.skip_depth == 0:
            self.parts.append(data)

    def get_text(self):
        return " ".join(self.parts)


def extract_html_text(content):
    parser = VisibleTextParser()
    parser.feed(content)
    return parser.get_text()


def is_allowed(rel_path, product_name, match_text, line_text, allowed_entries):
    for entry in allowed_entries:
        if entry["product"].lower() != product_name.lower():
            continue
        if not fnmatch.fnmatch(rel_path, entry["file"]):
            continue
        if re.search(entry["pattern"], line_text, re.IGNORECASE) or re.search(entry["pattern"], match_text, re.IGNORECASE):
            return True
    return False


def scan_text(rel_path, text, policy, findings):
    allowed = policy.get("allowed_existing_mentions", [])
    paid = policy.get("paid_or_hosted_products", [])
    compiled = [(item["name"], re.compile(item["pattern"], re.IGNORECASE)) for item in paid]
    for line in text.splitlines():
        if not line.strip():
            continue
        for product_name, regex in compiled:
            for m in regex.finditer(line):
                snippet = line[max(0, m.start() - 40):m.end() + 40]
                if not is_allowed(rel_path, product_name, m.group(0), snippet, allowed):
                    findings.append((rel_path, product_name, f"suggests paid or hosted-only product: {snippet.strip()}"))


def check_recommendations(root, policy, findings):
    rec_path = root / "menu" / "recommendations.json"
    if not rec_path.exists():
        return
    rel = "menu/recommendations.json"
    data = json.loads(rec_path.read_text(encoding="utf-8"))
    free = policy.get("free_products", {})
    sponsors = {s["slug"].lower() for s in policy.get("sponsors", [])}
    sponsor_names = {s["name"].lower() for s in policy.get("sponsors", [])}

    for key, info in free.items():
        if not info.get("license"):
            findings.append(("menu/product-policy.json", key, "free product missing license"))

    for uc in data.get("use_cases", []):
        primary = uc.get("primary")
        if primary:
            if primary.lower() in sponsors or primary.lower() in sponsor_names:
                findings.append((rel, primary, "sponsor must never be a task default"))
            elif primary not in free:
                findings.append((rel, primary, "primary product not recorded as free (with license) in menu/product-policy.json"))
        for ov in uc.get("overrides", []):
            op = ov.get("primary")
            if op:
                if op.lower() in sponsors or op.lower() in sponsor_names:
                    findings.append((rel, op, "sponsor must never be an override default"))
                elif op not in free:
                    findings.append((rel, op, "override product not recorded as free (with license) in menu/product-policy.json"))

    for alt in data.get("alternatives", []):
        aid = alt.get("id")
        if not aid:
            continue
        if aid.lower() in sponsors or aid.lower() in sponsor_names:
            continue
        if aid not in free:
            findings.append((rel, aid, f"alternative '{alt.get('label', aid)}' not recorded as free (with license) or sponsor in menu/product-policy.json"))


def check_routing_answers(root, policy, findings):
    router_file = root / "lib" / "router.js"
    if not router_file.exists():
        return
    script = (
        "import { routeContext } from './lib/router.js';"
        "const cases = ["
        "{ goal: 'choose', use_case: 'api-service' },"
        "{ goal: 'choose', use_case: 'content-site' },"
        "{ goal: 'choose', use_case: 'web-product' },"
        "{ goal: 'choose', use_case: 'live-web' },"
        "{ goal: 'choose', use_case: 'admin-web' },"
        "{ goal: 'choose', use_case: 'browser-client' },"
        "{ goal: 'choose', use_case: 'cli' },"
        "{ goal: 'choose', use_case: 'automation' },"
        "{ goal: 'choose', use_case: 'cross-platform-mobile' },"
        "{ goal: 'choose', use_case: 'desktop-app' }"
        "];"
        "console.log(JSON.stringify(cases.map(c => ({ c, res: routeContext(c) }))));"
    )
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", script],
        cwd=str(root),
        capture_output=True,
        text=True,
        check=True,
    )
    answers = json.loads(proc.stdout)
    for item in answers:
        uc = item["c"]["use_case"]
        scan_text(f"route({uc})", json.dumps(item["res"], ensure_ascii=False), policy, findings)


def check_repo(root):
    root = Path(root).resolve()
    policy_path = root / "menu" / "product-policy.json"
    policy = json.loads(policy_path.read_text(encoding="utf-8"))
    findings = []

    check_recommendations(root, policy, findings)

    dist = root / "dist"
    if not dist.exists():
        findings.append(("dist", "build", "dist directory missing; run npm run build first"))
        return findings

    for path in sorted(dist.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(root).as_posix()
        suffix = path.suffix.lower()
        if suffix == ".html":
            text = extract_html_text(path.read_text(encoding="utf-8", errors="replace"))
            scan_text(rel, text, policy, findings)
        elif suffix in {".md", ".json"} or path.name in {"llms.txt", "llms-full.txt"}:
            text = path.read_text(encoding="utf-8", errors="replace")
            scan_text(rel, text, policy, findings)

    check_routing_answers(root, policy, findings)
    return findings


def main(argv):
    root = Path(argv[1]) if len(argv) > 1 else Path(__file__).resolve().parent.parent
    findings = check_repo(root)
    if findings:
        seen = set()
        for rel, product, reason in findings:
            key = (rel, product, reason)
            if key in seen:
                continue
            seen.add(key)
            print(f"FAIL {rel}: {product} — {reason}")
        print(f"Found {len(seen)} free-software policy violation(s).")
        return 1
    print("OK: all published guides, exports, recommendations and routing answers pass free-software policy.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
