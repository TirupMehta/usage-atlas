export type DailyRow = {
  date: string;
  cost: number;
  tokens: number;
  input: number;
  output: number;
  cacheRead: number;
  cacheCreation: number;
  agents: string[];
  models: string[];
  active: boolean;
};

export type ModelRow = {
  name: string;
  family: string;
  cost: number;
  listCost?: number;
  tokens: number;
  input: number;
  output: number;
  cacheRead: number;
  cacheCreation: number;
  unpriced: boolean;
  paid: boolean;
  days: number;
  estimatedCost?: number;
  rateSource?: "list" | "mid-tier-fallback";
};

export type SessionRow = {
  id: string;
  shortId: string;
  agent: string;
  cost: number;
  tokens: number;
  input: number;
  output: number;
  cacheRead: number;
  cacheCreation: number;
  models: string[];
  lastActivity: string | null;
};

export type BlockRow = {
  id: string;
  start: string;
  end: string;
  actualEnd: string;
  cost: number;
  tokens: number;
  entries: number;
  models: string[];
  isActive: boolean;
  burnRate: number | null;
  projection: number | null;
};

export type PeriodRow = {
  period: string;
  cost: number;
  tokens: number;
  input: number;
  output: number;
  cacheRead: number;
  cacheCreation: number;
  models: string[];
};

export type Usage = {
  generatedAt: string;
  window: { start: string; end: string; calendarDays: number; activeDays: number };
  totals: {
    cost: number;
    listCost?: number;
    tokens: number;
    input: number;
    output: number;
    cacheRead: number;
    cacheCreation: number;
    billedTokens: number;
    unclassifiedTokens: number;
    cacheHit: number;
    costPerMillion: number;
    costPerActiveDay: number;
    tokensPerActiveDay: number;
    tokensPerDollar: number;
    sessions: number;
    models: number;
    unpricedCount: number;
    unpricedModels: string[];
    pricedTokens?: number;
    unpricedTokens?: number;
    estimatedUnpricedCost?: number;
    estimatedTotalCost?: number;
  };
  agents: {
    id: string;
    label: string;
    cost: number;
    tokens: number;
    input: number;
    output: number;
    cacheRead: number;
    cacheCreation: number;
    days: number;
    sessions: number;
    models: number;
    modelList: string[];
    share: number;
  }[];
  daily: DailyRow[];
  monthly: PeriodRow[];
  weekly: PeriodRow[];
  models: ModelRow[];
  sessions: SessionRow[];
  blocks: BlockRow[];
  highlights: {
    peakCost: DailyRow;
    peakTokens: DailyRow;
    bestStreak: number;
    currentStreak: number;
    avgSession: number;
    medianSession: number;
    paidCost: number;
    outputShare: number;
    cacheSaving: number;
  };
};
