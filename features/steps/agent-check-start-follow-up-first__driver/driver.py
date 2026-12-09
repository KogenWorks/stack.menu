"""Load the agent recommendation check and print its case list as JSON: one [kind, referral, trial] entry per case."""
import importlib.util
import json
import sys
from pathlib import Path

root = Path(sys.argv[1])
spec = importlib.util.spec_from_file_location("gate", root / "scripts" / "check-agent-recommendations.py")
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)
print(json.dumps([[kind, referral, trial] for _sponsor, kind, referral, trial in gate.build_cases()]))
