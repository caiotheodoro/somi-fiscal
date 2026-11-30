/**
 * Strict, allocation-bounded XML scanner for NF-e documents.
 *
 * This is deliberately NOT a general XML parser. It accepts the subset an NF-e
 * actually uses (XML declaration, elements, attributes, text, comments, CDATA,
 * the five predefined entities and numeric character references) and rejects
 * everything else: DOCTYPE/DTD, entity declarations, custom entities,
 * processing instructions, XInclude and non-UTF-8 encodings. Because no
 * entity is ever expanded and no external resource is ever resolved, XXE and
 * entity-expansion ("billion laughs") attacks have nothing to act on.
 *
 * It runs identically in the browser and in Node, and it is always the
 * security gate — DOMParser, when present, only gets input that passed here.
 */
import { NfeReject, utf8Length } from "./limits";
import type { NfeLimits, XNode } from "./types";

const FORBIDDEN_DECL = /<!\s*(?:DOCTYPE|ENTITY|ELEMENT|ATTLIST|NOTATION)/i;
const XINCLUDE_NS = /www\.w3\.org\/\d{4}\/XInclude/i;
// XML 1.0 forbids these outright; U+FFFE/U+FFFF are non-characters.
const FORBIDDEN_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/;
// A surrogate that is not half of a well-formed pair is not an XML character. Only reachable
// through pasted strings: the byte path decodes UTF-8 strictly and cannot produce one.
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const XML_NS = "http://www.w3.org/XML/1998/namespace";
const XMLNS_NS = "http://www.w3.org/2000/xmlns/";
const MAX_NS_URI_CHARS = 256;
const NAME = /[A-Za-z_][A-Za-z0-9_.\-]*(?::[A-Za-z_][A-Za-z0-9_.\-]*)?/y;
const XML_DECL = /^<\?xml\s+version\s*=\s*(["'])1\.0\1(?:\s+encoding\s*=\s*(["'])([A-Za-z0-9._\-]+)\2)?(?:\s+standalone\s*=\s*(["'])(?:yes|no)\4)?\s*\?>/;
const PREDEFINED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function isXmlChar(cp: number): boolean {
  return (
    cp === 0x9 ||
    cp === 0xa ||
    cp === 0xd ||
    (cp >= 0x20 && cp <= 0xd7ff) ||
    (cp >= 0xe000 && cp <= 0xfffd) ||
    (cp >= 0x10000 && cp <= 0x10ffff)
  );
}

/** Decodes only predefined entities and numeric character references; anything else rejects. */
export function decodeEntities(raw: string): string {
  let amp = raw.indexOf("&");
  if (amp === -1) return raw;
  let out = "";
  let last = 0;
  while (amp !== -1) {
    const semi = raw.indexOf(";", amp + 1);
    if (semi === -1 || semi - amp > 10) throw new NfeReject("FORBIDDEN_ENTITY");
    const body = raw.slice(amp + 1, semi);
    let rep: string;
    if (Object.prototype.hasOwnProperty.call(PREDEFINED, body)) {
      rep = PREDEFINED[body];
    } else if (/^#[0-9]{1,7}$/.test(body) || /^#x[0-9A-Fa-f]{1,6}$/.test(body)) {
      const cp = body[1] === "x" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      if (!isXmlChar(cp)) throw new NfeReject("FORBIDDEN_CHAR");
      rep = String.fromCodePoint(cp);
    } else {
      throw new NfeReject("FORBIDDEN_ENTITY");
    }
    out += raw.slice(last, amp) + rep;
    last = semi + 1;
    amp = raw.indexOf("&", last);
  }
  return out + raw.slice(last);
}

function isWs(c: number): boolean {
  return c === 0x20 || c === 0x9 || c === 0xa || c === 0xd;
}

function localName(qname: string): string {
  const i = qname.indexOf(":");
  return i === -1 ? qname : qname.slice(i + 1);
}

/** Cheap whole-document checks that do not depend on parse state. */
export function preflight(xml: string, limits: NfeLimits): string {
  if (typeof xml !== "string") throw new NfeReject("MALFORMED");
  if (xml.length > limits.maxBytes || utf8Length(xml, limits.maxBytes) > limits.maxBytes) throw new NfeReject("TOO_LARGE");
  // Same line-ending normalisation an XML processor applies (XML 1.0 §2.11).
  const s = (xml.charCodeAt(0) === 0xfeff ? xml.slice(1) : xml).replace(/\r\n?/g, "\n");
  if (s.trim().length === 0) throw new NfeReject("EMPTY");
  if (FORBIDDEN_CHARS.test(s) || LONE_SURROGATE.test(s)) throw new NfeReject("FORBIDDEN_CHAR");
  // Blanket rejection, even inside comments or CDATA: an NF-e never needs these tokens.
  if (FORBIDDEN_DECL.test(s)) throw new NfeReject("FORBIDDEN_DTD");
  if (XINCLUDE_NS.test(s)) throw new NfeReject("FORBIDDEN_XINCLUDE");
  return s;
}

export function scanXml(xml: string, limits: NfeLimits): XNode {
  const s = preflight(xml, limits);
  const n = s.length;
  let i = 0;

  const decl = XML_DECL.exec(s);
  if (decl) {
    if (decl[3] && !/^utf-?8$/i.test(decl[3])) throw new NfeReject("FORBIDDEN_ENCODING");
    i = decl[0].length;
  } else if (s.startsWith("<?xml") && isWs(s.charCodeAt(5))) {
    throw new NfeReject("MALFORMED");
  }

  let root: XNode | null = null;
  let rootClosed = false;
  let nodes = 0;
  const stack: XNode[] = [];
  const qnames: string[] = [];
  // Namespace scopes, one per open element. A scope is shared with the parent unless the
  // element declares something, so the common case allocates nothing.
  const rootScope = new Map<string, string>([["xml", XML_NS]]);
  const scopes: Map<string, string>[] = [];

  const appendText = (t: string) => {
    const top = stack[stack.length - 1];
    const room = limits.maxTextChars - top.text.length;
    if (room > 0) top.text += t.length > room ? t.slice(0, room) : t;
  };

  while (i < n) {
    if (s.charCodeAt(i) !== 0x3c /* < */) {
      let j = s.indexOf("<", i);
      if (j === -1) j = n;
      const raw = s.slice(i, j);
      if (stack.length === 0) {
        if (raw.trim().length !== 0) throw new NfeReject("MALFORMED");
      } else {
        if (raw.indexOf("]]>") !== -1) throw new NfeReject("MALFORMED");
        appendText(decodeEntities(raw));
      }
      i = j;
      continue;
    }

    if (s.startsWith("<!--", i)) {
      const end = s.indexOf("-->", i + 4);
      if (end === -1 || s.slice(i + 4, end).indexOf("--") !== -1) throw new NfeReject("MALFORMED");
      i = end + 3;
      continue;
    }
    if (s.startsWith("<![CDATA[", i)) {
      if (stack.length === 0) throw new NfeReject("MALFORMED");
      const end = s.indexOf("]]>", i + 9);
      if (end === -1) throw new NfeReject("MALFORMED");
      appendText(s.slice(i + 9, end));
      i = end + 3;
      continue;
    }
    if (s.startsWith("<!", i)) throw new NfeReject("FORBIDDEN_DTD");
    if (s.startsWith("<?", i)) throw new NfeReject("FORBIDDEN_PI");

    if (s.charCodeAt(i + 1) === 0x2f /* / */) {
      NAME.lastIndex = i + 2;
      const m = NAME.exec(s);
      if (!m || stack.length === 0 || qnames[qnames.length - 1] !== m[0]) throw new NfeReject("MALFORMED");
      i = NAME.lastIndex;
      while (i < n && isWs(s.charCodeAt(i))) i++;
      if (s.charCodeAt(i) !== 0x3e /* > */) throw new NfeReject("MALFORMED");
      i++;
      stack.pop();
      qnames.pop();
      scopes.pop();
      if (stack.length === 0) rootClosed = true;
      continue;
    }

    // Start tag.
    NAME.lastIndex = i + 1;
    const m = NAME.exec(s);
    if (!m) throw new NfeReject("MALFORMED");
    if (rootClosed) throw new NfeReject("MALFORMED");
    if (++nodes > limits.maxNodes) throw new NfeReject("LIMIT_NODES");
    if (stack.length + 1 > limits.maxDepth) throw new NfeReject("LIMIT_DEPTH");
    const node: XNode = { name: localName(m[0]), ns: null, attrs: Object.create(null) as Record<string, string>, children: [], text: "" };
    i = NAME.lastIndex;
    const seen = new Set<string>();
    const parentScope = scopes.length > 0 ? scopes[scopes.length - 1] : rootScope;
    let scope = parentScope;
    let prefixedAttrs: string[] | null = null;
    let selfClosing = false;
    for (;;) {
      const hadWs = i < n && isWs(s.charCodeAt(i));
      while (i < n && isWs(s.charCodeAt(i))) i++;
      if (i >= n) throw new NfeReject("MALFORMED");
      const c = s.charCodeAt(i);
      if (c === 0x3e) {
        i++;
        break;
      }
      if (c === 0x2f) {
        if (s.charCodeAt(i + 1) !== 0x3e) throw new NfeReject("MALFORMED");
        i += 2;
        selfClosing = true;
        break;
      }
      if (!hadWs) throw new NfeReject("MALFORMED");
      NAME.lastIndex = i;
      const a = NAME.exec(s);
      if (!a) throw new NfeReject("MALFORMED");
      i = NAME.lastIndex;
      while (i < n && isWs(s.charCodeAt(i))) i++;
      if (s.charCodeAt(i) !== 0x3d /* = */) throw new NfeReject("MALFORMED");
      i++;
      while (i < n && isWs(s.charCodeAt(i))) i++;
      const q = s.charCodeAt(i);
      if (q !== 0x22 && q !== 0x27) throw new NfeReject("MALFORMED");
      const close = s.indexOf(q === 0x22 ? '"' : "'", i + 1);
      if (close === -1) throw new NfeReject("MALFORMED");
      const rawValue = s.slice(i + 1, close);
      if (rawValue.indexOf("<") !== -1) throw new NfeReject("MALFORMED");
      i = close + 1;
      if (seen.has(a[0])) throw new NfeReject("MALFORMED");
      seen.add(a[0]);
      if (seen.size > limits.maxAttrsPerElement) throw new NfeReject("LIMIT_ATTRS");
      // Attribute-value normalisation (XML 1.0 §3.3.3): literal whitespace becomes a space.
      const value = decodeEntities(rawValue.replace(/[\t\n]/g, " "));
      if (a[0] === "xmlns" || a[0].startsWith("xmlns:")) {
        // Namespace declaration (Namespaces in XML 1.0 §3). "" is the default-namespace key.
        const prefix = a[0] === "xmlns" ? "" : a[0].slice(6);
        const uri = value.trim();
        if (uri.length > MAX_NS_URI_CHARS) throw new NfeReject("MALFORMED");
        if (prefix === "xmlns" || uri === XMLNS_NS) throw new NfeReject("MALFORMED");
        if ((prefix === "xml") !== (uri === XML_NS)) throw new NfeReject("MALFORMED");
        if (prefix !== "" && uri === "") throw new NfeReject("MALFORMED");
        if (scope === parentScope) scope = new Map(parentScope);
        if (uri === "") scope.delete("");
        else scope.set(prefix, uri);
        continue;
      }
      const colon = a[0].indexOf(":");
      if (colon !== -1) {
        // Namespaced attributes are checked for a bound prefix and then ignored: the NF-e
        // layout has none, and keeping them under their local name would let `x:Id` shadow `Id`.
        (prefixedAttrs || (prefixedAttrs = [])).push(a[0]);
        continue;
      }
      node.attrs[a[0]] = value.length > limits.maxTextChars ? value.slice(0, limits.maxTextChars) : value;
    }

    // Resolve the element's namespace only now: declarations may follow other attributes.
    const ec = m[0].indexOf(":");
    if (ec === -1) {
      node.ns = scope.get("") ?? null;
    } else {
      const uri = scope.get(m[0].slice(0, ec));
      if (uri === undefined || uri === XMLNS_NS) throw new NfeReject("MALFORMED");
      node.ns = uri;
    }
    if (prefixedAttrs) {
      const expanded = new Set<string>();
      for (const q of prefixedAttrs) {
        const c = q.indexOf(":");
        const uri = scope.get(q.slice(0, c));
        if (uri === undefined) throw new NfeReject("MALFORMED");
        const key = `${uri}\u0000${q.slice(c + 1)}`;
        if (expanded.has(key)) throw new NfeReject("MALFORMED");
        expanded.add(key);
      }
    }

    if (stack.length === 0) root = node;
    else stack[stack.length - 1].children.push(node);
    if (selfClosing) {
      if (stack.length === 0) rootClosed = true;
    } else {
      stack.push(node);
      qnames.push(m[0]);
      scopes.push(scope);
    }
  }

  if (!root || stack.length !== 0 || !rootClosed) throw new NfeReject("MALFORMED");
  return root;
}
