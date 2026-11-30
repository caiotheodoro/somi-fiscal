/**
 * Accessibility smoke suite for Somi Fiscal (lane: accessibility-audit).
 *
 * What this is: a dependency-free, theme-agnostic regression floor for the
 * keyboard, screen-reader and visual basics that a program can decide on a
 * rendered page. Contrast is measured on rendered pixels (a screenshot with
 * the glyphs hidden gives the real backdrop behind each text run), so it keeps
 * working when the palette changes.
 *
 * What this is not: a WCAG conformance audit. It does not run axe-core (no new
 * dependency), does not drive a screen reader, and cannot judge meaning
 * (link purpose, reading order, error wording, cognitive load). A green run
 * means "none of the checks below regressed", nothing more. The manual audit
 * and its limits are in validation/accessibility-final.md.
 *
 * WCAG 2.2 success criteria touched, each only partially:
 *   1.3.1, 1.4.3, 1.4.4, 1.4.10, 1.4.11, 1.4.12, 2.1.1, 2.1.2, 2.3.3, 2.4.1,
 *   2.4.2, 2.4.3, 2.4.6, 2.4.7, 2.4.11, 2.5.8, 3.1.1, 4.1.2, 4.1.3.
 *
 * Selector policy: roles, native elements and computed styles only. No class
 * names, no test ids, no copy, so the suite survives a rebrand.
 *
 * Target: SOMI_BASE_URL, else Playwright `baseURL`, else PLAYWRIGHT_BASE_URL /
 * BASE_URL, else http://127.0.0.1:3000 (same resolution as golden-path).
 */
import { expect, test, type Page, type TestInfo } from "@playwright/test";

const FALLBACK_BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? process.env.BASE_URL ?? "http://127.0.0.1:3000";
const APP_PATH = process.env.SOMI_APP_PATH ?? "";

function target(baseURL: string | undefined): string {
  const base = process.env.SOMI_BASE_URL ?? baseURL ?? FALLBACK_BASE_URL;
  return new URL(APP_PATH.replace(/^\/+/, ""), base.endsWith("/") ? base : `${base}/`).toString();
}

const DESKTOP = { width: 1280, height: 800 };
const NARROW = { width: 320, height: 640 }; // WCAG 1.4.10 reflow width
const ZOOM_200 = { width: 640, height: 400 }; // 1280x800 at 200% zoom, in CSS px

/** Minimum contrast ratios (WCAG 1.4.3 / 1.4.11). */
const AA_TEXT = 4.5;
const AA_LARGE_TEXT = 3;
const AA_NON_TEXT = 3;
/** Guard against sub-pixel rounding in rendered colours; never widens a real failure beyond 0.05. */
const RATIO_EPSILON = 0.05;

async function openApp(page: Page, baseURL: string | undefined) {
  const response = await page.goto(target(baseURL), { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("load");
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => undefined);
  expect(response?.ok(), "the app document loads").toBe(true);
}

function note(info: TestInfo, type: string, lines: string[]) {
  if (lines.length > 0) info.annotations.push({ type, description: lines.join("\n") });
}

/* ------------------------------------------------------------------ */
/* In-page helpers (installed once per page, plain DOM, no libraries)  */
/* ------------------------------------------------------------------ */

type Rgba = { r: number; g: number; b: number; a: number };

type A11yKit = {
  backdrop: { width: number; height: number; data: Uint8ClampedArray } | null;
  baseline: WeakMap<Element, string>;
  parse(color: string): Rgba;
  over(fg: Rgba, bg: Rgba): Rgba;
  ratio(a: Rgba, b: Rgba): number;
  pixel(x: number, y: number): Rgba | null;
  describe(el: Element): string;
  shown(el: Element): boolean;
  name(el: Element): string;
  tabbables(): Element[];
  /** The element that visibly represents a control (its label when the input itself is visually hidden). */
  host(el: Element): Element;
  styleKey(el: Element): string;
  clip(el: Element): { left: number; top: number; right: number; bottom: number };
};

async function installKit(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __a11y?: A11yKit };
    if (w.__a11y) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const cache = new Map<string, Rgba>();
    const INTERACTIVE =
      'a[href],button,input:not([type="hidden"]),select,textarea,summary,[role="button"],[role="switch"],[role="tab"],[role="radio"],[role="checkbox"],[role="slider"],[role="link"],[tabindex]';

    const kit: A11yKit = {
      backdrop: null,
      baseline: new WeakMap<Element, string>(),
      // Any CSS colour syntax (rgb, oklch, color-mix...) resolved by the browser itself.
      parse(color) {
        const hit = cache.get(color);
        if (hit) return { ...hit };
        let out: Rgba = { r: 0, g: 0, b: 0, a: 0 };
        if (ctx) {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = "rgba(0,0,0,0)";
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
          const d = ctx.getImageData(0, 0, 1, 1).data;
          const a = d[3] / 255;
          // Canvas pixels are premultiplied internally; getImageData returns straight alpha.
          out = a === 0 ? out : { r: d[0], g: d[1], b: d[2], a };
        }
        cache.set(color, out);
        return { ...out };
      },
      over(fg, bg) {
        return { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 };
      },
      ratio(a, b) {
        const lum = (c: Rgba) => {
          const f = (v: number) => {
            const s = v / 255;
            return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
          };
          return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
        };
        const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p);
        return (hi + 0.05) / (lo + 0.05);
      },
      pixel(x, y) {
        const b = kit.backdrop;
        if (!b) return null;
        const px = Math.round(x);
        const py = Math.round(y);
        if (px < 0 || py < 0 || px >= b.width || py >= b.height) return null;
        const i = (py * b.width + px) * 4;
        return { r: b.data[i], g: b.data[i + 1], b: b.data[i + 2], a: 1 };
      },
      describe(el) {
        const role = el.getAttribute("role") ?? (el as HTMLInputElement).type ?? "";
        const text = (kit.name(el) || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 48);
        return `<${el.tagName.toLowerCase()}${role ? ` ${role}` : ""}> "${text}"`;
      },
      shown(el) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        const check = (el as Element & { checkVisibility?: (o?: object) => boolean }).checkVisibility;
        if (typeof check === "function" && !check.call(el, { checkOpacity: false, checkVisibilityCSS: true })) return false;
        return !el.closest('[aria-hidden="true"],[inert]');
      },
      // Simplified accessible-name computation: enough to catch unnamed controls, not a full accname implementation.
      name(el) {
        const byId = (el.getAttribute("aria-labelledby") ?? "")
          .split(/\s+/)
          .map((id) => (id ? document.getElementById(id)?.textContent ?? "" : ""))
          .join(" ")
          .trim();
        if (byId) return byId;
        const aria = el.getAttribute("aria-label")?.trim();
        if (aria) return aria;
        const labels = (el as HTMLInputElement).labels;
        if (labels && labels.length > 0) {
          const t = Array.from(labels).map((l) => l.textContent ?? "").join(" ").trim();
          if (t) return t;
        }
        const alt = Array.from(el.querySelectorAll("img[alt],svg[aria-label]"))
          .map((n) => n.getAttribute("alt") ?? n.getAttribute("aria-label") ?? "")
          .join(" ");
        const text = `${el.textContent ?? ""} ${alt}`.trim();
        if (text && !/^(input|select|textarea)$/i.test(el.tagName)) return text;
        const input = el as HTMLInputElement;
        if (/^(submit|button|reset)$/.test(input.type ?? "") && input.value) return input.value;
        return (el.getAttribute("title") ?? el.getAttribute("placeholder") ?? "").trim();
      },
      tabbables() {
        const all = Array.from(document.querySelectorAll<HTMLElement>(INTERACTIVE)).filter(
          (el) => el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled && kit.shown(el),
        );
        // A native radio group is one tab stop: the checked radio, else the first.
        const groups = new Map<string, HTMLInputElement[]>();
        const out: Element[] = [];
        for (const el of all) {
          const input = el as HTMLInputElement;
          if (el.tagName === "INPUT" && input.type === "radio" && input.name) {
            const key = `${input.form ? "f" : "d"}:${input.name}`;
            groups.set(key, [...(groups.get(key) ?? []), input]);
          } else out.push(el);
        }
        for (const radios of groups.values()) out.push(radios.find((r) => r.checked) ?? radios[0]);
        return out;
      },
      host(el) {
        const r = el.getBoundingClientRect();
        if (r.width > 4 && r.height > 4) return el;
        const labels = (el as HTMLInputElement).labels;
        return el.closest("label") ?? (labels && labels[0]) ?? el;
      },
      styleKey(el) {
        const cs = getComputedStyle(el);
        return [cs.boxShadow, cs.borderTopColor, cs.borderBottomColor, cs.backgroundColor, cs.backgroundImage, cs.textDecorationLine].join("|");
      },
      // Visible box of an element in document coordinates after ancestor overflow clipping.
      clip(el) {
        const box = { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity };
        for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
          const cs = getComputedStyle(p);
          if (cs.overflowX === "visible" && cs.overflowY === "visible") continue;
          const r = p.getBoundingClientRect();
          box.left = Math.max(box.left, r.left + scrollX);
          box.top = Math.max(box.top, r.top + scrollY);
          box.right = Math.min(box.right, r.right + scrollX);
          box.bottom = Math.min(box.bottom, r.bottom + scrollY);
        }
        return box;
      },
    };
    w.__a11y = kit;
  });
}

/**
 * Capture what is painted behind the text: a full-page screenshot with glyphs
 * made transparent, decoded in the page so contrast can be sampled per pixel.
 * `-webkit-text-fill-color` hides glyphs without changing `currentColor`
 * borders or backgrounds.
 */
async function captureBackdrop(page: Page) {
  await installKit(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  const style = await page.addStyleTag({
    content:
      "*,*::before,*::after{-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important}",
  });
  const png = await page.screenshot({ fullPage: true, scale: "css", animations: "disabled", caret: "hide" });
  await style.evaluate((node) => (node as Element).remove());
  await page.evaluate(async (b64) => {
    const kit = (window as unknown as { __a11y: A11yKit }).__a11y;
    const blob = await (await fetch(`data:image/png;base64,${b64}`)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("2d canvas unavailable");
    ctx.drawImage(bitmap, 0, 0);
    kit.backdrop = { width: bitmap.width, height: bitmap.height, data: ctx.getImageData(0, 0, bitmap.width, bitmap.height).data };
  }, png.toString("base64"));
}

/** Wait until scrolling triggered by focus has stopped (smooth scroll, sticky reflow). */
async function settle(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let last = -1;
        let still = 0;
        let frames = 0;
        const tick = () => {
          frames += 1;
          still = scrollY === last ? still + 1 : 0;
          last = scrollY;
          if (still >= 3 || frames > 90) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
}

/* ------------------------------------------------------------------ */
/* Tests                                                               */
/* ------------------------------------------------------------------ */

test.describe("accessibility smoke", () => {
  test.use({ viewport: DESKTOP, locale: "pt-BR" });

  test("document: language, title, zoom, landmarks, heading outline, unique ids", async ({ page, baseURL }, info) => {
    await openApp(page, baseURL);
    const doc = await page.evaluate(() => {
      const ids = new Map<string, number>();
      document.querySelectorAll("[id]").forEach((el) => ids.set(el.id, (ids.get(el.id) ?? 0) + 1));
      const headings = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6"))
        .filter((h) => h.getBoundingClientRect().height > 0)
        .map((h) => ({ level: Number(h.tagName[1]), text: (h.textContent ?? "").trim().slice(0, 60) }));
      const navs = Array.from(document.querySelectorAll('nav,[role="navigation"]'));
      // aria-labelledby / aria-describedby / aria-controls must point at existing elements.
      const dangling: string[] = [];
      for (const attr of ["aria-labelledby", "aria-describedby", "aria-controls"]) {
        document.querySelectorAll(`[${attr}]`).forEach((el) => {
          for (const id of (el.getAttribute(attr) ?? "").split(/\s+/).filter(Boolean)) {
            // aria-controls may name a panel that is only rendered when open.
            if (!document.getElementById(id) && attr !== "aria-controls") dangling.push(`${attr}="${id}" on <${el.tagName.toLowerCase()}>`);
          }
        });
      }
      return {
        lang: document.documentElement.lang,
        title: document.title.trim(),
        viewport: document.querySelector('meta[name="viewport"]')?.getAttribute("content") ?? "",
        mains: document.querySelectorAll('main,[role="main"]').length,
        h1s: headings.filter((h) => h.level === 1).length,
        headings,
        navs: navs.length,
        unnamedNavs: navs.filter((n) => !n.getAttribute("aria-label") && !n.getAttribute("aria-labelledby")).length,
        duplicateIds: Array.from(ids.entries()).filter(([, n]) => n > 1).map(([id]) => id),
        positiveTabindex: Array.from(document.querySelectorAll("[tabindex]")).filter((el) => Number(el.getAttribute("tabindex")) > 0).length,
        dangling,
        imagesWithoutAlt: Array.from(document.querySelectorAll("img")).filter((img) => !img.hasAttribute("alt")).length,
        unnamedSvg: Array.from(document.querySelectorAll("svg")).filter(
          (s) =>
            s.getAttribute("aria-hidden") !== "true" &&
            !s.closest('[aria-hidden="true"]') &&
            !s.getAttribute("aria-label") &&
            !s.getAttribute("aria-labelledby") &&
            !s.querySelector("title") &&
            s.getAttribute("role") !== "presentation" &&
            s.getAttribute("role") !== "none",
        ).length,
        liveRegions: document.querySelectorAll('[aria-live],[role="status"],[role="alert"],[role="log"],output').length,
        // ARIA 1.2 prohibits naming generic elements; assistive tech may ignore the label.
        labelOnGeneric: Array.from(document.querySelectorAll("div[aria-label]:not([role]),span[aria-label]:not([role]),p[aria-label]:not([role])")).map(
          (el) => `<${el.tagName.toLowerCase()}> aria-label="${el.getAttribute("aria-label")}"`,
        ),
        tablesWithoutName: Array.from(document.querySelectorAll("table")).filter(
          (t) => !t.querySelector("caption") && !t.getAttribute("aria-label") && !t.getAttribute("aria-labelledby"),
        ).length,
        tables: document.querySelectorAll("table").length,
        tablesWithoutHeaders: Array.from(document.querySelectorAll("table")).filter((t) => t.rows.length > 1 && !t.querySelector("th")).length,
      };
    });

    expect(doc.lang, "3.1.1: <html lang> is Portuguese").toMatch(/^pt(-|$)/i);
    expect(doc.title.length, "2.4.2: the page has a title").toBeGreaterThan(0);
    expect(doc.viewport, "1.4.4: the viewport meta does not disable zoom").not.toMatch(/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?(\s|,|$)/i);
    expect(doc.mains, "exactly one main landmark").toBe(1);
    expect(doc.h1s, "exactly one visible h1").toBe(1);
    expect(doc.headings[0]?.level, "the first heading is the h1").toBe(1);
    const skips = doc.headings.flatMap((h, i) => (i > 0 && h.level > doc.headings[i - 1].level + 1 ? [`h${doc.headings[i - 1].level} -> h${h.level} "${h.text}"`] : []));
    expect(skips, "1.3.1 / 2.4.6: heading levels never skip downwards").toEqual([]);
    if (doc.navs > 1) expect(doc.unnamedNavs, "several nav landmarks: each one is named").toBe(0);
    expect(doc.duplicateIds, "ids are unique (label and aria references resolve to one element)").toEqual([]);
    expect(doc.positiveTabindex, "2.4.3: no positive tabindex").toBe(0);
    expect(doc.dangling, "aria-labelledby / aria-describedby reference existing elements").toEqual([]);
    expect(doc.imagesWithoutAlt, "1.1.1: every <img> has an alt attribute").toBe(0);
    expect(doc.unnamedSvg, "1.1.1: every exposed <svg> is named or hidden from assistive tech").toBe(0);
    expect(doc.liveRegions, "4.1.3: at least one status / live region exists for value changes").toBeGreaterThan(0);
    expect(doc.tablesWithoutHeaders, "1.3.1: every multi-row table has header cells").toBe(0);

    // Reported, not asserted: advisory techniques rather than hard failures.
    note(info, "advisory: aria-label on a generic element (ARIA 1.2 prohibits it)", doc.labelOnGeneric);
    if (doc.tablesWithoutName > 0) note(info, "advisory: tables without caption or aria-label", [`${doc.tablesWithoutName} of ${doc.tables}`]);
  });

  test("names and grouping: every control has an accessible name; radios are grouped and labelled", async ({ page, baseURL }) => {
    await openApp(page, baseURL);
    await installKit(page);
    // Include the content of closed disclosures: it becomes reachable as soon as a user opens them.
    await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
    const result = await page.evaluate(() => {
      const kit = (window as unknown as { __a11y: A11yKit }).__a11y;
      const controls = Array.from(
        document.querySelectorAll(
          'a[href],button,input:not([type="hidden"]),select,textarea,summary,[role="button"],[role="switch"],[role="tab"],[role="radio"],[role="checkbox"],[role="slider"],[role="link"]',
        ),
      ).filter((el) => !el.closest('[aria-hidden="true"],[inert]'));
      const unnamed = controls.filter((el) => kit.name(el).length === 0).map((el) => kit.describe(el));
      const ungrouped = Array.from(document.querySelectorAll('input[type="radio"],[role="radio"]'))
        .filter((el) => {
          const group = el.closest('fieldset,[role="radiogroup"],[role="group"]');
          if (!group) return true;
          const legend = group.tagName === "FIELDSET" ? group.querySelector("legend")?.textContent?.trim() : "";
          return !(legend || group.getAttribute("aria-label") || group.getAttribute("aria-labelledby"));
        })
        .map((el) => kit.describe(el));
      // A widget role without its state attribute announces nothing useful.
      const stateless = [
        ...Array.from(document.querySelectorAll('[role="switch"]:not([aria-checked]),[role="checkbox"]:not([aria-checked]),[role="radio"]:not([aria-checked])')),
        ...Array.from(document.querySelectorAll('[role="tab"]:not([aria-selected])')),
        ...Array.from(document.querySelectorAll('[role="slider"]:not([aria-valuenow])')),
      ].map((el) => kit.describe(el));
      const hiddenFocusable = Array.from(document.querySelectorAll('[aria-hidden="true"] a[href],[aria-hidden="true"] button,[aria-hidden="true"] input,[aria-hidden="true"] [tabindex]'))
        .filter((el) => (el as HTMLElement).tabIndex >= 0)
        .map((el) => kit.describe(el));
      return { count: controls.length, unnamed, ungrouped, stateless, hiddenFocusable };
    });
    expect(result.count, "the page has interactive controls to check").toBeGreaterThan(0);
    expect(result.unnamed, "4.1.2: controls without an accessible name").toEqual([]);
    expect(result.ungrouped, "1.3.1: radios outside a named fieldset / radiogroup").toEqual([]);
    expect(result.stateless, "4.1.2: widget roles missing their state attribute").toEqual([]);
    expect(result.hiddenFocusable, "4.1.2: focusable elements inside aria-hidden content").toEqual([]);
  });

  test("skip link: first Tab stop, visible on focus, moves focus into main", async ({ page, baseURL }) => {
    await openApp(page, baseURL);
    await page.keyboard.press("Tab");
    await settle(page);
    // The link may slide in; wait for it to be fully inside the viewport.
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const el = document.activeElement;
            if (!el) return false;
            const r = el.getBoundingClientRect();
            return r.width > 8 && r.height > 8 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
          }),
        { message: "2.4.1 / 2.4.7: the first Tab stop is visible inside the viewport" },
      )
      .toBe(true);
    const first = await page.evaluate(() => {
      const el = document.activeElement;
      const href = el?.getAttribute("href") ?? "";
      const dest = href.startsWith("#") ? document.getElementById(href.slice(1)) : null;
      return { tag: el?.tagName ?? "", href, destInMain: Boolean(dest?.closest('main,[role="main"]')) };
    });
    expect(first.tag, "the first Tab stop is a link").toBe("A");
    expect(first.href, "the skip link targets an in-page anchor").toMatch(/^#.+/);
    expect(first.destInMain, "the skip link targets the main landmark or something inside it").toBe(true);

    await page.keyboard.press("Enter");
    await settle(page);
    await page.keyboard.press("Tab");
    const next = await page.evaluate(() => Boolean(document.activeElement?.closest('main,[role="main"]')));
    expect(next, "2.4.1: after the skip link, the next Tab stop is inside main (navigation was bypassed)").toBe(true);
  });

  test("keyboard: every control is reachable by Tab, shows a focus indicator, is not hidden, and there is no trap", async ({ page, baseURL }, info) => {
    await openApp(page, baseURL);
    await captureBackdrop(page);

    const expected = await page.evaluate(() => {
      const kit = (window as unknown as { __a11y: A11yKit }).__a11y;
      const list = kit.tabbables();
      list.forEach((el, i) => {
        el.setAttribute("data-a11y-expected", String(i));
        kit.baseline.set(el, kit.styleKey(el));
        const host = kit.host(el);
        if (host !== el) kit.baseline.set(host, kit.styleKey(host));
      });
      return list.length;
    });
    expect(expected, "the page has tabbable controls").toBeGreaterThan(5);

    type Stop = { key: string; label: string; indicator: string; visible: boolean; ringRatio: number | null };
    const stops: Stop[] = [];
    const seen = new Set<string>();
    let wrapped = false;
    await page.evaluate(() => window.scrollTo(0, 0));
    for (let i = 0; i < expected + 40; i += 1) {
      await page.keyboard.press("Tab");
      await settle(page);
      const stop = await page.evaluate((nonText): Stop | null => {
        const kit = (window as unknown as { __a11y: A11yKit }).__a11y;
        const el = document.activeElement;
        if (!el || el === document.body || el === document.documentElement) return null;
        if (!el.hasAttribute("data-a11y-seen")) el.setAttribute("data-a11y-seen", `${performance.now()}-${Math.random()}`);
        const host = kit.host(el);

        // Indicator: an outline on the control (or on the label standing in for a visually hidden input),
        // or a change of box-shadow / border / background / underline against the unfocused style.
        // Visually hidden inputs (1 px) can carry an outline nobody sees; only boxes with real area count.
        const outlined = [host, el, ...Array.from(host.querySelectorAll("*")).slice(0, 12)].find((n) => {
          const cs = getComputedStyle(n);
          const box = n.getBoundingClientRect();
          return box.width > 4 && box.height > 4 && cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 && kit.parse(cs.outlineColor).a > 0.1;
        });
        const base = kit.baseline.get(host);
        const changed = base !== undefined && base !== kit.styleKey(host);
        const indicator = outlined ? "outline" : changed ? "style-change" : "";

        // 2.4.11: at least part of the focused control is on screen and not covered (sticky bars).
        const r = host.getBoundingClientRect();
        const inset = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo + 2), hi - 2);
        const points = [
          [r.left + r.width / 2, r.top + r.height / 2],
          [r.left + 3, r.top + 3],
          [r.right - 3, r.top + 3],
          [r.left + 3, r.bottom - 3],
          [r.right - 3, r.bottom - 3],
        ].filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight);
        const visible = points.some(([x, y]) => {
          const top = document.elementFromPoint(inset(x, 0, innerWidth), inset(y, 0, innerHeight));
          return Boolean(top && (host.contains(top) || top.contains(host)));
        });

        // 1.4.11: outline colour against what is painted where the ring lands (unfocused backdrop).
        let ringRatio: number | null = null;
        if (outlined && kit.backdrop) {
          const cs = getComputedStyle(outlined);
          const or = outlined.getBoundingClientRect();
          const d = Math.max(parseFloat(cs.outlineOffset) || 0, 0) + parseFloat(cs.outlineWidth) / 2;
          const color = kit.parse(cs.outlineColor);
          const box = kit.clip(outlined);
          const ring = [
            [or.left + or.width / 2, or.top - d],
            [or.left + or.width / 2, or.bottom + d],
            [or.left - d, or.top + or.height / 2],
            [or.right + d, or.top + or.height / 2],
          ]
            .map(([x, y]) => [x + scrollX, y + scrollY])
            .filter(([x, y]) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom)
            .map(([x, y]) => kit.pixel(x, y))
            .filter((p): p is Rgba => p !== null)
            .map((p) => kit.ratio(kit.over(color, p), p))
            .sort((a, b) => a - b);
          if (ring.length > 0) ringRatio = ring[Math.floor(ring.length / 2)];
          if (ringRatio !== null && ringRatio < nonText) ringRatio = Math.round(ringRatio * 100) / 100;
        }
        return { key: el.getAttribute("data-a11y-seen") ?? "", label: kit.describe(el), indicator, visible, ringRatio };
      }, AA_NON_TEXT);
      if (!stop) {
        // Focus left the document (browser chrome) after the last control: the walk is complete.
        if (stops.length > 0) {
          wrapped = true;
          break;
        }
        continue;
      }
      if (seen.has(stop.key)) {
        wrapped = stop.key === stops[0].key;
        // 2.1.2: Tab that keeps landing on the same element is a trap.
        expect(stop.key === stops[stops.length - 1].key, `2.1.2: focus is trapped on ${stop.label}`).toBe(false);
        break;
      }
      seen.add(stop.key);
      stops.push(stop);
    }

    const unreached = await page.evaluate(() => {
      const kit = (window as unknown as { __a11y: A11yKit }).__a11y;
      return Array.from(document.querySelectorAll("[data-a11y-expected]:not([data-a11y-seen])"))
        .filter((el) => kit.shown(el))
        .map((el) => kit.describe(el));
    });
    await info.attach("tab-sequence.json", { body: JSON.stringify(stops.map(({ key: _key, ...rest }) => rest), null, 1), contentType: "application/json" });

    expect(wrapped, `2.1.2: Tab leaves the last control and the walk terminates (${stops.length} stops)`).toBe(true);
    expect(unreached, "2.1.1: visible controls never reached with Tab").toEqual([]);
    expect(stops.filter((s) => !s.indicator).map((s) => s.label), "2.4.7: Tab stops without a visible focus indicator").toEqual([]);
    expect(stops.filter((s) => !s.visible).map((s) => s.label), "2.4.11: focused controls entirely off screen or covered").toEqual([]);
    expect(
      stops.filter((s) => s.ringRatio !== null && s.ringRatio < AA_NON_TEXT - RATIO_EPSILON).map((s) => `${s.label} ring ${s.ringRatio}:1`),
      `1.4.11: focus rings under ${AA_NON_TEXT}:1 against their backdrop`,
    ).toEqual([]);
  });

  test("keyboard: native radio groups move with arrow keys and keep focus on the checked option", async ({ page, baseURL }) => {
    await openApp(page, baseURL);
    const groups = await page.evaluate(() => {
      const names = new Set<string>();
      document.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach((r) => r.name && !r.disabled && names.add(r.name));
      return Array.from(names).filter((n) => document.querySelectorAll(`input[type="radio"][name="${CSS.escape(n)}"]`).length > 1);
    });
    test.skip(groups.length === 0, "No native radio group on the page.");
    for (const name of groups) {
      const radios = page.locator(`input[type="radio"][name="${name}"]`);
      const count = await radios.count();
      const start = await radios.evaluateAll((els) => Math.max(0, els.findIndex((e) => (e as HTMLInputElement).checked)));
      await radios.nth(start).focus();
      await page.keyboard.press(start === count - 1 ? "ArrowLeft" : "ArrowRight");
      const after = await radios.evaluateAll((els) => ({
        checked: els.findIndex((e) => (e as HTMLInputElement).checked),
        focused: els.findIndex((e) => e === document.activeElement),
      }));
      expect(after.checked, `2.1.1: arrow key changes the selection in radio group "${name}"`).not.toBe(start);
      expect(after.focused, `2.4.3: focus follows the selection in radio group "${name}"`).toBe(after.checked);
    }
  });

  test("contrast: rendered text meets AA against the pixels behind it", async ({ page, baseURL }, info) => {
    await openApp(page, baseURL);
    await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
    await captureBackdrop(page);
    const result = await page.evaluate(
      ({ aa, aaLarge }) => {
        const kit = (window as unknown as { __a11y: A11yKit }).__a11y;
        type Fail = { ratio: number; need: number; count: number; color: string; examples: string[] };
        const fails = new Map<string, Fail>();
        let measured = 0;
        let skipped = 0;
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        while (walker.nextNode()) {
          const node = walker.currentNode;
          const text = (node.textContent ?? "").trim();
          const el = node.parentElement;
          if (!text || !el || !kit.shown(el)) continue;
          if (el.closest("script,style,noscript,option,[disabled],[aria-disabled='true']")) continue;
          const cs = getComputedStyle(el);
          let opacity = 1;
          for (let p: Element | null = el; p; p = p.parentElement) opacity *= parseFloat(getComputedStyle(p).opacity);
          const fg = kit.parse(cs.color);
          fg.a *= opacity;
          if (fg.a === 0) continue; // deliberately invisible text
          const size = parseFloat(cs.fontSize);
          const weight = parseInt(cs.fontWeight, 10) || 400;
          const large = size >= 24 || (size >= 18.66 && weight >= 700);
          const need = large ? aaLarge : aa;
          // Visually hidden text (1 px clipped boxes) is for assistive tech only; it has no rendered contrast.
          let clipped = false;
          for (let p: Element | null = el; p && !clipped; p = p.parentElement) {
            const pr = p.getBoundingClientRect();
            const ps = getComputedStyle(p);
            clipped = (pr.width <= 2 || pr.height <= 2) && (ps.overflowX !== "visible" || ps.clipPath !== "none");
          }
          if (clipped) continue;
          const box = kit.clip(el);
          range.selectNodeContents(node);
          const ratios: number[] = [];
          for (const r of Array.from(range.getClientRects())) {
            if (r.width < 2 || r.height < 2) continue; // visually hidden text
            for (const fx of [0.1, 0.3, 0.5, 0.7, 0.9]) {
              for (const fy of [0.2, 0.5, 0.8]) {
                const x = r.left + r.width * fx + scrollX;
                const y = r.top + r.height * fy + scrollY;
                if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
                const bg = kit.pixel(x, y);
                if (bg) ratios.push(kit.ratio(kit.over(fg, bg), bg));
              }
            }
          }
          if (ratios.length === 0) {
            skipped += 1;
            continue;
          }
          measured += 1;
          ratios.sort((a, b) => a - b);
          const median = ratios[Math.floor(ratios.length / 2)];
          if (median < need - 0.05) {
            const rounded = Math.round(median * 10) / 10;
            const key = `${cs.color}@${rounded}/${need}`;
            const f = fails.get(key) ?? { ratio: Math.round(median * 100) / 100, need, count: 0, color: cs.color, examples: [] };
            f.count += 1;
            f.ratio = Math.min(f.ratio, Math.round(median * 100) / 100);
            if (f.examples.length < 3) {
              const context = (el.parentElement?.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
              f.examples.push(`<${el.tagName.toLowerCase()}> ${size}px/${weight} "${text.slice(0, 40)}" in "${context}"`);
            }
            fails.set(key, f);
          }
        }
        return { measured, skipped, fails: Array.from(fails.values()).sort((a, b) => a.ratio - b.ratio) };
      },
      { aa: AA_TEXT, aaLarge: AA_LARGE_TEXT },
    );
    await info.attach("text-contrast.json", { body: JSON.stringify(result, null, 1), contentType: "application/json" });
    expect(result.measured, "text runs were measured").toBeGreaterThan(50);
    expect(
      result.fails.map((f) => `${f.ratio}:1 (needs ${f.need}:1) ${f.color} x${f.count} e.g. ${f.examples.join(" ; ")}`),
      "1.4.3: text runs below AA contrast, grouped by colour",
    ).toEqual([]);
  });

  test("pointer targets: at least 24 by 24 CSS px, or spaced so a 24 px circle is clear", async ({ page, baseURL }) => {
    await openApp(page, baseURL);
    await installKit(page);
    const small = await page.evaluate(() => {
      const kit = (window as unknown as { __a11y: A11yKit }).__a11y;
      const targets = Array.from(
        document.querySelectorAll('a[href],button,input:not([type="hidden"]),select,textarea,summary,[role="button"],[role="switch"],[role="tab"],[role="radio"]'),
      )
        .filter((el) => kit.shown(el))
        .map((el) => ({ el, host: kit.host(el) }))
        // Links inside a sentence are exempt (2.5.8 "inline").
        .filter(({ el }) => !(el.tagName === "A" && getComputedStyle(el).display === "inline" && (el.parentElement?.textContent ?? "").trim().length > (el.textContent ?? "").trim().length));
      const out: string[] = [];
      for (const t of targets) {
        const r = t.host.getBoundingClientRect();
        if (r.width >= 24 && r.height >= 24) continue;
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const clash = targets.find((o) => {
          if (o.host === t.host || o.host.contains(t.host) || t.host.contains(o.host)) return false;
          const q = o.host.getBoundingClientRect();
          const dx = Math.max(q.left - cx, 0, cx - q.right);
          const dy = Math.max(q.top - cy, 0, cy - q.bottom);
          return Math.hypot(dx, dy) < 12;
        });
        if (clash) out.push(`${kit.describe(t.el)} ${Math.round(r.width)}x${Math.round(r.height)} too close to ${kit.describe(clash.el)}`);
      }
      return out;
    });
    expect(small, "2.5.8: undersized targets without 24 px spacing").toEqual([]);
  });

  test("reduced motion: no running animation, no smooth scrolling, no long transitions", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ viewport: DESKTOP, reducedMotion: "reduce" });
    const page = await context.newPage();
    try {
      await openApp(page, baseURL);
      const motion = await page.evaluate(() => {
        const longest = (value: string) => Math.max(0, ...value.split(",").map((v) => (v.trim().endsWith("ms") ? parseFloat(v) / 1000 : parseFloat(v) || 0)));
        return {
          running: document.getAnimations().filter((a) => a.playState === "running").length,
          scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
          longTransitions: Array.from(document.querySelectorAll("body *")).filter((el) => longest(getComputedStyle(el).transitionDuration) > 0.2).length,
        };
      });
      expect(motion.running, "2.3.3: nothing animates under prefers-reduced-motion").toBe(0);
      expect(motion.scrollBehavior, "2.3.3: smooth scrolling is off under prefers-reduced-motion").not.toBe("smooth");
      expect(motion.longTransitions, "2.3.3: no transition longer than 200 ms under prefers-reduced-motion").toBe(0);
    } finally {
      await context.close();
    }
  });

  for (const [label, viewport] of [
    ["320 px wide (1.4.10 reflow)", NARROW],
    ["200% zoom of 1280x800 (1.4.4)", ZOOM_200],
  ] as const) {
    test(`narrow layout, ${label}: no horizontal page scroll, scroll areas reachable by keyboard`, async ({ browser, baseURL }, info) => {
      const context = await browser.newContext({ viewport, locale: "pt-BR" });
      const page = await context.newPage();
      try {
        await openApp(page, baseURL);
        await installKit(page);
        const layout = await page.evaluate(() => {
          const kit = (window as unknown as { __a11y: A11yKit }).__a11y;
          const root = document.documentElement;
          // 2.1.1: an overflow container that really scrolls needs a keyboard way in.
          const stranded = Array.from(document.querySelectorAll<HTMLElement>("body *"))
            .filter((el) => {
              const cs = getComputedStyle(el);
              const x = /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1;
              const y = /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1;
              if (!(x || y) || !kit.shown(el)) return false;
              const reachable = el.tabIndex >= 0 || Array.from(el.querySelectorAll<HTMLElement>("a[href],button,input,select,textarea,summary,[tabindex]")).some((c) => c.tabIndex >= 0 && kit.shown(c));
              return !reachable;
            })
            .map((el) => `<${el.tagName.toLowerCase()}> containing "${(el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 50)}"`);
          return { clientWidth: root.clientWidth, scrollWidth: root.scrollWidth, stranded };
        });
        expect(layout.scrollWidth, `the page does not scroll sideways at ${viewport.width} px`).toBeLessThanOrEqual(layout.clientWidth + 1);
        expect(layout.stranded, "2.1.1: scrollable areas with no keyboard access").toEqual([]);

        // 1.4.12 text spacing: reported only. Sideways scroll under the override is a defect to fix, not content loss.
        await page.addStyleTag({ content: "*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}" });
        const spaced = await page.evaluate(() => ({ clientWidth: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
        if (spaced.scrollWidth > spaced.clientWidth + 1) {
          note(info, "advisory: 1.4.12 text-spacing override makes the page scroll sideways", [`${spaced.scrollWidth} px content in a ${spaced.clientWidth} px viewport`]);
        }
      } finally {
        await context.close();
      }
    });
  }
});
