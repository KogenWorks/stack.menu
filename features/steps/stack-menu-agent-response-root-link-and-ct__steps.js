import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const require = createRequire(import.meta.url);
const {Given, When, Then, setDefaultTimeout} = require('@cucumber/cucumber');
setDefaultTimeout(60000);

const P = 'stack-menu-agent-response-root-link-and-ct: ';
const MARKDOWN_BODY = '# Home\n';
const PAGE_BODY = '<!doctype html><title>Page</title>';

Given(`${P}the page responds with Content-Type {string}`, function (type) {
  this.pageType = type;
});

Given(`${P}the Markdown asset responds with Content-Type {string}`, function (type) {
  this.markdownType = type;
});

When(`${P}an agent requests {string} with Accept {string}`, async function (url, accept) {
  const {agentContent} = await import(pathToFileURL(path.join(process.cwd(), 'lib/agent-response.js')).href);
  this.fetched = [];
  const context = {
    request: new Request(url, {headers: {Accept: accept}}),
    next: async () => new Response(PAGE_BODY, {status: 200, headers: {'Content-Type': this.pageType || 'text/html; charset=utf-8'}}),
    env: {ASSETS: {fetch: async request => {
      const {pathname} = new URL(request.url);
      this.fetched.push(pathname);
      if (pathname !== '/agent-content/index.md') return new Response('missing', {status: 404, headers: {'Content-Type': 'text/html'}});
      return new Response(MARKDOWN_BODY, {status: 200, headers: {'Content-Type': this.markdownType || 'text/markdown; charset=utf-8'}});
    }}},
  };
  this.response = await agentContent(context);
  this.body = await this.response.text();
});

Then(`${P}the response status is {int}`, function (status) {
  assert.equal(this.response.status, status, `${P}response status, body: ${JSON.stringify(this.body)}`);
});

Then(`${P}the response Content-Type is {string}`, function (type) {
  assert.equal(this.response.headers.get('Content-Type'), type, `${P}response Content-Type`);
});

Then(`${P}the response body is the Markdown asset`, function () {
  assert.equal(this.body, MARKDOWN_BODY, `${P}response body`);
});

Then(`${P}the Link alternate target is {string}`, function (target) {
  const match = /<([^>]+)>;\s*rel="alternate"/.exec(this.response.headers.get('Link') || '');
  assert.ok(match, `${P}Link header has no alternate: ${this.response.headers.get('Link')}`);
  assert.equal(match[1], target, `${P}Link alternate target`);
});

Then(`${P}the Markdown asset was fetched once at {string}`, function (assetPath) {
  assert.deepEqual(this.fetched, [assetPath], `${P}asset fetches`);
});
