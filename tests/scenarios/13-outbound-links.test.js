// The shared outbound link rule: which addresses carry the source, and where an address is a link.
import test from 'node:test';
import assert from 'node:assert/strict';
import {tagAddress, tagHtml, tagJson, tagMarkdown} from '../../lib/outbound-links.js';

const tag = '?utm_source=stackmenu';

test('outbound links: excepted and already sourced addresses stay byte for byte', () => {
  for (const address of [
    'https://stack.menu', 'https://elixir.menu/a', 'https://kogen.dev', 'https://optimum.ba', 'https://almirsarajcic.com', 'https://phx.tools',
    'https://github.com/KogenWorks', 'https://github.com/optimumBA/tool', 'https://x.com/optimumBA', 'https://www.linkedin.com/company/optimum-tech-llc/',
    'https://www.cloudflare.com/privacypolicy/', 'https://plausible.io/data-policy', 'https://scripts.sil.org/OFL', 'https://a.invalid/LICENSE.md',
    'https://html.spec.whatwg.org/', 'https://fetch.spec.whatwg.org/', 'https://www.w3.org/', 'https://schema.org/', 'https://json-schema.org/',
    'https://www.sitemaps.org/', 'https://www.ftc.gov/', 'https://elixir-hub.com/survey',
    'http://localhost:8770/', 'http://127.0.0.1/', 'https://example.com/guide', 'https://a.invalid/?utm_source=partner#x', '/choose/',
  ]) assert.equal(tagAddress(address), address);
});

test('outbound links: the parameter joins the query before the fragment, at whole host and path segments', () => {
  assert.equal(tagAddress('https://a.invalid/?q=1#part'), 'https://a.invalid/?q=1&utm_source=stackmenu#part');
  for (const address of [
    'https://stack.menu.a.invalid/', 'https://github.com/KogenWorksMirror', 'https://plausible.io/data-policy/more',
    'http://www.apache.org/licenses/',
  ]) assert.equal(tagAddress(address), address + tag);
});

test('outbound links: only anchors, whole JSON strings and prose are links', () => {
  const html = '<link rel="canonical" href="https://a.invalid/c"><a href="https://a.invalid/?x=1&amp;y=2" rel="sponsored">https://a.invalid</a><code>https://a.invalid/code</code>';
  assert.equal(tagHtml(html), html.replace('y=2"', 'y=2&amp;utm_source=stackmenu"'));

  const json = '{"$schema":"https://a.invalid/s","$id":"https://a.invalid/i","@id":"https://a.invalid/j","@context":"https://a.invalid/x","sameAs":["https://a.invalid/a"],"url":"https://a.invalid/u","text":"see https://a.invalid/t"}';
  const taggedJson = json.replace('a.invalid/u"', `a.invalid/u${tag}"`);
  assert.equal(tagJson(json), taggedJson);
  assert.equal(tagMarkdown('```json\n' + json + '\n```\n', {wrapsJson: true}), '```json\n' + taggedJson + '\n```\n');

  const markdown = '```sh\ncurl https://a.invalid/code\n```\nRun `curl https://a.invalid/inline`, then see https://a.invalid/prose.\n';
  assert.equal(tagMarkdown(markdown), markdown.replace('a.invalid/prose.', `a.invalid/prose${tag}.`));
});
