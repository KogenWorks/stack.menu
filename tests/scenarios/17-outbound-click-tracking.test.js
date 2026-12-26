// The production tracker: what public/analytics.js hands to Plausible.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../../public/analytics.js', import.meta.url), 'utf8');

function run(address) {
  const {origin, pathname} = new URL(address);
  const window = {};
  const appended = [];
  vm.runInNewContext(source, {
    window,
    URL,
    location: {origin, pathname},
    document: {createElement: () => ({}), head: {appendChild: element => appended.push(element)}},
  });
  return {window, appended};
}

test('outbound click tracking: on in production, other settings and URL stripping unchanged', () => {
  const {window, appended} = run('https://stack.menu/library/?q=private#top');
  const {transformRequest, ...settings} = window.plausible.o;
  assert.deepEqual(settings, {
    outboundLinks: true,
    fileDownloads: false,
    formSubmissions: false,
    captureOnLocalhost: false,
    autoCapturePageviews: true,
  });
  const event = transformRequest({u: 'https://stack.menu/library/?q=private#top', r: 'https://example.com/from?secret=1#part'});
  assert.equal(event.u, 'https://stack.menu/library/');
  assert.equal(event.r, 'https://example.com/from');
  assert.equal(appended.length, 1);
});

test('outbound click tracking: no tracker off the production origin', () => {
  const {window, appended} = run('http://127.0.0.1:8770/library/');
  assert.equal(window.plausible, undefined);
  assert.equal(appended.length, 0);
});
