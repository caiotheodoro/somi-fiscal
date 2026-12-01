"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { artifactManifest, brl, duelReplay, evalScorecard, evidenceData, pct, presetsData } from "@/lib/data";
import type { EvalRow } from "@/lib/types";
import { Logo } from "@/brand/somi/logo";
import {
  BrazilReformTimeline,
  ModelAccuracyBenchmark,
  SpedArchitectureChart,
  TransitionShockChart,
} from "@/modules/cognition-benchmarks";
import { DuelReplayPanel } from "@/modules/duel";
import { GuidedDemoPlayer } from "@/modules/guided-demo/GuidedDemoPlayer";
import { ScenarioLab } from "@/modules/scenario-lab";
import { formatRelativeChange } from "@/modules/time-machine/money";
import { amountDelta, findPreset, findRow } from "@/modules/time-machine/selectors";
import { TimelineCockpit, type TimelineSelectionPayload } from "@/modules/timeline-cockpit/TimelineCockpit";

type ScoreRow = EvalRow & {
  accuracy_tolerance_brl?: string;
  raw_git_last_commit_at?: string | null;
  run_date?: string | null;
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
  "post-2026 reference-rate correctness": "fixação futura das alíquotas de referência pós-2026",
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

type HashCheckRow = {
  file: string;
  expected: string;
  actual: string | null;
  ok: boolean;
};

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await window.crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function ArtifactHashVerifier() {
  const [state, setState] = useState<"idle" | "running" | "done" | "error">("idle");
  const [rows, setRows] = useState<HashCheckRow[]>([]);
  const [errorNote, setErrorNote] = useState<string | null>(null);

  const pinned = useMemo(() => {
    const map: Array<[string, string]> = [];
    for (const [name, meta] of Object.entries(artifactManifest.artifacts)) {
      map.push([name, meta.sha256]);
    }
    for (const [name, meta] of Object.entries(artifactManifest.supplementary_artifacts ?? {})) {
      map.push([name, meta.sha256]);
    }
    return map.sort(([a], [b]) => a.localeCompare(b));
  }, []);

  const runCheck = useCallback(async () => {
    if (typeof window === "undefined" || !window.crypto?.subtle) {
      setState("error");
      setErrorNote("Web Crypto indisponível neste navegador. Use python3 submission/verify_hashes.py no terminal.");
      return;
    }
    setState("running");
    setErrorNote(null);
    try {
      const checked: HashCheckRow[] = [];
      for (const [file, expected] of pinned) {
        const res = await fetch(`/data/${file}`, { cache: "no-store" });
        if (!res.ok) {
          checked.push({ file, expected, actual: null, ok: false });
          continue;
        }
        const actual = await sha256Hex(await res.arrayBuffer());
        checked.push({ file, expected, actual, ok: actual === expected });
      }
      setRows(checked);
      setState("done");
    } catch {
      setState("error");
      setErrorNote("Sem conexão para buscar /data/*.json agora. O app segue funcional offline; confira com python3 submission/verify_hashes.py.");
    }
  }, [pinned]);

  const passedCount = rows.filter((r) => r.ok).length;

  return (
    <div className="verify-bar" data-testid="sha256-verifier">
      <div className="verify-head">
        <div className="verify-copy">
          <span className="eyebrow">INTEGRIDADE · WEB CRYPTO SHA-256</span>
          <p role="status" aria-live="polite">
            {state === "done" ? (
              passedCount === rows.length ? (
                <strong className="verify-ok">
                  {passedCount} de {rows.length} arquivos conferidos. SHA-256 recomputado agora no navegador.
                </strong>
              ) : (
                <strong className="verify-fail">
                  {passedCount} de {rows.length} arquivos conferidos com sucesso.
                </strong>
              )
            ) : state === "error" ? (
              <span>{errorNote}</span>
            ) : (
              <span>
                Confira os {pinned.length} arquivos estáticos de <code>/data/</code> contra os hashes fixados no build.
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          className="button-secondary button-sm"
          data-testid="verify-sha256-btn"
          onClick={runCheck}
          disabled={state === "running"}
        >
          {state === "running"
            ? "Calculando SHA-256..."
            : state === "done"
              ? "Reverificar SHA-256"
              : "Verificar SHA-256 no navegador"}
        </button>
      </div>
      {state === "done" && rows.length > 0 && (
        <ul className="verify-list" aria-label="Resultado da conferência SHA-256">
          {rows.map((item) => (
            <li key={item.file}>
              <span className={item.ok ? "verify-badge-ok" : "verify-badge-fail"}>{item.ok ? "OK" : "DIF"}</span>
              <code>{item.file}</code>
              <span className="hash">{item.actual ? item.actual.slice(0, 16) : "indisponível"}…</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProblemBand() {
  const r = evidenceData.rfb_receipt;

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

  return (
    <section className="editorial-band" id="problema" aria-labelledby="thesis-title">
      <div className="app-shell">
        <div className="thesis-head">
          <p className="eyebrow">SOMI FISCAL · REFORMA TRIBUTÁRIA BRASILEIRA (2025 A 2033)</p>
          <h1 id="thesis-title">A IA explica o imposto. O motor determinístico faz a conta.</h1>
          <p className="thesis-lead">
            De 2026 a 2032, empresas brasileiras vão calcular dois sistemas de imposto ao mesmo tempo na mesma nota. Planilhas quebram todo ano e modelos de linguagem erram ao centavo mesmo lendo a lei inteira.
          </p>
        </div>

        <ol className="clarity-grid" aria-label="Resumo em três passos: problema, solução e prova">
          <li>
            <span className="eyebrow">01 · O PROBLEMA</span>
            <strong className="clarity-title">
              Dois regimes na mesma nota ({indRel ?? "n/d"} indústria vs {srvRel ?? "n/d"} TI)
            </strong>
            <p className="clarity-desc">
              ICMS, ISS, PIS, Cofins, CBS e IBS convivem de 2026 a 2032 sob a EC 132/2023 e a LC 214/2025. Um erro de cálculo distorce margem e preço, e modelos de linguagem ainda erram ao centavo.
            </p>
          </li>
          <li>
            <span className="eyebrow">02 · O QUE RESOLVEMOS</span>
            <strong className="clarity-title">Leitura com IA, cálculo exato em motor aberto</strong>
            <p className="clarity-desc">
              A IA lê o caso, explica a regra e aponta divergências. O motor aberto{" "}
              <a
                className="proof-link"
                href="https://github.com/caiotheodoro/contabench"
                target="_blank"
                rel="noopener noreferrer"
              >
                contabench ↗
              </a>{" "}
              faz toda a conta em Decimal e entrega o artigo exato da lei para o profissional assinar.
            </p>
          </li>
          <li>
            <span className="eyebrow">03 · A PROVA E O PAPER</span>
            <strong className="clarity-title">
              {int(r.n_compared)}/{int(r.n_vectors)} Receita ({int(r.n_discrepancies)} dif.) · 54/54 SPED
            </strong>
            <p className="clarity-desc">
              Paridade em {brl(r.tolerance_brl)} contra a calculadora open-source da Receita. No{" "}
              <a
                className="proof-link"
                href="https://doi.org/10.5281/zenodo.24697525"
                target="_blank"
                rel="noopener noreferrer"
              >
                paper aberto no Zenodo ↗
              </a>{" "}
              (código em{" "}
              <a
                className="proof-link"
                href="https://github.com/caiotheodoro/malha"
                target="_blank"
                rel="noopener noreferrer"
              >
                caiotheodoro/malha ↗
              </a>
              ), a mesma tese venceu agentes híbridos em 54 de 54 mundos SPED (pesquisa complementar exploratória).
            </p>
          </li>
        </ol>

        <div className="timeline-wrap">
          <BrazilReformTimeline />
        </div>
      </div>
    </section>
  );
}

function BenchmarksBand() {
  return (
    <section className="editorial-band" id="benchmarks" aria-labelledby="benchmarks-title">
      <div className="app-shell">
        <div className="band-head">
          <p className="eyebrow">BENCHMARKS E EVIDÊNCIA EMPÍRICA</p>
          <h2 id="benchmarks-title" className="section-title">
            Impacto setorial, erro de LLMs e prova em SPED.
          </h2>
          <p className="band-sub">
            Cada figura abaixo lê os artefatos estáticos gerados offline pelo motor <code>contabench</code> e o preprint complementar publicado no Zenodo.
          </p>
        </div>

        <div className="benchmark-stack">
          <div className="benchmark-item">
            <TransitionShockChart />
          </div>
          <div className="benchmark-item">
            <ModelAccuracyBenchmark />
          </div>
          <div className="benchmark-item">
            <SpedArchitectureChart />
          </div>
        </div>
      </div>
    </section>
  );
}

function DuelBand() {
  return (
    <section className="audit-band" id="duelo" aria-labelledby="duel-section-title">
      <div className="app-shell">
        <div className="band-head">
          <p className="eyebrow">AUDITORIA 02 · DUELO GRAVADO</p>
          <h2 id="duel-section-title" className="section-title">
            Compare a resposta do modelo com o motor.
          </h2>
          <p className="band-sub">
            Veja execuções gravadas de <code>{cleanModelName(duelReplay.model_id)}</code>, sem e com a lei no prompt, lado a lado com a trilha legal do motor.
          </p>
        </div>

        <div className="stage-shell">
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

function EvidenceBand() {
  const r = evidenceData.rfb_receipt;
  const control = (r.negative_control ?? {}) as { discrepancies?: number; n_compared?: number };
  const rejected = r.n_rfb_rejected ?? r.n_vectors - r.n_compared;
  const allRows = evalScorecard.rows as ScoreRow[];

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
    <section className="audit-band" id="evidencia" aria-labelledby="evidence-section-title">
      <div className="app-shell">
        <div className="band-head">
          <p className="eyebrow">AUDITORIA 03 · PARIDADE RFB E INTEGRIDADE</p>
          <h2 id="evidence-section-title" className="section-title">
            Confira a paridade com a Receita e os hashes.
          </h2>
          <p className="band-sub">
            O motor bate com a calculadora open-source da Receita em {int(r.n_compared)} de {int(r.n_vectors)} vetores, traz controle negativo de arredondamento e verifica cada arquivo estático por SHA-256 no navegador.
          </p>
        </div>

        <div className="verify-ledger">
          <article className="ledger-card">
            <span className="eyebrow">PARIDADE RECEITA FEDERAL ({r.rfb_db_version.version})</span>
            <strong className="ledger-metric">
              {int(r.n_compared)} / {int(r.n_vectors)}
            </strong>
            <p className="ledger-desc">
              Vetores comparados em {r.fields_compared.join(", ")} com <strong>{int(r.n_discrepancies)} divergências</strong> em tolerância de {brl(r.tolerance_brl)} ({int(rejected)} recusados por regra de entrada da Receita). Comparação técnica não significa endosso ou homologação pela Receita Federal.
            </p>
          </article>

          <article className="ledger-card">
            <span className="eyebrow">CONTROLE NEGATIVO (MUTAÇÃO HALF-UP)</span>
            <strong className="ledger-metric">
              {control.discrepancies ?? "n/d"} / {control.n_compared === undefined ? "n/d" : int(control.n_compared)}
            </strong>
            <p className="ledger-desc">
              Ao trocar o arredondamento de half-even para half-up de propósito, a checagem acusou falhas reais, provando que o teste detecta divergências.
            </p>
          </article>

          <article className="ledger-card">
            <span className="eyebrow">PAPER ABERTO NO ZENODO (SPED)</span>
            <strong className="ledger-metric">54 / 54</strong>
            <p className="ledger-desc">
              Preprint complementar <em>Priced, not passed</em> (ECD e EFD-Contribuições sob a Lei 8.218/1991, art. 12): leitor sem loop + regras teve 0 derrotas contra agente híbrido. Estudo exploratório, não revisado por pares e fora do código submetido.{" "}
              <a
                className="proof-link"
                href="https://doi.org/10.5281/zenodo.24697525"
                target="_blank"
                rel="noopener noreferrer"
              >
                DOI 10.5281/zenodo.24697525 ↗
              </a>{" "}
              ·{" "}
              <a
                className="proof-link"
                href="https://github.com/caiotheodoro/malha"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub malha ↗
              </a>
            </p>
          </article>
        </div>

        <ArtifactHashVerifier />

        <details className="audit-drawer">
          <summary>
            Abrir recibo completo da Receita, scorecard dos 3 modelos avaliados e limites de cobertura
          </summary>
          <div className="audit-drawer-body">
            <div className="split-2">
              <div className="split-cell">
                <h3>Recibo da comparação com a Receita</h3>
                <dl className="ledger">
                  <div><dt>Vetores gerados</dt><dd>{int(r.n_vectors)}</dd></div>
                  <div><dt>Comparados</dt><dd>{int(r.n_compared)}</dd></div>
                  <div><dt>Recusados por regra de entrada</dt><dd>{int(rejected)}</dd></div>
                  <div><dt>Discrepâncias</dt><dd>{int(r.n_discrepancies)}</dd></div>
                  <div><dt>Tolerância</dt><dd>{brl(r.tolerance_brl)}</dd></div>
                  <div><dt>Base de dados</dt><dd>{r.rfb_db_version.version}</dd></div>
                  <div className="ledger-wide">
                    <dt>Repositório e commit</dt>
                    <dd className="mono">{r.rfb_repo} @ {r.rfb_commit_sha.slice(0, 12)}</dd>
                  </div>
                  <div className="ledger-wide">
                    <dt>SHA-256 do recibo</dt>
                    <dd className="hash">{r.sha256}</dd>
                  </div>
                </dl>
              </div>

              <div className="split-cell">
                <h3>O que fica fora do recibo</h3>
                <p className="lead-sm">
                  O recibo confere a aritmética CBS/IBS/IS dadas as alíquotas de entrada. Ficam fora:
                </p>
                <ul className="plain-list">
                  {r.not_covered.map((item) => {
                    const pt = NOT_COVERED_PT[item];
                    return pt ? <li key={item}>{pt}</li> : <li key={item} lang="en">{item}</li>;
                  })}
                </ul>
              </div>
            </div>

            <div>
              <h3 className="audit-subhead">Scorecard gravado dos 3 modelos avaliados (piloto)</h3>
              <p className="lead-sm">
                Execuções de piloto em <code>dev</code> e <code>val_cal</code> (<code>test_frozen</code> intocado). Não é ranking confirmatório.
              </p>
              <div className="table-wrap" role="region" aria-label="Scorecard dos três modelos avaliados" tabIndex={0}>
                <table>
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
                Métrica principal: acerto ao centavo (diferença R$ 0,00).
                {hasRunDate ? null : lastCommit ? (
                  <> Data de execução não registrada na origem; último commit dos brutos em {lastCommit}.</>
                ) : null}
              </p>
            </div>
          </div>
        </details>
      </div>
    </section>
  );
}

function ScenarioBand({ selection }: { selection: TimelineSelectionPayload | null }) {
  const taxDueBrl = selection?.row.answer.net_cash_payable_brl;
  const baseSourceLabel = selection
    ? `${splitTitle(selection.preset.label)} (${selection.row.year})`
    : undefined;

  return (
    <section className="audit-band" id="cenarios" aria-labelledby="scenario-section-title">
      <div className="app-shell">
        <div className="band-head">
          <p className="eyebrow">AUDITORIA 04 · CENÁRIO HIPOTÉTICO</p>
          <h2 id="scenario-section-title" className="section-title">
            Simule o split payment como hipótese.
          </h2>
          <p className="band-sub">
            Previsto nos arts. 31 a 35 da LC 214/2025 e dependente de ato conjunto do CGIBS e da Receita, o laboratório testa prazo e custo financeiro sobre a operação escolhida.
          </p>
        </div>

        <div className="stage-shell">
          <ScenarioLab taxDueBrl={taxDueBrl} baseSourceLabel={baseSourceLabel} />
        </div>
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

      <main id="conteudo" tabIndex={-1}>
        <GuidedDemoPlayer />

        <div className="cognition-editorial">
          <div className="topbar-wrap">
            <div className="topbar app-shell">
              <a className="brand" href="#problema">
                <Logo label="Somi" className="brand-lockup" />
                <span className="brand-product">Fiscal</span>
              </a>
              <nav className="topnav" aria-label="Navegação da página">
                <a href="#problema">O problema</a>
                <a href="#benchmarks">Benchmarks</a>
                <a href="#simulador">Simulador</a>
                <a href="#duelo">Duelo LLM</a>
                <a href="#evidencia">Prova RFB</a>
              </nav>
              <div className="topbar-actions">
                <Link className="button-primary button-sm" href="/app/" data-testid="topbar-open-platform">
                  Abrir plataforma →
                </Link>
              </div>
            </div>
          </div>

          <ProblemBand />
          <BenchmarksBand />

          <section className="audit-band" id="simulador" aria-labelledby="simulador-section-title">
            <div className="app-shell">
              <div className="band-head">
                <p className="eyebrow">AUDITORIA 01 · SIMULADOR DETERMINÍSTICO</p>
                <h2 id="simulador-section-title" className="section-title">
                  Simule a transição ano a ano.
                </h2>
                <p className="band-sub">
                  Escolha um setor, alterne o ano entre 2025 e 2033 e inspecione cada artigo aplicado no cálculo.
                </p>
              </div>

              <TimelineCockpit onSelectionChange={handleSelectionChange} />
            </div>
          </section>

          <DuelBand />
          <EvidenceBand />
          <ScenarioBand selection={selection} />
        </div>
      </main>

      <div className="footer-wrap">
        <footer className="footer app-shell">
          <div className="footer-head">
            <div className="footer-brand">
              <Logo label="Somi" className="footer-lockup" />
              <span className="brand-product">Fiscal</span>
            </div>
            <p>
              Motor{" "}
              <a href="https://github.com/caiotheodoro/contabench" target="_blank" rel="noopener noreferrer">
                <code>contabench</code>
              </a>{" "}
              commit <span className="mono">{presetsData.engine.commit.slice(0, 12)}</span> ·{" "}
              <a href="https://github.com/caiotheodoro/somi-fiscal" target="_blank" rel="noopener noreferrer">
                GitHub somi-fiscal
              </a>{" "}
              ·{" "}
              <a href="https://github.com/caiotheodoro/malha" target="_blank" rel="noopener noreferrer">
                GitHub malha (SPED)
              </a>{" "}
              ·{" "}
              <a href="https://doi.org/10.5281/zenodo.24697525" target="_blank" rel="noopener noreferrer">
                Preprint Zenodo (DOI)
              </a>{" "}
              ·{" "}
              <a href="/data/artifact-manifest.json">
                <code>artifact-manifest.json</code>
              </a>{" "}
              · <Link href="/app/">Plataforma</Link> · <Link href="/demo/">Demo guiada</Link>
            </p>
          </div>
          <p>
            Simulação com dados sintéticos (Lucro Real e Presumido; Simples Nacional LC 123 fora do escopo), sem transações financeiras reais. Nenhum conteúdo desta página constitui parecer fiscal, contábil ou jurídico. O sistema mostra a prova; o profissional decide.
          </p>
        </footer>
      </div>
    </>
  );
}
