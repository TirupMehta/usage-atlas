import type { Plate } from "../lib/plates";
import { PLATES } from "../lib/plates";
import { usage } from "../lib/data";
import { money, numberWord } from "../lib/format";

export function PlateCurtain({ plate, phase }: { plate: Plate; phase: "in" | "out" }) {
  const accent = plate.accent;
  return (
    <div
      aria-hidden
      className={`plate-curtain screen-chrome fixed inset-0 z-[100] overflow-hidden ${phase === "in" ? "is-in" : "is-out"}`}
      style={{ background: plate.bg, color: plate.fg }}
    >
      <div
        className="absolute inset-x-0 top-0 h-[3px]"
        style={{ background: accent }}
      />
      <div className="curtain-inner relative mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col justify-between px-8 py-8 sm:px-8 sm:py-8">
        <div className="flex items-start justify-between gap-4 font-mono text-sm uppercase tracking-[0.12em]">
          <span>Usage atlas</span>
          <span style={{ color: accent }}>Plate {String(plate.key).padStart(2, "0")}</span>
        </div>

        <div className="pb-2">
          <div className="text-display font-serif font-normal tabular-nums tracking-[-0.05em]" style={{ color: accent }}>
            {String(plate.key).padStart(2, "0")}
          </div>
          <div className="mt-8 h-px w-full" style={{ background: plate.fg, opacity: 0.22 }} />
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <div>
              <div className="font-mono text-sm uppercase tracking-[0.12em]" style={{ color: accent }}>
                {plate.kicker}
              </div>
 <div className="mt-2 font-serif tracking-[-0.02em] text-display">{plate.name}</div>
            </div>
            <div className="font-mono text-sm uppercase leading-relaxed tracking-[0.08em]" style={{ color: plate.fg, opacity: 0.6 }}>
              {money(usage.totals.cost)} · {usage.totals.sessions} sessions
              <br />
              {usage.window.calendarDays} days · {numberWord(PLATES.length)} settings
            </div>
          </div>
        </div>

        <div className="flex items-end justify-between gap-4">
          <div className="font-mono text-sm uppercase tracking-[0.1em]" style={{ opacity: 0.5 }}>
            One ledger / {numberWord(PLATES.length)} plates
          </div>
          <div className="h-px flex-1" style={{ background: plate.fg, opacity: 0.14 }}>
            <div className="curtain-rule h-px" style={{ background: accent }} />
          </div>
          <div className="font-mono text-sm uppercase tracking-[0.1em]" style={{ opacity: 0.5 }}>
            {String(plate.key).padStart(2, "0")} / {String(PLATES.length - 1).padStart(2, "0")}
          </div>
        </div>
      </div>
    </div>
  );
}
