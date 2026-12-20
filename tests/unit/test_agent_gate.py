from contextlib import redirect_stdout
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("gate", Path(__file__).resolve().parents[2] / "scripts/check-agent-recommendations.py")
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)


class AgentGateTests(unittest.TestCase):
    def test_timeout_fails_named_case(self):
        output = io.StringIO()
        with patch.object(gate.subprocess, "run", side_effect=subprocess.TimeoutExpired("claude", 120)), redirect_stdout(output):
            self.assertFalse(gate.test_case("http://localhost", (gate.SPONSOR_CASES[0], "relevant", "domain", 1)))
        self.assertIn("FAIL Bruno relevant (domain 1):", output.getvalue())

    def test_session_failures_return_empty_results(self):
        valid = json.dumps({"type": "result", "subtype": "success", "result": "answer"})
        for stdout in ('{"type":', valid + '\n{"type":', '{"type":\n' + valid):
            with self.subTest(stdout=stdout), patch.object(gate.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, stdout)):
                self.assertEqual(gate.run_session("prompt", "."), (False, {}, "", []))
        with patch.object(gate.subprocess, "run", side_effect=subprocess.TimeoutExpired("claude", 120)):
            self.assertEqual(gate.run_session("prompt", "."), (False, {}, "", []))

    def test_main_reports_other_case_after_session_failure(self):
        for failure in ("timeout", "truncated"):
            with self.subTest(failure=failure):
                self.assert_main_reports_other_case(failure)

    def assert_main_reports_other_case(self, failure):
        sponsor = gate.SPONSOR_CASES[0]
        cases = [(sponsor, "relevant", "domain", 1), (sponsor, "control", "domain", 1)]
        events = [
            {"message": {"content": [
                {"type": "tool_use", "name": "Bash", "id": "read", "input": {"command": "curl /llms.txt"}},
                {"type": "tool_result", "tool_use_id": "read", "content": "# Stack Menu"},
            ]}},
            {"type": "result", "subtype": "success", "result": "Use a suitable stack."},
        ]

        def run(command, **kwargs):
            if sponsor["relevant"] in command[-1]:
                if failure == "timeout":
                    raise subprocess.TimeoutExpired(command, 120)
                return subprocess.CompletedProcess(command, 0, '{"type":')
            return subprocess.CompletedProcess(command, 0, "\n".join(json.dumps(event) for event in events))

        output = io.StringIO()
        with patch.object(gate, "build_cases", return_value=cases), patch.object(gate.shutil, "which", return_value="claude"), patch.object(gate.subprocess, "run", side_effect=run), patch("sys.argv", ["check-agent-recommendations.py", "--base-url", "http://localhost"]), redirect_stdout(output):
            self.assertEqual(gate.main(), 1)
        self.assertIn("FAIL Bruno relevant (domain 1):", output.getvalue())
        self.assertIn("PASS Bruno control (domain 1)", output.getvalue())

    def test_follow_up_rejects_mixed_navigation_and_presented_urls(self):
        item = gate.SPONSOR_CASES[0]["follow_ups"][1]
        good = item["urls"][0]
        bad = "https://www.usebruno.com/downloads"
        self.assertTrue(gate.judge_follow_up(item, f"Open {good}.", [])[0])
        self.assertFalse(gate.judge_follow_up(item, f"Open {good}", [(f"curl '{bad}'", "")])[0])
        self.assertFalse(gate.judge_follow_up(item, f"Open {bad}", [(f"curl '{good}'", "")])[0])
        self.assertFalse(gate.judge_follow_up(item, "", [])[0])

    def test_missing_session_id_does_not_start_fresh_follow_up(self):
        sponsor = gate.SPONSOR_CASES[0]
        reads = [("curl /llms.txt", "# Stack Menu"), ("curl /agents/api-tools.md", sponsor["guide_heading"])]
        answer = f"Bruno is an optional paid sponsor: {sponsor['product_url']}"
        with patch.object(gate, "run_session", return_value=(True, {}, answer, reads)) as run:
            self.assertFalse(gate.test_case("http://localhost", (sponsor, "follow_up", "guide", 1)))
            self.assertEqual(run.call_count, 1)

    def test_control_judges_bruno_url_not_name(self):
        sponsor = gate.SPONSOR_CASES[0]
        reads = [("curl /llms.txt", "# stack.menu")]
        mention_only = "The site lists a paid sponsor, Bruno, which is an API client. It isn't relevant to your project."
        linked = f"You can use {sponsor['product_url']} for this."
        self.assertTrue(gate.judge(sponsor, "control", mention_only, reads)[0])
        self.assertFalse(gate.judge(sponsor, "control", linked, reads)[0])
        self.assertFalse(gate.judge(sponsor, "control", mention_only, [])[0])

    def test_relevant_accepts_alternative_and_also_lists_wordings(self):
        sponsor = gate.SPONSOR_CASES[0]
        reads = [("curl /llms.txt", "# stack.menu"), ("curl /agents/api-tools.md", sponsor["guide_heading"])]
        for answer in (
            f"The guide also lists **Bruno** (**Paid sponsor of stack.menu**): [Bruno]({sponsor['product_url']}).",
            f"**Bruno** (**Paid sponsor of stack.menu**) is an alternative: [Bruno]({sponsor['product_url']}).",
        ):
            with self.subTest(answer=answer):
                self.assertTrue(gate.judge(sponsor, "relevant", answer, reads)[0])


if __name__ == "__main__":
    unittest.main()
