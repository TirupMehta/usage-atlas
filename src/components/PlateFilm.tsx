import { useEffect, useRef, useState } from "react";
import type { Plate } from "../lib/plates";
import { FILM_DURATION, FILM_HEIGHT, FILM_WIDTH, recordPlateFilm, type FilmProgress, type FilmResult } from "../lib/video";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function sizeLabel(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function PlateFilm({
  plate,
  onClose,
  returnFocus,
}: {
  plate: Plate;
  onClose: () => void;
  returnFocus?: HTMLElement | null;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [status, setStatus] = useState<"preparing" | "recording" | "done" | "error">("preparing");
  const [progress, setProgress] = useState<FilmProgress>({ progress: 0, elapsedMs: 0, durationMs: FILM_DURATION });
  const [result, setResult] = useState<FilmResult | null>(null);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let alive = true;
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    setStatus("recording");
    setError("");
    recordPlateFilm(canvas, plate, {
      onProgress: (p) => {
        if (alive) setProgress(p);
      },
      shouldCancel: () => cancelled,
    })
      .then((res) => {
        if (!alive) return;
        downloadBlob(res.blob, res.filename);
        setResult(res);
        setProgress((p) => ({ ...p, progress: 1, elapsedMs: FILM_DURATION, durationMs: FILM_DURATION }));
        setStatus("done");
      })
      .catch((err: unknown) => {
        if (!alive || (err as Error)?.name === "AbortError") return;
        setError((err as Error)?.message || "The video could not be recorded.");
        setStatus("error");
      });
    return () => {
      alive = false;
      cancelled = true;
    };
  }, [plate]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const lastFocus =
      returnFocus && returnFocus.isConnected ? returnFocus : (document.activeElement as HTMLElement | null);
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'),
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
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
      lastFocus?.focus?.({ preventScroll: true });
    };
  }, [onClose, returnFocus]);

  const recording = status === "preparing" || status === "recording";
  const pctDone = Math.round(progress.progress * 100);
  const elapsed = Math.floor(progress.elapsedMs / 1000);
  const total = Math.round(progress.durationMs / 1000);

  return (
    <div
      className="screen-chrome fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="plate-film-title"
        aria-describedby="plate-film-intro"
        tabIndex={-1}
        className="w-full max-w-[760px] border p-4 shadow-2xl outline-none sm:p-8"
        style={{ background: "#F4EFE2", color: "#15150F", borderColor: "rgba(21,21,15,0.3)" }}
      >
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <div className="font-mono text-sm uppercase tracking-[0.12em]" style={{ color: "#B53217" }}>
              Plate film
            </div>
 <h2 id="plate-film-title" className="mt-2 font-serif text-base leading-tight tracking-[-0.02em]">
              {String(plate.key).padStart(2, "0")} — {plate.name}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="flex min-h-10 items-baseline gap-2 font-serif text-base leading-none underline decoration-transparent underline-offset-4 transition-colors duration-300 hover:decoration-current focus-visible:outline-2"
          >
            {recording ? "Cancel" : "Close"}
            <span className="font-mono text-sm tracking-normal" style={{ color: "rgba(21,21,15,0.65)" }}>
              esc
            </span>
          </button>
        </div>

        <p id="plate-film-intro" className="mt-2 max-w-[62ch] text-sm leading-relaxed" style={{ color: "rgba(21,21,15,0.68)" }}>
          A {total} second film in this plate’s palette and type: total (list floor + labeled estimate), tokens, the
          agents behind the work, efficiency, cadence and the record. It records live and saves automatically when
          finished.
        </p>

        <div className="mt-4 overflow-hidden border" style={{ borderColor: "rgba(21,21,15,0.25)", background: plate.bg }}>
          <canvas
            ref={canvasRef}
            width={FILM_WIDTH}
            height={FILM_HEIGHT}
            role="img"
            aria-label={`Live preview of the ${plate.name} plate film`}
            className="block aspect-video w-full"
          />
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <div
            className="h-1 w-full overflow-hidden"
            style={{ background: "rgba(21,21,15,0.12)" }}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pctDone}
            aria-label="Film recording progress"
          >
            <div
              className="h-full transition-transform duration-200 ease-linear"
              style={{ width: "100%", background: plate.accent, transform: `scaleX(${progress.progress})`, transformOrigin: "left" }}
            />
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 font-mono text-sm uppercase tracking-[0.08em]" style={{ color: "rgba(21,21,15,0.68)" }}>
            <span role="status" aria-live="polite">
              {status === "preparing" && "Preparing fonts…"}
              {status === "recording" && `Recording film · ${elapsed}s / ${total}s`}
              {status === "done" && result && `Saved ${result.filename} · ${sizeLabel(result.blob.size)}`}
              {status === "error" && "Export failed"}
            </span>
            <span className="tabular-nums">{status === "done" ? `${result?.ext.toUpperCase() ?? "VIDEO"} · ${pctDone}%` : `${pctDone}%`}</span>
          </div>
        </div>

        {status === "error" && (
          <p className="mt-2 border p-2 text-sm leading-relaxed" style={{ borderColor: "#B53217", color: "#B53217" }}>
            {error}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <span className="text-sm" style={{ color: "rgba(21,21,15,0.65)" }}>
            {status === "done"
              ? "The film downloaded to your browser. Keep this tab open if you want to save another copy."
              : status === "error"
                ? "Try a Chromium based browser with MediaRecorder support."
                : "Recording runs in real time; keep this tab visible until it finishes."}
          </span>
          <div className="flex flex-wrap items-center gap-4">
            {result && status === "done" && (
              <button
                type="button"
                onClick={() => downloadBlob(result.blob, result.filename)}
                className="inline-flex min-h-10 items-center border px-4 font-mono text-sm uppercase tracking-[0.08em] transition-colors duration-300 hover:bg-[#15150F]/[0.06] active:translate-y-px focus-visible:outline-2"
                style={{ borderColor: "rgba(21,21,15,0.3)" }}
              >
                Download again
              </button>
            )}
            {status !== "done" && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-10 items-center border px-4 font-mono text-sm uppercase tracking-[0.08em] transition-colors duration-300 hover:bg-[#15150F]/[0.06] active:translate-y-px focus-visible:outline-2"
                style={{ borderColor: "rgba(21,21,15,0.3)" }}
              >
                {recording ? "Cancel recording" : "Close"}
              </button>
            )}
            {status === "done" && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-10 items-center border px-4 font-mono text-sm uppercase tracking-[0.08em] transition-colors duration-300 hover:bg-[#15150F]/[0.06] active:translate-y-px focus-visible:outline-2"
                style={{ borderColor: "#15150F", background: "#15150F", color: "#F4EFE2" }}
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
