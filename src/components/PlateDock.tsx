import { useEffect, useRef, useState } from "react";
import { PLATES, plateAt, plateSlug } from "../lib/plates";
import { usage } from "../lib/data";
import { clockLabel } from "../lib/format";

const PAPER = "#F4EFE2";
const INK = "#15150F";
const RED = "#B53217";
const RULE = "rgba(21,21,15,0.22)";
const MUTED = "rgba(21,21,15,0.64)";
const FAINT = "rgba(21,21,15,0.12)";

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      aria-hidden
      style={{ transform: dir === "left" ? "none" : "rotate(180deg)" }}
    >
      <path
        d="M7.5 2 3.5 6l4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
      <path d="M1.5 1.5 8.5 8.5M8.5 1.5 1.5 8.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="square" />
    </svg>
  );
}

const linkClass =
  "font-mono text-sm uppercase tracking-[0.06em] underline decoration-transparent underline-offset-[3px] transition-colors duration-300 hover:decoration-current focus-visible:outline-2";

function Slash() {
  return (
    <span aria-hidden style={{ color: "rgba(21,21,15,0.22)" }}>
      /
    </span>
  );
}

export function PlateDock({
  current,
  onPrev,
  onNext,
  onIndex,
  onMethod,
  onShare,
  shareState = "idle",
  onPrint,
  onVideo,
  onHide,
  onPreloadPlate,
  onPreloadChrome,
  inert = false,
}: {
  current: number;
  onPrev: () => void;
  onNext: () => void;
  onIndex: () => void;
  onMethod: () => void;
  onShare?: () => void;
  shareState?: "idle" | "done" | "fail";
  onPrint?: () => void;
  onVideo?: () => void;
  onHide?: () => void;
  onPreloadPlate?: (n: number) => void;
  onPreloadChrome?: (kind: "index" | "method") => void;
  inert?: boolean;
}) {
  const plate = plateAt(current);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const prevPlate = (current - 1 + PLATES.length) % PLATES.length;
  const nextPlate = (current + 1) % PLATES.length;
  const shareText = shareState === "done" ? "Link copied" : shareState === "fail" ? "Copy failed" : "Share";
  const slug = plateSlug(plate);
  const pdfHref = `${import.meta.env.BASE_URL}downloads/${slug}.pdf`;

  /* Leave the page alone while reading; return the dock on any scroll up,
     near the top, near the end, or as soon as it receives focus. */
  useEffect(() => {
    let raf = 0;
    lastY.current = window.scrollY;

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        const dy = y - lastY.current;
        const atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 120;
        if (y < 180 || atEnd || dy < -8) setHidden(false);
        else if (dy > 8 && y > 320) setHidden(true);
        lastY.current = y;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <nav
      aria-label="Plate switcher"
      inert={inert || undefined}
      data-hidden={hidden ? "true" : "false"}
      onFocusCapture={() => setHidden(false)}
      className="plate-dock screen-chrome fixed bottom-4 left-4 right-4 z-50 border transition-[transform,opacity] duration-500 ease-fluid sm:left-auto sm:right-4 sm:w-[23rem]"
      style={{
        background: PAPER,
        color: INK,
        borderColor: RULE,
      }}
    >
      <div className="flex h-1" aria-hidden>
        {PLATES.map((p, i) => (
          <span
            key={p.key}
            className="flex-1"
            style={{
              background: i === current ? plate.accent : FAINT,
              borderRight: i < PLATES.length - 1 ? `2px solid ${PAPER}` : undefined,
            }}
          />
        ))}
      </div>

      <div className="p-4">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={onIndex}
            onMouseEnter={() => onPreloadChrome?.("index")}
            onFocus={() => onPreloadChrome?.("index")}
            className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-2 sm:gap-4"
            aria-label={`Open the index of plates. Current plate ${String(current).padStart(2, "0")}, ${plate.name}.`}
            aria-keyshortcuts="I"
            title="Index of plates (I)"
          >
            <span
              className="shrink-0 font-serif text-display leading-none tabular-nums tracking-[-0.04em]"
              style={{ color: RED }}
            >
              {String(current).padStart(2, "0")}
            </span>
            <span className="flex min-w-0 flex-col gap-2">
              <span className="truncate font-serif text-base font-semibold leading-none tracking-[-0.015em]">
                {plate.name}
              </span>
              <span className="truncate font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
                {plate.kicker}
              </span>
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              onMouseEnter={() => onPreloadPlate?.(prevPlate)}
              onFocus={() => onPreloadPlate?.(prevPlate)}
              className="grid size-10 place-items-center border transition-colors duration-300 ease-fluid hover:bg-[#15150F]/[0.06] active:translate-y-px focus-visible:outline-2"
              style={{ borderColor: RULE }}
              aria-label="Previous plate"
              aria-keyshortcuts="ArrowLeft"
              title="Previous plate (←)"
            >
              <Chevron dir="left" />
            </button>
            <button
              type="button"
              onClick={onNext}
              onMouseEnter={() => onPreloadPlate?.(nextPlate)}
              onFocus={() => onPreloadPlate?.(nextPlate)}
              className="grid size-10 place-items-center border transition-colors duration-300 ease-fluid hover:bg-[#15150F]/[0.06] active:translate-y-px focus-visible:outline-2"
              style={{ borderColor: RULE }}
              aria-label="Next plate"
              aria-keyshortcuts="ArrowRight"
              title="Next plate (→)"
            >
              <Chevron dir="right" />
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-col gap-2 border-t pt-2" style={{ borderColor: RULE }}>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-2">
            <button
              type="button"
              onClick={onIndex}
              onMouseEnter={() => onPreloadChrome?.("index")}
              onFocus={() => onPreloadChrome?.("index")}
              className={linkClass}
              aria-label="Index of plates"
              aria-keyshortcuts="I"
              style={{ color: MUTED }}
            >
              Index <span aria-hidden>↗</span>
            </button>
            <Slash />
            <button
              type="button"
              onClick={onMethod}
              onMouseEnter={() => onPreloadChrome?.("method")}
              onFocus={() => onPreloadChrome?.("method")}
              className={linkClass}
              aria-label="How this was counted: method and sources"
              aria-keyshortcuts="? M"
              style={{ color: MUTED }}
            >
              Method
            </button>
            <Slash />
            <button
              type="button"
              onClick={onShare}
              className={linkClass}
              aria-label={shareState === "done" ? "Plate link copied" : "Share this plate"}
              aria-keyshortcuts="S"
              style={{ color: shareState === "done" ? RED : MUTED }}
            >
              {shareText}
            </button>
            <Slash />
            <button
              type="button"
              onClick={onPrint}
              className={linkClass}
              aria-label="Print this plate"
              style={{ color: MUTED }}
            >
              Print
            </button>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-2">
            <a
              href={pdfHref}
              download={`usage-atlas-${slug}.pdf`}
              className={linkClass}
              aria-label={`Download the whole ${plate.name} page as PDF`}
              title={`Download the whole ${plate.name} page as PDF`}
              style={{ color: MUTED }}
            >
              Download page
            </a>
            <Slash />
            <button
              type="button"
              onClick={onVideo}
              className={linkClass}
              aria-label={`Export a video for ${plate.name}`}
              aria-keyshortcuts="V"
              title="Export a personalised video for this plate"
              style={{ color: MUTED }}
            >
              Export video
            </button>
          </div>

          <div className="flex items-baseline justify-between gap-4">
            <span
              className="whitespace-nowrap font-mono text-sm uppercase tracking-[0.08em]"
              style={{ color: MUTED }}
              title={`Ledger generated ${clockLabel(usage.generatedAt)} · ${PLATES.length} plates`}
            >
              Updated {clockLabel(usage.generatedAt)}
            </span>
            {onHide && (
              <button
                type="button"
                onClick={onHide}
                className="inline-flex items-center gap-2 font-mono text-sm uppercase tracking-[0.08em] underline decoration-transparent underline-offset-[3px] transition-colors duration-300 hover:decoration-current focus-visible:outline-2"
                style={{ color: MUTED }}
                aria-label="Hide plate controls"
                aria-keyshortcuts="H"
                title="Hide plate controls (H)"
              >
                Hide
                <CloseIcon />
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
