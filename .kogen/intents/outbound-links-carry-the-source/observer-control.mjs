// Known-good and known-bad texts for the protected observer's own two judgements.
import {carriesOnce, excepted, linkSpans, withoutAdded} from '../../../features/steps/outbound-links-carry-the-source__observer/observer.mjs';

const T = '?utm_source=stackmenu';
const clean = {
  'page.html': '<a href="https://a.invalid/x?q=1&amp;y=2#f">https://a.invalid/x</a> <a href="https://stack.menu/">own</a> <code>https://a.invalid/code</code>',
  'guide.md': '[https://a.invalid/l](https://a.invalid/l) see https://a.invalid/p.\n`https://a.invalid/i`\n```sh\ncurl https://a.invalid/c\n```',
  'data.json': '{"$id": "https://a.invalid/id", "sameAs": ["https://a.invalid/s"], "url": "https://a.invalid/u", "text": "see https://a.invalid/t"}',
};
const good = {
  'page.html': clean['page.html'].replace('y=2#f', 'y=2&amp;utm_source=stackmenu#f'),
  'guide.md': clean['guide.md'].replace('](https://a.invalid/l)', `](https://a.invalid/l${T})`).replace('a.invalid/p.', `a.invalid/p${T}.`),
  'data.json': clean['data.json'].replace('a.invalid/u"', `a.invalid/u${T}"`),
};
const bad = {
  'page.html': good['page.html'].replace('a.invalid/code', `a.invalid/code${T}`),
  'guide.md': good['guide.md'].replace('a.invalid/c\n', `a.invalid/c${T}\n`),
  'data.json': good['data.json'].replace('a.invalid/id"', `a.invalid/id${T}"`),
};
const samples = {good, bad}[process.argv[2]];
const rejected = Object.entries(samples).filter(([name, text]) =>
  withoutAdded(name, text) !== clean[name]
  || linkSpans(name, text).some(link => !excepted(link.address) && !carriesOnce(link.address))
  || linkSpans(name, clean[name]).every(link => excepted(link.address) || carriesOnce(link.address))).map(([name]) => name);
console.log(rejected.length ? `observer rejects ${rejected.join(' ')}` : 'observer accepts');
process.exitCode = rejected.length ? 1 : 0;
