import { usage } from "../lib/data";
import type { Plate } from "../lib/plates";
import { plateSlug } from "../lib/plates";
import { clockLabel, compact, longDate, money, numberWord, pct } from "../lib/format";

const PAPER = "#F4EFE2";
const INK = "#15150F";
const RED = "#B53217";
const MUTED = "rgba(21,21,15,0.68)";
const RULE = "rgba(21,21,15,0.2)";

/** Every claim below is computed from the same usage ledger as the plates. */
function ledgerFacts() {
  const t = usage.totals;
  const sortedModels = [...usage.models].sort((a, b) => b.cost - a.cost);
  const topModel = sortedModels[0];
  const sortedAgents = [...usage.agents].sort((a, b) => b.cost - a.cost);
  const topAgent = sortedAgents[0];
  return {
    total: money(t.cost),
    list: money(t.listCost ?? t.cost),
    est: money(t.estimatedUnpricedCost ?? 0),
    tokens: compact(t.tokens, 2),
    billedTokens: compact(t.billedTokens, 2),
    cacheRead: compact(t.cacheRead, 2),
    cacheHit: pct(t.cacheHit, 1),
    output: compact(t.output, 2),
    sessions: t.sessions,
    models: t.models,
    unpriced: t.unpricedCount,
    unpricedTokens: compact(t.unpricedTokens ?? 0, 2),
    agents: usage.agents.length,
    activeDays: usage.window.activeDays,
    calendarDays: usage.window.calendarDays,
    streak: usage.highlights.bestStreak,
    costPerMillion: `$${t.costPerMillion.toFixed(2)}`,
    costPerActiveDay: money(t.costPerActiveDay),
    avgSession: money(usage.highlights.avgSession),
    medianSession: money(usage.highlights.medianSession),
    tokensPerDollar: compact(t.tokensPerDollar, 1),
    peakCost: money(usage.highlights.peakCost.cost),
    peakDate: longDate(usage.highlights.peakCost.date),
    topModel: topModel ? { name: topModel.name, cost: money(topModel.cost) } : null,
    topAgent: topAgent ? { label: topAgent.label, cost: money(topAgent.cost), share: pct(topAgent.share, 1) } : null,
    window: `${longDate(usage.window.start)} → ${longDate(usage.window.end)}`,
    generated: clockLabel(usage.generatedAt),
  };
}

function ledgerQuestions() {
  const f = ledgerFacts();
  return [
    {
      q: "Isn’t this just burning tokens?",
      a: `No. ${f.cacheHit} of billed input was served from cache (${f.cacheRead} tokens), the blended effective rate is ${f.costPerMillion} per million tokens, and the run averaged ${f.costPerActiveDay} per active day. Volume followed sustained work; the discipline is in how efficiently it ran.`,
    },
    {
      q: "Does token spend prove good engineering?",
      a: `Not by itself, and this atlas does not ask you to believe it does. It documents a repeatable system: ${f.agents} agent CLIs, ${f.models} models evaluated, ${f.sessions} sessions, a ${f.streak} day streak, and one ledger reconciled to the cent. Shipped work is the verdict; this is the operating record behind it.`,
    },
    {
      q: "Why trust the figures?",
      a: `One local ccusage export produces one JSON ledger, generated ${f.generated}; every plate, PDF and film reads from it. The list floor is ${f.list}: priced models at published list rates, with ${f.unpriced} unpriced models counted at $0. The headline ${f.total} adds a separately labeled ${f.est} estimate at mid-tier rates. Totals are computed before rounding, so rounded components can differ by one cent. Subscriptions and credits are excluded.`,
    },
    {
      q: "What is included, and what is not?",
      a: `Included: local transcripts from ${f.agents} command line agents exported with npx ccusage, priced at published list rates with discounted cache reads. Not included: cloud runs, teammates, deleted sessions, subscriptions, credits or free tiers. The ledger reports every day in the window — ${numberWord(usage.window.activeDays)} active out of ${f.calendarDays}, quiet days and zero months included.`,
    },
  ];
}

/** Inline version used in the index and method sheet. */
export function LedgerCase({
  detailed = false,
  onMethod,
}: {
  detailed?: boolean;
  onMethod?: () => void;
}) {
  const f = ledgerFacts();
  const questions = ledgerQuestions();
  const pillars = [
    {
      label: "Efficiency",
      value: `${f.cacheHit} cache hit`,
      note: `${f.cacheRead} tokens read from cache · ${f.costPerMillion} per 1M blended · ${f.costPerActiveDay} per active day`,
    },
    {
      label: "Range",
      value: `${f.agents} agents · ${f.models} models`,
      note: `${f.sessions} sessions across five CLIs${f.topModel ? ` · top model ${f.topModel.name} at ${f.topModel.cost}` : ""}`,
    },
    {
      label: "Cadence",
      value: `${f.activeDays} active days`,
      note: `of ${f.calendarDays} in the window · ${f.streak} day longest streak · ${f.avgSession} average session`,
    },
  ];

  return (
    <section
      aria-labelledby="ledger-case-title"
      className="relative border-t pt-4"
      style={{ borderColor: RULE, color: INK }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <span className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: RED }}>
          Read it right
        </span>
        <span className="hidden font-mono text-sm uppercase tracking-[0.08em] sm:inline" style={{ color: MUTED }}>
          {f.generated} · {f.window}
        </span>
      </div>

      <div className="mt-2 grid gap-x-8 gap-y-2 lg:grid-cols-12">
        <h2
          id="ledger-case-title"
 className="font-serif text-base font-semibold leading-tight tracking-[-0.02em] lg:col-span-5"
          style={{ textWrap: "balance" }}
        >
          Leverage, measured — not a token scoreboard.
        </h2>
        <p className="max-w-[62ch] text-base leading-[1.55] lg:col-span-7" style={{ color: MUTED }}>
          Token volume alone is not proof of engineering skill, and this atlas does not claim it is. It is an audited
          operating record of a one-person, multi-agent practice: how efficiently it ran, how broadly it was tested, and
          how steadily it was sustained. Every figure comes from one ccusage export and reconciles to the cent.
        </p>
      </div>

      <dl className="mt-4 grid gap-x-8 gap-y-2 border-t pt-4 sm:grid-cols-3" style={{ borderColor: RULE }}>
        {pillars.map((p) => (
          <div key={p.label}>
            <dt className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: RED }}>
              {p.label}
            </dt>
 <dd className="mt-2 font-serif text-base leading-tight tracking-[-0.015em] tabular-nums">{p.value}</dd>
            <dd className="mt-2 text-sm leading-snug" style={{ color: MUTED }}>
              {p.note}
            </dd>
          </div>
        ))}
      </dl>

      {detailed ? (
        <div className="mt-8 grid gap-x-8 gap-y-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h3 className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
              Skeptic’s check
            </h3>
            <dl className="mt-2 border-t" style={{ borderColor: RULE }}>
              {questions.map((item) => (
                <div key={item.q} className="border-b py-2" style={{ borderColor: RULE }}>
                  <dt className="font-serif text-base font-medium leading-snug">{item.q}</dt>
                  <dd className="mt-2 max-w-[68ch] text-sm leading-relaxed" style={{ color: MUTED }}>
                    {item.a}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="lg:col-span-5">
            <h3 className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
              What this does not claim
            </h3>
            <div className="mt-2 border p-4" style={{ borderColor: RULE }}>
 <p className="font-serif text-base leading-[1.35]">
                Not a measure of code quality, seniority, or business outcomes.
              </p>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: MUTED }}>
                Those belong to shipped work and code review, not to a usage ledger. What is verifiable here is narrower
                and still uncommon: a sustained multi-agent practice, aggressive cache reuse, and accounting that can be
                reproduced from one command.
              </p>
              <code
                className="mt-2 block overflow-x-auto whitespace-pre font-mono text-sm leading-relaxed"
                style={{ color: MUTED }}
              >
                npx ccusage daily monthly weekly session blocks --json
              </code>
            </div>
            <ul className="mt-2 space-y-2 text-sm leading-relaxed" style={{ color: MUTED }}>
              <li>
                <strong className="font-medium" style={{ color: INK }}>
                  Floor and estimate, separated:
                </strong>{" "}
                {f.unpriced} unpriced models ({f.unpricedTokens} tokens) count as $0 on the {f.list} list floor. The{" "}
                {f.total} headline adds a labeled {f.est} mid-tier estimate — an estimate, not an invoice.
              </li>
              <li>
                <strong className="font-medium" style={{ color: INK }}>
                  Rate basis:
                </strong>{" "}
                blended rate, cost per active day and tokens per dollar use the headline total ({f.total}).
              </li>
              <li>
                <strong className="font-medium" style={{ color: INK }}>
                  One cent honesty:
                </strong>{" "}
                totals are calculated before rounding. Rounded components ({f.list} list + {f.est} est.) can therefore
                differ from {f.total} by one cent.
              </li>
              <li>
                <strong className="font-medium" style={{ color: INK }}>
                  Every day counted:
                </strong>{" "}
                {f.calendarDays} calendar days in the window, {f.activeDays} active, quiet months shown as zero.
              </li>
            </ul>
            {onMethod && (
              <button
                type="button"
                onClick={onMethod}
                className="mt-4 inline-flex min-h-10 items-baseline gap-2 font-serif text-base underline decoration-[rgba(21,21,15,0.35)] underline-offset-4 transition-colors duration-300 hover:decoration-[#B53217] focus-visible:outline-2"
              >
                Open method &amp; sources <span aria-hidden>→</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        onMethod && (
          <button
            type="button"
            onClick={onMethod}
            className="mt-4 inline-flex min-h-10 items-baseline gap-2 font-serif text-base underline decoration-[rgba(21,21,15,0.35)] underline-offset-4 transition-colors duration-300 hover:decoration-[#B53217] focus-visible:outline-2"
          >
            How this ledger was counted <span aria-hidden>→</span>
          </button>
        )
      )}
    </section>
  );
}

/** Print-only cover that leads every exported PDF. Hidden on screen. */
export function PrintBrief({ plate }: { plate: Plate }) {
  const f = ledgerFacts();
  const questions = ledgerQuestions();
  const stats: [string, string, string][] = [
    ["Total / list + est.", f.total, `${f.list} list floor (${f.unpriced} unpriced models at $0) + ${f.est} labeled est.`],
    ["Tokens processed", f.tokens, `${f.billedTokens} billed · ${f.output} output written`],
    ["Cache efficiency", `${f.cacheHit} hit`, `${f.cacheRead} tokens served from cache · ${f.costPerMillion} per 1M blended`],
    ["Operating cadence", `${f.activeDays} active days`, `of ${f.calendarDays} · ${f.streak} day longest streak · ${f.avgSession} average session`],
    ["Tools evaluated", `${f.agents} agents · ${f.models} models`, `${f.sessions} sessions · ${f.unpriced} unpriced models · ${f.tokensPerDollar} tokens per $1 (headline basis)`],
    ["Peak day", f.peakCost, `${f.peakDate} · ${f.costPerActiveDay} per active day`],
  ];

  return (
    <aside
      className="print-brief p-8"
      style={{ background: PAPER, color: INK, fontFamily: "var(--font-sans)" }}
      aria-label="Ledger brief"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 pb-2" style={{ borderColor: INK }}>
        <span className="font-mono text-sm uppercase tracking-[0.16em]" style={{ color: RED }}>
          Usage Atlas · Ledger brief
        </span>
        <span className="font-mono text-sm uppercase tracking-[0.12em]" style={{ color: MUTED }}>
          Plate {String(plate.key).padStart(2, "0")} — {plate.name} · tirup.in
        </span>
      </div>

      <div className="mt-4 grid items-start gap-x-8 gap-y-2 lg:grid-cols-12">
        <h1 className="font-serif text-display leading-[1.05] tracking-[-0.03em] lg:col-span-5">
          Leverage, measured. Not a token scoreboard.
        </h1>
        <p className="max-w-[62ch] text-base leading-[1.55] lg:col-span-7" style={{ color: MUTED }}>
          Token volume alone is not proof of engineering skill, and this atlas does not claim it is. It is an audited
          operating record of a one-person, multi-agent practice: how efficiently it ran, how broadly it was tested, and
          how steadily it was sustained. Every figure comes from one local ccusage export, generated {f.generated}, and
          reconciles to the cent.
        </p>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map(([label, value, note]) => (
          <div key={label} className="border p-4" style={{ background: PAPER, borderColor: RULE }}>
            <div className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: RED }}>
              {label}
            </div>
            <div className="mt-2 font-serif text-base leading-tight tabular-nums">{value}</div>
            <div className="mt-2 text-sm leading-snug" style={{ color: MUTED }}>
              {note}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-x-8 gap-y-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: RED }}>
            Skeptic’s check
          </h2>
          <dl className="mt-2 border-t" style={{ borderColor: RULE }}>
            {questions.map((item) => (
              <div key={item.q} className="border-b py-2" style={{ borderColor: RULE }}>
                <dt className="font-serif text-base font-medium leading-snug">{item.q}</dt>
                <dd className="mt-2 text-sm leading-relaxed" style={{ color: MUTED }}>
                  {item.a}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="lg:col-span-5">
          <h2 className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: RED }}>
            What this does not claim
          </h2>
 <p className="mt-2 font-serif text-base leading-[1.3]">
            Not a measure of code quality, seniority, or business outcomes.
          </p>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: MUTED }}>
            Those belong to shipped work and code review, not a usage ledger. What is verifiable here is narrower and
            still uncommon: a sustained multi-agent practice ({f.agents} CLIs, {f.models} models, {f.sessions} sessions,
            {" "}
            {f.activeDays} active days), {f.cacheHit} cache reuse, and accounting anyone can reproduce.
          </p>
          <h2 className="mt-4 font-mono text-sm uppercase tracking-[0.1em]" style={{ color: RED }}>
            Reproduce it
          </h2>
          <pre className="mt-2 whitespace-pre-wrap font-mono text-sm leading-relaxed">
            npx ccusage daily monthly weekly session blocks --json
          </pre>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: MUTED }}>
            Window {f.window}. The list floor is {f.list}: priced models at public list rates, with {f.unpriced}{" "}
            unpriced models ({f.unpricedTokens} tokens) counted at $0. The {f.total} headline adds a labeled {f.est}{" "}
            mid-tier estimate — an estimate, not an invoice. Totals are computed before rounding, so rounded components
            can differ by one cent. Blended rate, cost per active day and tokens per dollar use the headline total.
            Subscriptions, credits and cloud runs are excluded.
          </p>
        </div>
      </div>

      <div
        className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t pt-2 font-mono text-sm uppercase tracking-[0.1em]"
        style={{ borderColor: INK, color: MUTED }}
      >
        <span>Usage Atlas · one ledger, ten readings · tirup.in</span>
        <span>
          {plate.name} · #{plateSlug(plate)} · {f.generated}
        </span>
      </div>
    </aside>
  );
}
