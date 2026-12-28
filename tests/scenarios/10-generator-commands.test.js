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
    `(cd {{app}} && node --input-type=module -e "import { dev } from 'astro'; const s = await dev({ root: '.', server: { host: '127.0.0.1', port: 0 } }); try { const r = await fetch('http://127.0.0.1:' + s.address.port + '/', { redirect: 'manual' }); const b = await r.text(); if (r.status !== 200 || !b) throw new Error('unexpected response ' + r.status); } finally { await s.stop(); }")`,
  ]);
});

test('Rails Hotwire supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/rails-hotwire-postgresql.json');
  const point = data.starting_points.find(startingPoint => startingPoint.name === 'rails new PostgreSQL application');
  assert.deepEqual(point.commands, [
    'gem install rails --no-document',
    'rails new {{app}} --database=postgresql',
    "(cd {{app}} && sed -i.bak '/image_processing/s/~> 1.2/~> 2.3/' Gemfile && rm Gemfile.bak && bundle update image_processing)",
    '(cd {{app}} && bundle install && bin/rails db:prepare)',
    '(cd {{app}} && bin/rails test)',
    `(cd {{app}} && bin/rails runner "require 'net/http'; require 'puma/server'; s = Puma::Server.new(Rails.application); port = s.add_tcp_listener('127.0.0.1', 0).addr[1]; s.run; begin; r = Net::HTTP.get_response(URI('http://127.0.0.1:' + port.to_s + '/up')); raise 'unexpected response ' + r.code unless r.code == '200' && !r.body.empty?; ensure; s.stop(true); end")`,
  ]);
  const api = data.starting_points.find(startingPoint => startingPoint.name === 'Rails API-only application');
  assert.deepEqual(api.commands, [
    'gem install rails --no-document',
    'rails new {{app}} --api --database=postgresql',
    "(cd {{app}} && sed -i.bak '/image_processing/s/~> 1.2/~> 2.3/' Gemfile && rm Gemfile.bak && bundle update image_processing)",
    '(cd {{app}} && bundle install && bin/rails db:prepare)',
    '(cd {{app}} && bin/rails test)',
    `(cd {{app}} && bin/rails runner "require 'net/http'; require 'puma/server'; s = Puma::Server.new(Rails.application); port = s.add_tcp_listener('127.0.0.1', 0).addr[1]; s.run; begin; r = Net::HTTP.get_response(URI('http://127.0.0.1:' + port.to_s + '/up')); raise 'unexpected response ' + r.code unless r.code == '200' && !r.body.empty?; ensure; s.stop(true); end")`,
  ]);
});

test('Go service supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/go-service.json');
  const point = data.starting_points[0];
  assert.equal(point.name, 'Initialize the Go module');
  assert.deepEqual(point.commands, [
    `mkdir {{app}} && (cd {{app}} && go mod init {{app}} && printf 'package main\\n\\nimport (\\n\\t"log"\\n\\t"net/http"\\n)\\n\\nfunc main() {\\n\\thttp.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("ok")) })\\n\\tlog.Fatal(http.ListenAndServe("127.0.0.1:8080", nil))\\n}\\n' > main.go)`,
    '(cd {{app}} && go build ./...)',
    '(cd {{app}} && go test ./...)',
    '(cd {{app}} && go run .)',
  ]);
});

test('Go CLI supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/go-cli.json');
  const point = data.starting_points[0];
  assert.equal(point.name, 'Go module plus Cobra generator');
  assert.deepEqual(point.commands, [
    'mkdir {{app}} && (cd {{app}} && go mod init {{app}} && go run github.com/spf13/cobra-cli@v1.3.0 init && gofmt -w . && go mod tidy)',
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
    `android create --name="{{app}}" --output="{{app}}" && (cd "{{app}}" && perl -pi -e 's/gradle-[0-9.]+-bin[.]zip/gradle-9.9.4-bin.zip/; s/^distributionSha256Sum=.*/distributionSha256Sum=b2e9488498a2495d12f499d55c9a16fc48b1961ef051d384e13276e333de9f9b/' gradle/wrapper/gradle-wrapper.properties && perl -pi -e 's/^androidGradlePlugin = .*/androidGradlePlugin = "9.5.3"/; s/^kotlin = .*/kotlin = "2.5.0"/; s/^androidxComposeBom = .*/androidxComposeBom = "2026.12.00"/; s/^androidxCore = .*/androidxCore = "1.20.0"/; s/^androidxLifecycle = .*/androidxLifecycle = "2.11.1"/; s/^androidxActivity = .*/androidxActivity = "1.13.1"/; s/^nav3Core = .*/nav3Core = "1.2.2"/; s/^lifecycleViewmodelNav3 = .*/lifecycleViewmodelNav3 = "2.11.1"/; s/^coroutines = .*/coroutines = "1.11.0"/' gradle/libs.versions.toml && perl -pi -e 's/compileSdk = 37$/compileSdk { version = release(37) { minorApiLevel = 2 } }/' app/build.gradle.kts)`,
    '(cd "{{app}}" && ./gradlew assembleDebug)',
    '(cd "{{app}}" && ./gradlew testDebugUnitTest)',
    '(cd "{{app}}" && android run :app)',
  ]);
});

test('SwiftUI iOS supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/swift-swiftui-ios.json');
  const point = data.starting_points.find(startingPoint => startingPoint.name === 'Xcode iOS App template');
  assert.deepEqual(point.commands, [
    `mkdir {{app}} && (cd {{app}} && mkdir -p Sources/Assets.xcassets/AccentColor.colorset Sources/Assets.xcassets/AppIcon.appiconset Tests && printf 'name: {{app}}\noptions:\n  deploymentTarget:\n    iOS: "26.0"\ntargets:\n  {{app}}:\n    type: application\n    platform: iOS\n    sources: [Sources]\n    settings:\n      base:\n        PRODUCT_BUNDLE_IDENTIFIER: com.example.{{app}}\n        GENERATE_INFOPLIST_FILE: YES\n        INFOPLIST_KEY_UILaunchScreen_Generation: YES\n        MARKETING_VERSION: "1.0"\n        CURRENT_PROJECT_VERSION: 1\n        INFOPLIST_KEY_UIApplicationSceneManifest_Generation: YES\n        INFOPLIST_KEY_UIApplicationSupportsIndirectInputEvents: YES\n        INFOPLIST_KEY_UISupportedInterfaceOrientations_iPhone: UIInterfaceOrientationPortrait UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight\n        INFOPLIST_KEY_UISupportedInterfaceOrientations_iPad: UIInterfaceOrientationPortrait UIInterfaceOrientationPortraitUpsideDown UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight\n        ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME: AccentColor\n        ENABLE_USER_SCRIPT_SANDBOXING: YES\n        SWIFT_APPROACHABLE_CONCURRENCY: YES\n        SWIFT_DEFAULT_ACTOR_ISOLATION: MainActor\n        SWIFT_UPCOMING_FEATURE_MEMBER_IMPORT_VISIBILITY: YES\n  {{app}}Tests:\n    type: bundle.unit-test\n    platform: iOS\n    sources: [Tests]\n    settings:\n      base:\n        GENERATE_INFOPLIST_FILE: YES\n    dependencies:\n      - target: {{app}}\nschemes:\n  {{app}}:\n    build:\n      targets:\n        {{app}}: all\n        {{app}}Tests: [test]\n    test:\n      targets: [{{app}}Tests]\n' > project.yml && printf 'import SwiftUI\n\n@main\nstruct {{app}}App: App {\n    var body: some Scene {\n        WindowGroup {\n            Text("Hello, world!")\n        }\n    }\n}\n' > Sources/{{app}}App.swift && printf 'import Testing\n\n@Test func example() {\n    #expect(true)\n}\n' > Tests/{{app}}Tests.swift && printf '{"info":{"author":"xcode","version":1}}\n' > Sources/Assets.xcassets/Contents.json && printf '{"colors":[{"idiom":"universal"}],"info":{"author":"xcode","version":1}}\n' > Sources/Assets.xcassets/AccentColor.colorset/Contents.json && printf '{"images":[{"idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}\n' > Sources/Assets.xcassets/AppIcon.appiconset/Contents.json && xcodegen generate)`,
    "(cd {{app}} && xcodebuild build -project {{app}}.xcodeproj -scheme {{app}} -destination 'generic/platform=iOS Simulator' -derivedDataPath build)",
    "(cd {{app}} && xcodebuild test -project {{app}}.xcodeproj -scheme {{app}} -destination 'platform=iOS Simulator,name=iPhone 17' -derivedDataPath build)",
    "(cd {{app}} && xcrun simctl bootstatus 'iPhone 17' -b && xcrun simctl install 'iPhone 17' build/Build/Products/Debug-iphonesimulator/{{app}}.app && xcrun simctl launch 'iPhone 17' com.example.{{app}})",
  ]);
});

test('TypeScript Next.js Node supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/typescript-next-node.json');
  const point = data.starting_points.find(startingPoint => startingPoint.name === 'create-next-app');
  assert.deepEqual(point.commands, [
    'npx --yes create-next-app@latest {{app}} --ts --eslint --app --src-dir --use-npm --disable-git --no-agents-md --no-agent-feedback --yes',
    '(cd {{app}} && npm install --save-dev typescript@6.0 @types/node@latest tailwindcss@latest @tailwindcss/turbopack@latest)',
    '(cd {{app}} && npm run build)',
    '(cd {{app}} && npm run lint)',
    `(cd {{app}} && node --input-type=module -e "import http from 'node:http'; import next from 'next'; const app = next({ dev: false, hostname: '127.0.0.1' }); await app.prepare(); const handle = app.getRequestHandler(); const s = http.createServer((req, res) => handle(req, res)); await new Promise(resolve => s.listen(0, '127.0.0.1', resolve)); try { const r = await fetch('http://127.0.0.1:' + s.address().port + '/', { redirect: 'manual' }); const b = await r.text(); if (r.status !== 200 || !b) throw new Error('unexpected response ' + r.status); } finally { await new Promise(resolve => s.close(resolve)); await app.close(); }")`,
  ]);
});

test('Laravel Livewire supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/laravel-livewire-postgresql.json');
  const point = data.starting_points.find(startingPoint => startingPoint.name === 'Laravel installer with Livewire starter kit');
  assert.deepEqual(point.commands, [
    'composer global require laravel/installer',
    'laravel new {{app}} --livewire --database=pgsql --pest --no-boost --no-interaction',
    '(cd {{app}} && npm install && npm run build)',
    '(cd {{app}} && php artisan test)',
    `(cd {{app}} && node --input-type=module -e "import { spawn } from 'node:child_process'; const p = spawn('php', ['artisan', 'serve', '--host=127.0.0.1', '--port=8000', '--no-reload'], { detached: true, stdio: 'ignore' }); let err; p.on('error', e => { err = e; }); try { let ok = false; for (let i = 0; i < 30 && !err && p.exitCode === null; i++) { try { const r = await fetch('http://127.0.0.1:8000/', { redirect: 'manual' }); const b = await r.text(); if (r.status === 200 && b) { ok = true; break; } } catch {} await new Promise(r => setTimeout(r, 1000)); } if (!ok) throw err ?? new Error('server did not return HTTP 200'); } finally { if (p.pid) { try { process.kill(-p.pid, 'SIGTERM'); } catch {} if (p.exitCode === null && p.signalCode === null) await new Promise(r => p.once('exit', r)); } }")`,
  ]);
});

test('Expo React Native supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/expo-react-native.json');
  const point = data.starting_points.find(startingPoint => startingPoint.name === 'Official create-expo-app default template');
  assert.deepEqual(point.commands, [
    'npx create-expo-app@latest {{app}} --template default@sdk-58 --yes --no-agents-md --no-install',
    '(cd {{app}} && npm install && npx expo export --platform ios)',
    '(cd {{app}} && npx expo-doctor)',
    `(cd {{app}} && node --input-type=module -e "import { spawn } from 'node:child_process'; const p = spawn(process.execPath, ['./node_modules/expo/bin/cli', 'start', '--localhost', '--port', '8081'], { detached: true, stdio: 'ignore', env: { ...process.env, CI: '1' } }); let err; p.on('error', e => { err = e; }); try { let ok = false; for (let i = 0; i < 30 && !err && p.exitCode === null; i++) { try { const r = await fetch('http://127.0.0.1:8081/status', { redirect: 'manual' }); const b = await r.text(); if (r.status === 200 && b) { ok = true; break; } } catch {} await new Promise(r => setTimeout(r, 1000)); } if (!ok) throw err ?? new Error('server did not return HTTP 200'); } finally { if (p.pid) { try { process.kill(-p.pid, 'SIGTERM'); } catch {} if (p.exitCode === null && p.signalCode === null) await new Promise(r => p.once('exit', r)); } }")`,
  ]);
});

test('TypeScript React Vite supplies create, build, test and run commands', () => {
  const data = readJson('menu/generators/typescript-react-vite-browser.json');
  const point = data.starting_points.find(startingPoint => startingPoint.name === 'create-vite React TypeScript template');
  assert.deepEqual(point.commands, [
    'npm create vite@latest {{app}} -- --template react-ts --no-interactive --no-immediate',
    '(cd {{app}} && npm install && npm install --save-dev typescript@latest && npm run build)',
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
