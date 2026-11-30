/**
 * Golden-path suite for Somi Fiscal (lane: e2e-golden-path).
 *
 * Walks the Layer-0 release floor of contracts/release-contract.json the way a
 * judge would, with no account and no API key:
 *   zero-login load -> preset -> year -> proof + coverage labels ->
 *   recorded model-vs-engine duel -> CSV export -> (optional) Scenario Lab.
 *
 * Rules this file follows
 *   - No transcribed numbers. Every expected amount, rule id, citation, label
 *     and hash is read at run time from public/data/*.json, the artifacts the
 *     app itself is generated from (contabench is the only tax engine).
 *   - Selector-tolerant. Controls are found by an optional `data-testid`
 *     contract first, then by role / native element / visible text, so the
 *     suite survives the integrator swapping the inline shell for the lane
 *     modules (select -> radio group, range input -> year radios, ...).
 *   - Optional surfaces (Scenario Lab is Layer 1) skip with a reason instead
 *     of passing vacuously.
 *
 * Target: SOMI_BASE_URL, else Playwright `baseURL`, else PLAYWRIGHT_BASE_URL /
 * BASE_URL, else http://127.0.0.1:3000. Include any BASE_PATH prefix in the URL. Artifacts dir: SOMI_DATA_DIR, else
 * <cwd>/public/data.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { DuelExample, DuelReplay, Preset, PresetRow, PresetsData, ProofStep } from "../../src/lib/types";

/* ------------------------------------------------------------------ */
/* Artifacts (expected values come from here, never from this file)    */
/* ------------------------------------------------------------------ */

const DATA_DIR = process.env.SOMI_DATA_DIR ?? path.resolve(process.cwd(), "public", "data");

function artifact<T>(name: string): T {
  const file = path.join(DATA_DIR, name);
  if (!existsSync(file)) {
    throw new Error(`Missing generated artifact ${file}; run from the repo root or set SOMI_DATA_DIR.`);
  }
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

const presetsData = artifact<PresetsData>("presets.json");
const duelReplay = artifact<DuelReplay>("duel-replay.json");

const PRESETS = presetsData.presets;
const YEARS = presetsData.years;
const FIRST_YEAR = Math.min(...YEARS);
const LAST_YEAR = Math.max(...YEARS);

const FALLBACK_BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? process.env.BASE_URL ?? "http://127.0.0.1:3000";
const APP_PATH = process.env.SOMI_APP_PATH ?? "";

/** Routes resolve relative to the base so a deployment under BASE_PATH (next.config.ts) keeps its prefix. */
function target(baseURL: string | undefined, route = APP_PATH): string {
  const base = process.env.SOMI_BASE_URL ?? baseURL ?? FALLBACK_BASE_URL;
  return new URL(route.replace(/^\/+/, ""), base.endsWith("/") ? base : `${base}/`).toString();
}

/* ------------------------------------------------------------------ */
/* Text helpers                                                        */
/* ------------------------------------------------------------------ */

function esc(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Escaped literal that tolerates any whitespace run (NBSP, wraps) where the source has a space. */
function loose(text: string): string {
  return text.trim().split(/\s+/).map(esc).join("\\s+");
}

function isZero(decimal: string | null | undefined): boolean {
  return decimal === null || decimal === undefined || Number(decimal) === 0;
}

/**
 * Matches an engine decimal string ("47483.71") however the UI or a CSV
 * prints it: pt-BR "47.483,71", raw "47483.71", "47483,71" or "47,483.71".
 * Digits are never rounded or truncated: all centavos must be present.
 */
function moneyRe(decimal: string): RegExp {
  const [intPart, frac = "00"] = decimal.replace(/^-/, "").split(".");
  let grouped = "";
  for (let i = 0; i < intPart.length; i += 1) {
    grouped += intPart[i];
    const remaining = intPart.length - 1 - i;
    if (remaining > 0 && remaining % 3 === 0) grouped += "[.,\\s\\u00a0\\u202f]?";
  }
  return new RegExp(`(?<![\\d.,])${grouped}[.,]${frac.padEnd(2, "0")}(?!\\d)`);
}

function visible(locator: Locator): Locator {
  return locator.filter({ visible: true });
}

async function expectText(scope: Page | Locator, pattern: RegExp | string, what: string, timeout = 7_000) {
  await expect(visible(scope.getByText(pattern)).first(), what).toBeVisible({ timeout });
}

async function bodyText(page: Page): Promise<string> {
  return page.evaluate(() => document.body?.innerText ?? "");
}

function rowOf(preset: Preset, year: number): PresetRow {
  const row = preset.rows.find((r) => r.year === year);
  if (!row) throw new Error(`presets.json has no ${year} row for ${preset.id}`);
  return row;
}

/** Short, unique head of a preset label ("Indústria de móveis — venda B2B" -> "Indústria de móveis"). */
function presetHead(preset: Preset): string {
  return preset.label.split(/\s+[—–-]\s+/)[0].trim();
}

/* ------------------------------------------------------------------ */
/* Page helpers                                                        */
/* ------------------------------------------------------------------ */

type Watch = { pageErrors: string[]; authChallenges: string[] };

function watch(page: Page): Watch {
  const w: Watch = { pageErrors: [], authChallenges: [] };
  page.on("pageerror", (err) => w.pageErrors.push(String(err?.stack ?? err)));
  page.on("response", (res) => {
    if (res.status() === 401 || res.status() === 403) w.authChallenges.push(`${res.status()} ${res.url()}`);
  });
  return w;
}

async function openApp(page: Page, baseURL: string | undefined) {
  const response = await page.goto(target(baseURL), { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("load");
  // Bounded wait so React has hydrated before the first interaction.
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => undefined);
  return response;
}

/**
 * Select a preset operation. Order: test-id contract, native <select>, radio
 * group, then any button/tab/option carrying the preset label.
 */
async function selectPreset(page: Page, preset: Preset): Promise<string> {
  const byContract = visible(page.locator(`[data-testid="preset-${preset.id}"], [data-preset-id="${preset.id}"]`));
  if (await byContract.count()) {
    await byContract.first().click();
    return "data-testid";
  }

  const select = page.locator("select").filter({ has: page.locator(`option[value="${preset.id}"]`) });
  if (await select.count()) {
    await select.first().selectOption(preset.id);
    await expect(select.first()).toHaveValue(preset.id);
    return "select";
  }

  const radio = page.locator(`input[type="radio"][value="${preset.id}"]`);
  if (await radio.count()) {
    const label = visible(page.locator("label").filter({ has: radio }));
    if (await label.count()) await label.first().click();
    else await radio.first().check({ force: true });
    await expect(radio.first()).toBeChecked();
    return "radio";
  }

  const name = new RegExp(loose(presetHead(preset)), "i");
  const combo = visible(page.getByRole("combobox"));
  for (const role of ["radio", "tab", "option", "button"] as const) {
    let hit = visible(page.getByRole(role, { name }));
    if (!(await hit.count()) && role === "option" && (await combo.count())) {
      await combo.first().click();
      hit = visible(page.getByRole(role, { name }));
    }
    if (await hit.count()) {
      await hit.first().click();
      return `role=${role}`;
    }
  }
  throw new Error(`No control found to select preset "${preset.label}" (${preset.id}).`);
}

/** The chosen preset is reflected by the control itself (select value / checked radio) or by its visible label. */
async function expectPresetSelected(page: Page, preset: Preset) {
  const select = page.locator("select").filter({ has: page.locator(`option[value="${preset.id}"]`) });
  if (await select.count()) return expect(select.first(), `preset select holds ${preset.id}`).toHaveValue(preset.id);
  const radio = page.locator(`input[type="radio"][value="${preset.id}"]`);
  if (await radio.count()) return expect(radio.first(), `preset radio ${preset.id} is checked`).toBeChecked();
  return expectText(page, new RegExp(loose(presetHead(preset)), "i"), `label of ${preset.id} is visible`);
}

type YearSlider = { locator: Locator; indexBased: boolean };

/** The year slider is the range control whose bounds are the statutory window (not a Scenario Lab slider). */
async function findYearSlider(page: Page): Promise<YearSlider | null> {
  const candidates = visible(page.locator('input[type="range"], [role="slider"]'));
  const n = await candidates.count();
  for (let i = 0; i < n; i += 1) {
    const locator = candidates.nth(i);
    const bounds = await locator.evaluate((el) => ({
      min: Number(el.getAttribute("min") ?? el.getAttribute("aria-valuemin")),
      max: Number(el.getAttribute("max") ?? el.getAttribute("aria-valuemax")),
    }));
    if (bounds.min === FIRST_YEAR && bounds.max === LAST_YEAR) return { locator, indexBased: false };
    if (bounds.min === 0 && bounds.max === YEARS.length - 1) {
      const inContract = await locator.evaluate((el) => Boolean(el.closest('[data-testid="year-slider"]')) || /year|ano/i.test(`${el.id} ${el.getAttribute("name") ?? ""} ${el.getAttribute("aria-label") ?? ""}`));
      if (inContract) return { locator, indexBased: true };
    }
  }
  return null;
}

async function sliderValue(slider: Locator): Promise<number> {
  return slider.evaluate((el) =>
    Number(el instanceof HTMLInputElement ? el.value : el.getAttribute("aria-valuenow")),
  );
}

/**
 * Move the year control. A real slider is driven with the keyboard (what a
 * user does, and what React's onChange actually observes); otherwise the
 * suite falls back to year radios, a <select>, or per-year buttons.
 */
async function setYear(page: Page, year: number): Promise<string> {
  const slider = await findYearSlider(page);
  if (slider) {
    const want = slider.indexBased ? YEARS.indexOf(year) : year;
    await slider.locator.focus();
    for (let guard = 0; guard < YEARS.length + 2; guard += 1) {
      const now = await sliderValue(slider.locator);
      if (now === want) break;
      await slider.locator.press(now < want ? "ArrowRight" : "ArrowLeft");
    }
    await expect.poll(() => sliderValue(slider.locator), { message: `year slider should reach ${year}` }).toBe(want);
    return "slider";
  }

  const byContract = visible(page.locator(`[data-testid="year-${year}"], [data-year="${year}"]`));
  if (await byContract.count()) {
    await byContract.first().click();
    return "data-testid";
  }

  const radio = page.locator(`input[type="radio"][value="${year}"]`);
  if (await radio.count()) {
    const label = visible(page.locator("label").filter({ has: radio }));
    if (await label.count()) await label.first().click();
    else await radio.first().check({ force: true });
    await expect(radio.first()).toBeChecked();
    return "radio";
  }

  const select = page.locator("select").filter({ has: page.locator(`option[value="${year}"]`) });
  if ((await select.count()) === 1) {
    await select.first().selectOption(String(year));
    return "select";
  }

  // "2027", "Ver 2027", "2027R$ 30,75k" — but not "dev_T6_0001 · 2027" (duel picker).
  const name = new RegExp(`^\\D{0,12}${year}(?!\\d)`);
  for (const role of ["tab", "button", "option"] as const) {
    const hit = visible(page.getByRole(role, { name }));
    if (await hit.count()) {
      await hit.first().click();
      return `role=${role}`;
    }
  }
  throw new Error(`No control found to select year ${year}.`);
}

/** Engine amounts for one preset-year that the simulator must display, centavo-exact. */
function rowMarkers(row: PresetRow): Array<[field: string, value: string]> {
  const markers: Array<[string, string]> = [["total_invoice_brl", row.answer.total_invoice_brl]];
  if (!isZero(row.answer.net_cash_payable_brl)) markers.push(["net_cash_payable_brl", row.answer.net_cash_payable_brl]);
  return markers;
}

/**
 * The region that describes ONLY the selected preset-year (not the all-years
 * comparison table, not a static hero card): test-id contract first, else the
 * innermost section whose heading names both the preset and the year.
 * `null` means the shell offers no such region and callers fall back to
 * page-wide checks (weaker: a table listing every year can satisfy them).
 */
async function summaryScope(page: Page, preset: Preset, year: number): Promise<Locator | null> {
  const byContract = visible(page.locator('[data-testid="selected-row"], [data-testid="year-summary"]'));
  if (await byContract.count()) return byContract.first();
  const heading = page.getByRole("heading", {
    name: new RegExp(`${loose(presetHead(preset))}.*?(?<!\\d)${year}(?!\\d)`, "i"),
  });
  const sections = visible(page.locator("section, article").filter({ has: heading }));
  if (await sections.count()) return sections.last(); // ancestors precede descendants: last = innermost
  return null;
}

const scopeModes = new Set<string>();

async function expectRowShown(page: Page, preset: Preset, row: PresetRow) {
  for (const [field, value] of rowMarkers(row)) {
    await expectText(page, moneyRe(value), `${preset.id} ${row.year}: ${field}=${value} from presets.json should be on screen`);
  }
  const scope = await summaryScope(page, preset, row.year);
  scopeModes.add(scope ? "row=selected-year-region" : "row=page-wide(weak)");
  if (!scope) return;
  // Inside the selected-year region the two tax results must be this row's, zero included.
  for (const field of ["net_cash_payable_brl", "highlighted_tax_brl"] as const) {
    await expectText(
      scope,
      moneyRe(row.answer[field]),
      `${preset.id} ${row.year}: ${field}=${row.answer[field]} should be in the selected-year summary, not only in the all-years table`,
    );
  }
}

async function choose(page: Page, preset: Preset, year: number): Promise<PresetRow> {
  const row = rowOf(preset, year);
  // Retried as a unit: the first click can land before hydration finishes.
  await expect(async () => {
    await selectPreset(page, preset);
    await setYear(page, year);
    for (const [, value] of rowMarkers(row)) {
      await expect(visible(page.getByText(moneyRe(value))).first()).toBeVisible({ timeout: 2_000 });
    }
  }).toPass({ timeout: 20_000 });
  await expectRowShown(page, preset, row);
  return row;
}

/** A proof step counts as shown if its rule id or its citation is readable (text or accessible name). */
function proofStepLocator(scope: Page | Locator, step: ProofStep): Locator {
  const firstCitation = step.citation.split(";")[0];
  return visible(
    scope
      .getByText(step.rule_id, { exact: false })
      .or(scope.getByText(new RegExp(loose(step.citation))))
      .or(scope.getByText(new RegExp(loose(firstCitation))))
      .or(scope.locator(`[aria-label*="${step.rule_id}"]`)),
  );
}

const PROOF_TOGGLE = /prova|proof|cita[çc]|base legal|fundament|mem[óo]ria de c[áa]lculo|como (foi |é )?calculad/i;

/** If the proof is behind a disclosure/tab, open it. No-op when it is already on screen. */
async function revealProof(page: Page, row: PresetRow) {
  const marker = proofStepLocator(page, row.proof_dag[0]).first();
  if (await marker.isVisible().catch(() => false)) return;
  const toggles = visible(
    page
      .locator('[data-testid="proof-toggle"]')
      .or(page.getByRole("tab", { name: PROOF_TOGGLE }))
      .or(page.getByRole("button", { name: PROOF_TOGGLE }))
      .or(page.locator("summary").filter({ hasText: PROOF_TOGGLE })),
  );
  const n = Math.min(await toggles.count(), 6);
  for (let i = 0; i < n; i += 1) {
    await toggles.nth(i).click().catch(() => undefined);
    if (await marker.isVisible().catch(() => false)) return;
  }
}

const PROOF_HEADING = /prova|proof|base legal|fundament|mem[óo]ria de c[áa]lculo/i;

/**
 * The proof region of the selected row: test-id contract first, else the first
 * innermost section with a proof heading that contains the row's first rule
 * id. `null` -> callers fall back to page-wide checks (weaker: the duel panel
 * and the evidence section repeat rule ids and coverage wording).
 */
async function proofScope(page: Page, row: PresetRow): Promise<Locator | null> {
  const byContract = visible(page.locator('[data-testid="proof-panel"], [data-testid="proof-dag"]'));
  if (await byContract.count()) return byContract.first();
  const candidates = () => page.locator("section, article, details").filter({ has: page.getByRole("heading", { name: PROOF_HEADING }) });
  const innermost = visible(candidates().filter({ hasNot: candidates() }).filter({ hasText: row.proof_dag[0].rule_id }));
  if (await innermost.count()) return innermost.first();
  return null;
}

async function expectProofShown(page: Page, preset: Preset, row: PresetRow): Promise<Page | Locator> {
  expect(row.proof_dag.length, `${preset.id} ${row.year} has proof steps in presets.json`).toBeGreaterThan(0);
  await revealProof(page, row);
  const region = await proofScope(page, row);
  scopeModes.add(region ? "proof=proof-region" : "proof=page-wide(weak)");
  const scope: Page | Locator = region ?? page;
  for (const step of row.proof_dag) {
    await expect(
      proofStepLocator(scope, step).first(),
      `${preset.id} ${row.year}: proof step ${step.rule_id} (rule id or citation) should be visible`,
    ).toBeVisible();
  }
  return scope;
}

async function sectionScope(page: Page, testIds: string[], anchors: string[], heading: RegExp): Promise<Locator | null> {
  for (const id of testIds) {
    const hit = visible(page.locator(`[data-testid="${id}"]`));
    if (await hit.count()) return hit.first();
  }
  for (const anchor of anchors) {
    const hit = visible(page.locator(`section#${anchor}, [id="${anchor}"]`));
    if (await hit.count()) return hit.first();
  }
  const byHeading = visible(page.locator("section").filter({ has: page.getByRole("heading", { name: heading }) }));
  if (await byHeading.count()) return byHeading.last();
  return null;
}

async function duelScope(page: Page): Promise<Locator> {
  const find = () => sectionScope(page, ["duel-replay-panel", "duel-replay", "duel"], ["duelo", "duel"], /duelo|duel|IA\s*[×x]|modelo\s*[×x]|motor/i);
  let scope = await find();
  if (!scope) {
    const nav = visible(page.getByRole("tab", { name: /duelo|duel|IA\s*[×x]/i }).or(page.getByRole("link", { name: /duelo|duel|IA\s*[×x]/i })));
    if (await nav.count()) await nav.first().click();
    scope = await find();
  }
  if (!scope) throw new Error("Model-vs-engine duel section not found (Layer 0: replay_first_model_vs_engine_duel).");
  await scope.scrollIntoViewIfNeeded();
  return scope;
}

function duelTruth(example: DuelExample): string {
  const truth = example.ground_truth.primary_tax_brl ?? example.ground_truth.net_cash_payable_brl;
  return String(truth);
}

async function pickDuelExample(scope: Locator, example: DuelExample) {
  const shortId = example.task_id.replace(/^dev_/, "");
  const button = visible(scope.getByRole("button", { name: new RegExp(esc(shortId)) }));
  await expect(button.first(), `picker entry for recorded example ${example.task_id}`).toBeVisible();
  await button.first().click();
}

/* ------------------------------------------------------------------ */
/* Suite                                                               */
/* ------------------------------------------------------------------ */

test.describe("golden path", () => {
  test("artifact sanity: the generated data this suite derives expectations from is usable", () => {
    expect(PRESETS.length).toBeGreaterThan(0);
    expect(YEARS.length).toBeGreaterThan(1);
    for (const preset of PRESETS) {
      expect(preset.rows.map((r) => r.year), `${preset.id} covers every statutory year`).toEqual(YEARS);
    }
    expect(duelReplay.examples.length).toBeGreaterThan(0);
    expect(presetsData.engine.repo).toMatch(/contabench/);
  });

  test("zero-login load: the simulator is usable with no account, redirect or auth challenge", async ({ page, baseURL, context }) => {
    const w = watch(page);
    await context.clearCookies();
    const response = await openApp(page, baseURL);

    expect(response, "navigation produced a response").not.toBeNull();
    expect(response!.status(), "document status").toBeLessThan(400);
    const landed = new URL(page.url());
    expect(landed.origin, "no cross-origin (SSO) redirect").toBe(new URL(target(baseURL)).origin);
    expect(landed.pathname, "no redirect to an auth route").not.toMatch(/log-?in|sign-?in|sign-?up|auth|entrar|cadastro/i);

    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.locator('input[type="password"]'), "no password field").toHaveCount(0);
    await expect(
      visible(page.getByRole("button", { name: /^(entrar|login|log in|sign in|sign up|criar conta|cadastrar)$/i })),
      "no sign-in gate",
    ).toHaveCount(0);

    // Preset-driven simulator is there on first paint: every preset is offered...
    for (const preset of PRESETS) {
      await expect(
        page.getByText(new RegExp(loose(presetHead(preset)), "i")).first(),
        `preset "${preset.label}" is offered`,
      ).toBeAttached();
    }
    // ...and a statutory year is on screen without any interaction.
    await expectText(page, new RegExp(`(?<!\\d)(${YEARS.join("|")})(?!\\d)`), "a statutory year is visible on load");

    const lang = await page.locator("html").getAttribute("lang");
    test.info().annotations.push({ type: "html-lang", description: String(lang) });

    expect(w.authChallenges, "no 401/403 while loading").toEqual([]);
    expect(w.pageErrors, "no uncaught exception while loading").toEqual([]);
  });

  test("static artifacts are served and match the hashes in the served manifest", async ({ request, baseURL }) => {
    const manifestRes = await request.get(target(baseURL, "data/artifact-manifest.json"));
    expect(manifestRes.status(), "GET /data/artifact-manifest.json").toBe(200);
    const manifest = (await manifestRes.json()) as { artifacts: Record<string, { sha256: string }> };
    const names = Object.keys(manifest.artifacts);
    expect(names.length, "manifest lists artifacts").toBeGreaterThan(0);

    for (const name of names) {
      const res = await request.get(target(baseURL, `data/${name}`));
      expect(res.status(), `GET /data/${name}`).toBe(200);
      const served = createHash("sha256").update(await res.body()).digest("hex");
      expect(served, `sha256 of served ${name} equals manifest`).toBe(manifest.artifacts[name].sha256);

      // Informational: does the deployment serve the same bytes as this checkout?
      const local = path.join(DATA_DIR, name);
      if (existsSync(local)) {
        const localHash = createHash("sha256").update(readFileSync(local)).digest("hex");
        test.info().annotations.push({ type: "artifact", description: `${name} sha256=${served} same-as-checkout=${localHash === served}` });
      }
    }
  });

  test("preset selection: every preset shows the engine's amounts, centavo-exact", async ({ page, baseURL }) => {
    const w = watch(page);
    await openApp(page, baseURL);
    const year = YEARS.includes(2029) ? 2029 : YEARS[Math.floor(YEARS.length / 2)];

    for (const preset of PRESETS) {
      await test.step(`${preset.id} @ ${year}`, async () => {
        const row = await choose(page, preset, year);
        await expectRowShown(page, preset, row);
        await expectPresetSelected(page, preset);
      });
    }
    expect(w.pageErrors).toEqual([]);
  });

  test("year control: walking 2025 -> 2033 follows the engine row for each year", async ({ page, baseURL }) => {
    const w = watch(page);
    await openApp(page, baseURL);
    // Second preset when available, so a hero/featured card for the first preset cannot satisfy the assertions.
    const preset = PRESETS[1] ?? PRESETS[0];
    await selectPreset(page, preset);

    const mechanisms = new Set<string>();
    for (const year of [...YEARS, FIRST_YEAR]) {
      await test.step(`${preset.id} @ ${year}`, async () => {
        const row = rowOf(preset, year);
        await expect(async () => {
          mechanisms.add(await setYear(page, year));
          await expect(visible(page.getByText(moneyRe(row.answer.total_invoice_brl))).first()).toBeVisible({ timeout: 2_000 });
        }).toPass({ timeout: 15_000 });
        await expectRowShown(page, preset, row);
        await expectText(page, new RegExp(`(?<!\\d)${year}(?!\\d)`), `${year} is shown as a year`);
      });
    }
    test.info().annotations.push({ type: "year-control", description: [...mechanisms].join(",") });
    test.info().annotations.push({ type: "assertion-scope", description: [...scopeModes].sort().join(",") });

    const slider = await findYearSlider(page);
    if (slider && !slider.indexBased) {
      // Bounds are the statutory window; keyboard cannot leave it.
      await slider.locator.focus();
      await slider.locator.press("End");
      await expect.poll(() => sliderValue(slider.locator)).toBe(LAST_YEAR);
      await slider.locator.press("ArrowRight");
      await expect.poll(() => sliderValue(slider.locator)).toBe(LAST_YEAR);
      await slider.locator.press("Home");
      await expect.poll(() => sliderValue(slider.locator)).toBe(FIRST_YEAR);
    }
    expect(w.pageErrors).toEqual([]);
  });

  test("proof visibility: each selected row shows its proof steps, citations and coverage labels", async ({ page, baseURL }) => {
    const w = watch(page);
    await openApp(page, baseURL);
    const preset = PRESETS[0];

    for (const year of [FIRST_YEAR, YEARS.includes(2026) ? 2026 : YEARS[1], LAST_YEAR]) {
      await test.step(`${preset.id} @ ${year}`, async () => {
        const row = await choose(page, preset, year);
        const proof = await expectProofShown(page, preset, row);

        // At least one statutory citation is readable as text, not just rule ids.
        const citations = row.proof_dag.map((s) => proofStepCitation(proof, s));
        await expect
          .poll(async () => (await Promise.all(citations.map((c) => c.count()))).some((c) => c > 0), {
            message: `${year}: a statutory citation from presets.json is visible`,
          })
          .toBe(true);

        // Coverage labels (Layer 0: coverage_labels) for this row, verbatim from the artifact.
        for (const key of ["cbs_ibs_is_arithmetic", "legacy_tax_arithmetic", "post_2026_reference_rates"] as const) {
          await expectText(proof, new RegExp(loose(row.coverage[key]), "i"), `${year}: coverage label "${row.coverage[key]}" (${key}) is visible in the proof of this row`);
        }
      });
    }

    // The proof must follow the year: a rule that exists only in the last year's DAG is gone at the first year.
    const first = rowOf(preset, FIRST_YEAR);
    const last = rowOf(preset, LAST_YEAR);
    const onlyLast = last.proof_dag.find((s) => !first.proof_dag.some((f) => f.rule_id === s.rule_id));
    if (onlyLast) {
      await choose(page, preset, FIRST_YEAR);
      const region = await proofScope(page, first);
      if (region) {
        await expect(region.getByText(onlyLast.rule_id), `${onlyLast.rule_id} is not part of the ${FIRST_YEAR} proof`).toHaveCount(0);
      }
      test.info().annotations.push({ type: "proof-follows-year", description: region ? `checked ${onlyLast.rule_id} absent at ${FIRST_YEAR}` : "not checkable: no proof region" });
    }
    test.info().annotations.push({ type: "assertion-scope", description: [...scopeModes].sort().join(",") });
    expect(w.pageErrors).toEqual([]);
  });

  test("duel replay: recorded model answers are shown against the engine, labelled as recorded", async ({ page, baseURL }) => {
    const w = watch(page);
    await openApp(page, baseURL);
    const scope = await duelScope(page);

    // Provenance: the recorded model is named and the runs are labelled as recorded, not live.
    await expectText(scope, new RegExp(esc(duelReplay.model_id)), `model id ${duelReplay.model_id} from duel-replay.json is shown`);
    expect(duelReplay.status, "artifact status marks these as recorded replays").toMatch(/replay|recorded/);
    await expectText(scope, /gravad|registrad|replay|recorded|n[ãa]o (é|s[ãa]o) ao vivo|not live/i, "duel is labelled as recorded / replay");

    // A recorded example with a wrong closed-book answer: truth, prediction and exact error must all be on screen.
    const wrong = duelReplay.examples.find(
      (e) => e.closed_book.parsed_ok && !isZero(e.closed_book.error_brl) && !isZero(duelTruth(e)) && e.closed_book.predicted_tax_brl !== null,
    );
    const exact = duelReplay.examples.find(
      (e) => e !== wrong && e.oracle_statute.parsed_ok && isZero(e.oracle_statute.error_brl) && !isZero(duelTruth(e)) && e.oracle_statute.predicted_tax_brl !== null,
    );
    const unparseable = duelReplay.examples.find((e) => !e.closed_book.parsed_ok || !e.oracle_statute.parsed_ok);
    test.info().annotations.push({
      type: "duel-examples",
      description: `wrong=${wrong?.task_id ?? "none"} exact=${exact?.task_id ?? "none"} unparseable=${unparseable?.task_id ?? "none"}`,
    });

    if (wrong) {
      await test.step(`weak outcome is not hidden: ${wrong.task_id}`, async () => {
        await pickDuelExample(scope, wrong);
        await expectText(scope, moneyRe(duelTruth(wrong)), `engine truth ${duelTruth(wrong)}`);
        await expectText(scope, moneyRe(wrong.closed_book.predicted_tax_brl!), `closed-book prediction ${wrong.closed_book.predicted_tax_brl}`);
        await expectText(scope, moneyRe(wrong.closed_book.error_brl!.replace(/^-/, "")), `closed-book exact error ${wrong.closed_book.error_brl}`);
        if (wrong.oracle_statute.predicted_tax_brl !== null) {
          await expectText(scope, moneyRe(wrong.oracle_statute.predicted_tax_brl), `oracle-statute prediction ${wrong.oracle_statute.predicted_tax_brl}`);
        }
        const text = await scope.innerText();
        const hashShown = [wrong.closed_book.prompt_sha256, wrong.oracle_statute.prompt_sha256].some((h) => text.includes(h.slice(0, 7)));
        test.info().annotations.push({ type: "duel-prompt-hash-visible", description: String(hashShown) });
      });
    }

    if (exact) {
      await test.step(`strong outcome is shown too: ${exact.task_id}`, async () => {
        await pickDuelExample(scope, exact);
        await expectText(scope, moneyRe(duelTruth(exact)), `engine truth ${duelTruth(exact)}`);
        await expectText(scope, new RegExp(esc(exact.task_id.replace(/^dev_/, ""))), `task id ${exact.task_id}`);
      });
    }

    if (unparseable) {
      await test.step(`unparseable output is reported, never repaired: ${unparseable.task_id}`, async () => {
        await pickDuelExample(scope, unparseable);
        await expectText(scope, moneyRe(duelTruth(unparseable)), `engine truth ${duelTruth(unparseable)}`);
        await expectText(scope, /n[ãa]o (parse[áa]vel|interpret[áa]vel|p[ôo]de ser interpretad)|unparse?able|malformad|inv[áa]lid/i, "unparseable recorded output is flagged as such");
      });
    }

    expect(wrong ?? exact ?? unparseable, "duel-replay.json has at least one assertable example").toBeTruthy();
    expect(w.pageErrors).toEqual([]);
  });

  test("export control: CSV download carries the selected preset's engine rows for every year", async ({ page, baseURL }) => {
    const w = watch(page);
    await openApp(page, baseURL);
    const preset = PRESETS[Math.min(3, PRESETS.length - 1)];
    const year = YEARS[Math.floor(YEARS.length / 2)];
    await choose(page, preset, year);

    const control = visible(
      page
        .locator('[data-testid="export-csv"]')
        .or(page.getByRole("button", { name: /csv|exportar|export|baixar/i }))
        .or(page.getByRole("link", { name: /csv|exportar|export|baixar/i })),
    ).first();
    await expect(control, "export control (Layer 0: csv_export)").toBeVisible();
    await expect(control).toBeEnabled();

    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 15_000 }), control.click()]);
    expect(download.suggestedFilename(), "download is a .csv file").toMatch(/\.csv$/i);
    const file = await download.path();
    expect(file, "download completed").toBeTruthy();
    const csv = readFileSync(file!, "utf8").replace(/^\ufeff/, "");
    test.info().annotations.push({
      type: "export",
      description: `${download.suggestedFilename()} bytes=${Buffer.byteLength(csv)} sha256=${createHash("sha256").update(csv).digest("hex")}`,
    });

    const lines = csv.split(/\r?\n/).filter((line) => line.trim() !== "");
    expect(lines.length, "header + one line per year at least").toBeGreaterThan(YEARS.length);
    expect(csv, "no unformatted values leaked into the export").not.toMatch(/\bNaN\b|\bundefined\b|\[object Object\]/);

    for (const row of preset.rows) {
      const line = lines.find(
        (l) => new RegExp(`(?<!\\d)${row.year}(?!\\d)`).test(l) && moneyRe(row.answer.net_cash_payable_brl).test(l) && moneyRe(row.answer.highlighted_tax_brl).test(l),
      );
      expect(
        line,
        `CSV has a ${row.year} line with net_cash_payable_brl=${row.answer.net_cash_payable_brl} and highlighted_tax_brl=${row.answer.highlighted_tax_brl} (presets.json, ${preset.id})`,
      ).toBeTruthy();
      for (const field of ["legacy_tax_brl", "cbs_highlighted_brl", "ibs_highlighted_brl", "is_highlighted_brl"] as const) {
        expect(moneyRe(row.answer[field]).test(line!), `${row.year} line carries ${field}=${row.answer[field]}`).toBe(true);
      }
    }

    // Exporting must not disturb the on-screen state.
    await expectRowShown(page, preset, rowOf(preset, year));
    expect(w.pageErrors).toEqual([]);
  });

  test("scenario lab (if shipped): off by default, hypothetical disclaimer visible, engine figures untouched", async ({ page, baseURL }) => {
    const w = watch(page);
    await openApp(page, baseURL);
    const preset = PRESETS[0];
    const row = await choose(page, preset, LAST_YEAR);

    const scope = await sectionScope(page, ["scenario-lab"], ["cenarios", "scenario-lab", "scenario"], /cen[áa]rio|scenario|split payment/i);
    test.skip(!scope, "Scenario Lab is not on the page (Layer 1 stays hidden unless independently verified).");
    const lab = scope!;
    await lab.scrollIntoViewIfNeeded();

    const HYPOTHETICAL = /hipot[ée]tic|hypothetical/i;
    const inputs = visible(lab.locator('input[type="range"], input[type="number"]'));

    await expectText(lab, HYPOTHETICAL, "hypothetical framing is visible before the lab is switched on");
    await expect(inputs, "scenario inputs are hidden until the user opts in (default-off)").toHaveCount(0);

    const toggle = visible(
      lab
        .locator('[data-testid="scenario-lab-toggle"]')
        .or(lab.getByRole("switch"))
        .or(lab.getByRole("checkbox"))
        .or(lab.getByRole("button", { name: /hipot[ée]tic|ativar|ligar|simula|entendi/i })),
    ).first();
    await expect(toggle, "opt-in control for the hypothetical scenario").toBeVisible();
    await toggle.click();

    await expect(inputs.first(), "scenario inputs appear after opting in").toBeVisible();
    const disclaimer = visible(lab.locator('[data-testid="scenario-lab-disclaimer"]').or(lab.getByText(HYPOTHETICAL)));
    await expect(disclaimer.first(), "disclaimer stays visible while the scenario is on").toBeVisible();
    test.info().annotations.push({ type: "scenario-disclaimer", description: (await disclaimer.first().innerText()).slice(0, 400) });

    // Cash-timing scenario never rewrites the engine's tax figures.
    await expectRowShown(page, preset, row);
    expect(w.pageErrors).toEqual([]);
  });

  test("claim boundaries: no countdown, no per-invoice 75% penalty claim, no unformatted values", async ({ page, baseURL }) => {
    await openApp(page, baseURL);
    await choose(page, PRESETS[0], LAST_YEAR);
    const text = await bodyText(page);

    await expect(page.locator('[role="timer"]'), "no countdown timer").toHaveCount(0);
    expect(text, "no day-countdown copy").not.toMatch(/faltam\s+\d+\s+dias|\d+\s+days?\s+(left|to go|until)|contagem regressiva|countdown/i);
    expect(text, "no 75%-per-invoice penalty claim").not.toMatch(/75\s?%[^.\n]{0,80}(por|per|cada|a cada)\s+(nota|nf-?e?|invoice|fatura)/i);
    expect(text, "no unformatted values on screen").not.toMatch(/\bNaN\b|\bundefined\b|\[object Object\]/);
  });

  test("three-minute judge journey: preset -> year -> proof -> duel -> export in one session", async ({ page, baseURL }) => {
    const w = watch(page);
    await openApp(page, baseURL);

    const preset = PRESETS[PRESETS.length > 2 ? 2 : 0];
    const from = await choose(page, preset, FIRST_YEAR);
    await expectProofShown(page, preset, from);
    const to = await choose(page, preset, LAST_YEAR);
    await expectRowShown(page, preset, to);
    await expectProofShown(page, preset, to);

    const duel = await duelScope(page);
    await expectText(duel, new RegExp(esc(duelReplay.model_id)), "recorded model id");

    const control = visible(
      page
        .locator('[data-testid="export-csv"]')
        .or(page.getByRole("button", { name: /csv|exportar|export|baixar/i }))
        .or(page.getByRole("link", { name: /csv|exportar|export|baixar/i })),
    ).first();
    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 15_000 }), control.click()]);
    const csv = readFileSync((await download.path())!, "utf8");
    expect(moneyRe(to.answer.net_cash_payable_brl).test(csv) || isZero(to.answer.net_cash_payable_brl), "export reflects the preset still selected").toBe(true);
    expect(moneyRe(to.answer.highlighted_tax_brl).test(csv), `export has ${LAST_YEAR} highlighted tax`).toBe(true);

    // State survived the detour through the duel and the export.
    await expectRowShown(page, preset, to);
    expect(w.pageErrors, "no uncaught exception across the whole journey").toEqual([]);
  });
});

/** Full or first-segment statutory citation text of a step (text only; ids do not count). */
function proofStepCitation(scope: Page | Locator, step: ProofStep): Locator {
  return visible(
    scope.getByText(new RegExp(loose(step.citation))).or(scope.getByText(new RegExp(loose(step.citation.split(";")[0])))),
  );
}
