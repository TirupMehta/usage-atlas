import { useId } from "react";
import type { Plate } from "../lib/plates";
import { usage } from "../lib/data";
import { compact, money, moneyParts, pct } from "../lib/format";

const MONO = "var(--font-mono)";
const SERIF = "var(--font-serif)";
const SANS = "var(--font-sans)";

type Tone = { bg: string; fg: string; accent: string };

/** Deterministic pseudo values for the miniature activity grids. */
const PULSE = [0.08, 0.2, 0.05, 0.4, 0.62, 0.3, 0.12, 0.74, 1, 0.55, 0.22, 0.35, 0.9, 0.48, 0.14, 0.3, 0.68, 0.86, 0.24, 0.5];

function Deck({ bg, fg, accent }: Tone) {
  const parts = moneyParts(usage.totals.cost);
  return (
    <>
      <rect width="200" height="125" fill={bg} />
      <rect x="8" y="7" width="3" height="3" fill={accent} />
      <text x="14" y="10" fontSize="3" fill={accent} fontFamily={MONO} letterSpacing=".7">
        USAGE ATLAS / PLATE 00
      </text>
      <text x="8" y="19" fontSize="3.2" fill={fg} fillOpacity=".5" fontFamily={MONO} letterSpacing=".4">
        COMMAND DECK
      </text>
      <line x1="8" y1="23" x2="192" y2="23" stroke={fg} strokeOpacity=".22" />

      <text x="8" y="50" fontSize="27" fill={fg} fontFamily={SERIF} letterSpacing="-1">
        {parts.whole}
        <tspan fontSize="8" dy="-10" fillOpacity=".45">
          .{parts.cents}
        </tspan>
      </text>
      <text x="8" y="57" fontSize="3" fill={fg} fillOpacity=".42" fontFamily={MONO} letterSpacing=".4">
        TOTAL SPEND ({money(usage.totals.listCost ?? usage.totals.cost)} LIST + EST.)
      </text>

      <polyline
        points="8,79 24,78 40,77 56,75 72,74 88,70 104,69 120,65 136,66 152,61 168,59 184,55 192,54"
        fill="none"
        stroke={accent}
        strokeWidth="1"
      />
      <line x1="8" y1="85" x2="192" y2="85" stroke={fg} strokeOpacity=".18" />

      {[
        ["TOKENS", compact(usage.totals.tokens, 2)],
        ["SESSIONS", String(usage.totals.sessions)],
        ["CACHE HIT", pct(usage.totals.cacheHit, 0)],
        ["MODELS", String(usage.totals.models)],
      ].map(([label, value], i) => (
        <g key={label}>
          <text x={8 + i * 46} y="93" fontSize="2.8" fill={fg} fillOpacity=".4" fontFamily={MONO} letterSpacing=".3">
            {label}
          </text>
          <text x={8 + i * 46} y="103" fontSize="9" fill={fg} fontFamily={SERIF}>
            {value}
          </text>
        </g>
      ))}

      <line x1="8" y1="110" x2="192" y2="110" stroke={fg} strokeOpacity=".18" />
      <text x="8" y="119" fontSize="3" fill={fg} fillOpacity=".45" fontFamily={MONO} letterSpacing=".4">
        {usage.agents.length} AGENTS · {compact(usage.totals.output, 1)} OUTPUT · {money(usage.totals.costPerActiveDay)} / DAY
      </text>
    </>
  );
}

function Ledger({ bg, fg, accent }: Tone) {
  const rows = [
    ["TOKENS", compact(usage.totals.tokens, 2)],
    ["OUTPUT", compact(usage.totals.output, 1)],
    ["PER DAY", money(usage.totals.costPerActiveDay)],
    ["CACHE HIT", pct(usage.totals.cacheHit)],
  ];
  return (
    <>
      <rect width="200" height="125" fill={bg} />
      <text x="10" y="11" fontSize="3.2" fill={accent} fontFamily={MONO} letterSpacing="1.1">
        USAGE LEDGER
      </text>
      <text x="190" y="11" textAnchor="end" fontSize="2.8" fill={fg} fillOpacity=".45" fontFamily={MONO}>
        {usage.window.activeDays} ACTIVE DAYS
      </text>
      <line x1="10" y1="15" x2="190" y2="15" stroke={fg} strokeWidth="1.4" />

      <text x="10" y="45" fontSize="27" fill={fg} fontFamily={SERIF} letterSpacing="-.8">
        {moneyParts(usage.totals.cost).whole}
        <tspan fontSize="8" dy="-7" fillOpacity=".4" fontFamily={MONO}>
          .{moneyParts(usage.totals.cost).cents}
        </tspan>
      </text>
      <line x1="10" y1="51" x2="190" y2="51" stroke={fg} strokeOpacity=".18" />
      <text x="10" y="59" fontSize="3.4" fill={fg} fillOpacity=".6" fontFamily={SERIF}>
        {usage.agents.length} agents, one invoice, totalled without rounding.
      </text>

      {rows.map(([label, value], i) => (
        <g key={label}>
          <text x="118" y={27 + i * 11} fontSize="2.8" fill={fg} fillOpacity=".42" fontFamily={MONO} letterSpacing=".3">
            {label}
          </text>
          <text x="190" y={27 + i * 11} textAnchor="end" fontSize="5" fill={fg} fontFamily={MONO}>
            {value}
          </text>
          <line x1="118" y1={30 + i * 11} x2="190" y2={30 + i * 11} stroke={fg} strokeOpacity=".13" />
        </g>
      ))}

      <line x1="10" y1="72" x2="190" y2="72" stroke={fg} strokeOpacity=".32" />
      {["MONTH", "SPEND", "SHARE"].map((h, i) => (
        <text key={h} x={[10, 108, 150][i]} y="78" fontSize="2.6" fill={fg} fillOpacity=".38" fontFamily={MONO} letterSpacing=".4">
          {h}
        </text>
      ))}
      {usage.monthly.slice(-4).map((m, i) => (
        <g key={m.period}>
          <text x="10" y={88 + i * 9} fontSize="3.4" fill={fg} fillOpacity=".7" fontFamily={SERIF}>
            {m.period}
          </text>
          <text x="126" y={88 + i * 9} textAnchor="end" fontSize="3.4" fill={fg} fontFamily={MONO}>
            {m.cost > 0 ? money(m.cost) : "—"}
          </text>
          <rect x="130" y={84 + i * 9} width="60" height="2" fill={fg} fillOpacity=".08" />
          <rect
            x="130"
            y={84 + i * 9}
            width={(m.cost / Math.max(...usage.monthly.map((x) => x.cost), 1)) * 60}
            height="2"
            fill={accent}
          />
        </g>
      ))}
    </>
  );
}

function Terminal({ bg, fg, accent }: Tone) {
  const BORDER = "#1E2421";
  const DIM = "#5A625E";
  return (
    <>
      <rect width="200" height="125" fill={bg} />
      <rect width="200" height="14" fill="#0A0C0D" />
      <circle cx="9" cy="7" r="2" fill="#FF5F57" fillOpacity=".8" />
      <circle cx="16" cy="7" r="2" fill="#FEBC2E" fillOpacity=".8" />
      <circle cx="23" cy="7" r="2" fill="#28C840" fillOpacity=".8" />
      <text x="33" y="8.5" fontSize="3.2" fill={DIM} fontFamily={MONO}>
        ~/usage — zsh
      </text>
      <text x="8" y="24" fontSize="4.6" fill={accent} fontFamily={MONO}>
        ➜ ~/usage
      </text>
      <text x="45" y="24" fontSize="3.6" fill={DIM} fontFamily={MONO}>
        npx ccusage daily monthly session --json
      </text>

      <rect x="8" y="30" width="184" height="40" fill="#0A0C0D" stroke={BORDER} />
      <rect x="8" y="30" width="184" height="8" fill="#0D1110" stroke={BORDER} />
      <text x="12" y="35.4" fontSize="3" fill={DIM} fontFamily={MONO} letterSpacing=".5">
        SPEND — CUMULATIVE
      </text>
      <text x="188" y="35.4" textAnchor="end" fontSize="3" fill={DIM} fontFamily={MONO}>
        {money(usage.totals.cost)}
      </text>
      {Array.from({ length: 38 }).map((_, i) => {
        const t = i / 37;
        const wave = 0.28 + 0.55 * t + 0.16 * Math.sin(i * 0.7);
        const h = 3 + Math.min(19, wave * 20);
        return (
          <rect
            key={i}
            x={12 + i * 4.6}
            y={65 - h}
            width="2.6"
            height={h}
            fill={accent}
            fillOpacity={0.32 + t * 0.6}
          />
        );
      })}

      <rect x="8" y="77" width="88" height="41" fill="#0A0C0D" stroke={BORDER} />
      <text x="12" y="83" fontSize="2.8" fill={DIM} fontFamily={MONO} letterSpacing=".5">
        CALENDAR
      </text>
      {Array.from({ length: 7 }).map((_, r) =>
        Array.from({ length: 22 }).map((__, c) => {
          const v = PULSE[(r * 22 + c) % PULSE.length];
          return (
            <rect
              key={`${r}-${c}`}
              x={12 + c * 3.6}
              y={87 + r * 4}
              width="2.8"
              height="2.8"
              fill={accent}
              fillOpacity={0.08 + v * 0.75}
            />
          );
        }),
      )}

      <rect x="103" y="77" width="89" height="41" fill="#0A0C0D" stroke={BORDER} />
      <text x="107" y="83" fontSize="2.8" fill={DIM} fontFamily={MONO} letterSpacing=".5">
        BY AGENT
      </text>
      {usage.agents.map((a, i) => (
        <g key={a.id}>
          <text x="107" y={90 + i * 6.4} fontSize="3.2" fill={fg} fontFamily={MONO}>
            {a.label.toLowerCase()}
          </text>
          <text x="188" y={90 + i * 6.4} textAnchor="end" fontSize="3.2" fill={accent} fontFamily={MONO}>
            {money(a.cost)}
          </text>
          <rect x="107" y={92 + i * 6.4} width="70" height="1.4" fill={fg} fillOpacity=".06" />
          <rect x="107" y={92 + i * 6.4} width={70 * a.share} height="1.4" fill={accent} fillOpacity=".8" />
        </g>
      ))}
      <rect x="142" y="118" width="4" height="2" fill={accent} />
    </>
  );
}

function Brutalist({ bg, fg, accent }: Tone) {
  const parts = moneyParts(usage.totals.cost);
  return (
    <>
      <rect width="200" height="125" fill={bg} />
      <text x="7" y="9" fontSize="3.2" fill={fg} fontFamily={MONO} letterSpacing="1.2">
        USAGE / AN AUDIT
      </text>
      <text x="193" y="9" textAnchor="end" fontSize="3.2" fill={fg} fontFamily={MONO} letterSpacing=".8">
        {usage.window.activeDays} ACTIVE DAYS
      </text>
      <rect x="7" y="13" width="186" height="3" fill={fg} />
      <text x="5" y="62" fontSize="38" fill={fg} fontFamily={SANS} fontWeight="700" letterSpacing="-2.2">
        {parts.whole.replace("$", "")}
        <tspan fontSize="10" dy="-13" letterSpacing="-.6">
          .{parts.cents}
        </tspan>
      </text>
      <text x="8" y="79" fontSize="3.4" fill={fg} fillOpacity=".55" fontFamily={MONO} letterSpacing=".8">
        DOLLARS, BILLED
      </text>

      {[
        ["TOKENS", compact(usage.totals.tokens, 2)],
        ["OUTPUT", compact(usage.totals.output, 1)],
        ["SESSIONS", String(usage.totals.sessions)],
        ["MODELS", String(usage.totals.models)],
      ].map(([label, value], i) => (
        <g key={label}>
          <text x="124" y={26 + i * 13} fontSize="3" fill={fg} fillOpacity=".45" fontFamily={MONO} letterSpacing=".5">
            {label}
          </text>
          <text x="193" y={26 + i * 13} textAnchor="end" fontSize="6.4" fill={fg} fontFamily={SANS} fontWeight="600">
            {value}
          </text>
          <line x1="124" y1={29.5 + i * 13} x2="193" y2={29.5 + i * 13} stroke={fg} strokeOpacity=".2" />
        </g>
      ))}

      <rect x="7" y="86" width="80" height="19" fill={accent} />
      <text x="12" y="94" fontSize="2.9" fill="#FFFFFF" fontFamily={MONO} letterSpacing=".7">
        {compact(usage.totals.tokens, 2)} TOKENS
      </text>
      <text x="12" y="100" fontSize="3.2" fill="#FFFFFF" fontFamily={MONO}>
        {pct(usage.totals.cacheHit)} FROM CACHE
      </text>
      <rect x="7" y="111" width="186" height="3" fill={fg} />
      {usage.agents.slice(0, 4).map((a, i) => (
        <g key={a.id}>
          <rect x={7 + i * 47} y="118" width="42" height="1.6" fill={fg} fillOpacity=".12" />
          <rect x={7 + i * 47} y="118" width={42 * a.share} height="1.6" fill={fg} />
          <text x={7 + i * 47} y="123.5" fontSize="2.4" fill={fg} fillOpacity=".55" fontFamily={MONO}>
            {a.label.slice(0, 8).toUpperCase()}
          </text>
        </g>
      ))}
    </>
  );
}

function Blueprint({ bg, fg, accent }: Tone) {
  const uid = useId().replace(/:/g, "");
  return (
    <>
      <rect width="200" height="125" fill={bg} />
      <defs>
        <pattern id={`grid-${uid}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M 10 0 L 0 0 0 10" fill="none" stroke={accent} strokeOpacity=".13" strokeWidth=".5" />
        </pattern>
      </defs>
      <rect width="200" height="125" fill={`url(#grid-${uid})`} />
      <rect x="6" y="6" width="188" height="113" fill="none" stroke={accent} strokeOpacity=".5" />
      {[
        [5, 5],
        [192, 5],
        [5, 117],
        [192, 117],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="2.5" height="2.5" fill={bg} stroke={accent} />
      ))}
      <text x="12" y="17" fontSize="3.2" fill={accent} fontFamily={MONO} letterSpacing="1">
        CODING AGENT EXPENDITURE
      </text>
      <text x="12" y="21.5" fontSize="2.6" fill={fg} fillOpacity=".45" fontFamily={MONO}>
        SHEET 04 OF 10 · REV C · UNITS USD
      </text>
      <line x1="6" y1="26" x2="194" y2="26" stroke={accent} strokeOpacity=".35" />

      <line x1="12" y1="34" x2="188" y2="34" stroke={accent} strokeOpacity=".45" strokeDasharray="2 2" />
      <line x1="12" y1="31" x2="12" y2="37" stroke={accent} />
      <line x1="188" y1="31" x2="188" y2="37" stroke={accent} />
      <text x="100" y="32.5" textAnchor="middle" fontSize="2.6" fill={accent} fontFamily={MONO}>
        TOTAL EXPENDITURE
      </text>

      <text x="12" y="52" fontSize="17" fill="#FFFFFF" fontFamily={MONO} letterSpacing="-1">
        {money(usage.totals.cost)}
      </text>
      <text x="12" y="60" fontSize="2.8" fill={fg} fillOpacity=".5" fontFamily={MONO}>
        {compact(usage.totals.tokens, 2)} TOKENS · {pct(usage.totals.cacheHit)} CACHE
      </text>

      {[0, 1, 2, 3].map((i) => (
        <line key={i} x1="12" y1={68 + i * 10} x2="118" y2={68 + i * 10} stroke={accent} strokeOpacity=".14" strokeDasharray="2 4" />
      ))}
      <polyline
        points="12,100 26,99 38,97 50,94 62,95 74,89 86,88 98,82 110,84 118,78"
        fill="none"
        stroke={accent}
        strokeWidth="1"
      />
      {[12, 38, 62, 86, 110].map((x, i) => (
        <circle key={x} cx={x} cy={[100, 97, 95, 88, 84][i]} r="1.2" fill={bg} stroke={accent} />
      ))}

      <rect x="126" y="70" width="62" height="42" fill="none" stroke={accent} strokeOpacity=".4" />
      {["MATERIAL", "FINISH", "NOTES"].map((label, i) => (
        <g key={label}>
          <text x="130" y={78 + i * 10} fontSize="2.4" fill={fg} fillOpacity=".4" fontFamily={MONO}>
            {label}
          </text>
          <text x="184" y={78 + i * 10} textAnchor="end" fontSize="2.4" fill={fg} fillOpacity=".8" fontFamily={MONO}>
            {["transcripts", "list price", `${usage.totals.unpricedCount} unpriced`][i]}
          </text>
          <line x1="126" y1={81 + i * 10} x2="188" y2={81 + i * 10} stroke={accent} strokeOpacity=".14" />
        </g>
      ))}
      <text x="12" y="114" fontSize="2.4" fill={fg} fillOpacity=".35" fontFamily={MONO} letterSpacing=".8">
        DRAWN FROM LOCAL CCUSAGE EXPORTS · NOT TO SCALE
      </text>
    </>
  );
}

function Broadsheet({ bg, fg, accent }: Tone) {
  return (
    <>
      <rect width="200" height="125" fill={bg} />
      <text x="7" y="9" fontSize="2.8" fill={fg} fontFamily={SANS} fontWeight="700" letterSpacing=".9">
        LATE EDITION
      </text>
      <text x="193" y="9" textAnchor="end" fontSize="2.8" fill={fg} fontFamily={SANS} fontWeight="700" letterSpacing=".7">
        ALL FIGURES IN USD
      </text>
      <rect x="7" y="12" width="186" height="1.6" fill={fg} />
      <text x="100" y="30" textAnchor="middle" fontSize="17" fill={fg} fontFamily={SERIF} fontWeight="700" letterSpacing="-.4">
        THE TOKEN TIMES
      </text>
      <line x1="7" y1="34" x2="193" y2="34" stroke={fg} strokeWidth=".8" />
      <text x="100" y="39" textAnchor="middle" fontSize="2.6" fill={fg} fillOpacity=".7" fontFamily={SANS} fontWeight="700" letterSpacing=".5">
        VOL. I · NO. {usage.window.calendarDays} · PRICE {money(usage.totals.cost)}
      </text>
      <rect x="7" y="42" width="186" height="1.6" fill={fg} />

      {/* lead column */}
      <text x="7" y="50" fontSize="2.4" fill={accent} fontFamily={SANS} fontWeight="700" letterSpacing=".8">
        LEAD
      </text>
      <rect x="7" y="50" width="18" height="1.6" fill={accent} />
      <text x="7" y="57" fontSize="7.2" fill={fg} fontFamily={SERIF} fontWeight="700" letterSpacing="-.2">
        What they
      </text>
      <text x="7" y="64" fontSize="7.2" fill={fg} fontFamily={SERIF} fontWeight="700" letterSpacing="-.2">
        wrote, and
      </text>
      <text x="7" y="71" fontSize="7.2" fill={fg} fontFamily={SERIF} fontWeight="700" letterSpacing="-.2">
        what it cost.
      </text>
      <line x1="7" y1="75" x2="63" y2="75" stroke={fg} strokeOpacity=".3" />
      <text x="7" y="82" fontSize="6" fill={fg} fontFamily={SERIF} fontWeight="700">
        {money(usage.totals.cost)}
      </text>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x="7" y={87 + i * 4} width={56 - (i % 3) * 5} height="1.1" fill={fg} fillOpacity=".38" />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={`b${i}`} x="7" y={111 + i * 2.4} width={56 - (i % 4) * 6} height="1.1" fill={fg} fillOpacity=".28" />
      ))}

      {/* register column */}
      <line x1="67" y1="47" x2="67" y2="119" stroke={fg} strokeOpacity=".22" />
      <text x="72" y="50" fontSize="2.4" fill={fg} fontFamily={SANS} fontWeight="700" letterSpacing=".8">
        THE REGISTER
      </text>
      <text x="72" y="58" fontSize="5.4" fill={fg} fontFamily={SERIF} fontWeight="700">
        Models, ranked
      </text>
      {usage.models.slice(0, 6).map((m, i) => (
        <g key={m.name}>
          <text x="72" y={68 + i * 8.4} fontSize="2.8" fill={fg} fillOpacity=".75" fontFamily={SERIF}>
            {m.name.length > 20 ? `${m.name.slice(0, 19)}…` : m.name}
          </text>
          <text x="128" y={68 + i * 8.4} textAnchor="end" fontSize="2.8" fill={fg} fontFamily={SERIF} fontWeight="700">
            {m.cost > 0 ? money(m.cost) : "—"}
          </text>
          <line x1="72" y1={70.3 + i * 8.4} x2="128" y2={70.3 + i * 8.4} stroke={fg} strokeOpacity=".18" strokeDasharray="1 1" />
        </g>
      ))}

      {/* classifieds column */}
      <line x1="132" y1="47" x2="132" y2="119" stroke={fg} strokeOpacity=".22" />
      <text x="137" y="50" fontSize="2.4" fill={fg} fontFamily={SANS} fontWeight="700" letterSpacing=".8">
        CLASSIFIEDS
      </text>
      {usage.sessions.slice(0, 4).map((s, i) => (
        <g key={s.id}>
          <text x="137" y={59 + i * 11} fontSize="2.6" fill={fg} fillOpacity=".5" fontFamily={SANS} fontWeight="700" letterSpacing=".4">
            NO. {i + 1}
          </text>
          <text x="189" y={59 + i * 11} textAnchor="end" fontSize="3.2" fill={fg} fontFamily={SERIF} fontWeight="700">
            {money(s.cost)}
          </text>
          <text x="137" y={63.5 + i * 11} fontSize="2.4" fill={fg} fillOpacity=".55" fontFamily={MONO}>
            {s.shortId}
          </text>
        </g>
      ))}
      <rect x="137" y="105" width="52" height="14" fill="none" stroke={fg} strokeWidth=".8" />
      <text x="141" y="110" fontSize="2.2" fill={fg} fontFamily={SANS} fontWeight="700" letterSpacing=".5">
        WEATHER
      </text>
      <text x="141" y="115" fontSize="2.2" fill={fg} fillOpacity=".6" fontFamily={SERIF}>
        Peak {money(usage.highlights.peakCost.cost)} in one day.
      </text>
    </>
  );
}

function Museum({ bg, fg, accent }: Tone) {
  return (
    <>
      <rect width="200" height="125" fill={bg} />
      <text x="10" y="11" fontSize="2.6" fill={accent} fontFamily={SANS} fontWeight="500" letterSpacing="1.2">
        USAGE ATLAS · EXHIBITION
      </text>
      <line x1="10" y1="16" x2="190" y2="16" stroke={fg} strokeOpacity=".14" />
      <text x="10" y="33" fontSize="2.4" fill={accent} fontFamily={SANS} fontWeight="500" letterSpacing="1">
        PLATE 01 · EXPENDITURE
      </text>
      <text x="9" y="62" fontSize="29" fill={fg} fontFamily={SANS} fontWeight="300" letterSpacing="-1.6">
        {money(usage.totals.cost)}
      </text>
      <text x="10" y="71" fontSize="3.2" fill={fg} fillOpacity=".5" fontFamily={SANS}>
        {usage.window.activeDays} active days · {money(usage.totals.costPerActiveDay)} per day
      </text>

      {[
        ["TOKENS", compact(usage.totals.tokens, 2)],
        ["OUTPUT", compact(usage.totals.output, 2)],
        ["CACHE HIT", pct(usage.totals.cacheHit)],
        ["PEAK", money(usage.highlights.peakCost.cost)],
      ].map(([label, value], i) => (
        <g key={label}>
          <line x1="124" y1={30 + i * 15} x2="190" y2={30 + i * 15} stroke={fg} strokeOpacity=".12" />
          <text x="124" y={38 + i * 15} fontSize="2.4" fill={accent} fontFamily={SANS} letterSpacing=".8">
            {label}
          </text>
          <text x="190" y={39 + i * 15} textAnchor="end" fontSize="5.4" fill={fg} fontFamily={SANS} fontWeight="300">
            {value}
          </text>
        </g>
      ))}

      <line x1="10" y1="100" x2="190" y2="100" stroke={fg} strokeOpacity=".12" />
      {["VOLUME", "MODELS", "ACTIVITY", "CADENCE"].map((label, i) => (
        <text key={label} x={10 + i * 46} y="109" fontSize="2.2" fill={accent} fontFamily={SANS} letterSpacing=".8">
          {label}
        </text>
      ))}
      <text x="10" y="119" fontSize="2.2" fill={fg} fillOpacity=".28" fontFamily={SANS} letterSpacing=".5">
        EXHIBITION CLOSES {usage.window.end}
      </text>
    </>
  );
}

function Trading({ bg, fg, accent }: Tone) {
  const GREEN = "#35D07F";
  const DIM = "#5A5A5A";
  const stats = [
    ["P&L", money(usage.totals.cost), accent],
    ["VOLUME", compact(usage.totals.tokens, 1), fg],
    ["OUTPUT", compact(usage.totals.output, 1), GREEN],
    ["CACHE", pct(usage.totals.cacheHit, 0), accent],
  ];
  return (
    <>
      <rect width="200" height="125" fill={bg} />
      <rect width="200" height="12" fill={fg} fillOpacity=".04" />
      {[0, 1].map((k) =>
        [
          `SPEND ${money(usage.totals.cost)}`,
          `TOKENS ${compact(usage.totals.tokens, 1)}`,
          `CACHE ${pct(usage.totals.cacheHit, 0)}`,
          `SESSIONS ${usage.totals.sessions}`,
        ].map((t, i) => (
          <text key={`${k}-${i}`} x={6 + k * 100 + i * 25} y="7.6" fontSize="2.4" fill={accent} fontFamily={MONO} letterSpacing=".4">
            {t}
          </text>
        )),
      )}

      {stats.map(([label, value, color], i) => (
        <g key={label}>
          <rect x={7 + i * 46.5} y="18" width="42" height="24" fill="#0A0A0A" stroke={fg} strokeOpacity=".12" />
          <text x={10 + i * 46.5} y="25" fontSize="2.2" fill={DIM} fontFamily={MONO} letterSpacing=".5">
            {label}
          </text>
          <text x={10 + i * 46.5} y="36" fontSize="6.6" fill={color} fontFamily={MONO}>
            {value}
          </text>
        </g>
      ))}

      <rect x="7" y="48" width="117" height="38" fill="#0A0A0A" stroke={fg} strokeOpacity=".12" />
      <text x="10" y="54" fontSize="2.2" fill={DIM} fontFamily={MONO} letterSpacing=".5">
        CUMULATIVE
      </text>
      {[0, 1, 2].map((i) => (
        <line key={i} x1="10" y1={60 + i * 8} x2="121" y2={60 + i * 8} stroke={fg} strokeOpacity=".06" />
      ))}
      <polyline
        points="10,82 22,81 34,78 46,79 58,72 70,73 82,66 94,68 106,61 116,60 121,59"
        fill="none"
        stroke={accent}
        strokeWidth="1.2"
      />

      <rect x="129" y="48" width="64" height="38" fill="#0A0A0A" stroke={fg} strokeOpacity=".12" />
      <text x="132" y="54" fontSize="2.2" fill={DIM} fontFamily={MONO} letterSpacing=".5">
        BOOK · AGENTS
      </text>
      {usage.agents.map((a, i) => (
        <g key={a.id}>
          <text x="132" y={61 + i * 6} fontSize="2.6" fill={fg} fontFamily={MONO}>
            {a.label}
          </text>
          <text x="190" y={61 + i * 6} textAnchor="end" fontSize="2.6" fill={accent} fontFamily={MONO}>
            {pct(a.share, 0)}
          </text>
        </g>
      ))}

      <rect x="7" y="91" width="117" height="28" fill="#0A0A0A" stroke={fg} strokeOpacity=".12" />
      <text x="10" y="97" fontSize="2.2" fill={DIM} fontFamily={MONO} letterSpacing=".5">
        MONTHLY P&L
      </text>
      {usage.monthly.map((m, i) => (
        <g key={m.period}>
          <text x={10 + i * 15} y="113" fontSize="1.8" fill={DIM} fontFamily={MONO}>
            {m.period.slice(5)}
          </text>
          <rect
            x={10 + i * 15}
            y={110 - (m.cost / Math.max(...usage.monthly.map((x) => x.cost), 1)) * 10}
            width="8"
            height={(m.cost / Math.max(...usage.monthly.map((x) => x.cost), 1)) * 10}
            fill={accent}
            fillOpacity=".8"
          />
        </g>
      ))}

      <rect x="129" y="91" width="64" height="28" fill="#0A0A0A" stroke={fg} strokeOpacity=".12" />
      <text x="132" y="97" fontSize="2.2" fill={DIM} fontFamily={MONO} letterSpacing=".5">
        TOP SESSIONS
      </text>
      {usage.sessions.slice(0, 3).map((s, i) => (
        <g key={s.id}>
          <text x="132" y={104 + i * 5} fontSize="2.2" fill={fg} fontFamily={MONO}>
            {s.shortId.slice(0, 6)}
          </text>
          <text x="190" y={104 + i * 5} textAnchor="end" fontSize="2.2" fill={accent} fontFamily={MONO}>
            {money(s.cost)}
          </text>
        </g>
      ))}
    </>
  );
}

function Cartography({ bg, fg, accent }: Tone) {
  return (
    <>
      <rect width="200" height="125" fill={bg} />
      <rect x="5" y="5" width="190" height="115" fill="none" stroke={fg} strokeOpacity=".5" />
      <rect x="8" y="8" width="184" height="109" fill="none" stroke={fg} strokeOpacity=".25" />
      <text x="13" y="17" fontSize="2.6" fill={fg} fillOpacity=".55" fontFamily={SANS} letterSpacing="1.1">
        CHART OF A TERRITORY
      </text>
      <text x="13" y="28" fontSize="8.6" fill={fg} fontFamily={SERIF} fontWeight="700" letterSpacing="-.2">
        The map of spend
      </text>
      <text x="13" y="36" fontSize="2.6" fill={fg} fillOpacity=".55" fontFamily={SERIF}>
        From the journal of a working programmer, {usage.window.start} — {usage.window.end}
      </text>

      <g transform="rotate(-8 64 78)">
        {[40, 32, 24, 16].map((r, i) => (
          <ellipse
            key={r}
            cx="64"
            cy="78"
            rx={r}
            ry={r * 0.72}
            fill="none"
            stroke={fg}
            strokeOpacity={0.2 + i * 0.05}
            strokeWidth={i === 0 ? 0.9 : 0.6}
            strokeDasharray={i % 2 ? "2 2" : "none"}
          />
        ))}
      </g>

      <g transform="translate(166,29)">
        <circle r="15" fill="none" stroke={fg} strokeOpacity=".35" />
        <circle r="9" fill="none" stroke={fg} strokeOpacity=".25" />
        {[0, 90, 180, 270].map((deg) => (
          <line key={deg} x1="0" y1="-15" x2="0" y2="-11" stroke={fg} strokeOpacity=".6" transform={`rotate(${deg})`} />
        ))}
        <polygon points="0,-12 3,0 0,2 -3,0" fill={accent} />
        <polygon points="0,12 3,0 0,-2 -3,0" fill={fg} fillOpacity=".4" />
        <text x="0" y="-18" textAnchor="middle" fontSize="3" fill={fg} fontFamily={SERIF} fontWeight="700">
          N
        </text>
      </g>

      <text x="13" y="48" fontSize="2.4" fill={fg} fillOpacity=".5" fontFamily={SANS} letterSpacing="1">
        TOTAL EXPENDITURE
      </text>
      <text x="13" y="61" fontSize="14" fill={accent} fontFamily={SERIF} fontWeight="700">
        {money(usage.totals.cost)}
      </text>
      <text x="13" y="69" fontSize="2.6" fill={fg} fillOpacity=".6" fontFamily={SERIF}>
        {compact(usage.totals.tokens, 2)} tokens across {usage.window.activeDays} days.
      </text>

      {[
        ["Cache read", compact(usage.totals.cacheRead, 2)],
        ["Fresh input", compact(usage.totals.input, 2)],
        ["Output", compact(usage.totals.output, 2)],
      ].map(([k, v], i) => (
        <g key={k}>
          <text x="13" y={82 + i * 8} fontSize="2.8" fill={fg} fontFamily={SERIF}>
            {k}
          </text>
          <text x="108" y={82 + i * 8} textAnchor="end" fontSize="2.8" fill={fg} fontFamily={SERIF} fontWeight="700">
            {v}
          </text>
          <line x1="13" y1={85 + i * 8} x2="108" y2={85 + i * 8} stroke={fg} strokeOpacity=".16" />
        </g>
      ))}

      <text x="13" y="114" fontSize="2.4" fill={fg} fillOpacity=".5" fontFamily={SANS} letterSpacing=".8">
        LANDMARKS
      </text>
      <text x="45" y="114" fontSize="2.4" fill={fg} fillOpacity=".7" fontFamily={SERIF}>
        opencode · claude · antigravity · codex
      </text>
      <rect x="125" y="107" width="58" height="3" fill={fg} fillOpacity=".15" />
      <rect x="125" y="107" width="42" height="3" fill={accent} />
      <text x="125" y="117" fontSize="2" fill={fg} fillOpacity=".45" fontFamily={SANS} letterSpacing=".5">
        LOW → HIGH
      </text>
    </>
  );
}

function Risograph({ bg, fg, accent }: Tone) {
  const PINK = "#A82D60";
  return (
    <>
      <rect width="200" height="125" fill={bg} />
      <text x="8" y="11" fontSize="2.8" fill={accent} fontFamily={SANS} fontWeight="700" letterSpacing="1.2">
        RISO · 2 COLOUR · 09
      </text>
      <text x="9" y="37" fontSize="29" fill={PINK} fontFamily={SANS} fontWeight="700" letterSpacing="-1.6">
        TOKENS
      </text>
      <text x="7" y="35" fontSize="29" fill={accent} fontFamily={SANS} fontWeight="700" letterSpacing="-1.6">
        TOKENS
      </text>
      <text x="9" y="55" fontSize="17" fill={PINK} fontFamily={SANS} fontWeight="700" letterSpacing="-1">
        ALL THE WAY
      </text>
      <text x="7" y="53" fontSize="17" fill={accent} fontFamily={SANS} fontWeight="700" letterSpacing="-1">
        ALL THE WAY
      </text>

      <g transform="rotate(-1.6 51 88)">
        <rect x="7" y="64" width="88" height="48" fill={accent} />
        <text x="13" y="73" fontSize="2.6" fill={bg} fontFamily={SANS} fontWeight="700" letterSpacing=".9">
          VOLUME
        </text>
        <text x="13" y="88" fontSize="16" fill={bg} fontFamily={SANS} fontWeight="700" letterSpacing="-1">
          {compact(usage.totals.tokens, 2)}
        </text>
        <text x="13" y="98" fontSize="2.6" fill={bg} fontFamily={SANS} fontWeight="700">
          {compact(usage.totals.cacheRead, 2)} SERVED FROM CACHE
        </text>
      </g>
      <g transform="rotate(1.8 147 88)">
        <rect x="103" y="64" width="89" height="48" fill={PINK} />
        <text x="109" y="73" fontSize="2.6" fill={bg} fontFamily={SANS} fontWeight="700" letterSpacing=".9">
          BILLED
        </text>
        <text x="109" y="88" fontSize="14" fill={bg} fontFamily={SANS} fontWeight="700" letterSpacing="-.8">
          {money(usage.totals.cost)}
        </text>
        <text x="109" y="98" fontSize="2.6" fill={bg} fontFamily={SANS} fontWeight="700">
          {usage.totals.unpricedCount} UNPRICED · EST. LABELED
        </text>
      </g>

      {[0, 1, 2].map((i) => (
        <text
          key={i}
          x="8"
          y={121 - i * 2.2}
          fontSize="2.2"
          fill={fg}
          fillOpacity=".4"
          fontFamily={MONO}
        >
          PRINTED {usage.window.end} · {usage.totals.sessions} SESSIONS
        </text>
      ))}
      <rect x="168" y="112" width="24" height="2" fill={PINK} />
    </>
  );
}

export function PlateThumb({ plate }: { plate: Plate }) {
  const tone: Tone = { bg: plate.bg, fg: plate.fg, accent: plate.accent };
  const art = (() => {
    switch (plate.key) {
      case 0:
        return <Deck {...tone} />;
      case 1:
        return <Ledger {...tone} />;
      case 2:
        return <Terminal {...tone} />;
      case 3:
        return <Brutalist {...tone} />;
      case 4:
        return <Blueprint {...tone} />;
      case 5:
        return <Broadsheet {...tone} />;
      case 6:
        return <Museum {...tone} />;
      case 7:
        return <Trading {...tone} />;
      case 8:
        return <Cartography {...tone} />;
      default:
        return <Risograph {...tone} />;
    }
  })();

  return (
    <svg
      viewBox="0 0 200 125"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      style={{ display: "block" }}
    >
      {art}
    </svg>
  );
}
