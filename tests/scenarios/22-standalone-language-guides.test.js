import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {root, readText} from './helpers.js';

function loadRegistry() {
  const out = execFileSync(
    'python3',
    [
      '-c',
      'import json, sys; sys.path.insert(0, "scripts"); import language_guides as lg; print(json.dumps([{"route": g["route"], "slug": lg.guide_slug(g), "title": g["title"], "summary": g["summary"], "maturity": g.get("maturity"), "production_ready": g.get("production_ready", True), "maturity_label": lg.guide_maturity_label(g)} for g in lg.LANGUAGE_GUIDES]))',
    ],
    {cwd: root, encoding: 'utf8'},
  );
  return JSON.parse(out);
}

function builtLanguageGuideSlugs(distDir) {
  const out = execFileSync(
    'python3',
    [
      '-c',
      'import json, pathlib, sys; sys.path.insert(0, "scripts"); import language_guides as lg; d = pathlib.Path(sys.argv[1]); slugs = sorted(p.parent.name for p in d.glob("*/index.html") if lg.extract_body_page_kind(p.read_text()) == "language-guide"); print(json.dumps(slugs))',
      distDir,
    ],
    {cwd: root, encoding: 'utf8'},
  );
  return JSON.parse(out);
}

function runValidator(distDir) {
  return execFileSync(
    'python3',
    [
      '-c',
      'import sys; sys.path.insert(0, "scripts"); import language_guides as lg; lg.validate_built_guides(sys.argv[1])',
      distDir,
    ],
    {cwd: root, encoding: 'utf8', stdio: 'pipe'},
  );
}

function markdownSections(text) {
  const parts = text.split(/(?=^## )/m);
  return parts
    .filter((chunk) => chunk.startsWith('## '))
    .map((chunk) => ({
      title: chunk.split('\n', 1)[0].trim(),
      text: chunk,
    }));
}

function extractSectionById(htmlText, sectionId) {
  const startPattern = new RegExp(`<section\\b[^>]*\\bid="${sectionId}"[^>]*>`, 'i');
  const startMatch = startPattern.exec(htmlText);
  assert.ok(startMatch, `missing <section id="${sectionId}">`);
  const tagPattern = /<section\b|<\/section>/gi;
  tagPattern.lastIndex = startMatch.index + startMatch[0].length;
  let depth = 1;
  let match;
  while ((match = tagPattern.exec(htmlText)) !== null) {
    depth += match[0].startsWith('</') ? -1 : 1;
    if (depth === 0) {
      return {
        start: startMatch.index,
        html: htmlText.slice(startMatch.index, match.index + match[0].length),
      };
    }
  }
  assert.fail(`unclosed <section id="${sectionId}">`);
}

function isOutsideDivById(htmlText, divId, targetIndex) {
  const divPos = htmlText.indexOf(`id="${divId}"`);
  assert.ok(divPos >= 0, `missing id="${divId}"`);
  if (targetIndex < divPos) return true;
  const slice = htmlText.slice(divPos, targetIndex);
  const tokens = slice.match(/<div\b|<\/div>/gi) || [];
  let depth = 1;
  for (const token of tokens) {
    depth += token.startsWith('</') ? -1 : 1;
    if (depth === 0) return true;
  }
  return false;
}

test('standalone language guides: registry, dist pages, library, homepage, llms.txt, llms-full.txt, and headers stay in sync', () => {
  const distDir = path.join(root, 'dist');
  const registry = loadRegistry();
  assert.ok(registry.length > 0, 'registry must contain at least one standalone guide');

  const registeredSlugs = registry.map((g) => g.slug).sort();
  const builtSlugs = builtLanguageGuideSlugs(distDir);
  assert.deepEqual(builtSlugs, registeredSlugs, 'built data-page="language-guide" pages must match registry');

  const libraryHtml = readText('dist/library/index.html');
  const librarySection = extractSectionById(libraryHtml, 'language-guides');
  assert.ok(
    isOutsideDivById(libraryHtml, 'stack-groups', librarySection.start),
    '<section id="language-guides"> must sit outside id="stack-groups"',
  );
  const sectionText = librarySection.html.replaceAll('&amp;', '&');
  assert.ok(sectionText.includes('Language & framework guides'));

  const libraryMd = readText('dist/library.md');
  const homeHtml = readText('dist/index.html');
  const homeLinkMatch = /<a\b[^>]*\bhref="\/library\/#language-guides"/.exec(homeHtml);
  assert.ok(homeLinkMatch, 'homepage must link to /library/#language-guides');
  assert.ok(
    isOutsideDivById(homeHtml, 'library', homeLinkMatch.index),
    'homepage link to /library/#language-guides must sit outside id="library"',
  );
  assert.ok(readText('dist/index.md').includes('(/library/#language-guides)'));

  const llmsSections = markdownSections(readText('dist/llms.txt'));
  const guideSections = llmsSections.filter((s) => s.title === '## Language stack guides');
  assert.equal(guideSections.length, 1, 'llms.txt must have exactly one ## Language stack guides section');
  const llmsGuidesText = guideSections[0].text;
  const llmsFullText = readText('dist/llms-full.txt');

  for (const guide of registry) {
    const routePattern = new RegExp(`<a\\b[^>]*\\bhref="/${guide.slug}/"`);
    assert.match(sectionText, routePattern, `library section missing link for ${guide.route}`);
    assert.ok(sectionText.includes(guide.summary), `library section missing summary for ${guide.route}`);
    if (guide.maturity_label) {
      assert.ok(sectionText.includes(guide.maturity_label), `library section missing maturity label for ${guide.route}`);
    }
    assert.ok(libraryMd.includes(`(${guide.route})`), `library.md missing link for ${guide.route}`);
    assert.ok(llmsGuidesText.includes(`(${guide.route})`), `llms.txt missing ${guide.route} in Language stack guides`);
    for (const section of llmsSections) {
      if (section.title === '## Language stack guides') continue;
      assert.ok(!section.text.includes(`(${guide.route})`), `unexpected ${guide.route} under ${section.title}`);
    }

    const guideMd = readText(`dist/${guide.slug}.md`);
    const heading = guideMd.split('\n').find((line) => line.startsWith('# '));
    assert.ok(heading, `dist/${guide.slug}.md must have an h1 heading`);
    assert.ok(llmsFullText.includes(`https://stack.menu${guide.route}`), `llms-full.txt missing canonical URL for ${guide.route}`);
    assert.ok(llmsFullText.includes(heading.slice(2).trim()), `llms-full.txt missing title for ${guide.route}`);
  }

  const headersText = readText('dist/_headers');
  const ruleCount = (headersText.match(/^(?:\/|https:)/gm) || []).length;
  assert.ok(ruleCount <= 100, `dist/_headers has ${ruleCount} rules, exceeding 100`);
});

test('standalone language guides: validator rejects unregistered language-guide pages and missing HTML or Markdown', () => {
  const registry = loadRegistry();
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'stack-menu-guides-'));
  try {
    const validDist = path.join(tempRoot, 'valid');
    fs.mkdirSync(path.join(validDist, 'agent-content'), {recursive: true});
    for (const guide of registry) {
      fs.mkdirSync(path.join(validDist, guide.slug), {recursive: true});
      fs.writeFileSync(
        path.join(validDist, guide.slug, 'index.html'),
        `<!doctype html><html><body data-page="language-guide"><main><h1>${guide.title}</h1></main></body></html>`,
      );
      fs.writeFileSync(path.join(validDist, `${guide.slug}.md`), `# ${guide.title}\n`);
      fs.writeFileSync(path.join(validDist, 'agent-content', `${guide.slug}.md`), `# ${guide.title}\n`);
    }
    runValidator(validDist);

    const extraDist = path.join(tempRoot, 'extra');
    fs.cpSync(validDist, extraDist, {recursive: true});
    fs.mkdirSync(path.join(extraDist, 'unregistered-lang'), {recursive: true});
    fs.writeFileSync(
      path.join(extraDist, 'unregistered-lang', 'index.html'),
      '<!doctype html><html><body data-page="language-guide"><main><h1>Unregistered</h1></main></body></html>',
    );
    assert.throws(() => runValidator(extraDist), /Unregistered language-guide page/);

    const missingHtmlDist = path.join(tempRoot, 'missing-html');
    fs.cpSync(validDist, missingHtmlDist, {recursive: true});
    fs.rmSync(path.join(missingHtmlDist, registry[0].slug, 'index.html'));
    assert.throws(() => runValidator(missingHtmlDist), /Missing HTML for registered language guide/);

    const missingMdDist = path.join(tempRoot, 'missing-md');
    fs.cpSync(validDist, missingMdDist, {recursive: true});
    fs.rmSync(path.join(missingMdDist, `${registry[0].slug}.md`));
    assert.throws(() => runValidator(missingMdDist), /Missing Markdown for registered language guide/);
  } finally {
    fs.rmSync(tempRoot, {recursive: true, force: true});
  }
});
