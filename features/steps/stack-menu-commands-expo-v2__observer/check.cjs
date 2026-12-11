const fs = require('node:fs');

function check(file, mode = 'all') {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const groups = data.starting_points.filter(p => Array.isArray(p.commands) && p.commands.length);
  if (!groups.length) throw Error('missing command strings');
  const commands = groups.flatMap(p => p.commands);
  if (commands.some(c => typeof c !== 'string')) throw Error('non-string command');
  if (commands.length !== 4) throw Error('expected create, build, test and run commands');
  const [create, build, test, run] = commands;
  const text = commands.join('\n');
  if (mode === 'all' || mode === 'create') {
    if (!/^npx\s+create-expo-app@latest\s+\{\{app\}\}\s[^\n]*--yes\b/.test(create)) throw Error('missing non-interactive Expo creation');
    if (!/--template\s+default@sdk-58\b/.test(create) || !/--no-agents-md\b/.test(create) || !/--no-install\b/.test(create)) throw Error('wrong Expo creation flags');
  }
  if (mode === 'all' || mode === 'build') {
    if (!/\bnpm\s+install\s+&&\s+npx\s+expo\s+export\b/.test(build)) throw Error('missing install and export build');
  }
  if (mode === 'all' || mode === 'test') {
    if (!/\bnpx\s+expo-doctor\b/.test(test)) throw Error('missing Expo Doctor verification');
  }
  if (mode === 'all' || mode === 'run') {
    if (!/\bnpx\s+expo\s+start\b/.test(run)) throw Error('missing Expo start run');
  }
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
