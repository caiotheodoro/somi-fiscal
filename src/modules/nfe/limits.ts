import type { NfeErrorCode, NfeLimits } from "./types";

export const DEFAULT_LIMITS: Readonly<NfeLimits> = Object.freeze({
  // 2 MiB, not the 1 MiB the threat model suggests: a 990-item note carrying the IBS/CBS groups
  // measures 1.18-1.40 MB in the synthetic fixture. Callers may tighten it, never loosen it.
  maxBytes: 2 * 1024 * 1024,
  maxDepth: 24,
  maxNodes: 120_000,
  maxAttrsPerElement: 16,
  maxItems: 990,
  maxTextChars: 4096,
});

const MESSAGES: Record<NfeErrorCode, string> = {
  EMPTY: "Arquivo vazio.",
  TOO_LARGE: "Arquivo acima do limite de tamanho aceito.",
  FILE_TYPE: "Tipo de arquivo não aceito. Envie o XML da NF-e.",
  READ_FAILED: "Não foi possível ler o arquivo neste navegador.",
  FORBIDDEN_DTD: "XML recusado: declarações DOCTYPE/DTD não são aceitas.",
  FORBIDDEN_ENTITY: "XML recusado: entidades além das cinco predefinidas não são aceitas.",
  FORBIDDEN_PI: "XML recusado: instruções de processamento não são aceitas.",
  FORBIDDEN_ENCODING: "XML recusado: apenas UTF-8 é aceito.",
  FORBIDDEN_CHAR: "XML recusado: caractere de controle inválido.",
  FORBIDDEN_XINCLUDE: "XML recusado: XInclude não é aceito.",
  MALFORMED: "XML malformado.",
  LIMIT_DEPTH: "XML recusado: aninhamento acima do limite.",
  LIMIT_NODES: "XML recusado: número de elementos acima do limite.",
  LIMIT_ATTRS: "XML recusado: número de atributos acima do limite.",
  LIMIT_ITEMS: "XML recusado: número de itens acima do limite do leiaute da NF-e.",
  NOT_NFE: "O arquivo não é uma NF-e/NFC-e (grupo infNFe ausente).",
  WRONG_NAMESPACE: "O arquivo não está no namespace da NF-e (http://www.portalfiscal.inf.br/nfe).",
  DUPLICATE_ELEMENT: "XML recusado: elemento repetido onde o leiaute da NF-e admite apenas um.",
  MULTIPLE_NFE: "O arquivo contém mais de uma nota; envie uma NF-e por vez.",
  UNSUPPORTED_MODEL: "Modelo de documento não suportado (apenas 55 e 65).",
  PARSER_DISAGREEMENT: "XML recusado: os dois analisadores discordaram sobre o conteúdo.",
};

/** Internal control-flow rejection. Carries a code only — never document content. */
export class NfeReject extends Error {
  readonly code: NfeErrorCode;
  constructor(code: NfeErrorCode) {
    super(MESSAGES[code]);
    this.name = "NfeReject";
    this.code = code;
  }
}

export function messageFor(code: NfeErrorCode): string {
  return MESSAGES[code];
}

export function resolveLimits(partial?: Partial<NfeLimits>): NfeLimits {
  const out: NfeLimits = { ...DEFAULT_LIMITS };
  if (!partial) return out;
  (Object.keys(DEFAULT_LIMITS) as (keyof NfeLimits)[]).forEach((k) => {
    const v = partial[k];
    // Callers may only tighten limits, never loosen them.
    if (typeof v === "number" && Number.isFinite(v) && v > 0) out[k] = Math.min(Math.floor(v), DEFAULT_LIMITS[k]);
  });
  return out;
}

/** UTF-8 byte length without allocating; stops early once `cap` is exceeded. */
export function utf8Length(s: string, cap: number): number {
  if (s.length > cap) return s.length;
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff) {
      n += 4;
      i++;
    } else n += 3;
    if (n > cap) return n;
  }
  return n;
}
