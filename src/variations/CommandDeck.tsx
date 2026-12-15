import { useMemo, useState } from "react";
import { usage, cumulative, peakIndex } from "../lib/data";
import { AreaChart, Heatmap } from "../components/Charts";
import { Reveal } from "../components/Reveal";
import { compact, money, moneyParts, monthLabel, pct, longDate, clockLabel, capFirst, numberWord } from "../lib/format";
import { useCountUp, useMediaQuery, useReveal } from "../lib/hooks";

const BG = "#0A0A0B";
const BONE = "#EDE7D8";
const GOLD = "#E9B872";
const MUTED = "rgba(237,231,216,0.58)";
const RULE = "rgba(237,231,216,0.16)";
const FAINT = "rgba(237,231,216,0.08)";

function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-mono text-sm uppercase tracking-[0.14em]" style={{ color: GOLD }}>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
 <h2 className="mt-2 font-serif leading-none tracking-[-0.03em] text-display">
      {children}
    </h2>
  );
}

export default function CommandDeck() {
  const [mode, setMode] = useState<"cumulative" | "daily">("cumulative");
  const [modelTab, setModelTab] = useState<"spend" | "unpriced" | "all">("spend");
  const [includeUnpriced, setIncludeUnpriced] = useState(true);
  const isCompact = useMediaQuery("(max-width: 640px)");
  const { ref: heroRef, shown: heroShown } = useReveal<HTMLDivElement>(0.05);
  const heroTotal = includeUnpriced ? usage.totals.cost : (usage.totals.listCost ?? usage.totals.cost);
  const spend = useCountUp(heroTotal, heroShown, 1600);
  const parts = moneyParts(spend);

  const cum = useMemo(() => cumulative(), []);
  const peak = useMemo(() => peakIndex(), []);
  const activeDays = usage.daily.filter((d) => d.active);
  const maxMonth = Math.max(...usage.monthly.map((m) => m.cost), 1);
  const unpricedModels = useMemo(
    () => [...usage.models.filter((m) => m.unpriced)].sort((a, b) => b.tokens - a.tokens),
    [],
  );
  const unpricedTokens = useMemo(
    () => unpricedModels.reduce((sum, m) => sum + m.tokens, 0),
    [unpricedModels],
  );
  const displayedModels =
    modelTab === "spend" ? usage.models.slice(0, 10) : modelTab === "unpriced" ? unpricedModels : usage.models;

  const chartData =
    mode === "cumulative"
      ? cum.map((d) => ({ date: d.date, value: d.value }))
      : usage.daily.map((d) => ({ date: d.date, value: d.cost }));

  const mix = [
    { label: "Cache read", value: usage.totals.cacheRead, color: GOLD },
    { label: "Input", value: usage.totals.input, color: "rgba(217,164,65,0.62)" },
    { label: "Output", value: usage.totals.output, color: "rgba(217,164,65,0.36)" },
    { label: "Cache write", value: usage.totals.cacheCreation, color: "rgba(217,164,65,0.18)" },
  ];
  const share = (v: number) => {
    const s = v / usage.totals.billedTokens;
    return s > 0 && s < 0.01 ? "<1%" : pct(s, 0);
  };

  return (
    <div
      className="relative isolate min-h-dvh pb-8"
      style={{ background: BG, color: BONE, fontFamily: "var(--font-serif)" }}
    >
      <div aria-hidden className="grain-overlay pointer-events-none fixed inset-0 z-0" />
      <div className="relative z-10 mx-auto w-full max-w-[1240px] px-4 sm:px-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b pb-4 pt-8" style={{ borderColor: RULE }}>
          <div className="flex items-start gap-2">
            <span className="mt-2 block size-2" style={{ background: GOLD }} />
            <div>
              <div className="font-mono text-sm uppercase tracking-[0.14em]" style={{ color: MUTED }}>
                Usage atlas / plate 00
              </div>
 <h1 className="mt-2 font-serif text-base leading-none tracking-[-0.02em]">Command deck</h1>
            </div>
          </div>
          <div className="text-right font-mono text-sm uppercase leading-relaxed tracking-[0.1em]" style={{ color: MUTED }}>
            {longDate(usage.window.start)} — {longDate(usage.window.end)}
            <br />
            {usage.window.activeDays} active / {usage.window.calendarDays} days
          </div>
        </header>

        <section
          ref={heroRef}
          className="grid grid-cols-1 gap-8 border-b py-8 sm:py-8 lg:grid-cols-12 lg:gap-8"
          style={{ borderColor: RULE }}
        >
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="font-mono text-sm uppercase tracking-[0.14em]" style={{ color: MUTED }}>
                {includeUnpriced ? "Total spend / list + est. unpriced" : "Total spend / public list rates"}
              </div>
              <div className="flex items-center gap-4 font-mono text-sm uppercase tracking-[0.1em]" role="group" aria-label="Spend basis">
                {(
                  [
                    [true, `With est. (${money(usage.totals.cost)})`],
                    [false, `List floor (${money(usage.totals.listCost ?? usage.totals.cost)})`],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={String(val)}
                    type="button"
                    onClick={() => setIncludeUnpriced(val)}
                    aria-pressed={includeUnpriced === val}
                    className="border-b pb-2 transition-colors duration-300 ease-fluid hover:text-[#EDE7D8] active:translate-y-px focus-visible:outline-2"
                    style={{
                      color: includeUnpriced === val ? GOLD : MUTED,
                      borderColor: includeUnpriced === val ? GOLD : "transparent",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 font-mono text-sm uppercase tracking-[0.14em]" style={{ color: GOLD }}>
              Leverage, measured · not a token scoreboard
            </div>
            <div className="mt-8 flex items-start leading-none tracking-[-0.04em]" aria-hidden="true">
              <span className="font-serif text-display tabular-nums">{parts.whole}</span>
              <span className="ml-2 mt-2 font-mono text-base tabular-nums" style={{ color: MUTED }}>
                .{parts.cents}
              </span>
            </div>
            <span className="sr-only">Total spend {money(heroTotal)}</span>
            <p className="mt-8 max-w-[54ch] text-base leading-[1.55]" style={{ color: MUTED, textWrap: "pretty" }}>
              {capFirst(numberWord(usage.agents.length))} command line agents, {usage.totals.models} models and{" "}
              {usage.totals.sessions} sessions: {money(usage.totals.listCost ?? usage.totals.cost)} at ccusage public
              list rates plus ~{money(usage.totals.estimatedUnpricedCost ?? 0)} estimated mid-tier API value for the{" "}
              {usage.totals.unpricedCount} unpriced models ({compact(usage.totals.unpricedTokens ?? 0, 2)} tokens).
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-x-8 gap-y-8 self-end lg:col-span-4 lg:border-l lg:pl-8" style={{ borderColor: RULE }}>
            {[
              ["Tokens", compact(usage.totals.tokens, 2)],
              ["Output", compact(usage.totals.output, 1)],
              ["Sessions", String(usage.totals.sessions)],
              ["Cache hit", pct(usage.totals.cacheHit)],
            ].map(([label, value]) => (
              <div key={label} className="border-t pt-2" style={{ borderColor: RULE }}>
                <dt className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
                  {label}
                </dt>
 <dd className="mt-2 font-serif text-base leading-none tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Reveal delay={40}>
          <section id="deck-spend" className="border-b py-8 sm:py-8" style={{ borderColor: RULE }}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Kicker>01 / Trajectory</Kicker>
                <SectionTitle>The line goes one way.</SectionTitle>
              </div>
              <div className="flex items-center gap-4 font-mono text-sm uppercase tracking-[0.12em]" role="group" aria-label="Spend chart range">
                {(["cumulative", "daily"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    aria-pressed={mode === m}
                    className="border-b pb-2 transition-colors duration-300 ease-fluid hover:text-[#EDE7D8] active:translate-y-px focus-visible:outline-2"
                    style={{
                      color: mode === m ? GOLD : MUTED,
                      borderColor: mode === m ? GOLD : "transparent",
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8" style={{ color: BONE }}>
              <AreaChart
                data={chartData}
                height={320}
                accent={GOLD}
                fillOpacity={0.1}
                strokeWidth={2}
                yFormat={(n) => `$${compact(n, 0)}`}
                tooltipFormat={(n) => money(n)}
                markers={mode === "daily" ? [{ index: peak, label: "peak" }] : []}
                ariaLabel={`${mode === "cumulative" ? "Cumulative" : "Daily"} spend from ${longDate(usage.window.start)} to ${longDate(usage.window.end)}. Use left and right arrow keys to inspect values.`}
              />
            </div>

            <div
              className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-2 border-t pt-4 font-mono text-sm uppercase tracking-[0.08em]"
              style={{ borderColor: FAINT, color: MUTED }}
            >
              <span>
                peak day <span style={{ color: BONE }}>{longDate(usage.highlights.peakCost.date)}</span> ·{" "}
                {money(usage.highlights.peakCost.cost)}
              </span>
              <span className="hidden h-3 w-px sm:block" style={{ background: RULE }} />
              <span>
                best streak <span style={{ color: BONE }}>{usage.highlights.bestStreak}d</span>
              </span>
              <span className="hidden h-3 w-px sm:block" style={{ background: RULE }} />
              <span>
                current <span style={{ color: BONE }}>{usage.highlights.currentStreak}d</span>
              </span>
            </div>
          </section>
        </Reveal>

        <div className="grid grid-cols-1 gap-8 border-b py-8 sm:py-8 lg:grid-cols-12 lg:gap-8" style={{ borderColor: RULE }}>
          <Reveal delay={40} className="lg:col-span-7">
            <Kicker>02 / Composition</Kicker>
            <SectionTitle>Almost all of it was cache.</SectionTitle>
            <div className="mt-8 flex h-4 w-full overflow-hidden" aria-hidden>
              {mix.map((m) => (
                <span
                  key={m.label}
                  style={{ width: `${(m.value / usage.totals.billedTokens) * 100}%`, background: m.color }}
                />
              ))}
            </div>
            <div className="mt-8">
              {mix.map((m) => (
                <div key={m.label} className="flex items-baseline justify-between gap-4 border-b py-2" style={{ borderColor: FAINT }}>
                  <span className="flex items-center gap-2 text-base">
                    <span className="block size-2" style={{ background: m.color }} />
                    {m.label}
                  </span>
                  <span className="font-mono text-sm tabular-nums" style={{ color: MUTED }}>
                    {compact(m.value, 2)} <span style={{ color: BONE }}>{share(m.value)}</span>
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 max-w-[54ch] text-base leading-[1.55]" style={{ color: MUTED }}>
              Output is {pct(usage.highlights.outputShare, 2)} of billed volume, but it is the token class paid at full
              rate. Cache reads are what make a {compact(usage.totals.tokens, 2)} token workload cost hundreds, not tens of
              thousands.
            </p>
          </Reveal>

          <Reveal delay={100} className="lg:col-span-5">
            <Kicker>03 / Agents</Kicker>
            <SectionTitle>Who put it to work.</SectionTitle>
            <div className="mt-8">
              {usage.agents.map((a, i) => (
                <div key={a.id} className="border-b py-4 first:pt-0" style={{ borderColor: FAINT }}>
                  <div className="flex items-baseline justify-between gap-4">
 <span className="font-serif text-base leading-none">{a.label}</span>
                    <span className="font-mono text-sm tabular-nums" style={{ color: BONE }}>
                      {money(a.cost)}
                    </span>
                  </div>
                  <div className="mt-2 h-[2px] w-full" style={{ background: FAINT }}>
                    <div
                      className="h-full"
                      style={{ width: `${a.share * 100}%`, background: GOLD, opacity: 1 - i * 0.15 }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 font-mono text-sm uppercase tracking-[0.06em]" style={{ color: MUTED }}>
                    <span>{pct(a.share, 0)} of spend</span>
                    <span>
                      {compact(a.tokens, 2)} tokens ({pct(a.tokens / usage.totals.tokens, 0)} vol)
                    </span>
                    <span>{a.sessions} sessions</span>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 gap-8 border-b py-8 sm:py-8 lg:grid-cols-12 lg:gap-8" style={{ borderColor: RULE }}>
          <Reveal delay={40} className="min-w-0 lg:col-span-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Kicker>04 / Instruments</Kicker>
                <SectionTitle>The models that did the work.</SectionTitle>
              </div>
              <div className="flex items-center gap-4 font-mono text-sm uppercase tracking-[0.1em]" role="group" aria-label="Model list filter">
                {(
                  [
                    ["spend", "Top spend"],
                    ["unpriced", `Unpriced (${unpricedModels.length})`],
                    ["all", `All (${usage.totals.models})`],
                  ] as const
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setModelTab(tab)}
                    aria-pressed={modelTab === tab}
                    className="border-b pb-2 transition-colors duration-300 ease-fluid hover:text-[#EDE7D8] active:translate-y-px focus-visible:outline-2"
                    style={{
                      color: modelTab === tab ? GOLD : MUTED,
                      borderColor: modelTab === tab ? GOLD : "transparent",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className={`mt-8 ${modelTab !== "spend" ? "max-h-[440px] overflow-y-auto pr-2" : ""}`}>
              {displayedModels.map((m, i) => (
                <div
                  key={m.name}
                  className="grid grid-cols-[32px_1fr_auto] items-baseline gap-2 border-b py-2 sm:grid-cols-[32px_1fr_auto_72px]"
                  style={{ borderColor: FAINT }}
                >
                  <span className="font-mono text-sm tabular-nums" style={{ color: MUTED }}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 truncate font-serif text-base leading-tight">
                    {m.name}
                    {m.unpriced && (
                      <span className="ml-2 font-mono text-sm uppercase tracking-[0.08em]" style={{ color: GOLD }}>
                        unpriced
                      </span>
                    )}
                  </span>
                  <span className="w-24 text-right font-mono text-sm tabular-nums" style={{ color: m.cost > 0 ? BONE : MUTED }}>
                    {m.cost > 0 ? money(m.cost) : m.estimatedCost ? `~${money(m.estimatedCost)}` : "$0.00"}
                  </span>
                  <span className="hidden w-16 text-right font-mono text-sm tabular-nums sm:block" style={{ color: MUTED }}>
                    {compact(m.tokens, 1)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap justify-between gap-2 font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
              <span>
                {modelTab === "spend"
                  ? "Top ten by spend"
                  : modelTab === "unpriced"
                    ? `${unpricedModels.length} unpriced models · ${compact(unpricedTokens, 2)} tokens ($0 list, ~${money(usage.totals.estimatedUnpricedCost ?? 0)} est.)`
                    : `All ${usage.totals.models} models (${unpricedModels.length} unpriced · ${compact(unpricedTokens, 2)} tok)`}
              </span>
              <span>{usage.totals.models} models total</span>
            </div>
          </Reveal>

          <Reveal delay={100} className="lg:col-span-5">
            <Kicker>05 / Rhythm</Kicker>
            <SectionTitle>When it happened.</SectionTitle>
            <div className="mt-8" style={{ color: BONE }}>
              <Heatmap
                daily={usage.daily}
                colors={["#1A1A17", "#3A3327", "#6A5A36", "#A88A4E", GOLD]}
                cell={isCompact ? 8 : 11}
                rounded={0}
              />
            </div>
            <div className="mt-8 grid grid-cols-3 gap-2 border-t pt-4" style={{ borderColor: RULE }}>
              {[
                ["Active days", String(usage.window.activeDays)],
                ["Best streak", `${usage.highlights.bestStreak}d`],
                ["Median day", money([...activeDays].sort((a, b) => a.cost - b.cost)[Math.floor(activeDays.length / 2)].cost)],
              ].map(([k, v]) => (
                <div key={k}>
                  <div className="font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
                    {k}
                  </div>
 <div className="mt-2 font-serif text-base leading-none tabular-nums">{v}</div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        <div className="grid grid-cols-1 gap-8 border-b py-8 sm:py-8 lg:grid-cols-12 lg:gap-8" style={{ borderColor: RULE }}>
          <Reveal delay={40} className="lg:col-span-5">
            <Kicker>06 / Calendar</Kicker>
            <SectionTitle>Month by month.</SectionTitle>
            <div className="mt-8">
              {usage.monthly.map((m) => (
                <div key={m.period} className="border-b py-2" style={{ borderColor: FAINT }}>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-serif text-base">{monthLabel(m.period)}</span>
                    <span className="font-mono text-sm tabular-nums" style={{ color: m.cost > 0 ? BONE : MUTED }}>
                      {m.cost > 0 ? money(m.cost) : "—"}
                    </span>
                  </div>
                  <div className="mt-2 h-[2px] w-full" style={{ background: FAINT }}>
                    <div style={{ width: `${(m.cost / maxMonth) * 100}%`, height: "100%", background: GOLD }} />
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={100} className="lg:col-span-7">
            <Kicker>07 / Sessions</Kicker>
            <SectionTitle>The deepest sessions.</SectionTitle>
            <div className="mt-8">
              {usage.sessions.slice(0, 7).map((s, i) => (
                <div
                  key={s.id}
                  className="grid grid-cols-[28px_1fr_auto] items-baseline gap-2 border-b py-2"
                  style={{ borderColor: FAINT }}
                >
                  <span className="font-mono text-sm tabular-nums" style={{ color: MUTED }}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-mono text-sm" style={{ color: BONE }}>
                      {s.shortId}
                    </div>
                    <div className="mt-2 truncate font-mono text-sm" style={{ color: MUTED }}>
                      {s.agent} · {compact(s.tokens, 2)} tokens
                    </div>
                  </div>
                  <span className="font-mono text-sm tabular-nums" style={{ color: BONE }}>
                    {money(s.cost)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-2 font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
              Median session {money(usage.highlights.medianSession)} · average {money(usage.highlights.avgSession)}
            </div>
          </Reveal>
        </div>

        <footer className="flex flex-wrap items-start justify-between gap-8 py-8 font-mono text-sm uppercase leading-relaxed tracking-[0.08em]" style={{ color: MUTED }}>
          <div>
            Source: npx ccusage daily monthly weekly session blocks --json
            <br />
            Generated {clockLabel(usage.generatedAt)} · unrounded · list floor + labeled est.
          </div>
          <div className="text-right">
            <span style={{ color: GOLD }}>Plate 00</span> · Command deck
            <br />
            {usage.totals.unpricedCount} unpriced models: $0 list floor · est. in headline
          </div>
        </footer>
      </div>
    </div>
  );
}
