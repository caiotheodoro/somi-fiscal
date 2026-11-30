"use client";

import { useState } from "react";
import { artifactManifest, brl, duelReplay, evalScorecard, evidenceData, pct, presetsData } from "@/lib/data";
import { TimeMachine } from "@/modules/time-machine";
import { ProofDagExplorer } from "@/modules/proof-dag";
import { DuelReplayPanel } from "@/modules/duel";
import { ScenarioLab } from "@/modules/scenario-lab";

function money(value: unknown): string {
  return value === null || value === undefined ? "não informado" : brl(String(value));
}

function SimulatorSection() {
  return (
    <section className="section" id="simulador">
      <div className="section-header">
        <div>
          <div className="eyebrow">Time machine fiscal</div>
          <h2>A mesma operação, nove regimes temporais.</h2>
        </div>
        <p>Os valores são artefatos estáticos gerados pelo motor determinístico <code>contabench</code>; a interface não reimplementa cálculo tributário.</p>
      </div>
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
      <div className="section-header">
        <div>
          <div className="eyebrow">IA versus motor — replay real</div>
          <h2>Quem calcula é o motor; o modelo é só comparado com ele.</h2>
        </div>
        <p>Execuções gravadas de <code>{duelReplay.model_id}</code> no split de desenvolvimento. Não são resultado confirmatório; são evidência honesta de comportamento.</p>
      </div>
      <div className="card">
        <DuelReplayPanel replay={duelReplay} artifactSha256={artifactManifest.artifacts["duel-replay.json"]?.sha256} />
      </div>
    </section>
  );
}

function Evidence() {
  const r = evidenceData.rfb_receipt;
  const rows = evalScorecard.rows.filter((row) => row.split === "dev" && row.model_id.includes("deepseek"));
  return (
    <section className="section" id="evidencia">
      <div className="section-header">
        <div>
          <div className="eyebrow">evidência antes da narrativa</div>
          <h2>O que foi conferido — e o que não foi.</h2>
        </div>
        <p>A cobertura é explícita. A aritmética CBS/IBS/IS do motor foi comparada com a calculadora open-source da Receita; isso não valida todo o direito tributário brasileiro nem certifica esta linha individual.</p>
      </div>
      <div className="grid-4">
        <div className="card evidence-card">
          <div className="mini-label">vetores do recibo</div>
          <div className="evidence-number">{r.n_vectors.toLocaleString("pt-BR")}</div>
          <p>{r.n_compared.toLocaleString("pt-BR")} comparados; {(r.n_rfb_rejected ?? (r.n_vectors - r.n_compared)).toLocaleString("pt-BR")} recusados por regra de entrada; {r.n_discrepancies} discrepância em vBC, vIS, vCBS, vIBS e pRedAliq.</p>
        </div>
        <div className="card evidence-card">
          <div className="mini-label">controle negativo</div>
          <div className="evidence-number">{String((r.negative_control as any)?.discrepancies ?? "n/a")} de {String((r.negative_control as any)?.n_compared ?? "n/a")}</div>
          <p>Discrepâncias detectadas ao mutar o arredondamento, mostrando que o diferencial consegue capturar erro.</p>
        </div>
        <div className="card evidence-card">
          <div className="mini-label">base Receita</div>
          <div className="evidence-number">{r.rfb_db_version.version}</div>
          <p>{r.rfb_repo} commit <span className="hash">{r.rfb_commit_sha.slice(0, 12)}</span></p>
        </div>
        <div className="card evidence-card">
          <div className="mini-label">hash do receipt</div>
          <div className="evidence-number" style={{ fontSize: 20 }}>{r.sha256.slice(0, 12)}…</div>
          <p className="hash">{r.sha256}</p>
        </div>
      </div>
      <div className="grid-2" style={{ marginTop: 18 }}>
        <div className="card">
          <h3>Scorecard real de pilotos</h3>
          <p style={{ color: "var(--muted)", lineHeight: 1.5 }}>{evalScorecard.warning}</p>
          <div className="table-wrap">
            <table>
              <thead><tr><th>braço</th><th>acerto piloto</th><th>n</th><th>citação F1</th><th>falhas/truncados</th></tr></thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.artifact}>
                    <td>{row.arm.replace("arm0_parametric", "fechado").replace("arm1b_oracle_statute", "com lei")}</td>
                    <td>{pct(row.exact_accuracy)}</td>
                    <td>{row.n_items}</td>
                    <td>{row.citation_dag_f1 === null ? "n/a" : pct(row.citation_dag_f1)}</td>
                    <td>{row.n_unparseable}/{row.n_truncated_by_token_budget}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <h3>Limite de cobertura</h3>
          <p style={{ color: "var(--muted)", lineHeight: 1.6 }}>A evidência da Receita não cobre:</p>
          <ul style={{ color: "var(--muted)", lineHeight: 1.8 }}>
            {r.not_covered.map((item) => <li key={item} lang="en">{item}</li>)}
          </ul>
          <div className="safe-note">Por isso a interface separa <strong>método comparado com a Receita</strong>, <strong>modelo próprio</strong>, <strong>alíquota estimada</strong> e <strong>fora da conferência</strong>. Essa separação é o produto.</div>
        </div>
      </div>
    </section>
  );
}

function ScenarioSection() {
  return (
    <section className="section" id="cenarios">
      <div className="section-header">
        <div>
          <div className="eyebrow">laboratório explícito de cenários</div>
          <h2>Split payment como hipótese, nunca como regra.</h2>
        </div>
        <p>Implementação gradual depende de ato conjunto do CGIBS e da Receita. Este bloco mede apenas efeito de caixa/tempo sob parâmetros escolhidos pelo usuário.</p>
      </div>
      <ScenarioLab />
    </section>
  );
}

function Signoff() {
  return (
    <section className="section" id="signoff">
      <div className="card signoff">
        <div className="signoff-icon">✓</div>
        <div>
          <div className="eyebrow">human sign-off</div>
          <h2 style={{ margin: "6px 0", letterSpacing: "-0.04em" }}>O sistema evidencia; o profissional decide.</h2>
          <p style={{ color: "var(--muted)", lineHeight: 1.55, margin: 0 }}>Somi não emite parecer fiscal nem substitui revisão de contador/advogado tributarista. Ele torna auditável o cálculo determinístico, a cobertura da evidência e a diferença entre lei, estimativa e hipótese. Simulação; não é orientação fiscal, contábil ou jurídica.</p>
        </div>
        <a className="button-secondary" href="#evidencia">revisar evidências</a>
      </div>
    </section>
  );
}

export default function ProductApp() {
  const featured = presetsData.presets[0];
  const row2027 = featured.rows.find((r) => r.year === 2027) ?? featured.rows[0];
  return (
    <>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <div className="app-shell">
      <header className="topbar">
        <div className="brand"><div className="brand-mark">S</div><span>Somi Fiscal</span></div>
        <nav className="topnav" aria-label="Navegação principal">
          <a href="#simulador">simulador</a><a href="#duelo">IA × motor</a><a href="#evidencia">evidência</a><a href="#cenarios">cenários</a>
        </nav>
        <div className="status-pill">zero login · static-first</div>
      </header>
      </div>

      <main className="app-shell" id="conteudo" tabIndex={-1}>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">reforma tributária brasileira · 2025–2033</div>
          <h1>O imposto muda. A prova continua.</h1>
          <p><strong>Em 1º de janeiro de 2027, a CBS substitui PIS/Cofins.</strong> Somi mostra ano a ano o imposto calculado em cinco operações sintéticas de exemplo. A aritmética CBS/IBS/IS do motor foi comparada com a calculadora da Receita no escopo medido; as lacunas de cobertura ficam visíveis.</p>
          <div className="hero-actions">
            <a className="button-primary" href="#simulador">abrir simulador</a>
            <a className="button-secondary" href="#duelo">ver IA × motor</a>
          </div>
        </div>
        <div className="hero-card" aria-label="Resumo do exemplo 2027">
          <div className="mini-label">exemplo 2027 · {featured.label}</div>
          <div className="hero-number">{money(row2027.answer.net_cash_payable_brl)} <small>débito bruto, sem créditos</small></div>
          <div className="badge-row">
            <span className="badge verified">Método CBS/IBS/IS comparado com a Receita</span>
            <span className="badge estimated">alíquota pós-2026 estimada</span>
          </div>
          <div className="hero-card-grid">
            <div className="metric-mini"><span>CBS destacada</span><b>{money(row2027.answer.cbs_highlighted_brl)}</b></div>
            <div className="metric-mini"><span>IBS destacado</span><b>{money(row2027.answer.ibs_highlighted_brl)}</b></div>
            <div className="metric-mini"><span>legado ainda presente</span><b>{money(row2027.answer.legacy_tax_brl)}</b></div>
            <div className="metric-mini"><span>passos de prova</span><b>{row2027.proof_dag.length}</b></div>
          </div>
        </div>
      </section>

      <SimulatorSection />
      <DuelSection />
      <Evidence />
      <ScenarioSection />
      <Signoff />

      </main>
      <div className="app-shell">
      <footer className="footer">
        <hr />
        <strong>Somi Fiscal</strong> · motor tributário: contabench commit {presetsData.engine.commit.slice(0, 12)} · artefatos estáticos com hash em <code>public/data/artifact-manifest.json</code>.<br />
        Split payment é tratado apenas como cenário hipotético. Nenhum conteúdo constitui parecer fiscal, contábil ou jurídico.
      </footer>
      </div>
    </>
  );
}
