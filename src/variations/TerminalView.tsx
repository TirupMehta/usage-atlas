import { useEffect, useMemo, useRef, useState } from "react";
import { usage, cumulative } from "../lib/data";
import { compact, money, monthLabel, pct, shortDate, clockLabel } from "../lib/format";

const LIME = "#B6F24A";
const BG = "#07080A";
const DIM = "#8A938E";
const TEXT = "#C3CCC7";

const BLOCKS = ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];
const TABS = ["daily", "models", "sessions"] as const;
type Tab = (typeof TABS)[number];

function spark(values: number[], width = 56): string {
  const max = Math.max(...values, 1);
  // resample to width
  const out: string[] = [];
  for (let i = 0; i < width; i++) {
    const start = Math.floor((i / width) * values.length);
    const end = Math.max(start + 1, Math.floor(((i + 1) / width) * values.length));
    const slice = values.slice(start, end);
    const v = slice.length ? Math.max(...slice) : 0;
    const idx = Math.min(7, Math.floor((v / max) * 7.999));
    out.push(v <= 0 ? "·" : BLOCKS[idx]);
  }
  return out.join("");
}

function bar(value: number, max: number, width: number): string {
  const n = Math.max(0, Math.round((value / max) * width));
  return "█".repeat(n) + "·".repeat(Math.max(0, width - n));
}

function AsciiBar({ value, max, width, color = LIME }: { value: number; max: number; width: number; color?: string }) {
  const n = Math.max(0, Math.round((value / max) * width));
  return (
    <span className="whitespace-pre">
      <span style={{ color }}>{"█".repeat(n)}</span>
      <span style={{ color: "#222A26" }}>{"·".repeat(Math.max(0, width - n))}</span>
    </span>
  );
}

function Panel({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="border border-[#1E2421]" style={{ background: "#0A0C0D" }}>
      <header className="flex items-center justify-between border-b border-[#1E2421] px-4 py-2">
        <span className="text-sm uppercase tracking-[0.18em]" style={{ color: DIM }}>
          {title}
        </span>
        <span className="text-sm" style={{ color: DIM }}>
          {right}
        </span>
      </header>
      <div className="px-4 py-4">{children}</div>
    </section>
  );
}

function KV({ k, v, accent = false }: { k: string; v: string; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-[#161B18] py-2 last:border-0">
      <span className="text-sm uppercase tracking-[0.1em]" style={{ color: DIM }}>
        {k}
      </span>
      <span className="text-sm tabular-nums" style={{ color: accent ? LIME : TEXT }}>
        {v}
      </span>
    </div>
  );
}

export default function TerminalView() {
  const [tab, setTab] = useState<Tab>("daily");
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ daily: null, models: null, sessions: null });
  const cum = useMemo(() => cumulative(), []);
  const activeDays = usage.daily.filter((d) => d.active);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== "[" && e.key !== "]") return;
      const el = e.target as HTMLElement | null;
      if (el && (/input|textarea|select/i.test(el.tagName) || el.isContentEditable)) return;
      e.preventDefault();
      const i = TABS.indexOf(tab);
      const next = TABS[(i + (e.key === "]" ? 1 : TABS.length - 1)) % TABS.length];
      setTab(next);
      tabRefs.current[next]?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab]);

  const onTabKeys = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const i = TABS.indexOf(tab);
    const next =
      e.key === "Home"
        ? TABS[0]
        : e.key === "End"
          ? TABS[TABS.length - 1]
          : TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  const heat = useMemo(() => {
    const first = new Date(`${usage.daily[0].date}T00:00:00Z`).getUTCDay();
    const cells: (number | null)[] = Array.from({ length: first }, () => null);
    for (const d of usage.daily) cells.push(d.cost);
    while (cells.length % 7 !== 0) cells.push(null);
    const weeks = cells.length / 7;
    const max = Math.max(...usage.daily.map((d) => d.cost), 1);
    const rows: string[] = [];
    for (let dow = 0; dow < 7; dow++) {
      let line = "";
      for (let w = 0; w < weeks; w++) {
        const v = cells[w * 7 + dow];
        if (v === null || v === undefined) line += " ";
        else if (v <= 0) line += "·";
        else {
          const t = v / max;
          line += t < 0.15 ? "░" : t < 0.35 ? "▒" : t < 0.65 ? "▓" : "█";
        }
      }
      rows.push(line);
    }
    return { rows, weeks };
  }, []);

  const maxMonth = Math.max(...usage.monthly.map((m) => m.cost), 1);
  const sortedModels = [...usage.models].sort((a, b) => b.cost - a.cost);

  return (
    <div className="min-h-dvh pb-8" style={{ background: BG, color: TEXT, fontFamily: "var(--font-mono)" }}>
      <h1 className="sr-only">Phosphor terminal</h1>
      {/* window chrome */}
      <div className="sticky top-0 z-30 border-b border-[#1E2421] backdrop-blur-md" style={{ background: "rgba(7,8,10,0.9)" }}>
        <div className="mx-auto flex max-w-[1240px] items-center gap-4 px-4 py-2 sm:px-8">
          <div className="flex gap-2">
            <span className="size-2.5 rounded-full bg-[#FF5F57]/80" />
            <span className="size-2.5 rounded-full bg-[#FEBC2E]/80" />
            <span className="size-2.5 rounded-full bg-[#28C840]/80" />
          </div>
          <span className="text-sm tracking-wide" style={{ color: DIM }}>
            ~/usage — zsh — 118×42
          </span>
          <span className="ml-auto hidden text-sm sm:block" style={{ color: DIM }}>
            {shortDate(usage.window.start)} → {shortDate(usage.window.end)}
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-8">
        {/* prompt */}
        <div className="space-y-2 text-sm leading-relaxed">
          <div>
            <span style={{ color: LIME }}>➜</span> <span style={{ color: "#7C8CFF" }}>~/usage</span>{" "}
            <span style={{ color: DIM }}>git:(</span>
            <span style={{ color: LIME }}>main</span>
            <span style={{ color: DIM }}>)</span> npx ccusage daily monthly session blocks --json
          </div>
          <div style={{ color: DIM }}>
            parsing 5 exports · {usage.window.activeDays} records
            <span className="hidden sm:inline"> · {usage.totals.sessions} sessions · {usage.totals.models} models</span>
            <span className="sm:hidden">
              <br />
              {usage.totals.sessions} sessions · {usage.totals.models} models
            </span>
          </div>
        </div>

        {/* banner */}
        <div className="mt-8 border border-[#1E2421]">
          <div className="flex flex-wrap items-end justify-between gap-8 border-b border-[#1E2421] px-4 py-4" style={{ background: "#0D1110" }}>
            <pre className="text-sm leading-[1.12] tracking-[0.04em]" style={{ color: LIME }}>
              {`█   █  ████  ███  ████  █████
█   █ █     █   █ █    █
█   █  ███  █████ █  ██ ████
█   █     █ █   █ █   █ █
 ███  ████  █   █  ███  █████`}
            </pre>
            <div className="grid grid-cols-[auto_auto] gap-x-8 gap-y-2 text-sm leading-tight">
              {[
                ["report", "lifetime"],
                ["window", `${usage.window.calendarDays} days`],
                ["active", `${usage.window.activeDays} days`],
                ["agents", String(usage.agents.length)],
                ["models", String(usage.totals.models)],
                ["sessions", String(usage.totals.sessions)],
              ].map(([k, v]) => (
                <div key={k} className="contents">
                  <span style={{ color: DIM }}>{k}</span>
                  <span className="text-right" style={{ color: TEXT }}>
                    {v}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 divide-y divide-[#1E2421] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="px-4 py-8">
              <div className="text-sm uppercase tracking-[0.22em]" style={{ color: DIM }}>
                total spend
              </div>
              <div className="mt-2 text-display tracking-tight tabular-nums" style={{ color: LIME }}>
                {money(usage.totals.cost)}
              </div>
              <div className="mt-2 text-sm" style={{ color: DIM }}>
                {money(usage.totals.costPerActiveDay)}/active day
              </div>
            </div>
            <div className="px-4 py-8">
              <div className="text-sm uppercase tracking-[0.22em]" style={{ color: DIM }}>
                tokens
              </div>
              <div className="mt-2 text-display tracking-tight tabular-nums" style={{ color: TEXT }}>
                {compact(usage.totals.tokens, 2)}
              </div>
              <div className="mt-2 text-sm" style={{ color: DIM }}>
                {compact(usage.totals.output, 2)} output
              </div>
            </div>
            <div className="px-4 py-8">
              <div className="text-sm uppercase tracking-[0.22em]" style={{ color: DIM }}>
                cache hit
              </div>
              <div className="mt-2 text-display tracking-tight tabular-nums" style={{ color: TEXT }}>
                {pct(usage.totals.cacheHit)}
              </div>
              <div className="mt-2 text-sm" style={{ color: DIM }}>
                {compact(usage.totals.cacheRead, 2)} cached
              </div>
            </div>
          </div>
        </div>

        {/* tabs */}
        <div
          role="tablist"
          aria-label="Terminal sections"
          onKeyDown={onTabKeys}
          className="mt-8 flex flex-wrap items-center gap-2 border-b border-[#1E2421]"
        >
          {TABS.map((t) => (
            <button
              key={t}
              ref={(el) => {
                tabRefs.current[t] = el;
              }}
              type="button"
              role="tab"
              id={`terminal-tab-${t}`}
              aria-selected={tab === t}
              aria-controls={`terminal-panel-${t}`}
              tabIndex={tab === t ? 0 : -1}
              onClick={() => setTab(t)}
              className="relative px-2 py-2 text-sm uppercase tracking-[0.16em] transition-colors duration-300 ease-fluid"
              style={{ color: tab === t ? LIME : DIM }}
            >
              {tab === t && <span className="absolute inset-x-0 -bottom-px h-[2px]" style={{ background: LIME }} />}
              {t}
            </button>
          ))}
          <span className="ml-auto pb-2 text-sm" style={{ color: DIM }}>
            [ ] switch · real data
          </span>
        </div>

        {tab === "daily" && (
          <div
            role="tabpanel"
            id="terminal-panel-daily"
            aria-labelledby="terminal-tab-daily"
            className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-12"
          >
            <div className="flex flex-col lg:col-span-8">
              <Panel title="spend — cumulative" right={`${cum.length} days`}>
                <pre className="overflow-x-auto text-sm leading-[1.35]" style={{ color: LIME }}>
                  {spark(cum.map((c) => c.value), 64)}
                </pre>
                <div className="mt-2 flex justify-between text-sm" style={{ color: DIM }}>
                  <span>{shortDate(usage.window.start)}</span>
                  <span>{shortDate(usage.window.end)}</span>
                </div>
                <div className="mt-4 border-t border-[#161B18] pt-2 text-sm leading-relaxed" style={{ color: DIM }}>
                  <div>
                    <span style={{ color: TEXT }}>max</span> {money(usage.totals.cost)} ·{" "}
                    <span style={{ color: TEXT }}>peak</span> {money(usage.highlights.peakCost.cost)} on{" "}
                    {shortDate(usage.highlights.peakCost.date)}
                  </div>
                  <div className="mt-2">
                    <span style={{ color: TEXT }}>streak</span> {usage.highlights.bestStreak}d best /{" "}
                    {usage.highlights.currentStreak}d current
                  </div>
                </div>
              </Panel>

              <div className="mt-4 flex-1">
                <Panel title={`daily spend — last ${activeDays.length} active days`} right="usd">
                  <pre className="overflow-x-auto text-sm leading-[1.5]" style={{ color: "#7C8CFF" }}>
                    {spark(activeDays.map((d) => d.cost), 64)}
                  </pre>
                  <div className="mt-2 grid grid-cols-3 gap-2 border-t border-[#161B18] pt-2 text-sm">
                    <div>
                      <div style={{ color: DIM }}>median day</div>
                      <div style={{ color: TEXT }}>{money([...activeDays].sort((a, b) => a.cost - b.cost)[Math.floor(activeDays.length / 2)].cost)}</div>
                    </div>
                    <div>
                      <div style={{ color: DIM }}>busiest</div>
                      <div style={{ color: TEXT }}>{money(usage.highlights.peakCost.cost)}</div>
                    </div>
                    <div>
                      <div style={{ color: DIM }}>quietest</div>
                      <div style={{ color: TEXT }}>{money(Math.min(...activeDays.map((d) => d.cost)))}</div>
                    </div>
                  </div>
                </Panel>
              </div>

              <div className="mt-4">
                <Panel title="reading the numbers" right="notes">
                  <div className="space-y-2 text-sm leading-relaxed" style={{ color: DIM }}>
                    <p>
                      <span style={{ color: LIME }}>&gt;</span> Cache reads cover{" "}
                      <span style={{ color: TEXT }}>{pct(usage.totals.cacheHit)}</span> of billed input. Fresh input is only{" "}
                      <span style={{ color: TEXT }}>{compact(usage.totals.input, 2)}</span> tokens against{" "}
                      <span style={{ color: TEXT }}>{compact(usage.totals.cacheRead, 2)}</span> served from cache.
                    </p>
                    <p>
                      <span style={{ color: LIME }}>&gt;</span> Output is{" "}
                      <span style={{ color: TEXT }}>{pct(usage.totals.output / usage.totals.billedTokens, 2)}</span> of volume
                      but it is the token class you actually pay full rate for.
                    </p>
                    <p>
                      <span style={{ color: LIME }}>&gt;</span> The ten most expensive days carry{" "}
                      <span style={{ color: TEXT }}>
                        {pct(
                          [...activeDays]
                            .sort((a, b) => b.cost - a.cost)
                            .slice(0, 10)
                            .reduce((a, d) => a + d.cost, 0) / usage.totals.cost,
                          0,
                        )}
                      </span>{" "}
                      of all spend.
                    </p>
                    <p>
                      <span style={{ color: LIME }}>&gt;</span> {usage.totals.unpricedCount} models have no published rate and
                      count as $0 on the {money(usage.totals.listCost ?? usage.totals.cost)} list floor, while the headline
                  adds a labeled ~{money(usage.totals.estimatedUnpricedCost ?? 0)} mid-tier estimate.
                    </p>
                  </div>
                </Panel>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-4">
              <Panel title="totals">
                <KV k="spend" v={money(usage.totals.cost)} accent />
                <KV k="tokens" v={compact(usage.totals.tokens, 2)} />
                <KV k="input" v={compact(usage.totals.input, 2)} />
                <KV k="output" v={compact(usage.totals.output, 2)} />
                <KV k="cache read" v={compact(usage.totals.cacheRead, 2)} />
                <KV k="cache write" v={compact(usage.totals.cacheCreation, 2)} />
                <KV k="sessions" v={String(usage.totals.sessions)} />
                <KV k="models" v={String(usage.totals.models)} />
              </Panel>

              <Panel title="by agent">
                {usage.agents.map((a) => (
                  <div key={a.id} className="border-b border-[#161B18] py-2 last:border-0">
                    <div className="flex items-baseline justify-between">
                      <span style={{ color: TEXT }}>{a.label.toLowerCase()}</span>
                      <span style={{ color: LIME }}>{money(a.cost)}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-sm">
                      <AsciiBar value={a.share} max={1} width={24} />
                      <span style={{ color: DIM }}>{pct(a.share, 0)}</span>
                    </div>
                    <div className="text-sm" style={{ color: DIM }}>
                      {compact(a.tokens, 2)} tok · {a.sessions} sessions
                    </div>
                  </div>
                ))}
              </Panel>
            </div>
          </div>
        )}

        {tab === "daily" && (
          <div role="region" aria-label="Activity calendar" className="mt-4">
            <Panel title={`calendar — ${usage.window.calendarDays} day window`} right="░▒▓█">
              <div className="grid grid-cols-1 gap-x-8 gap-y-8 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <pre className="overflow-x-auto overflow-y-hidden text-sm leading-none" style={{ color: LIME }}>
                    {heat.rows.join("\n")}
                  </pre>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm" style={{ color: DIM }}>
                    <span>· none</span>
                    <span>░ &lt;$5</span>
                    <span>▒ &lt;$15</span>
                    <span>▓ &lt;$30</span>
                    <span>█ $30+</span>
                  </div>
                  <div className="mt-2 text-sm" style={{ color: DIM }}>
                    {usage.window.activeDays} active / {usage.window.calendarDays} calendar · peak{" "}
                    {money(usage.highlights.peakCost.cost)}
                  </div>
                </div>
                <div className="lg:col-span-4">
                  <div className="mb-2 text-sm uppercase tracking-[0.18em]" style={{ color: DIM }}>
                    heaviest days
                  </div>
                  <div className="space-y-2">
                    {[...activeDays]
                      .sort((a, b) => b.cost - a.cost)
                      .slice(0, 7)
                      .map((d) => (
                        <div key={d.date} className="flex items-baseline gap-2 text-sm">
                          <span className="w-12" style={{ color: DIM }}>
                            {shortDate(d.date)}
                          </span>
                          <span className="flex-1">
                            <AsciiBar value={d.cost} max={usage.highlights.peakCost.cost} width={12} />
                          </span>
                          <span className="w-14 text-right tabular-nums" style={{ color: TEXT }}>
                            {money(d.cost)}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
                <div className="lg:col-span-3">
                  <div className="mb-2 text-sm uppercase tracking-[0.18em]" style={{ color: DIM }}>
                    monthly
                  </div>
                  <div className="space-y-2 text-sm">
                    {usage.monthly.map((m) => {
                      const label = monthLabel(m.period).slice(0, 3).toLowerCase();
                      return (
                        <div key={m.period} className="flex items-center gap-2">
                          <span className="w-7" style={{ color: DIM }}>
                            {label}
                          </span>
                          <span className="flex-1">
                            <AsciiBar value={m.cost} max={maxMonth} width={8} />
                          </span>
                          <span className="w-14 text-right tabular-nums" style={{ color: TEXT }}>
                            {m.cost > 0 ? money(m.cost) : "—"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Panel>
          </div>
        )}

        {tab === "models" && (
          <div role="tabpanel" id="terminal-panel-models" aria-labelledby="terminal-tab-models" className="mt-8">
            <Panel title="model breakdown" right={`${usage.totals.models} entries`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-sm">
                  <thead>
                    <tr style={{ color: DIM }} className="border-b border-[#1E2421] text-left">
                      <th className="py-2 pr-2 font-normal">idx</th>
                      <th className="py-2 pr-2 font-normal">model</th>
                      <th className="py-2 pr-2 text-right font-normal">cost</th>
                      <th className="py-2 pr-2 text-right font-normal">tokens</th>
                      <th className="py-2 pr-2 text-right font-normal">output</th>
                      <th className="py-2 text-right font-normal">days</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedModels.map((m, i) => (
                      <tr key={m.name} className="border-b border-[#131816] transition-colors duration-300 hover:bg-[#101614]">
                        <td className="py-2 pr-2" style={{ color: DIM }}>
                          {String(i + 1).padStart(2, "0")}
                        </td>
                        <td className="py-2 pr-2" style={{ color: TEXT }}>
                          {m.name}
                          {m.unpriced && <span style={{ color: DIM }}> ·free</span>}
                        </td>
                        <td className="py-2 pr-2 text-right tabular-nums" style={{ color: m.cost > 0 ? LIME : DIM }}>
                          {m.cost > 0 ? money(m.cost) : "—"}
                        </td>
                        <td className="py-2 pr-2 text-right tabular-nums" style={{ color: TEXT }}>
                          {compact(m.tokens, 2)}
                        </td>
                        <td className="py-2 pr-2 text-right tabular-nums" style={{ color: DIM }}>
                          {compact(m.output, 2)}
                        </td>
                        <td className="py-2 text-right tabular-nums" style={{ color: DIM }}>
                          {m.days}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-2 text-sm" style={{ color: DIM }}>
                note: {usage.totals.unpricedCount} models have no published rate; $0 on the{" "}
                {money(usage.totals.listCost ?? usage.totals.cost)} list floor, ~
                {money(usage.totals.estimatedUnpricedCost ?? 0)} est. in headline.
              </div>
            </Panel>
          </div>
        )}

        {tab === "sessions" && (
          <div
            role="tabpanel"
            id="terminal-panel-sessions"
            aria-labelledby="terminal-tab-sessions"
            className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-12"
          >
            <div className="lg:col-span-8">
              <Panel title="sessions — top 20 by cost" right={`${usage.totals.sessions} total`}>
                <div className="space-y-2">
                  {usage.sessions.slice(0, 20).map((s, i) => (
                    <div key={s.id} className="group">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm" style={{ color: TEXT }}>
                          <span style={{ color: DIM }}>{String(i + 1).padStart(2, "0")} </span>
                          {s.shortId}
                          <span style={{ color: DIM }}> · {s.agent}</span>
                        </span>
                        <span className="shrink-0 tabular-nums" style={{ color: LIME }}>
                          {money(s.cost)}
                        </span>
                      </div>
                      <pre className="text-sm leading-tight" style={{ color: "#7C8CFF" }}>
                        {bar(s.cost, usage.sessions[0].cost, 52)}
                      </pre>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
            <div className="lg:col-span-4">
              <Panel title="distribution">
                <KV k="mean" v={money(usage.highlights.avgSession)} accent />
                <KV k="median" v={money(usage.highlights.medianSession)} />
                <KV k="max" v={money(usage.sessions[0].cost)} />
                <KV k="> $10" v={String(usage.sessions.filter((s) => s.cost > 10).length)} />
                <KV k="< $1" v={String(usage.sessions.filter((s) => s.cost < 1).length)} />
                <KV k="zero cost" v={String(usage.sessions.filter((s) => s.cost === 0).length)} />
              </Panel>
            </div>
          </div>
        )}

        {/* footer */}
        <div className="mt-8 border-t border-[#1E2421] pt-4 text-sm leading-relaxed" style={{ color: DIM }}>
          <div>
            <span style={{ color: LIME }}>➜</span> generated {clockLabel(usage.generatedAt)} · Page 02 · terminal
          </div>
          <div className="mt-2">
            -- end of report --<span className="ml-2 inline-block h-3 w-2 animate-pulse align-middle" style={{ background: LIME }} />
          </div>
        </div>
      </div>
    </div>
  );
}
