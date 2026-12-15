import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  PLATES,
  plateAt,
  plateHref,
  plateIndexFromHash,
  plateSlug,
  type Plate,
} from "./lib/plates";
import { PlateDock } from "./components/PlateDock";
import { PlateCurtain } from "./components/PlateCurtain";
import { PrintBrief } from "./components/LedgerBrief";

/**
 * Every plate is its own chunk. First paint downloads the shell plus the
 * current plate only; neighbours are prefetched on idle/hover so the
 * curtain transition never waits on the network in practice.
 */
const PAGE_LOADERS = [
  () => import("./variations/CommandDeck"),
  () => import("./variations/PaperLedger"),
  () => import("./variations/TerminalView"),
  () => import("./variations/BrutalistPoster"),
  () => import("./variations/Blueprint"),
  () => import("./variations/Broadsheet"),
  () => import("./variations/Museum"),
  () => import("./variations/TradingFloor"),
  () => import("./variations/Cartography"),
  () => import("./variations/Risograph"),
] as const;

const PAGES = PAGE_LOADERS.map((load) => lazy(load));

const PlateIndexLazy = lazy(() =>
  import("./components/PlateIndex").then((m) => ({ default: m.PlateIndex })),
);
const PlateMethodLazy = lazy(() =>
  import("./components/PlateMethod").then((m) => ({ default: m.PlateMethod })),
);
const PlateFilmLazy = lazy(() =>
  import("./components/PlateFilm").then((m) => ({ default: m.PlateFilm })),
);

/** Warm a plate chunk (and the shared data chunk behind it). Safe to call repeatedly. */
function preloadPlate(n: number): Promise<unknown> | undefined {
  const load = PAGE_LOADERS[Math.min(Math.max(n, 0), PAGE_LOADERS.length - 1)];
  const p = load() as Promise<unknown>;
  p.catch(() => undefined);
  return p;
}

function preloadChrome(kind: "index" | "method") {
  void (kind === "index"
    ? import("./components/PlateIndex")
    : import("./components/PlateMethod")).catch(() => undefined);
}

/** Full-bleed placeholder in the incoming plate's own colours while its chunk loads. */
function PlateLoading({ plate }: { plate: Plate }) {
  return (
    <div
      aria-busy="true"
      className="grid min-h-dvh place-items-center"
      style={{ background: plate.bg, color: plate.fg }}
    >
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="animate-pulse font-serif text-display leading-none tracking-[-0.04em] tabular-nums" style={{ color: plate.accent }}>
          {String(plate.key).padStart(2, "0")}
        </span>
        <span className="font-mono text-sm uppercase tracking-[0.14em] opacity-70">
          Setting plate {plate.name}…
        </span>
        <span className="sr-only" role="status">
          Loading {plate.name}
        </span>
      </div>
    </div>
  );
}

/** Paper-coloured sheet shown while the index or method chunk loads. */
function SheetLoading({ label }: { label: string }) {
  return (
    <div className="fixed inset-0 z-[85] grid place-items-center bg-[#DCE2D6] text-[#11160F]" aria-busy="true">
      <div className="flex flex-col items-center gap-2">
        <span className="animate-pulse font-serif text-display leading-none">A</span>
        <span className="font-mono text-sm uppercase tracking-[0.14em] opacity-70">{label}…</span>
        <span className="sr-only" role="status">
          {label} loading
        </span>
      </div>
    </div>
  );
}

/** A plate that fails to load should fail politely, in its own colours, with a way out. */
class PlateBoundary extends Component<
  { plate: Plate; onIndex: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    /* the fallback below is the diagnostic; nothing else to report */
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const { plate, onIndex } = this.props;
    return (
      <div className="grid min-h-dvh place-items-center px-4" style={{ background: plate.bg, color: plate.fg }}>
        <div className="max-w-md text-center">
          <div className="font-mono text-sm uppercase tracking-[0.14em] opacity-60">Plate {String(plate.key).padStart(2, "0")}</div>
          <h1 className="mt-2 font-serif text-display leading-tight tracking-[-0.02em]">This plate would not load.</h1>
          <p className="mt-2 text-sm leading-relaxed opacity-70">
            The chunk for {plate.name} failed to arrive — usually a dropped connection. Reload, or pick another
            plate from the index.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-11 border px-4 font-mono text-sm uppercase tracking-[0.1em] transition-opacity hover:opacity-80 focus-visible:outline-2"
              style={{ borderColor: plate.accent, color: plate.accent }}
            >
              Reload
            </button>
            <button
              type="button"
              onClick={onIndex}
              className="min-h-11 border px-4 font-mono text-sm uppercase tracking-[0.1em] transition-opacity hover:opacity-80 focus-visible:outline-2"
              style={{ borderColor: plate.fg, color: plate.fg }}
            >
              Open the index
            </button>
          </div>
        </div>
      </div>
    );
  }
}

const STORAGE_KEY = "usage-atlas:page";
const DOCK_KEY = "usage-atlas:dock-hidden";

function readHash(): number | null {
  return plateIndexFromHash(window.location.hash);
}

function readDockHidden(): boolean {
  try {
    return localStorage.getItem(DOCK_KEY) === "1";
  } catch {
    return false;
  }
}

function firstPage(): number {
  const h = readHash();
  if (h !== null) return h;
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isInteger(saved) && saved >= 0 && saved < PAGES.length ? saved : 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const [index, setIndex] = useState(firstPage);
  const [indexOpen, setIndexOpen] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has("from")) return true;
      if (sessionStorage.getItem("usage-atlas:index-seen")) return false;
      /* The index is the front door only when no plate was named. An explicit
         hash — including #command-deck / legacy #p=0 — opens that plate. */
      return readHash() === null;
    } catch {
      return false;
    }
  });
  const [curtain, setCurtain] = useState<{ plate: Plate; phase: "in" | "out" } | null>(null);
  const [methodOpen, setMethodOpen] = useState(false);
  const [filmOpen, setFilmOpen] = useState(false);
  const [sheetTrigger, setSheetTrigger] = useState<HTMLElement | null>(null);
  const [dockHidden, setDockHidden] = useState(readDockHidden);
  const dockHiddenRef = useRef(dockHidden);
  const indexRef = useRef(index);
  const mainRef = useRef<HTMLElement | null>(null);
  const busyRef = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    dockHiddenRef.current = dockHidden;
  }, [dockHidden]);

  const hideDock = useCallback(() => {
    dockHiddenRef.current = true;
    setDockHidden(true);
    try {
      localStorage.setItem(DOCK_KEY, "1");
    } catch {
      /* private mode keeps the session state only */
    }
  }, []);

  const showDock = useCallback(() => {
    dockHiddenRef.current = false;
    setDockHidden(false);
    try {
      localStorage.setItem(DOCK_KEY, "0");
    } catch {
      /* private mode keeps the session state only */
    }
  }, []);

  const toggleDock = useCallback(() => {
    if (dockHiddenRef.current) showDock();
    else hideDock();
  }, [hideDock, showDock]);

  useEffect(() => {
    if (!indexOpen) return;
    try {
      sessionStorage.setItem("usage-atlas:index-seen", "1");
    } catch {
      /* session memory only */
    }
  }, [indexOpen]);

  const commit = useCallback((n: number) => {
    indexRef.current = n;
    setIndex(n);
    try {
      localStorage.setItem(STORAGE_KEY, String(n));
    } catch {
      /* private mode still gets the session, not the memory */
    }
  }, []);

  const focusPage = useCallback(() => {
    window.requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }));
  }, []);

  /* Capture the trigger before a sheet mounts: making the page behind it
     inert blurs the element before the sheet's own effect can read it. */
  const captureSheetTrigger = useCallback(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) {
      setSheetTrigger(null);
      return;
    }
    setSheetTrigger(el.closest(".plate-index, .plate-method") ? mainRef.current : el);
  }, []);

  const openIndex = useCallback(() => {
    captureSheetTrigger();
    setIndexOpen(true);
  }, [captureSheetTrigger]);

  const go = useCallback(
    (n: number, opts: { push?: boolean; animate?: boolean } = {}) => {
      if (n < 0 || n >= PAGES.length || n === indexRef.current || busyRef.current) return;
      const { push = true, animate = true } = opts;
      if (push) history.pushState(null, "", plateHref(n));

      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (!animate || reduced) {
        commit(n);
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
        focusPage();
        return;
      }

      busyRef.current = true;
      const prevRootOverflow = document.documentElement.style.overflow;

      const startCurtain = () => {
        if (!busyRef.current) return;
        document.documentElement.style.overflow = "hidden";
        setCurtain({ plate: plateAt(n), phase: "in" });

        const t1 = window.setTimeout(() => {
          /* Restore the root scroller for one synchronous beat so the scroll
             reset lands before the new plate is revealed under the curtain. */
          document.documentElement.style.overflow = prevRootOverflow;
          commit(n);
          window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
          document.documentElement.style.overflow = "hidden";
          setCurtain({ plate: plateAt(n), phase: "out" });
          const t2 = window.setTimeout(() => {
            setCurtain(null);
            document.documentElement.style.overflow = prevRootOverflow;
            busyRef.current = false;
            focusPage();
          }, 540);
          timers.current.push(t2);
        }, 390);
        timers.current.push(t1);
      };

      /* Wait for the incoming chunk (neighbours are prefetched, so this is
         usually already resolved) — but never stall the transition on a
         slow network: after 350ms the curtain rises over the loader. */
      const loaded = preloadPlate(n);
      let started = false;
      const once = () => {
        if (started) return;
        started = true;
        startCurtain();
      };
      void loaded?.then(once, once);
      const tStall = window.setTimeout(once, 350);
      timers.current.push(tStall);
    },
    [commit, focusPage],
  );

  const pick = useCallback(
    (n: number) => {
      setIndexOpen(false);
      if (n !== indexRef.current) go(n);
    },
    [go],
  );

  const closeIndex = useCallback(() => setIndexOpen(false), []);
  const closeMethod = useCallback(() => setMethodOpen(false), []);

  const openMethod = useCallback(() => {
    captureSheetTrigger();
    setIndexOpen(false);
    setMethodOpen(true);
  }, [captureSheetTrigger]);

  const openIndexFromMethod = useCallback(() => {
    captureSheetTrigger();
    setMethodOpen(false);
    setIndexOpen(true);
  }, [captureSheetTrigger]);

  const openFilm = useCallback(() => {
    captureSheetTrigger();
    setIndexOpen(false);
    setMethodOpen(false);
    setFilmOpen(true);
  }, [captureSheetTrigger]);

  const closeFilm = useCallback(() => setFilmOpen(false), []);

  const [shareState, setShareState] = useState<"idle" | "done" | "fail">("idle");
  const progressRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (shareState === "idle") return;
    const t = window.setTimeout(() => setShareState("idle"), 2000);
    return () => window.clearTimeout(t);
  }, [shareState]);

  /** Share the current plate by its canonical slug URL; clipboard fallback with feedback. */
  const shareCurrent = useCallback(async () => {
    const plate = plateAt(indexRef.current);
    const url = `${window.location.origin}${window.location.pathname}#${plateSlug(plate)}`;
    const title = `${plate.name} — Usage Atlas`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text: plate.blurb, url });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === "AbortError") return;
        /* fall through to clipboard */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareState("done");
    } catch {
      setShareState("fail");
    }
  }, []);

  const goRandom = useCallback(() => {
    setIndexOpen(false);
    setMethodOpen(false);
    setFilmOpen(false);
    let n = indexRef.current;
    while (n === indexRef.current) n = Math.floor(Math.random() * PAGES.length);
    preloadPlate(n);
    go(n);
  }, [go]);

  /** Warm chunks the user is likely to ask for next: neighbours, index, method. */
  const warmPlate = useCallback((n: number) => {
    preloadPlate(n);
  }, []);

  const warmChrome = useCallback((kind: "index" | "method") => {
    preloadChrome(kind);
  }, []);

  /* Prefetch neighbouring plates during idle time so arrow-key travel and
     the curtain stay instant without blocking first paint. */
  useEffect(() => {
    const warm = () => {
      preloadPlate((indexRef.current + 1) % PAGES.length);
      preloadPlate((indexRef.current - 1 + PAGES.length) % PAGES.length);
    };
    const ric = window.requestIdleCallback?.(warm, { timeout: 2500 });
    const t = ric ? undefined : window.setTimeout(warm, 1200);
    return () => {
      if (ric) window.cancelIdleCallback?.(ric);
      if (t) window.clearTimeout(t);
    };
  }, [index]);

  /* Reading progress: a 3px rule in the plate's accent, driven by transform
     so scrolling never re-renders React. */
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const bar = progressRef.current;
        if (!bar) return;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        bar.style.transform = `scaleX(${p})`;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [index]);

  /* Keep the URL honest on first paint, and support real Back/Forward. */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    if (readHash() === null) history.replaceState(null, "", plateHref(indexRef.current));

    const sync = () => {
      setIndexOpen(false);
      setMethodOpen(false);
      setFilmOpen(false);
      const h = readHash();
      if (h === null || h === indexRef.current) return;
      go(h, { push: false });
    };
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, [go]);

  useEffect(() => {
    const plate = plateAt(index);
    document.documentElement.style.colorScheme = plate.scheme;
    document.body.style.background = plate.bg;
    document.body.dataset.page = String(index);
    document.title = indexOpen
      ? "Index of plates — Usage Atlas"
      : methodOpen
        ? "Method & sources — Usage Atlas"
        : filmOpen
          ? `Plate film — ${plate.name} — Usage Atlas`
          : `${plate.name} — Usage Atlas`;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", plate.bg);
  }, [index, indexOpen, methodOpen, filmOpen]);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      document.documentElement.style.overflow = "";
    },
    [],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (indexOpen || methodOpen || filmOpen) return;
      const el = e.target as HTMLElement | null;
      if (el && (/input|textarea|select/i.test(el.tagName) || el.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey || busyRef.current) return;

      if (e.key === "i" || e.key === "I") {
        e.preventDefault();
        openIndex();
        return;
      }
      if (e.key === "?" || e.key === "m" || e.key === "M") {
        e.preventDefault();
        openMethod();
        return;
      }
      if (e.key === "h" || e.key === "H") {
        e.preventDefault();
        toggleDock();
        return;
      }
      if (e.key === "v" || e.key === "V") {
        e.preventDefault();
        openFilm();
        return;
      }
      if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        goRandom();
        return;
      }
      if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        void shareCurrent();
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        const n = Number(e.key);
        if (n < PAGES.length) {
          e.preventDefault();
          go(n);
        }
        return;
      }
      if (
        el?.closest("button, a, input, textarea, select, [role='tab'], [contenteditable='true']") &&
        ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go((indexRef.current + 1) % PAGES.length);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go((indexRef.current - 1 + PAGES.length) % PAGES.length);
      } else if (e.key === "Home") {
        e.preventDefault();
        go(0);
      } else if (e.key === "End") {
        e.preventDefault();
        go(PAGES.length - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    go,
    goRandom,
    indexOpen,
    methodOpen,
    filmOpen,
    openIndex,
    openMethod,
    openFilm,
    shareCurrent,
    toggleDock,
  ]);

  const Page = PAGES[index];
  const plate = plateAt(index);

  return (
    <>
      <a
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus({ preventScroll: true });
          mainRef.current?.scrollIntoView({ block: "start" });
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-lg focus:bg-white focus:px-2 focus:py-2 focus:text-sm focus:font-semibold focus:text-black"
      >
        Skip to content
      </a>

      <main
        ref={mainRef}
        id="content"
        key={index}
        tabIndex={-1}
        inert={indexOpen || methodOpen || filmOpen || !!curtain}
        className="outline-none"
      >
        <PlateBoundary key={index} plate={plate} onIndex={openIndex}>
          <Suspense fallback={<PlateLoading plate={plate} />}>
            <Page />
          </Suspense>
        </PlateBoundary>
      </main>

      {/* Print-only closing brief: every downloaded PDF ends with the case, method and limits. */}
      <PrintBrief plate={plate} />

      <div
        ref={progressRef}
        aria-hidden
        className="screen-chrome pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left"
        style={{ background: plate.accent, transform: "scaleX(0)" }}
      />

      {!dockHidden && (
        <PlateDock
          inert={indexOpen || methodOpen || filmOpen || !!curtain}
          current={index}
          onPrev={() => go((indexRef.current - 1 + PAGES.length) % PAGES.length)}
          onNext={() => go((indexRef.current + 1) % PAGES.length)}
          onIndex={openIndex}
          onMethod={openMethod}
          onShare={() => void shareCurrent()}
          shareState={shareState}
          onPrint={() => window.print()}
          onVideo={openFilm}
          onHide={hideDock}
          onPreloadPlate={warmPlate}
          onPreloadChrome={warmChrome}
        />
      )}

      {dockHidden && (
        <button
          type="button"
          onClick={showDock}
          className="screen-chrome fixed bottom-4 right-4 z-50 inline-flex min-h-10 items-center gap-2 border px-2 font-mono text-sm uppercase tracking-[0.08em] transition-colors duration-300 ease-fluid hover:bg-[#15150F]/[0.06] active:translate-y-px focus-visible:outline-2"
          style={{
            background: "#F4EFE2",
            color: "#15150F",
            borderColor: "rgba(21,21,15,0.24)",
            boxShadow: "0 24px 48px -32px rgba(21,21,15,0.45)",
          }}
          aria-label="Show plate controls"
          aria-keyshortcuts="H"
          title="Show plate controls (H)"
        >
          <span>Show controls</span>
          <span style={{ color: "rgba(21,21,15,0.66)" }}>H</span>
        </button>
      )}

      {indexOpen && (
        <Suspense fallback={<SheetLoading label="Index of plates" />}>
          <PlateIndexLazy
            open={indexOpen}
            current={index}
            onClose={closeIndex}
            onPick={pick}
            onMethod={openMethod}
            onPreloadPlate={warmPlate}
            onRandom={goRandom}
            returnFocus={sheetTrigger}
          />
        </Suspense>
      )}

      {methodOpen && (
        <Suspense fallback={<SheetLoading label="Method & sources" />}>
          <PlateMethodLazy
            current={index}
            onClose={closeMethod}
            onIndex={openIndexFromMethod}
            onVideo={openFilm}
            returnFocus={sheetTrigger}
          />
        </Suspense>
      )}

      {filmOpen && (
        <Suspense fallback={<SheetLoading label="Plate film" />}>
          <PlateFilmLazy plate={plate} onClose={closeFilm} returnFocus={sheetTrigger} />
        </Suspense>
      )}

      {curtain && <PlateCurtain plate={curtain.plate} phase={curtain.phase} />}

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {`Plate ${String(index).padStart(2, "0")}, ${plate.name}. ${index + 1} of ${PLATES.length}.`}
      </div>
    </>
  );
}
