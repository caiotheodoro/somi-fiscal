export { default as ScenarioLab } from "./ScenarioLab";
export type { ScenarioLabProps, ScenarioLabChange } from "./ScenarioLab";
export { calculateScenario } from "./scenarioMath";
export {
  SCENARIO_BOUNDS,
  SCENARIO_DEFAULTS,
  SCENARIO_DEFAULT_ENABLED,
  SCENARIO_ILLUSTRATIVE_BASE_BRL,
  clampControls,
  evaluateScenario,
  parseBrlAmount,
  toScenarioInput,
} from "./scenarioModel";
export type { ScenarioControls } from "./scenarioModel";
export {
  SCENARIO_COPY,
  SCENARIO_DISCLAIMER_EN,
  SCENARIO_DISCLAIMER_PT,
  SCENARIO_RESULT_CAPTION_PT,
  SCENARIO_SHORT_DISCLAIMER_EN,
  SCENARIO_SHORT_DISCLAIMER_PT,
} from "./copy";
