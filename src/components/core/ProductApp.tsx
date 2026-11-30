"use client";

import { artifactManifest, brl, duelReplay, evalScorecard, evidenceData, pct, presetsData } from "@/lib/data";
import type { EvalRow } from "@/lib/types";
import { TimeMachine } from "@/modules/time-machine";
import { ProofDagExplorer } from "@/modules/proof-dag";
import { DuelReplayPanel } from "@/modules/duel";
import { ScenarioLab } from "@/modules/scenario-lab";
import { Logo } from "@/brand/somi/logo";
import { TimelineCockpit } from "@/modules/timeline-cockpit/TimelineCockpit";

const AVENZA_LETTERS: readonly string[] = [
  "M14.9,24.55h3.45v20.96h-3.45v-2.65c-.88,2.1-3.22,2.92-6.33,2.92C2.48,45.78,0,43.19,0,37.77v-5.49C0,26.87,2.27,24.28,8.58,24.28c3.11,0,5.45.82,6.33,2.92v-2.65ZM14.9,32.68c0-4.15-1.68-5.43-5.72-5.43s-5.72,1.28-5.72,5.43v4.69c0,4.16,1.66,5.41,5.72,5.41s5.72-1.26,5.72-5.41v-4.69Z",
  "M32.72,41.35l-6.38-16.81h-3.6l8.17,20.96h3.62l8.19-20.96h-3.6l-6.4,16.81Z",
  "M64.1,32.28v3.76h-14.88v1.51c0,3.98,1.66,5.24,5.72,5.24s5.72-1.26,5.72-5.09h3.45c0,5.41-2.25,8.08-9.17,8.08s-9.18-2.59-9.18-8v-5.49c0-5.41,2.4-8,9.18-8s9.17,2.59,9.17,8ZM60.65,32.51c0-3.98-1.68-5.26-5.72-5.26s-5.72,1.28-5.72,5.26v1.18h11.43v-1.18Z",
  "M79.14,24.28c-3.09,0-5.43.82-6.31,2.92v-2.65h-3.47v20.96h3.47v-12.83c0-4.15,1.66-5.43,5.72-5.43s5.72,1.28,5.72,5.43v12.83h3.45v-13.23c0-5.41-2.27-8-8.58-8Z",
  "M93.3,27.84h12.96l-12.96,14.37v3.3h17.72v-3.3h-12.96l12.96-14.37v-3.3h-17.72v3.3Z",
  "M130.53,24.55h3.45v20.96h-3.45v-2.65c-.88,2.1-3.22,2.92-6.33,2.92-6.1,0-8.58-2.59-8.58-8v-5.49c0-5.41,2.27-8,8.58-8,3.11,0,5.45.82,6.33,2.92v-2.65ZM130.53,32.68c0-4.15-1.68-5.43-5.72-5.43s-5.72,1.28-5.72,5.43v4.69c0,4.16,1.66,5.41,5.72,5.41s5.72-1.26,5.72-5.41v-4.69Z",
];

/* Avenza letters only, copied from avenza-brand/avenza/react/logo.tsx. The parent mark is intentionally absent. */
function AvenzaLetters() {
  return (
    <svg className="avenza-letters" viewBox="0 20 135 28" role="img" aria-label="Avenza" focusable="false">
      <g fill="currentColor">
        {AVENZA_LETTERS.map((d, index) => <path key={index} d={d} />)}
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
  return <TimelineCockpit />;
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
  return (
    <>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <div className="topbar-wrap">
        <header className="topbar app-shell">
          <div className="brand"><Logo label="Somi" className="brand-lockup" /><span className="brand-product">Fiscal</span></div>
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
            <p><strong>Em 1º de janeiro de 2027, a CBS substitui PIS/Cofins.</strong> Somi mostra uma operação sintética por vez, ano a ano, com o cálculo do motor e o limite da evidência na mesma tela.</p>
            <div className="hero-actions">
              <a className="button-primary" href="#simulador">Iniciar linha do tempo</a>
              <a className="button-link" href="#duelo">Ver duelo modelo × motor</a>
            </div>
          </div>
        </section>

        <SimulatorSection />
        <DuelSection />
        <Evidence />
        <ScenarioSection />
        <Signoff />
      </main>

      <footer className="footer app-shell">
        <div className="parent-signature" aria-label="Somi, por Avenza">
          <Logo label="Somi" className="footer-lockup" />
          <span className="signature-rule" aria-hidden="true" />
          <span className="signature-por">por</span>
          <AvenzaLetters />
        </div>
        <p><strong>Somi Fiscal</strong> · motor tributário: contabench, commit <span className="mono">{presetsData.engine.commit.slice(0, 12)}</span> · artefatos estáticos com hash em <code>public/data/artifact-manifest.json</code>.</p>
        <p>Split payment é tratado só como cenário hipotético. Nenhum conteúdo desta página é parecer fiscal, contábil ou jurídico.</p>
      </footer>
    </>
  );
}
