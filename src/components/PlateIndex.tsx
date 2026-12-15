import { useCallback, useEffect, useRef, useState } from "react";
import { PLATES, plateHref, plateSlug } from "../lib/plates";
import { usage } from "../lib/data";
import { capFirst, clockLabel, compact, money, numberWord } from "../lib/format";
import { PlateThumb } from "./PlateThumb";
import { LedgerCase } from "./LedgerBrief";

const PAPER = "#DCE2D6";
const INK = "#11160F";
const RED = "#B53217";
const MUTED = "rgba(17,22,15,0.66)";
const FAINT = "rgba(17,22,15,0.14)";
const RULE = "rgba(17,22,15,0.3)";

const grain =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.86' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.5'/></svg>\")";

type Props = {
  open: boolean;
  current: number;
  onClose: () => void;
  onPick: (n: number) => void;
  onMethod: () => void;
  onPreloadPlate?: (n: number) => void;
  onRandom?: () => void;
  /** Element to restore focus to when the sheet closes. */
  returnFocus?: HTMLElement | null;
};

export function PlateIndex({ open, current, onClose, onPick, onMethod, onPreloadPlate, onRandom, returnFocus }: Props) {
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);
  const [selected, setSelected] = useState(current);
  const [query, setQuery] = useState("");
  const selectedRef = useRef(selected);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const navigatingRef = useRef(false);

  const trimmed = query.trim().toLowerCase();
  const visible = trimmed
    ? PLATES.map((_, i) => i).filter((i) => {
        const p = PLATES[i];
        return (
          p.name.toLowerCase().includes(trimmed) ||
          p.kicker.toLowerCase().includes(trimmed) ||
          p.blurb.toLowerCase().includes(trimmed) ||
          plateSlug(p).includes(trimmed) ||
          String(i).padStart(2, "0") === trimmed
        );
      })
    : PLATES.map((_, i) => i);
  const visibleRef = useRef(visible);
  const queryRef = useRef(query);

  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    queryRef.current = query;
  }, [query]);

  /* Keep the preview on a plate that is still visible while filtering. */
  useEffect(() => {
    if (visible.length && !visible.includes(selectedRef.current)) {
      const next = visible.includes(current) ? current : visible[0];
      setSelected(next);
      selectedRef.current = next;
    }
  }, [visible, current]);

  const pick = useCallback(
    (n: number) => {
      navigatingRef.current = true;
      onPick(n);
    },
    [onPick],
  );

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    if (open) {
      navigatingRef.current = false;
      setMounted(true);
      setClosing(false);
      setSelected(current);
      selectedRef.current = current;
      setQuery("");
      return;
    }
    if (!mounted) return;
    setClosing(true);
    const t = window.setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, 220);
    return () => window.clearTimeout(t);
  }, [open, current, mounted]);

  useEffect(() => {
    if (!open) return;

    lastFocus.current =
      returnFocus && returnFocus.isConnected ? returnFocus : (document.activeElement as HTMLElement | null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const dialog = dialogRef.current;
    const sheet = sheetRef.current;
    dialog?.scrollTo({ top: 0 });
    const focusTimer = window.setTimeout(() => sheet?.focus({ preventScroll: true }), 40);

    const focusRow = (index: number) => {
      const row = rowRefs.current[index];
      row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: "nearest", inline: "nearest" });
    };

    const choose = (index: number) => {
      /* Navigate within the currently visible (filtered) plates. */
      const vis = visibleRef.current;
      if (!vis.length) return;
      const pos = vis.indexOf(index);
      const next = pos === -1 ? vis[0] : vis[(pos + vis.length) % vis.length];
      setSelected(next);
      selectedRef.current = next;
      focusRow(next);
      onPreloadPlate?.(next);
    };

    const step = (delta: number) => {
      const vis = visibleRef.current;
      if (!vis.length) return;
      const activeRow = rowRefs.current.indexOf(document.activeElement as HTMLAnchorElement);
      const from = activeRow !== -1 ? activeRow : selectedRef.current;
      const pos = vis.indexOf(from);
      const next = vis[(pos === -1 ? 0 : pos + delta + vis.length) % vis.length];
      choose(next);
    };

    const onKey = (e: KeyboardEvent) => {
      const inSearch =
        document.activeElement === searchRef.current ||
        (e.target as HTMLElement | null)?.tagName === "INPUT";
      /* Typing in the filter: letters and digits belong to the query.
         Escape first clears the filter, then closes (handled below). */
      if (inSearch) {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          setQuery((q) => {
            if (q) return "";
            return q;
          });
          if (!queryRef.current) onClose();
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          if (visibleRef.current.includes(selectedRef.current)) pick(selectedRef.current);
          return;
        }
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End" && e.key !== "Tab") {
          return;
        }
      }
      if (e.key === "Escape" || e.key === "i" || e.key === "I") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if ((e.key === "/" && !inSearch) || ((e.key === "f" || e.key === "F") && e.ctrlKey && !e.metaKey)) {
        e.preventDefault();
        e.stopPropagation();
        searchRef.current?.focus();
        searchRef.current?.select();
        return;
      }
      if ((e.key === "r" || e.key === "R") && !inSearch && onRandom) {
        e.preventDefault();
        e.stopPropagation();
        onRandom();
        return;
      }
      if (/^[0-9]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        const n = Number(e.key);
        if (n < PLATES.length) pick(n);
        return;
      }

      const next = e.key === "ArrowDown" || e.key === "ArrowRight";
      const prev = e.key === "ArrowUp" || e.key === "ArrowLeft";
      if (next || prev) {
        e.preventDefault();
        e.stopPropagation();
        step(next ? 1 : -1);
        return;
      }
      if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        e.stopPropagation();
        const vis = visibleRef.current;
        if (vis.length) choose(e.key === "Home" ? vis[0] : vis[vis.length - 1]);
        return;
      }

      if (e.key !== "Tab" || !sheet) return;
      const focusable = Array.from(
        sheet.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey, true);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
      if (!navigatingRef.current) lastFocus.current?.focus?.({ preventScroll: true });
    };
  }, [open, onClose, pick, onPreloadPlate, onRandom, returnFocus]);

  if (!open && !mounted) return null;

  const active = PLATES[selected];
  const year = new Date(usage.generatedAt).getFullYear();

  return (
    <div
      ref={dialogRef}
      className={`plate-index screen-chrome fixed inset-0 z-[80] overflow-y-auto overscroll-contain ${closing ? "is-closing" : ""}`}
      style={{ background: PAPER, color: INK }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="plate-index-title"
      aria-describedby="plate-index-intro"
      inert={closing || undefined}
    >
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-[0.04]"
        style={{ backgroundImage: grain, backgroundSize: "180px 180px" }}
      />

      <div
        ref={sheetRef}
        tabIndex={-1}
        className="plate-index-sheet relative mx-auto min-h-dvh w-full max-w-[1480px] px-4 pb-8 pt-8 outline-none sm:px-8 sm:pt-8"
      >
        <header
          className="sticky top-0 z-20 -mx-4 flex items-center justify-between gap-4 border-b-2 bg-[#DCE2D6] px-4 pb-4 pt-2 sm:-mx-8 sm:px-8"
          style={{ borderColor: INK }}
        >
          <div className="flex items-center gap-2">
            <div
 className="grid size-10 place-items-center font-serif text-base leading-none"
              style={{ background: INK, color: PAPER }}
            >
              A
            </div>
            <div>
 <div className="font-serif text-base leading-none tracking-[-0.02em]">Usage Atlas</div>
              <div className="mt-2 font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
                Index of plates · {year}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-keyshortcuts="Escape I"
            className="flex min-h-10 items-baseline gap-2 font-serif text-base leading-none underline decoration-transparent underline-offset-4 transition-colors duration-300 ease-fluid hover:decoration-current active:translate-y-px focus-visible:outline-2"
          >
            Close
            <span className="font-mono text-sm tracking-normal no-underline" style={{ color: MUTED }}>
              esc
            </span>
          </button>
        </header>

        <section className="relative flex flex-col gap-8 py-8 lg:grid lg:grid-cols-12 lg:gap-x-8">
          <div className="lg:col-span-8">
            <h1
              id="plate-index-title"
              className="max-w-[13ch] font-serif text-display leading-none tracking-[-0.04em]"
            >
              {capFirst(numberWord(PLATES.length))} readings
              <br />
              of one ledger.
            </h1>
          </div>
          <div className="flex flex-col justify-end lg:col-span-4">
            <p
              id="plate-index-intro"
              className="max-w-[38ch] font-serif text-base leading-[1.45]"
              style={{ color: MUTED, textWrap: "pretty" }}
            >
              <span className="hidden sm:inline">
                One audited ccusage ledger, set ten ways: the efficiency, range and cadence behind {usage.agents.length}{" "}
                agent CLIs, {usage.totals.models} models and {usage.totals.sessions} sessions. Use the arrow keys or
                hover to preview a plate, then open one to read the whole document.
              </span>
              <span className="sm:hidden">
                One audited ccusage ledger, set ten ways — the efficiency and cadence behind {usage.agents.length} agent
                CLIs, {usage.totals.models} models and {usage.totals.sessions} sessions. Tap a plate to read the whole
                document.
              </span>
            </p>
          </div>
          <div
            className="flex w-full flex-wrap items-baseline gap-x-2 gap-y-2 border-t pt-4 font-mono text-sm lg:col-span-12"
            style={{ borderColor: RULE, color: MUTED }}
          >
            {[
              `${usage.window.calendarDays} days`,
              `${money(usage.totals.cost)} (${money(usage.totals.listCost ?? usage.totals.cost)} list floor + ~${money(usage.totals.estimatedUnpricedCost ?? 0)} labeled est.)`,
              `${compact(usage.totals.tokens, 2)} tokens`,
              `${usage.totals.sessions} sessions`,
              `${usage.totals.models} models`,
            ].map((item, i) => (
              <span key={item} className="inline-flex items-baseline gap-2">
                {i > 0 && <span aria-hidden>·</span>}
                <span>{item}</span>
              </span>
            ))}
          </div>
        </section>

        <div className="relative mb-8">
          <LedgerCase onMethod={onMethod} />
        </div>

        <div className="relative mt-8 grid gap-x-8 gap-y-8 lg:grid-cols-12">
          <nav aria-label="Plates" className="lg:col-span-6">
            <div className="flex items-baseline justify-between pb-2">
              <h2 className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
                The plates
              </h2>
              <span className="font-mono text-sm tabular-nums" style={{ color: MUTED }} aria-hidden>
                {visible.length} shown
              </span>
            </div>

            <div className="mb-4 flex items-baseline gap-2 border-b pb-2" style={{ borderColor: RULE }}>
              <label htmlFor="plate-filter" className="sr-only">
                Filter plates by name, kind, or number
              </label>
              <span aria-hidden className="font-mono text-sm" style={{ color: RED }}>
                /
              </span>
              <input
                ref={searchRef}
                id="plate-filter"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={capFirst(numberWord(PLATES.length)) + " plates — filter by name, kind, or number"}
                aria-describedby="plate-filter-count"
                autoComplete="off"
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent font-serif text-base leading-tight outline-none placeholder:text-[rgba(17,22,15,0.45)] focus-visible:outline-2"
                style={{ color: INK, caretColor: RED }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    searchRef.current?.focus();
                  }}
                  className="shrink-0 font-mono text-sm uppercase tracking-[0.08em] underline decoration-[rgba(17,22,15,0.35)] underline-offset-4 transition-colors duration-300 hover:decoration-[#B53217] focus-visible:outline-2"
                  style={{ color: MUTED }}
                >
                  Clear
                </button>
              )}
            </div>
            <p id="plate-filter-count" className="sr-only" role="status" aria-live="polite">
              {visible.length} of {PLATES.length} plates shown
              {trimmed ? ` for “${query.trim()}”` : ""}
            </p>

            <div id="plate-list" className="border-t" style={{ borderColor: RULE }}>
              {visible.length === 0 && (
                <div className="flex flex-col items-start gap-2 border-b py-8" style={{ borderColor: FAINT }}>
 <p className="font-serif text-base leading-snug">
                    No plate answers to “{query.trim()}”.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      searchRef.current?.focus();
                    }}
                    className="font-mono text-sm uppercase tracking-[0.08em] underline decoration-[rgba(17,22,15,0.35)] underline-offset-4 transition-colors duration-300 hover:decoration-[#B53217] focus-visible:outline-2"
                    style={{ color: MUTED }}
                  >
                    Show all {PLATES.length} plates
                  </button>
                </div>
              )}
              {visible.map((i) => {
                const p = PLATES[i];
                const isCurrent = i === current;
                const isSelected = i === selected;
                return (
                  <a
                    key={p.key}
                    ref={(el) => {
                      rowRefs.current[i] = el;
                    }}
                    href={plateHref(i)}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                      e.preventDefault();
                      pick(i);
                    }}
                    onMouseEnter={() => {
                      setSelected(i);
                      selectedRef.current = i;
                      onPreloadPlate?.(i);
                    }}
                    onFocus={() => {
                      setSelected(i);
                      selectedRef.current = i;
                      onPreloadPlate?.(i);
                    }}
                    aria-current={isCurrent ? "page" : undefined}
                    aria-keyshortcuts="ArrowDown ArrowRight ArrowUp ArrowLeft Home End Enter"
                    className="plate-row group relative grid min-h-16 grid-cols-[40px_1fr_80px] items-center gap-2 border-b py-2 pl-2 pr-2 transition-[background-color,color,border-color,transform] duration-300 ease-fluid hover:bg-[rgba(17,22,15,0.09)] active:scale-[0.995] sm:min-h-16 sm:grid-cols-[48px_1fr_auto] sm:gap-4 sm:pl-2"
                    style={{
                      borderColor: isSelected ? RED : FAINT,
                      background: isCurrent ? INK : isSelected ? "rgba(17,22,15,0.07)" : "transparent",
                      color: isCurrent ? PAPER : INK,
                    }}
                  >
                    <span
                      className="font-mono text-sm tabular-nums"
                      style={{ color: isCurrent ? "rgba(220,226,214,0.72)" : MUTED }}
                    >
                      {String(i).padStart(2, "0")}
                    </span>
 <span className="font-serif text-base leading-none tracking-[-0.02em] transition-transform duration-300 ease-fluid group-hover:translate-x-1">
                      {p.name}
                    </span>
                    <span
                      className="hidden items-center justify-end gap-2 font-mono text-sm uppercase tracking-[0.08em] sm:flex"
                      style={{ color: isCurrent ? "rgba(220,226,214,0.76)" : MUTED }}
                    >
                      {p.kicker}
                    </span>
                    <span
                      className="aspect-[16/10] w-20 overflow-hidden border sm:hidden"
                      style={{ borderColor: isCurrent ? "rgba(220,226,214,0.28)" : FAINT }}
                    >
                      <PlateThumb plate={p} />
                    </span>
                  </a>
                );
              })}
            </div>
          </nav>

          <article
            aria-hidden={visible.length === 0 || undefined}
            className={`hidden lg:col-span-6 lg:sticky lg:top-8 lg:self-start ${visible.length === 0 ? "lg:hidden" : "lg:block"}`}
          >
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
                Plate {String(selected).padStart(2, "0")} · {PLATES.length} total
              </span>
              {selected === current && (
                <span className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: RED }}>
                  On view
                </span>
              )}
            </div>

            <a
              href={plateHref(selected)}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                pick(selected);
              }}
              onMouseEnter={() => onPreloadPlate?.(selected)}
              onFocus={() => onPreloadPlate?.(selected)}
              className="mt-2 block"
              aria-label={`Open plate ${String(selected).padStart(2, "0")}, ${active.name}`}
            >
              <div
                key={selected}
                className="plate-preview-art border p-2"
                style={{
                  borderColor: "rgba(17,22,15,0.72)",
                  background: "rgba(255,255,255,0.18)",
                }}
              >
                <div className="aspect-[16/10] overflow-hidden border" style={{ borderColor: FAINT }}>
                  <PlateThumb plate={active} />
                </div>
              </div>

              <div
                className="mt-4 flex items-baseline justify-between gap-4 border-b pb-2"
                style={{ borderColor: INK }}
              >
                <h2 className="font-serif text-display leading-none tracking-[-0.03em]">{active.name}</h2>
              </div>
            </a>

            <p className="mt-4 max-w-[58ch] font-serif text-base leading-[1.5]" style={{ color: MUTED, textWrap: "pretty" }}>
              {active.blurb}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="flex gap-2" aria-hidden>
                  {[active.bg, active.fg, active.accent].map((c, i) => (
                    <span
                      key={`${c}-${i}`}
                      className="block size-3 border"
                      style={{ background: c, borderColor: FAINT }}
                    />
                  ))}
                </span>
                <span className="font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
                  {active.kicker}
                </span>
              </div>

              <a
                href={plateHref(selected)}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  pick(selected);
                }}
                onMouseEnter={() => onPreloadPlate?.(selected)}
                onFocus={() => onPreloadPlate?.(selected)}
                className="group inline-flex items-baseline gap-2 font-serif text-base leading-none underline decoration-[rgba(17,22,15,0.35)] underline-offset-4 transition-colors duration-300 hover:decoration-[#B53217]"
              >
                Open plate
                <span
                  aria-hidden
                  className="font-mono text-sm transition-transform duration-300 ease-fluid group-hover:translate-x-1"
                >
                  →
                </span>
              </a>
            </div>
          </article>
        </div>

        <footer
          className="relative mt-8 flex flex-wrap items-end justify-between gap-8 border-t pt-4"
          style={{ borderColor: RULE }}
        >
          <div className="font-mono text-sm leading-relaxed" style={{ color: MUTED }}>
            Source: npx ccusage daily monthly weekly session blocks --json
            <br />
            Generated {clockLabel(usage.generatedAt)} · {money(usage.totals.listCost ?? usage.totals.cost)} list floor ·
            headline adds labeled ~{money(usage.totals.estimatedUnpricedCost ?? 0)} est.
          </div>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2 font-mono text-sm" style={{ color: MUTED }}>
            <button
              type="button"
              onClick={onMethod}
              className="underline decoration-[rgba(17,22,15,0.35)] underline-offset-4 transition-colors duration-300 hover:decoration-[#B53217]"
              style={{ color: INK }}
            >
              Method & sources
            </button>
            {onRandom && (
              <button
                type="button"
                onClick={onRandom}
                aria-keyshortcuts="R"
                className="underline decoration-[rgba(17,22,15,0.35)] underline-offset-4 transition-colors duration-300 hover:decoration-[#B53217] focus-visible:outline-2"
                style={{ color: INK }}
              >
                Random plate
              </button>
            )}
            <span className="hidden sm:inline">
              <b className="font-normal" style={{ color: INK }}>
                ↑↓
              </b>{" "}
              preview
            </span>
            <span className="hidden sm:inline">
              <b className="font-normal" style={{ color: INK }}>
                ↵
              </b>{" "}
              open
            </span>
            <span className="hidden sm:inline">
              <b className="font-normal" style={{ color: INK }}>
                0–9
              </b>{" "}
              jump
            </span>
            <span className="hidden sm:inline">
              <b className="font-normal" style={{ color: INK }}>
                /
              </b>{" "}
              filter
            </span>
            <span className="hidden sm:inline">
              <b className="font-normal" style={{ color: INK }}>
                esc
              </b>{" "}
              close
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
