import { usage } from "../lib/data";
import { compact, money, monthLabel, pct, longDate, clockLabel, numberWord, capFirst } from "../lib/format";

const INK = "#12100C";
const PAPER = "#F2F1EC";
const SERIF = "var(--font-serif)";

function Rule({ weight = 1 }: { weight?: number }) {
  return <div style={{ height: weight, background: INK }} />;
}

function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-sm font-bold uppercase tracking-[0.26em]" style={{ color: INK }}>
      {children}
    </div>
  );
}

export default function Broadsheet() {
  const maxMonth = Math.max(...usage.monthly.map((m) => m.cost), 1);
  const latestMonth = usage.monthly[usage.monthly.length - 1];
  const previousMonth = usage.monthly[usage.monthly.length - 2];
  const monthTrend = latestMonth.cost >= previousMonth.cost ? "rose" : "fell";
  const agentWord = numberWord(usage.agents.length);
  const year = new Date(`${usage.window.end}T00:00:00Z`).getUTCFullYear();

  return (
    <div className="min-h-dvh pb-8" style={{ background: PAPER, color: INK, fontFamily: SERIF }}>
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-8">
        {/* ear line */}
        <div className="flex items-center justify-between pt-4 text-sm font-bold uppercase tracking-[0.2em]">
          <span>Late edition</span>
          <span className="hidden sm:block">All figures in United States dollars</span>
          <span>Est. {year}</span>
        </div>

        <div className="mt-2">
          <Rule weight={3} />
        </div>

        {/* masthead */}
        <header className="py-4 text-center">
          <h1
            className="font-bold uppercase leading-none text-display tracking-[-0.04em]"
          >
            The Token Times
          </h1>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm font-bold uppercase tracking-[0.18em]">
            <span>Vol. I · No. {usage.window.calendarDays}</span>
            <span aria-hidden className="hidden opacity-40 sm:inline">|</span>
            <span>{longDate(usage.window.end)}</span>
            <span aria-hidden className="hidden opacity-40 sm:inline">|</span>
            <span>Price: {money(usage.totals.cost)}</span>
          </div>
        </header>

        <Rule weight={3} />

        {/* dateline strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-sm font-bold uppercase tracking-[0.2em]" style={{ borderColor: "rgba(18,16,12,0.25)" }}>
          <span>An audit of machine labour</span>
          <span className="opacity-60">{capFirst(numberWord(usage.agents.length))} agents · {usage.totals.models} models · {usage.totals.sessions} sessions</span>
        </div>

        {/* lead */}
        <section className="grid grid-cols-1 gap-x-8 gap-y-8 py-8 lg:grid-cols-12">
          <article className="lg:col-span-8">
            <Kicker>Lead</Kicker>
 <h2 className="mt-2 max-w-[24ch] font-bold leading-[1.02] tracking-[-0.02em] text-display" style={{ textWrap:"balance" }}>
              What the agents produced, and what it cost
            </h2>

            <div className="mt-4 flex items-baseline gap-4 border-y py-2" style={{ borderColor: "rgba(18,16,12,0.3)" }}>
              <span className="text-display font-bold tabular-nums">{money(usage.totals.cost)}</span>
              <span className="text-sm leading-tight opacity-60">
                total spend
                <br />
                {usage.window.activeDays} active days
              </span>
            </div>

            <div className="mt-4 columns-1 gap-8 sm:columns-2">
              <p className="text-sm leading-[1.65]" style={{ textAlign: "justify" }}>
                <span className="text-display float-left mr-2 mt-2 font-bold">
                  {agentWord[0]}
                </span>{agentWord.slice(1)} command line agents ran across {usage.window.calendarDays} calendar days and produced{" "}
                {compact(usage.totals.tokens, 2)} tokens. The volume is dominated by cache reads, which account for{" "}
                {pct(usage.totals.cacheHit)} of everything billed. Fresh input, the tokens a model actually reads for the
                first time, came to {compact(usage.totals.input, 1)}.
              </p>
              <p className="mt-2 text-sm leading-[1.6]" style={{ textAlign: "justify" }}>
                Output, the text the agents wrote back, came to {compact(usage.totals.output, 2)} tokens — a small share
                by volume, yet the most expensive token class per unit. That asymmetry is why a figure in the billions
                resolves to hundreds of dollars, not tens of thousands.
              </p>
              <p className="mt-2 text-sm leading-[1.6]" style={{ textAlign: "justify" }}>
                The busiest single day was {longDate(usage.highlights.peakCost.date)}, at{" "}
                {money(usage.highlights.peakCost.cost)}. The longest unbroken run of work reached{" "}
                {usage.highlights.bestStreak} days. {usage.totals.unpricedCount} of the {usage.totals.models} models carry
                no published rate: they count as $0 on the {money(usage.totals.listCost ?? usage.totals.cost)} list
                floor, while the headline adds a labeled ~{money(usage.totals.estimatedUnpricedCost ?? 0)} estimate.
              </p>
            </div>
          </article>

          {/* sidebar */}
          <aside className="lg:col-span-4">
            <div className="border-t-4 border-b-2 py-2" style={{ borderColor: INK }}>
              <Kicker>By the numbers</Kicker>
              <dl className="mt-2 space-y-2">
                {[
                  ["Tokens", compact(usage.totals.tokens, 2)],
                  ["Output", compact(usage.totals.output, 2)],
                  ["Cache reads", compact(usage.totals.cacheRead, 2)],
                  ["Sessions", String(usage.totals.sessions)],
                  ["List floor", money(usage.totals.listCost ?? usage.totals.cost)],
                  ["Unpriced est.", `~${money(usage.totals.estimatedUnpricedCost ?? 0)}`],
                  ["Per active day", money(usage.totals.costPerActiveDay)],
                  ["Per million", `$${usage.totals.costPerMillion.toFixed(2)}`],
                  ["Median session", money(usage.highlights.medianSession)],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-2 border-b border-dotted pb-2" style={{ borderColor: "rgba(18,16,12,0.3)" }}>
                    <dt className="text-sm uppercase tracking-wide opacity-65">{k}</dt>
                    <dd className="text-sm font-bold tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-8 border-2 p-2" style={{ borderColor: INK }}>
              <Kicker>Weather</Kicker>
              <div className="mt-2 text-sm leading-[1.6]" style={{ textAlign: "justify" }}>
                Spend {monthTrend} from {monthLabel(previousMonth.period)} to {monthLabel(latestMonth.period)}, reaching{" "}
                {money(latestMonth.cost)} across {latestMonth.models.length} models. The busiest day was{" "}
                {longDate(usage.highlights.peakCost.date)} at {money(usage.highlights.peakCost.cost)}.
              </div>
            </div>
          </aside>
        </section>

        <Rule weight={2} />

        {/* three column body */}
        <section className="grid grid-cols-1 gap-x-8 gap-y-8 py-8 lg:grid-cols-12">
          <div className="lg:col-span-5 lg:border-r lg:pr-8" style={{ borderColor: "rgba(18,16,12,0.25)" }}>
            <Kicker>The register</Kicker>
 <h3 className="mt-2 text-base font-bold tracking-tight">Models, ranked by what they cost</h3>
            <table className="mt-2 w-full border-collapse text-sm">
              <thead>
                <tr className="border-b-2 text-left" style={{ borderColor: INK }}>
                  <th className="w-6 py-2 font-bold uppercase tracking-wider">#</th>
                  <th className="py-2 font-bold uppercase tracking-wider">Model</th>
                  <th className="py-2 pl-4 text-right font-bold uppercase tracking-wider">Cost</th>
                  <th className="hidden py-2 pl-4 text-right font-bold uppercase tracking-wider sm:table-cell">Tokens</th>
                </tr>
              </thead>
              <tbody>
                {usage.models.slice(0, 14).map((m, i) => (
                  <tr key={m.name} className="border-b border-dotted" style={{ borderColor: "rgba(18,16,12,0.28)" }}>
                    <td className="py-2 tabular-nums opacity-65">{i + 1}</td>
                    <td className="py-2 pr-2">
                      <span className="leading-tight">{m.name}</span>
                      {m.unpriced && <span className="ml-2 text-sm uppercase tracking-wider opacity-65">unpriced</span>}
                    </td>
                    <td className="py-2 pl-4 text-right font-bold tabular-nums">{m.cost > 0 ? money(m.cost) : "—"}</td>
                    <td className="hidden py-2 pl-4 text-right tabular-nums opacity-60 sm:table-cell">{compact(m.tokens, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-sm leading-snug opacity-65">
              The top fourteen models by spend. {usage.totals.unpricedCount} entries carry no published rate.
            </p>
          </div>

          <div className="lg:col-span-4 lg:border-r lg:pr-8" style={{ borderColor: "rgba(18,16,12,0.25)" }}>
            <Kicker>Monthly receipts</Kicker>
 <h3 className="mt-2 text-base font-bold tracking-tight">The spend curve</h3>

            <div className="mt-4 space-y-2">
              {usage.monthly.map((m) => (
                <div key={m.period}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-bold uppercase tracking-wider">{monthLabel(m.period)}</span>
                    <span className="tabular-nums">{m.cost > 0 ? money(m.cost) : "—"}</span>
                  </div>
                  <div className="mt-2 flex h-4 items-end" style={{ borderBottom: `1px solid ${INK}` }}>
                    <div
                      style={{
                        width: `${(m.cost / maxMonth) * 100}%`,
                        height: "100%",
                        background: INK,
                        opacity: 0.82,
                        borderTop: `2px solid ${INK}`,
                        borderLeft: `2px solid ${INK}`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 border-t-2 pt-2" style={{ borderColor: INK }}>
              <Kicker>Agents on the beat</Kicker>
              <ul className="mt-2 space-y-2">
                {usage.agents.map((a) => (
                  <li key={a.id} className="flex items-baseline justify-between text-sm">
                    <span className="font-bold">{a.label}</span>
                    <span className="tabular-nums">
                      {money(a.cost)} <span className="opacity-65">({pct(a.share, 0)})</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-3">
            <Kicker>Classifieds</Kicker>
 <h3 className="mt-2 text-base font-bold tracking-tight">Largest sessions</h3>
            <ul className="mt-2 space-y-2">
              {usage.sessions.slice(0, 7).map((s, i) => (
                <li key={s.id} className="border-b border-dotted pb-2" style={{ borderColor: "rgba(18,16,12,0.28)" }}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-bold uppercase tracking-wider opacity-65">No. {i + 1}</span>
                    <span className="font-bold tabular-nums">{money(s.cost)}</span>
                  </div>
                  <div className="mt-2 truncate font-mono text-sm opacity-60">{s.shortId}</div>
                  <div className="mt-2 truncate text-sm opacity-65">{s.models.join(", ")}</div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Rule weight={3} />

        <footer className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm font-bold uppercase tracking-[0.2em]">
          <span>Printed {clockLabel(usage.generatedAt)} · source ccusage exports</span>
          <span className="opacity-65">Page 05 · Broadsheet</span>
        </footer>
      </div>
    </div>
  );
}
