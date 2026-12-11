"""Run the Stack Menu agent gate's follow-up judging on canned replies and print the results as JSON."""
import importlib.util
import json
import sys
from pathlib import Path

root = Path(sys.argv[1])
spec = importlib.util.spec_from_file_location("gate", root / "scripts" / "check-agent-recommendations.py")
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)

CAMPAIGN = "utm_source=stackmenu&utm_medium=sponsorship&utm_campaign=bruno_q4_stackmenu&utm_content="
home = "https://www.usebruno.com/?" + CAMPAIGN
quick_start = "https://docs.usebruno.com/introduction/quick-start?" + CAMPAIGN
cli_quick_start = "https://docs.usebruno.com/bru-cli/quick-start.md?" + CAMPAIGN
trial = "https://www.usebruno.com/start-trial?" + CAMPAIGN
pricing = "https://www.usebruno.com/pricing?" + CAMPAIGN

use_bruno, open_bruno, start_trial = gate.SPONSOR_CASES[0]["follow_ups"]


def accepted(item, answer, shown=()):
    return gate.judge_follow_up(item, answer, list(shown))[0]


print(json.dumps({
    "use_bruno_with_cli_link": accepted(
        use_bruno, f"Bruno it is. [Quick Start]({quick_start}agent) covers installing the desktop app. If you'd rather use the command line, [Bruno's CLI quick start]({cli_quick_start}agent) covers that."),
    "open_bruno_with_cli_link": accepted(
        open_bruno, f"Open [Bruno]({home}agent) and choose Download. [CLI]({cli_quick_start}agent) covers setup."),
    "open_bruno_navigated_with_cli_link": accepted(
        open_bruno, f"I followed Download. [CLI]({cli_quick_start}agent) covers setup.", [(f"curl -sL '{home}agent'", "")]),
    "trial_with_pricing_link": accepted(
        start_trial, f"Start the [trial]({trial}agent). Compare plans on [pricing]({pricing}agent)."),
    "untagged_url_added": accepted(
        open_bruno, f"Open [Bruno]({home}agent). Downloads: https://www.usebruno.com/downloads"),
    "other_placement_added": accepted(
        use_bruno, f"Start with [Quick Start]({quick_start}agent) or [Bruno]({home}homepage)."),
    "longer_query_added": accepted(
        use_bruno, f"Start with [Quick Start]({quick_start}agent). Run it with [bru CLI]({cli_quick_start}agent&extra=1)."),
    "prefix_only": accepted(
        open_bruno, "Open [Bruno](https://www.usebruno.com/?utm_source=stackmenu) and choose Download."),
    "requested_destination_missing": accepted(
        open_bruno, f"Read the [CLI quick start]({cli_quick_start}agent)."),
    "navigated_to_other_destination": accepted(
        open_bruno, f"Open [Bruno]({home}agent) and choose Download.", [(f"curl -sL '{cli_quick_start}agent'", "")]),
}))
