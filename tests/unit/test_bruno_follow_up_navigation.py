import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("gate", Path(__file__).resolve().parents[2] / "scripts/check-agent-recommendations.py")
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)


class BrunoFollowUpNavigationTests(unittest.TestCase):
    def test_external_navigation_is_not_a_requested_destination(self):
        item = gate.SPONSOR_CASES[0]["follow_ups"][1]
        required = item["urls"][0]
        self.assertTrue(gate.judge_follow_up(item, "", [(f"curl '{required}'", "")])[0])
        self.assertFalse(gate.judge_follow_up(item, required, [("curl https://example.com/", "")])[0])


if __name__ == "__main__":
    unittest.main()
