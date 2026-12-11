const fs = require('node:fs');

function check(file, mode = 'all') {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const commands = data.starting_points[0].commands;
  if (!Array.isArray(commands) || !commands.length) throw Error('missing command strings');
  if (commands.some(c => typeof c !== 'string')) throw Error('non-string command');
  const text = commands.join('\n');
  const has = (pattern, message) => { if (!pattern.test(text)) throw Error(message); };
  if (mode === 'all' || mode === 'create') has(/^uvx\s+fastapi-new\s+\{\{app\}\}$/m, 'missing fastapi-new project creation');
  if (mode === 'all' || mode === 'build') has(/\buv\s+sync\s+--locked\b/, 'missing locked dependency sync');
  if (mode === 'all' || mode === 'test') has(/\buv\s+run\s+python\s+-c\b[^\n]*\bTestClient\b[^\n]*\bassert\b/, 'missing application request test');
  if (mode === 'all' || mode === 'run') has(/\buv\s+run\s+fastapi\s+dev\s+--host\s+127\.0\.0\.1\b/, 'missing loopback development server');
  if (mode === 'all' || mode === 'placeholder') {
    if (!text.includes('{{app}}') || [...text.matchAll(/\{\{.*?\}\}/gs)].some(([p]) => p !== '{{app}}')) throw Error('unsupported placeholder');
  }
  if (mode === 'all' || mode === 'noninteractive') {
    if (/\b(?:read|select)\b/.test(text)) throw Error('interactive command');
    for (const command of commands.slice(1)) if (!/\bcd\s+["']?\{\{app\}\}/.test(command)) throw Error('command does not target generated project');
  }
}
try { check(process.argv[2], process.argv[3]); console.log('commands accepted'); }
catch (error) { console.error(error.message); process.exitCode = 1; }
