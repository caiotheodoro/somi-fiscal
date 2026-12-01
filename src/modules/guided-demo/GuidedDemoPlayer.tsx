"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "@/brand/somi/logo";
import { Overlay, restingPoint, type OverlayState, type Rect } from "./Overlay";
import { buildDemoScenes, type DemoBeat, type DemoMode, type TrailLine } from "./scenes";
import styles from "./GuidedDemoPlayer.module.css";

const STAGE_W = 1280;
const STAGE_H = 740;
const EMPTY_OVERLAY: OverlayState = { focus: null, tieOut: null, cursor: null, visto: null };

function queryStageEl(doc: Document | null | undefined, target: string): HTMLElement | null {
  if (!doc) return null;
  if (target.includes(" ")) {
    const [tid, rest] = target.split(" ", 2);
    const parent = doc.querySelector(`[data-testid="${tid}"]`);
    return (parent?.querySelector(rest) as HTMLElement | null) ?? null;
  }
  return doc.querySelector(`[data-testid="${target}"]`) as HTMLElement | null;
}

function measureRect(el: HTMLElement | null): Rect | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { x: r.left, y: r.top, width: r.width, height: r.height };
}

function scrollInsideFrame(doc: Document, el: HTMLElement): void {
  const win = doc.defaultView;
  if (!win) return;
  const r = el.getBoundingClientRect();
  if (r.top < 12 || r.bottom > STAGE_H - 12) {
    win.scrollTo({ top: Math.max(0, win.scrollY + r.top - 120) });
  }
}

function lineFor(beat: DemoBeat, mode: DemoMode): string {
  return typeof beat.say === "string" ? beat.say : beat.say[mode];
}

export function GuidedDemoPlayer({ fullViewport = false }: { fullViewport?: boolean }) {
  const scenes = useMemo(() => buildDemoScenes(), []);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [beatIdx, setBeatIdx] = useState(0);
  const [mode, setMode] = useState<DemoMode>("watch");
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(false);
  const [iframeReady, setIframeReady] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [overlay, setOverlay] = useState<OverlayState>(EMPTY_OVERLAY);
  const [trail, setTrail] = useState<TrailLine[]>([]);
  const [trailOpen, setTrailOpen] = useState(false);
  const [waitingUser, setWaitingUser] = useState(false);

  const stageAreaRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [layout, setLayout] = useState({ scale: 1, left: 0, top: 0 });

  const scene = scenes[sceneIdx] ?? scenes[0];
  const beat = scene.beats[beatIdx] ?? scene.beats[0];

  // Fit 1280x740 logical stage cleanly inside stageArea
  const recomputeScale = useCallback(() => {
    const area = stageAreaRef.current;
    if (!area) return;
    const { clientWidth: w, clientHeight: h } = area;
    if (w <= 0 || h <= 0) return;
    const pad = w > 720 ? 16 : 6;
    const scale = Math.min((w - pad * 2) / STAGE_W, (h - pad * 2) / STAGE_H, 1.15);
    const left = Math.max(0, (w - STAGE_W * scale) / 2);
    const top = Math.max(0, (h - STAGE_H * scale) / 2);
    setLayout({ scale, left, top });
  }, []);

  useEffect(() => {
    recomputeScale();
    const obs = typeof ResizeObserver !== "undefined" ? new ResizeObserver(recomputeScale) : null;
    if (obs && stageAreaRef.current) obs.observe(stageAreaRef.current);
    window.addEventListener("resize", recomputeScale);
    return () => {
      obs?.disconnect();
      window.removeEventListener("resize", recomputeScale);
    };
  }, [recomputeScale]);

  const startScene = useCallback((nextIdx: number, nextMode?: DemoMode) => {
    setSceneIdx(nextIdx);
    setBeatIdx(0);
    if (nextMode) setMode(nextMode);
    setDone(false);
    setPaused(false);
    setWaitingUser(false);
    setTrail([]);
    setTrailOpen(false);
    setOverlay(EMPTY_OVERLAY);
    setIframeReady(false);
    setIframeKey((k) => k + 1);
  }, []);

  const appendTrail = useCallback((entry: TrailLine | undefined) => {
    if (!entry) return;
    setTrail((prev) => (prev.some((l) => l.text === entry.text) ? prev : [...prev, entry]));
  }, []);

  const advanceBeat = useCallback(() => {
    setWaitingUser(false);
    if (beatIdx + 1 < scene.beats.length) {
      setBeatIdx((b) => b + 1);
    } else {
      setOverlay(EMPTY_OVERLAY);
      setDone(true);
    }
  }, [beatIdx, scene.beats.length]);

  const performTurnForUser = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc || !beat.turnAction) {
      advanceBeat();
      return;
    }
    const targetEl = queryStageEl(doc, beat.turnAction.target);
    const rect = measureRect(targetEl);
    if (rect) {
      const pt = restingPoint(rect);
      setOverlay({
        focus: { rect, turn: true },
        tieOut: null,
        cursor: { who: "person", x: pt.x, y: pt.y, pressing: true },
        visto: null,
      });
    }
    targetEl?.click();
    setTimeout(() => {
      if (rect) {
        setOverlay({
          focus: { rect, turn: true },
          tieOut: null,
          cursor: null,
          visto: rect,
        });
      }
      appendTrail(beat.trail);
      setTimeout(() => advanceBeat(), 850);
    }, 260);
  }, [advanceBeat, appendTrail, beat]);

  useEffect(() => {
    const el = iframeRef.current as (HTMLIFrameElement & { inert?: boolean }) | null;
    if (el) el.inert = !waitingUser;
  }, [waitingUser, iframeKey]);

  // Guard against static-SSR hydration race where /app/ finishes loading before onLoad binds
  useEffect(() => {
    if (iframeReady) return;
    const check = () => {
      const doc = iframeRef.current?.contentDocument;
      if (doc && doc.readyState === "complete" && doc.querySelector('[data-testid="kpi-industria"]')) {
        setIframeReady(true);
        return true;
      }
      return false;
    };
    if (check()) return;
    const id = setInterval(() => {
      if (check()) clearInterval(id);
    }, 120);
    return () => clearInterval(id);
  }, [iframeReady, iframeKey]);

  // Beat choreography engine
  useEffect(() => {
    if (!iframeReady || done || paused) return;
    let cancelled = false;
    const timers: Array<ReturnType<typeof setTimeout>> = [];
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = setTimeout(resolve, ms);
        timers.push(id);
      });

    const run = async () => {
      const doc = iframeRef.current?.contentDocument;
      if (!doc) return;

      // 1. Perform enter clicks cleanly inside /app/
      if (beat.enterClicks && beat.enterClicks.length > 0) {
        for (const clickId of beat.enterClicks) {
          if (cancelled) return;
          const el = queryStageEl(doc, clickId);
          if (el) {
            scrollInsideFrame(doc, el);
            const r = measureRect(el);
            if (r) {
              const pt = restingPoint(r);
              setOverlay((prev) => ({
                ...prev,
                cursor: { who: "agent", x: pt.x, y: pt.y, pressing: true },
              }));
            }
            el.click();
            await wait(220);
          }
        }
        await wait(160);
      }
      if (cancelled) return;

      // 2. Measure focus & tie-out targets
      const focusEl = beat.focus ? queryStageEl(doc, beat.focus) : null;
      if (focusEl) scrollInsideFrame(doc, focusEl);
      await wait(80);
      if (cancelled) return;

      const focusRect = measureRect(focusEl);
      const tieRects = beat.tieOut
        ? beat.tieOut.targets.map((t) => measureRect(queryStageEl(doc, t))).filter((r): r is Rect => r !== null)
        : [];

      const isUserTurn = beat.kind === "yourTurn" && mode === "try" && Boolean(beat.turnAction);

      const cursorTarget = focusRect ?? tieRects[tieRects.length - 1] ?? null;
      const pt = cursorTarget ? restingPoint(cursorTarget) : null;

      setOverlay({
        focus: focusRect ? { rect: focusRect, turn: isUserTurn } : null,
        tieOut: tieRects.length >= 2 ? { rects: tieRects, breakAt: beat.tieOut?.breakAt } : null,
        cursor: pt ? { who: isUserTurn ? "person" : "agent", x: pt.x, y: pt.y, pressing: false } : null,
        visto: null,
      });

      // 3A. Interactive human turn in "Eu faço" mode
      if (isUserTurn && beat.turnAction) {
        setWaitingUser(true);
        const { doneCheck, doneTarget } = beat.turnAction;
        const poll = setInterval(() => {
          if (cancelled) {
            clearInterval(poll);
            return;
          }
          const d = iframeRef.current?.contentDocument;
          const checkEl = queryStageEl(d, doneTarget);
          const satisfied =
            doneCheck === "pressed"
              ? checkEl?.getAttribute("aria-pressed") === "true"
              : Boolean(checkEl);
          if (satisfied) {
            clearInterval(poll);
            setWaitingUser(false);
            const r = measureRect(queryStageEl(d, beat.turnAction!.target)) ?? focusRect;
            setOverlay({
              focus: r ? { rect: r, turn: true } : null,
              tieOut: null,
              cursor: null,
              visto: r,
            });
            appendTrail(beat.trail);
            const fin = setTimeout(() => {
              if (!cancelled) advanceBeat();
            }, 950);
            timers.push(fin);
          }
        }, 160);
        timers.push(poll as unknown as ReturnType<typeof setTimeout>);
        return;
      }

      // 3B. Watch mode on a yourTurn beat: Somi clicks it smoothly after reading time
      if (beat.kind === "yourTurn" && beat.turnAction) {
        await wait(Math.max(1400, beat.holdMs * 0.55));
        if (cancelled) return;
        const actEl = queryStageEl(doc, beat.turnAction.target);
        const r = measureRect(actEl) ?? focusRect;
        if (r) {
          const p = restingPoint(r);
          setOverlay({
            focus: { rect: r, turn: true },
            tieOut: null,
            cursor: { who: "person", x: p.x, y: p.y, pressing: true },
            visto: null,
          });
        }
        actEl?.click();
        await wait(280);
        if (cancelled) return;
        setOverlay({
          focus: r ? { rect: r, turn: true } : null,
          tieOut: null,
          cursor: null,
          visto: r,
        });
        appendTrail(beat.trail);
        await wait(1400);
        if (!cancelled) advanceBeat();
        return;
      }

      // 3C. Regular show beat
      appendTrail(beat.trail);
      await wait(beat.holdMs);
      if (!cancelled) advanceBeat();
    };

    void run();
    return () => {
      cancelled = true;
      for (const id of timers) clearTimeout(id);
    };
  }, [advanceBeat, appendTrail, beat, beatIdx, done, iframeReady, mode, paused, sceneIdx]);

  const caption = lineFor(beat, mode);
  const nextScene = sceneIdx + 1 < scenes.length ? scenes[sceneIdx + 1] : null;
  const lastTrail = trail[trail.length - 1];

  return (
    <section
      className={fullViewport ? `${styles.desk} ${styles.deskFull}` : styles.desk}
      data-testid="guided-demo-player"
      aria-label="Demonstração guiada interativa do Somi Fiscal"
    >
      {/* Top Forest Desk Bar */}
      <header className={styles.topbar}>
        <div className={styles.topLeft}>
          <div className={styles.brand}>
            <Logo label="Somi" className={styles.brandLockup} />
            <span className={styles.brandProduct}>Fiscal</span>
          </div>

          <nav className={styles.sceneTabs} aria-label="Escolher cena da demonstração">
            {scenes.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                data-testid={`demo-scene-${s.id}`}
                aria-current={idx === sceneIdx ? "step" : undefined}
                className={idx === sceneIdx ? `${styles.sceneTab} ${styles.sceneTabOn}` : styles.sceneTab}
                onClick={() => startScene(idx)}
              >
                {s.shortLabel}
              </button>
            ))}
          </nav>
        </div>

        <div className={styles.topRight}>
          <div className={styles.ticks} aria-label={`Passo ${beatIdx + 1} de ${scene.beats.length}`}>
            {scene.beats.map((b, i) => (
              <button
                key={b.id}
                type="button"
                className={styles.tickBtn}
                aria-label={`Ir para passo ${i + 1}`}
                onClick={() => {
                  setDone(false);
                  setWaitingUser(false);
                  setBeatIdx(i);
                }}
              >
                <i
                  className={
                    i < beatIdx
                      ? styles.tickPast
                      : i === beatIdx && !done
                        ? b.kind === "yourTurn"
                          ? styles.tickTurn
                          : styles.tickNow
                        : styles.tickIdle
                  }
                />
              </button>
            ))}
          </div>

          <div className={styles.modeSwitch} role="group" aria-label="Modo da demonstração">
            <button
              type="button"
              data-testid="demo-mode-watch"
              aria-pressed={mode === "watch"}
              className={mode === "watch" ? `${styles.modeBtn} ${styles.modeBtnOn}` : styles.modeBtn}
              onClick={() => {
                setMode("watch");
                setWaitingUser(false);
                if (done) startScene(sceneIdx, "watch");
              }}
            >
              Assistir
            </button>
            <button
              type="button"
              data-testid="demo-mode-try"
              aria-pressed={mode === "try"}
              className={mode === "try" ? `${styles.modeBtn} ${styles.modeBtnOn}` : styles.modeBtn}
              onClick={() => {
                setMode("try");
                if (done) startScene(sceneIdx, "try");
              }}
            >
              Eu faço
            </button>
          </div>

          <div className={styles.transport}>
            <button
              type="button"
              className={styles.quietBtn}
              disabled={beatIdx === 0 && !done}
              onClick={() => {
                setDone(false);
                setWaitingUser(false);
                setBeatIdx((b) => Math.max(0, b - 1));
              }}
              aria-label="Passo anterior"
            >
              ‹
            </button>
            <button
              type="button"
              className={styles.quietBtn}
              disabled={done || waitingUser}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? "Continuar" : "Pausar"}
            </button>
            <button
              type="button"
              className={styles.quietBtn}
              disabled={done}
              onClick={advanceBeat}
              aria-label="Próximo passo"
            >
              ›
            </button>
          </div>

          <Link href="/app/" className={styles.openAppLink} data-testid="demo-open-free-app">
            Plataforma livre ↗
          </Link>
          {!fullViewport && (
            <a href="#simulador" className={styles.quietLink} data-testid="demo-jump-audit">
              Auditoria ↓
            </a>
          )}
        </div>
      </header>

      {/* Framed Product Stage */}
      <div className={styles.stageArea} ref={stageAreaRef}>
        <div
          className={styles.frameWrap}
          style={{
            width: STAGE_W,
            height: STAGE_H,
            left: layout.left,
            top: layout.top,
            transform: `scale(${layout.scale})`,
          }}
        >
          <iframe
            key={iframeKey}
            ref={iframeRef}
            src="/app/"
            title="Plataforma Somi Fiscal em execução guiada"
            tabIndex={waitingUser ? 0 : -1}
            className={done ? `${styles.iframe} ${styles.iframeDim}` : styles.iframe}
            width={STAGE_W}
            height={STAGE_H}
            onLoad={() => setIframeReady(true)}
          />
          {/* Pointer shield during Watch mode so accidental clicks don't desync choreography; lifted during Eu faço turns */}
          {!waitingUser && !done && <div className={styles.shield} aria-hidden="true" />}
          {!done && <Overlay state={overlay} scale={layout.scale} stage={{ width: STAGE_W, height: STAGE_H }} />}
        </div>

        {/* End-of-Scene Recap Card ("Quem fez o quê") */}
        {done && (
          <div className={styles.recapBackdrop} role="dialog" aria-labelledby="recap-title" data-testid="demo-recap">
            <div className={styles.recapCard}>
              <p className={styles.recapKicker}>
                Cena {sceneIdx + 1} de {scenes.length} · {scene.title}
              </p>
              <h2 id="recap-title">Quem fez o quê</h2>
              <ol className={styles.trailList}>
                {trail.map((line, i) => (
                  <li key={i} className={line.by === "person" ? styles.trailPerson : styles.trailSomi}>
                    <span className={styles.trailDot} aria-hidden="true" />
                    <span>{line.text}</span>
                  </li>
                ))}
              </ol>

              <div className={styles.recapChoices}>
                {nextScene ? (
                  <button
                    type="button"
                    data-testid="recap-next-scene"
                    className={styles.choicePrimary}
                    onClick={() => startScene(sceneIdx + 1)}
                  >
                    Próxima cena: {nextScene.shortLabel} →
                  </button>
                ) : (
                  <Link href="/app/" className={styles.choicePrimary}>
                    Explorar plataforma livre →
                  </Link>
                )}
                <button
                  type="button"
                  className={styles.choiceSecondary}
                  onClick={() => startScene(sceneIdx, mode === "try" ? "try" : "try")}
                >
                  {mode === "try" ? "Fazer de novo" : "Agora eu faço"}
                </button>
                <button
                  type="button"
                  className={styles.choiceSecondary}
                  onClick={() => startScene(sceneIdx, "watch")}
                >
                  Ver de novo
                </button>
              </div>

              <div className={styles.recapSceneRow} aria-label="Pular para outra cena">
                {scenes.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    className={i === sceneIdx ? `${styles.miniSceneBtn} ${styles.miniSceneBtnOn}` : styles.miniSceneBtn}
                    onClick={() => startScene(i)}
                  >
                    {s.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Expandable Live Trail Popover */}
        {trailOpen && !done && (
          <aside className={styles.trailPopover} aria-label="Trilha de auditoria da cena">
            <div className={styles.trailPopHead}>
              <strong>Quem fez o quê</strong>
              <button type="button" onClick={() => setTrailOpen(false)} aria-label="Fechar trilha">
                ×
              </button>
            </div>
            {trail.length === 0 ? (
              <p className={styles.trailEmpty}>As ações desta cena aparecem aqui conforme acontecem.</p>
            ) : (
              <ol className={styles.trailList}>
                {trail.map((line, i) => (
                  <li key={i} className={line.by === "person" ? styles.trailPerson : styles.trailSomi}>
                    <span className={styles.trailDot} aria-hidden="true" />
                    <span>{line.text}</span>
                  </li>
                ))}
              </ol>
            )}
          </aside>
        )}
      </div>

      {/* Warm Ledger Bottom Rail */}
      <footer className={waitingUser ? `${styles.rail} ${styles.railTurn}` : styles.rail}>
        <div className={styles.railMain}>
          {waitingUser && beat.turnAction ? (
            <div className={styles.turnAsk}>
              <p className={styles.caption} data-testid="demo-caption">
                {caption}
              </p>
              <p className={styles.turnPrompt}>{beat.turnAction.prompt}</p>
              <button type="button" className={styles.turnAssistBtn} onClick={performTurnForUser}>
                Fazer por mim
              </button>
            </div>
          ) : (
            <p className={styles.caption} data-testid="demo-caption">
              {done ? `Cena concluída: ${scene.title}. Escolha a próxima cena ou assuma o controle.` : caption}
            </p>
          )}

          <button
            type="button"
            className={
              lastTrail?.by === "person" ? `${styles.trailBtn} ${styles.trailBtnPerson}` : styles.trailBtn
            }
            aria-expanded={trailOpen}
            onClick={() => setTrailOpen((o) => !o)}
          >
            <span className={styles.trailCount}>{trail.length}</span>
            <span>Trilha</span>
          </button>
        </div>

        <p className={styles.railNotice}>
          <span>Simulação com dados sintéticos (Lucro Real/Presumido).</span>
          <span>Motor determinístico contabench · Não constitui parecer fiscal ou jurídico.</span>
        </p>
      </footer>
    </section>
  );
}
