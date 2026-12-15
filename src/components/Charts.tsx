import { useEffect, useMemo, useRef, useState } from "react";
import type { DailyRow } from "../lib/types";
import { shortDate } from "../lib/format";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

type Pt = { x: number; y: number };

/** Measure a container so SVG text and strokes render at true pixel size. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setWidth(el.clientWidth);
    set();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", set);
      return () => window.removeEventListener("resize", set);
    }
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Catmull-Rom to cubic bezier, clamped so the curve never overshoots wildly. */
function smoothPath(pts: Pt[], tension = 0.22): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) * tension;
    const c1y = p1.y + (p2.y - p0.y) * tension;
    const c2x = p2.x - (p3.x - p1.x) * tension;
    const c2y = p2.y - (p3.y - p1.y) * tension;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

/* ------------------------------------------------------------------ */
/* Area chart                                                          */
/* ------------------------------------------------------------------ */

export function AreaChart({
  data,
  height = 240,
  accent = "#E9B872",
  fillOpacity = 0.22,
  showGrid = true,
  showAxis = true,
  strokeWidth = 2,
  yFormat = (n: number) => String(Math.round(n)),
  tooltipFormat,
  markers = [],
  ariaLabel = "Usage over time",
}: {
  data: { date: string; value: number }[];
  height?: number;
  accent?: string;
  fillOpacity?: number;
  showGrid?: boolean;
  showAxis?: boolean;
  strokeWidth?: number;
  yFormat?: (n: number) => string;
  tooltipFormat?: (n: number) => string;
  markers?: { index: number; label: string }[];
  ariaLabel?: string;
}) {
  const [boxRef, measured] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const W = Math.max(240, measured || 1000);
  const H = height;
  const padL = showAxis ? 52 : 2;
  const padR = 8;
  const padT = 12;
  const padB = showAxis ? 26 : 4;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const { pts, areaPath, linePath, ticks } = useMemo(() => {
    const max = Math.max(...data.map((d) => d.value), 1);
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const pts: Pt[] = data.map((d, i) => ({
      x: padL + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW),
      y: padT + innerH - (d.value / max) * innerH,
    }));
    const linePath = smoothPath(pts);
    const areaPath = pts.length
      ? `${linePath} L ${pts[pts.length - 1].x} ${padT + innerH} L ${pts[0].x} ${padT + innerH} Z`
      : "";
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      y: padT + innerH - t * innerH,
      value: max * t,
    }));
    return { pts, areaPath, linePath, ticks };
  }, [data, W, H, padL, padR, padT, padB]);

  const last = pts[pts.length - 1];
  const xLabels = useMemo(() => {
    if (!showAxis || data.length === 0) return [];
    const count = W < 420 ? 3 : W < 700 ? 4 : 5;
    return Array.from({ length: count }, (_, i) => {
      const idx = Math.round((i / (count - 1)) * (data.length - 1));
      return { x: pts[idx].x, label: shortDate(data[idx].date) };
    });
  }, [data, pts, showAxis, W]);

  const hovered = hover !== null ? pts[hover] : undefined;
  const hoveredRow = hover !== null ? data[hover] : undefined;
  const tooltipValue = hoveredRow ? (tooltipFormat ?? yFormat)(hoveredRow.value) : "";
  const tipW = 100;
  const tipH = 42;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!data.length) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (W / rect.width);
    const t = (sx - padL) / Math.max(innerW, 1);
    setHover(Math.max(0, Math.min(data.length - 1, Math.round(t * (data.length - 1)))));
  };

  const onKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (!data.length) return;
    const current = hover ?? data.length - 1;
    let next: number | null = null;
    if (e.key === "ArrowLeft") next = Math.max(0, current - 1);
    else if (e.key === "ArrowRight") next = Math.min(data.length - 1, current + 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = data.length - 1;
    if (next === null) return;
    e.preventDefault();
    e.stopPropagation();
    setHover(next);
  };

  return (
    <div ref={boxRef} className="w-full">
      <span className="sr-only" aria-live="polite">
        {hoveredRow ? `${shortDate(hoveredRow.date)}: ${tooltipValue}` : ""}
      </span>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height={H}
        role="img"
        aria-roledescription="interactive chart"
        aria-label={ariaLabel}
        tabIndex={data.length ? 0 : -1}
        style={{ display: "block", overflow: "visible", cursor: data.length ? "crosshair" : "default" }}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
        onFocus={() => setHover((current) => current ?? Math.max(0, data.length - 1))}
        onBlur={() => setHover(null)}
        onKeyDown={onKeyDown}
      >

      {showGrid &&
        ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={t.y} y2={t.y} stroke="currentColor" strokeOpacity={i === 0 ? 0.18 : 0.07} strokeWidth={1} />
            {showAxis && (
              <text x={padL - 10} y={t.y + 4} textAnchor="end" fontSize={14} fill="currentColor" fillOpacity={0.6} className="font-mono">
                {yFormat(t.value)}
              </text>
            )}
          </g>
        ))}

      {areaPath && <path d={areaPath} fill={accent} fillOpacity={fillOpacity} />}
      {linePath && (
        <path
          d={linePath}
          fill="none"
          stroke={accent}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {markers.map((m, i) => {
        const p = pts[m.index];
        if (!p) return null;
        return (
          <g key={i}>
            <line x1={p.x} x2={p.x} y1={padT} y2={padT + innerH} stroke={accent} strokeOpacity={0.3} strokeDasharray="3 5" />
            <circle cx={p.x} cy={p.y} r={4} fill={accent} />
            <circle cx={p.x} cy={p.y} r={9} fill={accent} fillOpacity={0.16} />
            <text
              x={p.x}
              y={Math.max(p.y - 14, 10)}
              textAnchor="middle"
              fontSize={14}
              fill={accent}
              fillOpacity={0.85}
              className="font-mono"
              style={{ textTransform: "uppercase", letterSpacing: "0.08em" }}
            >
              {m.label}
            </text>
          </g>
        );
      })}

      {last && (
        <g>
          <circle cx={last.x} cy={last.y} r={4.5} fill={accent} />
          <circle cx={last.x} cy={last.y} r={11} fill={accent} fillOpacity={0.14} />
        </g>
      )}

      {hovered && hoveredRow && (
        <g pointerEvents="none">
          <line
            x1={hovered.x}
            x2={hovered.x}
            y1={padT}
            y2={padT + innerH}
            stroke={accent}
            strokeOpacity={0.38}
            strokeDasharray="3 4"
          />
          <circle cx={hovered.x} cy={hovered.y} r={4.5} fill={accent} stroke="#0B0B0C" strokeWidth={1.5} />
          <g transform={`translate(${Math.min(Math.max(hovered.x - tipW / 2, padL), W - padR - tipW)}, ${Math.max(hovered.y - tipH - 12, 4)})`}>
            <rect width={tipW} height={tipH} rx={3} fill="#0B0B0C" fillOpacity={0.95} stroke={accent} strokeOpacity={0.35} />
            <text x={8} y={13} fontSize={14} fill="#FFFFFF" fillOpacity={0.75} className="font-mono">
              {shortDate(hoveredRow.date)}
            </text>
            <text x={8} y={27} fontSize={14} fill={accent} className="font-mono">
              {tooltipValue}
            </text>
          </g>
        </g>
      )}

      {xLabels.map((l, i) => (
        <text key={i} x={l.x} y={H - 6} textAnchor="middle" fontSize={14} fill="currentColor" fillOpacity={0.6} className="font-mono">
          {l.label}
        </text>
      ))}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bar chart (vertical)                                                */
/* ------------------------------------------------------------------ */

export function BarChart({
  data,
  height = 200,
  accent = "#E9B872",
  highlightIndex,
  valueFormat = (n: number) => String(Math.round(n)),
  ariaLabel,
}: {
  data: { label: string; value: number }[];
  height?: number;
  accent?: string;
  highlightIndex?: number;
  valueFormat?: (n: number) => string;
  ariaLabel?: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const top = data.reduce((best, d) => (d.value > (best?.value ?? -Infinity) ? d : best), data[0]);
  const summary =
    ariaLabel ??
    (top
      ? `Bar chart with ${data.length} bars. Highest: ${top.label} at ${valueFormat(top.value)}.`
      : "Bar chart");
  return (
    <div className="flex items-end gap-2" style={{ height }} role="img" aria-label={summary}>
      {data.map((d, i) => {
        const h = Math.max(2, (d.value / max) * (height - 34));
        const hot = highlightIndex === i;
        return (
          <div key={d.label} title={`${d.label} · ${valueFormat(d.value)}`} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
            <span
              className="font-mono text-sm tabular-nums transition-opacity duration-500 ease-fluid"
              style={{ opacity: hot ? 1 : 0.45, color: hot ? accent : "currentColor" }}
            >
              {valueFormat(d.value)}
            </span>
            <div
              className="w-full rounded-t-sm transition-all duration-700 ease-fluid group-hover:opacity-100"
              style={{
                height: h,
                background: hot ? accent : "currentColor",
                opacity: hot ? 1 : 0.24,
              }}
            />
            <span className="font-mono text-sm tracking-wide opacity-60">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Donut                                                               */
/* ------------------------------------------------------------------ */

export function Donut({
  segments,
  size = 220,
  thickness = 22,
  center,
  trackColor = "rgba(255,255,255,0.07)",
}: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  center?: React.ReactNode;
  trackColor?: string;
}) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const lengths = segments.map((s) => (s.value / total) * c);
  const summary = `Donut chart. ${segments
    .slice(0, 5)
    .map((s) => `${s.label} ${s.value.toLocaleString("en-US")}`)
    .join(", ")}${segments.length > 5 ? `, and ${segments.length - 5} more` : ""}.`;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={summary}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor} strokeWidth={thickness} />
        {segments.map((s, i) => {
          const len = lengths[i];
          const offset = lengths.slice(0, i).reduce((a, b) => a + b, 0);
          return (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={thickness}
              strokeDasharray={`${Math.max(len - 2, 0)} ${c}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            >
              <title>{`${s.label}: ${s.value.toLocaleString("en-US")}`}</title>
            </circle>
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{center}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Radial ring                                                         */
/* ------------------------------------------------------------------ */

export function Ring({
  value,
  size = 132,
  thickness = 8,
  accent = "#E9B872",
  track = "rgba(255,255,255,0.08)",
  label,
  children,
}: {
  value: number;
  size?: number;
  thickness?: number;
  accent?: string;
  track?: string;
  /** Accessible name; defaults to the percentage the ring encodes. */
  label?: string;
  children?: React.ReactNode;
}) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const dash = Math.min(1, Math.max(0, value)) * c;
  const pctText = `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`;
  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={label ?? pctText}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={thickness} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={accent}
          strokeWidth={thickness}
          strokeDasharray={`${dash} ${c}`}
          strokeLinecap="round"
          style={{ transition: "stroke-dasharray 1200ms cubic-bezier(0.32,0.72,0,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Heatmap                                                             */
/* ------------------------------------------------------------------ */

export function Heatmap({
  daily,
  colors,
  cell = 12,
  rounded = 2,
}: {
  daily: DailyRow[];
  colors: [string, string, string, string, string];
  cell?: number;
  rounded?: number;
}) {
  const max = Math.max(...daily.map((d) => d.cost), 1);
  const step = 8;

  const weeks = useMemo(() => {
    const out: (DailyRow | null)[][] = [];
    if (daily.length === 0) return out;
    const firstDow = new Date(`${daily[0].date}T00:00:00Z`).getUTCDay();
    let week: (DailyRow | null)[] = Array.from({ length: firstDow }, () => null);
    for (const d of daily) {
      week.push(d);
      if (week.length === 7) {
        out.push(week);
        week = [];
      }
    }
    if (week.length) {
      while (week.length < 7) week.push(null);
      out.push(week);
    }
    return out;
  }, [daily]);

  const level = (cost: number) => {
    if (cost <= 0) return 0;
    const t = cost / max;
    if (t < 0.12) return 1;
    if (t < 0.3) return 2;
    if (t < 0.62) return 3;
    return 4;
  };

  const monthMarks = useMemo(() => {
    const marks: { col: number; label: string }[] = [];
    let prev = "";
    weeks.forEach((w, i) => {
      const firstReal = w.find(Boolean);
      if (!firstReal) return;
      const m = firstReal.date.slice(0, 7);
      if (m !== prev) {
        prev = m;
        marks.push({
          col: i,
          label: new Date(`${firstReal.date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
        });
      }
    });
    return marks;
  }, [weeks]);

  const activeDays = daily.filter((d) => d.cost > 0).length;
  const heatLabel =
    daily.length === 0
      ? "Calendar heatmap of daily spend"
      : `Calendar heatmap of daily spend from ${daily[0].date} to ${daily[daily.length - 1].date}. ${activeDays} active days, shaded by cost.`;

  return (
    <div className="overflow-x-auto pane pb-2" role="img" aria-label={heatLabel}>
      <div className="inline-block min-w-full">
        <div className="mb-2 flex gap-2">
          <div className="w-8 shrink-0" aria-hidden />
          {weeks.map((_, i) => {
            const mark = monthMarks.find((m) => m.col === i);
            return (
              <div key={i} style={{ width: cell }} className="relative">
                {mark && (
                  <span className="absolute -top-0 left-0 font-mono text-sm uppercase tracking-wider opacity-60">
                    {mark.label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex gap-2">
          <div className="flex w-8 shrink-0 flex-col justify-between" style={{ height: 7 * cell + 6 * step }}>
            {["M", "W", "F"].map((d) => (
              <span key={d} className="font-mono text-sm opacity-60">
                {d}
              </span>
            ))}
          </div>
          {weeks.map((w, wi) => (
            <div key={wi} className="flex flex-col gap-2">
              {w.map((d, di) => (
                <div
                  key={di}
                  title={d ? `${d.date} · ${d.cost > 0 ? `$${d.cost.toFixed(2)}` : "no activity"}` : ""}
                  style={{
                    width: cell,
                    height: cell,
                    borderRadius: rounded,
                    background: d ? colors[level(d.cost)] : "transparent",
                    transition: "transform 400ms cubic-bezier(0.32,0.72,0,1)",
                  }}
                  className={d && d.cost > 0 ? "hover:scale-125" : ""}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sparkline                                                           */
/* ------------------------------------------------------------------ */

export function Sparkline({
  values,
  width = 120,
  height = 32,
  accent = "currentColor",
  strokeWidth = 1.5,
  fill = false,
}: {
  values: number[];
  width?: number;
  height?: number;
  accent?: string;
  strokeWidth?: number;
  fill?: boolean;
}) {
  const max = Math.max(...values, 1);
  const pts: Pt[] = values.map((v, i) => ({
    x: (i / Math.max(values.length - 1, 1)) * width,
    y: height - (v / max) * (height - 3) - 1.5,
  }));
  const line = smoothPath(pts, 0.18);
  return (
    <svg width={width} height={height} className="overflow-visible" aria-hidden>
      {fill && <path d={`${line} L ${width} ${height} L 0 ${height} Z`} fill={accent} fillOpacity={0.12} />}
      <path d={line} fill="none" stroke={accent} strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}
