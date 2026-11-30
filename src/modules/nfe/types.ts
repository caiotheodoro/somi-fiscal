/**
 * NF-e upload module — shared types.
 *
 * Scope: extraction of declared fiscal-document fields in the browser. This module
 * performs NO statutory tax computation; contabench is the only tax engine.
 */

export type NfeErrorCode =
  | "EMPTY"
  | "TOO_LARGE"
  | "FILE_TYPE"
  | "READ_FAILED"
  | "FORBIDDEN_DTD"
  | "FORBIDDEN_ENTITY"
  | "FORBIDDEN_PI"
  | "FORBIDDEN_ENCODING"
  | "FORBIDDEN_CHAR"
  | "FORBIDDEN_XINCLUDE"
  | "MALFORMED"
  | "LIMIT_DEPTH"
  | "LIMIT_NODES"
  | "LIMIT_ATTRS"
  | "LIMIT_ITEMS"
  | "NOT_NFE"
  | "WRONG_NAMESPACE"
  | "DUPLICATE_ELEMENT"
  | "MULTIPLE_NFE"
  | "UNSUPPORTED_MODEL"
  | "PARSER_DISAGREEMENT";

export interface NfeLimits {
  /** Maximum UTF-8 size of the document. */
  maxBytes: number;
  /** Maximum element nesting depth. */
  maxDepth: number;
  /** Maximum number of elements in the document. */
  maxNodes: number;
  /** Maximum attributes on one element. */
  maxAttrsPerElement: number;
  /** Maximum `det` items (the NF-e layout itself caps at 990). */
  maxItems: number;
  /** Characters of text kept per element; the excess is discarded, never stored. */
  maxTextChars: number;
}

/** Minimal tree both parsers are reduced to. Namespace prefixes and xmlns attributes are dropped. */
export interface XNode {
  /** Local name (prefix removed). */
  name: string;
  /** Resolved namespace URI; null when the element is in no namespace. */
  ns: string | null;
  attrs: Record<string, string>;
  children: XNode[];
  text: string;
}

export interface NfeError {
  code: NfeErrorCode;
  /** Mensagem em pt-BR. Never contains document content. */
  message: string;
}

export interface NfeWarning {
  code:
    | "FIELD_INVALID"
    | "TOTAL_MISMATCH"
    | "SIGNATURE_NOT_VERIFIED"
    | "NOT_AUTHORIZED_STATUS"
    | "HOMOLOGATION"
    | "NO_PROTOCOL";
  /** Field path such as `det[2].ICMS.pICMS`; never the value. */
  field?: string;
  message: string;
}

export type PartyIdKind = "CNPJ" | "CPF" | "FOREIGN" | "NONE";

export interface MaskedParty {
  idKind: PartyIdKind;
  /** Fully masked, e.g. `**.***.***\/****-**`. Digits of the identifier are never kept. */
  idMasked: string | null;
  uf: string | null;
  /** Emitente only: 1 Simples, 2 Simples excesso, 3 regime normal, 4 MEI. */
  crt?: string | null;
  /** Destinatário only. */
  indIEDest?: string | null;
}

export interface IcmsFields {
  group: string | null;
  orig: string | null;
  cst: string | null;
  csosn: string | null;
  vBC: string | null;
  pRedBC: string | null;
  pICMS: string | null;
  vICMS: string | null;
  vICMSST: string | null;
  vICMSDeson: string | null;
  vFCP: string | null;
}

export interface IpiFields {
  cst: string | null;
  vBC: string | null;
  pIPI: string | null;
  vIPI: string | null;
}

export interface PisCofinsFields {
  cst: string | null;
  vBC: string | null;
  /** pPIS or pCOFINS, percent as declared. */
  pAliq: string | null;
  /** vPIS or vCOFINS. */
  vTrib: string | null;
}

export interface IssqnFields {
  vBC: string | null;
  vAliq: string | null;
  vISSQN: string | null;
  cListServ: string | null;
}

export interface IsFields {
  cst: string | null;
  cClassTrib: string | null;
  vBC: string | null;
  pIS: string | null;
  vIS: string | null;
}

/** Reform group (IBS/CBS) as declared in the document, when present. */
export interface IbsCbsFields {
  cst: string | null;
  cClassTrib: string | null;
  vBC: string | null;
  pIBSUF: string | null;
  pRedAliqIBSUF: string | null;
  vIBSUF: string | null;
  pIBSMun: string | null;
  pRedAliqIBSMun: string | null;
  vIBSMun: string | null;
  vIBS: string | null;
  pCBS: string | null;
  pRedAliqCBS: string | null;
  vCBS: string | null;
}

export interface NfeItem {
  nItem: number | null;
  /** Product description: truncated, long digit runs and CPF/CNPJ patterns masked. */
  xProd: string | null;
  ncm: string | null;
  cest: string | null;
  cfop: string | null;
  uCom: string | null;
  qCom: string | null;
  vUnCom: string | null;
  vProd: string | null;
  vDesc: string | null;
  vFrete: string | null;
  vSeg: string | null;
  vOutro: string | null;
  /** "1" when the item composes the invoice total. */
  indTot: string | null;
  icms: IcmsFields | null;
  ipi: IpiFields | null;
  pis: PisCofinsFields | null;
  cofins: PisCofinsFields | null;
  issqn: IssqnFields | null;
  is: IsFields | null;
  ibscbs: IbsCbsFields | null;
}

export interface NfeTotals {
  vBC: string | null;
  vICMS: string | null;
  vICMSDeson: string | null;
  vFCP: string | null;
  vST: string | null;
  vProd: string | null;
  vFrete: string | null;
  vSeg: string | null;
  vDesc: string | null;
  vII: string | null;
  vIPI: string | null;
  vPIS: string | null;
  vCOFINS: string | null;
  vOutro: string | null;
  vNF: string | null;
  issqn: { vServ: string | null; vBC: string | null; vISS: string | null; vPIS: string | null; vCOFINS: string | null } | null;
  vIS: string | null;
  ibscbs: { vBC: string | null; vIBS: string | null; vCBS: string | null } | null;
  vNFTot: string | null;
}

export interface NfeSummary {
  schema: "somi.nfe-summary/1";
  layoutVersion: string | null;
  /** "55" NF-e or "65" NFC-e. */
  model: "55" | "65";
  /** Access key with CNPJ, série, número, código and DV masked; only UF, AAMM and modelo are kept. */
  accessKeyMasked: string | null;
  /** Emission date only (YYYY-MM-DD); time and offset are dropped. */
  emissionDate: string | null;
  natOp: string | null;
  tpNF: string | null;
  idDest: string | null;
  finNFe: string | null;
  indFinal: string | null;
  /** "1" produção, "2" homologação. */
  tpAmb: string | null;
  emit: MaskedParty;
  dest: MaskedParty;
  items: NfeItem[];
  totals: NfeTotals;
  /** XML-DSig block present. It is NEVER cryptographically verified by this module. */
  signaturePresent: boolean;
  signatureVerified: false;
  /** protNFe/infProt/cStat as declared in the file (e.g. "100"); not checked against SEFAZ. */
  protocolStatus: string | null;
}

export type NfeParserEngine = "scanner" | "scanner+dom";

export type NfeParseResult =
  | { ok: true; summary: NfeSummary; warnings: NfeWarning[]; engine: NfeParserEngine }
  | { ok: false; error: NfeError };

/** Subset of the contabench `evaluate_transition` facts this module is willing to draft. */
export interface OracleFactsDraft {
  status: "draft_requires_human_confirmation";
  facts: {
    operation_kind: "goods" | "service" | null;
    net_price_ex_tax_brl: string | null;
    regime: "lucro_real" | "lucro_presumido" | null;
    legacy_icms_or_iss_rate: string | null;
    legacy_ipi_rate: string | null;
    is_export: boolean | null;
    /** Legal classification — never inferred from the document. */
    lc214_reduction_pct: null;
    /** Legal classification — never inferred from the document. */
    selective_tax_category: null;
  };
  /** Per field: how the draft value was read from the document (pt-BR). */
  basis: Record<string, string>;
  /** Fields a human must fill or confirm before anything is sent to the engine. */
  unresolved: string[];
}
