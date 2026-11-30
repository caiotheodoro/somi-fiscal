/**
 * Somi Fiscal accessibility kit. See ./README.md for the implementation guide.
 * Import the stylesheet once in the app shell:  import "@/components/a11y/a11y.css";
 */
export { VisuallyHidden, type VisuallyHiddenProps } from "./VisuallyHidden";
export { SkipLink, MAIN_CONTENT_ID, type SkipLinkProps } from "./SkipLink";
export {
  AnnouncerProvider,
  LiveStatus,
  useAnnounce,
  type Announce,
  type AnnouncerProviderProps,
  type LiveStatusProps,
  type Politeness,
} from "./LiveRegion";
export { Tabs, type TabItem, type TabsProps } from "./Tabs";
export { RadioGroup, type RadioGroupProps, type RadioOption } from "./RadioGroup";
export { YearSlider, type YearSliderProps } from "./YearSlider";
export { Disclosure, type DisclosureProps } from "./Disclosure";
export {
  FiscalAbbr,
  ForeignText,
  Money,
  ScrollRegion,
  StatusLabel,
  type FiscalAbbrProps,
  type ForeignTextProps,
  type MoneyProps,
  type ScrollRegionProps,
  type StatusLabelProps,
  type StatusTone,
} from "./Semantics";
export {
  REDUCED_MOTION_QUERY,
  scrollBehaviorFor,
  usePrefersReducedMotion,
} from "./usePrefersReducedMotion";
export { clampIndex, nextRovingIndex, type RovingOptions, type RovingOrientation } from "./roving";
export {
  A11Y_DARK_PAIRS,
  A11Y_FALLBACK_PAIRS,
  A11Y_LIGHT_PAIRS,
  FOCUS_RING_TONES,
  CONTRAST_MINIMUM,
  auditContrast,
  bestRingContrast,
  blend,
  contrastRatio,
  meetsContrast,
  parseHex,
  relativeLuminance,
  type ContrastFinding,
  type ContrastLevel,
  type ContrastPair,
  type Rgb,
} from "./contrast";
export {
  FISCAL_GLOSSARY,
  MISSING_VALUE_TEXT,
  PAGE_LANG,
  brlMachineValue,
  formatBrlExact,
  formatIsoDatePt,
  isFiscalTerm,
  parseDecimalString,
  plural,
  yearValueText,
  type BrlParts,
  type FiscalTerm,
} from "./ptBR";
