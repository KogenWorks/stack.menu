const fs = require('node:fs');

function check(file, mode = 'all') {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const groups = data.starting_points.filter(p => Array.isArray(p.commands) && p.commands.length);
  if (!groups.length) throw Error('missing command strings');
  const commands = groups.flatMap(p => p.commands);
  if (commands.some(c => typeof c !== 'string')) throw Error('non-string command');
  const text = commands.join('\n');
  const has = (pattern, message) => { if (!pattern.test(text)) throw Error(message); };
  if (mode === 'all' || mode === 'create') {
    has(/\brails\s+new\s+\{\{app\}\}[^\n]*--database(?:=|\s+)postgresql\b/, 'missing PostgreSQL Rails creation');
    if (/\brails\s+new\b[^\n]*--(?:api|force|skip-hotwire|skip-javascript)\b/.test(text)) throw Error('wrong application shape');
  }
  if (mode === 'all' || mode === 'build') has(/\bbundle\s+install\b[^\n]*\bbin\/rails\s+db:prepare\b/, 'missing dependency and database build');
  if (mode === 'all' || mode === 'test') has(/\bbin\/rails\s+test\b/, 'missing tests');
  if (mode === 'all' || mode === 'run') has(/\bbin\/rails\s+server\b/, 'missing run');
  if (mode === 'all' || mode === 'placeholder') {
    if (!text.includes('{{app}}') || [...text.matchAll(/\{\{.*?\}\}/gs)].some(([p]) => p !== '{{app}}')) throw Error('unsupported placeholder');
  }
  if (mode === 'all' || mode === 'noninteractive') {
    if (/\b(?:read|select)\b/.test(text)) throw Error('interactive command');
    const createIndex = commands.findIndex(c => /\brails\s+new\b/.test(c));
    for (const command of commands.slice(createIndex >= 0 ? createIndex + 1 : 1)) if (!/\bcd\s+["']?\{\{app\}\}/.test(command)) throw Error('command does not target generated project');
  }
}
try { check(process.argv[2], process.argv[3]); console.log('commands accepted'); }
catch (error) { console.error(error.message); process.exitCode = 1; }
