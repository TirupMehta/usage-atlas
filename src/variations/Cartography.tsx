import { usage } from "../lib/data";
import { compact, money, monthLabel, pct, shortDate, clockLabel, numberWord, capFirst } from "../lib/format";

const PAPER = "#E9DFC6";
const INK = "#3B2F1E";
const RED = "#7A3B2E";
const DIM = "rgba(59,47,30,0.72)";

function CompassRose() {
  return (
    <svg width="110" height="110" viewBox="0 0 110 110" aria-hidden>
      <circle cx="55" cy="55" r="50" fill="none" stroke={INK} strokeOpacity="0.35" strokeWidth="1" />
      <circle cx="55" cy="55" r="36" fill="none" stroke={INK} strokeOpacity="0.25" strokeWidth="1" />
      <circle cx="55" cy="55" r="22" fill="none" stroke={INK} strokeOpacity="0.2" strokeWidth="1" />
      <g transform="translate(55,55)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
          const r = 50;
          return (
            <line
              key={deg}
              x1={0}
              y1={-r}
              x2={0}
              y2={-(r - 6)}
              stroke={INK}
              strokeOpacity="0.6"
              strokeWidth={i % 2 === 0 ? 1.4 : 0.8}
              transform={`rotate(${deg})`}
            />
          );
        })}
        <polygon points="0,-46 6,0 0,6 -6,0" fill={RED} />
        <polygon points="0,46 6,0 0,-6 -6,0" fill={INK} fillOpacity="0.4" />
        <circle cx="0" cy="0" r="3" fill={INK} />
      </g>
      <text x="55" y="14" textAnchor="middle" fontSize="12" fill={INK} fontWeight="bold">
        N
      </text>
      <text x="55" y="104" textAnchor="middle" fontSize="12" fill={INK} opacity="0.8">
        S
      </text>
      <text x="104" y="59" textAnchor="middle" fontSize="12" fill={INK} opacity="0.8">
        E
      </text>
      <text x="6" y="59" textAnchor="middle" fontSize="12" fill={INK} opacity="0.8">
        W
      </text>
    </svg>
  );
}

function Contours({ cacheRead }: { cacheRead: number }) {
  // concentric, slightly irregular rings suggesting terrain
  const rings = [1, 0.82, 0.64, 0.46, 0.3, 0.16];
  return (
    <svg viewBox="0 0 400 400" width="100%" height="100%" aria-hidden>
      {rings.map((r, i) => {
        // wobble via sine
        const pts: string[] = [];
        const steps = 48;
        for (let s = 0; s <= steps; s++) {
          const a = (s / steps) * Math.PI * 2;
          const wobble = 1 + 0.06 * Math.sin(a * 3 + i) + 0.04 * Math.cos(a * 5 + i * 2);
          const rr = r * 180 * wobble;
          const x = 200 + Math.cos(a) * rr;
          const y = 200 + Math.sin(a) * rr * 0.85;
          pts.push(`${s === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
        }
        pts.push("Z");
        return (
          <path
            key={i}
            d={pts.join(" ")}
            fill="none"
            stroke={INK}
            strokeOpacity={0.35 + i * 0.05}
            strokeWidth={i === 0 ? 1.4 : 0.9}
            strokeDasharray={i % 2 === 0 ? "none" : "4 3"}
          />
        );
      })}
      {/* region labels */}
      <g fontSize="12" fill={INK} opacity="0.82">
        <text x="200" y="195" textAnchor="middle">
          cache
        </text>
        <text x="200" y="212" textAnchor="middle" fontSize="12" opacity="0.82">
          {compact(cacheRead, 2)} tokens
        </text>
      </g>
    </svg>
  );
}

export default function Cartography() {
  const maxMonth = Math.max(...usage.monthly.map((m) => m.cost), 1);

  return (
    <div className="min-h-dvh pb-8" style={{ background: PAPER, color: INK, fontFamily: "var(--font-serif)" }}>
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-8">
        {/* title block */}
        <header className="flex flex-wrap items-end justify-between gap-4 pt-8">
          <div>
            <div className="text-sm uppercase tracking-[0.34em]" style={{ color: DIM }}>
              Chart of a territory
            </div>
 <h1 className="mt-2 font-bold leading-[0.95] tracking-[-0.02em] text-display">
              The map of leverage
            </h1>
            <div className="mt-2 text-sm" style={{ color: DIM, textWrap: "pretty" }}>
              From the journal of a working programmer, <span className="whitespace-nowrap">{shortDate(usage.window.start)} – {shortDate(usage.window.end)}</span>
            </div>
          </div>
          <div className="ml-auto shrink-0">
            <CompassRose />
          </div>
        </header>

        <div className="mt-4 h-px" style={{ background: INK, opacity: 0.4 }} />

        {/* hero row */}
        <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="text-sm uppercase tracking-[0.3em]" style={{ color: DIM }}>
              Total expenditure
            </div>
            <div className="mt-2 text-display font-bold leading-none tracking-[-0.04em] tabular-nums" style={{ color: RED }}>
              {money(usage.totals.cost)}
            </div>
            <div className="mt-4 max-w-[52ch] text-sm leading-relaxed" style={{ color: DIM, textWrap: "pretty" }}>
              A territory of {usage.totals.tokens.toLocaleString("en-US")} tokens, mapped across {usage.window.activeDays}{" "}
              active days. {capFirst(numberWord(usage.agents.length))} agents held the ground.
            </div>

            <div className="mt-8 space-y-2">
              {usage.agents.map((a) => (
                <div key={a.id} className="flex items-baseline justify-between gap-2 border-b pb-2" style={{ borderColor: "rgba(59,47,30,0.2)" }}>
                  <span className="text-sm">{a.label}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-sm" style={{ color: DIM }}>
                      {pct(a.share, 0)}
                    </span>
                    <span className="text-sm font-bold tabular-nums">{money(a.cost)}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative lg:col-span-7">
            <div className="aspect-square w-full max-w-[480px] mx-auto">
              <Contours cacheRead={usage.totals.cacheRead} />
            </div>
            <div className="mt-2 flex items-center justify-center gap-4 text-sm uppercase tracking-[0.22em]" style={{ color: DIM }}>
              <span>Contour lines · spend density</span>
              <span>·</span>
              <span>Peak {money(usage.highlights.peakCost.cost)}</span>
            </div>
          </div>
        </section>

        {/* legend / regions */}
        <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="text-sm uppercase tracking-[0.3em]" style={{ color: DIM }}>
              Key
            </div>
            <ul className="mt-2 space-y-2 text-sm">
              {[
                ["Cache read", compact(usage.totals.cacheRead, 2), `${pct(usage.totals.cacheHit)} of billed input`],
                ["Input", compact(usage.totals.input, 2), "fresh tokens"],
                ["Output", compact(usage.totals.output, 2), "generated"],
                ["Cache write", compact(usage.totals.cacheCreation, 2), "warmth"],
              ].map(([k, v, n]) => (
                <li key={k} className="flex items-baseline justify-between gap-2 border-b pb-2" style={{ borderColor: "rgba(59,47,30,0.18)" }}>
                  <span>{k}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-sm" style={{ color: DIM }}>
                      {n}
                    </span>
                    <span className="font-bold tabular-nums">{v}</span>
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-4 border-t pt-2 text-sm leading-snug" style={{ color: DIM, borderColor: "rgba(59,47,30,0.18)" }}>
              {money(usage.totals.listCost ?? usage.totals.cost)} list floor (priced models at list rates) + labeled ~
              {money(usage.totals.estimatedUnpricedCost ?? 0)} est. for {usage.totals.unpricedCount} unpriced models
              counted at $0 on the floor.
            </p>

            <div className="mt-8">
              <div className="text-sm uppercase tracking-[0.3em]" style={{ color: DIM }}>
                Scale
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="flex h-2 flex-1" aria-hidden>
                  {[0.16, 0.32, 0.48, 0.64, 0.8].map((opacity) => (
                    <span key={opacity} className="flex-1" style={{ background: RED, opacity }} />
                  ))}
                </div>
                <span className="text-sm" style={{ color: DIM }}>
                  low → high
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="text-sm uppercase tracking-[0.3em]" style={{ color: DIM }}>
              Landmarks · models by spend
            </div>
            <ul className="mt-2 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
              {usage.models.slice(0, 12).map((m, i) => (
                <li key={m.name} className="flex items-baseline justify-between gap-2 border-b pb-2" style={{ borderColor: "rgba(59,47,30,0.15)" }}>
                  <span className="flex items-baseline gap-2">
                    <span className="text-sm tabular-nums" style={{ color: DIM }}>
                      {i + 1}.
                    </span>
                    <span className="truncate text-sm">{m.name}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold tabular-nums">{m.cost > 0 ? money(m.cost) : "—"}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* months as a strip */}
        <section className="mt-8">
          <div className="text-sm uppercase tracking-[0.3em]" style={{ color: DIM }}>
            The months' march
          </div>
          <div className="mt-4 flex h-28 items-end gap-2">
            {usage.monthly.map((m) => (
              <div key={m.period} className="flex h-full flex-1 flex-col justify-end gap-2">
                <span className="text-sm tabular-nums" style={{ color: DIM }}>
                  {m.cost > 0 ? `$${Math.round(m.cost)}` : ""}
                </span>
                <div
                  style={{
                    height: `${Math.max(2, (m.cost / maxMonth) * 90)}px`,
                    background: RED,
                    opacity: 0.85,
                  }}
                />
                <span className="text-sm uppercase tracking-wide" style={{ color: DIM }}>
                  {monthLabel(m.period).slice(0, 3)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* heaviest sessions */}
        <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="text-sm uppercase tracking-[0.3em]" style={{ color: DIM }}>
              Notable crossings
            </div>
            <div className="mt-2 text-display font-bold leading-none tracking-[-0.04em] tabular-nums" style={{ color: RED }}>
              {usage.highlights.bestStreak}
            </div>
            <div className="mt-2 text-sm" style={{ color: DIM }}>
              Consecutive active days. {usage.highlights.currentStreak} presently.
            </div>
          </div>
          <div className="lg:col-span-8">
            <div className="text-sm uppercase tracking-[0.3em]" style={{ color: DIM }}>
              Heaviest sessions
            </div>
            <ul className="mt-2 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
              {usage.sessions.slice(0, 8).map((s, i) => (
                <li key={s.id} className="flex items-baseline justify-between gap-2 border-b pb-2" style={{ borderColor: "rgba(59,47,30,0.15)" }}>
                  <span className="flex items-baseline gap-2">
                    <span className="text-sm tabular-nums" style={{ color: DIM }}>
                      {i + 1}.
                    </span>
                    <span className="truncate text-sm">{s.shortId}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold tabular-nums">{money(s.cost)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-sm uppercase tracking-[0.26em]" style={{ borderColor: INK, color: DIM }}>
          <span>Surveyed {clockLabel(usage.generatedAt)}</span>
          <span style={{ color: RED }}>Page 08 · Cartography</span>
        </footer>
      </div>
    </div>
  );
}
