#!/usr/bin/env node
/**
 * Deterministic frame recorder for the Somi Fiscal demo.
 *
 * Reads ../build/timeline.json (written by 01_tts.py), opens the app in headless Chrome and writes
 * one PNG per changed frame plus an ffmpeg concat list. The page is the real application: the only
 * things injected are (1) a pointer image, because headless Chrome draws none, and (2) a style rule
 * that turns off CSS smooth scrolling so scroll positions are set by this script frame by frame.
 * Clicks are real mouse events sent through the browser.
 *
 * env: SOMI_BASE_URL (default from timeline), PLAYWRIGHT_MODULE, CHROME_PATH, MAX_T (seconds, for tests)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = process.env.SOMI_VIDEO_ROOT || path.join(require('os').homedir(), 'somi-video2'); // scratch root: build/, out/
const BUILD = path.join(ROOT, 'build');
const FRAMES = path.join(BUILD, 'frames');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || path.join(require('os').homedir(), 'repos/somi-fiscal/node_modules/playwright'));
const tl = JSON.parse(fs.readFileSync(path.join(BUILD, 'timeline.json'), 'utf8'));
const BASE = process.env.SOMI_BASE_URL || tl.base_url;
const FPS = tl.fps;
const MAX_T = process.env.MAX_T ? Number(process.env.MAX_T) : tl.duration;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

const CURSOR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24"><path d="M5 2.5v17.2l4.6-4.3 2.9 6.6 2.7-1.2-2.9-6.5H19z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>';

(async () => {
  fs.rmSync(FRAMES, { recursive: true, force: true });
  fs.mkdirSync(FRAMES, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || path.join(require('os').homedir(), '.local/bin/google-chrome'), args: ['--no-sandbox', '--font-render-hinting=none'] });
  const ctx = await browser.newContext({ viewport: { width: tl.viewport.width, height: tl.viewport.height }, deviceScaleFactor: tl.viewport.device_scale_factor, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', acceptDownloads: true, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const log = { base_url: BASE, started_at: new Date().toISOString(), page_errors: [], bad_responses: [], data_responses: {}, downloads: [], actions: [] };
  page.on('pageerror', (e) => log.page_errors.push(String(e)));
  page.on('response', async (r) => {
    if (r.status() >= 400) log.bad_responses.push(`${r.status()} ${r.url()}`);
    if (/\/data\/[\w-]+\.json/.test(r.url()) && r.status() === 200) {
      try { log.data_responses[new URL(r.url()).pathname] = crypto.createHash('sha256').update(await r.body()).digest('hex'); } catch {}
    }
  });
  page.on('download', async (d) => {
    const dest = path.join(BUILD, 'download-' + d.suggestedFilename());
    await d.saveAs(dest);
    log.downloads.push({ file: path.basename(dest), sha256: crypto.createHash('sha256').update(fs.readFileSync(dest)).digest('hex'), bytes: fs.statSync(dest).size });
  });
  const resp = await page.goto(BASE, { waitUntil: 'networkidle' });
  log.http_status = resp.status();
  log.user_agent = await page.evaluate(() => navigator.userAgent);
  log.html_sha256 = crypto.createHash('sha256').update(await resp.body()).digest('hex');
  log.deployment_ids = [...new Set((await resp.text()).match(/dpl_[A-Za-z0-9]+/g) || [])];
  for (const n of ['artifact-manifest', 'presets', 'evidence', 'eval-scorecard', 'duel-replay', 'scenario-vectors']) {
    const r = await ctx.request.get(new URL(`data/${n}.json`, BASE).toString());
    log.data_responses[`data/${n}.json`] = r.ok() ? crypto.createHash('sha256').update(await r.body()).digest('hex') : `HTTP ${r.status()}`;
  }
  await page.addStyleTag({ content: 'html{scroll-behavior:auto !important}' });
  await page.evaluate((svg) => {
    const c = document.createElement('div');
    c.id = '__rec_cursor';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;left:0;top:0;width:22px;height:22px;z-index:2147483647;pointer-events:none;will-change:transform';
    c.innerHTML = svg;
    document.documentElement.appendChild(c);
  }, CURSOR_SVG);
  await page.evaluate(() => document.fonts.ready);

  const cursor = { x: tl.viewport.width * 0.62, y: tl.viewport.height * 0.58 };
  const setCursor = async (x, y) => {
    cursor.x = x; cursor.y = y;
    await page.mouse.move(x, y);
    await page.evaluate(([x, y]) => { document.getElementById('__rec_cursor').style.transform = `translate(${x - 4}px,${y - 2}px)`; }, [x, y]);
  };
  await setCursor(cursor.x, cursor.y);

  // Resolve an action target to a viewport rectangle (first visible match).
  const rect = (a) => page.evaluate((a) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    let els = [...document.querySelectorAll(a.sel)];
    if (a.text) els = els.filter((e) => (e.innerText || e.textContent || '').toLowerCase().includes(String(a.text).toLowerCase()));
    if (a.exact) els = els.filter((e) => (e.innerText || '').trim().toLowerCase() === String(a.exact).toLowerCase());
    if (a.closest) els = els.map((e) => e.closest(a.closest)).filter(Boolean);
    // prefer the innermost match when filtering by text
    if (a.text || a.exact) els = els.filter((e) => !els.some((o) => o !== e && e.contains(o)));
    const e = els.find(vis);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, scrollY: window.scrollY, max: document.documentElement.scrollHeight - window.innerHeight };
  }, a);

  // Flatten actions to absolute times.
  const pending = [];
  for (const b of tl.beats) for (const a of b.actions) pending.push({ ...a, beat: b.id, t0: b.start + (a.at || 0) });
  pending.sort((p, q) => p.t0 - q.t0);

  const anims = []; // running animations
  let dirtyUntil = 0.5;
  const list = [];
  let last = null, lastCount = 0, shots = 0;
  const nFrames = Math.ceil(MAX_T * FPS);
  const flush = () => { if (last) list.push(`file 'frames/${last}'\nduration ${(lastCount / FPS).toFixed(6)}`); };

  for (let i = 0; i < nFrames; i++) {
    const t = i / FPS;
    while (pending.length && pending[0].t0 <= t + 1e-9) {
      const a = pending.shift();
      const r = await rect(a);
      if (!r) throw new Error(`target not found for ${a.beat}: ${JSON.stringify(a)}`);
      const dur = a.dur || 0.8;
      if (a.do === 'scroll') {
        const to = Math.max(0, Math.min(r.max, Math.round(r.scrollY + r.y - (a.offset || 0))));
        anims.push({ kind: 'scroll', t0: t, t1: t + dur, from: r.scrollY, to });
        log.actions.push({ beat: a.beat, t: +t.toFixed(3), do: 'scroll', to });
      } else {
        const tx = r.x + r.w / 2 + (a.dx || 0), ty = r.y + Math.min(r.h / 2, 40) + (a.dy || 0);
        anims.push({ kind: 'cursor', t0: t, t1: t + dur, fx: cursor.x, fy: cursor.y, tx, ty, click: a.do === 'click', beat: a.beat });
        log.actions.push({ beat: a.beat, t: +t.toFixed(3), do: a.do, x: Math.round(tx), y: Math.round(ty) });
      }
      dirtyUntil = Math.max(dirtyUntil, t + dur + 0.7);
    }
    for (let k = anims.length - 1; k >= 0; k--) {
      const an = anims[k];
      const p = Math.min(1, (t - an.t0) / (an.t1 - an.t0));
      if (an.kind === 'scroll') {
        await page.evaluate((y) => window.scrollTo(0, y), Math.round(an.from + (an.to - an.from) * ease(p)));
      } else {
        await setCursor(an.fx + (an.tx - an.fx) * ease(p), an.fy + (an.ty - an.fy) * ease(p));
      }
      if (p >= 1) {
        if (an.click) { await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(120); }
        anims.splice(k, 1);
      }
    }
    if (t <= dirtyUntil || !last) {
      flush();
      last = `f${String(i).padStart(6, '0')}.png`;
      lastCount = 1;
      await page.screenshot({ path: path.join(FRAMES, last), type: 'png' });
      shots++;
    } else {
      lastCount++;
    }
    if (i % 300 === 0) process.stderr.write(`t=${t.toFixed(1)}s shots=${shots}\n`);
  }
  flush();
  list.push(`file 'frames/${last}'`); // concat demuxer needs the last file repeated
  fs.writeFileSync(path.join(BUILD, 'frames.txt'), list.join('\n') + '\n');
  log.finished_at = new Date().toISOString();
  log.frames_total = nFrames; log.frames_captured = shots; log.final_scroll_y = await page.evaluate(() => window.scrollY);
  fs.writeFileSync(path.join(BUILD, 'record-log.json'), JSON.stringify(log, null, 1) + '\n');
  await browser.close();
  console.log(`frames=${nFrames} captured=${shots} errors=${log.page_errors.length} bad=${log.bad_responses.length}`);
})().catch((e) => { console.error(e); process.exit(1); });
