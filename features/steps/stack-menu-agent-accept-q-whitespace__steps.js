import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const require = createRequire(import.meta.url);
const {When, Then, setDefaultTimeout} = require('@cucumber/cucumber');
setDefaultTimeout(60000);

const P = 'stack-menu-agent-accept-q-whitespace: ';

async function negotiate(accept) {
  const mod = await import(pathToFileURL(path.join(process.cwd(), 'lib/agent-response.js')).href);
  return mod.wantsMarkdown(accept);
}

When(`${P}wantsMarkdown is called with the Accept header {string}`, async function (accept) {
  this.accept = accept;
  this.result = await negotiate(accept);
});

When(`${P}wantsMarkdown is called without an Accept header`, async function () {
  this.accept = undefined;
  this.result = await negotiate(undefined);
});

Then(`${P}wantsMarkdown returns {word}`, function (expected) {
  assert.ok(['true', 'false'].includes(expected), `${P}expected must be true or false, got ${expected}`);
  assert.equal(this.result, expected === 'true', `${P}wantsMarkdown(${JSON.stringify(this.accept)}) returned ${this.result}, expected ${expected}`);
});
