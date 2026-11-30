/** @jsxRuntime automatic @jsxImportSource react */
import type { Preset } from "@/lib/types";
import { presetFacts } from "./labels";
import styles from "./TimeMachine.module.css";

type PresetPickerProps = {
  presets: Preset[];
  selectedId: string;
  onSelect: (presetId: string) => void;
  /** Shared `name` for the radio group. */
  name: string;
};

/** Radio group of preset operations, followed by the facts of the selected one. */
export function PresetPicker({ presets, selectedId, onSelect, name }: PresetPickerProps) {
  const selected = presets.find((preset) => preset.id === selectedId);
  const facts = selected ? presetFacts(selected) : [];

  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.sectionLabel}>1. Escolha a operação</legend>
      <div className={styles.presetGrid}>
        {presets.map((preset) => (
          <label key={preset.id} className={styles.presetCard}>
            <input
              className={styles.srOnly}
              type="radio"
              name={name}
              value={preset.id}
              checked={preset.id === selectedId}
              onChange={() => onSelect(preset.id)}
            />
            <span className={styles.presetLabel}>{preset.label}</span>
            <span className={styles.presetOperation}>{preset.operation}</span>
          </label>
        ))}
      </div>
      {facts.length > 0 && (
        <ul className={styles.facts} aria-label="Dados da operação selecionada">
          {facts.map((fact) => (
            <li key={fact.label} className={styles.fact}>
              <span className={styles.factLabel}>{fact.label}</span>
              <span className={styles.factValue}>{fact.value}</span>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
