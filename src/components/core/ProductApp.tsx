"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { artifactManifest, brl, duelReplay, evalScorecard, evidenceData, pct, presetsData } from "@/lib/data";
import type { EvalRow } from "@/lib/types";
import { DuelReplayPanel } from "@/modules/duel";
import { ScenarioLab } from "@/modules/scenario-lab";
import { amountDelta, findPreset, findRow } from "@/modules/time-machine/selectors";
import { formatRelativeChange } from "@/modules/time-machine/money";
import { Logo } from "@/brand/somi/logo";
import { GuidedDemoPlayer } from "@/modules/guided-demo/GuidedDemoPlayer";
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
      setErrorNote("Sem conexão para buscar /data/*.json agora. O app segue 100% funcional offline; confira com python3 submission/verify_hashes.py.");
    }
  }, [pinned]);

  const passedCount = rows.filter((r) => r.ok).length;

  return (
    <div className="verify-bar" data-testid="sha256-verifier">
      <div className="verify-head">
        <div className="verify-copy">
          <span className="research-eyebrow">INTEGRIDADE CRIPTOGRÁFICA · WEB CRYPTO SHA-256</span>
          <p>
            {state === "done" ? (
              passedCount === rows.length ? (
                <strong className="verify-ok">
                  {passedCount} de {rows.length} artefatos íntegros — SHA-256 recomputado agora no seu navegador.
                </strong>
              ) : (
                <strong className="verify-fail">
                  {passedCount} de {rows.length} artefatos conferidos com sucesso.
                </strong>
              )
            ) : state === "error" ? (
              <span>{errorNote}</span>
            ) : (
              <span>
                Confira os {pinned.length} arquivos estáticos servidos em <code>/data/</code> contra o manifesto pinado no build.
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

function TelemetryTicker() {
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

  return (
    <div className="ticker-bar" aria-label="Resumo verificado dos artefatos">
      <div className="app-shell">
        <ul className="ticker-list">
          <li>
            <span>RECEITA FEDERAL</span>
            <strong>
              {int(r.n_compared)} / {int(r.n_vectors)} ({int(r.n_discrepancies)} dif.)
            </strong>
          </li>
          <li>
            <span>CONTROLE NEGATIVO</span>
            <strong>
              {control.discrepancies ?? "n/d"} / {control.n_compared ?? "n/d"}
            </strong>
          </li>
          <li>
            <span>INDÚSTRIA B2B</span>
            <strong>{indRel ?? "n/d"}</strong>
          </li>
          <li>
            <span>SERVIÇO TI</span>
            <strong>{srvRel ?? "n/d"}</strong>
          </li>
          <li>
            <span>LLM COM LEI</span>
            <strong>{devStatuteRow ? pct(devStatuteRow.centavo_accuracy) : "n/d"} ao centavo</strong>
          </li>
        </ul>
      </div>
    </div>
  );
}

function DuelBand() {
  return (
    <section className="band" id="duelo" aria-labelledby="duel-section-title">
      <div className="app-shell">
        <div className="band-head">
          <h2 id="duel-section-title" className="two-tone">
            Modelos de linguagem erram a conta.{" "}
            <span>Mesmo com a lei inteira no prompt.</span>
          </h2>
          <p className="band-sub">
            Compare respostas gravadas de <code>{cleanModelName(duelReplay.model_id)}</code> sem e com texto legal contra a referência determinística do motor.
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

  const devStatuteRow = allRows.find(
    (row) => row.split === duelReplay.split && row.model_id === duelReplay.model_id && row.arm === "arm1b_oracle_statute",
  );
  const devClosedRow = allRows.find(
    (row) => row.split === duelReplay.split && row.model_id === duelReplay.model_id && row.arm === "arm0_parametric",
  );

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
    <section className="band" id="evidencia" aria-labelledby="evidence-section-title">
      <div className="app-shell">
        <div className="band-head">
          <h2 id="evidence-section-title" className="two-tone">
            Conferido com a Receita Federal.{" "}
            <span>Com limites declarados na mesma tela.</span>
          </h2>
          <p className="band-sub">
            Aritmética CBS/IBS/IS verificada contra a calculadora open-source da Receita, com controle negativo e fronteira explícita de escopo.
          </p>
        </div>

        <div className="bento-3">
          <article className="bento-card bento-card-dark">
            <span className="bento-eyebrow">PARIDADE RECEITA FEDERAL ({r.rfb_db_version.version})</span>
            <strong className="bento-metric">
              {int(r.n_compared)} / {int(r.n_vectors)}
            </strong>
            <p className="bento-desc">
              Vetores comparados em {r.fields_compared.join(", ")} com <strong>{int(r.n_discrepancies)} divergências</strong> em tolerância de {brl(r.tolerance_brl)} ({int(rejected)} recusados por regra de entrada da Receita).
            </p>
          </article>

          <article className="bento-card">
            <span className="bento-eyebrow">CONTROLE NEGATIVO</span>
            <strong className="bento-metric">
              {control.discrepancies ?? "n/d"} de {control.n_compared === undefined ? "n/d" : int(control.n_compared)}
            </strong>
            <p className="bento-desc">
              Ao trocar o arredondamento de half-even para half-up de propósito, a checagem acusou falhas reais, provando que o teste não é vazio.
            </p>
          </article>

          <article className="bento-card">
            <span className="bento-eyebrow">PILOTO DE MODELOS (DEV)</span>
            <strong className="bento-metric">
              {devStatuteRow ? pct(devStatuteRow.centavo_accuracy) : "n/d"} vs{" "}
              {devClosedRow ? pct(devClosedRow.centavo_accuracy) : "n/d"}
            </strong>
            <p className="bento-desc">
              Acerto ao centavo com e sem texto legal em {devStatuteRow?.n_items ?? "n/d"} itens. Mesmo com a lei no prompt, modelos ainda falham ao centavo.
            </p>
          </article>
        </div>

        <article className="research-card" aria-label="Pesquisa complementar publicada no Zenodo">
          <div className="research-copy">
            <span className="research-eyebrow">PESQUISA COMPLEMENTAR · PREPRINT ABERTO NO ZENODO</span>
            <h3>
              Mesma tese medida em auditoria SPED: leitor sem loop + regras venceu o agente híbrido em 54 de 54 mundos.
            </h3>
            <p>
              No preprint complementar publicado pelos autores (<em>Priced, not passed</em>, ECD e EFD-Contribuições sob a Lei 8.218/1991, art. 12), automação determinística superou todos os agentes medidos; o agente híbrido saiu mais caro em 45 de 54 mundos sem empate, enquanto o modelo usado uma única vez como transcritor para regras determinísticas teve 0 derrotas. Preprint exploratório, não revisado por pares e fora do escopo do código submetido.
            </p>
          </div>
          <div className="research-aside">
            <div className="research-stat">
              <strong>54 / 54</strong>
              <span>mundos sem empate (0 derrotas)</span>
            </div>
            <a
              className="button-secondary button-sm"
              href="https://doi.org/10.5281/zenodo.24697525"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ler preprint (Zenodo) ↗
            </a>
          </div>
        </article>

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
                  O recibo valida a aritmética CBS/IBS/IS dadas as alíquotas de entrada. Ficam fora:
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
    <section className="band band-tight" id="cenarios" aria-labelledby="scenario-section-title">
      <div className="app-shell">
        <div className="band-head">
          <h2 id="scenario-section-title" className="two-tone">
            Split payment como hipótese.{" "}
            <span>Nunca como regra já vigente.</span>
          </h2>
          <p className="band-sub">
            Previsto nos arts. 31 a 35 da LC 214/2025 e dependente de ato conjunto do CGIBS e da Receita. Ative o laboratório para simular prazo e custo financeiro sobre a operação selecionada.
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

  const r = evidenceData.rfb_receipt;

  return (
    <>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>

      <main id="conteudo" tabIndex={-1}>
        <GuidedDemoPlayer />

        <div className="topbar-wrap">
          <div className="topbar app-shell">
            <a className="brand" href="#simulador">
              <Logo label="Somi" className="brand-lockup" />
              <span className="brand-product">Auditoria completa</span>
            </a>
            <nav className="topnav" aria-label="Navegação da auditoria">
              <a href="#simulador">Simulador</a>
              <a href="#duelo">Duelo LLM</a>
              <a href="#evidencia">Prova RFB</a>
              <a href="#cenarios">Split payment</a>
            </nav>
            <div className="topbar-actions">
              <Link className="button-primary button-sm" href="/app/" data-testid="topbar-open-platform">
                Abrir plataforma →
              </Link>
            </div>
          </div>
        </div>

        <section className="hero-band" aria-labelledby="hero-title">
          <div className="app-shell">
            <div className="hero-head">
              <div className="hero-stat-pill">
                <span>REFORMA TRIBUTÁRIA BRASILEIRA 2025 A 2033</span>
                <code>
                  {int(r.n_compared)}/{int(r.n_vectors)} RECEITA ({int(r.n_discrepancies)} DIF.)
                </code>
              </div>
              <h1 id="hero-title">Explore os números completos ou abra a plataforma.</h1>
              <p className="hero-sub">
                Em 1º de janeiro de 2027, a CBS substitui PIS e Cofins e redesenha a carga de cada setor até 2033. O Somi Fiscal calcula no motor determinístico <code>contabench</code> e entrega a prova artigo por artigo.
              </p>
              <div className="hero-cta-row">
                <Link className="button-primary" href="/app/" data-testid="hero-open-platform">
                  Abrir plataforma livre →
                </Link>
                <Link className="button-secondary" href="/demo/">
                  Tela cheia da demo guiada ↗
                </Link>
                <a className="button-secondary" href="#duelo">
                  Ver duelo modelo vs. motor
                </a>
              </div>
            </div>

            <TimelineCockpit onSelectionChange={handleSelectionChange} />
          </div>
        </section>

        <TelemetryTicker />
        <DuelBand />
        <EvidenceBand />
        <ScenarioBand selection={selection} />
      </main>

      <div className="footer-wrap">
        <footer className="footer app-shell">
          <div className="footer-head">
            <div className="footer-brand">
              <Logo label="Somi" className="footer-lockup" />
              <span className="brand-product">Fiscal</span>
            </div>
            <p>
              Motor <code>contabench</code> commit <span className="mono">{presetsData.engine.commit.slice(0, 12)}</span> ·{" "}
              <a href="/data/artifact-manifest.json">
                <code>public/data/artifact-manifest.json</code>
              </a>{" "}
              ·{" "}
              <a href="https://doi.org/10.5281/zenodo.24697525" target="_blank" rel="noopener noreferrer">
                Preprint Zenodo (SPED)
              </a>
            </p>
          </div>
          <p>
            Simulação com dados sintéticos, sem transações financeiras reais. Nenhum conteúdo desta página constitui parecer fiscal, contábil ou jurídico. O sistema mostra a prova; o profissional decide.
          </p>
        </footer>
      </div>
    </>
  );
}
