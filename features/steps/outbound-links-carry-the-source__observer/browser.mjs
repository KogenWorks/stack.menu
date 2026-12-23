// Drives headless Chrome over the DevTools protocol against the local preview. No network, no dependency.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';

const P = 'outbound-links-carry-the-source: ';
const MAC = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CAPTURE = `
  window.__copied = [];
  window.__files = [];
  Object.defineProperty(navigator, 'clipboard', {value: {writeText: text => { window.__copied.push(text); return Promise.resolve(); }}});
  const create = URL.createObjectURL.bind(URL);
  URL.createObjectURL = blob => { window.__files.push(blob); return create(blob); };
`;

function chromePath() {
  const names = ['google-chrome', 'chromium', 'chromium-browser'];
  const found = [MAC, ...process.env.PATH.split(path.delimiter).flatMap(dir => names.map(name => path.join(dir, name)))].find(file => fs.existsSync(file));
  assert.ok(found, `${P}no Chrome or Chromium executable was found`);
  return found;
}

export async function browse(journey) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'outbound-chrome-'));
  const chrome = spawn(chromePath(), ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
  {stdio: ['ignore', 'ignore', 'pipe']});
  const timer = setTimeout(() => chrome.kill('SIGKILL'), 80000);
  try {
    const port = await new Promise((resolve, reject) => {
      let log = '';
      chrome.stderr.on('data', data => {
        log += data;
        const match = /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(log);
        if (match) resolve(Number(match[1]));
      });
      chrome.on('error', reject);
      chrome.on('exit', code => reject(new Error(`${P}Chrome exited with code ${code}: ${log.slice(-500)}`)));
    });
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {method: 'PUT'})).json();
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error(`${P}no DevTools connection`)); });
    let next = 0;
    const pending = new Map();
    socket.onmessage = event => {
      const message = JSON.parse(event.data);
      const call = pending.get(message.id);
      if (!call) return;
      pending.delete(message.id);
      if (message.error) call.reject(new Error(JSON.stringify(message.error)));
      else call.resolve(message.result);
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      pending.set(++next, {resolve, reject});
      socket.send(JSON.stringify({id: next, method, params}));
    });
    const run = async expression => {
      const reply = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
      assert.ok(!reply.exceptionDetails, `${P}${expression} failed: ${reply.exceptionDetails?.exception?.description}`);
      return reply.result.value;
    };
    const wait = async (condition, label) => {
      const deadline = Date.now() + 10000;
      for (;;) {
        // A navigation can discard the page between two polls; that poll counts as not ready.
        const ready = await run(`Boolean(${condition})`).catch(() => false);
        if (ready) return;
        assert.ok(Date.now() < deadline, `${P}the browser never showed ${label}`);
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    };
    const click = async selector => {
      await wait(`document.querySelector(${JSON.stringify(selector)})`, selector);
      await run(`document.querySelector(${JSON.stringify(selector)}).click()`);
    };
    await send('Page.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', {source: CAPTURE});
    await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 900, deviceScaleFactor: 1, mobile: false});
    const open = url => send('Page.navigate', {url});
    try {
      return await journey({open, run, wait, click});
    } finally {
      socket.close();
    }
  } finally {
    clearTimeout(timer);
    const gone = new Promise(resolve => (chrome.exitCode !== null || chrome.signalCode !== null ? resolve() : chrome.once('exit', resolve)));
    chrome.kill('SIGKILL');
    await gone;
    fs.rmSync(profile, {recursive: true, force: true, maxRetries: 5, retryDelay: 200});
  }
}
