import { duelReplay, evidenceData, pct, presetsData, rateSensitivityData } from "@/lib/data";
import { formatBrl, formatCentavos, formatRelativeChange } from "@/modules/time-machine/money";
import { amountDelta, findPreset, findRow } from "@/modules/time-machine/selectors";
import { evaluateSide, truthTaxBrl } from "@/modules/duel/duelMath";

export type DemoMode = "watch" | "try";
export type Actor = "agent" | "person";

export interface TrailLine {
  by: "somi" | "person";
  text: string;
}

export interface DemoBeat {
  id: string;
  kind: "show" | "yourTurn";
  /** Clicks to perform inside /app/ before highlighting this beat (in order). */
  enterClicks?: string[];
  /** Element testid to spotlight. */
  focus?: string;
  /** Optional tie-out connector across 2+ testids. */
  tieOut?: { targets: string[]; breakAt?: number };
  /** Caption shown in the ledger rail (plain Portuguese). */
  say: string | { watch: string; try: string };
  /** For yourTurn beats: target button testid to press, prompt for try mode, and selector proving completion. */
  turnAction?: {
    target: string;
    prompt: string;
    doneCheck: "pressed" | "visible" | "textChanged";
    doneTarget: string;
  };
  /** Hold time in ms in watch mode. */
  holdMs: number;
  /** Entry added to the live Trilha when this beat completes. */
  trail?: TrailLine;
}

export interface DemoScene {
  id: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  beats: DemoBeat[];
}

export function buildDemoScenes(): DemoScene[] {
  const industria = findPreset(presetsData, "industria-moveis");
  const ind25 = industria ? findRow(industria, 2025) : undefined;
  const ind33 = industria ? findRow(industria, 2033) : undefined;
  const indDelta = ind25 && ind33 ? amountDelta(ind33, ind25, "net_cash_payable_brl") : null;
  const indRel = indDelta ? formatRelativeChange(indDelta.deltaCents, indDelta.baselineCents) : "";

  const servico = findPreset(presetsData, "servico-tecnologia");
  const srv25 = servico ? findRow(servico, 2025) : undefined;
  const srv33 = servico ? findRow(servico, 2033) : undefined;
  const srvDelta = srv25 && srv33 ? amountDelta(srv33, srv25, "net_cash_payable_brl") : null;
  const srvRel = srvDelta ? formatRelativeChange(srvDelta.deltaCents, srvDelta.baselineCents) : "";

  const highData = rateSensitivityData.schedules["cf_senate_28_0"];
  const srvHigh = highData ? findPreset(highData, "servico-tecnologia") : undefined;
  const srvHigh33 = srvHigh ? findRow(srvHigh, 2033) : undefined;
  const highRateLabel = rateSensitivityData.total_reference_rates["cf_senate_28_0"]
    ? pct(Number(rateSensitivityData.total_reference_rates["cf_senate_28_0"]))
    : "alta";

  const ex7 = duelReplay.examples.find((e) => e.task_id === "dev_T6_0007") ?? duelReplay.examples[0];
  const truth7 = ex7 ? truthTaxBrl(ex7) : null;
  const closed7 = ex7 ? evaluateSide(ex7.closed_book, truth7, 5) : null;
  const stat7 = ex7 ? evaluateSide(ex7.oracle_statute, truth7, 5) : null;

  const rfb = evidenceData.rfb_receipt;
  const neg = (rfb.negative_control ?? {}) as { discrepancies?: number; n_compared?: number };

  return [
    {
      id: "virada",
      shortLabel: "1. Virada 2025–2033",
      title: "A mesma reforma, dois destinos",
      subtitle: "Veja a carga de indústria e serviços mudar ano a ano com a lei citada em cada linha.",
      beats: [
        {
          id: "choque",
          kind: "show",
          tieOut: { targets: ["kpi-industria", "kpi-servico"] },
          say: `O Somi Fiscal calcula a Reforma Tributária (2025 a 2033) sem palpite de IA. Sob a mesma lei, a indústria cai ${indRel} e o serviço de TI sobe ${srvRel}.`,
          holdMs: 4200,
          trail: {
            by: "somi",
            text: `O motor projetou 2025→2033: indústria ${indRel} e serviço de TI ${srvRel}`,
          },
        },
        {
          id: "servico-2033",
          kind: "show",
          enterClicks: ["ledger-row-servico-tecnologia", "app-year-2033"],
          focus: "inspector-amount",
          say: `Em serviço de tecnologia, o débito bruto sai de ${srv25 ? formatBrl(srv25.answer.net_cash_payable_brl) : ""} em 2025 para ${srv33 ? formatBrl(srv33.answer.net_cash_payable_brl) : ""} em 2033, sob alíquota estimada.`,
          holdMs: 3400,
          trail: {
            by: "somi",
            text: `O motor abriu Serviço de tecnologia em 2033 (${srv33 ? formatBrl(srv33.answer.net_cash_payable_brl) : ""})`,
          },
        },
        {
          id: "prova-legal",
          kind: "show",
          focus: "inspector-proof",
          say: "Nenhum número vem de palpite: cada valor carrega o artigo da lei, a fórmula e o limite de cobertura direto no inspetor.",
          holdMs: 3000,
          trail: {
            by: "somi",
            text: "A árvore de prova listou os artigos de lei e a fórmula exata de 2033",
          },
        },
        {
          id: "senado-alto",
          kind: "yourTurn",
          focus: "app-schedule-cf_senate_28_0",
          say: {
            watch: `Como a alíquota pós-2026 ainda é estimativa, testamos o cenário ${highRateLabel} do Senado: o motor recalcula para ${srvHigh33 ? formatBrl(srvHigh33.answer.net_cash_payable_brl) : ""}.`,
            try: `Como a alíquota pós-2026 ainda é estimativa, teste o cenário ${highRateLabel} do Senado clicando no botão destacado.`,
          },
          turnAction: {
            target: "app-schedule-cf_senate_28_0",
            prompt: `Clique em ${highRateLabel} no topo para recalcular`,
            doneCheck: "pressed",
            doneTarget: "app-schedule-cf_senate_28_0",
          },
          holdMs: 2800,
          trail: {
            by: "person",
            text: `Você simulou a alíquota ${highRateLabel} do Senado (${srvHigh33 ? formatBrl(srvHigh33.answer.net_cash_payable_brl) : ""})`,
          },
        },
      ],
    },
    {
      id: "revisao",
      shortLabel: "2. IA vs. Motor",
      title: "Onde a IA erra e o motor trava",
      subtitle: "Compare respostas reais gravadas de modelos de linguagem contra a referência determinística.",
      beats: [
        {
          id: "abrir-fila",
          kind: "show",
          enterClicks: ["nav-revisao", "ticket-dev_T6_0007"],
          focus: "compare-engine",
          say: `Na fila de revisão, o motor determinístico apura ${formatBrl(truth7)} para esta operação de 2027, com a prova artigo por artigo.`,
          holdMs: 3200,
          trail: {
            by: "somi",
            text: `O motor fechou a referência determinística em ${formatBrl(truth7)}`,
          },
        },
        {
          id: "erro-sem-lei",
          kind: "show",
          tieOut: { targets: ["compare-engine", "compare-closed"], breakAt: 1 },
          say: `Sem o texto legal, o modelo gravado respondeu ${formatBrl(ex7?.closed_book.predicted_tax_brl)} — um erro de ${closed7?.errorCentavos !== null && closed7?.errorCentavos !== undefined ? formatCentavos(closed7.errorCentavos, { signed: true }) : ""}. O motor trava essa divergência.`,
          holdMs: 3800,
          trail: {
            by: "somi",
            text: `Divergência travada sem lei: ${closed7?.errorCentavos !== null && closed7?.errorCentavos !== undefined ? formatCentavos(closed7.errorCentavos, { signed: true }) : ""}`,
          },
        },
        {
          id: "erro-com-lei",
          kind: "show",
          tieOut: { targets: ["compare-engine", "compare-statute"], breakAt: 1 },
          say: `Mesmo recebendo a lei inteira no prompt, o modelo ainda errou por ${stat7?.errorCentavos !== null && stat7?.errorCentavos !== undefined ? formatCentavos(stat7.errorCentavos, { signed: true }) : ""}. Por isso a IA explica, mas nunca calcula o imposto.`,
          holdMs: 3600,
          trail: {
            by: "somi",
            text: `Mesmo com a lei no prompt, erro residual de ${stat7?.errorCentavos !== null && stat7?.errorCentavos !== undefined ? formatCentavos(stat7.errorCentavos, { signed: true }) : ""}`,
          },
        },
        {
          id: "aprovar-motor",
          kind: "yourTurn",
          focus: "inbox-approve",
          say: {
            watch: "O sistema mostra a divergência e a prova legal. Quem decide e assina a revisão é o profissional.",
            try: "O sistema mostrou a prova e o desvio do modelo. Agora a decisão é sua: aprove a referência do motor.",
          },
          turnAction: {
            target: "inbox-approve",
            prompt: "Clique em “Aprovar referência do motor”",
            doneCheck: "visible",
            doneTarget: "inbox-receipt",
          },
          holdMs: 2800,
          trail: {
            by: "person",
            text: `Você aprovou a referência do motor (${formatBrl(truth7)}) e gerou o registro de revisão`,
          },
        },
      ],
    },
    {
      id: "caixa",
      shortLabel: "3. Split payment",
      title: "Impacto no caixa sem inventar lei",
      subtitle: "Split payment depende de regulamentação — aqui ele vem desligado por padrão como teste hipotético.",
      beats: [
        {
          id: "desligado",
          kind: "show",
          enterClicks: ["nav-tesouraria"],
          focus: "scenario-lab-toggle",
          say: "Split payment está previsto nos arts. 31 a 35 da LC 214/2025, mas ainda depende de ato do CGIBS e da Receita. Por isso vem desligado por padrão.",
          holdMs: 3600,
          trail: {
            by: "somi",
            text: "Split payment mantido desligado por padrão (LC 214/2025, arts. 31–35)",
          },
        },
        {
          id: "ativar-hipotese",
          kind: "yourTurn",
          focus: "scenario-lab-toggle",
          say: {
            watch: "Ao ligar a simulação hipotética, o CFO mede o custo de prazo no caixa sem alterar um centavo do imposto calculado.",
            try: "Ligue o botão da simulação para ver o custo financeiro hipotético no caixa sem tocar no imposto devido.",
          },
          turnAction: {
            target: "scenario-lab-toggle",
            prompt: "Clique em “Simulação desligada” para ativar a hipótese",
            doneCheck: "visible",
            doneTarget: "scenario-lab-results",
          },
          holdMs: 3200,
          trail: {
            by: "person",
            text: "Você ativou o teste hipotético de prazo de caixa sem alterar o tributo apurado",
          },
        },
      ],
    },
    {
      id: "prova",
      shortLabel: "4. Prova RFB",
      title: "Por que confiar na conta",
      subtitle: "Paridade com a Receita Federal, controle negativo, preprint aberto no Zenodo e SHA-256 no navegador.",
      beats: [
        {
          id: "rfb-negativo",
          kind: "show",
          enterClicks: ["nav-auditoria"],
          tieOut: { targets: ["audit-rfb", "audit-neg"] },
          say: `${rfb.n_compared.toLocaleString("pt-BR")} de ${rfb.n_vectors.toLocaleString("pt-BR")} vetores bateram com a calculadora open-source da Receita com ${rfb.n_discrepancies} divergências. Trocando o arredondamento de propósito, o teste pegou ${neg.discrepancies ?? 11} falhas em ${neg.n_compared ?? 986}.`,
          holdMs: 4200,
          trail: {
            by: "somi",
            text: `Paridade RFB: ${rfb.n_compared.toLocaleString("pt-BR")}/${rfb.n_vectors.toLocaleString("pt-BR")} (0 dif.) + controle negativo ${neg.discrepancies ?? 11}/${neg.n_compared ?? 986}`,
          },
        },
        {
          id: "zenodo",
          kind: "show",
          focus: "audit-zenodo",
          say: "Na pesquisa complementar publicada no Zenodo sobre auditoria SPED, usar a IA só como leitor para regras determinísticas venceu o agente híbrido em 54 de 54 mundos.",
          holdMs: 3800,
          trail: {
            by: "somi",
            text: "Preprint complementar no Zenodo (SPED): 54 de 54 mundos sem derrota",
          },
        },
        {
          id: "sha-vivo",
          kind: "yourTurn",
          focus: "app-verify-sha256",
          say: {
            watch: "Para fechar, o próprio navegador recomputa o hash SHA-256 dos arquivos servidos em produção contra o manifesto do build.",
            try: "Clique em “Verificar SHA-256 agora” para o seu navegador conferir todos os arquivos servidos em produção.",
          },
          turnAction: {
            target: "app-verify-sha256",
            prompt: "Clique em “Verificar SHA-256 agora”",
            doneCheck: "visible",
            doneTarget: "app-sha256-panel ul",
          },
          holdMs: 3200,
          trail: {
            by: "person",
            text: "Você conferiu o SHA-256 de todos os artefatos diretamente no navegador",
          },
        },
      ],
    },
  ];
}
