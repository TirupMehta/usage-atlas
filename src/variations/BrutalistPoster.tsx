import { usage } from "../lib/data";
import { Reveal } from "../components/Reveal";
import { compact, money, moneyParts, monthLabel, pct, shortDate, clockLabel, wordsForCompact, capFirst, numberWord } from "../lib/format";

const INK = "#0A0A0A";
const RED = "#C92D0A";

function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-sm font-semibold uppercase tracking-[0.32em]" style={{ color: INK }}>
      {children}
    </div>
  );
}

function Heavy({ children }: { children?: React.ReactNode }) {
  return <div style={{ height: 6, background: INK }}>{children}</div>;
}

export default function BrutalistPoster() {
  const maxModel = Math.max(...usage.models.map((m) => m.cost), 1);
  const top = usage.models.slice(0, 8);
  const maxMonth = Math.max(...usage.monthly.map((m) => m.cost), 1);

  return (
    <div className="min-h-dvh pb-8" style={{ background: "#FFFFFF", color: INK }}>
      <h1 className="sr-only">Brutalist poster</h1>
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-8">
        {/* masthead */}
        <header className="flex flex-wrap items-end justify-between gap-2 pb-2 pt-8">
          <Kicker>Usage / an audit</Kicker>
          <Kicker>
            {shortDate(usage.window.start)} — {shortDate(usage.window.end)}
          </Kicker>
        </header>
        <Heavy />

        {/* specimen */}
        <section className="grid grid-cols-1 gap-x-8 border-b-[6px] pb-8 pt-8 lg:grid-cols-12" style={{ borderColor: INK }}>
          <div className="lg:col-span-9">
            <div className="flex items-start">
              <span
                className="font-semibold leading-none tracking-[-0.04em] tabular-nums text-display"
              >
                {Math.floor(usage.totals.cost)}
              </span>
 <span className="ml-2 mt-2 font-mono text-base font-semibold tracking-tight">.{moneyParts(usage.totals.cost).cents}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-8 gap-y-2">
              <span className="text-sm font-semibold uppercase tracking-[0.3em]">Dollars, billed</span>
              <span className="text-sm font-semibold uppercase tracking-[0.3em]" style={{ color: RED }}>
                {usage.window.activeDays} active days
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-col justify-end gap-2 lg:col-span-3 lg:mt-0">
            {[
              ["Tokens", compact(usage.totals.tokens, 2)],
              ["Output", compact(usage.totals.output, 1)],
              ["Sessions", String(usage.totals.sessions)],
              ["Models", String(usage.totals.models)],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-2 border-b border-black/20 pb-2">
                <span className="text-sm font-semibold uppercase tracking-[0.2em] opacity-65">{k}</span>
                <span className="text-base font-semibold tracking-tight tabular-nums">{v}</span>
              </div>
            ))}
          </div>
        </section>

        {/* statement */}
        <section className="py-8">
          <p
 className="max-w-[30ch] font-semibold leading-[1.08] tracking-[-0.035em] text-display"
            style={{ textWrap: "balance" }}
          >
            {capFirst(wordsForCompact(usage.totals.tokens, 2))} tokens, produced by {numberWord(usage.agents.length)} command line agents.
          </p>
          <p className="mt-4 max-w-[54ch] text-sm font-medium leading-snug opacity-70">
            Not a token scoreboard: {usage.totals.models} models evaluated, {usage.totals.sessions} sessions,{" "}
            {usage.window.activeDays} active days and every figure reconciled to the cent.
          </p>
        </section>

        <Heavy />

        {/* three blocks */}
        <section className="grid grid-cols-1 gap-y-8 py-8 sm:grid-cols-3 sm:gap-x-8">
          {[
            { k: "Cache hit", v: pct(usage.totals.cacheHit), n: "of all billed input came from cache" },
            { k: "Per 1M tokens", v: `$${usage.totals.costPerMillion.toFixed(2)}`, n: "blended across every model" },
            { k: "Peak day", v: money(usage.highlights.peakCost.cost), n: shortDate(usage.highlights.peakCost.date) },
          ].map((b) => (
            <div key={b.k} className="border-t-[6px] pt-2" style={{ borderColor: INK }}>
              <Kicker>{b.k}</Kicker>
              <div className="mt-2 text-display font-semibold tracking-[-0.05em] tabular-nums">{b.v}</div>
              <p className="mt-2 max-w-[26ch] text-sm leading-snug opacity-65">{b.n}</p>
            </div>
          ))}
        </section>

        {/* red band */}
        <Reveal>
          <section className="my-4 grid grid-cols-1 gap-y-8 px-8 py-8 sm:grid-cols-2 sm:gap-x-8" style={{ background: RED, color: "#FFFFFF" }}>
            <div>
              <div className="text-sm font-semibold uppercase tracking-[0.3em]">Volume</div>
              <div className="mt-2 text-display font-semibold leading-none tracking-[-0.05em] tabular-nums">
                {compact(usage.totals.tokens, 2)}
              </div>
              <p className="mt-2 max-w-[30ch] text-sm leading-snug opacity-90">
                Tokens moved through the context window. {compact(usage.totals.cacheRead, 2)} of them were cache reads.
              </p>
            </div>
            <div className="flex flex-col justify-end gap-2">
              {usage.agents.map((a) => (
                <div key={a.id}>
                  <div className="flex items-baseline justify-between text-sm font-semibold uppercase tracking-[0.14em]">
                    <span>{a.label}</span>
                    <span className="tabular-nums">{money(a.cost)}</span>
                  </div>
                  <div className="mt-2 h-2 w-full" style={{ background: "rgba(255,255,255,0.28)" }}>
                    <div style={{ width: `${a.share * 100}%`, height: "100%", background: "#FFFFFF" }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </Reveal>

        {/* model ranking */}
        <section className="py-8">
          <div className="flex items-end justify-between border-b-[6px] pb-2" style={{ borderColor: INK }}>
 <h2 className="font-semibold tracking-[-0.04em] text-display">The ledger</h2>
            <Kicker>Ranked by spend</Kicker>
          </div>
          <ul>
            {top.map((m, i) => (
              <li key={m.name} className="grid grid-cols-[52px_1fr_auto] items-center gap-4 border-b border-black/15 py-2 sm:grid-cols-[72px_1fr_180px_auto]">
 <span className="text-base font-semibold tabular-nums opacity-45">{String(i + 1).padStart(2,"0")}</span>
                <span className="truncate text-sm font-medium sm:text-base">{m.name}</span>
                <div className="hidden h-2 bg-black/10 sm:block">
                  <div style={{ width: `${(m.cost / maxModel) * 100}%`, height: "100%", background: m.cost > 0 ? RED : "transparent" }} />
                </div>
 <span className="text-right text-base font-semibold tabular-nums">{m.cost> 0 ? money(m.cost) :"—"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm leading-snug opacity-65">
            {usage.totals.unpricedCount} models are listed without a public rate: $0 on the{" "}
            {money(usage.totals.listCost ?? usage.totals.cost)} list floor, with a labeled ~
            {money(usage.totals.estimatedUnpricedCost ?? 0)} mid-tier estimate added in the header.
          </p>
        </section>

        {/* months */}
        <section className="grid grid-cols-1 gap-8 border-t-[6px] pt-8 sm:grid-cols-2" style={{ borderColor: INK }}>
          <div>
            <Kicker>By month</Kicker>
            <div className="mt-4 flex h-40 items-end gap-2">
              {usage.monthly.map((m) => (
                <div key={m.period} className="flex h-full flex-1 flex-col justify-end gap-2">
                  <span className="text-sm font-semibold tabular-nums">{m.cost > 0 ? `$${Math.round(m.cost)}` : "—"}</span>
                  <div
                    style={{
                      height: `${Math.max(2, (m.cost / maxMonth) * 110)}px`,
                      background: m.cost > 0 ? INK : "rgba(10,10,10,0.12)",
                    }}
                  />
                  <span className="text-sm font-semibold uppercase tracking-wider opacity-65">{monthLabel(m.period).slice(0, 3)}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <Kicker>Sessions, heaviest first</Kicker>
            <ul className="mt-4">
              {usage.sessions.slice(0, 5).map((s, i) => (
                <li key={s.id} className="flex items-baseline justify-between gap-2 border-b border-black/15 py-2">
                  <span className="text-sm font-semibold tabular-nums opacity-65">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1 truncate font-mono text-sm opacity-70">{s.shortId}</span>
                  <span className="text-sm uppercase tracking-wider opacity-65">{s.agent}</span>
                  <span className="text-sm font-semibold tabular-nums">{money(s.cost)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t-[6px] pt-2 text-sm font-semibold uppercase tracking-[0.2em]" style={{ borderColor: INK }}>
          <span>Generated {clockLabel(usage.generatedAt)}</span>
          <span style={{ color: RED }}>Page 03 · Brutalist</span>
        </footer>
      </div>
    </div>
  );
}
