import raw from "../data/usage.json";
import type { PeriodRow, SessionRow, Usage } from "./types";

const source = raw as unknown as Usage;

function monthRange(start: string, end: string): string[] {
  const cursor = new Date(`${start.slice(0, 7)}-01T00:00:00Z`);
  const last = new Date(`${end.slice(0, 7)}-01T00:00:00Z`);
  const periods: string[] = [];
  while (cursor <= last) {
    periods.push(cursor.toISOString().slice(0, 7));
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return periods;
}

/* Keep quiet months in the series so May → August never looks consecutive. */
const monthlyByPeriod = new Map(source.monthly.map((row) => [row.period, row]));
const monthly: PeriodRow[] = monthRange(source.window.start, source.window.end).map(
  (period) =>
    monthlyByPeriod.get(period) ?? {
      period,
      cost: 0,
      tokens: 0,
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheCreation: 0,
      models: [],
    },
);

/* Codex rollout IDs begin with a date path, so their old short IDs collided. */
function sessionShortId(session: SessionRow): string {
  if (!session.id.includes("/")) return session.shortId;
  const leaf = session.id.split("/").filter(Boolean).at(-1) ?? session.id;
  return leaf.slice(-8);
}

export const usage: Usage = {
  ...source,
  totals: {
    ...source.totals,
    unclassifiedTokens: Math.max(0, source.totals.tokens - source.totals.billedTokens),
  },
  monthly,
  sessions: source.sessions.map((session) => ({ ...session, shortId: sessionShortId(session) })),
};

/** Per-agent accent, consistent across every variation. */
export const AGENT_COLORS: Record<string, string> = {
  opencode: "#E9B872",
  claude: "#8B9CFF",
  antigravity: "#5EE6D0",
  codex: "#C97BB8",
};

export const agentColor = (id: string, fallback = "#7C8CFF") => AGENT_COLORS[id] ?? fallback;

export const cumulative = () => {
  let c = 0;
  let t = 0;
  return usage.daily.map((d) => {
    c += d.cost;
    t += d.tokens;
    return { date: d.date, value: +c.toFixed(2), tokens: t };
  });
};

export const peakIndex = () => {
  let best = 0;
  let idx = 0;
  usage.daily.forEach((d, i) => {
    if (d.cost > best) {
      best = d.cost;
      idx = i;
    }
  });
  return idx;
};
