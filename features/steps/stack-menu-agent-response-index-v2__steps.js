import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const require = createRequire(import.meta.url);
const {Then, setDefaultTimeout} = require('@cucumber/cucumber');
setDefaultTimeout(60000);

const P = 'stack-menu-agent-response-index-v2: ';
const MARKDOWN_BODY = '# Home\n';
const PAGE_BODY = '<!doctype html><title>Page</title>';

async function requestPage(url, accept, markdownPath) {
  const {agentContent} = await import(pathToFileURL(path.join(process.cwd(), 'lib/agent-response.js')).href);
  const fetched = [];
  const response = await agentContent({
    request: new Request(url, {headers: {Accept: accept}}),
    next: async () => new Response(PAGE_BODY, {status: 200, headers: {'Content-Type': 'text/html; charset=utf-8'}}),
    env: {ASSETS: {fetch: async request => {
      const {pathname} = new URL(request.url);
      fetched.push(pathname);
      if (pathname !== markdownPath) return new Response('missing', {status: 404, headers: {'Content-Type': 'text/html'}});
      return new Response(MARKDOWN_BODY, {status: 200, headers: {'Content-Type': 'text/markdown; charset=utf-8'}});
    }}},
  });
  const body = await response.text();
  return {response, fetched, body};
}

Then(`${P}these pages advertise and fetch their Markdown paths`, async function (table) {
  for (const {url, markdown} of table.hashes()) {
    const origin = new URL(url).origin;

    const html = await requestPage(url, 'text/html', markdown);
    const link = /<([^>]+)>;\s*rel="alternate"/.exec(html.response.headers.get('Link') || '');
    assert.ok(link, `${P}${url} with Accept text/html has no Link alternate: ${html.response.headers.get('Link')}`);
    assert.equal(link[1], origin + markdown, `${P}${url} Link alternate target`);
    assert.deepEqual(html.fetched, [], `${P}${url} with Accept text/html must not fetch Markdown`);
    assert.equal(html.body, PAGE_BODY, `${P}${url} with Accept text/html body`);

    const md = await requestPage(url, 'text/markdown', markdown);
    assert.deepEqual(md.fetched, [markdown], `${P}${url} with Accept text/markdown asset fetches`);
    assert.equal(md.response.status, 200, `${P}${url} with Accept text/markdown status, body: ${JSON.stringify(md.body)}`);
    assert.equal(md.body, MARKDOWN_BODY, `${P}${url} with Accept text/markdown body`);
    const mdLink = /<([^>]+)>;\s*rel="alternate"/.exec(md.response.headers.get('Link') || '');
    assert.ok(mdLink, `${P}${url} with Accept text/markdown has no Link alternate: ${md.response.headers.get('Link')}`);
    assert.equal(mdLink[1], origin + markdown, `${P}${url} with Accept text/markdown Link alternate target`);
  }
});
