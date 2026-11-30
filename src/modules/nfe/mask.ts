/**
 * CPF/CNPJ masking. Identifier digits are never retained: masks are constant
 * strings, so a masked value cannot be reversed or brute-forced (unlike a hash
 * over the small CPF/CNPJ space).
 */
import type { PartyIdKind } from "./types";

export const CNPJ_MASK = "**.***.***/****-**";
export const CPF_MASK = "***.***.***-**";
export const FOREIGN_MASK = "********";
const DIGIT_RUN_MASK = "[número omitido]";

export function classifyTaxId(cnpj: string | null, cpf: string | null, idEstrangeiro: string | null): { kind: PartyIdKind; masked: string | null } {
  // Presence decides the mask; a malformed identifier is still masked, never echoed.
  if (cnpj !== null && cnpj.trim() !== "") return { kind: "CNPJ", masked: CNPJ_MASK };
  if (cpf !== null && cpf.trim() !== "") return { kind: "CPF", masked: CPF_MASK };
  if (idEstrangeiro !== null) return { kind: "FOREIGN", masked: idEstrangeiro.trim() === "" ? null : FOREIGN_MASK };
  return { kind: "NONE", masked: null };
}

/**
 * NF-e access key: cUF(2) AAMM(4) CNPJ(14) mod(2) série(3) nNF(9) tpEmis(1) cNF(8) cDV(1).
 * Keeps UF, year-month and model; masks the issuer CNPJ and everything that
 * identifies the individual document.
 */
export function maskAccessKey(key: string | null): string | null {
  if (key === null) return null;
  const k = key.replace(/^NFe/, "").trim();
  if (!/^[0-9]{6}[0-9A-Z]{12}[0-9]{26}$/.test(k)) return null;
  return `${k.slice(0, 2)} ${k.slice(2, 6)} ${"*".repeat(14)} ${k.slice(20, 22)} ${"*".repeat(22)}`;
}

const FORMATTED_CNPJ = /[0-9A-Z]{2}\.?[0-9A-Z]{3}\.?[0-9A-Z]{3}\/[0-9A-Z]{4}-?[0-9]{2}/gi;
const FORMATTED_CPF = /[0-9]{3}\.[0-9]{3}\.[0-9]{3}-?[0-9]{2}/g;
/**
 * 8+ digits, allowing the separators people type inside identifiers and phone
 * numbers. Catches raw CPF/CNPJ/chave/GTIN, CEP and land-line/mobile numbers
 * with or without area code. Deliberately over-masks (a long part number is
 * masked too): the text is display-only and privacy wins.
 */
const LONG_DIGIT_RUN = /\(?[0-9](?:[ .\-\/()]{0,2}[0-9]){7,}/g;
/** Alphanumeric CNPJ written without punctuation: must contain at least one digit pair at the end. */
const RAW_ALNUM_CNPJ = /\b(?=[0-9A-Z]*[0-9])(?=[0-9A-Z]*[A-Z])[0-9A-Z]{12}[0-9]{2}\b/g;
const EMAIL = /[^\s@<>,;:\/()\[\]"']{1,64}@[^\s@<>,;:\/()\[\]"']{1,255}/g;
/** Whatever "@domain" is still standing after the rule above (an address with an unusual local part). */
const AT_DOMAIN = /@[A-Za-z0-9.\-]{1,255}/g;

/** Scrubs free text (xProd, natOp) kept for display: masks identifiers, collapses whitespace, truncates. */
export function scrubFreeText(value: string | null, maxChars = 120): string | null {
  if (value === null) return null;
  let s = value.replace(/\s+/g, " ").trim();
  if (s === "") return null;
  s = s
    .replace(FORMATTED_CNPJ, CNPJ_MASK)
    .replace(FORMATTED_CPF, CPF_MASK)
    .replace(RAW_ALNUM_CNPJ, CNPJ_MASK)
    .replace(LONG_DIGIT_RUN, DIGIT_RUN_MASK)
    .replace(EMAIL, "[e-mail omitido]")
    .replace(AT_DOMAIN, "[e-mail omitido]");
  if (s.length > maxChars) s = `${s.slice(0, maxChars - 1)}…`;
  return s;
}
