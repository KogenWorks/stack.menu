"""Enter the preview context manager of the agent check against a stub node executable and print the outcome as JSON."""
import importlib.util
import json
import os
import stat
import sys
import tempfile
import time
from pathlib import Path

root = Path(sys.argv[1])
mode = sys.argv[2]
real_node = sys.argv[3]

STUB = r"""
const http = require('node:http');
const fs = require('node:fs');
const mode = process.env.STUB_MODE;
const log = line => fs.appendFileSync(process.env.STUB_LOG, line + '\n');
if (mode === 'exit') process.exit(3);
const port = Number(process.env.STACK_MENU_PORT);
let first = true;
const server = http.createServer((req, res) => {
  log('served ' + req.url);
  res.writeHead(200, {'Content-Type': 'text/plain'});
  res.end('# Stack Menu\n');
});
server.on('connection', socket => {
  if (mode === 'drop' && first) {
    first = false;
    log('dropped');
    socket.destroy();
  }
});
const listen = () => server.listen(port, '127.0.0.1');
if (mode === 'slow') setTimeout(listen, 15000); else listen();
"""

work = Path(tempfile.mkdtemp(prefix="preview-stub-"))
(work / "stub.js").write_text(STUB)
node = work / "node"
node.write_text(f'#!/bin/sh\nexec "{real_node}" "{work / "stub.js"}"\n')
node.chmod(node.stat().st_mode | stat.S_IXUSR)
log = work / "log.txt"
log.write_text("")
os.environ["PATH"] = f"{work}{os.pathsep}{os.environ['PATH']}"
os.environ["STUB_MODE"] = mode
os.environ["STUB_LOG"] = str(log)

spec = importlib.util.spec_from_file_location("gate", root / "scripts" / "check-agent-recommendations.py")
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)

outcome = {}
started = time.monotonic()
try:
    with gate.preview() as origin:
        outcome["origin"] = origin
        outcome["entered"] = round(time.monotonic() - started, 2)
except BaseException as error:
    outcome["raised"] = type(error).__name__
    outcome["message"] = str(error)
outcome["elapsed"] = round(time.monotonic() - started, 2)
outcome["log"] = log.read_text().splitlines()
print(json.dumps(outcome))
