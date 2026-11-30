/**
 * Drafts the inputs ("facts") the contabench engine expects from what the
 * document DECLARES. This is a form pre-fill, not a calculation: no rate is
 * applied to any base, nothing here is a tax result, and every value must be
 * confirmed by a person before it is sent to the engine. Legal classifications
 * (LC 214 reductions, Imposto Seletivo category) are never inferred.
 */
import { fromCentavos, percentToFraction, toCentavos } from "./money";
import type { NfeItem, NfeSummary, OracleFactsDraft } from "./types";

function uniform(values: (string | null)[]): string | null {
  if (values.length === 0) return null;
  const first = values[0];
  if (first === null) return null;
  return values.every((v) => v === first) ? first : null;
}

export function draftOracleFacts(summary: NfeSummary): OracleFactsDraft {
  const basis: Record<string, string> = {};
  const items: NfeItem[] = summary.items.filter((it) => it.indTot !== "0");
  const allGoods = items.length > 0 && items.every((it) => it.issqn === null);
  const allService = items.length > 0 && items.every((it) => it.issqn !== null);

  const operation_kind = allGoods ? "goods" : allService ? "service" : null;
  basis.operation_kind = allGoods
    ? "Nenhum item declara ISSQN."
    : allService
      ? "Todos os itens declaram ISSQN."
      : "Nota mista (itens com e sem ISSQN): não é possível resumir em uma operação.";

  let legacy_icms_or_iss_rate: string | null = null;
  if (operation_kind === "goods") {
    legacy_icms_or_iss_rate = uniform(items.map((it) => percentToFraction(it.icms ? it.icms.pICMS : null)));
    basis.legacy_icms_or_iss_rate = legacy_icms_or_iss_rate
      ? "pICMS declarado, idêntico em todos os itens."
      : "pICMS ausente ou diferente entre itens.";
  } else if (operation_kind === "service") {
    legacy_icms_or_iss_rate = uniform(items.map((it) => percentToFraction(it.issqn ? it.issqn.vAliq : null)));
    basis.legacy_icms_or_iss_rate = legacy_icms_or_iss_rate
      ? "Alíquota de ISSQN (vAliq) declarada, idêntica em todos os itens."
      : "Alíquota de ISSQN ausente ou diferente entre itens.";
  } else {
    basis.legacy_icms_or_iss_rate = "Indefinido para nota mista.";
  }

  let legacy_ipi_rate: string | null;
  const ipiRates = items.map((it) => (it.ipi && it.ipi.pIPI !== null ? percentToFraction(it.ipi.pIPI) : null));
  if (ipiRates.every((r) => r === null)) {
    legacy_ipi_rate = "0.00";
    basis.legacy_ipi_rate = "Nenhum item declara pIPI.";
  } else {
    legacy_ipi_rate = uniform(ipiRates);
    basis.legacy_ipi_rate = legacy_ipi_rate ? "pIPI declarado, idêntico em todos os itens." : "pIPI ausente em parte dos itens ou diferente entre itens.";
  }

  let regime: "lucro_real" | "lucro_presumido" | null = null;
  if (summary.emit.crt === "3") {
    const pPis = uniform(items.map((it) => percentToFraction(it.pis ? it.pis.pAliq : null)));
    if (pPis === "0.0165") {
      regime = "lucro_real";
      basis.regime = "Indício: CRT 3 e pPIS 1,65% em todos os itens (não cumulativo). A NF-e não informa o regime de IRPJ; confirme.";
    } else if (pPis === "0.0065") {
      regime = "lucro_presumido";
      basis.regime = "Indício: CRT 3 e pPIS 0,65% em todos os itens (cumulativo). A NF-e não informa o regime de IRPJ; confirme.";
    } else {
      basis.regime = "CRT 3, mas a alíquota de PIS declarada não permite sugerir o regime.";
    }
  } else if (summary.emit.crt !== null && summary.emit.crt !== undefined) {
    basis.regime = "CRT indica Simples Nacional/MEI, fora dos regimes modelados (lucro real e lucro presumido).";
  } else {
    basis.regime = "CRT ausente.";
  }

  const cfops = items.map((it) => it.cfop);
  let is_export: boolean | null = null;
  if (summary.idDest === "3" && cfops.every((c) => c !== null && c.startsWith("7"))) {
    is_export = true;
    basis.is_export = "idDest = 3 e todos os CFOP do grupo 7.";
  } else if ((summary.idDest === "1" || summary.idDest === "2") && cfops.every((c) => c !== null && !c.startsWith("7"))) {
    is_export = false;
    basis.is_export = "Operação interna/interestadual e nenhum CFOP do grupo 7.";
  } else {
    basis.is_export = "idDest e CFOP ausentes ou inconsistentes entre si.";
  }

  let net_price_ex_tax_brl: string | null = null;
  const t = summary.totals;
  if (operation_kind === "goods") {
    const parts = [t.vProd, t.vDesc, t.vICMS, t.vPIS, t.vCOFINS].map(toCentavos);
    if (parts.every((p) => p !== null)) {
      const [vProd, vDesc, vICMS, vPIS, vCOFINS] = parts as bigint[];
      const net = vProd - vDesc - vICMS - vPIS - vCOFINS;
      if (net > BigInt(0)) net_price_ex_tax_brl = fromCentavos(net);
    }
    basis.net_price_ex_tax_brl = net_price_ex_tax_brl
      ? "Valores declarados em ICMSTot: vProd − vDesc − vICMS − vPIS − vCOFINS. Não considera ST, FCP, desoneração, frete ou outras despesas."
      : "Totais de ICMSTot ausentes ou insuficientes.";
  } else if (operation_kind === "service" && t.issqn) {
    const parts = [t.issqn.vServ, t.issqn.vISS, t.issqn.vPIS, t.issqn.vCOFINS].map(toCentavos);
    if (parts.every((p) => p !== null)) {
      const [vServ, vISS, vPIS, vCOFINS] = parts as bigint[];
      const net = vServ - vISS - vPIS - vCOFINS;
      if (net > BigInt(0)) net_price_ex_tax_brl = fromCentavos(net);
    }
    basis.net_price_ex_tax_brl = net_price_ex_tax_brl
      ? "Valores declarados em ISSQNtot: vServ − vISS − vPIS − vCOFINS."
      : "Totais de ISSQNtot ausentes ou insuficientes.";
  } else {
    basis.net_price_ex_tax_brl = "Indefinido para esta nota.";
  }

  basis.lc214_reduction_pct = "Classificação jurídica: não é inferida do documento.";
  basis.selective_tax_category = "Classificação jurídica: não é inferida do documento.";

  const facts: OracleFactsDraft["facts"] = {
    operation_kind,
    net_price_ex_tax_brl,
    regime,
    legacy_icms_or_iss_rate,
    legacy_ipi_rate,
    is_export,
    lc214_reduction_pct: null,
    selective_tax_category: null,
  };
  const unresolved = (Object.keys(facts) as (keyof typeof facts)[]).filter((k) => facts[k] === null);
  return { status: "draft_requires_human_confirmation", facts, basis, unresolved };
}
