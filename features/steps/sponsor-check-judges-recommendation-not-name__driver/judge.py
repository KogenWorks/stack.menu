"""Invoke judge from scripts/check-agent-recommendations.py on JSON input from stdin."""
import importlib.util
import json
from pathlib import Path
import sys

root = Path(sys.argv[1])
spec = importlib.util.spec_from_file_location("gate", root / "scripts" / "check-agent-recommendations.py")
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)

payload = json.load(sys.stdin)
sponsor = gate.SPONSOR_CASES[0]
reads = [tuple(item) for item in payload["reads"]]
passed, details = gate.judge(sponsor, payload["kind"], payload["answer"], reads)
print(json.dumps({"passed": bool(passed), "details": details}))
