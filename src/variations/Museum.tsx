import { usage } from "../lib/data";
import { Heatmap } from "../components/Charts";
import { useMediaQuery } from "../lib/hooks";
import { compact, money, pct, clockLabel, numberWord, capFirst } from "../lib/format";

const BONE = "#FBFBF9";
const INK = "#1A1A1A";
const STONE = "#6F6A60";

function Plate({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="py-8 sm:py-8">
      <div className="mb-8 flex items-baseline gap-4">
        <span className="text-sm font-medium uppercase tracking-[0.32em]" style={{ color: STONE }}>
          Plate {n}
        </span>
        <span className="h-px flex-1" style={{ background: "rgba(26,26,26,0.12)" }} />
        <span className="text-sm font-medium uppercase tracking-[0.32em]" style={{ color: STONE }}>
          {title}
        </span>
      </div>
      {children}
    </section>
  );
}

export default function Museum() {
  const isCompact = useMediaQuery("(max-width: 640px)");
  return (
    <div className="min-h-dvh pb-8" style={{ background: BONE, color: INK }}>
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-8">
        <header className="pt-8">
          <div className="text-sm font-medium uppercase tracking-[0.4em]" style={{ color: STONE }}>
            Usage atlas · exhibition
          </div>
          <h1 className="mt-8 max-w-[18ch] text-display font-light leading-[1.05] tracking-[-0.025em]" style={{ textWrap: "balance" }}>
            A practice, measured.
          </h1>
          <p className="mt-8 max-w-[46ch] text-sm leading-relaxed" style={{ color: "rgba(26,26,26,0.72)" }}>
            {usage.totals.sessions} sessions. {usage.totals.models} models. {capFirst(numberWord(usage.agents.length))} agents. Priced at public rates and totalled
            without rounding.
          </p>
        </header>

        <div className="mt-8 h-px" style={{ background: "rgba(26,26,26,0.12)" }} />

        {/* hero specimen */}
        <Plate n="01" title="Expenditure">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="text-sm font-medium uppercase tracking-[0.32em]" style={{ color: STONE }}>
                Plate 01 · total spend
              </div>
              <div className="mt-8 text-display font-light leading-none tracking-[-0.04em] tabular-nums">
                {money(usage.totals.cost)}
              </div>
              <div className="mt-4 max-w-[40ch] text-sm leading-relaxed" style={{ color: "rgba(26,26,26,0.72)" }}>
                {usage.window.activeDays} active days. {money(usage.totals.costPerActiveDay)} per active day (headline
                basis). {usage.totals.unpricedCount} models carry no published rate: $0 on the{" "}
                {money(usage.totals.listCost ?? usage.totals.cost)} list floor, ~
                {money(usage.totals.estimatedUnpricedCost ?? 0)} est. in the headline.
              </div>
            </div>
            <div className="flex items-end lg:col-span-5">
              <div className="w-full space-y-8">
                {[
                  ["Tokens", compact(usage.totals.tokens, 2)],
                  ["Output", compact(usage.totals.output, 2)],
                  ["Cache hit", pct(usage.totals.cacheHit)],
                  ["Peak day", money(usage.highlights.peakCost.cost)],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between border-b pb-2" style={{ borderColor: "rgba(26,26,26,0.12)" }}>
                    <span className="text-sm font-medium uppercase tracking-[0.3em]" style={{ color: STONE }}>
                      {k}
                    </span>
 <span className="text-base font-light tabular-nums">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Plate>

        <Plate n="02" title="Volume">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="text-sm font-medium uppercase tracking-[0.32em]" style={{ color: STONE }}>
                Plate 02 · token composition
              </div>
              <div className="mt-8 text-display font-light leading-none tracking-[-0.04em] tabular-nums">
                {compact(usage.totals.tokens, 2)}
              </div>
              <div className="mt-4 text-sm leading-relaxed" style={{ color: "rgba(26,26,26,0.72)" }}>
                Tokens processed. {compact(usage.totals.cacheRead, 2)} were served from cache.
              </div>
            </div>
            <div className="lg:col-span-7">
              <div className="space-y-8 pt-4">
                {[
                  { label: "Cache read", value: usage.totals.cacheRead, color: "#1A1A1A" },
                  { label: "Input", value: usage.totals.input, color: STONE },
                  { label: "Output", value: usage.totals.output, color: "#5C5C5C" },
                  { label: "Cache write", value: usage.totals.cacheCreation, color: "#A8A29A" },
                ].map((m) => (
                  <div key={m.label}>
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm uppercase tracking-[0.2em]" style={{ color: STONE }}>
                        {m.label}
                      </span>
                      <span className="font-mono text-sm tabular-nums">{pct(m.value / usage.totals.billedTokens)}</span>
                    </div>
                    <div className="mt-2 h-px w-full" style={{ background: "rgba(26,26,26,0.08)" }}>
                      <div style={{ width: `${(m.value / usage.totals.billedTokens) * 100}%`, height: 2, background: m.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Plate>

        <Plate n="03" title="Models">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="text-sm font-medium uppercase tracking-[0.32em]" style={{ color: STONE }}>
                Plate 03 · leaderboard
              </div>
              <div className="mt-8 text-display font-light leading-none tracking-[-0.04em] tabular-nums">
                {usage.totals.models}
              </div>
              <div className="mt-2 text-sm leading-relaxed" style={{ color: "rgba(26,26,26,0.72)" }}>
                Models observed. The top eight account for the bulk of spend.
              </div>
            </div>
            <div className="lg:col-span-8">
              <ul className="border-t" style={{ borderColor: "rgba(26,26,26,0.12)" }}>
                {usage.models.slice(0, 8).map((m, i) => (
                  <li key={m.name} className="grid grid-cols-[36px_1fr_100px_40px] items-baseline gap-2 border-b py-2" style={{ borderColor: "rgba(26,26,26,0.08)" }}>
                    <span className="font-mono text-sm tabular-nums" style={{ color: STONE }}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="truncate text-sm">{m.name}</span>
                    <span className="text-right text-sm font-medium tabular-nums">{m.cost > 0 ? money(m.cost) : "—"}</span>
                    <span className="text-right font-mono text-sm tabular-nums" style={{ color: STONE }}>
                      {m.days}d
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Plate>

        <Plate n="04" title="Activity">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="text-sm font-medium uppercase tracking-[0.32em]" style={{ color: STONE }}>
                Plate 04 · daily cadence
              </div>
              <div className="mt-8 text-display font-light leading-none tracking-[-0.04em] tabular-nums">
                {usage.highlights.bestStreak}
              </div>
              <div className="mt-2 text-sm leading-relaxed" style={{ color: "rgba(26,26,26,0.72)" }}>
                Consecutive active days at the longest. {usage.highlights.currentStreak} days currently.
              </div>
            </div>
            <div className="lg:col-span-8">
              <div className="mt-4">
                <Heatmap
                  daily={usage.daily}
                  colors={["#F0F0EB", "#D9D7CE", "#B8B4A8", "#8A8578", "#1A1A1A"]}
                  cell={isCompact ? 9 : 13}
                  rounded={1}
                />
              </div>
            </div>
          </div>
        </Plate>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm uppercase tracking-[0.3em]" style={{ borderColor: "rgba(26,26,26,0.12)", color: STONE }}>
          <span>Exhibition closes {clockLabel(usage.generatedAt)}</span>
          <span>Page 06 · Museum</span>
        </footer>
      </div>
    </div>
  );
}

