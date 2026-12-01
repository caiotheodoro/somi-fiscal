import styles from "./SpedArchitectureChart.module.css";

const TOTAL_WORLDS = 54;
const READER_WINS = 54;
const HYBRID_COSTLIER = 45;
const GRID_COLS = 27;
const CELL_SIZE = 16;
const CELL_GAP = 4;
const CELL_STEP = CELL_SIZE + CELL_GAP;
const GRID_WIDTH = GRID_COLS * CELL_STEP - CELL_GAP;
const GRID_HEIGHT = 2 * CELL_STEP - CELL_GAP;

const WORLD_INDICES = Array.from({ length: TOTAL_WORLDS }, (_, idx) => idx);
const HYBRID_TRACK_PCT = `${Math.round((HYBRID_COSTLIER / TOTAL_WORLDS) * 100)}%`;

export function SpedArchitectureChart() {
  return (
    <article className={styles.root} data-testid="bench-sped-study" aria-labelledby="cb-sped-title">
      <div className={styles.header}>
        <span className={styles.kicker}>BENCHMARK 03 · PESQUISA COMPLEMENTAR (PREPRINT NO ZENODO)</span>
        <h3 id="cb-sped-title" className={styles.title}>
          No SPED, leitor sem loop com regras venceu agentes híbridos em 54 de 54 mundos
        </h3>
        <p className={styles.subtitle}>
          Auditoria de ECD e EFD-Contribuições (Lei 8.218/1991, art. 12): separar leitura de cálculo evitou falhas e custo extra.
        </p>
      </div>

      <div className={styles.gridPanel}>
        <div className={styles.gridBlock}>
          <div className={styles.gridLabelRow}>
            <span className={styles.seriesName}>Leitor em passada única + regras determinísticas</span>
            <strong className={styles.statWin}>54 / 54 vitórias (0 derrotas)</strong>
          </div>
          <svg
            className={styles.gridSvg}
            viewBox={`0 0 ${GRID_WIDTH} ${GRID_HEIGHT}`}
            role="img"
            aria-label="Grade de 54 mundos sem empate do preprint no Zenodo: leitor em passada única com regras determinísticas venceu em 54 de 54 mundos, com 0 derrotas."
          >
            {WORLD_INDICES.map((idx) => {
              const col = idx % GRID_COLS;
              const row = Math.floor(idx / GRID_COLS);
              return (
                <rect
                  key={idx}
                  x={col * CELL_STEP}
                  y={row * CELL_STEP}
                  width={CELL_SIZE}
                  height={CELL_SIZE}
                  className={idx < READER_WINS ? styles.cellWin : styles.cellRest}
                />
              );
            })}
          </svg>
        </div>

        <div className={styles.gridDivider} aria-hidden="true" />

        <div className={styles.gridBlock}>
          <div className={styles.gridLabelRow}>
            <span className={styles.seriesName}>Agente híbrido (modelo decidindo em loop)</span>
            <strong className={styles.statCostlier}>45 / 54 mundos mais caro</strong>
          </div>
          <svg
            className={styles.gridSvg}
            viewBox={`0 0 ${GRID_WIDTH} ${GRID_HEIGHT}`}
            role="img"
            aria-label="Grade de 54 mundos sem empate do preprint no Zenodo: agente híbrido em loop saiu mais caro em 45 de 54 mundos, com 9 mundos restantes."
          >
            {WORLD_INDICES.map((idx) => {
              const col = idx % GRID_COLS;
              const row = Math.floor(idx / GRID_COLS);
              return (
                <rect
                  key={idx}
                  x={col * CELL_STEP}
                  y={row * CELL_STEP}
                  width={CELL_SIZE}
                  height={CELL_SIZE}
                  className={idx < HYBRID_COSTLIER ? styles.cellCostlier : styles.cellRest}
                />
              );
            })}
          </svg>
        </div>

        <div className={styles.legendRow} aria-label="Legenda da grade de 54 mundos">
          <span className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles.swatchWin}`} aria-hidden="true" />
            Vitória do leitor + regras (54 de 54)
          </span>
          <span className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles.swatchCostlier}`} aria-hidden="true" />
            Agente híbrido mais caro (45 de 54)
          </span>
          <span className={styles.legendItem}>
            <span className={`${styles.swatch} ${styles.swatchRest}`} aria-hidden="true" />
            9 mundos restantes
          </span>
        </div>
      </div>

      <div className={styles.leaderboard} role="table" aria-label="Resumo comparativo dos 54 mundos sem empate no SPED">
        <div className={`${styles.lbRow} ${styles.lbHead}`} role="row">
          <span role="columnheader">Arquitetura avaliada</span>
          <span role="columnheader" className={styles.lbTrackCol}>Proporção (de 54 mundos)</span>
          <span role="columnheader" className={styles.lbValCol}>Resultado</span>
        </div>

        <div className={`${styles.lbRow} ${styles.lbRowHero}`} role="row">
          <span role="cell" className={styles.lbName}>Leitor sem loop + regras determinísticas</span>
          <span role="cell" className={styles.lbTrackCol}>
            <span className={styles.track} aria-hidden="true">
              <span className={styles.fillWin} style={{ width: "100%" }} />
            </span>
          </span>
          <span role="cell" className={styles.lbValCol}>
            <strong className={styles.lbNumWin}>54 / 54</strong>
            <span className={styles.lbNote}>0 derrotas</span>
          </span>
        </div>

        <div className={styles.lbRow} role="row">
          <span role="cell" className={styles.lbName}>Agente híbrido em loop</span>
          <span role="cell" className={styles.lbTrackCol}>
            <span className={styles.track} aria-hidden="true">
              <span className={styles.fillCostlier} style={{ width: HYBRID_TRACK_PCT }} />
            </span>
          </span>
          <span role="cell" className={styles.lbValCol}>
            <strong className={styles.lbNumCostlier}>45 / 54</strong>
            <span className={styles.lbNote}>mais caro</span>
          </span>
        </div>
      </div>

      <div className={styles.footerSlab}>
        <p className={styles.footnote}>
          Preprint aberto &ldquo;Priced, not passed&rdquo; (ECD e EFD-Contribuições sob a Lei 8.218/1991, art. 12). Pesquisa complementar exploratória dos autores, não revisada por pares e fora do escopo do código submetido.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px" }}>
          <a
            className={styles.zenodoLink}
            href="https://doi.org/10.5281/zenodo.24697525"
            target="_blank"
            rel="noopener noreferrer"
          >
            Ler preprint no Zenodo (DOI 10.5281/zenodo.24697525)
          </a>
          <a
            className={styles.zenodoLink}
            href="https://github.com/caiotheodoro/malha"
            target="_blank"
            rel="noopener noreferrer"
          >
            Repositório malha (GitHub) ↗
          </a>
        </div>
      </div>
    </article>
  );
}
