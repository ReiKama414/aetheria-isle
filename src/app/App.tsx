import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  CircleHelp,
  Compass,
  Home,
  Moon,
  MousePointer2,
  Settings2,
  Sun,
  Sunset,
  X,
  RotateCcw,
  Maximize,
  Wind,
} from "lucide-react";
import type { WorldEngine } from "./WorldEngine";
import { useExperience } from "../stores/useExperience";
import type { TimeMode, Quality } from "../stores/useExperience";
const times: Array<{
  id: TimeMode;
  label: string;
  icon: typeof Sun;
  description: string;
}> = [
  {
    id: "morning",
    label: "Morning",
    icon: Sun,
    description: "A little light. A slower day.",
  },
  {
    id: "golden",
    label: "Golden hour",
    icon: Sunset,
    description: "The island, wrapped in amber.",
  },
  {
    id: "night",
    label: "Moonlight",
    icon: Moon,
    description: "When the world grows quiet.",
  },
];
export function App() {
  const host = useRef<HTMLDivElement>(null),
    engine = useRef<WorldEngine | null>(null),
    s = useExperience();
  const [timeMenu, setTimeMenu] = useState(false),
    [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      void import("./WorldEngine")
        .then(({ WorldEngine }) => {
          if (cancelled || !host.current) return;
          engine.current = new WorldEngine(host.current);
        })
        .catch((error) => {
          if (!cancelled) {
            s.set({
              error:
                error instanceof Error
                  ? error.message
                  : "Unable to start WebGL.",
            });
            console.error(error);
          }
        });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        s.set({ panel: null });
        setTimeMenu(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );
  const notify = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3000);
  };
  const panel = (name: "settings" | "help") => {
    if (document.pointerLockElement) document.exitPointerLock();
    s.set({ panel: s.panel === name ? null : name });
  };
  const time = times.find((t) => t.id === s.time)!;
  const TimeIcon = time.icon;
  return (
    <main
      className={`experience ${s.entered ? "is-exploring" : "is-home"} ${!s.hud && s.entered ? "hud-hidden" : ""}`}
    >
      <div ref={host} className="world" />
      <div className="vignette" aria-hidden="true" />
      {!s.ready && !s.error && (
        <div className="loading">
          <span className="loading-mark">A</span>
          <p>
            Finding your quiet corner of the world
            <span className="loading-dots">…</span>
          </p>
          <small>Building the island & compiling the ocean</small>
        </div>
      )}
      {s.error && (
        <div className="error-screen">
          <span className="eyebrow">AETHERIA ISLE</span>
          <h1>A little interruption.</h1>
          <p>{s.error}</p>
          <p>
            This world needs WebGL 2 and hardware acceleration in a desktop
            browser.
          </p>
          <button className="primary" onClick={() => window.location.reload()}>
            Try again <RotateCcw size={16} />
          </button>
        </div>
      )}
      {s.ready && !s.error && (
        <>
          <div className="topbar interface">
            <button
              className="wordmark"
              onClick={() => engine.current?.home()}
              aria-label="Aetheria Isle home"
            >
              <span className="brand-symbol">
                A<span>∘</span>
              </span>
              <span>
                AETHERIA<span className="wordmark-small">ISLE</span>
              </span>
            </button>
            {s.entered && (
              <div className="location">
                <span className="location-dot" />
                {s.location}
              </div>
            )}
            <div className="top-actions">
              <div className="time-control">
                <button
                  className={`time-button ${timeMenu ? "selected" : ""}`}
                  onClick={() => setTimeMenu(!timeMenu)}
                  aria-expanded={timeMenu}
                  aria-label="Time of day"
                >
                  <TimeIcon size={15} />
                  <span>{time.label}</span>
                  <ChevronDown size={12} />
                </button>
                {timeMenu && (
                  <div className="time-menu">
                    {times.map((t) => {
                      const Icon = t.icon;
                      return (
                        <button
                          key={t.id}
                          className={s.time === t.id ? "active" : ""}
                          onClick={() => {
                            s.set({ time: t.id });
                            setTimeMenu(false);
                          }}
                        >
                          <Icon size={17} />
                          <span>{t.label}</span>
                          {s.time === t.id && <Check size={14} />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <span className="divider" />
              <button
                className="icon-button"
                title="Settings"
                aria-label="Settings"
                onClick={() => panel("settings")}
              >
                <Settings2 size={18} />
              </button>
            </div>
          </div>
          {!s.entered && (
            <>
              <div className="intro">
                <div className="intro-kicker">
                  <span />
                  YOUR OWN LITTLE WORLD
                  <span />
                </div>
                <h1>Aetheria Isle</h1>
                <p>A world beyond the waves.</p>
              </div>
              <div className="welcome-actions">
                <div className="welcome-note">
                  <span className="tiny-line" />
                  NO HURRY. NOWHERE ELSE TO BE.
                </div>
                <button
                  className="primary enter-button"
                  onClick={() => engine.current?.enter(true)}
                >
                  Enter Island <ArrowRight size={18} />
                </button>
                <button
                  className="explore-button"
                  onClick={() => engine.current?.enter(false)}
                >
                  <Compass size={15} /> Explore <ArrowUpRight size={14} />
                </button>
              </div>
              <div className="home-bottom interface">
                <span>A PRIVATE MEDITERRANEAN ESCAPE</span>
                <button onClick={() => panel("help")}>
                  <MousePointer2 size={13} /> Drag to discover
                  <span className="home-bottom-dot">·</span>Scroll to get closer
                </button>
                <span>
                  37° 42′ N &nbsp; 25° 18′ E <small>IMAGINED</small>
                </span>
              </div>
            </>
          )}
          {s.entered && (
            <>
              <div className="explore-bottom interface">
                <div className="explore-hint">
                  <MousePointer2 size={13} />
                  <span>
                    Drag to orbit <i>·</i> Scroll to wander closer
                  </span>
                </div>
                <div className="utility-bar">
                  <button
                    className="icon-button"
                    aria-label="Return to courtyard"
                    title="返回庭院（R）"
                    onClick={() => {
                      engine.current?.controls.recover();
                      notify("已返回庭院安全落點");
                    }}
                  >
                    <RotateCcw size={17} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Save screenshot"
                    title="Save screenshot"
                    onClick={() => {
                      try {
                        engine.current?.screenshot();
                        notify("A little piece of the island, saved.");
                      } catch {
                        notify("The browser could not save this image.");
                      }
                    }}
                  >
                    <Camera size={18} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Return to best view"
                    title="Best island view"
                    onClick={() => engine.current?.controls.bestView()}
                  >
                    <Maximize size={17} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Controls"
                    title="Controls"
                    onClick={() => panel("help")}
                  >
                    <CircleHelp size={18} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Return home"
                    title="Return home"
                    onClick={() => engine.current?.home()}
                  >
                    <Home size={17} />
                  </button>
                </div>
              </div>
              <div className="compass interface">
                <span>N</span>
                <div className="compass-ring">
                  <span
                    className="compass-needle"
                    style={{ transform: `rotate(${s.heading}deg)` }}
                  >
                    ↑
                  </span>
                </div>
                <small>AETHERIA</small>
              </div>
              {s.prompt && (
                <div className="interaction">
                  <kbd>F</kbd>
                  {s.prompt}
                </div>
              )}
              {!s.locked && s.mode !== "orbit" && !s.panel && (
                <div className="mouse-notice interface">
                  <span className="notice-dot" />
                  Your island, at your own pace.
                </div>
              )}
              {s.mode === "first" && s.locked && (
                <div className="crosshair" aria-hidden="true" />
              )}
              {!s.hud && (
                <button
                  className="show-hud"
                  onClick={() => s.set({ hud: true })}
                >
                  Show controls <kbd>H</kbd>
                </button>
              )}
            </>
          )}
          {s.panel && (
            <div
              className="panel-backdrop"
              onClick={() => s.set({ panel: null })}
            >
              <aside
                className="panel"
                role="dialog"
                aria-modal="true"
                aria-label={
                  s.panel === "settings"
                    ? "Island settings"
                    : "Exploration guide"
                }
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  className="panel-close"
                  aria-label="Close panel"
                  onClick={() => s.set({ panel: null })}
                >
                  <X size={19} />
                </button>
                {s.panel === "settings" ? (
                  <>
                    <span className="eyebrow">MAKE YOURSELF AT HOME</span>
                    <h2>
                      Your island.
                      <br />
                      <em>Your atmosphere.</em>
                    </h2>
                    <div className="setting-section">
                      <label>THE LIGHT</label>
                      <div className="time-options">
                        {times.map((t) => {
                          const Icon = t.icon;
                          return (
                            <button
                              key={t.id}
                              className={s.time === t.id ? "active" : ""}
                              onClick={() => s.set({ time: t.id })}
                            >
                              <Icon size={21} />
                              <span>{t.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="setting-caption">{time.description}</p>
                    </div>
                    <div className="setting-section">
                      <div className="setting-label">
                        <label>THE DETAILS</label>
                        <span>Graphics quality</span>
                      </div>
                      <div className="segmented">
                        {(["low", "medium", "ultra"] as Quality[]).map((q) => (
                          <button
                            key={q}
                            aria-pressed={s.quality === q}
                            className={s.quality === q ? "active" : ""}
                            onClick={() => s.set({ quality: q })}
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                      <p className="setting-caption">
                        {s.quality === "low"
                          ? "Lighter water mesh · reduced resolution · no shadows"
                          : s.quality === "medium"
                            ? "Detailed water · soft shadows · balanced resolution"
                            : "Finest water mesh · 4K shadows · up to 2× resolution"}
                      </p>
                    </div>
                    <div className="performance">
                      <div>
                        <span className="live-dot" />
                        LIVE RENDERING<span>{s.fps} FPS</span>
                      </div>
                      <dl>
                        <div>
                          <dt>Draw calls</dt>
                          <dd>{s.calls}</dd>
                        </div>
                        <div>
                          <dt>Triangles</dt>
                          <dd>{(s.triangles / 1000).toFixed(0)}k</dd>
                        </div>
                        <div>
                          <dt>CPU frame work</dt>
                          <dd>{s.frameMs.toFixed(1)} ms</dd>
                        </div>
                      </dl>
                      <p>
                        Browser measurement · DPR {s.dpr.toFixed(2)} · GPU
                        timing unavailable.
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="eyebrow">A LITTLE ORIENTATION</span>
                    <h2>
                      Let curiosity
                      <br />
                      <em>lead the way.</em>
                    </h2>
                    <p className="guide-intro">
                      Follow the stone path from Crescent Beach. Find the villa,
                      climb the stairs, and let the sea fill the view.
                    </p>
                    <div className="guide-controls">
                      <div>
                        <span>
                          <kbd>R</kbd>
                        </span>
                        <p>返回庭院安全落點</p>
                      </div>
                      <div>
                        <span>
                          <kbd>W</kbd>
                          <kbd>A</kbd>
                          <kbd>S</kbd>
                          <kbd>D</kbd>
                        </span>
                        <p>Walk around</p>
                      </div>
                      <div>
                        <span>
                          <kbd>Shift</kbd>
                        </span>
                        <p>A little faster</p>
                      </div>
                      <div>
                        <span>
                          <kbd>Space</kbd>
                        </span>
                        <p>Jump</p>
                      </div>
                      <div>
                        <span>
                          <kbd>F</kbd>
                        </span>
                        <p>Open a door / take a seat</p>
                      </div>
                      <div>
                        <span>
                          <kbd>Esc</kbd>
                        </span>
                        <p>Release the mouse</p>
                      </div>
                      <div>
                        <span>
                          <kbd>H</kbd>
                        </span>
                        <p>Hide the interface</p>
                      </div>
                    </div>
                    <div className="guide-orbit">
                      <Compass size={22} />
                      <div>
                        <h3>Take the long view</h3>
                        <p>
                          Free orbit: drag to rotate, scroll to zoom, right-drag
                          to pan. Click a door to open it.
                        </p>
                      </div>
                    </div>
                    <p className="guide-footnote">
                      <Wind size={15} /> Everything you see is a living,
                      real-time 3D scene.
                    </p>
                  </>
                )}
              </aside>
            </div>
          )}
          {toast && (
            <div className="toast" role="status">
              <Check size={15} />
              {toast}
            </div>
          )}
        </>
      )}
    </main>
  );
}
