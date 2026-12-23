// Tags the outbound links of every published page, text and record in the build output.
import {readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tagHtml, tagJson, tagMarkdown} from '../lib/outbound-links.js';

const dist = process.argv[2];
if (!dist) throw new Error('Usage: node scripts/tag-outbound-links.mjs <build directory>');

for (const name of readdirSync(dist, {recursive: true})) {
  const rule = name.endsWith('.html') ? tagHtml
    : name.endsWith('.json') ? tagJson
    : name.endsWith('.json.md') ? text => tagMarkdown(text, {wrapsJson: true})
    : /\.(md|txt)$/.test(name) ? tagMarkdown
    : null;
  const file = join(dist, name);
  // Files starting with an underscore configure Pages and are not published.
  if (!rule || name.startsWith('_') || !statSync(file).isFile()) continue;
  const text = readFileSync(file, 'utf8');
  const tagged = rule(text);
  if (tagged !== text) writeFileSync(file, tagged);
}
