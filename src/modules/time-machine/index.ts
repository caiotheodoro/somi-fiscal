export { TimeMachine, default } from "./TimeMachine";
export type { ProofSlotContext, TimeMachineProps } from "./TimeMachine";
export { ComparisonTable } from "./ComparisonTable";
export { CompositionBar } from "./CompositionBar";
export { CoverageSummary } from "./CoverageSummary";
export { EraNarrative } from "./EraNarrative";
export { PresetPicker } from "./PresetPicker";
export { ProofPanel, formatProofValue } from "./ProofPanel";
export { YearScrubber } from "./YearScrubber";
export { buildPresetCsv, csvFilename, downloadCsv, escapeCsvCell, CSV_HEADERS } from "./csv";
export type { CsvDialect, CsvOptions } from "./csv";
export { buildPresetXlsx, downloadXlsx, xlsxFilename, XLSX_HEADERS, XLSX_MIME } from "./xlsx";
export { eraHighlights, eraInfoOf, eraKeyOf, rowCitations } from "./eras";
export type { EraHighlight, EraInfo, EraKey } from "./eras";
export { formatBrl, formatCentavos, formatRate, formatRelativeChange, fromCentavos, toCentavos } from "./money";
export {
  AMOUNT_COLUMNS,
  amountDelta,
  cashDiffersFromHighlighted,
  clampYear,
  composition,
  findPreset,
  findRow,
  proofGaps,
  usesEstimatedRates,
  visibleColumns,
  yearsOf,
} from "./selectors";
export type { AmountColumn, AmountDelta, AmountField, CompositionSlice, ProofGaps, TimeMachineSelection } from "./selectors";
