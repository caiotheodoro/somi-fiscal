/**
 * Allow-list extraction from the reduced tree. Only the fields named here ever
 * leave the parser; names, addresses, IE, e-mail, phone, infAdic, transport,
 * payment and signature material are never read into the summary.
 */
import { NfeReject } from "./limits";
import { classifyTaxId, maskAccessKey, scrubFreeText } from "./mask";
import { fromCentavos, isDecimal, sumCentavos, toCentavos } from "./money";
import type {
  IbsCbsFields,
  IcmsFields,
  IpiFields,
  IsFields,
  IssqnFields,
  MaskedParty,
  NfeItem,
  NfeLimits,
  NfeSummary,
  NfeTotals,
  NfeWarning,
  PisCofinsFields,
  XNode,
} from "./types";

export const NFE_NS = "http://www.portalfiscal.inf.br/nfe";
const DSIG_NS = "http://www.w3.org/2000/09/xmldsig#";

/**
 * The single child with this local name in the given namespace. Elements in any other
 * namespace are invisible to the extractor, and a repeated element rejects the document:
 * every name read through here occurs at most once in the layout, so a second copy is
 * either a broken file or a decoy, and neither "first wins" nor "last wins" is safe.
 */
function child(node: XNode | null, name: string, ns: string = NFE_NS): XNode | null {
  if (!node) return null;
  let hit: XNode | null = null;
  for (const c of node.children) {
    if (c.name !== name || c.ns !== ns) continue;
    if (hit) throw new NfeReject("DUPLICATE_ELEMENT");
    hit = c;
  }
  return hit;
}

function childrenOf(node: XNode | null, name: string): XNode[] {
  return node ? node.children.filter((c) => c.name === name && c.ns === NFE_NS) : [];
}

function path(node: XNode | null, ...names: string[]): XNode | null {
  let cur = node;
  for (const n of names) cur = child(cur, n);
  return cur;
}

function collect(node: XNode, name: string, maxDepth: number, out: XNode[]): void {
  if (maxDepth < 0) return;
  for (const c of node.children) {
    if (c.name === name && c.ns === NFE_NS) out.push(c);
    else collect(c, name, maxDepth - 1, out);
  }
}

function raw(node: XNode | null, name: string): string | null {
  const c = child(node, name);
  if (!c || c.children.length > 0) return null;
  const t = c.text.trim();
  return t === "" ? null : t;
}

type Warn = (field: string) => void;

function pick(node: XNode | null, name: string, re: RegExp, field: string, warn: Warn): string | null {
  const v = raw(node, name);
  if (v === null) return null;
  if (!re.test(v)) {
    warn(field);
    return null;
  }
  return v;
}

function dec(node: XNode | null, name: string, field: string, warn: Warn): string | null {
  const v = raw(node, name);
  if (v === null) return null;
  if (!isDecimal(v)) {
    warn(field);
    return null;
  }
  return v;
}

const UF = /^[A-Z]{2}$/;
const D1 = /^[0-9]$/;
const CST = /^[0-9]{2,3}$/;

function party(node: XNode | null, base: string, warn: Warn): MaskedParty {
  // Identifier text is consulted for presence only; it is never copied out.
  const id = classifyTaxId(
    node && child(node, "CNPJ") ? child(node, "CNPJ")!.text : null,
    node && child(node, "CPF") ? child(node, "CPF")!.text : null,
    node && child(node, "idEstrangeiro") ? child(node, "idEstrangeiro")!.text : null,
  );
  const ender = child(node, base === "emit" ? "enderEmit" : "enderDest");
  return { idKind: id.kind, idMasked: id.masked, uf: pick(ender, "UF", UF, `${base}.UF`, warn) };
}

/** The one variant group under ICMS/PIS/COFINS (ICMS00, PISAliq, ...); the layout is a choice of exactly one. */
function firstGroup(node: XNode | null): XNode | null {
  if (!node) return null;
  const own = node.children.filter((c) => c.ns === NFE_NS);
  if (own.length > 1) throw new NfeReject("DUPLICATE_ELEMENT");
  return own.length === 1 ? own[0] : null;
}

function icms(imposto: XNode | null, f: string, warn: Warn): IcmsFields | null {
  const g = firstGroup(child(imposto, "ICMS"));
  if (!g) return null;
  const p = `${f}.ICMS`;
  return {
    group: /^ICMS[A-Za-z0-9]{2,8}$/.test(g.name) ? g.name : null,
    orig: pick(g, "orig", D1, `${p}.orig`, warn),
    cst: pick(g, "CST", CST, `${p}.CST`, warn),
    csosn: pick(g, "CSOSN", /^[0-9]{3}$/, `${p}.CSOSN`, warn),
    vBC: dec(g, "vBC", `${p}.vBC`, warn),
    pRedBC: dec(g, "pRedBC", `${p}.pRedBC`, warn),
    pICMS: dec(g, "pICMS", `${p}.pICMS`, warn),
    vICMS: dec(g, "vICMS", `${p}.vICMS`, warn),
    vICMSST: dec(g, "vICMSST", `${p}.vICMSST`, warn),
    vICMSDeson: dec(g, "vICMSDeson", `${p}.vICMSDeson`, warn),
    vFCP: dec(g, "vFCP", `${p}.vFCP`, warn),
  };
}

function ipi(imposto: XNode | null, f: string, warn: Warn): IpiFields | null {
  const top = child(imposto, "IPI");
  if (!top) return null;
  const g = child(top, "IPITrib") || child(top, "IPINT");
  const p = `${f}.IPI`;
  return {
    cst: pick(g, "CST", CST, `${p}.CST`, warn),
    vBC: dec(g, "vBC", `${p}.vBC`, warn),
    pIPI: dec(g, "pIPI", `${p}.pIPI`, warn),
    vIPI: dec(g, "vIPI", `${p}.vIPI`, warn),
  };
}

function pisCofins(imposto: XNode | null, tag: "PIS" | "COFINS", f: string, warn: Warn): PisCofinsFields | null {
  const g = firstGroup(child(imposto, tag));
  if (!g) return null;
  const p = `${f}.${tag}`;
  return {
    cst: pick(g, "CST", CST, `${p}.CST`, warn),
    vBC: dec(g, "vBC", `${p}.vBC`, warn),
    pAliq: dec(g, `p${tag}`, `${p}.p${tag}`, warn),
    vTrib: dec(g, `v${tag}`, `${p}.v${tag}`, warn),
  };
}

function issqn(imposto: XNode | null, f: string, warn: Warn): IssqnFields | null {
  const g = child(imposto, "ISSQN");
  if (!g) return null;
  const p = `${f}.ISSQN`;
  return {
    vBC: dec(g, "vBC", `${p}.vBC`, warn),
    vAliq: dec(g, "vAliq", `${p}.vAliq`, warn),
    vISSQN: dec(g, "vISSQN", `${p}.vISSQN`, warn),
    cListServ: pick(g, "cListServ", /^[0-9]{2}\.[0-9]{2}$/, `${p}.cListServ`, warn),
  };
}

function seletivo(imposto: XNode | null, f: string, warn: Warn): IsFields | null {
  const g = child(imposto, "IS");
  if (!g) return null;
  const p = `${f}.IS`;
  return {
    cst: pick(g, "CSTIS", CST, `${p}.CSTIS`, warn),
    cClassTrib: pick(g, "cClassTribIS", /^[0-9]{6}$/, `${p}.cClassTribIS`, warn),
    vBC: dec(g, "vBCIS", `${p}.vBCIS`, warn),
    pIS: dec(g, "pIS", `${p}.pIS`, warn),
    vIS: dec(g, "vIS", `${p}.vIS`, warn),
  };
}

function ibscbs(imposto: XNode | null, f: string, warn: Warn): IbsCbsFields | null {
  const top = child(imposto, "IBSCBS");
  if (!top) return null;
  const p = `${f}.IBSCBS`;
  const g = child(top, "gIBSCBS");
  const uf = child(g, "gIBSUF");
  const mun = child(g, "gIBSMun");
  const cbs = child(g, "gCBS");
  return {
    cst: pick(top, "CST", CST, `${p}.CST`, warn),
    cClassTrib: pick(top, "cClassTrib", /^[0-9]{6}$/, `${p}.cClassTrib`, warn),
    vBC: dec(g, "vBC", `${p}.vBC`, warn),
    pIBSUF: dec(uf, "pIBSUF", `${p}.pIBSUF`, warn),
    pRedAliqIBSUF: dec(child(uf, "gRed"), "pRedAliq", `${p}.gIBSUF.pRedAliq`, warn),
    vIBSUF: dec(uf, "vIBSUF", `${p}.vIBSUF`, warn),
    pIBSMun: dec(mun, "pIBSMun", `${p}.pIBSMun`, warn),
    pRedAliqIBSMun: dec(child(mun, "gRed"), "pRedAliq", `${p}.gIBSMun.pRedAliq`, warn),
    vIBSMun: dec(mun, "vIBSMun", `${p}.vIBSMun`, warn),
    vIBS: dec(g, "vIBS", `${p}.vIBS`, warn),
    pCBS: dec(cbs, "pCBS", `${p}.pCBS`, warn),
    pRedAliqCBS: dec(child(cbs, "gRed"), "pRedAliq", `${p}.gCBS.pRedAliq`, warn),
    vCBS: dec(cbs, "vCBS", `${p}.vCBS`, warn),
  };
}

function item(det: XNode, index: number, warn: Warn): NfeItem {
  const f = `det[${index + 1}]`;
  const prod = child(det, "prod");
  const imposto = child(det, "imposto");
  const nItemRaw = det.attrs.nItem;
  const nItem = typeof nItemRaw === "string" && /^[0-9]{1,3}$/.test(nItemRaw) ? Number(nItemRaw) : null;
  if (nItem === null) warn(`${f}.nItem`);
  return {
    nItem,
    xProd: scrubFreeText(raw(prod, "xProd")),
    ncm: pick(prod, "NCM", /^(?:[0-9]{2}|[0-9]{8})$/, `${f}.NCM`, warn),
    cest: pick(prod, "CEST", /^[0-9]{7}$/, `${f}.CEST`, warn),
    cfop: pick(prod, "CFOP", /^[1-7][0-9]{3}$/, `${f}.CFOP`, warn),
    uCom: pick(prod, "uCom", /^[A-Za-z0-9À-ÿ .\-\/²³]{1,6}$/, `${f}.uCom`, warn),
    qCom: dec(prod, "qCom", `${f}.qCom`, warn),
    vUnCom: dec(prod, "vUnCom", `${f}.vUnCom`, warn),
    vProd: dec(prod, "vProd", `${f}.vProd`, warn),
    vDesc: dec(prod, "vDesc", `${f}.vDesc`, warn),
    vFrete: dec(prod, "vFrete", `${f}.vFrete`, warn),
    vSeg: dec(prod, "vSeg", `${f}.vSeg`, warn),
    vOutro: dec(prod, "vOutro", `${f}.vOutro`, warn),
    indTot: pick(prod, "indTot", /^[01]$/, `${f}.indTot`, warn),
    icms: icms(imposto, f, warn),
    ipi: ipi(imposto, f, warn),
    pis: pisCofins(imposto, "PIS", f, warn),
    cofins: pisCofins(imposto, "COFINS", f, warn),
    issqn: issqn(imposto, f, warn),
    is: seletivo(imposto, f, warn),
    ibscbs: ibscbs(imposto, f, warn),
  };
}

function totals(total: XNode | null, warn: Warn): NfeTotals {
  const t = child(total, "ICMSTot");
  const d = (name: string) => dec(t, name, `total.ICMSTot.${name}`, warn);
  const iss = child(total, "ISSQNtot");
  const ibs = child(total, "IBSCBSTot");
  return {
    vBC: d("vBC"),
    vICMS: d("vICMS"),
    vICMSDeson: d("vICMSDeson"),
    vFCP: d("vFCP"),
    vST: d("vST"),
    vProd: d("vProd"),
    vFrete: d("vFrete"),
    vSeg: d("vSeg"),
    vDesc: d("vDesc"),
    vII: d("vII"),
    vIPI: d("vIPI"),
    vPIS: d("vPIS"),
    vCOFINS: d("vCOFINS"),
    vOutro: d("vOutro"),
    vNF: d("vNF"),
    issqn: iss
      ? {
          vServ: dec(iss, "vServ", "total.ISSQNtot.vServ", warn),
          vBC: dec(iss, "vBC", "total.ISSQNtot.vBC", warn),
          vISS: dec(iss, "vISS", "total.ISSQNtot.vISS", warn),
          vPIS: dec(iss, "vPIS", "total.ISSQNtot.vPIS", warn),
          vCOFINS: dec(iss, "vCOFINS", "total.ISSQNtot.vCOFINS", warn),
        }
      : null,
    vIS: dec(child(total, "ISTot"), "vIS", "total.ISTot.vIS", warn),
    ibscbs: ibs
      ? {
          vBC: dec(ibs, "vBCIBSCBS", "total.IBSCBSTot.vBCIBSCBS", warn),
          vIBS: dec(child(ibs, "gIBS"), "vIBS", "total.IBSCBSTot.gIBS.vIBS", warn),
          vCBS: dec(child(ibs, "gCBS"), "vCBS", "total.IBSCBSTot.gCBS.vCBS", warn),
        }
      : null,
    vNFTot: dec(total, "vNFTot", "total.vNFTot", warn),
  };
}

const ROOTS = new Set(["nfeProc", "NFe", "enviNFe", "procNFe"]);

export function extractNfe(root: XNode, limits: NfeLimits): { summary: NfeSummary; warnings: NfeWarning[] } {
  if (!ROOTS.has(root.name)) throw new NfeReject("NOT_NFE");
  if (root.ns !== NFE_NS) throw new NfeReject("WRONG_NAMESPACE");
  const found: XNode[] = [];
  if (root.name === "NFe") {
    if (childrenOf(root, "infNFe").length > 1) throw new NfeReject("MALFORMED");
    const inf = child(root, "infNFe");
    if (inf) found.push(inf);
  } else {
    const nfes: XNode[] = [];
    collect(root, "NFe", 1, nfes);
    if (nfes.length > 1) throw new NfeReject("MULTIPLE_NFE");
    if (nfes.length === 1) {
      if (childrenOf(nfes[0], "infNFe").length > 1) throw new NfeReject("MALFORMED");
      const inf = child(nfes[0], "infNFe");
      if (inf) found.push(inf);
    }
  }
  if (found.length !== 1) throw new NfeReject("NOT_NFE");
  const inf = found[0];
  const nfeNode = root.name === "NFe" ? root : (() => {
    const a: XNode[] = [];
    collect(root, "NFe", 1, a);
    return a[0];
  })();

  const warnings: NfeWarning[] = [];
  const invalid = new Set<string>();
  const warn: Warn = (field) => {
    if (invalid.has(field) || invalid.size >= 50) return;
    invalid.add(field);
    warnings.push({ code: "FIELD_INVALID", field, message: `Campo ${field} fora do formato esperado; ignorado.` });
  };

  const ide = child(inf, "ide");
  const mod = raw(ide, "mod");
  if (mod !== "55" && mod !== "65") throw new NfeReject(mod === null ? "NOT_NFE" : "UNSUPPORTED_MODEL");

  const dets = childrenOf(inf, "det");
  if (dets.length === 0) throw new NfeReject("NOT_NFE");
  if (dets.length > limits.maxItems) throw new NfeReject("LIMIT_ITEMS");
  const items = dets.map((d, k) => item(d, k, warn));

  const emitNode = child(inf, "emit");
  const destNode = child(inf, "dest");
  const emit = party(emitNode, "emit", warn);
  emit.crt = pick(emitNode, "CRT", /^[1-4]$/, "emit.CRT", warn);
  const dest = party(destNode, "dest", warn);
  dest.indIEDest = pick(destNode, "indIEDest", /^[129]$/, "dest.indIEDest", warn);

  const dh = raw(ide, "dhEmi");
  const dateMatch = dh === null ? null : /^([0-9]{4}-[0-9]{2}-[0-9]{2})(?:T|$)/.exec(dh);
  if (dh !== null && !dateMatch) warn("ide.dhEmi");

  const tot = totals(child(inf, "total"), warn);
  const tpAmb = pick(ide, "tpAmb", /^[12]$/, "ide.tpAmb", warn);

  const prot = path(root, "protNFe", "infProt");
  const protocolStatus = pick(prot, "cStat", /^[0-9]{3}$/, "protNFe.cStat", warn);
  const signaturePresent = child(nfeNode, "Signature", DSIG_NS) !== null;

  // Document-internal reconciliation only (declared items vs. declared total).
  const composing = items.filter((it) => it.indTot !== "0" && it.issqn === null);
  const itemSum = sumCentavos(composing.map((it) => it.vProd));
  const declared = toCentavos(tot.vProd);
  if (itemSum !== null && declared !== null && itemSum !== declared) {
    warnings.push({
      code: "TOTAL_MISMATCH",
      field: "total.ICMSTot.vProd",
      message: `Soma de vProd dos itens (${fromCentavos(itemSum)}) difere do total declarado (${fromCentavos(declared)}).`,
    });
  }
  if (signaturePresent) {
    warnings.push({ code: "SIGNATURE_NOT_VERIFIED", message: "A assinatura digital do XML não é verificada neste navegador." });
  }
  if (tpAmb === "2") warnings.push({ code: "HOMOLOGATION", message: "Documento emitido em ambiente de homologação (sem valor fiscal)." });
  if (prot === null) warnings.push({ code: "NO_PROTOCOL", message: "XML sem protocolo de autorização (protNFe)." });
  else if (protocolStatus !== "100" && protocolStatus !== "150") {
    warnings.push({ code: "NOT_AUTHORIZED_STATUS", field: "protNFe.cStat", message: "O protocolo no arquivo não indica uso autorizado." });
  }

  const versao = inf.attrs.versao;
  const summary: NfeSummary = {
    schema: "somi.nfe-summary/1",
    layoutVersion: typeof versao === "string" && /^[0-9]\.[0-9]{2}$/.test(versao) ? versao : null,
    model: mod,
    accessKeyMasked: maskAccessKey(typeof inf.attrs.Id === "string" ? inf.attrs.Id : null),
    emissionDate: dateMatch ? dateMatch[1] : null,
    natOp: scrubFreeText(raw(ide, "natOp"), 60),
    tpNF: pick(ide, "tpNF", /^[01]$/, "ide.tpNF", warn),
    idDest: pick(ide, "idDest", /^[123]$/, "ide.idDest", warn),
    finNFe: pick(ide, "finNFe", /^[1-6]$/, "ide.finNFe", warn),
    indFinal: pick(ide, "indFinal", /^[01]$/, "ide.indFinal", warn),
    tpAmb,
    emit,
    dest,
    items,
    totals: tot,
    signaturePresent,
    signatureVerified: false,
    protocolStatus,
  };
  return { summary, warnings };
}
