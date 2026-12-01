"use client";

import { useState } from "react";
import styles from "./BrazilReformTimeline.module.css";

interface PainStat {
  id: string;
  kicker: string;
  metric: string;
  detail: string;
}

interface ReformPhase {
  id: string;
  years: string;
  stage: string;
  shortRule: string;
  citation: string;
  detail: string;
  isDual: boolean;
}

const PAIN_STATS: PainStat[] = [
  {
    id: "hours",
    kicker: "TEMPO DE CONFORMIDADE",
    // compliance-allow: number.untraced World Bank & PwC, Paying Taxes 2020 / Doing Business 2020
    metric: "1.501 h/ano",
    // compliance-allow: number.untraced World Bank & PwC, Paying Taxes 2020 / Doing Business 2020
    detail: "Brasil vs. 156 h na média da OCDE (World Bank e PwC, Paying Taxes 2020).",
  },
  {
    id: "norms",
    kicker: "VOLUME NORMATIVO",
    // compliance-allow: number.untraced IBPT, Quantidade de Normas Editadas no Brasil (2024)
    metric: "517 mil normas",
    detail: "Editadas desde 1988, média acima de 40 regras tributárias por dia (IBPT, 2024).",
  },
  {
    id: "transition",
    kicker: "TRANSIÇÃO PARALELA",
    metric: "7 anos",
    detail: "De 2026 a 2032, tributos antigos e novos dividem a mesma nota sob a EC 132/2023 e a LC 214/2025.",
  },
];

const PHASES: ReformPhase[] = [
  {
    id: "2025",
    years: "2025",
    stage: "Regime atual",
    shortRule: "ICMS, ISS, PIS, Cofins e IPI por dentro",
    citation: "LC 87/1996, art. 13; STF Tema 69",
    detail: "Cinco tributos incidem sobre o consumo com cálculo por dentro e exclusão do ICMS da base de PIS e Cofins.",
    isDual: false,
  },
  {
    id: "2026",
    years: "2026",
    stage: "Ano de teste",
    shortRule: "CBS 0,9% e IBS 0,1% (LC 214, art. 348)",
    citation: "EC 132/2023, ADCT art. 125; LC 214/2025, art. 348",
    detail: "CBS de 0,9% e IBS de 0,1% aparecem na nota fiscal, com dispensa de pagamento para quem cumpre obrigações acessórias (LC 214/2025, art. 348).",
    isDual: true,
  },
  {
    id: "2027-2028",
    years: "2027 a 2028",
    stage: "CBS cheia",
    shortRule: "CBS substitui PIS e Cofins; entra o IS",
    citation: "EC 132/2023, ADCT arts. 126 e 127",
    detail: "PIS e Cofins acabam, a CBS entra cheia e o Imposto Seletivo começa, enquanto ICMS e ISS seguem integrais (EC 132/2023, ADCT arts. 126 e 127).",
    isDual: true,
  },
  {
    id: "2029-2032",
    years: "2029 a 2032",
    stage: "Regime duplo",
    shortRule: "ICMS e ISS caem 10% ao ano (ADCT art. 128)",
    citation: "EC 132/2023, ADCT art. 128; LC 214/2025, art. 12",
    detail: "Por quatro anos seguidos, ICMS e ISS caem 10% ao ano por dentro enquanto o IBS sobe por fora na mesma proporção (EC 132/2023, ADCT art. 128).",
    isDual: true,
  },
  {
    id: "2033",
    years: "2033",
    stage: "IVA dual pleno",
    shortRule: "Apenas CBS e IBS por fora",
    citation: "EC 132/2023, ADCT art. 129",
    detail: "ICMS e ISS deixam de existir e incidem apenas CBS e IBS por fora sobre o preço líquido sem imposto (EC 132/2023, ADCT art. 129).",
    isDual: false,
  },
];

export function BrazilReformTimeline() {
  const [activeId, setActiveId] = useState<string>("2029-2032");
  const activePhase = PHASES.find((phase) => phase.id === activeId) ?? PHASES[3];

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIdx = (idx + 1) % PHASES.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIdx = (idx - 1 + PHASES.length) % PHASES.length;
    } else if (event.key === "Home") {
      nextIdx = 0;
    } else if (event.key === "End") {
      nextIdx = PHASES.length - 1;
    }
    if (nextIdx !== null) {
      event.preventDefault();
      const targetPhase = PHASES[nextIdx];
      setActiveId(targetPhase.id);
      const btn = document.getElementById(`cb-phase-btn-${targetPhase.id}`);
      btn?.focus();
    }
  };

  return (
    <div className={styles.root} data-testid="bench-timeline">
      <div className={styles.painStrip} role="list" aria-label="Indicadores de complexidade tributária no Brasil">
        {PAIN_STATS.map((item) => (
          <div key={item.id} className={styles.painCell} role="listitem">
            <span className={styles.painKicker}>{item.kicker}</span>
            <strong className={styles.painMetric}>{item.metric}</strong>
            <p className={styles.painDetail}>{item.detail}</p>
          </div>
        ))}
      </div>

      <div className={styles.timelineBlock}>
        <div className={styles.headerRow}>
          <div className={styles.headerCopy}>
            <span className={styles.kicker}>CRONOGRAMA LEGAL · EC 132/2023 E LC 214/2025</span>
            <h2 className={styles.title}>Sete anos com dois regimes na mesma nota</h2>
            <p className={styles.subtitle}>
              Selecione uma etapa de 2025 a 2033 para ver o que muda na nota e qual artigo entra em vigor.
            </p>
          </div>
          <span className={styles.dualTag}>4 anos de regime duplo (2029 a 2032)</span>
        </div>

        <div className={styles.bracketRow} aria-hidden="true">
          <div className={styles.bracketSpacer} />
          <div className={styles.bracketBar}>
            <span className={styles.bracketLabel}>Transição de 7 anos (2026 a 2032)</span>
          </div>
          <div className={styles.bracketSpacer} />
        </div>

        <ol
          className={styles.rail}
          aria-label="Linha do tempo da reforma tributária brasileira de 2025 a 2033"
        >
          {PHASES.map((phase, idx) => {
            const isActive = phase.id === activePhase.id;
            return (
              <li
                key={phase.id}
                className={`${styles.step} ${phase.isDual ? styles.stepDual : ""} ${isActive ? styles.stepActive : ""}`}
              >
                <button
                  id={`cb-phase-btn-${phase.id}`}
                  type="button"
                  className={styles.stepButton}
                  aria-pressed={isActive}
                  onClick={() => setActiveId(phase.id)}
                  onKeyDown={(event) => handleKeyDown(event, idx)}
                >
                  <span className={styles.stepTop}>
                    <span className={styles.stepYear}>{phase.years}</span>
                    {phase.isDual && <span className={styles.stepPip} aria-hidden="true" />}
                  </span>
                  <span className={styles.stepStage}>{phase.stage}</span>
                  <span className={styles.stepShort}>{phase.shortRule}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className={styles.detailSlab} role="region" aria-live="polite" aria-label="Detalhe da etapa selecionada">
          <div className={styles.detailMeta}>
            <span className={styles.detailBadge}>{activePhase.years}</span>
            <strong className={styles.detailStage}>{activePhase.stage}</strong>
            <code className={styles.detailCitation}>{activePhase.citation}</code>
          </div>
          <p className={styles.detailText}>{activePhase.detail}</p>
        </div>

        <p className={styles.footnote}>
          Fontes: World Bank e PwC (Paying Taxes 2020), IBPT (2024), EC 132/2023 (ADCT, arts. 125 a 129) e LC 214/2025 (arts. 343 a 348). O Simples Nacional (LC 123) permanece fora do escopo deste motor.
        </p>
      </div>
    </div>
  );
}
