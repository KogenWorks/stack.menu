const fs = require('node:fs');

function check(file, mode = 'all') {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const commands = data.starting_points[0].commands;
  if (!Array.isArray(commands) || !commands.length) throw Error('missing command strings');
  if (commands.some(c => typeof c !== 'string')) throw Error('non-string command');
  if (commands.length !== 4) throw Error('expected create, build, test and run commands only');
  const [create, build, test, run] = commands;
  const text = commands.join('\n');
  const modes = {
    create() {
      if (!/\{\{app\}\}/.test(create) || !/\bgo\s+mod\s+init\b/.test(create) || !/net\/http/.test(create) || !/ListenAndServe/.test(create)) throw Error('missing Go HTTP service creation');
    },
    build() { if (!/\bgo\s+build\b/.test(build)) throw Error('missing build'); },
    test() { if (!/\bgo\s+test\b/.test(test)) throw Error('missing test'); },
    run() { if (!/\bgo\s+run\b/.test(run)) throw Error('missing run'); },
    placeholder() {
      if (!text.includes('{{app}}') || [...text.matchAll(/\{\{.*?\}\}/gs)].some(([p]) => p !== '{{app}}')) throw Error('unsupported placeholder');
    },
    noninteractive() { if (/\b(?:read|select)\b/.test(text)) throw Error('interactive command'); },
    directory() {
      for (const command of [build, test, run]) if (!/^\(cd \{\{app\}\} && /.test(command)) throw Error('command does not target generated project');
    },
  };
  const workflow = ['create', 'build', 'test', 'run', 'placeholder', 'noninteractive'];
  const selected = mode === 'workflow' ? workflow : mode === 'all' ? [...workflow, 'directory'] : [mode];
  for (const name of selected) {
    if (!modes[name]) throw Error(`unknown mode ${name}`);
    modes[name]();
  }
}
try { check(process.argv[2], process.argv[3]); console.log('commands accepted'); }
catch (error) { console.error(error.message); process.exitCode = 1; }
