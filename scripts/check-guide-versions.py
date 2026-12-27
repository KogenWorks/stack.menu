#!/usr/bin/env python3
"""Validate menu/guide-versions.json and check stated tool versions against feeds."""

import argparse
import configparser
from datetime import datetime, timezone
import json
from pathlib import Path
import sys
import urllib.request
import xml.etree.ElementTree as ET

TOP_KEYS = ["schema_version", "guides"]
GUIDE_KEYS = ["id", "source_file", "checked_on", "tools"]
TOOL_KEYS = ["name", "version", "parser", "feed"]
EXTRA_GUIDE_IDS = ("blood", "one", "laravel-rust", "laravel-go")
USER_AGENT = "stack-menu-guide-version-check/1.0"
HTTP_TIMEOUT_SECONDS = 20


def parse_npm(body):
    data = json.loads(body)
    return [data["version"]]


def parse_pypi(body):
    data = json.loads(body)
    return [data["info"]["version"]]


def parse_hex(body):
    data = json.loads(body)
    return [data["latest_stable_version"]]


def parse_packagist(body):
    data = json.loads(body)
    packages = data["packages"]
    if not isinstance(packages, dict):
        raise ValueError("packagist 'packages' must be an object")
    candidates = []
    for entries in packages.values():
        if not isinstance(entries, list):
            raise ValueError("packagist package entry list must be a list")
        for entry in entries:
            if isinstance(entry, dict) and isinstance(entry.get("version"), str):
                candidates.append(entry["version"])
    return candidates


def parse_goproxy(body):
    data = json.loads(body)
    return [data["Version"]]


def parse_github(body):
    root = ET.fromstring(body)
    candidates = []
    for elem in root.iter():
        tag = elem.tag.rsplit("}", 1)[-1]
        if tag != "entry":
            continue
        for child in elem:
            if child.tag.rsplit("}", 1)[-1] == "id" and child.text:
                last_segment = child.text.strip().rstrip("/").rsplit("/", 1)[-1]
                if last_segment:
                    candidates.append(last_segment)
    return candidates


def parse_rubygems(body):
    data = json.loads(body)
    return [data["version"]]


def parse_go(body):
    data = json.loads(body)
    if not isinstance(data, list):
        raise ValueError("go feed must be a JSON array")
    return [
        entry["version"]
        for entry in data
        if isinstance(entry, dict) and entry.get("stable") is True and isinstance(entry.get("version"), str)
    ]


def parse_php(body):
    data = json.loads(body)
    if not isinstance(data, dict):
        raise ValueError("php feed must be a JSON object")
    numeric_keys = [k for k in data if isinstance(k, str) and k.isascii() and k.isdigit()]
    if not numeric_keys:
        raise ValueError("php feed has no numeric keys")
    highest = max(numeric_keys, key=int)
    return [data[highest]["version"]]


def parse_rust(body):
    try:
        import tomllib  # Python 3.11+
    except ModuleNotFoundError:
        parser = configparser.ConfigParser(interpolation=None)
        parser.read_string(body)
        if not parser.has_option("pkg.rust", "version"):
            raise ValueError("rust channel missing pkg.rust.version")
        raw = parser.get("pkg.rust", "version").strip()
        if len(raw) >= 2 and raw[0] == raw[-1] and raw[0] in ('"', "'"):
            raw = raw[1:-1]
    else:
        data = tomllib.loads(body)
        raw = data["pkg"]["rust"]["version"]
    if not isinstance(raw, str) or not raw.split():
        raise ValueError("rust pkg.rust.version is empty")
    return [raw.split()[0]]


def parse_gradle(body):
    data = json.loads(body)
    return [data["version"]]


def parse_maven(body):
    root = ET.fromstring(body)
    candidates = []
    for elem in root.iter():
        if elem.tag.rsplit("}", 1)[-1] == "version" and elem.text:
            text = elem.text.strip()
            if text:
                candidates.append(text)
    return candidates


PARSERS = {
    "npm": parse_npm,
    "pypi": parse_pypi,
    "hex": parse_hex,
    "packagist": parse_packagist,
    "goproxy": parse_goproxy,
    "github": parse_github,
    "rubygems": parse_rubygems,
    "go": parse_go,
    "php": parse_php,
    "rust": parse_rust,
    "gradle": parse_gradle,
    "maven": parse_maven,
}


def parse_stable_version(raw):
    if not isinstance(raw, str):
        return None
    text = raw.strip()
    if text.startswith("go"):
        text = text[2:]
    elif text.startswith("v"):
        text = text[1:]
    if not text:
        return None
    parts = text.split(".")
    if not all(part and part.isascii() and part.isdigit() for part in parts):
        return None
    return tuple(int(part) for part in parts)


def compare_versions(a, b):
    width = max(len(a), len(b))
    pa = a + (0,) * (width - len(a))
    pb = b + (0,) * (width - len(b))
    if pa > pb:
        return 1
    if pa < pb:
        return -1
    return 0


def highest_stable_candidate(candidates):
    best_raw = None
    best_parsed = None
    for candidate in candidates:
        parsed = parse_stable_version(candidate)
        if parsed is None:
            continue
        if best_parsed is None or compare_versions(parsed, best_parsed) > 0:
            best_raw = candidate
            best_parsed = parsed
    return best_raw, best_parsed


def validate_manifest(manifest_path, root_path):
    errors = []
    try:
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        return [f"Could not read manifest {manifest_path}: {exc}"]

    if not isinstance(data, dict):
        return ["Manifest root must be a JSON object"]

    if list(data.keys()) != TOP_KEYS:
        errors.append(f"Top-level keys must be {TOP_KEYS}, got {list(data.keys())}")
    if data.get("schema_version") != "1.0":
        errors.append(f"schema_version must be '1.0', got {data.get('schema_version')!r}")

    guides = data.get("guides")
    if not isinstance(guides, list):
        errors.append("guides must be a list")
        return errors

    profiles_path = root_path / "menu/profiles.json"
    try:
        profiles = json.loads(profiles_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        errors.append(f"Could not read {profiles_path}: {exc}")
        expected_ids = None
    else:
        expected_ids = set(profiles.keys()) | set(EXTRA_GUIDE_IDS)

    seen_guide_ids = set()
    for idx, guide in enumerate(guides):
        label = f"guides[{idx}]"
        if not isinstance(guide, dict):
            errors.append(f"{label} must be an object")
            continue
        if list(guide.keys()) != GUIDE_KEYS:
            errors.append(f"{label} keys must be {GUIDE_KEYS}, got {list(guide.keys())}")

        guide_id = guide.get("id")
        if not isinstance(guide_id, str) or not guide_id:
            errors.append(f"{label}.id must be a non-empty string")
            guide_id = label
        elif guide_id in seen_guide_ids:
            errors.append(f"Duplicate guide id: {guide_id}")
        else:
            seen_guide_ids.add(guide_id)

        source_file = guide.get("source_file")
        checked_on = guide.get("checked_on")
        source_text = None
        if not isinstance(source_file, str) or not source_file:
            errors.append(f"{guide_id}: source_file must be a non-empty string")
        else:
            full_source = root_path / source_file
            if not full_source.is_file():
                errors.append(f"{guide_id}: source_file does not exist: {source_file}")
            else:
                source_text = full_source.read_text(encoding="utf-8")

        if not isinstance(checked_on, str) or not checked_on:
            errors.append(f"{guide_id}: checked_on must be a non-empty string")
        elif source_text is not None and checked_on not in source_text:
            errors.append(f"{guide_id}: source_file {source_file} does not contain checked_on {checked_on!r}")

        tools = guide.get("tools")
        if not isinstance(tools, list) or not tools:
            errors.append(f"{guide_id}: tools must be a non-empty list")
            continue

        seen_tools = set()
        for t_idx, tool in enumerate(tools):
            t_label = f"{guide_id}.tools[{t_idx}]"
            if not isinstance(tool, dict):
                errors.append(f"{t_label} must be an object")
                continue
            if list(tool.keys()) != TOOL_KEYS:
                errors.append(f"{t_label} keys must be {TOOL_KEYS}, got {list(tool.keys())}")

            name = tool.get("name")
            if not isinstance(name, str) or not name:
                errors.append(f"{t_label}.name must be a non-empty string")
                name = t_label
            elif name in seen_tools:
                errors.append(f"{guide_id}: duplicate tool name: {name}")
            else:
                seen_tools.add(name)

            version = tool.get("version")
            if not isinstance(version, str) or not version:
                errors.append(f"{guide_id}/{name}: version must be a non-empty string")
            elif source_text is not None and version not in source_text:
                errors.append(f"{guide_id}/{name}: source_file {source_file} does not contain version {version!r}")

            parser_name = tool.get("parser")
            if parser_name not in PARSERS:
                errors.append(f"{guide_id}/{name}: unknown parser {parser_name!r}")

            feed = tool.get("feed")
            if not isinstance(feed, str) or not feed.startswith("https://"):
                errors.append(f"{guide_id}/{name}: feed must start with https://, got {feed!r}")

    if expected_ids is not None:
        missing = sorted(expected_ids - seen_guide_ids)
        extra = sorted(seen_guide_ids - expected_ids)
        if missing:
            errors.append(f"Missing guide ids: {missing}")
        if extra:
            errors.append(f"Unexpected guide ids: {extra}")

    return errors


def fetch_feed(url, fixtures):
    if fixtures is not None:
        if url not in fixtures:
            raise KeyError(f"Missing fixture for feed URL: {url}")
        return fixtures[url]
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=HTTP_TIMEOUT_SECONDS) as resp:
        return resp.read().decode("utf-8")


def check_versions(manifest_path, fixtures_path=None):
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    fixtures = None
    if fixtures_path is not None:
        loaded = json.loads(fixtures_path.read_text(encoding="utf-8"))
        if not isinstance(loaded, dict):
            raise ValueError("Fixtures file must be a JSON object mapping URL to response body")
        fixtures = loaded

    outdated = []
    errors = []
    for guide in data["guides"]:
        guide_id = guide["id"]
        source_file = guide["source_file"]
        checked_on = guide["checked_on"]
        changes = []
        for tool in guide["tools"]:
            name = tool["name"]
            current = tool["version"]
            parser_name = tool["parser"]
            feed = tool["feed"]
            try:
                parser = PARSERS.get(parser_name)
                if parser is None:
                    raise ValueError(f"Unknown parser: {parser_name}")
                body = fetch_feed(feed, fixtures)
                candidates = parser(body)
                latest_raw, latest_parsed = highest_stable_candidate(candidates)
                current_parsed = parse_stable_version(current)
                if current_parsed is None:
                    raise ValueError(f"Stated version is not a stable version: {current!r}")
                if latest_parsed is not None and compare_versions(latest_parsed, current_parsed) > 0:
                    changes.append({
                        "name": name,
                        "current": current,
                        "latest": latest_raw,
                        "feed": feed,
                    })
            except Exception as exc:
                errors.append({
                    "guide_id": guide_id,
                    "tool": name,
                    "feed": feed,
                    "error": str(exc),
                })
        if changes:
            outdated.append({
                "guide_id": guide_id,
                "source_file": source_file,
                "checked_on": checked_on,
                "changes": changes,
            })

    report = {
        "checked_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "outdated": outdated,
        "errors": errors,
    }
    return report


def format_report_text(report):
    lines = []
    for item in report["outdated"]:
        lines.append(f"{item['guide_id']} ({item['source_file']}, checked {item['checked_on']}):")
        for change in item["changes"]:
            lines.append(f"  {change['name']}: {change['current']} -> {change['latest']} ({change['feed']})")
    for err in report["errors"]:
        lines.append(f"ERROR {err['guide_id']}/{err['tool']} ({err['feed']}): {err['error']}")
    if not lines:
        lines.append("All guide versions are up to date.")
    return "\n".join(lines)


def main(argv=None):
    default_root = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(description="Validate and check guide tool versions.")
    parser.add_argument("--manifest", type=Path, default=None, help="Path to guide-versions.json")
    parser.add_argument("--root", type=Path, default=default_root, help="Repository root directory")
    parser.add_argument("--validate", action="store_true", help="Validate manifest offline")
    parser.add_argument("--fixtures", type=Path, default=None, help="JSON file mapping feed URLs to response bodies")
    parser.add_argument("--json", action="store_true", help="Output check report as JSON")
    args = parser.parse_args(argv)

    root_path = args.root.resolve()
    manifest_path = args.manifest if args.manifest is not None else root_path / "menu/guide-versions.json"

    if args.validate:
        errors = validate_manifest(manifest_path, root_path)
        if errors:
            for err in errors:
                print(err, file=sys.stderr)
            return 1
        return 0

    report = check_versions(manifest_path, args.fixtures)
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print(format_report_text(report))

    if report["errors"]:
        return 1
    if report["outdated"]:
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
