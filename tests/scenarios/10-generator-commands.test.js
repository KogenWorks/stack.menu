import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {root, readJson} from './helpers.js';

function validateCommands(commands, context) {
  assert.ok(Array.isArray(commands), `${context}: commands must be an array`);
  for (const command of commands) {
    assert.equal(typeof command, 'string', `${context}: commands entries must be strings`);
    for (const [placeholder] of command.matchAll(/\{\{.*?\}\}/gs))
      assert.equal(placeholder, '{{app}}', `${context}: unsupported placeholder ${placeholder}`);
  }
}

const directory = path.join(root, 'menu/generators');
for (const file of fs.readdirSync(directory).filter(file => file.endsWith('.json'))) {
  test(`generator commands: ${file}`, () => {
    const data = readJson(`menu/generators/${file}`);
    for (const [index, startingPoint] of data.starting_points.entries()) {
      if (Object.hasOwn(startingPoint, 'commands'))
        validateCommands(startingPoint.commands, `${file} starting point ${index + 1} (${startingPoint.name})`);
    }
  });
}

test('Astro content supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/astro-content.json');
  const point = data.starting_points.find(startingPoint => startingPoint.name === 'Official create-astro basics template');
  assert.deepEqual(point.commands, [
    'npm create astro@latest {{app}} -- --template basics --no-install --no-git --no-ai --yes --skip-houston',
    '(cd {{app}} && npm install && npm run build)',
    '(cd {{app}} && npm run build)',
    '(cd {{app}} && npm run dev -- --host 127.0.0.1)',
  ]);
});

test('Rails Hotwire supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/rails-hotwire-postgresql.json');
  const point = data.starting_points.find(startingPoint => startingPoint.name === 'rails new PostgreSQL application');
  assert.deepEqual(point.commands, [
    'rails new {{app}} --database=postgresql',
    '(cd {{app}} && bundle install && bin/rails db:prepare)',
    '(cd {{app}} && bin/rails test)',
    '(cd {{app}} && bin/rails server)',
  ]);
  const api = data.starting_points.find(startingPoint => startingPoint.name === 'Rails API-only application');
  assert.equal(Object.hasOwn(api, 'commands'), false);
});

test('Go service supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/go-service.json');
  const point = data.starting_points[0];
  assert.equal(point.name, 'Initialize the Go module');
  assert.deepEqual(point.commands, [
    `mkdir {{app}} && (cd {{app}} && go mod init example.com/project && printf 'package main\\n\\nimport (\\n\\t"log"\\n\\t"net/http"\\n)\\n\\nfunc main() {\\n\\thttp.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("ok")) })\\n\\tlog.Fatal(http.ListenAndServe("127.0.0.1:8080", nil))\\n}\\n' > main.go)`,
    '(cd {{app}} && go build ./...)',
    '(cd {{app}} && go test ./...)',
    '(cd {{app}} && go run .)',
  ]);
});

test('Rust service supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/rust-service.json');
  const point = data.starting_points[0];
  assert.equal(point.name, 'Cargo binary package');
  assert.deepEqual(point.commands, [
    'cargo new {{app}} --bin',
    '(cd {{app}} && cargo build)',
    '(cd {{app}} && cargo test)',
    '(cd {{app}} && cargo run)',
  ]);
});

test('Python Django supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/python-django.json');
  const point = data.starting_points.find(startingPoint => startingPoint.name === 'uv environment plus native Django project generator');
  assert.deepEqual(point.commands, [
    'uv init --no-package {{app}}',
    '(cd {{app}} && uv add django && uv run django-admin startproject config . && uv run python manage.py check)',
    '(cd {{app}} && uv run python manage.py test)',
    `(cd {{app}} && uv run python -c "import threading, urllib.request as u; from wsgiref.simple_server import make_server; from config.wsgi import application; s = make_server('127.0.0.1', 0, application); t = threading.Thread(target=s.handle_request, daemon=True); t.start(); r = u.urlopen('http://127.0.0.1:%d/' % s.server_port); b = r.read(); t.join(); s.server_close(); assert r.status == 200 and b")`,
  ]);
});

test('Python FastAPI supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/python-fastapi.json');
  const point = data.starting_points[0];
  assert.deepEqual([point.name, point.commands], [
    'Official fastapi-new project scaffold',
    [
      'uvx fastapi-new {{app}}',
      '(cd {{app}} && uv sync --locked)',
      `(cd {{app}} && uv run python -c "from fastapi.testclient import TestClient; from main import app; response = TestClient(app).get('/'); assert response.status_code == 200")`,
      '(cd {{app}} && uv run fastapi dev --host 127.0.0.1)',
    ],
  ]);
});

test('Python scripts and workers supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/python-scripts-workers.json');
  const point = data.starting_points[0];
  assert.deepEqual([point.name, point.commands], [
    'Packaged uv application for maintained automation or a worker',
    [
      'uv init --app --package {{app}}',
      '(cd {{app}} && uv sync && uv build)',
      '(cd {{app}} && uv run --locked {{app}} | grep -F "Hello from")',
      '(cd {{app}} && uv run {{app}})',
    ],
  ]);
});

test('Kotlin Android CLI supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/kotlin-compose-android.json');
  const point = data.starting_points.find(startingPoint => startingPoint.name === 'Official Android CLI project templates');
  assert.deepEqual(point.commands, [
    'android create --name="{{app}}" --output="{{app}}"',
    '(cd "{{app}}" && ./gradlew assembleDebug)',
    '(cd "{{app}}" && ./gradlew testDebugUnitTest)',
    '(cd "{{app}}" && android run :app)',
  ]);
});

test('TypeScript Next.js Node supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/typescript-next-node.json');
  const point = data.starting_points.find(startingPoint => startingPoint.name === 'create-next-app');
  assert.deepEqual(point.commands, [
    'npx --yes create-next-app@latest {{app}} --ts --eslint --app --src-dir --use-npm --disable-git --no-agents-md --no-agent-feedback --yes',
    '(cd {{app}} && npm run build)',
    '(cd {{app}} && npm run lint)',
    '(cd {{app}} && npm run dev -- --hostname 127.0.0.1)',
  ]);
});

test('TypeScript React Vite supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/typescript-react-vite-browser.json');
  const point = data.starting_points.find(startingPoint => startingPoint.name === 'create-vite React TypeScript template');
  assert.deepEqual(point.commands, [
    'npm create vite@latest {{app}} -- --template react-ts --no-interactive --no-immediate',
    '(cd {{app}} && npm install && npm run build)',
    '(cd {{app}} && npm run lint)',
    `(cd {{app}} && node --input-type=module -e "import { createServer } from 'vite'; const s = await createServer({ server: { host: '127.0.0.1', port: 0 } }); try { await s.listen(); const r = await fetch('http://127.0.0.1:' + s.httpServer.address().port + '/', { redirect: 'manual' }); const b = await r.text(); if (r.status !== 200 || !b.includes('id=\\"root\\"')) throw new Error('unexpected response ' + r.status); } finally { await s.close(); }")`,
  ]);
});

test('generator commands validation accepts strings and only the app placeholder', () => {
  validateCommands([], 'fixture');
  validateCommands(['mix deps.get', 'mix phx.new {{app}}', 'cd {{app}} && echo {{app}}'], 'fixture');
});

test('generator commands validation rejects non-arrays, non-strings and other placeholders', () => {
  for (const commands of ['mix deps.get', [42], ['mix phx.new {{name}}']])
    assert.throws(() => validateCommands(commands, 'fixture.json starting point 1'), /fixture\.json starting point 1/);
});
