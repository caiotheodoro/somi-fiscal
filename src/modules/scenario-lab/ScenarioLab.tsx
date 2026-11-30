/** @jsxRuntime automatic */
/** @jsxImportSource react */
"use client";

import { useId, useMemo, useState } from "react";
import type { ScenarioResult } from "@/lib/types";
import {
  SCENARIO_COPY as T,
  SCENARIO_DISCLAIMER_EN,
  SCENARIO_DISCLAIMER_PT,
  SCENARIO_RATE_NOTE_PT,
  SCENARIO_RESULT_CAPTION_PT,
  SCENARIO_SHORT_DISCLAIMER_PT,
} from "./copy";
import {
  SCENARIO_BOUNDS as B,
  SCENARIO_DEFAULTS,
  SCENARIO_DEFAULT_ENABLED,
  SCENARIO_ILLUSTRATIVE_BASE_BRL,
  clampControls,
  evaluateScenario,
  formatBrl,
  formatDays,
  formatPct,
  parseBrlAmount,
  shareOfBase,
  type ScenarioControls,
} from "./scenarioModel";
import styles from "./ScenarioLab.module.css";

export type ScenarioLabChange = {
  enabled: boolean;
  baseBrl: number | null;
  controls: ScenarioControls;
  /** null whenever the lab is off. */
  result: ScenarioResult | null;
};

export type ScenarioLabProps = {
  /**
   * Base amount for the scenario, as produced elsewhere by the tax engine
   * (number or engine decimal string such as "12345.67"). The lab never derives
   * or modifies it. When omitted, the user types an illustrative amount.
   */
  taxDueBrl?: number | string | null;
  /** Where the base came from, e.g. "CBS + IBS destacados · 2029". Shown next to the amount. */
  baseSourceLabel?: string;
  /** Keep `false` (default) unless a host explicitly opts in. */
  defaultEnabled?: boolean;
  onChange?: (change: ScenarioLabChange) => void;
  className?: string;
};

type SliderProps = {
  id: string;
  label: string;
  help: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
};

function Slider({ id, label, help, value, display, min, max, step, onChange }: SliderProps) {
  return (
    <div className={styles.control}>
      <div className={styles.controlHead}>
        <label htmlFor={id} className={styles.controlLabel}>
          {label}
        </label>
        <output htmlFor={id} className={styles.controlValue}>
          {display}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className={styles.range}
        min={min}
        max={max}
        step={step}
        value={value}
        aria-describedby={`${id}-help`}
        aria-valuetext={display}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <p id={`${id}-help`} className={styles.help}>
        {help}
      </p>
    </div>
  );
}

export default function ScenarioLab({
  taxDueBrl,
  baseSourceLabel,
  defaultEnabled = SCENARIO_DEFAULT_ENABLED,
  onChange,
  className,
}: ScenarioLabProps) {
  const uid = useId();
  const [enabled, setEnabled] = useState(defaultEnabled);
  const [controls, setControls] = useState<ScenarioControls>(SCENARIO_DEFAULTS);
  const [typedBase, setTypedBase] = useState(
    SCENARIO_ILLUSTRATIVE_BASE_BRL.toFixed(2).replace(".", ","),
  );

  const hostProvidesBase = taxDueBrl !== undefined && taxDueBrl !== null;
  const baseBrl = hostProvidesBase ? parseBrlAmount(taxDueBrl) : parseBrlAmount(typedBase);
  const baseInvalid = baseBrl === null;

  const result = useMemo(
    () => evaluateScenario(enabled, baseBrl, controls),
    [enabled, baseBrl, controls],
  );

  const emit = (nextEnabled: boolean, nextControls: ScenarioControls) =>
    onChange?.({
      enabled: nextEnabled,
      baseBrl,
      controls: nextControls,
      result: evaluateScenario(nextEnabled, baseBrl, nextControls),
    });

  const update = (patch: Partial<ScenarioControls>) => {
    const next = clampControls({ ...controls, ...patch });
    setControls(next);
    emit(enabled, next);
  };

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    emit(next, controls);
  };

  const reset = () => {
    setControls(SCENARIO_DEFAULTS);
    emit(enabled, SCENARIO_DEFAULTS);
  };

  const share = result ? shareOfBase(result, baseBrl) : null;
  const ratePct = formatPct(controls.dailyCarryingCostRate, 2);

  return (
    <section
      className={[styles.lab, enabled ? styles.on : styles.off, className].filter(Boolean).join(" ")}
      aria-labelledby={`${uid}-title`}
      data-testid="scenario-lab"
      data-scenario-enabled={enabled ? "true" : "false"}
    >
      <header className={styles.header}>
        <div className={styles.titles}>
          <h2 id={`${uid}-title`} className={styles.title}>
            {T.title} <span className={styles.badge}>{T.badge}</span>
          </h2>
          <p className={styles.subtitle}>{SCENARIO_SHORT_DISCLAIMER_PT}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={T.toggleLabel}
          aria-controls={`${uid}-body`}
          className={styles.switch}
          onClick={toggle}
          data-testid="scenario-lab-toggle"
        >
          <span className={styles.switchTrack} aria-hidden="true">
            <span className={styles.switchThumb} />
          </span>
          <span className={styles.switchText}>{enabled ? T.toggleOn : T.toggleOff}</span>
        </button>
      </header>

      <p className={styles.disclaimer} role="note" lang="pt-BR" data-testid="scenario-lab-disclaimer">
        {SCENARIO_DISCLAIMER_PT}
      </p>
      <p className={styles.disclaimerEn} lang="en">
        {SCENARIO_DISCLAIMER_EN}
      </p>

      <div id={`${uid}-body`}>
        {!enabled ? (
          <p className={styles.offHint}>{T.offHint}</p>
        ) : (
          <div className={styles.body}>
            <div className={styles.controls}>
              <div className={styles.control}>
                <div className={styles.controlHead}>
                  <label htmlFor={`${uid}-base`} className={styles.controlLabel}>
                    {T.baseLabel}
                  </label>
                  {hostProvidesBase && (
                    <span className={styles.controlValue} data-testid="scenario-lab-base">
                      {baseInvalid ? "—" : formatBrl(baseBrl)}
                    </span>
                  )}
                </div>
                {hostProvidesBase ? (
                  <p id={`${uid}-base`} className={styles.help}>
                    {baseSourceLabel ? `${baseSourceLabel}. ` : ""}
                    {T.baseFromEngine}
                  </p>
                ) : (
                  <>
                    <input
                      id={`${uid}-base`}
                      className={styles.text}
                      inputMode="decimal"
                      autoComplete="off"
                      value={typedBase}
                      aria-invalid={baseInvalid}
                      aria-describedby={`${uid}-base-help`}
                      onChange={(e) => setTypedBase(e.target.value)}
                    />
                    <p id={`${uid}-base-help`} className={styles.help}>
                      {baseInvalid ? "Informe um valor em reais, por exemplo 1.000,00. " : ""}
                      {T.baseIllustrative}
                    </p>
                  </>
                )}
              </div>

              <Slider
                id={`${uid}-wh`}
                label={T.withholding}
                help={T.withholdingHelp}
                value={controls.withholdingPct}
                display={formatPct(controls.withholdingPct)}
                {...B.withholdingPct}
                onChange={(n) => update({ withholdingPct: n })}
              />
              <Slider
                id={`${uid}-sl`}
                label={T.settlementLag}
                help={T.settlementLagHelp}
                value={controls.settlementLagDays}
                display={formatDays(controls.settlementLagDays)}
                {...B.settlementLagDays}
                onChange={(n) => update({ settlementLagDays: n })}
              />
              <Slider
                id={`${uid}-rl`}
                label={T.recoveryLag}
                help={T.recoveryLagHelp}
                value={controls.creditRecoveryLagDays}
                display={formatDays(controls.creditRecoveryLagDays)}
                {...B.creditRecoveryLagDays}
                onChange={(n) => update({ creditRecoveryLagDays: n })}
              />
              <Slider
                id={`${uid}-cr`}
                label={T.carryingRate}
                help={SCENARIO_RATE_NOTE_PT}
                value={controls.dailyCarryingCostRate}
                display={ratePct}
                {...B.dailyCarryingCostRate}
                onChange={(n) => update({ dailyCarryingCostRate: n })}
              />
              <button type="button" className={styles.reset} onClick={reset}>
                {T.reset}
              </button>
            </div>

            {result && (
              <div className={styles.results} aria-live="polite" data-testid="scenario-lab-results">
                <dl className={styles.rows}>
                  <div className={styles.row}>
                    <dt>{T.withheld}</dt>
                    <dd data-testid="scenario-withheld">{formatBrl(result.withheldBrl)}</dd>
                  </div>
                  <div className={styles.row}>
                    <dt>{T.settlementCost}</dt>
                    <dd data-testid="scenario-settlement-cost">
                      {formatBrl(result.settlementFloatCostBrl)}
                    </dd>
                  </div>
                  <div className={styles.row}>
                    <dt>{T.recoveryCost}</dt>
                    <dd data-testid="scenario-recovery-cost">
                      {formatBrl(result.creditRecoveryCostBrl)}
                    </dd>
                  </div>
                  <div className={`${styles.row} ${styles.total}`}>
                    <dt>{T.total}</dt>
                    <dd data-testid="scenario-total">
                      {formatBrl(result.totalTimingCostBrl)}
                      {share !== null && (
                        <span className={styles.share}>
                          {formatPct(share, 2)} {T.shareOfBase}
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>
                {baseBrl === 0 && <p className={styles.help}>{T.baseZero}</p>}
                <p className={styles.caption}>{SCENARIO_RESULT_CAPTION_PT}</p>
                <details className={styles.formula}>
                  <summary>{T.formulaSummary}</summary>
                  <ul>
                    <li>valor retido = valor-base × percentual retido</li>
                    <li>custo de liquidação = valor retido × taxa ao dia × dias de liquidação</li>
                    <li>custo de recuperação = valor retido × taxa ao dia × dias de recuperação</li>
                    <li>custo total = custo de liquidação + custo de recuperação</li>
                  </ul>
                  <p>
                    Juros simples, arredondados ao centavo. Aritmética de prazo apenas; nenhuma
                    alíquota ou regra tributária é aplicada aqui.
                  </p>
                </details>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
