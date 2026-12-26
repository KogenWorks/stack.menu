import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { Then } = require('@cucumber/cucumber');

const DIR = path.join(process.cwd(), '.github', 'ISSUE_TEMPLATE');
const FIELD_TYPES = ['markdown', 'input', 'textarea', 'dropdown', 'checkboxes', 'upload'];

const read = (name) => fs.readFileSync(path.join(DIR, name), 'utf8');
// YAML 1.1 matches what `ruby -ryaml` loads (for example a bare No is false).
const load = (name) => require('yaml').parse(read(name), { version: '1.1' });

const isText = (value) => typeof value === 'string' && value.trim() !== '';

function fields(name, types, phrase) {
  const form = load(name);
  assert.ok(Array.isArray(form.body), `${name}: body must be a list`);
  return form.body.filter(
    (item) =>
      types.includes(item.type) &&
      String(item.attributes?.label ?? '').toLowerCase().includes(phrase.toLowerCase())
  );
}

Then('github-issue-forms: {string} sets {string} to false', (name, key) => {
  assert.equal(load(name)[key], false, `${name}: ${key} must be false`);
});

Then('github-issue-forms: a contact link in {string} has the URL {string}', (name, url) => {
  const links = load(name).contact_links;
  assert.ok(Array.isArray(links), `${name}: contact_links must be a list`);
  assert.ok(links.some((link) => link.url === url), `${name}: no contact link points to ${url}`);
});

Then('github-issue-forms: every contact link in {string} has a name, a url and an about text', (name) => {
  const links = load(name).contact_links;
  assert.ok(Array.isArray(links) && links.length > 0, `${name}: contact_links must be a non-empty list`);
  for (const link of links) {
    for (const key of ['name', 'url', 'about']) {
      assert.ok(isText(link[key]), `${name}: a contact link lacks ${key}`);
    }
  }
});

Then('github-issue-forms: {string} is a valid GitHub issue form', (name) => {
  const form = load(name);
  assert.ok(isText(form.name), `${name}: name is required`);
  assert.ok(isText(form.description), `${name}: description is required`);
  assert.ok(Array.isArray(form.body) && form.body.length > 0, `${name}: body must be a non-empty list`);
  const ids = [];
  const labels = [];
  for (const item of form.body) {
    assert.ok(FIELD_TYPES.includes(item.type), `${name}: unsupported element type ${item.type}`);
    if (item.id !== undefined) {
      assert.match(String(item.id), /^[A-Za-z0-9_-]+$/, `${name}: invalid id ${item.id}`);
      ids.push(item.id);
    }
    if (item.type === 'markdown') {
      assert.ok(isText(item.attributes?.value), `${name}: markdown needs a value`);
      continue;
    }
    assert.ok(isText(item.attributes?.label), `${name}: ${item.type} needs a label`);
    labels.push(item.attributes.label);
    if (item.type === 'dropdown' || item.type === 'checkboxes') {
      const options = item.attributes.options;
      assert.ok(Array.isArray(options) && options.length > 0, `${name}: ${item.attributes.label} needs options`);
      const values = options.map((option) => (item.type === 'checkboxes' ? option?.label : option));
      assert.ok(values.every(isText), `${name}: ${item.attributes.label} options must be strings`);
      assert.equal(new Set(values).size, values.length, `${name}: ${item.attributes.label} options must be distinct`);
    }
  }
  assert.ok(labels.length > 0, `${name}: at least one field is required`);
  assert.equal(new Set(ids).size, ids.length, `${name}: ids must be unique`);
  assert.equal(new Set(labels).size, labels.length, `${name}: labels must be unique`);
});

Then('github-issue-forms: {string} has the label {string}', (name, label) => {
  const labels = load(name).labels;
  assert.ok(Array.isArray(labels), `${name}: labels must be a list`);
  assert.ok(labels.includes(label), `${name}: labels must include ${label}`);
});

Then('github-issue-forms: {string} has a dropdown labelled like {string} offering exactly:', (name, phrase, table) => {
  const expected = table.raw().map((row) => row[0]);
  const found = fields(name, ['dropdown'], phrase);
  assert.equal(found.length, 1, `${name}: expected one dropdown labelled like "${phrase}"`);
  assert.deepEqual(found[0].attributes.options, expected, `${name}: wrong options for "${phrase}"`);
});

Then('github-issue-forms: {string} has a text field labelled like {string}', (name, phrase) => {
  const found = fields(name, ['input', 'textarea'], phrase);
  assert.equal(found.length, 1, `${name}: expected one text field labelled like "${phrase}"`);
});

Then('github-issue-forms: {string} has a checkbox about {string} that points to {string}', (name, word, url) => {
  const found = fields(name, ['checkboxes'], '').filter((item) => {
    const text = JSON.stringify(item.attributes);
    return text.toLowerCase().includes(word.toLowerCase()) && text.includes(url);
  });
  assert.equal(found.length, 1, `${name}: expected one checkbox about ${word} pointing to ${url}`);
});

Then('github-issue-forms: the template directory holds exactly these files:', (table) => {
  assert.deepEqual(fs.readdirSync(DIR).sort(), table.raw().map((row) => row[0]).sort());
});

Then('github-issue-forms: no template file mentions {string}', (word) => {
  const names = fs.readdirSync(DIR);
  assert.ok(names.length > 0, 'the template directory is empty');
  for (const name of names) {
    assert.ok(!read(name).toLowerCase().includes(word.toLowerCase()), `${name} must not mention ${word}`);
  }
});

Then('github-issue-forms: running {string} exits 0', { timeout: 115_000 }, (command) => {
  const [program, ...args] = command.split(' ');
  execFileSync(program, args, {
    cwd: process.cwd(),
    stdio: 'pipe',
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
});
