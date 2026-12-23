// Reads published bytes and decides each address from the request's rule alone.
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const HOSTS = new Set([
  'stack.menu', 'elixir.menu', 'kogen.dev', 'optimum.ba', 'almirsarajcic.com', 'phx.tools',
  'scripts.sil.org', 'html.spec.whatwg.org', 'fetch.spec.whatwg.org', 'www.w3.org', 'schema.org',
  'json-schema.org', 'www.sitemaps.org', 'www.ftc.gov', 'elixir-hub.com', 'localhost', '127.0.0.1', 'example.com',
]);
const UNDER = [
  ['github.com', '/KogenWorks'], ['github.com', '/optimumBA'], ['x.com', '/optimumBA'],
  ['www.linkedin.com', '/company/optimum-tech-llc'],
];
const PAGES = [['www.cloudflare.com', '/privacypolicy'], ['plausible.io', '/data-policy']];
const IDENTIFIER = /"(?:\$schema|\$id|@id|@context|sameAs)"\s*:\s*(?:\[\s*(?:"(?:\\.|[^"\\])*"\s*,\s*)*)?$/;

export function excepted(address) {
  const [, authority, rawPath] = /^https?:\/\/([^/?#]*)([^?#]*)/i.exec(address);
  const host = authority.replace(/^.*@/, '').replace(/:[^:]*$/, '').toLowerCase();
  const pathname = rawPath.replace(/\/+$/, '');
  return HOSTS.has(host)
    || UNDER.some(([h, p]) => h === host && (pathname === p || pathname.startsWith(p + '/')))
    || PAGES.some(([h, p]) => h === host && pathname === p)
    || (pathname.split('/').pop() || '').includes('LICENSE');
}

const sources = address => (address.split('#')[0].split('?').slice(1).join('?')).split('&').filter(p => /^utm_source(=|$)/.test(p));
export const carriesOnce = address => {
  const found = sources(address);
  return found.length === 1 && found[0] === 'utm_source=stackmenu';
};

const decode = value => value.replace(/&amp;|&#38;|&#x26;/gi, '&').replace(/&quot;|&#34;/g, '"').replace(/&#x27;|&#39;/gi, "'");
const span = (kind, start, raw, address = raw) => ({kind, start, end: start + raw.length, raw, address});

function htmlSpans(text) {
  const spans = [];
  for (const match of text.matchAll(/<(?:a|area)\b[^>]*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/gid)) {
    const group = match[1] === undefined ? 2 : 1;
    const address = decode(match[group]);
    if (/^https?:\/\//i.test(address)) spans.push(span('html', match.indices[group][0], match[group], address));
  }
  return spans;
}

export function jsonSpans(text, offset = 0) {
  const spans = [];
  for (const match of text.matchAll(/"((?:\\.|[^"\\\n])*)"/g)) {
    if (!match[1].startsWith('http')) continue;
    const value = JSON.parse(match[0]);
    if (!/^https?:\/\/\S+$/.test(value)) continue;
    if (IDENTIFIER.test(text.slice(Math.max(0, match.index - 4000), match.index))) continue;
    spans.push(span('json', offset + match.index + 1, match[1], value));
  }
  return spans;
}

function trim(address) {
  for (;;) {
    const last = address.at(-1);
    const unbalanced = (open, close) => last === close && address.split(open).length < address.split(close).length;
    if ('.,;:!?*'.includes(last) || unbalanced('(', ')') || unbalanced('[', ']') || unbalanced('{', '}')) address = address.slice(0, -1);
    else return address;
  }
}

// A link target or a bare address in prose; code blocks, inline code and link text are not links.
function proseSpans(line, offset) {
  const blank = match => ' '.repeat(match.length);
  const visible = line
    .replace(/(`+)(?:(?!\1).)+?\1/g, blank)
    .replace(/\[(?:\\.|[^[\]\\]|\[(?:\\.|[^[\]\\])*\])*\](?=\()/g, blank);
  return [...visible.matchAll(/https?:\/\/[^\s<>"'`\\]+/g)]
    .map(match => span('markdown', offset + match.index, trim(match[0])));
}

function markdownSpans(text, wrapsJson) {
  const spans = [];
  let fence = null;
  let offset = 0;
  for (const line of text.split('\n')) {
    const mark = /^\s*(`{3,}|~{3,})\s*(\S*)/.exec(line);
    if (!fence && mark) fence = {mark: mark[1], info: mark[2], start: offset + line.length + 1};
    else if (fence && mark && !mark[2] && mark[1].startsWith(fence.mark)) {
      if (wrapsJson && fence.info === 'json') spans.push(...jsonSpans(text.slice(fence.start, offset), fence.start));
      fence = null;
    } else if (!fence) spans.push(...proseSpans(line, offset));
    offset += line.length + 1;
  }
  return spans;
}

export function linkSpans(name, text) {
  if (name.endsWith('.html')) return htmlSpans(text);
  if (name.endsWith('.json')) return jsonSpans(text);
  return markdownSpans(text, name.endsWith('.json.md'));
}

// Takes back only the parameter this change adds, and only where the rule says a link is.
export function withoutAdded(name, text) {
  let result = '';
  let copied = 0;
  for (const {start, end, raw, address} of linkSpans(name, text)) {
    if (excepted(address) || /[?&]utm_medium=sponsorship(&|#|$)/.test(address)) continue;
    result += text.slice(copied, start) + raw.replace(/(?:\?|&amp;|&)utm_source=stackmenu(?=#|$)/, '');
    copied = end;
  }
  return result + text.slice(copied);
}

export const digest = text => createHash('sha256').update(text).digest('hex').slice(0, 8);

export function published(dist) {
  return fs.readdirSync(dist, {recursive: true})
    .map(name => name.split(path.sep).join('/'))
    .filter(name => /\.(html|md|txt|json)$/.test(name) && !name.startsWith('_') && fs.statSync(path.join(dist, name)).isFile())
    .sort();
}
export const read = (dist, name) => fs.readFileSync(path.join(dist, name), 'utf8');
