const fs = require('node:fs');

function check(file, mode = 'all') {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const groups = data.starting_points.filter(p => Array.isArray(p.commands) && p.commands.length);
  if (!groups.length) throw Error('missing command strings');
  const commands = groups.flatMap(p => p.commands);
  if (commands.some(c => typeof c !== 'string')) throw Error('non-string command');
  const text = commands.join('\n');
  const has = (pattern, message) => { if (!pattern.test(text)) throw Error(message); };
  if (mode === 'all' || mode === 'create') has(/\bcreate-next-app@latest\s+\{\{app\}\}\s+(?=[^\n]*--ts\b)(?=[^\n]*--yes\b)/, 'missing Next.js TypeScript project creation');
  if (mode === 'all' || mode === 'build') has(/\bnpm\s+run\s+build\b/, 'missing build');
  if (mode === 'all' || mode === 'test') has(/\bnpm\s+run\s+lint\b/, 'missing lint check');
  if (mode === 'all' || mode === 'run') has(/\bnpm\s+run\s+dev\b/, 'missing dev server run');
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
