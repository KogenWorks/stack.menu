import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const INPUT_DIRS = ['content', 'menu', 'src', 'lib', 'functions', 'public', 'scripts'];
const INPUT_FILES = ['package.json', 'agent-site.json', 'astro.config.mjs', 'tailwind.config.mjs'];
const SKIP_NAMES = new Set(['__pycache__', '.DS_Store']);

function newestMtimeInDir(dirPath) {
  let newest = 0;
  if (!fs.existsSync(dirPath)) return newest;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (SKIP_NAMES.has(entry.name)) continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      const sub = newestMtimeInDir(full);
      if (sub > newest) newest = sub;
    } else if (entry.isFile()) {
      const mtime = fs.statSync(full).mtimeMs;
      if (mtime > newest) newest = mtime;
    }
  }
  return newest;
}

function needsBuild(rootDir) {
  const indexPath = path.join(rootDir, 'dist', 'index.html');
  const digestPath = path.join(rootDir, '.generated', 'build-digest.json');
  if (!fs.existsSync(indexPath) || !fs.existsSync(digestPath)) return true;
  const digestMtime = fs.statSync(digestPath).mtimeMs;
  for (const file of INPUT_FILES) {
    const full = path.join(rootDir, file);
    if (fs.existsSync(full) && fs.statSync(full).mtimeMs > digestMtime) return true;
  }
  for (const dir of INPUT_DIRS) {
    if (newestMtimeInDir(path.join(rootDir, dir)) > digestMtime) return true;
  }
  return false;
}

export function ensureBuild(rootDir = process.cwd()) {
  const indexPath = path.join(rootDir, 'dist', 'index.html');
  const digestPath = path.join(rootDir, '.generated', 'build-digest.json');
  if (!needsBuild(rootDir)) return { rebuilt: false };
  execFileSync('npm', ['run', 'build'], { cwd: rootDir, stdio: 'inherit' });
  if (!fs.existsSync(indexPath) || !fs.existsSync(digestPath)) {
    throw new Error('Build completed without producing dist/index.html and .generated/build-digest.json');
  }
  return { rebuilt: true };
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  ensureBuild(process.cwd());
}
