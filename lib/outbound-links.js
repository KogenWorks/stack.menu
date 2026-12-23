// The one rule for outbound links: every http(s) link that leaves stack.menu says it came from here.
// Used on the build output, by /route and by the browser scripts. It only ever inserts the
// parameter, so every other published byte stays as it is.
const PARAMETER = 'utm_source=stackmenu';

// The publisher's own sites, legal pages, standards, regulators, survey citations and example hosts.
const EXCEPTED_HOSTS = new Set([
  'stack.menu', 'elixir.menu', 'kogen.dev', 'optimum.ba', 'almirsarajcic.com', 'phx.tools',
  'scripts.sil.org',
  'html.spec.whatwg.org', 'fetch.spec.whatwg.org', 'www.w3.org', 'schema.org', 'json-schema.org', 'www.sitemaps.org', 'www.ftc.gov',
  'elixir-hub.com',
  'localhost', '127.0.0.1', 'example.com'
]);
// The address and everything below it.
const EXCEPTED_TREES = [
  ['github.com', '/KogenWorks'], ['github.com', '/optimumBA'], ['x.com', '/optimumBA'],
  ['www.linkedin.com', '/company/optimum-tech-llc']
];
const EXCEPTED_PAGES = [['www.cloudflare.com', '/privacypolicy'], ['plausible.io', '/data-policy']];
const IDENTIFIER_KEYS = new Set(['$schema', '$id', '@id', '@context', 'sameAs']);

function excepted(address) {
  const [, authority, rawPath] = /^https?:\/\/([^/?#]*)([^?#]*)/i.exec(address);
  const host = authority.replace(/^.*@/, '').replace(/:[^:\]]*$/, '').toLowerCase();
  const path = rawPath.replace(/\/+$/, '');
  return EXCEPTED_HOSTS.has(host)
    || EXCEPTED_TREES.some(([h, tree]) => h === host && (path === tree || path.startsWith(tree + '/')))
    || EXCEPTED_PAGES.some(([h, page]) => h === host && path === page)
    || path.split('/').pop().includes('LICENSE'); // licence files
}

// `raw` is the address as written; `ampersand` is how its format writes `&`.
export function tagAddress(raw, ampersand = '&') {
  if (!/^https?:\/\/[^/?#]/i.test(raw) || excepted(raw)) return raw;
  // The `#` of a character reference such as &#38; does not start the fragment.
  const fragment = [...raw.matchAll(/&#x?[0-9a-f]+;|#/gi)].find(match => match[0] === '#');
  const end = fragment ? fragment.index : raw.length;
  const address = raw.slice(0, end);
  const query = address.indexOf('?');
  if (query >= 0 && address.slice(query + 1).split(/&amp;|&#38;|&#x26;|&/i).some(pair => pair.split('=')[0] === 'utm_source')) return raw;
  const separator = query < 0 ? '?' : /(\?|&|&amp;)$/.test(address) ? '' : ampersand;
  return address + separator + PARAMETER + raw.slice(end);
}

// The address as a reader knows it, for link text that is the address itself.
export const cleanAddress = address => address.replace(/[?&]utm_source=stackmenu(?=#|$)/, '');

// JSON: a string that is a whole address is a link, unless it identifies something.
export function tagJson(text) {
  const open = []; // the key each enclosing object or array sits under
  let key = null;
  return text.replace(/"(?:\\.|[^"\\])*"(\s*:)?|[{}[\]]|,/g, (token, colon) => {
    if (token === '{' || token === '[') open.push(key);
    else if (token === '}' || token === ']') key = open.pop();
    if (token[0] !== '"') return token;
    if (colon) {
      key = JSON.parse(token.slice(0, -colon.length).trim());
      return token;
    }
    if (IDENTIFIER_KEYS.has(key) || open.some(name => IDENTIFIER_KEYS.has(name))) return token;
    if (!/^https?:\/\/\S+$/i.test(JSON.parse(token))) return token;
    return '"' + tagAddress(token.slice(1, -1)) + '"';
  });
}

// Cuts a bare match at the first bracket it did not open: the end of a Markdown target or aside.
function balanced(address) {
  const depth = {')': 0, ']': 0, '}': 0};
  const closing = {'(': ')', '[': ']', '{': '}'};
  for (let i = 0; i < address.length; i++) {
    const character = address[i];
    if (closing[character]) depth[closing[character]]++;
    else if (character in depth && --depth[character] < 0) return address.slice(0, i);
  }
  return address;
}

// One paragraph of prose. Inline code, link text and image sources are matched so they are skipped.
const PROSE = /(?<!`)(`+)(?!`)[\s\S]*?(?<!`)\1(?!`)|!\[(?:\\.|[^[\]\\])*\]\([^)\n]*\)|\[(?:\\.|[^[\]\\]|\[(?:\\.|[^[\]\\])*\])*\](?=\()|(\]\(<?)?(https?:\/\/[^\s<>"'`\\“”‘’]+)/gi;
const tagProse = text => text.replace(PROSE, (match, code, target, url) => {
  if (!url) return match;
  let address = balanced(url);
  // Sentence punctuation after a bare address is not part of it.
  if (!target) address = address.replace(/[.,;:!?*]+$/, '');
  return (target || '') + tagAddress(address) + url.slice(address.length);
});

// Markdown and plain text: link targets and bare addresses in prose, never code.
// With `wrapsJson`, fenced JSON is the published record itself and follows the JSON rule.
export function tagMarkdown(text, {wrapsJson = false} = {}) {
  let result = '';
  let prose = '';
  let code = '';
  let fence = null;
  const flush = () => { result += tagProse(prose); prose = ''; };
  for (const line of text.split(/(?<=\n)/)) {
    const mark = /^\s*(`{3,}(?=[^`]*$)|~{3,})\s*(\S*)/.exec(line.trimEnd());
    if (fence) {
      if (mark && !mark[2] && mark[1].startsWith(fence.mark)) {
        result += (wrapsJson && fence.info === 'json' ? tagJson(code) : code) + line;
        code = '';
        fence = null;
      } else code += line;
    } else if (mark) {
      flush();
      result += line;
      fence = {mark: mark[1], info: mark[2]};
    } else {
      // Inline code cannot run across a blank line, a heading, a list item or a table row.
      if (/^\s*($|#{1,6}\s|[-*+]\s|\d+[.)]\s|\|)/.test(line)) flush();
      prose += line;
    }
  }
  flush();
  return result + code;
}

// HTML: only the target of an anchor is a link. Comments, scripts and styles are passed over.
const MARKUP = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>|<(?:a|area)(?=[\s/>])(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
const ATTRIBUTE = /(\s([^\s"'=<>/]+)\s*=\s*)("[^"]*"|'[^']*'|[^\s"'=<>`]+)/g;

export function tagHtml(html) {
  return html.replace(MARKUP, (markup, raw) => {
    if (raw || markup.startsWith('<!--')) return markup;
    return markup.replace(ATTRIBUTE, (attribute, before, name, value) => {
      if (name.toLowerCase() !== 'href') return attribute;
      const quote = /^["']/.test(value) ? value[0] : '';
      return before + quote + tagAddress(value.slice(quote.length, value.length - quote.length), '&amp;') + quote;
    });
  });
}
