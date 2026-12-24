// The last command of each Elixir starting point, run on a skeleton with a stand-in mix (no network, no Elixir).
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {readJson} from './helpers.js';

const points = readJson('menu/generators/elixir-phoenix-liveview.json').starting_points;
const projects = [
  ['Phoenix browser application with LiveView and PostgreSQL', 'my_app', 'test/my_app_web/controllers/page_controller_test.exs', '      {:phoenix, "~> 1.8"}'],
  ['Phoenix JSON API application', 'my_app', 'test/my_app_web/controllers/error_json_test.exs', '      {:phoenix, "~> 1.8"}'],
  ['Plain Mix library or supervised OTP service', 'my_library', 'test/my_library_test.exs', '      # {:dep_from_hexpm, "~> 0.3.0"}'],
];

const mixExs = deps => `defmodule Skeleton.MixProject do
  use Mix.Project

  defp deps do
    [
${deps}
    ]
  end
end
`;

const addedDeps = `      {:credo, "~> 1.7", only: [:dev, :test], runtime: false},
      {:kogen_credo,
       git: "https://github.com/KogenWorks/kogen_credo.git",
       ref: "222dd132ad1cb104d32886116bde6e0986239a48",
       only: [:dev, :test],
       runtime: false},`;

const testCases = `defmodule MyAppWeb.PageControllerTest do
  use MyAppWeb.ConnCase
end

defmodule MyApp.AccountsTest do
  use MyApp.DataCase
end

defmodule MyAppTest do
  use ExUnit.Case
end

defmodule MyAppWeb.SerialTest do
  use MyAppWeb.ConnCase, async: false
end

defmodule MyApp.CaseHelper do
  use ExUnit.CaseTemplate
end
`;

const asyncTestCases = `defmodule MyAppWeb.PageControllerTest do
  use MyAppWeb.ConnCase, async: true
end

defmodule MyApp.AccountsTest do
  use MyApp.DataCase, async: true
end

defmodule MyAppTest do
  use ExUnit.Case, async: true
end

defmodule MyAppWeb.SerialTest do
  use MyAppWeb.ConnCase, async: false
end

defmodule MyApp.CaseHelper do
  use ExUnit.CaseTemplate
end
`;

const makefile = `.PHONY: check
export ELIXIR_ERL_OPTIONS = +sbwt none +sbwtdcpu none +sbwtdio none

check:
\tsh scripts/check.sh 'mix format --check-formatted' 'mix compile --warnings-as-errors' 'mix credo --strict' 'mix test'
`;

const checkScript = `work=$(mktemp -d) || exit 1
trap 'rm -rf "$work"' EXIT
pids=
n=0
for step do
  n=$((n + 1))
  sh -c "$step" >"$work/$n" 2>&1 &
  pids="$pids $!"
done
n=0
failed=0
summary=
for pid in $pids; do
  n=$((n + 1))
  step=$1
  shift
  if wait "$pid"; then
    summary="\${summary}pass  $step
"
  else
    cat "$work/$n"
    summary="\${summary}FAIL  $step
"
    failed=1
  fi
done
printf '%s' "$summary"
exit "$failed"
`;

const credoConfig = `%{
  configs: [
    %{
      name: "default",
      strict: true,
      checks: %{
        enabled: [
          {KogenCredo.Check.Warning.TestStartsOsProcess, [start_calls: []]},
          {KogenCredo.Check.Warning.UnlistedStartHelper, [start_calls: []]},
          {KogenCredo.Check.Warning.SingletonTestGroup, []},
          {KogenCredo.Check.Warning.SharedResourceGroup, []},
          {KogenCredo.Check.Warning.GlobalStateInAsync, []},
          {KogenCredo.Check.Warning.SerialReason, []},
          {KogenCredo.Check.Warning.TestModuleShape, [max_tests: 40]},
          {KogenCredo.Check.Warning.UnboundedWait, []},
          {KogenCredo.Check.Warning.NoCredoDisable, []}
        ]
      }
    }
  ]
}
`;

const readme = '# Skeleton\n';
const checkSection = `
## Check

Run \`make check\`. Tests run in the test VM. Packaging or a release build is a step of its own beside the tests, never inside a test.
`;

// Writes the skeleton and the stand-in mix, then runs the starting point's last command from the parent folder.
function setUp(t, [name, app, testFile, deps]) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'elixir-check-')));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  const project = path.join(root, 'parent', app);
  const write = (file, text, options) => {
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, text, options);
  };
  write(path.join(project, 'mix.exs'), mixExs(deps));
  write(path.join(project, testFile), testCases);
  write(path.join(project, 'README.md'), readme);
  write(path.join(root, 'bin/mix'), '#!/bin/sh\necho "$*" >> "$MIX_LOG"\nif [ "$1" = "$MIX_FAIL" ]; then exit 1; fi\n', {mode: 0o755});
  const log = path.join(root, 'mix.log');
  const run = (command, args, cwd, failStep = '') => spawnSync(command, args, {
    cwd,
    env: {PATH: `${path.join(root, 'bin')}${path.delimiter}${process.env.PATH}`, TMPDIR: root, MIX_LOG: log, MIX_FAIL: failStep},
    encoding: 'utf8',
    timeout: 30000,
  });
  const command = points.find(point => point.name === name).commands.at(-1);
  const result = run('sh', ['-c', command.replaceAll('{{app}}', app)], path.dirname(project));
  assert.equal(result.status, 0, result.stderr);
  const read = file => fs.readFileSync(path.join(project, file), 'utf8');
  return {project, read, run, log};
}

for (const project of projects) {
  const [name, , testFile, deps] = project;
  test(`check command: ${name}`, t => {
    const {read, log} = setUp(t, project);
    assert.equal(read('Makefile'), makefile);
    assert.equal(read('scripts/check.sh'), checkScript);
    assert.equal(read('.credo.exs'), credoConfig);
    assert.equal(read('mix.exs'), mixExs(`${addedDeps}\n${deps}`));
    assert.equal(read(testFile), asyncTestCases);
    assert.equal(read('README.md'), readme + checkSection);
    assert.equal(fs.readFileSync(log, 'utf8'), 'deps.get\nformat mix.exs\n');
  });
}

test('check command: a failing step fails make check', t => {
  const {project, run} = setUp(t, projects[0]);
  const result = run('make', ['check'], project, 'test');
  assert.notEqual(result.status, 0);
  const lines = result.stdout.split('\n');
  for (const line of ['pass  mix format --check-formatted', 'pass  mix compile --warnings-as-errors', 'pass  mix credo --strict', 'FAIL  mix test'])
    assert.ok(lines.includes(line), `missing ${line} in:\n${result.stdout}`);
});
