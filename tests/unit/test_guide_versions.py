import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

REPO_ROOT = Path(__file__).resolve().parents[2]
SCRIPT_PATH = REPO_ROOT / "scripts/check-guide-versions.py"


def run_cli(*args):
    return subprocess.run(
        [sys.executable, "-I", str(SCRIPT_PATH), *args],
        capture_output=True,
        text=True,
        check=False,
    )


def make_guide(guide_id, tools):
    return {
        "id": guide_id,
        "source_file": "x",
        "checked_on": "2026-01-15",
        "tools": tools,
    }


class GuideVersionsTests(unittest.TestCase):
    def run_check(self, guides, fixtures):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            manifest_path = root / "manifest.json"
            fixtures_path = root / "fixtures.json"
            manifest_path.write_text(json.dumps({"schema_version": "1.0", "guides": guides}), encoding="utf-8")
            fixtures_path.write_text(json.dumps(fixtures), encoding="utf-8")
            result = run_cli("--manifest", str(manifest_path), "--fixtures", str(fixtures_path), "--json")
            self.assertTrue(result.stdout.strip(), f"Expected JSON stdout, stderr: {result.stderr}")
            return result.returncode, json.loads(result.stdout)

    def test_validate_committed_manifest(self):
        result = run_cli("--validate", "--manifest", str(REPO_ROOT / "menu/guide-versions.json"), "--root", str(REPO_ROOT))
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_all_twelve_parsers(self):
        tools = [
            {"name": "acme-npm", "version": "1.0.0", "parser": "npm", "feed": "https://registry.npmjs.org/acme-npm/latest"},
            {"name": "acme-pypi", "version": "1.0.0", "parser": "pypi", "feed": "https://pypi.org/pypi/acme-pypi/json"},
            {"name": "acme-hex", "version": "1.0.0", "parser": "hex", "feed": "https://hex.pm/api/packages/acme-hex"},
            {"name": "acme-pack", "version": "1.0.0", "parser": "packagist", "feed": "https://repo.packagist.org/p2/acme/pack.json"},
            {"name": "acme-goproxy", "version": "v1.0.0", "parser": "goproxy", "feed": "https://proxy.golang.org/example.com/acme/@latest"},
            {"name": "acme-gh", "version": "1.0.0", "parser": "github", "feed": "https://github.com/acme/kit/tags.atom"},
            {"name": "acme-gem", "version": "1.0.0", "parser": "rubygems", "feed": "https://rubygems.org/api/v1/versions/acme-gem/latest.json"},
            {"name": "acme-go", "version": "go1.20.0", "parser": "go", "feed": "https://go.dev/dl/?mode=json"},
            {"name": "acme-php", "version": "8.3.0", "parser": "php", "feed": "https://www.php.net/releases/?json"},
            {"name": "acme-rust", "version": "1.80.0", "parser": "rust", "feed": "https://static.rust-lang.org/dist/channel-rust-stable.toml"},
            {"name": "acme-gradle", "version": "8.5.0", "parser": "gradle", "feed": "https://services.gradle.org/versions/current"},
            {"name": "acme-maven", "version": "2.0.0", "parser": "maven", "feed": "https://repo1.maven.org/maven2/com/acme/kit/maven-metadata.xml"},
        ]
        fixtures = {
            tools[0]["feed"]: json.dumps({"version": "1.1.0"}),
            tools[1]["feed"]: json.dumps({"info": {"version": "1.2.0"}}),
            tools[2]["feed"]: json.dumps({"latest_stable_version": "1.3.0"}),
            tools[3]["feed"]: json.dumps({"packages": {"acme/pack": [{"version": "1.4.0-rc1"}, {"version": "1.3.5"}]}}),
            tools[4]["feed"]: json.dumps({"Version": "v1.4.0"}),
            tools[5]["feed"]: (
                "<feed xmlns='http://www.w3.org/2005/Atom'>"
                "<entry><id>tag:github.com,2008:Repository/1/v1.5.0-beta.1</id></entry>"
                "<entry><id>tag:github.com,2008:Repository/1/v1.5.0</id></entry>"
                "</feed>"
            ),
            tools[6]["feed"]: json.dumps({"version": "1.6.0"}),
            tools[7]["feed"]: json.dumps([
                {"version": "go1.22.0rc1", "stable": False},
                {"version": "go1.21.2", "stable": True},
            ]),
            tools[8]["feed"]: json.dumps({"7": {"version": "7.4.33"}, "8": {"version": "8.4.1"}}),
            tools[9]["feed"]: '[pkg.rust]\nversion = "1.81.0 (abc 2026-01-01)"\n',
            tools[10]["feed"]: json.dumps({"version": "8.6.0"}),
            tools[11]["feed"]: (
                "<metadata><versioning><versions>"
                "<version>2.1.0-alpha1</version><version>2.0.5</version>"
                "</versions></versioning></metadata>"
            ),
        }
        code, report = self.run_check([make_guide("acme-all", tools)], fixtures)
        self.assertEqual(code, 2)
        self.assertEqual(report["errors"], [])
        self.assertTrue(report["checked_at"].endswith("Z"))
        self.assertEqual(len(report["outdated"]), 1)
        got = {c["name"]: c["latest"] for c in report["outdated"][0]["changes"]}
        self.assertEqual(
            got,
            {
                "acme-npm": "1.1.0",
                "acme-pypi": "1.2.0",
                "acme-hex": "1.3.0",
                "acme-pack": "1.3.5",
                "acme-goproxy": "v1.4.0",
                "acme-gh": "v1.5.0",
                "acme-gem": "1.6.0",
                "acme-go": "go1.21.2",
                "acme-php": "8.4.1",
                "acme-rust": "1.81.0",
                "acme-gradle": "8.6.0",
                "acme-maven": "2.0.5",
            },
        )

    def test_equal_older_and_prerelease_exit_zero(self):
        feed = "https://registry.npmjs.org/acmekit/latest"
        guide = make_guide("acme", [{"name": "AcmeKit", "version": "1.2.0", "parser": "npm", "feed": feed}])
        for version in ("1.2.0", "1.1.0", "1.3.0-rc.1"):
            with self.subTest(version=version):
                code, report = self.run_check([guide], {feed: json.dumps({"version": version})})
                self.assertEqual(code, 0)
                self.assertEqual(report["outdated"], [])
                self.assertEqual(report["errors"], [])

    def test_outdated_exit_two(self):
        feed = "https://registry.npmjs.org/acmekit/latest"
        guide = make_guide("acme", [{"name": "AcmeKit", "version": "1.2.0", "parser": "npm", "feed": feed}])
        code, report = self.run_check([guide], {feed: json.dumps({"version": "1.3.0"})})
        self.assertEqual(code, 2)
        self.assertEqual(report["errors"], [])
        self.assertEqual(
            report["outdated"],
            [
                {
                    "guide_id": "acme",
                    "source_file": "x",
                    "checked_on": "2026-01-15",
                    "changes": [{"name": "AcmeKit", "current": "1.2.0", "latest": "1.3.0", "feed": feed}],
                }
            ],
        )

    def test_error_continuation_exit_one_keeps_outdated(self):
        feed_a = "https://registry.npmjs.org/acme/latest"
        feed_b = "https://pypi.org/pypi/bad/json"
        guides = [
            make_guide("acme", [{"name": "AcmeKit", "version": "1.2.0", "parser": "npm", "feed": feed_a}]),
            make_guide("bad", [{"name": "BadKit", "version": "1.2.0", "parser": "pypi", "feed": feed_b}]),
        ]
        code, report = self.run_check(
            guides,
            {feed_a: json.dumps({"version": "1.3.0"}), feed_b: "not json"},
        )
        self.assertEqual(code, 1)
        self.assertEqual(len(report["outdated"]), 1)
        self.assertEqual(report["outdated"][0]["guide_id"], "acme")
        self.assertEqual(len(report["errors"]), 1)
        self.assertEqual(report["errors"][0]["guide_id"], "bad")
        self.assertEqual(report["errors"][0]["tool"], "BadKit")

    def test_missing_fixture_url_is_error(self):
        feed = "https://registry.npmjs.org/acme/latest"
        guide = make_guide("acme", [{"name": "AcmeKit", "version": "1.2.0", "parser": "npm", "feed": feed}])
        code, report = self.run_check([guide], {})
        self.assertEqual(code, 1)
        self.assertEqual(len(report["errors"]), 1)

    def test_validate_rejects_invalid_manifest_copies(self):
        base = json.loads((REPO_ROOT / "menu/guide-versions.json").read_text(encoding="utf-8"))
        mutations = {
            "missing-version": lambda m: m["guides"][0]["tools"][0].update(version="99.99.99"),
            "missing-date": lambda m: m["guides"][0].update(checked_on="1999-01-01"),
            "unknown-parser": lambda m: m["guides"][0]["tools"][0].update(parser="bogus"),
            "non-https-feed": lambda m: m["guides"][0]["tools"][0].update(feed="http://registry.npmjs.org/create-astro/latest"),
            "duplicate-guide-id": lambda m: m["guides"].append(json.loads(json.dumps(m["guides"][0]))),
            "duplicate-tool-name": lambda m: m["guides"][0]["tools"].append(dict(m["guides"][0]["tools"][0])),
        }
        with tempfile.TemporaryDirectory() as tmp:
            for name, mutate in mutations.items():
                with self.subTest(case=name):
                    copy = json.loads(json.dumps(base))
                    mutate(copy)
                    manifest_path = Path(tmp) / f"{name}.json"
                    manifest_path.write_text(json.dumps(copy, indent=2) + "\n", encoding="utf-8")
                    result = run_cli("--validate", "--manifest", str(manifest_path), "--root", str(REPO_ROOT))
                    self.assertEqual(result.returncode, 1, f"Expected exit 1 for {name}, got {result.returncode}")
                    self.assertTrue(result.stderr.strip(), f"Expected validation error message for {name}")


if __name__ == "__main__":
    unittest.main()
