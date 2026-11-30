/**
 * Portuguese (Brazil) presentation helpers for assistive technology.
 *
 * Nothing here computes tax. Engine values arrive as Decimal strings
 * ("30751.22"); `formatBrlExact` re-punctuates the string without ever
 * converting it to a binary float, so the digits shown and announced are
 * exactly the digits the engine emitted.
 */

export const PAGE_LANG = "pt-BR";

const NBSP = "\u00a0";
const DECIMAL_STRING = /^([+-]?)(\d+)(?:\.(\d+))?$/;

export type BrlParts = { negative: boolean; reais: string; centavos: string };

/** Returns null for anything that is not a plain decimal string. */
export function parseDecimalString(value: string | null | undefined): BrlParts | null {
  if (value === null || value === undefined) return null;
  const m = DECIMAL_STRING.exec(value.trim());
  if (!m) return null;
  const reais = m[2].replace(/^0+(?=\d)/, "");
  // Pad to centavos; never round or truncate extra digits the engine provided.
  const centavos = (m[3] ?? "").padEnd(2, "0");
  const isZero = /^0+$/.test(reais) && /^0+$/.test(centavos);
  return { negative: m[1] === "-" && !isZero, reais, centavos };
}

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/**
 * "30751.22" -> "R$ 30.751,22" (non-breaking space, same shape as Intl pt-BR).
 * Invalid / missing input returns `fallback` ("—"), never "R$ 0,00": a missing
 * value must not look like a zero tax.
 */
export function formatBrlExact(value: string | null | undefined, fallback = "—"): string {
  const p = parseDecimalString(value);
  if (!p) return fallback;
  return `${p.negative ? "-" : ""}R$${NBSP}${groupThousands(p.reais)},${p.centavos}`;
}

/**
 * Accessible name for a missing value. Pair with formatBrlExact's dash:
 *   <span aria-hidden="true">—</span><VisuallyHidden>{MISSING_VALUE_TEXT}</VisuallyHidden>
 */
export const MISSING_VALUE_TEXT = "valor não disponível";

/** Machine-readable value for <data value="…">: the untouched decimal string. */
export function brlMachineValue(value: string | null | undefined): string | undefined {
  const p = parseDecimalString(value);
  if (!p) return undefined;
  return `${p.negative ? "-" : ""}${p.reais}.${p.centavos}`;
}

/** "2026-01-01" -> "1º de janeiro de 2026". Returns the input when not ISO. */
const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
] as const;

export function formatIsoDatePt(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return iso;
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return iso;
  return `${day === 1 ? "1º" : String(day)} de ${MESES[month - 1]} de ${m[1]}`;
}

/** "ano 3 de 9: 2027" — value text for the year slider. */
export function yearValueText(year: number, index: number, total: number, note?: string): string {
  const base = `${year}, ano ${index + 1} de ${total}`;
  return note ? `${base}. ${note}` : base;
}

/** Portuguese plural for counts in status messages: plural(12, "passo", "passos"). */
export function plural(n: number, singular: string, pluralForm: string): string {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

/**
 * Fiscal abbreviations expanded for <abbr title>. Names only — no rates,
 * dates or legal effects live here.
 */
export const FISCAL_GLOSSARY = {
  CBS: "Contribuição sobre Bens e Serviços",
  IBS: "Imposto sobre Bens e Serviços",
  IS: "Imposto Seletivo",
  ICMS: "Imposto sobre Circulação de Mercadorias e Serviços",
  ISS: "Imposto sobre Serviços de Qualquer Natureza",
  IPI: "Imposto sobre Produtos Industrializados",
  PIS: "Programa de Integração Social",
  COFINS: "Contribuição para o Financiamento da Seguridade Social",
  "NF-e": "Nota Fiscal Eletrônica",
  RFB: "Receita Federal do Brasil",
  LC: "Lei Complementar",
  EC: "Emenda Constitucional",
  CNPJ: "Cadastro Nacional da Pessoa Jurídica",
  CPF: "Cadastro de Pessoas Físicas",
  RTC: "Reforma Tributária do Consumo",
  CSV: "valores separados por vírgula",
  B2B: "entre empresas",
} as const;

export type FiscalTerm = keyof typeof FISCAL_GLOSSARY;

export function isFiscalTerm(term: string): term is FiscalTerm {
  return Object.prototype.hasOwnProperty.call(FISCAL_GLOSSARY, term);
}
