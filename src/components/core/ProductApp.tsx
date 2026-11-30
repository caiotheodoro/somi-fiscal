"use client";

import { useCallback, useMemo, useState } from "react";
import { artifactManifest, brl, duelReplay, evalScorecard, evidenceData, pct, presetsData } from "@/lib/data";
import type { EvalRow } from "@/lib/types";
import { DuelReplayPanel } from "@/modules/duel";
import { ScenarioLab } from "@/modules/scenario-lab";
import { amountDelta, findPreset, findRow } from "@/modules/time-machine/selectors";
import { formatRelativeChange } from "@/modules/time-machine/money";
import { Logo } from "@/brand/somi/logo";
import { TimelineCockpit, type TimelineSelectionPayload } from "@/modules/timeline-cockpit/TimelineCockpit";

/* Fields added to the scorecard artifact in schema 1.1.0; read defensively so an older artifact still renders. */
type ScoreRow = EvalRow & {
  accuracy_tolerance_brl?: string;
  raw_git_last_commit_at?: string | null;
  run_date?: string | null;
  efl_bps_mean?: number | null;
};

const ARM_LABEL: Record<string, string> = {
  arm0_parametric: "Sem texto da lei",
  arm1b_oracle_statute: "Com texto da lei",
};

const NOT_COVERED_PT: Record<string, string> = {
  "legacy ICMS/ISS/PIS/COFINS/IPI": "ICMS, ISS, PIS, Cofins e IPI legados",
  "Simples Nacional DAS (LC 123 progressive formula, Fator R, sublimite)":
    "DAS do Simples Nacional (fórmula progressiva da LC 123, Fator R e sublimite)",
  "credit appropriation (arts. 47, 57)": "apropriação de créditos (arts. 47 e 57)",
  "art. 348 cash waiver": "dispensa do art. 348",
  "ISS situs and withholding": "local de incidência e retenção do ISS",
  "post-2026 reference-rate correctness": "correção das alíquotas de referência pós-2026",
};

function int(value: number): string {
  return value.toLocaleString("pt-BR");
}

function dayPt(iso: string | null | undefined): string | null {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})/.exec(iso) : null;
  return m ? `${m[3]}/${m[2]}/${m[1]}` : null;
}

function cleanModelName(modelId: string): string {
  return modelId.replace(/^opencode-go\//, "");
}

function splitTitle(label: string): string {
  return label.split(/\s+[—–]\s+/)[0] ?? label;
}

function HeroStatusStrip() {
  const r = evidenceData.rfb_receipt;
  const control = (r.negative_control ?? {}) as { discrepancies?: number; n_compared?: number };

  const industria = findPreset(presetsData, "industria-moveis");
  const ind25 = findRow(industria, 2025);
  const ind33 = findRow(industria, 2033);
  const indDelta = ind25 && ind33 ? amountDelta(ind33, ind25, "net_cash_payable_brl") : null;
  const indRel = indDelta ? formatRelativeChange(indDelta.deltaCents, indDelta.baselineCents) : null;

  const servico = findPreset(presetsData, "servico-tecnologia");
  const srv25 = findRow(servico, 2025);
  const srv33 = findRow(servico, 2033);
  const srvDelta = srv25 && srv33 ? amountDelta(srv33, srv25, "net_cash_payable_brl") : null;
  const srvRel = srvDelta ? formatRelativeChange(srvDelta.deltaCents, srvDelta.baselineCents) : null;

  const devStatuteRow = (evalScorecard.rows as ScoreRow[]).find(
    (row) => row.split === duelReplay.split && row.model_id === duelReplay.model_id && row.arm === "arm1b_oracle_statute",
  );
  const devClosedRow = (evalScorecard.rows as ScoreRow[]).find(
    (row) => row.split === duelReplay.split && row.model_id === duelReplay.model_id && row.arm === "arm0_parametric",
  );

  return (
    <ul className="status-strip" aria-label="Indicadores verificados nos artefatos">
      <li>
        <span className="status-label">Indústria B2B (2025 a 2033)</span>
        <span className="status-value">
          <span className="status-mark status-mark-ok" aria-hidden="true" />
          {indRel ?? "n/d"}
        </span>
        <span className="status-note">
          {ind25 ? brl(ind25.answer.net_cash_payable_brl) : "n/d"} para {ind33 ? brl(ind33.answer.net_cash_payable_brl) : "n/d"} no débito bruto
        </span>
      </li>

      <li>
        <span className="status-label">Serviço de TI (2025 a 2033)</span>
        <span className="status-value">
          <span className="status-mark status-mark-warn" aria-hidden="true" />
          {srvRel ?? "n/d"}
        </span>
        <span className="status-note">
          {srv25 ? brl(srv25.answer.net_cash_payable_brl) : "n/d"} para {srv33 ? brl(srv33.answer.net_cash_payable_brl) : "n/d"} no débito bruto
        </span>
      </li>

      <li>
        <span className="status-label">Conferência Receita Federal</span>
        <span className="status-value">
          <span className="status-mark status-mark-ok" aria-hidden="true" />
          {int(r.n_compared)} / {int(r.n_vectors)}
        </span>
        <span className="status-note">
          {int(r.n_discrepancies)} divergências em {brl(r.tolerance_brl)}; controle negativo {control.discrepancies ?? "n/d"} de {control.n_compared ?? "n/d"}
        </span>
      </li>

      <li>
        <span className="status-label">LLM com texto da lei (piloto)</span>
        <span className="status-value">
          <span className="status-mark status-mark-err" aria-hidden="true" />
          {devStatuteRow ? pct(devStatuteRow.centavo_accuracy) : "n/d"}
        </span>
        <span className="status-note">
          Acerto ao centavo com a lei no prompt ({devClosedRow ? pct(devClosedRow.centavo_accuracy) : "n/d"} sem lei)
        </span>
      </li>
    </ul>
  );
}

function DuelSection() {
  return (
    <section className="section" id="duelo" aria-labelledby="duel-section-title">
      <div className="frame">
        <header className="panel-head">
          <h2 id="duel-section-title">Duelo gravado: modelo de linguagem vs. motor determinístico</h2>
          <p>
            Respostas gravadas de <code>{cleanModelName(duelReplay.model_id)}</code> (split <code>{duelReplay.split}</code>) contra a saída determinística do motor. Sem chamada ao vivo.
          </p>
        </header>
        <div className="panel-body">
          <DuelReplayPanel
            replay={duelReplay}
            initialTaskId="dev_T6_0007"
            artifactSha256={artifactManifest.artifacts["duel-replay.json"]?.sha256}
          />
        </div>
      </div>
    </section>
  );
}

function Evidence() {
  const r = evidenceData.rfb_receipt;
  const control = (r.negative_control ?? {}) as { discrepancies?: number; n_compared?: number };
  const rejected = r.n_rfb_rejected ?? r.n_vectors - r.n_compared;
  const allRows = evalScorecard.rows as ScoreRow[];

  // One representative row per (model, split, arm) keeping seed 0 / prompt_variant 0 so all 3 models appear cleanly.
  const scorecardRows = useMemo(() => {
    const seen = new Set<string>();
    const picked: ScoreRow[] = [];
    for (const row of allRows) {
      if (row.seed !== 0) continue;
      const key = `${row.model_id}|${row.split}|${row.arm}`;
      if (seen.has(key)) continue;
      seen.add(key);
      picked.push(row);
    }
    return picked;
  }, [allRows]);

  const tolerance = scorecardRows.find((row) => row.accuracy_tolerance_brl)?.accuracy_tolerance_brl ?? null;
  const toleranceLabel = tolerance ? `Dentro de ${brl(tolerance)}` : "Com tolerância";
  const lastCommit = dayPt(scorecardRows.map((row) => row.raw_git_last_commit_at ?? "").sort().pop());
  const hasRunDate = scorecardRows.some((row) => row.run_date);

  return (
    <section className="section" id="evidencia" aria-labelledby="evidence-section-title">
      <div className="frame">
        <header className="panel-head">
          <h2 id="evidence-section-title">Evidência verificada e limites declarados</h2>
          <p>
            Aritmética de CBS, IBS e IS conferida contra a calculadora open-source da Receita Federal, com lacunas de escopo declaradas na mesma tela.
          </p>
        </header>

        <div className="split-2">
          <div className="split-cell">
            <h3>Recibo da comparação com a Receita Federal</h3>
            <dl className="ledger">
              <div><dt>Vetores gerados</dt><dd>{int(r.n_vectors)}</dd></div>
              <div><dt>Comparados</dt><dd>{int(r.n_compared)}</dd></div>
              <div><dt>Recusados por regra de entrada da Receita</dt><dd>{int(rejected)}</dd></div>
              <div><dt>Discrepâncias em {r.fields_compared.join(", ")}</dt><dd>{int(r.n_discrepancies)}</dd></div>
              <div><dt>Tolerância aplicada</dt><dd>{brl(r.tolerance_brl)}</dd></div>
              <div>
                <dt>Controle negativo (arredondamento trocado)</dt>
                <dd>{control.discrepancies ?? "n/d"} de {control.n_compared === undefined ? "n/d" : int(control.n_compared)}</dd>
              </div>
              <div><dt>Base de dados oficial</dt><dd>{r.rfb_db_version.version}</dd></div>
              <div className="ledger-wide">
                <dt>Repositório e commit fixado</dt>
                <dd className="mono">{r.rfb_repo} @ {r.rfb_commit_sha.slice(0, 12)}</dd>
              </div>
              <div className="ledger-wide">
                <dt>SHA-256 do recibo</dt>
                <dd className="hash">{r.sha256}</dd>
              </div>
            </dl>
            <p className="note">
              O controle negativo comprova que o teste acusa erro quando ele existe: trocar o arredondamento de half-even para half-up gerou discrepâncias imediatas.
            </p>
          </div>

          <div className="split-cell">
            <h3>Fronteira explícita de cobertura</h3>
            <p className="lead-sm">
              O recibo da Receita valida a aritmética CBS/IBS/IS dadas as alíquotas de entrada. Ficam fora desse recibo:
            </p>
            <ul className="plain-list">
              {r.not_covered.map((item) => {
                const pt = NOT_COVERED_PT[item];
                return pt ? <li key={item}>{pt}</li> : <li key={item} lang="en">{item}</li>;
              })}
            </ul>
            <p className="safe-note">
              Cada número da interface declara sua camada: <strong>comparado com a Receita</strong>, <strong>modelo próprio</strong>, <strong>alíquota estimada</strong> ou <strong>fora da conferência</strong>.
            </p>
          </div>
        </div>

        <div className="panel-body rule-row">
          <h3 className="panel-subhead">Scorecard gravado dos três modelos avaliados (piloto)</h3>
          <p className="lead-sm">
            Execuções reais de piloto em <code>dev</code> e <code>val_cal</code> (110 itens por rodada; <code>test_frozen</code> permanece intocado). Como prompts foram revisados após a leitura inicial e o orçamento de tokens não foi uniforme entre modelos, a tabela serve como evidência de taxa de erro e não como ranking confirmatório.
          </p>
          <div className="table-wrap" role="region" aria-label="Scorecard dos três modelos avaliados, tabela rolável" tabIndex={0}>
            <table>
              <caption className="sr-only">Acerto dos três modelos gravados contra o motor, por braço do experimento</caption>
              <thead>
                <tr>
                  <th scope="col">Modelo</th>
                  <th scope="col">Split</th>
                  <th scope="col">Braço</th>
                  <th scope="col" className="num">Acerto ao centavo</th>
                  <th scope="col" className="num">{toleranceLabel}</th>
                  <th scope="col" className="num">Itens</th>
                  <th scope="col" className="num">F1 citação</th>
                  <th scope="col" className="num">Ilegíveis</th>
                  <th scope="col" className="num">Cortadas</th>
                </tr>
              </thead>
              <tbody>
                {scorecardRows.map((row) => (
                  <tr key={row.artifact}>
                    <th scope="row" className="mono">{cleanModelName(row.model_id)}</th>
                    <td className="mono">{row.split}</td>
                    <td>{ARM_LABEL[row.arm] ?? row.arm}</td>
                    <td className="num strong">{pct(row.centavo_accuracy)}</td>
                    <td className="num">{pct(row.exact_accuracy)}</td>
                    <td className="num">{row.n_items}</td>
                    <td className="num">{row.citation_dag_f1 === null ? "n/d" : pct(row.citation_dag_f1)}</td>
                    <td className="num">{row.n_unparseable}</td>
                    <td className="num">{row.n_truncated_by_token_budget}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="note">
            A métrica principal é o acerto ao centavo (diferença R$ 0,00 contra o motor).
            {tolerance ? (
              <>
                {" "}A coluna “{toleranceLabel}” corresponde ao campo <code>exact_accuracy</code> do benchmark, que aceita até {brl(tolerance)} e por isso mascara erros de centavo.
              </>
            ) : null}
            {" "}Respostas ilegíveis contam como erro.
            {hasRunDate ? null : lastCommit ? (
              <> A data de execução não foi gravada na origem; o último commit dos arquivos brutos é de {lastCommit}.</>
            ) : (
              <> A data de execução não foi gravada na origem.</>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

function ScenarioSection({ selection }: { selection: TimelineSelectionPayload | null }) {
  const taxDueBrl = selection?.row.answer.net_cash_payable_brl;
  const baseSourceLabel = selection
    ? `${splitTitle(selection.preset.label)} (${selection.row.year})`
    : undefined;

  return (
    <section className="section" id="cenarios" aria-labelledby="scenario-section-title">
      <div className="frame">
        <header className="panel-head">
          <h2 id="scenario-section-title">Split payment: laboratório hipotético de caixa</h2>
          <p>
            Previsto nos arts. 31 a 35 da LC 214/2025 com implementação gradual pendente de ato conjunto do CGIBS e da Receita. Ative o interruptor para simular efeito de prazo e custo financeiro sobre a operação selecionada.
          </p>
        </header>
        <div className="panel-body">
          <ScenarioLab taxDueBrl={taxDueBrl} baseSourceLabel={baseSourceLabel} />
        </div>
      </div>
    </section>
  );
}

function Signoff() {
  return (
    <section className="section" id="signoff" aria-labelledby="signoff-title">
      <div className="signoff">
        <div>
          <h2 id="signoff-title">O motor calcula e prova. O profissional decide.</h2>
          <p>
            O Somi Fiscal não emite parecer fiscal, contábil ou jurídico nem substitui contador ou advogado tributarista. Ele torna auditável o cálculo determinístico, a conferência externa e a fronteira entre regra, estimativa e hipótese.
          </p>
        </div>
        <a className="button-secondary" href="#evidencia">
          Revisar recibo e scorecard
        </a>
      </div>
    </section>
  );
}

export default function ProductApp() {
  const [selection, setSelection] = useState<TimelineSelectionPayload | null>(null);
  const handleSelectionChange = useCallback((next: TimelineSelectionPayload) => {
    setSelection(next);
  }, []);

  return (
    <>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <div className="topbar-wrap">
        <header className="topbar app-shell">
          <a className="brand" href="#conteudo">
            <Logo label="Somi" className="brand-lockup" />
            <span className="brand-product">Fiscal</span>
          </a>
          <nav className="topnav" aria-label="Navegação principal">
            <a href="#simulador">Simulador</a>
            <a href="#duelo">Duelo LLM</a>
            <a href="#evidencia">Evidência RFB</a>
            <a href="#cenarios">Cenários</a>
          </nav>
          <ul className="topbar-facts" aria-label="Modo de execução">
            <li>Sem login</li>
            <li>Motor determinístico</li>
          </ul>
        </header>
      </div>

      <main className="app-shell" id="conteudo" tabIndex={-1}>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-top">
            <h1 id="hero-title">Reforma tributária sem alucinação.</h1>
            <div className="hero-pitch">
              <p>
                <strong>Em 1º de janeiro de 2027, a CBS substitui PIS/Cofins</strong> e muda a carga de cada setor brasileiro até 2033. Modelos de linguagem erram esse cálculo até com a lei no prompt. O Somi Fiscal calcula no motor determinístico <code>contabench</code>, confere a aritmética contra a Receita Federal e entrega a árvore de prova artigo por artigo.
              </p>
              <div className="hero-actions">
                <a className="button-primary" href="#simulador">
                  Explorar transição 2025 a 2033
                </a>
                <a className="button-link" href="#duelo">
                  Ver duelo modelo vs. motor
                </a>
              </div>
            </div>
          </div>

          <HeroStatusStrip />
        </section>

        <TimelineCockpit onSelectionChange={handleSelectionChange} />
        <DuelSection />
        <Evidence />
        <ScenarioSection selection={selection} />
        <Signoff />
      </main>

      <footer className="footer app-shell">
        <div className="footer-head">
          <div className="footer-brand">
            <Logo label="Somi" className="footer-lockup" />
            <span className="brand-product">Fiscal</span>
          </div>
          <p>
            Motor <code>contabench</code> commit <span className="mono">{presetsData.engine.commit.slice(0, 12)}</span>, manifesto verificável em{" "}
            <a href="/data/artifact-manifest.json">
              <code>public/data/artifact-manifest.json</code>
            </a>
          </p>
        </div>
        <p>
          Simulação com dados sintéticos, sem transações financeiras reais. Split payment é tratado apenas como hipótese configurável. Nenhum conteúdo desta página constitui parecer fiscal, contábil ou jurídico.
        </p>
      </footer>
    </>
  );
}
