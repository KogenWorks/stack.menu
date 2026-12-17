import test from 'node:test';
import assert from 'node:assert/strict';
import {agentContent} from '../../lib/agent-response.js';

async function requestPage(url, accept, pageType, assetType) {
  const fetched = [];
  const response = await agentContent({
    request: new Request(url, {headers: {Accept: accept}}),
    next: async () => new Response('HTML page', {headers: {'Content-Type': pageType}}),
    env: {ASSETS: {fetch: async request => {
      fetched.push(new URL(request.url).pathname);
      return new Response('# Home\n', {headers: {'Content-Type': assetType}});
    }}},
  });
  return {response, fetched};
}

test('scenario 12: mixed-case page and asset types negotiate Markdown', async () => {
  for (const [pageType, assetType] of [
    ['Text/HTML; charset=utf-8', 'text/markdown; charset=utf-8'],
    ['text/html; charset=utf-8', 'Text/Markdown; charset=utf-8'],
  ]) {
    const {response} = await requestPage('https://stack.menu/', 'text/markdown', pageType, assetType);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
    assert.equal(await response.text(), '# Home\n');
  }
});

test('scenario 12: root paths share the alternate and fetched Markdown path', async () => {
  for (const path of ['/', '//', '///', '/index.html']) {
    for (const accept of ['text/html', 'text/markdown']) {
      const {response, fetched} = await requestPage(`https://stack.menu${path}`, accept, 'text/html', 'text/markdown');
      assert.match(response.headers.get('Link'), /^<https:\/\/stack\.menu\/agent-content\/index\.md>; rel="alternate"/);
      if (accept === 'text/markdown') {
        assert.deepEqual(fetched, ['/agent-content/index.md']);
        assert.equal(await response.text(), '# Home\n');
      } else {
        assert.deepEqual(fetched, []);
        assert.equal(await response.text(), 'HTML page');
      }
    }
  }
});

test('scenario 12: non-root paths retain their Markdown mapping', async () => {
  for (const path of ['/about.html', '/about/']) {
    const {response, fetched} = await requestPage(`https://stack.menu${path}`, 'text/markdown', 'text/html', 'text/markdown');
    assert.match(response.headers.get('Link'), /^<https:\/\/stack\.menu\/agent-content\/about\.md>; rel="alternate"/);
    assert.deepEqual(fetched, ['/agent-content/about.md']);
    assert.equal(await response.text(), '# Home\n');
  }
});

test('scenario 12: nested index.html paths map to their directory Markdown', async () => {
  for (const [path, markdownPath] of [
    ['/stacks/go-cli/index.html', '/agent-content/stacks/go-cli.md'],
    ['/about/index.html', '/agent-content/about.md'],
    ['/myindex.html', '/agent-content/myindex.md'],
  ]) {
    for (const accept of ['text/html', 'text/markdown']) {
      const {response, fetched} = await requestPage(`https://stack.menu${path}`, accept, 'text/html', 'text/markdown');
      assert.ok(response.headers.get('Link').startsWith(`<https://stack.menu${markdownPath}>; rel="alternate"`));
      if (accept === 'text/markdown') {
        assert.deepEqual(fetched, [markdownPath]);
        assert.equal(await response.text(), '# Home\n');
      } else {
        assert.deepEqual(fetched, []);
        assert.equal(await response.text(), 'HTML page');
      }
    }
  }
});
