import { usage } from "../lib/data";
import { compact, money, monthLabel, pct, clockLabel } from "../lib/format";

const PAPER = "#F7F3E8";
const BLUE = "#1B3FD8";
const PINK = "#A82D60";
const INK = "#1A1A1A";

const grain =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.35'/></svg>\")";

export default function Risograph() {
  const maxMonth = Math.max(...usage.monthly.map((m) => m.cost), 1);

  return (
    <div className="relative min-h-dvh overflow-x-clip pb-8" style={{ background: PAPER, color: INK, fontFamily: "var(--font-sans)" }}>
      {/* grain */}
      <div className="pointer-events-none fixed inset-0 z-0 mix-blend-multiply opacity-60" style={{ backgroundImage: grain, backgroundSize: "200px 200px" }} />

      <div className="relative z-10 mx-auto w-full max-w-[1240px] px-4 sm:px-8">
        {/* header */}
        <header className="pt-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="relative">
              <span className="text-sm font-bold uppercase tracking-[0.3em]" style={{ color: BLUE }}>
                Riso · 2 colour · 09
              </span>
              <h1
                className="mt-2 text-display font-bold leading-none tracking-[-0.04em]"
                style={{ color: BLUE, textShadow: `3px 2px 0 ${PINK}` }}
              >
                TOKENS
                <br />
                ALL THE WAY
                <br />
                DOWN
              </h1>
            </div>
            <div className="max-w-[26ch] text-sm leading-snug" style={{ color: INK, opacity: 0.78 }}>
              A two colour audit of a full agent ledger: {usage.agents.length} agents, {usage.totals.models} models, one operator. Overprint by design. Misregistration intended.
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-2 text-sm font-bold uppercase tracking-[0.22em]">
            <span className="px-2" style={{ background: BLUE, color: PAPER }}>
              Spend {money(usage.totals.cost)}
            </span>
            <span className="px-2" style={{ background: PINK, color: PAPER, transform: "rotate(-2deg)" }}>
              Tokens {compact(usage.totals.tokens, 2)}
            </span>
            <span className="px-2" style={{ border: `2px solid ${INK}` }}>
              {usage.window.activeDays} active days
            </span>
          </div>
        </header>

        {/* rotated band */}
        <section className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2">
          <div className="relative p-8" style={{ background: BLUE, color: PAPER, transform: "rotate(-1.2deg)" }}>
            <div className="text-sm font-bold uppercase tracking-[0.28em] opacity-80">Volume</div>
            <div className="mt-2 text-display font-bold leading-none tracking-[-0.05em] tabular-nums">
              {compact(usage.totals.tokens, 2)}
            </div>
            <p className="mt-2 max-w-[30ch] text-sm leading-snug opacity-90">
              Tokens through the window. {compact(usage.totals.cacheRead, 2)} served from cache. {compact(usage.totals.output, 2)} written
              back.
            </p>
          </div>
          <div className="relative p-8" style={{ background: PINK, color: PAPER, transform: "rotate(1.4deg)" }}>
            <div className="text-sm font-bold uppercase tracking-[0.28em] opacity-85">Expenditure</div>
            <div className="mt-2 text-display font-bold leading-none tracking-[-0.05em] tabular-nums">
              {money(usage.totals.cost)}
            </div>
            <p className="mt-2 max-w-[30ch] text-sm leading-snug opacity-90">
              {money(usage.totals.costPerActiveDay)} per active day (headline basis). {usage.totals.unpricedCount} models
              at $0 on the {money(usage.totals.listCost ?? usage.totals.cost)} list floor; ~
              {money(usage.totals.estimatedUnpricedCost ?? 0)} est. in headline.
            </p>
          </div>
        </section>

        {/* agents */}
        <section className="mt-8">
          <div className="text-sm font-bold uppercase tracking-[0.3em]" style={{ color: PINK }}>
            The cast
          </div>
          <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {usage.agents.map((a, i) => (
              <div
                key={a.id}
                className="border-4 p-4"
                style={{
                  borderColor: i % 2 === 0 ? BLUE : PINK,
                  background: PAPER,
                  transform: i % 2 === 0 ? "rotate(0.6deg)" : "rotate(-0.6deg)",
                }}
              >
                <div className="text-sm font-bold uppercase tracking-[0.24em]" style={{ color: i % 2 === 0 ? BLUE : PINK }}>
                  {a.label}
                </div>
 <div className="mt-2 text-base font-bold leading-none tracking-[-0.04em] tabular-nums" style={{ color: INK }}>
                  {money(a.cost)}
                </div>
                <div className="mt-2 text-sm leading-snug" style={{ color: INK, opacity: 0.75 }}>
                  {compact(a.tokens, 2)} tok · {pct(a.share, 0)} of spend
                </div>
                <div className="mt-2 h-2 w-full" style={{ background: "rgba(26,26,26,0.1)" }}>
                  <div
                    style={{
                      width: `${a.share * 100}%`,
                      height: "100%",
                      background: i % 2 === 0 ? BLUE : PINK,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* models + monthly */}
        <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="text-sm font-bold uppercase tracking-[0.3em]" style={{ color: BLUE }}>
              Instruments
            </div>
 <h2 className="mt-2 text-base font-bold leading-[0.95] tracking-[-0.03em]" style={{ color: INK, textShadow:`2px 1px 0 ${PINK}40` }}>
              Ranked by spend
            </h2>
            <ul className="mt-4 space-y-2">
              {usage.models.slice(0, 10).map((m, i) => (
                <li
                  key={m.name}
                  className="flex items-baseline justify-between gap-2 border-b-2 py-2"
                  style={{ borderColor: i % 2 === 0 ? BLUE : PINK }}
                >
                  <span className="flex items-baseline gap-2">
                    <span className="text-sm font-bold tabular-nums" style={{ color: i % 2 === 0 ? BLUE : PINK }}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="truncate text-sm font-medium">{m.name}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold tabular-nums" style={{ color: INK }}>
                    {m.cost > 0 ? money(m.cost) : "—"}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5">
            <div className="text-sm font-bold uppercase tracking-[0.3em]" style={{ color: PINK }}>
              By month
            </div>
            <div className="mt-4 space-y-2">
              {usage.monthly.map((m, i) => (
                <div key={m.period} className="flex items-center gap-2">
                  <span className="w-10 text-sm font-bold uppercase tracking-wider" style={{ color: INK, opacity: 0.75 }}>
                    {monthLabel(m.period).slice(0, 3)}
                  </span>
                  <div className="flex-1 h-3" style={{ background: "rgba(26,26,26,0.08)" }}>
                    <div
                      style={{
                        width: `${(m.cost / maxMonth) * 100}%`,
                        height: "100%",
                        background: i % 2 === 0 ? BLUE : PINK,
                      }}
                    />
                  </div>
                  <span className="w-14 text-right text-sm font-bold tabular-nums" style={{ color: INK }}>
                    {m.cost > 0 ? money(m.cost) : "—"}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-8 border-4 p-4" style={{ borderColor: BLUE, background: PAPER, transform: "rotate(1deg)" }}>
              <div className="text-sm font-bold uppercase tracking-[0.24em]" style={{ color: PINK }}>
                Cache · the trick
              </div>
              <div className="mt-2 text-display font-bold leading-none tracking-[-0.04em] tabular-nums" style={{ color: BLUE }}>
                {pct(usage.totals.cacheHit)}
              </div>
              <div className="mt-2 text-sm leading-snug" style={{ color: INK, opacity: 0.78 }}>
                Of all billed input came from cache. That is the whole reason {compact(usage.totals.tokens, 2)} tokens cost{" "}
                {money(usage.totals.cost)} and not a hundred times that.
              </div>
            </div>
          </div>
        </section>

        {/* heaviest */}
        <section className="mt-8">
          <div className="text-sm font-bold uppercase tracking-[0.3em]" style={{ color: BLUE }}>
            Heaviest sessions
          </div>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {usage.sessions.slice(0, 8).map((s, i) => (
              <div
                key={s.id}
                className="border-2 p-2"
                style={{
                  borderColor: INK,
                  background: PAPER,
                  transform: i % 3 === 0 ? "rotate(-0.8deg)" : i % 3 === 1 ? "rotate(0.5deg)" : "rotate(1deg)",
                }}
              >
                <div className="text-sm font-bold uppercase tracking-wider" style={{ color: i % 2 === 0 ? BLUE : PINK }}>
                  No. {i + 1}
                </div>
 <div className="mt-2 text-base font-bold tabular-nums" style={{ color: INK }}>
                  {money(s.cost)}
                </div>
                <div className="mt-2 truncate font-mono text-sm" style={{ color: INK, opacity: 0.75 }}>
                  {s.shortId} · {s.agent}
                </div>
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t-4 pt-2 text-sm font-bold uppercase tracking-[0.22em]" style={{ borderColor: INK }}>
          <span>Printed {clockLabel(usage.generatedAt)} · overprint on {PAPER}</span>
          <span style={{ color: PINK }}>Page 09 · Risograph</span>
        </footer>
      </div>
    </div>
  );
}
