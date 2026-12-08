import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const require = createRequire(import.meta.url);
const {When, Then, setDefaultTimeout} = require('@cucumber/cucumber');
setDefaultTimeout(60000);

const P = 'route-head-mirrors-get-status: ';

async function answer(handler, query, method) {
  const res = await handler({request: new Request(`http://localhost/route${query}`, {method})});
  return {status: res.status, text: await res.text(), headers: [...res.headers].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))};
}

When(`${P}HEAD and GET requests are sent to the routing endpoint with the query {string}`, async function (query) {
  const mod = await import(pathToFileURL(path.join(process.cwd(), 'functions/route.js')).href);
  this.query = query;
  this.head = await answer(mod.onRequest, query, 'HEAD');
  this.get = await answer(mod.onRequest, query, 'GET');
});

Then(`${P}the HEAD answer has status {int} and an empty body`, function (status) {
  assert.equal(this.head.status, status, `${P}HEAD ${JSON.stringify(this.query)} status`);
  assert.equal(this.head.text, '', `${P}HEAD ${JSON.stringify(this.query)} body`);
});

Then(`${P}the GET answer has status {int}`, function (status) {
  assert.equal(this.get.status, status, `${P}GET ${JSON.stringify(this.query)} status`);
});

Then(`${P}the HEAD status and headers equal the GET status and headers`, function () {
  assert.equal(this.head.status, this.get.status, `${P}HEAD and GET status for ${JSON.stringify(this.query)}`);
  assert.deepEqual(this.head.headers, this.get.headers, `${P}HEAD and GET headers for ${JSON.stringify(this.query)}`);
  assert.ok(this.head.headers.some(([k, v]) => k === 'content-type' && v.startsWith('application/json')), `${P}JSON content type present`);
});
