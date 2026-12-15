import { AGENT_COLORS, usage } from "./data";
import type { Plate } from "./plates";
import { plateSlug } from "./plates";
import { clockLabel, compact, longDate, money, moneyParts, monthLabel, pct, shortDate } from "./format";

export const FILM_WIDTH = 1280;
export const FILM_HEIGHT = 720;
export const FILM_FPS = 30;
export const FILM_DURATION = 17_000;

type FontKey = "sans" | "serif" | "mono";

const STACKS: Record<FontKey, string> = {
  sans: '"Geist Variable", ui-sans-serif, system-ui, sans-serif',
  serif: '"Newsreader Variable", "Iowan Old Style", Georgia, serif',
  mono: '"Geist Mono Variable", ui-monospace, SFMono-Regular, monospace',
};

type FilmTheme = { head: FontKey; body: FontKey; headWeight: number };

function themeFor(plate: Plate): FilmTheme {
  switch (plate.key) {
    case 0:
      return { head: "serif", body: "sans", headWeight: 600 };
    case 1:
      return { head: "serif", body: "sans", headWeight: 600 };
    case 2:
      return { head: "mono", body: "mono", headWeight: 700 };
    case 3:
      return { head: "sans", body: "sans", headWeight: 700 };
    case 4:
      return { head: "mono", body: "mono", headWeight: 600 };
    case 5:
      return { head: "serif", body: "serif", headWeight: 700 };
    case 6:
      return { head: "sans", body: "sans", headWeight: 400 };
    case 7:
      return { head: "mono", body: "mono", headWeight: 600 };
    case 8:
      return { head: "serif", body: "serif", headWeight: 600 };
    default:
      return { head: "sans", body: "sans", headWeight: 700 };
  }
}

const T = {
  intro: 0,
  spend: 3.0,
  agents: 6.8,
  record: 11.0,
  outro: 14.4,
  end: 17.0,
} as const;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const ramp = (t: number, start: number, duration: number) => clamp01((t - start) / duration);
const envelope = (t: number, start: number, end: number, fadeIn = 0.28, fadeOut = 0.28) =>
  Math.min(ramp(t, start, fadeIn), 1 - ramp(t, end - fadeOut, fadeOut));

function rgba(hex: string, a: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return hex;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function setFont(ctx: CanvasRenderingContext2D, key: FontKey, weight: number, size: number) {
  ctx.font = `${weight} ${size}px ${STACKS[key]}`;
}

function drawText(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  opts: {
    key: FontKey;
    weight?: number;
    size: number;
    color: string;
    alpha?: number;
    align?: CanvasTextAlign;
    tracking?: number;
  },
) {
  ctx.save();
  setFont(ctx, opts.key, opts.weight ?? 500, opts.size);
  if (opts.tracking && "letterSpacing" in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${opts.tracking}px`;
  }
  ctx.fillStyle = rgba(opts.color, opts.alpha ?? 1);
  ctx.textAlign = opts.align ?? "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(str, x, y);
  ctx.restore();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawWrapped(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  opts: { key: FontKey; weight?: number; size: number; color: string; alpha?: number },
) {
  ctx.save();
  setFont(ctx, opts.key, opts.weight ?? 400, opts.size);
  const lines = wrapLines(ctx, text, maxWidth);
  lines.forEach((line, i) => {
    ctx.fillStyle = rgba(opts.color, opts.alpha ?? 1);
    ctx.fillText(line, x, y + i * lineHeight);
  });
  ctx.restore();
  return lines.length;
}

function drawBackdrop(ctx: CanvasRenderingContext2D, plate: Plate) {
  const { bg, fg, accent } = plate;
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, FILM_WIDTH, FILM_HEIGHT);

  // A quiet ledger dot grid keeps flat plates from feeling empty without gradients.
  ctx.fillStyle = rgba(fg, 0.055);
  for (let y = 120; y < FILM_HEIGHT - 70; y += 48) {
    for (let x = 64; x < FILM_WIDTH - 56; x += 48) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  drawText(ctx, `USAGE ATLAS / PLATE ${String(plate.key).padStart(2, "0")}`, 64, 54, {
    key: "mono",
    weight: 500,
    size: 16,
    color: accent,
    tracking: 2.2,
  });
  drawText(ctx, `${longDate(usage.window.start)} — ${longDate(usage.window.end)}`, FILM_WIDTH - 64, 54, {
    key: "mono",
    weight: 400,
    size: 16,
    color: fg,
    alpha: 0.58,
    align: "right",
    tracking: 1.4,
  });
  ctx.fillStyle = rgba(fg, 0.18);
  ctx.fillRect(64, 76, FILM_WIDTH - 128, 1);

  ctx.fillStyle = rgba(fg, 0.16);
  ctx.fillRect(64, FILM_HEIGHT - 60, FILM_WIDTH - 128, 1);
  drawText(ctx, `${plate.name.toUpperCase()} · ${plate.kicker.toUpperCase()}`, 64, FILM_HEIGHT - 32, {
    key: "mono",
    weight: 400,
    size: 14,
    color: fg,
    alpha: 0.55,
    tracking: 1.4,
  });
  drawText(ctx, `LEDGER GENERATED ${clockLabel(usage.generatedAt).toUpperCase()}`, FILM_WIDTH - 64, FILM_HEIGHT - 32, {
    key: "mono",
    weight: 400,
    size: 14,
    color: fg,
    alpha: 0.55,
    align: "right",
    tracking: 1.4,
  });
  ctx.restore();
}

function drawProgress(ctx: CanvasRenderingContext2D, plate: Plate, tMs: number) {
  const p = clamp01(tMs / FILM_DURATION);
  ctx.save();
  ctx.fillStyle = rgba(plate.fg, 0.1);
  ctx.fillRect(0, FILM_HEIGHT - 5, FILM_WIDTH, 5);
  ctx.fillStyle = plate.accent;
  ctx.fillRect(0, FILM_HEIGHT - 5, FILM_WIDTH * p, 5);
  ctx.restore();
}

function sceneIntro(ctx: CanvasRenderingContext2D, plate: Plate, theme: FilmTheme, t: number) {
  const alpha = envelope(t, T.intro, T.spend, 0.35, 0.28);
  if (alpha <= 0) return;
  const local = t - T.intro;
  const enter = easeOutCubic(clamp01(local / 0.8));
  const f = {
    agents: usage.agents.length,
    models: usage.totals.models,
    sessions: usage.totals.sessions,
    tokens: compact(usage.totals.tokens, 2),
    total: money(usage.totals.cost),
  };

  ctx.save();
  ctx.globalAlpha = alpha;

  drawText(ctx, String(plate.key).padStart(2, "0"), 56, 486 + (1 - enter) * 26, {
    key: theme.head,
    weight: theme.headWeight,
    size: 250,
    color: plate.accent,
    alpha: 0.92,
  });

  ctx.fillStyle = rgba(plate.fg, 0.2);
  ctx.fillRect(392, 238, 1, 318);

  const x = 440;
  drawText(ctx, `${plate.kicker.toUpperCase()} · ONE LEDGER, TEN READINGS`, x, 262, {
    key: "mono",
    weight: 500,
    size: 16,
    color: plate.accent,
    tracking: 2.2,
  });

  setFont(ctx, theme.head, theme.headWeight, 84);
  let nameSize = 84;
  while (ctx.measureText(plate.name).width > 760 && nameSize > 44) {
    nameSize -= 2;
    setFont(ctx, theme.head, theme.headWeight, nameSize);
  }
  drawText(ctx, plate.name, x, 368 + (1 - enter) * 16, {
    key: theme.head,
    weight: theme.headWeight,
    size: nameSize,
    color: plate.fg,
  });

  drawWrapped(ctx, plate.blurb, x, 428 + (1 - enter) * 12, 740, 30, {
    key: theme.body,
    weight: 400,
    size: 21,
    color: plate.fg,
    alpha: 0.72,
  });

  ctx.fillStyle = rgba(plate.fg, 0.18);
  ctx.fillRect(x, 512, 736, 1);
  drawText(
    ctx,
    `${f.agents} AGENTS · ${f.models} MODELS · ${f.sessions} SESSIONS · ${f.tokens} TOKENS · ${f.total} AUDITED`,
    x,
    548,
    {
      key: "mono",
      weight: 400,
      size: 15,
      color: plate.fg,
      alpha: 0.62,
      tracking: 1.2,
    },
  );
  ctx.restore();
}

function sceneSpend(ctx: CanvasRenderingContext2D, plate: Plate, theme: FilmTheme, t: number) {
  const alpha = envelope(t, T.spend, T.agents, 0.28, 0.28);
  if (alpha <= 0) return;
  const local = t - T.spend;
  const count = easeOutExpo(clamp01(local / 1.45));
  const value = usage.totals.cost * count;
  const parts = moneyParts(value);
  const f = usage.totals;

  ctx.save();
  ctx.globalAlpha = alpha;

  drawText(ctx, "TOTAL / LIST FLOOR + LABELED EST.", 64, 158, {
    key: "mono",
    weight: 500,
    size: 16,
    color: plate.accent,
    tracking: 2.2,
  });

  setFont(ctx, theme.head, theme.headWeight, 150);
  ctx.fillStyle = plate.fg;
  ctx.fillText(parts.whole, 60, 390);
  const wholeW = ctx.measureText(parts.whole).width;
  drawText(ctx, `.${parts.cents}`, 60 + wholeW + 10, 326, {
    key: theme.head,
    weight: theme.headWeight,
    size: 54,
    color: plate.fg,
    alpha: 0.62,
  });

  const caption = `${money(f.listCost ?? f.cost)} list floor (${f.unpricedCount} unpriced models, ${compact(f.unpricedTokens ?? 0, 2)} tokens, counted at $0) + ~${money(f.estimatedUnpricedCost ?? 0)} labeled mid-tier estimate = ${money(f.cost)} headline.`;
  drawWrapped(ctx, caption, 64, 438, 1120, 28, {
    key: theme.body,
    weight: 400,
    size: 19.5,
    color: plate.fg,
    alpha: 0.7,
  });

  const stats: [string, string][] = [
    ["TOKENS", compact(f.tokens, 2)],
    ["SESSIONS", String(f.sessions)],
    ["MODELS", String(f.models)],
    ["CACHE HIT", pct(f.cacheHit, 1)],
  ];
  const colW = (FILM_WIDTH - 128) / stats.length;
  ctx.fillStyle = rgba(plate.fg, 0.18);
  ctx.fillRect(64, 512, FILM_WIDTH - 128, 1);
  stats.forEach(([label, val], i) => {
    const sp = easeOutCubic(clamp01((local - 0.7 - i * 0.1) / 0.5));
    const x = 64 + i * colW;
    drawText(ctx, label, x, 544, {
      key: "mono",
      weight: 400,
      size: 15,
      color: plate.fg,
      alpha: 0.55 * sp,
      tracking: 1.6,
    });
    drawText(ctx, val, x, 592 + (1 - sp) * 10, {
      key: theme.head,
      weight: theme.headWeight,
      size: 42,
      color: plate.fg,
      alpha: sp,
    });
  });
  ctx.restore();
}

function sceneAgents(ctx: CanvasRenderingContext2D, plate: Plate, theme: FilmTheme, t: number) {
  const alpha = envelope(t, T.agents, T.record, 0.28, 0.28);
  if (alpha <= 0) return;
  const local = t - T.agents;
  const p = clamp01(local / 2.0);
  const agents = [...usage.agents].sort((a, b) => b.cost - a.cost);
  const maxCost = Math.max(...agents.map((a) => a.cost), 1);
  const topModel = [...usage.models].sort((a, b) => b.cost - a.cost)[0];

  ctx.save();
  ctx.globalAlpha = alpha;

  drawText(ctx, "WHERE THE TOKENS WENT", 64, 140, {
    key: "mono",
    weight: 500,
    size: 16,
    color: plate.accent,
    tracking: 2.2,
  });
  drawText(ctx, "Which chats did the work.", 62, 198, {
    key: theme.head,
    weight: theme.headWeight,
    size: 46,
    color: plate.fg,
  });
  drawText(ctx, `${agents.length} AGENT CLIS · ${usage.totals.models} MODELS EVALUATED`, FILM_WIDTH - 64, 198, {
    key: "mono",
    weight: 400,
    size: 15,
    color: plate.fg,
    alpha: 0.55,
    align: "right",
    tracking: 1.4,
  });

  const startY = 238;
  const rowH = 66;
  const barX = 426;
  const barW = 430;
  agents.forEach((a, i) => {
    const rowP = easeOutCubic(clamp01((p - i * 0.11) / 0.45));
    const top = startY + i * rowH;
    const color = AGENT_COLORS[a.id] ?? plate.accent;

    drawText(ctx, String(i + 1).padStart(2, "0"), 64, top + 25, {
      key: "mono",
      weight: 400,
      size: 14,
      color: plate.fg,
      alpha: 0.45,
    });
    drawText(ctx, a.label, 108, top + 25, {
      key: theme.body,
      weight: 600,
      size: 25,
      color: plate.fg,
      alpha: rowP,
    });
    drawText(ctx, `${compact(a.tokens, 2)} tokens · ${a.sessions} sessions · ${a.days} active days`, 108, top + 47, {
      key: "mono",
      weight: 400,
      size: 15,
      color: plate.fg,
      alpha: 0.55 * rowP,
      tracking: 0.4,
    });

    ctx.fillStyle = rgba(plate.fg, 0.11);
    ctx.fillRect(barX, top + 13, barW, 12);
    ctx.fillStyle = rgba(color, 0.95 * rowP);
    ctx.fillRect(barX, top + 13, Math.max(3, (a.cost / maxCost) * barW * rowP), 12);

    drawText(ctx, money(a.cost), FILM_WIDTH - 64, top + 24, {
      key: theme.head,
      weight: 600,
      size: 26,
      color: plate.fg,
      alpha: rowP,
      align: "right",
    });
    drawText(ctx, `${pct(a.share, 1)} of spend`, FILM_WIDTH - 64, top + 46, {
      key: "mono",
      weight: 400,
      size: 15,
      color: plate.fg,
      alpha: 0.55 * rowP,
      align: "right",
    });
  });

  drawText(
    ctx,
    topModel
      ? `TOP MODEL ${topModel.name} · ${money(topModel.cost)} · ${pct(usage.totals.cacheHit, 1)} OF INPUT SERVED FROM CACHE`
      : `${pct(usage.totals.cacheHit, 1)} OF INPUT SERVED FROM CACHE`,
    64,
    620,
    {
      key: "mono",
      weight: 400,
      size: 15,
      color: plate.fg,
      alpha: 0.6,
      tracking: 1.2,
    },
  );
  ctx.restore();
}

function sceneRecord(ctx: CanvasRenderingContext2D, plate: Plate, theme: FilmTheme, t: number) {
  const alpha = envelope(t, T.record, T.outro, 0.28, 0.28);
  if (alpha <= 0) return;
  const local = t - T.record;
  const f = usage.totals;
  const monthly = usage.monthly;
  const maxMonth = Math.max(...monthly.map((m) => m.cost), 1);
  const peakMonth = monthly.reduce((best, m) => (m.cost > best.cost ? m : best), monthly[0]);

  ctx.save();
  ctx.globalAlpha = alpha;

  drawText(ctx, "EFFICIENCY & RECORD", 64, 140, {
    key: "mono",
    weight: 500,
    size: 16,
    color: plate.accent,
    tracking: 2.2,
  });
  drawText(ctx, "The discipline behind the volume.", 62, 194, {
    key: theme.head,
    weight: theme.headWeight,
    size: 42,
    color: plate.fg,
  });

  // Monthly ledger bars
  const chartX = 64;
  const chartW = 548;
  const baseline = 520;
  const maxH = 200;
  const gap = 14;
  const barW = (chartW - gap * (monthly.length - 1)) / monthly.length;
  ctx.fillStyle = rgba(plate.fg, 0.22);
  ctx.fillRect(chartX, baseline, chartW, 1);
  monthly.forEach((m, i) => {
    const bp = easeOutCubic(clamp01((local - 0.25 - i * 0.07) / 0.55));
    const h = Math.max(2, (m.cost / maxMonth) * maxH * bp);
    const x = chartX + i * (barW + gap);
    ctx.fillStyle = rgba(plate.accent, i === monthly.indexOf(peakMonth) ? 0.98 : 0.72);
    ctx.fillRect(x, baseline - h, barW, h);
    drawText(ctx, monthLabel(m.period).slice(0, 3).toUpperCase(), x + barW / 2, baseline + 24, {
      key: "mono",
      weight: 400,
      size: 14.5,
      color: plate.fg,
      alpha: 0.55 * bp,
      align: "center",
      tracking: 1.2,
    });
  });
  const peakBar = monthly.indexOf(peakMonth);
  drawText(ctx, money(peakMonth.cost), chartX + peakBar * (barW + gap) + barW / 2, baseline - (peakMonth.cost / maxMonth) * maxH - 12, {
    key: "mono",
    weight: 500,
    size: 16,
    color: plate.accent,
    align: "center",
  });
  drawText(ctx, `MONTHLY BILLED SPEND · ${monthly.length} CALENDAR MONTHS · ZERO MONTHS SHOWN`, chartX, 584, {
    key: "mono",
    weight: 400,
    size: 14,
    color: plate.fg,
    alpha: 0.52,
    tracking: 1.0,
  });

  // Efficiency grid
  const gx = 682;
  const cellW = (FILM_WIDTH - 64 - gx - 16) / 2;
  const cells: [string, string, string][] = [
    ["CACHE HIT", pct(f.cacheHit, 1), `${compact(f.cacheRead, 2)} tokens read from cache`],
    ["BLENDED RATE", `${money(f.costPerMillion)} / 1M`, `${compact(f.tokensPerDollar, 1)} tokens per $1`],
    ["ACTIVE DAYS", `${usage.window.activeDays} / ${usage.window.calendarDays}`, `${usage.highlights.bestStreak} day streak · ${money(f.costPerActiveDay)} per active day`],
    ["PEAK DAY", money(usage.highlights.peakCost.cost), `${shortDate(usage.highlights.peakCost.date)} · ${money(usage.highlights.avgSession)} average session`],
  ];
  cells.forEach(([label, value, note], i) => {
    const cp = easeOutCubic(clamp01((local - 0.35 - i * 0.1) / 0.55));
    const cx = gx + (i % 2) * (cellW + 16);
    const cy = 244 + Math.floor(i / 2) * 176;
    ctx.fillStyle = rgba(plate.fg, 0.2);
    ctx.fillRect(cx, cy, cellW, 1);
    drawText(ctx, label, cx, cy + 28, {
      key: "mono",
      weight: 400,
      size: 14.5,
      color: plate.accent,
      alpha: 0.95 * cp,
      tracking: 1.5,
    });
    drawText(ctx, value, cx, cy + 78 + (1 - cp) * 8, {
      key: theme.head,
      weight: theme.headWeight,
      size: 36,
      color: plate.fg,
      alpha: cp,
    });
    drawWrapped(ctx, note, cx, cy + 110, cellW - 8, 22, {
      key: theme.body,
      weight: 400,
      size: 16,
      color: plate.fg,
      alpha: 0.62 * cp,
    });
  });

  ctx.restore();
}

function sceneOutro(ctx: CanvasRenderingContext2D, plate: Plate, theme: FilmTheme, t: number) {
  const alpha = envelope(t, T.outro, T.end, 0.35, 0.45);
  if (alpha <= 0) return;
  const local = t - T.outro;
  const enter = easeOutCubic(clamp01(local / 0.7));
  const f = usage.totals;

  ctx.save();
  ctx.globalAlpha = alpha;
  const cx = FILM_WIDTH / 2;

  drawText(ctx, "USAGE ATLAS · ONE LEDGER, TEN READINGS", cx, 216, {
    key: "mono",
    weight: 500,
    size: 16,
    color: plate.accent,
    align: "center",
    tracking: 2.4,
  });
  drawText(ctx, "Leverage, measured.", cx, 332 + (1 - enter) * 14, {
    key: theme.head,
    weight: theme.headWeight,
    size: 74,
    color: plate.fg,
    align: "center",
  });
  drawText(
    ctx,
    `${money(f.cost)} · ${compact(f.tokens, 2)} tokens · ${f.sessions} sessions · ${f.models} models`,
    cx,
    394,
    {
      key: theme.body,
      weight: 400,
      size: 23,
      color: plate.fg,
      alpha: 0.76,
      align: "center",
    },
  );
  drawText(
    ctx,
    `${pct(f.cacheHit, 1)} cache hit · ${money(f.costPerMillion)} per 1M · ${usage.window.activeDays} active days · ${usage.highlights.bestStreak} day streak`,
    cx,
    430,
    {
      key: "mono",
      weight: 400,
      size: 16,
      color: plate.fg,
      alpha: 0.62,
      align: "center",
      tracking: 0.8,
    },
  );
  ctx.fillStyle = plate.accent;
  ctx.fillRect(cx - 36, 466, 72, 3);
  drawText(ctx, "The ledger is the receipt. The work is the proof.", cx, 520, {
    key: theme.body,
    weight: 500,
    size: 22,
    color: plate.fg,
    alpha: 0.82,
    align: "center",
  });
  drawText(
    ctx,
    `PLATE ${String(plate.key).padStart(2, "0")} — ${plate.name.toUpperCase()} · TIRUP.IN`,
    cx,
    584,
    {
      key: "mono",
      weight: 500,
      size: 14,
      color: plate.accent,
      align: "center",
      tracking: 1.8,
    },
  );
  ctx.restore();
}

export function drawFilmFrame(ctx: CanvasRenderingContext2D, plate: Plate, tMs: number) {
  const t = Math.max(0, Math.min(FILM_DURATION, tMs)) / 1000;
  const theme = themeFor(plate);
  ctx.save();
  ctx.textBaseline = "alphabetic";
  drawBackdrop(ctx, plate);
  if (t < T.spend) sceneIntro(ctx, plate, theme, t);
  else if (t < T.agents) sceneSpend(ctx, plate, theme, t);
  else if (t < T.record) sceneAgents(ctx, plate, theme, t);
  else if (t < T.outro) sceneRecord(ctx, plate, theme, t);
  else sceneOutro(ctx, plate, theme, t);
  drawProgress(ctx, plate, Math.max(0, Math.min(FILM_DURATION, tMs)));
  ctx.restore();
}

async function ensureFonts() {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  const loads = [
    '600 120px "Newsreader Variable"',
    '700 48px "Newsreader Variable"',
    '400 24px "Geist Variable"',
    '600 100px "Geist Variable"',
    '700 100px "Geist Variable"',
    '400 18px "Geist Mono Variable"',
    '500 18px "Geist Mono Variable"',
    '700 100px "Geist Mono Variable"',
  ];
  await Promise.all(loads.map((font) => document.fonts.load(font).catch(() => [])));
  await document.fonts.ready.catch(() => undefined);
}

function pickMime(): { mime: string; ext: string } {
  const candidates: { mime: string; ext: string }[] = [
    { mime: "video/mp4;codecs=avc1.42E01E", ext: "mp4" },
    { mime: "video/mp4;codecs=avc1", ext: "mp4" },
    { mime: "video/mp4", ext: "mp4" },
    { mime: "video/webm;codecs=vp9", ext: "webm" },
    { mime: "video/webm;codecs=vp8", ext: "webm" },
    { mime: "video/webm", ext: "webm" },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(c.mime)) return c;
  }
  return candidates[candidates.length - 1];
}

export type FilmProgress = { progress: number; elapsedMs: number; durationMs: number };

export type RecordFilmOptions = {
  onProgress?: (p: FilmProgress) => void;
  shouldCancel?: () => boolean;
};

export type FilmResult = { blob: Blob; filename: string; mime: string; ext: string };

export function filmFilename(plate: Plate, ext = "webm") {
  return `usage-atlas-${plateSlug(plate)}.${ext}`;
}

/** Draws the film on the canvas and records it in real time to WebM/MP4. */
export async function recordPlateFilm(
  canvas: HTMLCanvasElement,
  plate: Plate,
  opts: RecordFilmOptions = {},
): Promise<FilmResult> {
  if (typeof MediaRecorder === "undefined" || typeof canvas.captureStream !== "function") {
    throw new Error("Video export is not supported in this browser.");
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available.");

  await ensureFonts();
  if (opts.shouldCancel?.()) {
    const err = new Error("Video export cancelled.");
    err.name = "AbortError";
    throw err;
  }

  canvas.width = FILM_WIDTH;
  canvas.height = FILM_HEIGHT;
  drawFilmFrame(ctx, plate, 0);

  const { mime, ext } = pickMime();
  if (!MediaRecorder.isTypeSupported(mime)) throw new Error("This browser cannot record a video from canvas.");

  const stream = canvas.captureStream(FILM_FPS);
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };
  const stopped = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve();
    recorder.onerror = () => reject(new Error("The video recorder stopped unexpectedly."));
  });

  let cancelled = false;
  const abortError = () => {
    const err = new Error("Video export cancelled.");
    err.name = "AbortError";
    return err;
  };
  const stopTracks = () => stream.getTracks().forEach((track) => track.stop());

  try {
    recorder.start(120);
    const startedAt = performance.now();
    await new Promise<void>((resolve, reject) => {
      let raf = 0;
      const step = () => {
        if (opts.shouldCancel?.()) {
          cancelled = true;
          cancelAnimationFrame(raf);
          reject(abortError());
          return;
        }
        const elapsed = performance.now() - startedAt;
        const tMs = Math.min(FILM_DURATION, elapsed);
        drawFilmFrame(ctx, plate, tMs);
        opts.onProgress?.({ progress: tMs / FILM_DURATION, elapsedMs: tMs, durationMs: FILM_DURATION });
        if (elapsed >= FILM_DURATION + 120) {
          resolve();
          return;
        }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    if (recorder.state !== "inactive") recorder.stop();
    await stopped;
    if (cancelled) throw abortError();
    drawFilmFrame(ctx, plate, FILM_DURATION - 1300);
    const blob = new Blob(chunks, { type: mime });
    if (blob.size === 0) throw new Error("The video recorder produced an empty file.");
    return { blob, filename: filmFilename(plate, ext), mime, ext };
  } catch (err) {
    if (recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        /* ignore */
      }
    }
    throw err;
  } finally {
    stopTracks();
  }
}
