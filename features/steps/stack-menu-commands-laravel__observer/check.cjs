const fs = require('node:fs');

function check(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const commands = data.starting_points[0].commands;
  if (!Array.isArray(commands) || !commands.length || commands.some(c => typeof c !== 'string')) throw Error('missing command strings');
  const text = commands.join('\n');
  if (!/laravel\s+new\s+\{\{app\}\}/.test(text) || !/--livewire\b/.test(text) || !/--database(?:=|\s+)pgsql\b/.test(text)) throw Error('missing Livewire PostgreSQL creation');
  if (!/npm\s+(?:run\s+)?build\b/.test(text)) throw Error('missing asset build');
  if (!/(?:php\s+artisan\s+test|composer\s+(?:run\s+)?test)\b/.test(text)) throw Error('missing tests');
  if (!/(?:composer\s+(?:run\s+)?dev|php\s+artisan\s+serve)\b/.test(text)) throw Error('missing run');
  if ([...text.matchAll(/\{\{.*?\}\}/gs)].some(([p]) => p !== '{{app}}')) throw Error('unsupported placeholder');
}
try { check(process.argv[2]); console.log('commands accepted'); }
catch (error) { console.error(error.message); process.exitCode = 1; }
