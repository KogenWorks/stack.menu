import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const require = createRequire(import.meta.url);
const {Given, Then, setDefaultTimeout} = require('@cucumber/cucumber');
setDefaultTimeout(115000);

const P = 'defaults-are-self-hostable: ';
const root = process.cwd();
const SPONSORS_HTML = 'dist/sponsors/index.html';
const SPONSORS_COPIES = ['dist/sponsors.md', 'dist/agent-content/sponsors.md'];
const sha = data => createHash('sha256').update(data).digest('hex');

let copy = null;
function builtCopy() {
  if (copy) return copy;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'self-hostable-'));
  process.on('exit', () => fs.rmSync(dir, {recursive: true, force: true}));
  const skip = new Set(['node_modules', 'dist', '.generated', '.git', '.kogen', '.astro', '.wrangler']);
  for (const entry of fs.readdirSync(root)) {
    if (!skip.has(entry)) fs.cpSync(path.join(root, entry), path.join(dir, entry), {recursive: true});
  }
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'));
  const result = spawnSync('npm', ['run', 'build'], {cwd: dir, encoding: 'utf8', timeout: 90000, env: {...process.env, ASTRO_TELEMETRY_DISABLED: '1'}});
  assert.equal(result.status, 0, `${P}npm run build failed:\n${(result.stdout + result.stderr).slice(-3000)}`);
  copy = dir;
  return dir;
}
const read = file => {
  const full = path.join(builtCopy(), file);
  assert.ok(fs.existsSync(full), `${P}${file} does not exist in the built copy`);
  return fs.readFileSync(full, 'utf8');
};
const walk = (dir, out = []) => {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (entry.name !== '__pycache__') walk(full, out); }
    else if (entry.name !== '.DS_Store') out.push(full);
  }
  return out;
};
// One "digest  path" line per file, so a mismatch can be traced to its file.
const manifest = (base, files) => files.map(file => path.relative(base, file).split(path.sep).join('/')).sort()
  .map(name => `${sha(fs.readFileSync(path.join(base, name)))}  ${name}`).join('\n');

const squash = text => text.replace(/\s+/g, ' ').trim();
const plainMarkdown = md => squash(md.replace(/\*\*/g, ''));
const ENTITIES = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' '};
const decode = text => text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
  if (entity[0] === '#') return String.fromCodePoint(entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10));
  return ENTITIES[entity.toLowerCase()] ?? match;
});
const plainHtml = html => squash(decode(html.replace(/<\/?(strong|em|b|i|a|span|code)\b[^>]*>/g, '').replace(/<[^>]+>/g, ' ')));
const mainOf = file => {
  const main = /<main\b[^>]*>([\s\S]*?)<\/main>/.exec(read(file));
  assert.ok(main, `${P}${file} has no main element`);
  return main[1];
};
// The text left once the policy sentences, and a list marker before one, are taken out.
const withoutSentences = (text, sentences) => squash(sentences.reduce((rest, sentence) => rest.replaceAll(`- ${sentence}`, ' ').replaceAll(sentence, ' '), text));

// A level-two Markdown section, from its heading to the next level-two heading.
function markdownSection(file, title) {
  const parts = read(file).split(/^## /m).filter(part => part.split('\n')[0].trim() === title);
  assert.equal(parts.length, 1, `${P}${file} has ${parts.length} sections headed "${title}"`);
  return plainMarkdown(parts[0].slice(parts[0].indexOf('\n')).split(/^---$/m)[0]);
}
const holdsAll = (text, sentences, where) => {
  const missing = sentences.filter(sentence => !text.includes(sentence));
  assert.deepEqual(missing, [], `${P}${where} lacks policy sentences`);
};

Given(P + 'a fresh production build of the site', function () { builtCopy(); });

Given(P + 'the policy sentences', function (table) {
  this.sentences = table.raw().map(([sentence]) => sentence);
});

// ---- Sponsors page
Then(P + 'the sponsors page shows each policy sentence under the heading {string} and not in the visitor protections paragraph', function (title) {
  const main = mainOf(SPONSORS_HTML);
  const sections = main.split(/<h2\b[^>]*>/).filter(part => plainHtml(part.split('</h2>')[0]) === title);
  assert.equal(sections.length, 1, `${P}${SPONSORS_HTML} has ${sections.length} headings "${title}"`);
  holdsAll(plainHtml(sections[0].slice(sections[0].indexOf('</h2>'))), this.sentences, `${SPONSORS_HTML} under "${title}"`);
  const protections = [...main.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map(m => plainHtml(m[1])).filter(text => text.startsWith('Visitor protections'));
  assert.equal(protections.length, 1, `${P}expected one visitor protections paragraph, found ${protections.length}`);
  assert.deepEqual(this.sentences.filter(sentence => protections[0].includes(sentence)), [], `${P}policy sentences are in the visitor protections paragraph`);
});

Then(P + 'each Markdown copy of the sponsors page shows each policy sentence under the heading {string}', function (title) {
  for (const file of SPONSORS_COPIES) holdsAll(markdownSection(file, title), this.sentences, `${file} under "${title}"`);
});

Then(P + 'the sponsors page and its Markdown copies still say {string}', function (sentence) {
  assert.ok(plainHtml(mainOf(SPONSORS_HTML)).includes(sentence), `${P}${SPONSORS_HTML} no longer says: ${sentence}`);
  for (const file of SPONSORS_COPIES) assert.ok(plainMarkdown(read(file)).includes(sentence), `${P}${file} no longer says: ${sentence}`);
});

Then(P + 'apart from the policy sentences the sponsors page text, links and media read as before, with digest {string}', function (digest) {
  const main = mainOf(SPONSORS_HTML);
  const targets = [...main.matchAll(/\s(?:href|src|poster)="([^"]*)"/g)].map(m => m[1]);
  const rest = withoutSentences(plainHtml(main), this.sentences);
  assert.equal(sha([rest, ...targets].join('\n')), digest, `${P}${SPONSORS_HTML} differs from the unchanged page by more than the policy sentences; it now reads: ${rest} [${targets.join(' ')}]`);
});

Then(P + 'apart from the policy sentences each Markdown copy of the sponsors page reads as before, with digest {string}', function (digest) {
  for (const file of SPONSORS_COPIES) {
    const rest = withoutSentences(plainMarkdown(read(file)), this.sentences);
    assert.equal(sha(rest), digest, `${P}${file} differs from the unchanged copy by more than the policy sentences; it now reads: ${rest}`);
  }
});

// ---- Agent index and full bundle
const agentFiles = ['dist/llms.txt', 'dist/llms-full.txt'];

Then(P + 'the agent index and the full text bundle each contain every policy sentence in the section {string}', function (title) {
  this.sectionTitle = title;
  for (const file of agentFiles) holdsAll(markdownSection(file, title), this.sentences, `${file} section "${title}"`);
});

Then(P + 'each of those sections still says {string}', function (sentence) {
  for (const file of agentFiles) assert.ok(markdownSection(file, this.sectionTitle).includes(sentence), `${P}${file} no longer says: ${sentence}`);
});

Then(P + 'apart from the policy sentences each of those sections reads as before, with digest {string}', function (digest) {
  for (const file of agentFiles) {
    const rest = withoutSentences(markdownSection(file, this.sectionTitle), this.sentences);
    assert.equal(sha(rest), digest, `${P}${file} section "${this.sectionTitle}" differs from the unchanged one by more than the policy sentences; it now reads: ${rest}`);
  }
});

Then(P + 'the agent index and the full text bundle still say {string}', function (sentence) {
  for (const file of agentFiles) assert.ok(plainMarkdown(read(file)).includes(sentence), `${P}${file} no longer says: ${sentence}`);
});

// ---- Maintainer rule and unchanged picks
Then(P + 'the maintainer documentation {string} states in one paragraph that a managed service never becomes a default through payment, with the label {string}', function (file, label) {
  const paragraphs = fs.readFileSync(path.join(root, file), 'utf8').split(/\n\s*\n/).map(plainMarkdown);
  const rule = paragraphs.find(text => text.includes(label) && /managed service/i.test(text) && /\bnever\b/i.test(text) && /\bdefault/i.test(text) && /\b(pay|pays|paid|payment|paying)\b/i.test(text));
  assert.ok(rule, `${P}${file} has no paragraph with the label "${label}" saying a managed service never becomes a default through payment`);
});

Then(P + 'the published JSON files are byte-identical to those of the unchanged tree, with manifest digest {string}', function (digest) {
  const dist = path.join(builtCopy(), 'dist');
  const lines = manifest(dist, walk(dist).filter(file => file.endsWith('.json')));
  assert.equal(sha(lines), digest, `${P}the published JSON files differ from the unchanged build:\n${lines}`);
});

Then(P + 'no default tool or primary profile in the published JSON names {string}', function (sponsor) {
  const dist = path.join(builtCopy(), 'dist');
  const picks = [];
  const collect = value => {
    if (!value || typeof value !== 'object') return;
    for (const [key, item] of Object.entries(value)) {
      if (key === 'default' || key === 'primary') picks.push(JSON.stringify(item));
      collect(item);
    }
  };
  walk(dist).filter(file => file.endsWith('.json')).forEach(file => collect(JSON.parse(fs.readFileSync(file, 'utf8'))));
  assert.ok(picks.length > 0, `${P}found no default or primary entries in the published JSON`);
  assert.deepEqual(picks.filter(pick => pick.toLowerCase().includes(sponsor.toLowerCase())), [], `${P}a default or primary profile names ${sponsor}`);
});

Then(P + 'the files under {string} other than {string} are unchanged, with manifest digest {string}', function (folder, except, digest) {
  const files = walk(path.join(root, folder)).filter(file => file !== path.join(root, except));
  const lines = manifest(root, files);
  assert.equal(sha(lines), digest, `${P}files under ${folder} changed:\n${lines}`);
});

Then(P + 'these sponsor placements in the build are unchanged', function (table) {
  for (const {file, sha256} of table.hashes()) {
    const content = file.endsWith('.html') ? mainOf(file) : read(file);
    assert.equal(sha(content), sha256, `${P}${file} differs from the unchanged build`);
  }
});
