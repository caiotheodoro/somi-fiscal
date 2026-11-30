/**
 * Optional second opinion from the platform DOMParser.
 *
 * Only ever called with input that already passed `scanXml` (no DTD, no custom
 * entities, no PIs). The resulting tree is reduced to the same `XNode` shape so
 * that the extraction can be compared field-for-field against the scanner.
 */
import { NfeReject } from "./limits";
import type { NfeLimits, XNode } from "./types";

/** Structural subset of the DOM used here, so tests can inject a fake. */
export interface DomNodeLike {
  nodeType: number;
  nodeName: string;
  localName?: string | null;
  namespaceURI?: string | null;
  nodeValue?: string | null;
  childNodes: ArrayLike<DomNodeLike>;
  attributes?: ArrayLike<{ name: string; value: string }> | null;
}
export interface DomDocumentLike {
  doctype?: unknown;
  documentElement: DomNodeLike | null;
  childNodes: ArrayLike<DomNodeLike>;
  getElementsByTagName(name: string): ArrayLike<unknown>;
}
export interface DomParserLike {
  parseFromString(text: string, mime: "application/xml"): DomDocumentLike;
}

const ELEMENT = 1;
const TEXT = 3;
const CDATA = 4;
const ENTITY_REF = 5;
const PI = 7;
const COMMENT = 8;
const DOCTYPE = 10;

function strip(qname: string): string {
  const i = qname.indexOf(":");
  return i === -1 ? qname : qname.slice(i + 1);
}

export function getPlatformDomParser(): DomParserLike | null {
  const Ctor = (globalThis as { DOMParser?: new () => DomParserLike }).DOMParser;
  if (typeof Ctor !== "function") return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export function domToXNode(xmlAlreadyScanned: string, parser: DomParserLike, limits: NfeLimits): XNode {
  let doc: DomDocumentLike;
  try {
    doc = parser.parseFromString(xmlAlreadyScanned, "application/xml");
  } catch {
    throw new NfeReject("MALFORMED");
  }
  if (!doc || !doc.documentElement) throw new NfeReject("MALFORMED");
  if (doc.doctype) throw new NfeReject("FORBIDDEN_DTD");
  if (doc.getElementsByTagName("parsererror").length > 0) throw new NfeReject("MALFORMED");
  for (let k = 0; k < doc.childNodes.length; k++) {
    const t = doc.childNodes[k].nodeType;
    if (t === DOCTYPE) throw new NfeReject("FORBIDDEN_DTD");
    if (t === PI) throw new NfeReject("FORBIDDEN_PI");
  }

  let nodes = 0;
  const convert = (el: DomNodeLike, depth: number): XNode => {
    if (++nodes > limits.maxNodes) throw new NfeReject("LIMIT_NODES");
    if (depth > limits.maxDepth) throw new NfeReject("LIMIT_DEPTH");
    const ns = typeof el.namespaceURI === "string" && el.namespaceURI !== "" ? el.namespaceURI : null;
    const out: XNode = { name: el.localName || strip(el.nodeName), ns, attrs: Object.create(null) as Record<string, string>, children: [], text: "" };
    const attrs = el.attributes;
    if (attrs) {
      if (attrs.length > limits.maxAttrsPerElement) throw new NfeReject("LIMIT_ATTRS");
      for (let k = 0; k < attrs.length; k++) {
        const a = attrs[k];
        // Same rule as the scanner: declarations and namespaced attributes are not data.
        if (a.name === "xmlns" || a.name.indexOf(":") !== -1) continue;
        out.attrs[a.name] = a.value.length > limits.maxTextChars ? a.value.slice(0, limits.maxTextChars) : a.value;
      }
    }
    for (let k = 0; k < el.childNodes.length; k++) {
      const c = el.childNodes[k];
      switch (c.nodeType) {
        case ELEMENT:
          out.children.push(convert(c, depth + 1));
          break;
        case TEXT:
        case CDATA: {
          const room = limits.maxTextChars - out.text.length;
          const v = c.nodeValue || "";
          if (room > 0) out.text += v.length > room ? v.slice(0, room) : v;
          break;
        }
        case COMMENT:
          break;
        case PI:
          throw new NfeReject("FORBIDDEN_PI");
        case ENTITY_REF:
          throw new NfeReject("FORBIDDEN_ENTITY");
        default:
          throw new NfeReject("MALFORMED");
      }
    }
    return out;
  };
  return convert(doc.documentElement, 1);
}
