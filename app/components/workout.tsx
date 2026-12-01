"use client";

import { useEffect, useReducer, useRef, useState, type CSSProperties } from "react";
import {
  initialWorkout,
  REPS_PER_ROUND,
  repDuration,
  STORAGE_KEY,
  TOTAL_REPS,
  validCompleted,
  workoutReducer,
} from "@/lib/workout";

function CheckIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m5 12 4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3.5 10a8.5 8.5 0 1 1 1.8 7.5M3.5 4.5V10H9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ThemeIcon({ dark }: { dark: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {dark ? (
        <path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

function Burst({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M20 2v36M2 20h36M7.3 7.3l25.4 25.4M7.3 32.7 32.7 7.3" stroke="currentColor" strokeWidth="6" />
    </svg>
  );
}

function RepGrid({
  round,
  completed,
  running,
}: {
  round: number;
  completed: number;
  running: boolean;
}) {
  const start = (round - 1) * REPS_PER_ROUND;
  const roundCompleted = Math.min(Math.max(completed - start, 0), REPS_PER_ROUND);
  const active = completed >= start && completed < start + REPS_PER_ROUND;

  return (
    <section className={`round-block${active ? " is-active" : ""}`} aria-labelledby={`round-${round}-title`}>
      <div className="round-heading">
        <h3 id={`round-${round}-title`}>
          <span className="round-index">0{round}</span>
          {round === 1 ? "Find your rhythm" : "Finish with focus"}
          <span className="duration-tag">{round === 1 ? "10" : "5"}s</span>
        </h3>
        <span className="round-count" aria-label={`${roundCompleted} of 20 completed`}>
          {roundCompleted === REPS_PER_ROUND ? <CheckIcon /> : `${roundCompleted}/20`}
        </span>
      </div>
      <ol className="rep-grid" start={start + 1} aria-label={`Round ${round} rep status`}>
        {Array.from({ length: REPS_PER_ROUND }, (_, index) => {
          const rep = start + index + 1;
          const done = rep <= completed;
          const current = rep === completed + 1;
          const status = done ? "completed" : current ? (running ? "in progress" : "up next") : "not started";

          return (
            <li
              key={rep}
              className={`rep-cell${done ? " is-done" : ""}${current ? " is-current" : ""}${current && running ? " is-running" : ""}`}
              aria-label={`Rep ${rep}: ${status}`}
              aria-current={current ? "step" : undefined}
              title={`Rep ${rep}: ${status}`}
            >
              <span>{String(rep).padStart(2, "0")}</span>
              {done && <CheckIcon className="rep-check" />}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default function Workout() {
  const [workout, dispatch] = useReducer(workoutReducer, initialWorkout);
  const resetDialog = useRef<HTMLDialogElement>(null);
  const [darkMode, setDarkMode] = useState(false);
  const { completed, status, remainingMs, hydrated, canSave } = workout;
  const running = status === "running";
  const paused = status === "paused";
  const finished = status === "complete";
  const round = completed < REPS_PER_ROUND ? 1 : 2;
  const currentRep = Math.min(completed + 1, TOTAL_REPS);
  const duration = repDuration(completed);
  const seconds = Math.ceil(remainingMs / 1000);
  const progress = finished ? 1 : 1 - remainingMs / duration;
  const canReset = hydrated && (completed > 0 || running || paused);

  useEffect(() => {
    let saved = 0;
    let storageAvailable = false;

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      storageAvailable = true;
      if (raw !== null) saved = validCompleted(JSON.parse(raw));
    } catch {
      // A fresh session still works when browser storage is blocked or invalid.
    }

    dispatch({ type: "restore", completed: saved, canSave: storageAvailable });
  }, []);

  useEffect(() => {
    if (!hydrated || !canSave) return;

    try {
      // Only finished reps are saved; an interrupted rep starts fresh on reload.
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
    } catch {
      dispatch({ type: "storage-unavailable" });
    }
  }, [completed, hydrated, canSave]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;

    const tick = () => {
      // An absolute deadline prevents a throttled/background tab from drifting.
      dispatch({ type: "tick", now: Date.now() });
      frame = requestAnimationFrame(tick);
    };
    const onVisibilityChange = () => dispatch({ type: "tick", now: Date.now() });

    frame = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [running]);

  useEffect(() => {
    if (!running || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let disposed = false;

    const keepAwake = async () => {
      if (document.visibilityState !== "visible" || (lock && !lock.released)) return;
      try {
        const requested = await navigator.wakeLock.request("screen");
        if (disposed) await requested.release();
        else lock = requested;
      } catch {
        // Wake lock is optional and requires browser support and a secure context.
      }
    };

    void keepAwake();
    document.addEventListener("visibilitychange", keepAwake);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", keepAwake);
      void lock?.release().catch(() => {});
    };
  }, [running]);

  function handleMainAction() {
    if (finished) {
      resetDialog.current?.showModal();
      return;
    }
    dispatch({ type: running ? "pause" : "start", now: Date.now() });
  }

  useEffect(() => {
    setDarkMode(document.documentElement.dataset.theme === "dark");
  }, []);

  function toggleTheme() {
    const next = darkMode ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setDarkMode(!darkMode);
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Theme still applies for this visit when storage is blocked.
    }
  }

  function openResetDialog() {
    if (running) dispatch({ type: "pause", now: Date.now() });
    resetDialog.current?.showModal();
  }

  const announcement = !hydrated
    ? "Loading your session."
    : finished
      ? "Session complete. All 40 reps done. You showed up!"
      : paused
        ? `Rep ${currentRep} paused. Tap resume when you're ready.`
        : running
          ? `Rep ${currentRep} of 40 in progress. ${duration / 1000} seconds.`
          : completed === REPS_PER_ROUND
            ? "Rep 20 complete. Round two is ready: 20 reps, 5 seconds each."
            : completed > 0
              ? `Rep ${completed} complete. Rep ${currentRep} is ready when you are.`
              : "Your first rep is ready. Let's make it count.";

  return (
    <main className="app-shell">
      <header className="app-header">
        <a className="wordmark" href="/" aria-label="Forty home">
          <Burst />fix acl<span className="wordmark-period">.</span>
        </a>
        <div className="header-right">
          <span className="header-caption">LESS THINKING.<br />MORE MOVING.</span>
          <button className="icon-button" onClick={toggleTheme} aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"} title={darkMode ? "Switch to light mode" : "Switch to dark mode"}>
            <ThemeIcon dark={darkMode} />
          </button>
          <button className="icon-button" onClick={openResetDialog} disabled={!canReset} aria-label="Reset session" title="Reset session">
            <ResetIcon />
          </button>
        </div>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <div>
          <p className="eyebrow"><span className="live-dot" /> YOUR DAILY RESET</p>
          <h1 id="page-title">One rep. <span>Closer.</span></h1>
          <p className="intro-description">40 little wins. One stronger your acl.</p>
        </div>
        <div className="session-stamp" aria-label="40 reps, 2 rounds">
          <span>40</span><small>REPS / 2 ROUNDS</small>
        </div>
      </section>

      <div className="workout-layout">
        <section className={`timer-panel${running ? " is-running" : ""}${finished ? " is-finished" : ""}`} aria-label="Rep timer">
          <div className="round-tabs" aria-label="Session plan">
            {[1, 2].map((item) => (
              <div key={item} className={`round-tab${round === item && !finished ? " is-selected" : ""}${completed >= item * REPS_PER_ROUND ? " is-done" : ""}`} aria-current={round === item && !finished ? "step" : undefined}>
                <span className="tab-number">{completed >= item * REPS_PER_ROUND ? <CheckIcon /> : `0${item}`}</span>
                <span>ROUND {item}<small>20 reps × {item === 1 ? "10" : "5"} sec</small></span>
              </div>
            ))}
          </div>

          <div className="timer-stage">
            <div className="timer-topline">
              <span className={`status-dot${running ? " is-running" : ""}`} />
              {finished ? "ALL IN. ALL DONE." : running ? "MAKE THIS ONE COUNT" : paused ? "TAKE YOUR TIME" : "YOUR PACE. YOUR PROGRESS."}
            </div>

            <div className="timer-dial" style={{ "--timer-progress": progress } as CSSProperties}>
              <svg className="timer-ring" viewBox="0 0 280 280" aria-hidden="true">
                <circle className="ring-outer" cx="140" cy="140" r="137" />
                <circle className="ring-track" cx="140" cy="140" r="122" />
                <circle className="ring-progress" cx="140" cy="140" r="122" pathLength="1" strokeDasharray="1" strokeDashoffset={progress} transform="rotate(-90 140 140)" />
                {Array.from({ length: 40 }, (_, index) => (
                  <line key={index} className={index < completed ? "dial-tick is-done" : "dial-tick"} x1="140" y1="35" x2="140" y2={index % 5 === 0 ? "43" : "39"} transform={`rotate(${index * 9} 140 140)`} />
                ))}
              </svg>
              <div className="timer-content">
                <span className="timer-rep-label">{finished ? "YOU SHOWED UP" : `REP ${String(currentRep).padStart(2, "0")} / 40`}</span>
                {finished ? <Burst className="finish-burst" /> : <span className="timer-number" role="timer" aria-label={`${seconds} seconds remaining`} aria-live="off">{String(seconds).padStart(2, "0")}<span className="timer-unit">s</span></span>}
                <span className="timer-caption">{finished ? "That’s forty little wins." : running ? "Breathe. You’ve got this." : paused ? "A breather, not a stop." : "Ready when you are."}</span>
              </div>
              <div className="dial-marker" aria-hidden="true">{finished ? <CheckIcon /> : <span>↗</span>}</div>
            </div>

            <div className={`rep-feedback${completed > 0 && !running && !paused ? " is-success" : ""}`}>
              {finished ? <><CheckIcon /> 40 of 40. That feeling? You earned it.</> : running ? <><span className="equalizer" aria-hidden="true"><i /><i /><i /></span> Stay with it. Just this rep.</> : paused ? "No rush. Pick up right where you paused." : completed === REPS_PER_ROUND ? <><CheckIcon /> Round 1 done. Let’s switch to 5 seconds.</> : completed > 0 ? <><CheckIcon /> Rep {String(completed).padStart(2, "0")} complete. A little closer.</> : "No auto-start. Take a breath between reps."}
            </div>
          </div>

          <div className="action-area">
            <button className={`start-button${running ? " is-running" : ""}`} onClick={handleMainAction} disabled={!hydrated} aria-label={finished ? "Start a new session" : running ? `Pause rep ${currentRep}` : paused ? `Resume rep ${currentRep}` : `Start rep ${currentRep}`}>
              <span className="action-icon" aria-hidden="true">
                {running ? <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg> : finished ? <ResetIcon /> : <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5a1 1 0 0 1 1.5-.86l10 6.5a1 1 0 0 1 0 1.72l-10 6.5A1 1 0 0 1 8 18.5z" /></svg>}
              </span>
              <span>{!hydrated ? "Getting ready…" : finished ? "Go again" : running ? "Pause rep" : paused ? "Resume rep" : completed === 0 ? "Let’s start" : "Start next rep"}</span>
              <span className="button-trailing">{finished ? <ArrowIcon /> : running || paused ? `${seconds}s` : `${duration / 1000}s`}</span>
            </button>
            <p className="action-footnote">{finished ? "A fresh start, whenever you’re ready." : `ROUND ${String(round).padStart(2, "0")} · REP ${String(currentRep - (round - 1) * REPS_PER_ROUND).padStart(2, "0")} OF 20`}</p>
          </div>
        </section>

        <section className="journey-panel" aria-labelledby="journey-title">
          <div className="journey-header">
            <div><p className="eyebrow">EVERY ONE COUNTS</p><h2 id="journey-title">Your forty.</h2></div>
            <div className="total-count"><strong>{String(completed).padStart(2, "0")}</strong><span>/ 40<small>COMPLETED</small></span></div>
          </div>
          <div className="session-progress" role="progressbar" aria-label="Session progress" aria-valuenow={completed} aria-valuemin={0} aria-valuemax={TOTAL_REPS} aria-valuetext={`${completed} of 40 reps completed`}>
            <span style={{ width: `${(completed / TOTAL_REPS) * 100}%` }} />
          </div>
          <RepGrid round={1} completed={completed} running={running} />
          <RepGrid round={2} completed={completed} running={running} />
          <div className="grid-legend" aria-label="Progress legend">
            <span><i className="legend-done"><CheckIcon /></i>Done</span>
            <span><i className="legend-current" />Current</span>
            <span><i className="legend-next" />Up next</span>
          </div>
          <div className="little-note"><Burst /><p>Not about perfect.<br /><strong>Just about showing up.</strong></p><span aria-hidden="true">↗</span></div>
        </section>
      </div>

      <footer className="app-footer"><span>ONE REP AT A TIME.</span><span>{!hydrated ? "Loading session…" : canSave ? "Completed reps saved on this device" : "Progress stays in this tab only"}</span></footer>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>

      <dialog ref={resetDialog} className="reset-dialog" aria-labelledby="reset-title" aria-describedby="reset-description" onClick={(event) => { if (event.target === event.currentTarget) resetDialog.current?.close(); }}>
        <div className="dialog-content">
          <span className="dialog-icon"><ResetIcon /></span>
          <p className="eyebrow">A CLEAN SLATE</p>
          <h2 id="reset-title">{finished ? "Another forty?" : "Start fresh?"}</h2>
          <p id="reset-description">{finished ? "Your 40 reps are in the books. Start a new session from rep 1?" : "This will clear your progress and take you back to rep 1. Your current rep is paused."}</p>
          <div className="dialog-actions">
            <button className="dialog-cancel" autoFocus onClick={() => resetDialog.current?.close()}>{finished ? "Not just yet" : "Keep my progress"}</button>
            <button className="dialog-confirm" onClick={() => { dispatch({ type: "reset" }); resetDialog.current?.close(); }}>Yes, start fresh <ArrowIcon /></button>
          </div>
        </div>
      </dialog>
    </main>
  );
}
