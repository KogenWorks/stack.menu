const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.on('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

async function check(file) {
  const point = JSON.parse(fs.readFileSync(file, 'utf8')).starting_points[0];
  const ready = point.run_ready;
  if (!ready) throw Error('starting_points[0] has no run_ready');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'go-service-ready-'));
  const env = { ...process.env, GOTOOLCHAIN: 'local' };
  let child = null;
  try {
    const created = spawnSync('sh', ['-c', point.commands[0].replaceAll('{{app}}', 'project')], { cwd: dir, env, encoding: 'utf8' });
    if (created.status !== 0) throw Error(`create command failed: ${created.stdout}${created.stderr}`);
    const app = path.join(dir, 'project');
    const source = fs.readFileSync(path.join(app, 'main.go'), 'utf8');
    const url = new URL(ready.url);
    const listen = `http.ListenAndServe("${url.host}", nil)`;
    if (!source.includes(listen)) throw Error(`generated service does not listen on ${url.host}`);
    const port = await freePort();
    fs.writeFileSync(path.join(app, 'main.go'), source.replace(listen, `http.ListenAndServe("127.0.0.1:${port}", nil)`));
    const built = spawnSync('go', ['build', '-o', 'server', '.'], { cwd: app, env, encoding: 'utf8' });
    if (built.status !== 0) throw Error(`generated service did not build: ${built.stdout}${built.stderr}`);
    let exited = false;
    child = spawn(path.join(app, 'server'), [], { cwd: app, env, stdio: 'ignore' });
    child.on('exit', () => { exited = true; });
    const target = new URL(ready.url);
    target.port = String(port);
    let response = null;
    while (!response) {
      if (exited) throw Error('generated service exited before answering');
      try { response = await fetch(target, { redirect: 'manual' }); } catch { await sleep(50); }
    }
    if (response.status !== 200) throw Error(`run_ready url answered HTTP ${response.status}, not 200`);
    const body = await response.text();
    if (body !== ready.body) throw Error(`response body ${JSON.stringify(body)} is not the declared body ${JSON.stringify(ready.body)}`);
  } finally {
    if (child && child.exitCode === null) {
      const closed = new Promise(resolve => child.on('exit', resolve));
      child.kill();
      await closed;
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

check(process.argv[2]).then(
  () => console.log('run_ready matches the generated service'),
  error => { console.error(error.message); process.exitCode = 1; },
);
