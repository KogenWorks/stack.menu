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
    has(/android\s+create\b[^\n]*--name(?:=|\s+)[^\n]*\{\{app\}\}[^\n]*--output(?:=|\s+)[^\n]*\{\{app\}\}/, 'missing Compose creation');
    if (/android\s+create\b[^\n]*--force\b/.test(text)) throw Error('unsafe create');
  }
  if (mode === 'all' || mode === 'build') has(/(?:\.\/gradlew|android\s+build)\b[^\n]*assemble/i, 'missing debug build');
  if (mode === 'all' || mode === 'test') has(/(?:\.\/gradlew|android\s+build)\b[^\n]*testDebugUnitTest/i, 'missing unit test');
  if (mode === 'all' || mode === 'run') has(/android\s+run\b[^\n]*:app\b/, 'missing deploy and launch');
  if (mode === 'all' || mode === 'placeholder') {
    if (!text.includes('{{app}}') || [...text.matchAll(/\{\{.*?\}\}/gs)].some(([p]) => p !== '{{app}}')) throw Error('unsupported placeholder');
  }
  if (mode === 'all' || mode === 'noninteractive') {
    if (/\b(?:read|select)\b|\b(?:gradle\s+init)\b/.test(text)) throw Error('interactive or wrong project generator');
    for (const command of commands.slice(1)) if (!/\bcd\s+["']?\{\{app\}\}/.test(command)) throw Error('command does not target generated project');
  }
}
try { check(process.argv[2], process.argv[3]); console.log('commands accepted'); }
catch (error) { console.error(error.message); process.exitCode = 1; }
