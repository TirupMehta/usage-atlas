import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, "data", f), "utf8"));

const dailyRaw = read("daily.json");
const monthlyRaw = read("monthly.json");
const weeklyRaw = read("weekly.json");
const sessionRaw = read("session.json");
const blocksRaw = read("blocks.json");

const T = dailyRaw.totals;

// Mid-tier API rate fallback ($0.50 in / $1.50 out / $0.05 cache read / $0.50 cache write per 1M)
// for models marked missingPricing: true by ccusage.
const UNPRICED_RATE = { input: 0.5 / 1e6, output: 1.5 / 1e6, cacheRead: 0.05 / 1e6, cacheCreation: 0.5 / 1e6 };
const mbCost = (mb) => {
  if (!mb.missingPricing) return mb.cost ?? 0;
  return (
    (mb.inputTokens ?? 0) * UNPRICED_RATE.input +
    (mb.outputTokens ?? 0) * UNPRICED_RATE.output +
    (mb.cacheReadTokens ?? 0) * UNPRICED_RATE.cacheRead +
    (mb.cacheCreationTokens ?? 0) * UNPRICED_RATE.cacheCreation
  );
};
const rowCost = (row) => {
  if (!row.modelBreakdowns?.length) return row.totalCost;
  return row.modelBreakdowns.reduce((sum, mb) => sum + mbCost(mb), 0);
};

/* ---------- daily series, gap filled ---------- */
const byDay = new Map(dailyRaw.daily.map((d) => [d.period, d]));
const first = dailyRaw.daily[0].period;
const last = dailyRaw.daily[dailyRaw.daily.length - 1].period;

const toDate = (s) => new Date(`${s}T00:00:00Z`);
const iso = (d) => d.toISOString().slice(0, 10);

const allDays = [];
for (let d = toDate(first); d <= toDate(last); d.setUTCDate(d.getUTCDate() + 1)) {
  allDays.push(iso(d));
}

const daily = allDays.map((day) => {
  const row = byDay.get(day);
  if (!row) {
    return { date: day, cost: 0, tokens: 0, input: 0, output: 0, cacheRead: 0, cacheCreation: 0, agents: [], models: [], active: false };
  }
  const agents = row.metadata?.agents ?? [];
  const perAgent = {};
  for (const a of agents) perAgent[a] = 0;
  if (agents.length === 1) perAgent[agents[0]] = row.totalCost;
  const cost = rowCost(row);
  return {
    date: day,
    cost: +cost.toFixed(6),
    listCost: +row.totalCost.toFixed(6),
    tokens: row.totalTokens,
    input: row.inputTokens,
    output: row.outputTokens,
    cacheRead: row.cacheReadTokens,
    cacheCreation: row.cacheCreationTokens,
    agents,
    models: row.modelsUsed ?? [],
    active: true,
  };
});

/* ---------- agent split (session level, so every dollar is attributed) ---------- */
const AGENT_LABELS = {
  opencode: "OpenCode",
  claude: "Claude Code",
  antigravity: "Antigravity",
  codex: "Codex",
  gemini: "Gemini CLI",
  amp: "Amp",
  droid: "Droid",
  copilot: "Copilot CLI",
};

const agentAgg = new Map();
for (const s of sessionRaw.session) {
  const id = s.agent || "unknown";
  const cur =
    agentAgg.get(id) ??
    {
      id,
      label: AGENT_LABELS[id] ?? id,
      cost: 0,
      tokens: 0,
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheCreation: 0,
      sessions: 0,
      days: new Set(),
      models: new Set(),
    };
  cur.cost += rowCost(s);
  cur.tokens += s.totalTokens;
  cur.input += s.inputTokens;
  cur.output += s.outputTokens;
  cur.cacheRead += s.cacheReadTokens;
  cur.cacheCreation += s.cacheCreationTokens;
  cur.sessions += 1;
  if (s.metadata?.lastActivity) cur.days.add(String(s.metadata.lastActivity).slice(0, 10));
  (s.modelsUsed ?? []).forEach((m) => cur.models.add(m));
  agentAgg.set(id, cur);
}

const agents = [...agentAgg.values()]
  .sort((a, b) => b.cost - a.cost)
  .map((a) => ({
    ...a,
    days: a.days.size,
    models: a.models.size,
    modelList: [...a.models].sort(),
    share: a.cost / T.totalCost,
  }));

/* ---------- model leaderboard ---------- */
const modelAgg = new Map();
for (const d of dailyRaw.daily) {
  for (const mb of d.modelBreakdowns ?? []) {
    const k = mb.modelName;
    const cur =
      modelAgg.get(k) ??
      { name: k, cost: 0, listCost: 0, tokens: 0, input: 0, output: 0, cacheRead: 0, cacheCreation: 0, unpriced: false, days: new Set() };
    cur.cost += mbCost(mb);
    cur.listCost += mb.cost ?? 0;
    cur.input += mb.inputTokens ?? 0;
    cur.output += mb.outputTokens ?? 0;
    cur.cacheRead += mb.cacheReadTokens ?? 0;
    cur.cacheCreation += mb.cacheCreationTokens ?? 0;
    cur.tokens += (mb.inputTokens ?? 0) + (mb.outputTokens ?? 0) + (mb.cacheReadTokens ?? 0) + (mb.cacheCreationTokens ?? 0);
    if (mb.missingPricing) cur.unpriced = true;
    cur.days.add(d.period);
    modelAgg.set(k, cur);
  }
}

const family = (name) => {
  const n = name.toLowerCase();
  if (n.startsWith("claude-opus")) return "Opus";
  if (n.startsWith("claude-sonnet")) return "Sonnet";
  if (n.startsWith("claude")) return "Claude";
  if (n.startsWith("gpt-oss")) return "GPT OSS";
  if (n.startsWith("gpt")) return "GPT";
  if (n.startsWith("gemini")) return "Gemini";
  if (n.startsWith("deepseek")) return "DeepSeek";
  if (n.startsWith("muse")) return "Muse";
  if (n.startsWith("nemotron")) return "Nemotron";
  if (n.startsWith("minimax")) return "MiniMax";
  if (n.startsWith("glm")) return "GLM";
  if (n.startsWith("big-pickle")) return "Big Pickle";
  if (n.startsWith("beam")) return "Beam";
  if (n.startsWith("step")) return "Step";
  return "Other";
};

const models = [...modelAgg.values()]
  .map((m) => ({
    ...m,
    cost: +m.cost.toFixed(6),
    listCost: +m.listCost.toFixed(6),
    days: m.days.size,
    family: family(m.name),
    paid: !m.unpriced && m.listCost > 0,
    estimatedCost: m.unpriced ? +m.cost.toFixed(6) : +m.listCost.toFixed(6),
    rateSource: m.unpriced ? "mid-tier-fallback" : "list",
  }))
  .sort((a, b) => b.cost - a.cost);

/* ---------- sessions ---------- */
const sessions = sessionRaw.session
  .map((s) => ({
    id: s.period,
    shortId: String(s.period).slice(0, 8),
    agent: s.agent,
    cost: +rowCost(s).toFixed(6),
    tokens: s.totalTokens,
    input: s.inputTokens,
    output: s.outputTokens,
    cacheRead: s.cacheReadTokens,
    cacheCreation: s.cacheCreationTokens,
    models: s.modelsUsed ?? [],
    lastActivity: s.metadata?.lastActivity ?? null,
  }))
  .sort((a, b) => b.cost - a.cost);

/* ---------- blocks ---------- */
const blocks = blocksRaw.blocks.map((b) => ({
  id: b.id,
  start: b.startTime,
  end: b.endTime,
  actualEnd: b.actualEndTime,
  cost: b.costUSD,
  tokens: b.totalTokens,
  entries: b.entries,
  models: b.models ?? [],
  isActive: b.isActive,
  burnRate: b.burnRate,
  projection: b.projection,
}));

/* ---------- monthly / weekly ---------- */
const monthly = monthlyRaw.monthly.map((m) => ({
  period: m.period,
  cost: +rowCost(m).toFixed(6),
  tokens: m.totalTokens,
  input: m.inputTokens,
  output: m.outputTokens,
  cacheRead: m.cacheReadTokens,
  cacheCreation: m.cacheCreationTokens,
  models: m.modelsUsed ?? [],
}));

const weekly = weeklyRaw.weekly.map((w) => ({
  period: w.period,
  cost: +rowCost(w).toFixed(6),
  tokens: w.totalTokens,
  input: w.inputTokens,
  output: w.outputTokens,
  cacheRead: w.cacheReadTokens,
  cacheCreation: w.cacheCreationTokens,
  models: w.modelsUsed ?? [],
}));

/* ---------- derived ---------- */
const activeDays = daily.filter((d) => d.active);
const billedTokens = T.inputTokens + T.outputTokens + T.cacheReadTokens + T.cacheCreationTokens;
const cacheHit = T.cacheReadTokens / (T.cacheReadTokens + T.inputTokens + T.cacheCreationTokens);

const peakCost = [...activeDays].sort((a, b) => b.cost - a.cost)[0];
const peakTokens = [...activeDays].sort((a, b) => b.tokens - a.tokens)[0];

// longest consecutive active streak
let streak = 0;
let bestStreak = 0;
let run = 0;
for (const d of daily) {
  if (d.active) {
    run += 1;
    bestStreak = Math.max(bestStreak, run);
  } else run = 0;
}
streak = run;

const totalCost = daily.reduce((sum, d) => sum + d.cost, 0);
const paidCost = models.filter((m) => !m.unpriced).reduce((a, m) => a + m.listCost, 0);
const unpriced = models.filter((m) => m.unpriced);
const pricedTokens = models.filter((m) => !m.unpriced).reduce((a, m) => a + m.tokens, 0);
const unpricedTokens = unpriced.reduce((a, m) => a + m.tokens, 0);
const estimatedUnpricedCost = unpriced.reduce((a, m) => a + m.cost, 0);

const sessionCosts = sessions.map((s) => s.cost);
const avgSession = sessionCosts.reduce((a, b) => a + b, 0) / sessionCosts.length;
const medianSession = [...sessionCosts].sort((a, b) => a - b)[Math.floor(sessionCosts.length / 2)];

const usagePath = path.join(ROOT, "src", "data", "usage.json");
let previousGeneratedAt = null;
if (process.env.ATLAS_PRESERVE_GENERATED_AT === "1") {
  try {
    previousGeneratedAt = JSON.parse(fs.readFileSync(usagePath, "utf8")).generatedAt ?? null;
  } catch {
    /* first run writes a fresh timestamp */
  }
}

const out = {
  generatedAt: previousGeneratedAt ?? new Date().toISOString(),
  window: { start: first, end: last, calendarDays: allDays.length, activeDays: activeDays.length },
  totals: {
    cost: +totalCost.toFixed(6),
    listCost: +T.totalCost.toFixed(6),
    tokens: T.totalTokens,
    input: T.inputTokens,
    output: T.outputTokens,
    cacheRead: T.cacheReadTokens,
    cacheCreation: T.cacheCreationTokens,
    billedTokens,
    cacheHit,
    costPerMillion: totalCost / (T.totalTokens / 1_000_000),
    costPerActiveDay: totalCost / activeDays.length,
    tokensPerActiveDay: T.totalTokens / activeDays.length,
    tokensPerDollar: T.totalTokens / totalCost,
    sessions: sessions.length,
    models: models.length,
    unpricedCount: unpriced.length,
    unpricedModels: unpriced.map((m) => m.name),
    pricedTokens,
    unpricedTokens,
    estimatedUnpricedCost: +estimatedUnpricedCost.toFixed(6),
    estimatedTotalCost: +totalCost.toFixed(6),
  },
  agents: agents.map((a) => ({ ...a, share: a.cost / totalCost })),  daily,
  monthly,
  weekly,
  models,
  sessions,
  blocks,
  highlights: {
    peakCost,
    peakTokens,
    bestStreak,
    currentStreak: streak,
    avgSession,
    medianSession,
    paidCost,
    outputShare: T.outputTokens / billedTokens,
    cacheSaving: T.cacheReadTokens / billedTokens,
  },
};

fs.mkdirSync(path.dirname(usagePath), { recursive: true });
fs.writeFileSync(usagePath, JSON.stringify(out, null, 2));

console.log("wrote src/data/usage.json");
console.log("cost", out.totals.cost.toFixed(2), "tokens", out.totals.tokens);
console.log("cacheHit", (out.totals.cacheHit * 100).toFixed(1) + "%");
console.log("activeDays", out.window.activeDays, "calendar", out.window.calendarDays);
console.log("models", out.models.length, "unpriced", out.totals.unpricedCount);
console.log("peakCost", peakCost.date, peakCost.cost.toFixed(2));
console.log("bestStreak", bestStreak, "current", streak);
console.log("agents", out.agents.map((a) => `${a.label}=${a.cost.toFixed(2)}/${a.tokens}`).join(" "));
