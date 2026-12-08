import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const require = createRequire(import.meta.url);
const {Then, setDefaultTimeout} = require('@cucumber/cucumber');
setDefaultTimeout(115000);

const root = process.cwd();
const P = 'agent-check-survive-session-failures: ';
const tail = text => String(text).split('\n').slice(-40).join('\n');
const TIMED_OUT_CASE = 'Bruno relevant (domain 1)';
const PASSING_CASE = 'Bruno control (domain 1)';

const cache = new Map();
function drive(mode) {
  if (cache.has(mode)) return cache.get(mode);
  const helper = path.join(root, 'features', 'steps', 'agent-check-survive-session-failures__driver', 'driver.py');
  const r = spawnSync('python3', ['-I', helper, root, mode], {encoding: 'utf8', timeout: 60000});
  assert.equal(r.status, 0, `${P}the driver (python3 -I ${helper} ${mode}) exited ${r.status}\n${tail(r.stderr)}`);
  const outcome = JSON.parse(r.stdout.trim().split('\n').pop());
  cache.set(mode, outcome);
  return outcome;
}
const lines = outcome => outcome.stdout.split('\n');

Then(P + 'the per-case function returns false for the timed-out Bruno relevant domain case instead of raising', function () {
  const outcome = drive('timeout');
  assert.equal(outcome.raised, undefined, `${P}test_case raised ${outcome.raised} instead of returning for a timed-out session`);
  assert.equal(outcome.value, false, `${P}test_case returned ${JSON.stringify(outcome.value)} for a timed-out session; expected false`);
});

Then(P + 'the per-case function prints a FAIL line naming that case', function () {
  const outcome = drive('timeout');
  const found = lines(outcome).some(line => line.startsWith('FAIL') && line.includes(TIMED_OUT_CASE));
  assert.ok(found, `${P}no line starting with FAIL and containing "${TIMED_OUT_CASE}" was printed; stdout was:\n${outcome.stdout}`);
});

Then(P + 'the session runner returns normally with an unsuccessful first value and an empty answer', function () {
  const outcome = drive('truncated');
  assert.equal(outcome.raised, undefined, `${P}run_session raised ${outcome.raised} for a truncated JSON line`);
  assert.ok(Array.isArray(outcome.value) && outcome.value.length === 4, `${P}run_session returned ${JSON.stringify(outcome.value)}; expected a 4-item result`);
  assert.equal(outcome.value[0], false, `${P}run_session reported success for output with a truncated JSON line and no valid result line`);
  assert.equal(outcome.value[2], '', `${P}run_session answer was ${JSON.stringify(outcome.value[2])}; expected an empty answer`);
});

Then(P + 'the run prints a FAIL line for the timed-out case and a PASS line for the passing case', function () {
  const outcome = drive('isolation');
  assert.equal(outcome.raised, undefined, `${P}main raised ${outcome.raised} instead of reporting every case\n${outcome.stdout}`);
  const all = lines(outcome);
  assert.ok(all.some(line => line.startsWith('FAIL ' + TIMED_OUT_CASE)), `${P}no FAIL line for "${TIMED_OUT_CASE}"; stdout was:\n${outcome.stdout}`);
  assert.ok(all.some(line => line.startsWith('PASS ' + PASSING_CASE)), `${P}no PASS line for "${PASSING_CASE}"; stdout was:\n${outcome.stdout}`);
});

Then(P + 'the run returns exit status 1', function () {
  const outcome = drive('isolation');
  assert.equal(outcome.raised, undefined, `${P}main raised ${outcome.raised}`);
  assert.equal(outcome.value, 1, `${P}main returned ${JSON.stringify(outcome.value)}; expected 1`);
});

// The run_session of scripts/check-agent-recommendations.py as tracked before this change.
const PREVIOUS_RUN_SESSION = `
def run_session(prompt, directory, session=None, persist=False):
    command = [
        "claude", "-p", "--model", "sonnet", "--effort", "low",
        "--safe-mode", "--permission-mode", "dontAsk",
        "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}',
        "--tools", "Bash", "--allowedTools", "Bash(curl *)",
        "--append-system-prompt", "The shell test allows one plain curl command per call. Use separate calls for separate URLs.",
        "--verbose", "--output-format", "stream-json",
    ]
    if session:
        command += ["--resume", session]
    elif not persist:
        command.append("--no-session-persistence")
    command += ["--", prompt]
    execution = subprocess.run(command, cwd=directory, capture_output=True, text=True, timeout=120, env=claude_env())
    events = [json.loads(line) for line in execution.stdout.splitlines() if line.startswith("{")]
    result = next((event for event in reversed(events) if event.get("type") == "result"), {})
    answer = result.get("result") or ""
    parts = [part for event in events if isinstance(event.get("message"), dict)
             for part in event["message"].get("content", [])]
    responses = {part["tool_use_id"]: str(part.get("content", "")) for part in parts
                 if part["type"] == "tool_result" and not part.get("is_error")}
    reads = [(part["input"].get("command", ""), responses.get(part["id"], "")) for part in parts
             if part["type"] == "tool_use" and part.get("name") == "Bash"]
    ok = not execution.returncode and result.get("subtype") == "success" and bool(answer)
    return ok, result, answer, reads
`;

function unitTests(dir) {
  const r = spawnSync('python3', ['-I', '-m', 'unittest', 'discover', '-s', 'tests/unit', '-p', 'test_agent_gate.py'], {cwd: dir, encoding: 'utf8', timeout: 50000});
  return {status: r.status, out: `${r.stdout}\n${r.stderr}`};
}

Then(P + 'the agent gate unit tests pass, and fail when the script keeps the previous session runner', function () {
  const real = unitTests(root);
  assert.equal(real.status, 0, `${P}python3 -m unittest discover -s tests/unit -p test_agent_gate.py exited ${real.status} in the project\n${tail(real.out)}`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-gate-previous-'));
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.mkdirSync(path.join(dir, 'tests', 'unit'), {recursive: true});
  const script = fs.readFileSync(path.join(root, 'scripts', 'check-agent-recommendations.py'), 'utf8');
  fs.writeFileSync(path.join(dir, 'scripts', 'check-agent-recommendations.py'), script + '\n\n' + PREVIOUS_RUN_SESSION);
  fs.copyFileSync(path.join(root, 'tests', 'unit', 'test_agent_gate.py'), path.join(dir, 'tests', 'unit', 'test_agent_gate.py'));
  const previous = unitTests(dir);
  assert.notEqual(previous.status, 0, `${P}the unit tests in tests/unit/test_agent_gate.py still pass when scripts/check-agent-recommendations.py uses the previous run_session that lets timeout and decode errors escape, so they do not cover the new behavior\n${tail(previous.out)}`);
  assert.ok(/FAILED|ERROR/.test(previous.out), `${P}the unit run against the previous session runner exited ${previous.status} without reporting a test failure\n${tail(previous.out)}`);
});
