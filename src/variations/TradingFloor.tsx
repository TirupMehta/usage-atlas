import { useMemo } from "react";
import { usage, cumulative } from "../lib/data";
import { AreaChart } from "../components/Charts";
import { compact, money, monthLabel, pct, shortDate, clockLabel } from "../lib/format";

const BG = "#050505";
const AMBER = "#FFB020";
const GREEN = "#35D07F";
const DIM = "#8A8A8A";

export default function TradingFloor() {
  const cum = useMemo(() => cumulative(), []);

  const ticker = [
    `SPEND ${money(usage.totals.cost)}`,
    `TOKENS ${compact(usage.totals.tokens, 2)}`,
    `CACHE ${pct(usage.totals.cacheHit)}`,
    `SESSIONS ${usage.totals.sessions}`,
    `MODELS ${usage.totals.models}`,
    `PEAK ${money(usage.highlights.peakCost.cost)}`,
    `STREAK ${usage.highlights.currentStreak}D`,
    `MEDIAN ${money(usage.highlights.medianSession)}`,
  ];

  return (
    <div className="min-h-dvh overflow-x-clip pb-8" style={{ background: BG, color: "#E8E8E8", fontFamily: "var(--font-mono)" }}>
      {/* ticker */}
      <div className="sticky top-0 z-30 overflow-hidden border-b border-white/10" style={{ background: "#0A0A0A" }}>
        <div className="flex whitespace-nowrap pb-2 pt-2 text-sm uppercase tracking-[0.18em]">
          <div className="flex shrink-0 animate-[marquee_38s_linear_infinite] gap-8 pr-8">
            {[...ticker, ...ticker].map((t, i) => (
              <span key={i} className="flex items-center gap-2">
                <span style={{ color: AMBER }}>{t}</span>
                <span style={{ color: DIM }}>·</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-8 pt-8">
        {/* header */}
        <header className="flex flex-wrap items-end justify-between gap-2 border-b border-white/10 pb-2">
          <div>
            <div className="text-sm uppercase tracking-[0.3em]" style={{ color: DIM }}>
              Trading floor · usage
            </div>
 <h1 className="mt-2 text-base font-medium tracking-tight" style={{ color:"#FFFFFF" }}>
              Position report
            </h1>
          </div>
          <div className="flex w-full flex-wrap gap-x-4 gap-y-2 text-sm uppercase tracking-[0.18em] sm:w-auto sm:gap-x-8" style={{ color: DIM }}>
            <span>
              last print <span style={{ color: AMBER }}>{shortDate(usage.window.end)}</span>
            </span>
            <span>
              status <span style={{ color: GREEN }}>OPEN</span>
            </span>
            <span>
              window <span style={{ color: "#FFFFFF" }}>{usage.window.activeDays}D</span>
            </span>
          </div>
        </header>

        {/* ledger row */}
        <section className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { k: "Total / list + est.", v: money(usage.totals.cost), c: AMBER },
            { k: "Volume", v: compact(usage.totals.tokens, 2), c: AMBER },
            { k: "Output", v: compact(usage.totals.output, 2), c: GREEN },
            { k: "Cache hit", v: pct(usage.totals.cacheHit), c: AMBER },
          ].map((s) => (
            <div key={s.k} className="border border-white/10 p-2" style={{ background: "#0A0A0A" }}>
              <div className="text-sm uppercase tracking-[0.2em]" style={{ color: DIM }}>
                {s.k}
              </div>
 <div className="mt-2 text-base font-medium tabular-nums" style={{ color: s.c }}>
                {s.v}
              </div>
            </div>
          ))}
        </section>

        {/* chart + book */}
        <section className="mt-8 grid grid-cols-1 gap-2 lg:grid-cols-12">
          <div className="min-w-0 border border-white/10 p-2 lg:col-span-8" style={{ background: "#0A0A0A" }}>
            <div className="flex items-center justify-between">
              <span className="text-sm uppercase tracking-[0.24em]" style={{ color: DIM }}>
                Cumulative
              </span>
              <span className="text-sm uppercase tracking-[0.24em]" style={{ color: DIM }}>
                {usage.window.activeDays} days
              </span>
            </div>
            <div className="mt-2 text-white/70">
              <AreaChart data={cum.map((c) => ({ date: c.date, value: c.value }))} height={200} accent={AMBER} fillOpacity={0.16} yFormat={(n) => `$${Math.round(n)}`} tooltipFormat={(n) => money(n)} />
            </div>
          </div>

          <div className="min-w-0 border border-white/10 p-2 lg:col-span-4" style={{ background: "#0A0A0A" }}>
            <div className="text-sm uppercase tracking-[0.24em]" style={{ color: DIM }}>
              Book · agents
            </div>
            <div className="mt-2 space-y-2">
              {usage.agents.map((a) => (
                <div key={a.id} className="grid grid-cols-[1fr_72px_44px] items-center gap-2 text-sm">
                  <span className="truncate" style={{ color: "#FFFFFF" }}>
                    {a.label}
                  </span>
                  <span className="text-right tabular-nums" style={{ color: AMBER }}>
                    {money(a.cost)}
                  </span>
                  <span className="text-right tabular-nums" style={{ color: a.share > 0.5 ? GREEN : DIM }}>
                    {pct(a.share, 0)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-white/10 pt-2">
              <div className="text-sm uppercase tracking-[0.24em]" style={{ color: DIM }}>
                Top instruments
              </div>
              <div className="mt-2 space-y-2">
                {usage.models.slice(0, 5).map((m) => (
                  <div key={m.name} className="grid grid-cols-[1fr_60px] gap-2 text-sm">
                    <span className="truncate" style={{ color: DIM }}>
                      {m.name}
                    </span>
                    <span className="text-right tabular-nums" style={{ color: GREEN }}>
                      {m.cost > 0 ? money(m.cost) : "—"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* order book */}
        <section className="mt-8 grid grid-cols-1 gap-2 lg:grid-cols-12">
          <div className="min-w-0 border border-white/10 lg:col-span-7" style={{ background: "#0A0A0A" }}>
            <div className="flex items-center justify-between border-b border-white/10 px-2 py-2">
              <span className="text-sm uppercase tracking-[0.24em]" style={{ color: DIM }}>
                Order book · models
              </span>
              <span className="text-sm uppercase tracking-[0.24em]" style={{ color: DIM }}>
                {usage.totals.models} instruments
              </span>
            </div>
            <div
              className="grid grid-cols-[32px_1fr_64px] gap-x-2 px-2 py-2 text-sm uppercase tracking-[0.18em] sm:grid-cols-[36px_1fr_72px_80px_56px] sm:gap-x-2"
              style={{ color: DIM, borderBottom: "1px solid rgba(255,255,255,0.06)" }}
            >
              <span>#</span>
              <span>Instrument</span>
              <span className="text-right">Last</span>
              <span className="hidden text-right sm:block">Volume</span>
              <span className="hidden text-right sm:block">Days</span>
            </div>
            <div className="pane max-h-[436px] overflow-y-auto">
              {usage.models.map((m, i) => (
                <div
                  key={m.name}
                  className="grid grid-cols-[32px_1fr_64px] gap-x-2 px-2 py-2 text-sm transition-colors duration-300 hover:bg-white/[0.04] sm:grid-cols-[36px_1fr_72px_80px_56px] sm:gap-x-2"
                  style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}
                >
                  <span style={{ color: DIM }}>{String(i + 1).padStart(2, "0")}</span>
                  <span className="truncate" style={{ color: "#FFFFFF" }}>
                    {m.name}
                  </span>
                  <span className="text-right tabular-nums" style={{ color: m.cost > 0 ? AMBER : DIM }}>
                    {m.cost > 0 ? money(m.cost) : "—"}
                  </span>
                  <span className="hidden text-right tabular-nums sm:block" style={{ color: DIM }}>
                    {compact(m.tokens, 2)}
                  </span>
                  <span className="hidden text-right tabular-nums sm:block" style={{ color: DIM }}>
                    {m.days}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-2 lg:col-span-5">
            <div className="border border-white/10 p-2" style={{ background: "#0A0A0A" }}>
              <div className="text-sm uppercase tracking-[0.24em]" style={{ color: DIM }}>
                Monthly billed
              </div>
              <div className="mt-2 space-y-2">
                {usage.monthly.map((m) => (
                  <div key={m.period} className="flex items-center gap-2 text-sm">
                    <span className="w-10" style={{ color: DIM }}>
                      {monthLabel(m.period).slice(0, 3).toUpperCase()}
                    </span>
                    <div className="flex-1 h-2 relative" style={{ background: "rgba(255,255,255,0.04)" }}>
                      <div
                        className="absolute inset-y-0 left-0"
                        style={{
                          width: `${(m.cost / Math.max(...usage.monthly.map((x) => x.cost), 1)) * 100}%`,
                          background: m.cost > 0 ? AMBER : "transparent",
                        }}
                      />
                    </div>
                    <span className="w-16 text-right tabular-nums" style={{ color: m.cost > 0 ? "#FFFFFF" : DIM }}>
                      {m.cost > 0 ? money(m.cost) : "—"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-white/10 p-2" style={{ background: "#0A0A0A" }}>
              <div className="text-sm uppercase tracking-[0.24em]" style={{ color: DIM }}>
                Top sessions
              </div>
              <div className="mt-2 space-y-2">
                {usage.sessions.slice(0, 6).map((s, i) => (
                  <div key={s.id} className="grid grid-cols-[18px_1fr_64px] gap-2 text-sm">
                    <span style={{ color: DIM }}>{i + 1}</span>
                    <span className="truncate" style={{ color: "#FFFFFF" }}>
                      {s.shortId} <span style={{ color: DIM }}>· {s.agent}</span>
                    </span>
                    <span className="text-right tabular-nums" style={{ color: AMBER }}>
                      {money(s.cost)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 text-sm uppercase tracking-[0.2em]" style={{ color: DIM }}>
          <span>Marked to market {clockLabel(usage.generatedAt)}</span>
          <span className="hidden sm:inline">
            {usage.totals.unpricedCount} unpriced · $0 floor · est. labeled
          </span>
          <span style={{ color: AMBER }}>Page 07 · Trading floor</span>
        </footer>
      </div>

      <style>{`@keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }`}</style>
    </div>
  );
}
