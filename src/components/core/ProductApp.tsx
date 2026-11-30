"use client";

import { artifactManifest, brl, duelReplay, evalScorecard, evidenceData, pct, presetsData } from "@/lib/data";
import type { EvalRow } from "@/lib/types";
import { TimeMachine } from "@/modules/time-machine";
import { ProofDagExplorer } from "@/modules/proof-dag";
import { DuelReplayPanel } from "@/modules/duel";
import { ScenarioLab } from "@/modules/scenario-lab";

/* Somi lockup: five dots forming a + on the leaning grid, and the outlined "somi" letters.
   Geometry copied from swarm/brand/assets/somi/logo/somi-lockup.svg (same as react/logo.tsx). */
const SOMI_DOTS: ReadonlyArray<readonly [number, number]> = [[44.64, 0], [0, 36], [36, 36], [72, 36], [27.36, 72]];
const SOMI_LETTERS: readonly string[] = [
  "M2.82,-14.23L11.76,-14.23Q11.85,-10.51 14.50,-8.34Q17.16,-6.17 21.78,-6.17Q26.78,-6.17 29.49,-8.12Q32.20,-10.08 32.20,-13.38Q32.20,-15.82 30.76,-17.43Q29.32,-19.03 25.46,-19.97L16.87,-22.02Q10.42,-23.58 7.24,-26.90Q4.07,-30.22 4.07,-35.59Q4.07,-40.12 6.43,-43.41Q8.78,-46.69 12.95,-48.47Q17.12,-50.26 22.50,-50.26Q27.86,-50.26 31.83,-48.38Q35.80,-46.50 38.05,-43.10Q40.30,-39.69 40.36,-34.98L31.41,-34.98Q31.30,-38.76 28.88,-40.87Q26.45,-42.98 22.20,-42.98Q17.80,-42.98 15.41,-41.11Q13.02,-39.24 13.02,-35.90Q13.02,-30.96 20.22,-29.20L28.79,-27.15Q35.04,-25.68 38.10,-22.56Q41.15,-19.44 41.15,-14.00Q41.15,-9.37 38.69,-5.92Q36.22,-2.46 31.84,-0.61Q27.46,1.24 21.63,1.24Q13.02,1.24 7.92,-3.00Q2.82,-7.25 2.82,-14.23Z",
  "M44.36,-24.48Q44.36,-32.05 47.65,-37.83Q50.95,-43.61 56.73,-46.91Q62.50,-50.21 69.83,-50.21Q77.21,-50.21 82.94,-46.91Q88.66,-43.61 91.96,-37.83Q95.26,-32.05 95.26,-24.48Q95.26,-16.98 91.96,-11.19Q88.66,-5.40 82.94,-2.10Q77.21,1.20 69.83,1.20Q62.50,1.20 56.73,-2.10Q50.95,-5.40 47.65,-11.19Q44.36,-16.98 44.36,-24.48ZM53.81,-24.53Q53.81,-19.44 55.86,-15.53Q57.92,-11.61 61.51,-9.42Q65.11,-7.22 69.83,-7.22Q74.55,-7.22 78.14,-9.42Q81.74,-11.61 83.77,-15.53Q85.80,-19.44 85.80,-24.53Q85.80,-29.67 83.77,-33.54Q81.74,-37.40 78.14,-39.59Q74.55,-41.79 69.83,-41.79Q65.11,-41.79 61.51,-39.59Q57.92,-37.40 55.86,-33.54Q53.81,-29.67 53.81,-24.53Z",
  "M111.02,-0.00L101.67,-0.00L101.67,-48.88L110.08,-48.88L111.33,-39.89L110.12,-40.68Q111.62,-44.80 115.69,-47.53Q119.76,-50.26 125.56,-50.26Q132.11,-50.26 136.36,-46.76Q140.61,-43.26 141.95,-37.46L140.22,-37.46Q141.26,-43.26 145.77,-46.76Q150.29,-50.26 156.86,-50.26Q165.27,-50.26 170.07,-45.36Q174.87,-40.46 174.87,-31.97L174.87,-0.00L165.63,-0.00L165.63,-29.74Q165.63,-35.51 162.68,-38.65Q159.73,-41.79 154.74,-41.79Q151.25,-41.79 148.61,-40.22Q145.96,-38.66 144.47,-35.77Q142.97,-32.89 142.97,-28.98L142.97,-0.00L133.68,-0.00L133.68,-29.80Q133.68,-35.56 130.75,-38.65Q127.82,-41.74 122.83,-41.74Q119.34,-41.74 116.68,-40.18Q114.01,-38.61 112.52,-35.76Q111.02,-32.90 111.02,-29.04Z",
  "M183.88,-0.00L183.88,-48.88L193.24,-48.88L193.24,-0.00ZM188.52,-60.54Q185.94,-60.54 184.11,-62.37Q182.29,-64.19 182.29,-66.71Q182.29,-69.29 184.11,-71.12Q185.94,-72.95 188.52,-72.95Q191.05,-72.95 192.87,-71.12Q194.70,-69.29 194.70,-66.71Q194.70,-64.19 192.87,-62.37Q191.05,-60.54 188.52,-60.54Z",
];

function SomiLockup() {
  return (
    <svg className="brand-lockup" viewBox="0 0 378 101.88" role="img" aria-label="Somi" focusable="false">
      <g className="brand-dots">
        {SOMI_DOTS.map(([x, y]) => <rect key={`${x},${y}`} x={x} y={y} width={29.88} height={29.88} rx={14.94} />)}
      </g>
      <g fill="currentColor" transform="translate(128.27 93.80) scale(1.28)">
        {SOMI_LETTERS.map((d, i) => <path key={i} d={d} />)}
      </g>
    </svg>
  );
}

/* Fields added to the scorecard artifact in schema 1.1.0; read defensively so an older artifact still renders. */
type ScoreRow = EvalRow & {
  accuracy_tolerance_brl?: string;
  raw_git_last_commit_at?: string | null;
  run_date?: string | null;
};

const ARM_LABEL: Record<string, string> = {
  arm0_parametric: "Sem texto da lei",
  arm1b_oracle_statute: "Com texto da lei",
};

/* The receipt lists its gaps in English; shown in Portuguese when the string is known, verbatim otherwise. */
const NOT_COVERED_PT: Record<string, string> = {
  "legacy ICMS/ISS/PIS/COFINS/IPI": "ICMS, ISS, PIS, Cofins e IPI legados",
  "Simples Nacional DAS (LC 123 progressive formula, Fator R, sublimite)": "DAS do Simples Nacional (fórmula progressiva da LC 123, Fator R, sublimite)",
  "credit appropriation (arts. 47, 57)": "apropriação de créditos (arts. 47 e 57)",
  "art. 348 cash waiver": "dispensa do art. 348",
  "ISS situs and withholding": "local de incidência e retenção do ISS",
  "post-2026 reference-rate correctness": "correção das alíquotas de referência pós-2026",
};

function money(value: unknown): string {
  return value === null || value === undefined ? "não informado" : brl(String(value));
}

function lower(label: string): string {
  return label.charAt(0).toLocaleLowerCase("pt-BR") + label.slice(1);
}

function int(value: number): string {
  return value.toLocaleString("pt-BR");
}

function dayPt(iso: string | null | undefined): string | null {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})/.exec(iso) : null;
  return m ? `${m[3]}/${m[2]}/${m[1]}` : null;
}

function SectionHead({ index, title, children }: { index: string; title: string; children: React.ReactNode }) {
  return (
    <div className="section-header">
      <div className="section-title">
        <span className="section-index" aria-hidden="true">{index}</span>
        <h2>{title}</h2>
      </div>
      <p>{children}</p>
    </div>
  );
}

function SimulatorSection() {
  return (
    <section className="section" id="simulador">
      <SectionHead index="01" title="A mesma operação, de 2025 a 2033.">
        Os valores são artefatos estáticos gerados pelo motor determinístico <code>contabench</code>. A interface não refaz cálculo tributário.
      </SectionHead>
      <div className="card">
        <TimeMachine
          initialYear={2027}
          hideHeader
          renderProof={({ preset, row }) => (
            <ProofDagExplorer
              steps={row.proof_dag}
              coverage={row.coverage}
              title="Proof-DAG citável"
              contextLabel={`${preset.label} · ${row.year}`}
              headingLevel={3}
            />
          )}
        />
      </div>
    </section>
  );
}

function DuelSection() {
  return (
    <section className="section" id="duelo">
      <SectionHead index="02" title="Quem calcula é o motor. O modelo só é comparado com ele.">
        Respostas gravadas de <code>{duelReplay.model_id}</code> no split <code>{duelReplay.split}</code>, lidas do artefato. Nenhum modelo é chamado quando a página abre. São execuções de piloto, não resultado confirmatório.
      </SectionHead>
      <div className="card">
        <DuelReplayPanel replay={duelReplay} artifactSha256={artifactManifest.artifacts["duel-replay.json"]?.sha256} />
      </div>
    </section>
  );
}

function Evidence() {
  const r = evidenceData.rfb_receipt;
  const control = (r.negative_control ?? {}) as { discrepancies?: number; n_compared?: number };
  const rejected = r.n_rfb_rejected ?? r.n_vectors - r.n_compared;
  const rows = (evalScorecard.rows as ScoreRow[]).filter((row) => row.split === duelReplay.split && row.model_id === duelReplay.model_id);
  const tolerance = rows.find((row) => row.accuracy_tolerance_brl)?.accuracy_tolerance_brl ?? null;
  const toleranceLabel = tolerance ? `Dentro de ${brl(tolerance)}` : "Com tolerância";
  const lastCommit = dayPt(rows.map((row) => row.raw_git_last_commit_at ?? "").sort().pop());
  const hasRunDate = rows.some((row) => row.run_date);
  return (
    <section className="section" id="evidencia">
      <SectionHead index="03" title="O que foi conferido, e o que não foi.">
        A aritmética de CBS, IBS e IS do motor foi comparada com a calculadora de código aberto da Receita Federal. Isso não valida todo o direito tributário brasileiro nem certifica uma linha individual desta página.
      </SectionHead>

      <div className="grid-2">
        <div className="card">
          <h3>Recibo da comparação com a Receita</h3>
          <dl className="ledger">
            <div><dt>Vetores gerados</dt><dd>{int(r.n_vectors)}</dd></div>
            <div><dt>Comparados</dt><dd>{int(r.n_compared)}</dd></div>
            <div><dt>Recusados pela calculadora por regra de entrada</dt><dd>{int(rejected)}</dd></div>
            <div>
              <dt>Discrepâncias em {r.fields_compared.join(", ")}</dt>
              <dd>{int(r.n_discrepancies)}</dd>
            </div>
            <div><dt>Tolerância</dt><dd>{brl(r.tolerance_brl)}</dd></div>
            <div>
              <dt>Controle negativo: arredondamento trocado de propósito</dt>
              <dd>{control.discrepancies ?? "n/d"} de {control.n_compared === undefined ? "n/d" : int(control.n_compared)}</dd>
            </div>
            <div><dt>Base de dados da calculadora</dt><dd>{r.rfb_db_version.version}</dd></div>
            <div className="ledger-wide">
              <dt>Repositório e commit</dt>
              <dd className="mono">{r.rfb_repo} @ {r.rfb_commit_sha.slice(0, 12)}</dd>
            </div>
            <div className="ledger-wide">
              <dt>sha256 do recibo</dt>
              <dd className="hash">{r.sha256}</dd>
            </div>
          </dl>
          <p className="note">O controle negativo mostra que a comparação acusa erro quando ele existe: com o arredondamento alterado, apareceram discrepâncias.</p>
        </div>

        <div className="card">
          <h3>Limite de cobertura</h3>
          <p className="lead-sm">O recibo da Receita não cobre:</p>
          <ul className="plain-list">
            {r.not_covered.map((item) => {
              const pt = NOT_COVERED_PT[item];
              return pt ? <li key={item}>{pt}</li> : <li key={item} lang="en">{item}</li>;
            })}
          </ul>
          <p className="safe-note">Por isso cada valor aparece com um rótulo: <strong>método comparado com a Receita</strong>, <strong>modelo próprio</strong>, <strong>alíquota estimada</strong> ou <strong>fora da conferência</strong>.</p>
        </div>
      </div>

      <div className="card card-gap">
        <h3>Scorecard real de pilotos</h3>
        <p className="lead-sm">
          Linhas de piloto de <code>{duelReplay.model_id}</code> no split <code>{duelReplay.split}</code>. Não são resultado confirmatório, e o split de teste congelado não foi pontuado. Na origem, prompts e gabaritos foram revisados depois da leitura dessas respostas; nem o split de desenvolvimento nem o de calibração estão intocados.
        </p>
        <div className="table-wrap" role="region" aria-label="Scorecard dos pilotos, tabela rolável" tabIndex={0}>
          <table>
            <caption className="sr-only">Acerto do modelo gravado contra o motor, por braço do experimento</caption>
            <thead>
              <tr>
                <th scope="col">Braço</th>
                <th scope="col" className="num">Acerto ao centavo</th>
                <th scope="col" className="num">{toleranceLabel}</th>
                <th scope="col" className="num">Itens</th>
                <th scope="col" className="num">F1 de citação</th>
                <th scope="col" className="num">Sem resposta legível</th>
                <th scope="col" className="num">Cortadas pelo limite de tokens</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.artifact}>
                  <th scope="row">{ARM_LABEL[row.arm] ?? row.arm}</th>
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
          A medida principal é o acerto ao centavo: a resposta do modelo é igual ao valor do motor, diferença de R$ 0,00.
          {tolerance ? <> A coluna “{toleranceLabel}” é o campo <code>exact_accuracy</code> do benchmark, que aceita diferença de até {brl(tolerance)}; por isso nunca é menor que o acerto ao centavo.</> : null}
          {" "}Resposta sem valor legível conta como erro.
          {hasRunDate ? null : lastCommit
            ? <> A data de execução não foi registrada na origem; o último commit dos arquivos brutos é de {lastCommit}.</>
            : <> A data de execução não foi registrada na origem.</>}
        </p>
      </div>
    </section>
  );
}

function ScenarioSection() {
  return (
    <section className="section" id="cenarios">
      <SectionHead index="04" title="Split payment como hipótese, não como regra.">
        A implementação gradual depende de ato conjunto do Comitê Gestor do IBS e da Receita Federal. Este bloco mede só o efeito de caixa e de prazo sob parâmetros escolhidos por você.
      </SectionHead>
      <ScenarioLab />
    </section>
  );
}

function Signoff() {
  return (
    <section className="section" id="signoff">
      <div className="signoff">
        <div>
          <h2>O sistema mostra a evidência. O profissional decide.</h2>
          <p>Somi não emite parecer fiscal nem substitui a revisão de contador ou advogado tributarista. Ele torna auditável o cálculo determinístico, a cobertura da conferência e a diferença entre lei, estimativa e hipótese. Simulação; não é orientação fiscal, contábil ou jurídica.</p>
        </div>
        <a className="button-secondary" href="#evidencia">Revisar evidências</a>
      </div>
    </section>
  );
}

export default function ProductApp() {
  const featured = presetsData.presets[0];
  const row2027 = featured.rows.find((r) => r.year === 2027) ?? featured.rows[0];
  const a = row2027.answer;
  const cov = row2027.coverage;
  return (
    <>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <div className="topbar-wrap">
        <header className="topbar app-shell">
          <div className="brand"><SomiLockup /><span className="brand-product">Fiscal</span></div>
          <nav className="topnav" aria-label="Navegação principal">
            <a href="#simulador">Simulador</a>
            <a href="#duelo">Duelo</a>
            <a href="#evidencia">Evidência</a>
            <a href="#cenarios">Cenários</a>
          </nav>
          <p className="status-note">Sem login · dados estáticos</p>
        </header>
      </div>

      <main className="app-shell" id="conteudo" tabIndex={-1}>
        <section className="hero">
          <div className="hero-copy">
            <p className="hero-kicker">Reforma tributária brasileira · 2025–2033</p>
            <h1>O imposto muda. A prova continua.</h1>
            <p><strong>Em 1º de janeiro de 2027, a CBS substitui PIS/Cofins.</strong> Somi mostra, ano a ano, o imposto calculado em cinco operações sintéticas de exemplo. A aritmética de CBS, IBS e IS do motor foi comparada com a calculadora da Receita no escopo medido. As lacunas de cobertura ficam à vista.</p>
            <div className="hero-actions">
              <a className="button-primary" href="#simulador">Abrir simulador</a>
              <a className="button-link" href="#duelo">Ver duelo modelo × motor</a>
            </div>
          </div>

          <div className="hero-ficha">
            <table className="ficha">
              <caption>
                <span className="ficha-title">Exemplo {row2027.year} · {featured.label}</span>
                <span className="ficha-sub">Operação sintética · total da nota {money(a.total_invoice_brl)}</span>
              </caption>
              <tbody>
                <tr className="ficha-group"><th scope="rowgroup" colSpan={2}>Débitos</th></tr>
                <tr><th scope="row">CBS destacada</th><td>{money(a.cbs_highlighted_brl)}</td></tr>
                <tr><th scope="row">IBS destacado</th><td>{money(a.ibs_highlighted_brl)}</td></tr>
                <tr><th scope="row">Imposto Seletivo</th><td>{money(a.is_highlighted_brl)}</td></tr>
                <tr><th scope="row">Tributos legados ainda presentes</th><td>{money(a.legacy_tax_brl)}</td></tr>
                <tr className="ficha-total"><th scope="row">Total de débitos</th><td>{money(a.highlighted_tax_brl)}</td></tr>
                <tr className="ficha-group"><th scope="rowgroup" colSpan={2}>Créditos</th></tr>
                <tr><th scope="row">Crédito recuperável informado</th><td>{money(a.recoverable_credit_brl)}</td></tr>
                <tr className="ficha-total"><th scope="row">Valor a recolher calculado pelo motor</th><td>{money(a.net_cash_payable_brl)}</td></tr>
              </tbody>
            </table>
            <ul className="tag-row" aria-label="Cobertura da conferência neste exemplo">
              <li className="tag tag-ok">CBS, IBS e IS: {lower(cov.cbs_ibs_is_arithmetic)}</li>
              <li className="tag tag-warn">Alíquotas pós-2026: {lower(cov.post_2026_reference_rates)}</li>
              <li className="tag">Tributos legados: {lower(cov.legacy_tax_arithmetic)}</li>
            </ul>
            <p className="note">{row2027.proof_dag.length} passos de prova nesta linha, abertos no simulador.</p>
          </div>
        </section>

        <SimulatorSection />
        <DuelSection />
        <Evidence />
        <ScenarioSection />
        <Signoff />
      </main>

      <footer className="footer app-shell">
        <p><strong>Somi Fiscal</strong> · motor tributário: contabench, commit <span className="mono">{presetsData.engine.commit.slice(0, 12)}</span> · artefatos estáticos com hash em <code>public/data/artifact-manifest.json</code>.</p>
        <p>Split payment é tratado só como cenário hipotético. Nenhum conteúdo desta página é parecer fiscal, contábil ou jurídico.</p>
      </footer>
    </>
  );
}
