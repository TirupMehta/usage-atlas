import { useMemo } from "react";
import { usage, cumulative } from "../lib/data";
import { compact, money, monthLabel, pct, shortDate, clockLabel, numberWord } from "../lib/format";

const PAPER = "#0A1B2E";
const LINE = "rgba(126,196,255,0.34)";
const LINE_SOFT = "rgba(126,196,255,0.14)";
const CYAN = "#7EC4FF";
const TEXT = "#CFE6FA";

function Fig({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-2">
      <span className="shrink-0 font-mono text-sm tracking-[0.2em]" style={{ color: CYAN }}>
        FIG. {n}
      </span>
      <span className="hidden h-px flex-1 sm:block" style={{ background: LINE_SOFT }} />
      <span className="w-full font-mono text-sm uppercase tracking-[0.16em] sm:w-auto sm:text-right" style={{ color: "rgba(207,230,250,0.68)" }}>
        {children}
      </span>
    </div>
  );
}

/** Technical drawing curve, drawn with tick marks along the baseline. */
function Plot() {
  const cum = useMemo(() => cumulative(), []);
  const W = 1000;
  const H = 260;
  const padL = 54;
  const padB = 30;
  const max = cum[cum.length - 1].value;
  const pts = cum.map((c, i) => ({
    x: padL + (i / (cum.length - 1)) * (W - padL - 16),
    y: 14 + (1 - c.value / max) * (H - 14 - padB),
  }));
  const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const area = `${d} L ${pts[pts.length - 1].x} ${H - padB} L ${pts[0].x} ${H - padB} Z`;

  return (
    <div className="pane w-full overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="Cumulative expenditure over time" style={{ display: "block", minWidth: 1000 }}>
        <defs>
          <pattern id="hatch" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="6" stroke={CYAN} strokeOpacity="0.22" strokeWidth="1" />
          </pattern>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = 14 + t * (H - 14 - padB);
          return (
            <g key={t}>
              <line x1={padL} x2={W - 16} y1={y} y2={y} stroke={LINE_SOFT} strokeWidth="1" strokeDasharray="2 6" />
              <text x={padL - 10} y={y + 3} textAnchor="end" fontSize="12" fill={CYAN} fillOpacity="0.65" fontFamily="var(--font-mono)">
                {Math.round(max * (1 - t))}
              </text>
            </g>
          );
        })}
        <path d={area} fill="url(#hatch)" />
        <path d={d} fill="none" stroke={CYAN} strokeWidth="1.6" />
        {pts
          .filter((_, i) => i % 12 === 0)
          .map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="2.2" fill={PAPER} stroke={CYAN} strokeWidth="1.4" />
          ))}
        {/* baseline ticks */}
        {cum
          .filter((_, i) => i % 14 === 0)
          .map((c, i) => {
            const x = padL + ((i * 14) / (cum.length - 1)) * (W - padL - 16);
            return (
              <g key={c.date}>
                <line x1={x} x2={x} y1={H - padB} y2={H - padB + 4} stroke={CYAN} strokeOpacity="0.5" />
                <text x={x} y={H - 10} textAnchor="middle" fontSize="12" fill={CYAN} fillOpacity="0.55" fontFamily="var(--font-mono)">
                  {shortDate(c.date)}
                </text>
              </g>
            );
          })}
      </svg>
    </div>
  );
}

export default function Blueprint() {
  const maxModel = Math.max(...usage.models.map((m) => m.cost), 1);

  return (
    <div
      className="min-h-dvh pb-8"
      style={{
        background: PAPER,
        color: TEXT,
        backgroundImage: `linear-gradient(${LINE_SOFT} 1px, transparent 1px), linear-gradient(90deg, ${LINE_SOFT} 1px, transparent 1px)`,
        backgroundSize: "48px 48px",
      }}
    >
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-8">
        {/* sheet frame */}
        <div className="relative mt-8 border" style={{ borderColor: LINE }}>
          {/* registration marks */}
          {[
            "left-0 top-0",
            "right-0 top-0",
            "left-0 bottom-0",
            "right-0 bottom-0",
          ].map((pos) => (
            <span key={pos} className={`absolute ${pos} size-2 -m-2 border`} style={{ borderColor: CYAN, background: PAPER }} />
          ))}

          <header className="flex flex-wrap items-start justify-between gap-4 border-b px-4 py-4" style={{ borderColor: LINE }}>
            <div>
              <div className="font-mono text-sm uppercase tracking-[0.28em]" style={{ color: CYAN }}>
                Sheet 04 of 10 · Rev C
              </div>
 <h1 className="mt-2 text-base font-medium tracking-tight" style={{ color:"#EAF5FF" }}>
                Coding agent expenditure
              </h1>
              <div className="mt-2 font-mono text-sm tracking-wide" style={{ color: "rgba(207,230,250,0.68)" }}>
                Assembly of {numberWord(usage.agents.length)} CLI agents over {usage.window.calendarDays} days
              </div>
              <div className="mt-2 font-mono text-sm tracking-wide" style={{ color: "rgba(207,230,250,0.68)" }}>
                Headline = {money(usage.totals.listCost ?? usage.totals.cost)} list floor + labeled ~
                {money(usage.totals.estimatedUnpricedCost ?? 0)} est. ({usage.totals.unpricedCount} unpriced models at $0
                on the floor)
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 font-mono text-sm" style={{ color: "rgba(207,230,250,0.68)" }}>
              <span>PROJECT</span>
              <span style={{ color: TEXT }}>usage-atlas</span>
              <span>SCALE</span>
              <span style={{ color: TEXT }}>1 : 1</span>
              <span>DRAWN</span>
              <span style={{ color: TEXT }}>{shortDate(usage.window.end)}</span>
              <span>UNITS</span>
              <span style={{ color: TEXT }}>USD / TOKENS</span>
            </div>
          </header>

          {/* dimension line + hero */}
          <div className="px-4 py-8">
            <div className="flex items-center gap-2 font-mono text-sm uppercase tracking-[0.2em]" style={{ color: CYAN }}>
              <span className="h-2 w-px" style={{ background: CYAN }} />
              <span>Total expenditure</span>
              <span className="h-px flex-1" style={{ background: LINE }} />
              <span>{money(usage.totals.cost)}</span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="text-sm font-mono uppercase tracking-[0.2em]" style={{ color: "rgba(207,230,250,0.68)" }}>
                  USD
                </div>
                <div className="mt-2 text-display font-light tracking-[-0.04em] tabular-nums" style={{ color: "#FFFFFF" }}>
                  {money(usage.totals.cost)}
                </div>

                <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-2">
                  {[
                    ["Total tokens", compact(usage.totals.tokens, 2)],
                    ["Output tokens", compact(usage.totals.output, 2)],
                    ["Cache reads", compact(usage.totals.cacheRead, 2)],
                    ["Cache ratio", pct(usage.totals.cacheHit)],
                    ["Sessions", String(usage.totals.sessions)],
                    ["Models", String(usage.totals.models)],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-2 border-b pb-2" style={{ borderColor: LINE_SOFT }}>
                      <span className="font-mono text-sm uppercase tracking-wider" style={{ color: "rgba(207,230,250,0.68)" }}>
                        {k}
                      </span>
                      <span className="font-mono text-sm tabular-nums" style={{ color: TEXT }}>
                        {v}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* title block */}
              <div className="lg:col-span-5">
                <div className="border" style={{ borderColor: LINE }}>
                  <div className="border-b px-2 py-2 font-mono text-sm uppercase tracking-[0.24em]" style={{ borderColor: LINE, color: CYAN }}>
                    Title block
                  </div>
                  {[
                    ["Material", "agent transcripts"],
                    ["Finish", "list floor + labeled est."],
                    ["Tolerance", "±0 USD"],
                    ["Notes", `${usage.totals.unpricedCount} unpriced · $0 floor`],
                  ].map(([k, v], i) => (
                    <div
                      key={k}
                      className="grid grid-cols-[96px_1fr] gap-2 px-2 py-2 font-mono text-sm"
                      style={{ borderTop: i === 0 ? "none" : `1px solid ${LINE_SOFT}` }}
                    >
                      <span style={{ color: "rgba(207,230,250,0.68)" }}>{k}</span>
                      <span style={{ color: TEXT }}>{v}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-end gap-2" aria-hidden>
                  {Array.from({ length: 34 }).map((_, i) => (
                    <span key={i} className="flex-1" style={{ height: i % 5 === 0 ? 10 : 5, background: LINE }} />
                  ))}
                </div>
                <div className="mt-2 flex justify-between font-mono text-sm" style={{ color: "rgba(207,230,250,0.68)" }}>
                  <span>0</span>
                  <span>scale bar · 34 units</span>
                  <span>100</span>
                </div>
              </div>
            </div>
          </div>

          {/* plot */}
          <div className="border-t px-4 py-8" style={{ borderColor: LINE }}>
            <Fig n="01">Cumulative expenditure over time</Fig>
            <div className="mb-2 font-mono text-sm uppercase tracking-[0.08em] lg:hidden" style={{ color: "rgba(207,230,250,0.68)" }}>
              Scroll the plot horizontally →
            </div>
            <Plot />
          </div>

          {/* parts list */}
          <div className="border-t px-4 py-8" style={{ borderColor: LINE }}>
            <Fig n="02">Parts list · models by cost</Fig>
            <div className="grid grid-cols-1 gap-x-8 gap-y-0 sm:grid-cols-2">
              {usage.models.slice(0, 12).map((m, i) => (
                <div key={m.name} className="flex items-center gap-2 border-b py-2" style={{ borderColor: LINE_SOFT }}>
                  <span className="w-6 font-mono text-sm" style={{ color: "rgba(207,230,250,0.68)" }}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1 truncate font-mono text-sm" style={{ color: TEXT }}>
                    {m.name}
                  </span>
                  <span className="hidden h-[3px] w-16 sm:block" style={{ background: LINE_SOFT }}>
                    <span className="block h-full" style={{ width: `${(m.cost / maxModel) * 100}%`, background: CYAN }} />
                  </span>
                  <span className="w-16 shrink-0 text-right font-mono text-sm tabular-nums" style={{ color: CYAN }}>
                    {m.cost > 0 ? money(m.cost) : "—"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* agents + months */}
          <div className="grid grid-cols-1 border-t sm:grid-cols-2" style={{ borderColor: LINE }}>
            <div className="border-b px-4 py-8 sm:border-b-0 sm:border-r" style={{ borderColor: LINE }}>
              <Fig n="03">Agent assemblies</Fig>
              <div className="space-y-2">
                {usage.agents.map((a) => (
                  <div key={a.id}>
                    <div className="flex items-baseline justify-between font-mono text-sm">
                      <span style={{ color: TEXT }}>{a.label}</span>
                      <span style={{ color: CYAN }}>{money(a.cost)}</span>
                    </div>
                    <div className="mt-2 flex h-3 gap-2">
                      {Array.from({ length: 40 }).map((_, i) => (
                        <span
                          key={i}
                          className="flex-1"
                          style={{
                            background: i / 40 < a.share ? CYAN : "transparent",
                            border: `1px solid ${i / 40 < a.share ? CYAN : LINE_SOFT}`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-4 py-8">
              <Fig n="04">Monthly distribution</Fig>
              <div className="space-y-2">
                {usage.monthly.map((m) => (
                  <div key={m.period} className="flex items-center gap-2 font-mono text-sm">
                    <span className="w-14" style={{ color: "rgba(207,230,250,0.68)" }}>
                      {monthLabel(m.period).toUpperCase()}
                    </span>
                    <span className="flex-1" style={{ borderBottom: `1px dashed ${LINE}` }}>
                      <span
                        className="block h-[3px]"
                        style={{ width: `${(m.cost / Math.max(...usage.monthly.map((x) => x.cost), 1)) * 100}%`, background: CYAN }}
                      />
                    </span>
                    <span className="w-16 text-right tabular-nums" style={{ color: TEXT }}>
                      {m.cost > 0 ? money(m.cost) : "—"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2 font-mono text-sm uppercase tracking-[0.2em]" style={{ borderColor: LINE, color: "rgba(207,230,250,0.68)" }}>
            <span>Drawn {clockLabel(usage.generatedAt)} · not to scale</span>
            <span style={{ color: CYAN }}>Page 04 · Blueprint</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
