import { useMemo, useState } from "react";
import { usage, agentColor } from "../lib/data";
import { Ring } from "../components/Charts";
import { Reveal } from "../components/Reveal";
import { compact, money, moneyParts, monthLabel, pct, longDate, clockLabel, shortDate, numberWord, wordsForCompact, capFirst } from "../lib/format";
import { useCountUp, useReveal, useWordReveal } from "../lib/hooks";

const INK = "#17140E";
const RUST = "#A8402A";

function Rule({ strong = false }: { strong?: boolean }) {
  return <div className="w-full" style={{ height: strong ? 2 : 1, background: strong ? INK : "rgba(23,20,14,0.16)" }} />;
}

export default function PaperLedger() {
  const [sort, setSort] = useState<"cost" | "tokens">("cost");
  const { ref: heroRef, shown: heroShown } = useReveal<HTMLDivElement>(0.05);
  const spend = useCountUp(usage.totals.cost, heroShown, 1500);

  const models = useMemo(
    () => [...usage.models].sort((a, b) => (sort === "cost" ? b.cost - a.cost : b.tokens - a.tokens)),
    [sort],
  );

  const wholeDollars = Math.floor(usage.totals.cost);
  const cents = Math.round((usage.totals.cost - wholeDollars) * 100);
  const statement = `${capFirst(wordsForCompact(usage.totals.tokens, 2))} tokens, ${numberWord(
    wholeDollars,
  )} dollars and ${numberWord(cents)} cents, and a streak that held for ${numberWord(usage.highlights.bestStreak)} days straight.`;
  const words = statement.split(" ");
  const { ref: wordRef, lit } = useWordReveal(words.length);

  const maxMonth = Math.max(...usage.monthly.map((m) => m.cost), 1);

  return (
    <div className="min-h-dvh" style={{ background: "#F2EFE7", color: INK }}>
      <div className="mx-auto w-full max-w-[1240px] px-4 pb-8 pt-8 sm:px-8 sm:pt-8">
        {/* masthead */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-mono text-sm uppercase tracking-[0.3em]" style={{ color: RUST }}>
              Usage ledger
            </div>
 <h1 className="mt-2 text-base font-semibold tracking-[-0.03em]">A one-person lab, audited</h1>
          </div>
          <div className="font-mono text-sm uppercase leading-relaxed tracking-[0.14em] text-[#17140E]/65">
            {longDate(usage.window.start)} — {longDate(usage.window.end)}
            <br />
            {usage.window.activeDays} active days · {usage.totals.sessions} sessions
          </div>
        </header>

        <div className="mt-8">
          <Rule strong />
        </div>

        {/* hero */}
        <div ref={heroRef} className="grid grid-cols-1 gap-8 py-8 sm:py-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="font-mono text-sm uppercase tracking-[0.24em] text-[#17140E]/65">Total spend</div>
            <div className="mt-4 flex items-start" aria-hidden="true">
              <span className="text-display font-semibold leading-[0.85] tracking-[-0.05em] tabular-nums">
                {moneyParts(spend).whole}
              </span>
 <span className="ml-2 mt-2 font-mono text-base tracking-tight text-[#17140E]/70">.{moneyParts(spend).cents}</span>
            </div>
            <span className="sr-only">Total spend {money(usage.totals.cost)}</span>
            <p className="mt-8 max-w-[46ch] text-sm leading-relaxed text-[#17140E]/65" style={{ textWrap: "pretty" }}>
              Every token billed by {numberWord(usage.agents.length)} agent CLIs over {numberWord(usage.monthly.length)} calendar months. The{" "}
              {money(usage.totals.listCost ?? usage.totals.cost)} list floor uses public list rates with{" "}
              {usage.totals.unpricedCount} unpriced models at $0; the headline adds a labeled ~
              {money(usage.totals.estimatedUnpricedCost ?? 0)} mid-tier estimate, totalled without rounding.
            </p>
          </div>

          <div className="flex flex-col justify-end gap-8 lg:col-span-5">
            {[
              { k: "Tokens processed", v: compact(usage.totals.tokens, 2), s: `${compact(usage.totals.billedTokens, 2)} billed` },
              { k: "Output written", v: compact(usage.totals.output, 1), s: "generated text" },
              { k: "Cost per active day", v: money(usage.totals.costPerActiveDay), s: `${money(usage.highlights.medianSession)} median session` },
            ].map((row) => (
              <div key={row.k} className="flex items-baseline justify-between gap-4 border-b pb-2" style={{ borderColor: "rgba(23,20,14,0.14)" }}>
                <div>
                  <div className="font-mono text-sm uppercase tracking-[0.18em] text-[#17140E]/70">{row.k}</div>
                  <div className="mt-2 font-mono text-sm text-[#17140E]/70">{row.s}</div>
                </div>
 <div className="text-base font-medium tracking-tight tabular-nums">{row.v}</div>
              </div>
            ))}
          </div>
        </div>

        <Rule />

        {/* definition strip */}
        <div className="grid grid-cols-2 gap-y-8 py-8 sm:grid-cols-4 sm:divide-x" style={{ borderColor: "rgba(23,20,14,0.12)" }}>
          {[
            { k: "Cache hit ratio", v: pct(usage.totals.cacheHit), s: "of all billed input" },
            { k: "Cost per 1M tokens", v: `$${usage.totals.costPerMillion.toFixed(2)}`, s: "blended rate" },
            { k: "Tokens per dollar", v: compact(usage.totals.tokensPerDollar, 1), s: "throughput" },
            { k: "Peak day", v: money(usage.highlights.peakCost.cost), s: shortDate(usage.highlights.peakCost.date) },
          ].map((s, i) => (
            <div key={s.k} className={i === 0 ? "sm:pr-8" : "sm:px-8"}>
              <div className="font-mono text-sm uppercase tracking-[0.16em] text-[#17140E]/70">{s.k}</div>
 <div className="mt-2 text-base font-medium tracking-tight tabular-nums">{s.v}</div>
              <div className="mt-2 font-mono text-sm text-[#17140E]/70">{s.s}</div>
            </div>
          ))}
        </div>

        <Rule />

        {/* monthly record */}
        <Reveal>
          <section className="py-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold tracking-[-0.02em]">The monthly record</h2>
              <div className="font-mono text-sm uppercase tracking-[0.16em] text-[#17140E]/70">usd · tokens · share</div>
            </div>

            <div className="mt-8 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse">
              <thead>
                <tr className="border-b font-mono text-sm uppercase tracking-[0.16em] text-[#17140E]/70" style={{ borderColor: INK }}>
                  <th className="py-2 text-left font-normal">Month</th>
                  <th className="py-2 text-right font-normal">Spend</th>
                  <th className="py-2 pl-4 text-right font-normal">Tokens</th>
                  <th className="py-2 pl-4 text-right font-normal">Output</th>
                  <th className="hidden w-48 py-2 pl-8 text-left font-normal sm:table-cell">Share</th>
                  <th className="py-2 pl-4 text-right font-normal">Models</th>
                </tr>
              </thead>
              <tbody>
                {usage.monthly.map((m) => (
                  <tr key={m.period} className="group border-b transition-colors duration-300 ease-fluid hover:bg-[#17140E]/[0.03]" style={{ borderColor: "rgba(23,20,14,0.12)" }}>
                    <td className="py-4 text-sm font-medium">{monthLabel(m.period)}</td>
                    <td className="py-4 text-right text-sm tabular-nums" style={{ color: m.cost > 0 ? INK : "rgba(23,20,14,0.65)" }}>
                      {m.cost > 0 ? money(m.cost) : "—"}
                    </td>
                    <td className="py-4 pl-4 text-right font-mono text-sm text-[#17140E]/65 tabular-nums">{compact(m.tokens, 2)}</td>
                    <td className="py-4 pl-4 text-right font-mono text-sm text-[#17140E]/65 tabular-nums">{compact(m.output, 2)}</td>
                    <td className="hidden py-4 pl-8 sm:table-cell">
                      <div className="h-[5px] w-full overflow-hidden rounded-full" style={{ background: "rgba(23,20,14,0.08)" }}>
                        <div
                          className="h-full rounded-full transition-all duration-700 ease-fluid"
                          style={{ width: `${(m.cost / maxMonth) * 100}%`, background: RUST }}
                        />
                      </div>
                    </td>
                    <td className="py-4 pl-4 text-right font-mono text-sm text-[#17140E]/70">{m.models.length}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2" style={{ borderColor: INK }}>
                  <td className="py-2 text-sm font-semibold uppercase tracking-wider">Total</td>
                  <td className="py-2 text-right text-sm font-semibold tabular-nums">{money(usage.totals.cost)}</td>
                  <td className="py-2 pl-4 text-right font-mono text-sm font-medium tabular-nums">{compact(usage.totals.tokens, 2)}</td>
                  <td className="py-2 pl-4 text-right font-mono text-sm font-medium tabular-nums">{compact(usage.totals.output, 2)}</td>
                  <td className="hidden sm:table-cell" />
                  <td className="py-2 pl-4 text-right font-mono text-sm font-medium">{usage.totals.models}</td>
                </tr>
              </tfoot>
              </table>
            </div>
          </section>
        </Reveal>

        <Rule />

        {/* statement reveal */}
        <section className="py-8 sm:py-8">
          <p
            ref={wordRef}
            className="max-w-[22ch] text-display font-semibold leading-[1.06] tracking-[-0.035em] sm:max-w-[26ch]"
            style={{ textWrap: "balance" }}
          >
            {words.map((w, i) => (
              <span
                key={i}
                data-word={i}
                style={{
                  opacity: i < lit ? 1 : 0.22,
                  transition: "opacity 700ms cubic-bezier(0.32,0.72,0,1)",
                }}
              >
                {w}{" "}
              </span>
            ))}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-2 font-mono text-sm uppercase tracking-[0.16em] text-[#17140E]/70">
            <span>best streak {usage.highlights.bestStreak} days</span>
            <span>current {usage.highlights.currentStreak} days</span>
            <span>peak {money(usage.highlights.peakCost.cost)}</span>
          </div>
        </section>

        <Rule />

        {/* agent split + cache */}
        <section className="grid grid-cols-1 gap-8 py-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="text-base font-semibold tracking-[-0.02em]">{capFirst(numberWord(usage.agents.length))} tools, one invoice</h2>
            <div className="mt-8 space-y-8">
              {usage.agents.map((a) => (
                <div key={a.id}>
                  <div className="flex items-baseline justify-between">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-medium">{a.label}</span>
                      <span className="font-mono text-sm uppercase tracking-wider text-[#17140E]/70">
                        {a.sessions} sessions
                      </span>
                    </div>
                    <span className="text-sm tabular-nums">{money(a.cost)}</span>
                  </div>
                  <div className="mt-2 h-[6px] w-full overflow-hidden" style={{ background: "rgba(23,20,14,0.08)" }}>
                    <div
                      className="h-full transition-all duration-1000 ease-fluid"
                      style={{ width: `${a.share * 100}%`, background: agentColor(a.id) }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-8 gap-y-2 font-mono text-sm text-[#17140E]/65">
                    <span>{pct(a.share, 0)} of spend</span>
                    <span>{compact(a.tokens, 2)} tokens</span>
                    <span>{compact(a.output, 2)} output</span>
                    <span>{a.models} models</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="flex items-start gap-8">
              <Ring
                value={usage.totals.cacheHit}
                size={118}
                thickness={6}
                accent={RUST}
                track="rgba(23,20,14,0.1)"
                label={`Cache read hit ratio: ${pct(usage.totals.cacheHit, 1)} of billed input`}
              >
                <div className="text-base font-semibold tracking-tight tabular-nums">{pct(usage.totals.cacheHit, 0)}</div>
                <div className="font-mono text-sm uppercase tracking-[0.14em] text-[#17140E]/70">cached</div>
              </Ring>
              <div>
                <h3 className="text-sm font-semibold">The cache did the work</h3>
                <p className="mt-2 max-w-[30ch] text-sm leading-relaxed text-[#17140E]/65" style={{ textWrap: "pretty" }}>
                  {compact(usage.totals.cacheRead, 2)} tokens were read from cache against{" "}
                  {compact(usage.totals.input, 1)} fresh input. That is the whole reason a{" "}
                  {compact(usage.totals.tokens, 2)} token workload cost hundreds rather than tens of thousands.
                </p>
              </div>
            </div>

            <div className="mt-8 space-y-2 border-t pt-8" style={{ borderColor: "rgba(23,20,14,0.14)" }}>
              {[
                { k: "Cache read", v: usage.totals.cacheRead },
                { k: "Fresh input", v: usage.totals.input },
                { k: "Output", v: usage.totals.output },
                { k: "Cache write", v: usage.totals.cacheCreation },
              ].map((r) => (
                <div key={r.k} className="flex items-center justify-between gap-4 font-mono text-sm">
                  <span className="text-[#17140E]/65">{r.k}</span>
                  <span className="tabular-nums">{compact(r.v, 2)}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <Rule />

        {/* model register */}
        <Reveal>
          <section className="py-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold tracking-[-0.02em]">Model register</h2>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm uppercase tracking-[0.16em] text-[#17140E]/70">sort</span>
                {(["cost", "tokens"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSort(s)}
                    aria-pressed={sort === s}
                    className="border-b border-transparent pb-2 font-mono text-sm uppercase tracking-wider transition-colors duration-300 ease-fluid hover:text-[#17140E] active:translate-y-px focus-visible:outline-2"
                    style={{ color: sort === s ? RUST : "rgba(23,20,14,0.65)", borderColor: sort === s ? RUST : "transparent" }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse">
              <thead>
                <tr className="border-b font-mono text-sm uppercase tracking-[0.16em] text-[#17140E]/70" style={{ borderColor: INK }}>
                  <th className="w-8 py-2 text-left font-normal">No</th>
                  <th className="py-2 text-left font-normal">Model</th>
                  <th className="py-2 text-right font-normal">Spend</th>
                  <th className="py-2 pl-4 text-right font-normal">Tokens</th>
                  <th className="hidden py-2 pl-4 text-right font-normal sm:table-cell">Output</th>
                  <th className="py-2 pl-4 text-right font-normal">Days</th>
                </tr>
              </thead>
              <tbody>
                {models.map((m, i) => (
                  <tr key={m.name} className="border-b transition-colors duration-300 ease-fluid hover:bg-[#17140E]/[0.03]" style={{ borderColor: "rgba(23,20,14,0.09)" }}>
                    <td className="py-2 font-mono text-sm text-[#17140E]/65">{String(i + 1).padStart(2, "0")}</td>
                    <td className="py-2">
                      <span className="text-sm">{m.name}</span>
                      {m.unpriced && <span className="ml-2 font-mono text-sm uppercase tracking-wider text-[#17140E]/65">unpriced</span>}
                    </td>
                    <td className="py-2 text-right text-sm tabular-nums" style={{ color: m.cost > 0 ? INK : "rgba(23,20,14,0.65)" }}>
                      {m.cost > 0 ? money(m.cost) : "—"}
                    </td>
                    <td className="py-2 pl-4 text-right font-mono text-sm text-[#17140E]/65 tabular-nums">{compact(m.tokens, 2)}</td>
                    <td className="hidden py-2 pl-4 text-right font-mono text-sm text-[#17140E]/65 tabular-nums sm:table-cell">
                      {compact(m.output, 2)}
                    </td>
                    <td className="py-2 pl-4 text-right font-mono text-sm text-[#17140E]/70">{m.days}</td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
            <p className="mt-4 font-mono text-sm leading-relaxed text-[#17140E]/70">
              {usage.totals.unpricedCount} models carry no public price. They count as $0 on the{" "}
              {money(usage.totals.listCost ?? usage.totals.cost)} list floor; the headline adds a labeled ~
              {money(usage.totals.estimatedUnpricedCost ?? 0)} estimate. Their tokens still lower the headline blended
              rate.
            </p>
          </section>
        </Reveal>

        <Rule />

        {/* sessions */}
        <section className="grid grid-cols-1 gap-8 py-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-base font-semibold tracking-[-0.02em]">Largest sessions</h2>
            <p className="mt-2 max-w-[28ch] text-sm leading-relaxed text-[#17140E]/65" style={{ textWrap: "pretty" }}>
              The eight conversations with the largest totals, and the model mix behind each one.
            </p>
            <div className="mt-8">
              {(() => {
                const top = usage.sessions.slice(0, 12);
                const peak = Math.max(...top.map((s) => s.cost), 1);
                return (
                  <>
                    <div className="flex h-11 items-end gap-2" aria-hidden>
                      {top.map((s, i) => (
                        <span
                          key={s.id}
                          className="block flex-1"
                          style={{
                            height: `${Math.max(4, (s.cost / peak) * 44)}px`,
                            background: i === 0 ? RUST : "rgba(168,64,42,0.24)",
                          }}
                        />
                      ))}
                    </div>
                    <div
                      className="mt-2 flex items-baseline justify-between gap-2 border-t pt-2 font-mono text-sm uppercase tracking-[0.1em]"
                      style={{ borderColor: "rgba(23,20,14,0.16)", color: "rgba(23,20,14,0.65)" }}
                    >
                      <span>Top twelve of {usage.totals.sessions}</span>
                      <span>
                        peak <b className="font-normal" style={{ color: RUST }}>{money(peak)}</b>
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
          <div className="lg:col-span-8">
            <ul className="border-t" style={{ borderColor: INK }}>
              {usage.sessions.slice(0, 8).map((s, i) => (
                <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b py-2" style={{ borderColor: "rgba(23,20,14,0.12)" }}>
                  <span className="w-5 font-mono text-sm text-[#17140E]/65">{i + 1}</span>
                  <span className="font-mono text-sm text-[#17140E]/65">{s.shortId}</span>
                  <span className="font-mono text-sm uppercase tracking-wider text-[#17140E]/70">{s.agent}</span>
                  <span className="hidden flex-1 truncate font-mono text-sm text-[#17140E]/65 sm:block">{s.models.join(" · ")}</span>
                  <span className="font-mono text-sm text-[#17140E]/70">{compact(s.tokens, 2)}</span>
                  <span className="w-16 text-right text-sm tabular-nums">{money(s.cost)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Rule strong />

        <footer className="flex flex-wrap items-start justify-between gap-8 py-8 font-mono text-sm leading-relaxed text-[#17140E]/70">
          <div>
            <div className="uppercase tracking-[0.16em]">Colophon</div>
            <div className="mt-2 max-w-[46ch] normal-case tracking-normal">
              Figures read from ccusage JSON exports of local agent transcripts. Costs use public list pricing; cached
              reads are billed at their discounted rate.
            </div>
          </div>
          <div className="text-right">
            <div>generated {clockLabel(usage.generatedAt)}</div>
            <div className="mt-2 uppercase tracking-[0.2em]">Page 01 · paper ledger</div>
          </div>
        </footer>
      </div>
    </div>
  );
}
