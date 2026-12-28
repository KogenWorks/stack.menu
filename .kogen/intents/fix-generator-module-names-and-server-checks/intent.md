# Fix generator module names and server checks

Slug: fix-generator-module-names-and-server-checks
Model: not applicable — the request is the whole contract
Acceptance:

## Feasibility

- none

## Source comparison

- addressed: the request below is the whole contract, quoted unchanged.

## Request

### fix-generator-module-names-and-server-checks

### Problem

Generator records under `menu/generators/` leave two defects for callers of the published generator JSON files:

1. `menu/generators/go-service.json` and `menu/generators/go-cli.json` hardcode `go mod init example.com/project` in the first command of the first starting point instead of deriving the module path from the app placeholder. Every generated Go service or CLI starts with module `example.com/project`.
2. Five server-oriented generator records launch a long-running development server as their final command without declaring `run_ready` or a bounded one-shot smoke check: `menu/generators/astro-content.json` (`npm run dev -- --host 127.0.0.1`), `menu/generators/typescript-next-node.json` (`npm run dev -- --hostname 127.0.0.1`), `menu/generators/rails-hotwire-postgresql.json` (`bin/rails server` in both starting points), `menu/generators/laravel-livewire-postgresql.json` (`composer run dev`), and `menu/generators/expo-react-native.json` (`npx expo start --localhost`). Unlike `python-django.json` and `typescript-react-vite-browser.json` (one-shot checks) or `go-service.json` and `python-fastapi.json` (which declare `run_ready`), running these command lists as published blocks indefinitely.

### Need

Update the generator source records under `menu/generators/` so that:

- `menu/generators/go-service.json` and `menu/generators/go-cli.json` use `go mod init {{app}}` in the first command of the first starting point instead of `go mod init example.com/project`.
- Each of the five long-running server starting points (`astro-content.json`, `typescript-next-node.json`, `rails-hotwire-postgresql.json` starting points 1 and 2, `laravel-livewire-postgresql.json`, and `expo-react-native.json`) replaces its unbounded server command with a bounded one-shot loopback HTTP 200 smoke check that stops the server cleanly (matching the pattern in `python-django.json` and `typescript-react-vite-browser.json`).
- Update the pinned command assertions in `tests/scenarios/10-generator-commands.test.js` for the changed records.
- `dist/` is gitignored build output: commit nothing under it; `npm run build` and `npm run check` stay green.

Unchanged: all other generator records, the single-placeholder rule, prose guidance outside the changed command strings, and all existing checks. Earlier Intents are history; all unit and scenario checks stay green.

### Acceptance

Each runs from the repository root, fails on main, and passes after. `npm run check` and `sh spec/check.sh` stay green.

1. `go-service.json` and `go-cli.json` initialize the Go module from `go mod init {{app}}` instead of `example.com/project` in `menu/generators/`:

```sh
node -e 'const fs=require("fs"); for (const p of ["menu/generators/go-service.json","menu/generators/go-cli.json"]) { const d=JSON.parse(fs.readFileSync(p,"utf8")); const cmd=d.starting_points[0].commands[0]; if (!cmd.includes("go mod init {{app}}") || cmd.includes("example.com/project")) process.exit(1); }'
```

2. None of the five server-oriented generator records ends with an unbounded server launch:

```sh
node -e 'const fs=require("fs"); const unbounded=/npm run dev|bin\/rails server|composer run dev|expo start/; for (const id of ["astro-content","typescript-next-node","rails-hotwire-postgresql","laravel-livewire-postgresql","expo-react-native"]) { const d=JSON.parse(fs.readFileSync(`menu/generators/${id}.json`,"utf8")); for (const sp of d.starting_points) { if (!Array.isArray(sp.commands) || sp.commands.length===0) continue; const last=sp.commands[sp.commands.length-1]; if (unbounded.test(last)) process.exit(1); } }'
```
