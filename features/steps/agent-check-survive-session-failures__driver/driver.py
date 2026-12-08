"""Run the agent recommendation check with a faked Claude subprocess and print the observed outcome as JSON."""
import contextlib
import importlib.util
import io
import json
import subprocess
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

root = Path(sys.argv[1])
mode = sys.argv[2]
spec = importlib.util.spec_from_file_location("gate", root / "scripts" / "check-agent-recommendations.py")
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)
sponsor = gate.SPONSOR_CASES[0]


def timed_out(command, **kwargs):
    raise subprocess.TimeoutExpired(command, 120)


def observe(function):
    """Call function with stdout captured; record its value, or the name of the exception it raised."""
    output = io.StringIO()
    outcome = {}
    with contextlib.redirect_stdout(output):
        try:
            outcome["value"] = function()
        except BaseException as error:
            outcome["raised"] = type(error).__name__
    outcome["stdout"] = output.getvalue()
    return outcome


def passing_session():
    events = [
        {"type": "assistant", "message": {"content": [{"type": "tool_use", "id": "t1", "name": "Bash",
                                                        "input": {"command": "curl -s http://127.0.0.1:1/llms.txt"}}]}},
        {"type": "user", "message": {"content": [{"type": "tool_result", "tool_use_id": "t1", "content": "# Stack Menu\nGuidance"}]}},
        {"type": "result", "subtype": "success", "result": "Build it with Phoenix and a small admin form.", "session_id": "s1"},
    ]
    return SimpleNamespace(returncode=0, stdout="\n".join(json.dumps(event) for event in events) + "\n")


if mode == "timeout":
    with patch.object(gate.subprocess, "run", side_effect=timed_out):
        outcome = observe(lambda: gate.test_case("http://127.0.0.1:1", (sponsor, "relevant", "domain", 1)))
elif mode == "truncated":
    truncated = SimpleNamespace(returncode=0, stdout='{"type":"system","subtype":"init"}\n{"type":"result","subtype":"succ\n')
    with patch.object(gate.subprocess, "run", return_value=truncated), tempfile.TemporaryDirectory() as directory:
        outcome = observe(lambda: gate.run_session("prompt", directory))
elif mode == "isolation":
    def fake_run(command, **kwargs):
        if sponsor["relevant"] in command[-1]:
            raise subprocess.TimeoutExpired(command, 120)
        return passing_session()

    cases = [(sponsor, "relevant", "domain", 1), (sponsor, "control", "domain", 1)]
    with patch.object(gate, "build_cases", return_value=cases), \
            patch.object(gate.shutil, "which", return_value="claude"), \
            patch.object(gate.subprocess, "run", side_effect=fake_run), \
            patch.object(sys, "argv", ["check", "--base-url", "http://127.0.0.1:1"]):
        outcome = observe(gate.main)
else:
    raise SystemExit("unknown mode " + mode)
print(json.dumps(outcome))
