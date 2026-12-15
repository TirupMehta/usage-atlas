import { useEffect, useRef, useState } from "react";
import { usage } from "../lib/data";
import { PLATES, plateAt, plateSlug } from "../lib/plates";
import { clockLabel, compact, longDate, money, pct, capFirst, numberWord } from "../lib/format";
import { LedgerCase } from "./LedgerBrief";

const PAPER = "#DCE2D6";
const INK = "#11160F";
const RED = "#B53217";
const MUTED = "rgba(17,22,15,0.66)";
const FAINT = "rgba(17,22,15,0.14)";
const RULE = "rgba(17,22,15,0.3)";

const grain =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.86' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.5'/></svg>\")";

function csv(): string {
  const head = "date,cost_usd,tokens,input,output,cache_read,cache_creation,agents,models";
  const rows = usage.daily.map((d) =>
    [
      d.date,
      d.cost.toFixed(6),
      d.tokens,
      d.input,
      d.output,
      d.cacheRead,
      d.cacheCreation,
      `"${d.agents.join(" ")}"`,
      `"${d.models.join(" ")}"`,
    ].join(","),
  );
  return `${head}\n${rows.join("\n")}\n`;
}

export function PlateMethod({
  current,
  onClose,
  onIndex,
  onVideo,
  returnFocus,
}: {
  current: number;
  onClose: () => void;
  onIndex: () => void;
  onVideo: () => void;
  /** Element to restore focus to when the sheet closes. */
  returnFocus?: HTMLElement | null;
}) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState<"idle" | "done" | "fail">("idle");
  const [saved, setSaved] = useState(false);
  const plate = plateAt(current);
  const slug = plateSlug(plate);
  const pdfHref = `${import.meta.env.BASE_URL}downloads/${slug}.pdf`;

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const lastFocus =
      returnFocus && returnFocus.isConnected ? returnFocus : (document.activeElement as HTMLElement | null);
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => sheetRef.current?.focus({ preventScroll: true }), 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const sheet = sheetRef.current;
      if (!sheet) return;
      const focusable = Array.from(
        sheet.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey, true);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
      lastFocus?.focus?.({ preventScroll: true });
    };
  }, [onClose, returnFocus]);

  useEffect(() => {
    if (copied === "idle") return;
    const t = window.setTimeout(() => setCopied("idle"), 1800);
    return () => window.clearTimeout(t);
  }, [copied]);

  useEffect(() => {
    if (!saved) return;
    const t = window.setTimeout(() => setSaved(false), 1800);
    return () => window.clearTimeout(t);
  }, [saved]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied("done");
    } catch {
      setCopied("fail");
    }
  };

  const shareLink = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: document.title,
          text: "Usage Atlas — an audited operating record, read ten ways",
          url: window.location.href,
        });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === "AbortError") return;
      }
    }
    await copyLink();
  };

  const download = () => {
    const blob = new Blob([csv()], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `usage-atlas-daily-${usage.window.end}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaved(true);
  };

  const pricedModels = usage.models.filter((m) => !m.unpriced);
  const unpricedModels = [...usage.models.filter((m) => m.unpriced)].sort((a, b) => b.tokens - a.tokens);
  const pricedTokens = pricedModels.reduce((sum, m) => sum + m.tokens, 0);
  const unpricedTokens = unpricedModels.reduce((sum, m) => sum + m.tokens, 0);

  const stats: [string, string, string][] = [
    ["Window", `${usage.window.calendarDays} days`, `${longDate(usage.window.start)} → ${longDate(usage.window.end)}`],
    ["Active days", String(usage.window.activeDays), `${pct(usage.window.activeDays / usage.window.calendarDays, 0)} of the window`],
    ["Total spend", money(usage.totals.cost), `${money(usage.totals.listCost ?? usage.totals.cost)} list floor + ~${money(usage.totals.estimatedUnpricedCost ?? 0)} labeled est. (components rounded; total pre-rounding)`],
    ["Volume", `${compact(usage.totals.tokens, 2)} tokens`, `${compact(usage.totals.cacheRead, 2)} served from cache`],
    ["Cache hit", pct(usage.totals.cacheHit, 1), "of all billed input"],
    ["Sessions", String(usage.totals.sessions), `${money(usage.highlights.avgSession)} average`],
    ["Models", String(usage.totals.models), `${usage.totals.unpricedCount} unpriced (~${money(usage.totals.estimatedUnpricedCost ?? 0)} est.)`],
    ["Effective rate", `${money(usage.totals.costPerMillion, 2)} / 1M`, `${compact(usage.totals.tokensPerDollar, 1)} tokens per dollar`],
  ];

  return (
    <div
      className="plate-method screen-chrome fixed inset-0 z-[90] overflow-y-auto overscroll-contain"
      style={{ background: PAPER, color: INK }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="method-title"
      aria-describedby="method-intro"
    >
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-[0.04]"
        style={{ backgroundImage: grain, backgroundSize: "180px 180px" }}
      />
      <span className="sr-only" role="status" aria-live="polite">
        {saved ? "Daily ledger saved." : copied === "done" ? "Link copied." : copied === "fail" ? "Copy failed. Use the address bar." : ""}
      </span>

      <div
        ref={sheetRef}
        tabIndex={-1}
        className="plate-index-sheet relative mx-auto min-h-dvh w-full max-w-[1240px] px-4 pb-8 pt-8 outline-none sm:px-8 sm:pt-8"
      >
        <header className="sticky top-0 z-20 -mx-4 flex items-center justify-between gap-4 border-b-2 bg-[#DCE2D6] px-4 pb-4 pt-2 sm:-mx-8 sm:px-8" style={{ borderColor: INK }}>
          <div className="flex items-center gap-2">
            <div
 className="grid size-10 place-items-center font-serif text-base leading-none"
              style={{ background: INK, color: PAPER }}
              aria-hidden
            >
              A
            </div>
            <div>
 <div className="font-serif text-base leading-none tracking-[-0.02em]">Usage Atlas</div>
              <div className="mt-2 font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
                Method & sources
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-keyshortcuts="Escape"
            className="group flex min-h-10 items-baseline gap-2 font-serif text-base leading-none underline decoration-transparent underline-offset-4 transition-colors duration-300 ease-fluid hover:decoration-current active:translate-y-px"
          >
            Close
            <span className="font-mono text-sm tracking-normal no-underline" style={{ color: MUTED }}>
              esc
            </span>
          </button>
        </header>

        <section className="flex flex-col gap-8 py-8 lg:grid lg:grid-cols-12 lg:gap-x-8">
          <div className="lg:col-span-7">
            <h1
              id="method-title"
              className="max-w-[16ch] font-serif text-display leading-none tracking-[-0.04em]"
            >
              How this was counted.
            </h1>
          </div>
          <div className="flex flex-col justify-end lg:col-span-5">
            <p
              id="method-intro"
              className="max-w-[42ch] font-serif text-base leading-[1.5]"
              style={{ color: MUTED, textWrap: "pretty" }}
            >
              {capFirst(numberWord(PLATES.length))} designs, one record. Every figure in every plate comes from the same
              local ledger, priced the same way. What follows is the case for reading it as evidence of disciplined
              leverage, the arithmetic behind the pictures, and the limits the arithmetic leaves out.
            </p>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {stats.map(([label, value, note]) => (
            <div key={label} className="border p-4" style={{ background: PAPER, borderColor: RULE }}>
              <div className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
                {label}
              </div>
              <div className="mt-2 font-serif text-base leading-none tabular-nums tracking-[-0.02em]">{value}</div>
              <div className="mt-2 font-mono text-sm leading-relaxed" style={{ color: MUTED }}>
                {note}
              </div>
            </div>
          ))}
        </div>

        <div className="py-8">
          <LedgerCase detailed />
        </div>

        <section className="flex flex-col gap-8 py-8 lg:grid lg:grid-cols-12 lg:gap-x-8">
          <div className="lg:col-span-7">
            <h2 className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
              The sum
            </h2>
            <ol className="mt-4 border-t" style={{ borderColor: RULE }}>
              {[
                {
                  n: "01",
                  title: "Read the record",
                  body: `${capFirst(numberWord(usage.agents.length))} command-line agents write local transcripts. ccusage exports them into daily, weekly, monthly, session and block JSON; nothing here touches a server or a shared account.`,
                },
                {
                  n: "02",
                  title: "Count every token class",
                  body: `Input, output, cache read and cache write are kept apart. ${compact(usage.totals.unclassifiedTokens, 2)} tokens have no class in the export and sit outside billed volume. Cache reads dominate: they are ${pct(usage.totals.cacheHit, 1)} of billed input, which is why ${compact(usage.totals.tokens, 2)} tokens cost hundreds rather than tens of thousands.`,
                },
                {
                  n: "03",
                  title: "Price at the public list",
                  body: `Priced models use published per-million rates, with cached reads at their discounted rate. Summed without rounding, they give the ${money(usage.totals.listCost ?? usage.totals.cost)} list floor.`,
                },
                {
                  n: "04",
                  title: "Record the gaps",
                  body: `${usage.totals.unpricedCount} models have no published price (${compact(unpricedTokens, 2)} tokens). They count as $0 on the ${money(usage.totals.listCost ?? usage.totals.cost)} list floor and are listed in full below. The ${money(usage.totals.cost)} headline adds a separately labeled ~${money(usage.totals.estimatedUnpricedCost ?? 0)} mid-tier estimate — an estimate, not an invoice.`,
                },
              ].map((s) => (
                <li
                  key={s.n}
                  className="grid grid-cols-[38px_1fr] gap-2 border-b py-4"
                  style={{ borderColor: FAINT }}
                >
                  <span className="font-mono text-sm tabular-nums" style={{ color: RED }}>
                    {s.n}
                  </span>
                  <div>
 <h3 className="font-serif text-base leading-tight tracking-[-0.02em]">{s.title}</h3>
                    <p className="mt-2 max-w-[58ch] text-sm leading-[1.55]" style={{ color: MUTED }}>
                      {s.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <aside className="lg:col-span-5">
            <h2 className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
              What the total leaves out
            </h2>
            <div className="mt-4 border p-4" style={{ borderColor: RULE }}>
 <p className="font-serif text-base leading-[1.35]">
                A figure for what was <span className="font-semibold">metered</span>, not for what was paid.
              </p>
              <ul className="mt-4 space-y-2 text-sm leading-[1.55]" style={{ color: MUTED }}>
                {[
                  "Subscriptions, credits and free tiers are invisible here. The ledger prices tokens, not invoices.",
                  `${usage.totals.unpricedCount} unpriced models count as $0 on the ${money(usage.totals.listCost ?? usage.totals.cost)} list floor, while the headline adds a labeled ~${money(usage.totals.estimatedUnpricedCost ?? 0)} mid-tier estimate. An actual invoice could be higher or lower than either.`,
                  "Only this machine's transcripts are read. Cloud runs, teammates and older deleted sessions are absent.",
                  "Cache pricing follows published rates, which can change between exports.",
                ].map((line) => (
                  <li key={line} className="grid grid-cols-[12px_1fr] gap-2">
                    <span aria-hidden style={{ color: RED }}>
                      —
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <h2 className="mt-8 font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
              Reproduce it
            </h2>
            <pre
              className="mt-2 overflow-x-auto border p-2 font-mono text-sm leading-relaxed"
              style={{ borderColor: RULE, color: INK }}
            >
              <code>npx ccusage daily monthly weekly session blocks --json</code>
            </pre>
            <p className="mt-2 font-mono text-sm leading-relaxed" style={{ color: MUTED }}>
              Snapshot generated {clockLabel(usage.generatedAt)}. Scripts in the repository distil the exports into one
              JSON file. Blended rate, cost per active day and tokens per dollar use the headline total (list floor plus
              labeled estimate).
            </p>
          </aside>
        </section>

        <section className="border-t py-8" style={{ borderColor: RULE }}>
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
                By agent · spend vs. volume
              </h2>
 <p className="mt-2 font-serif text-base leading-tight tracking-[-0.02em]">
                Where the tokens and dollars landed
              </p>
            </div>
            <div className="font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
              {pricedModels.length} priced ({compact(pricedTokens, 2)} tok → {money(usage.totals.listCost ?? usage.totals.cost)}) ·{" "}
              {unpricedModels.length} unpriced ({compact(unpricedTokens, 2)} tok → ~{money(usage.totals.estimatedUnpricedCost ?? 0)} est.)
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse">
              <thead>
                <tr
                  className="border-b font-mono text-sm uppercase tracking-[0.08em]"
                  style={{ borderColor: INK, color: MUTED }}
                >
                  <th className="py-2 text-left font-normal">Agent</th>
                  <th className="py-2 text-right font-normal">Spend</th>
                  <th className="py-2 pl-4 text-right font-normal">Share</th>
                  <th className="py-2 pl-4 text-right font-normal">Tokens</th>
                  <th className="py-2 pl-4 text-right font-normal">Sessions</th>
                  <th className="py-2 pl-4 text-right font-normal">Days</th>
                  <th className="py-2 pl-4 text-right font-normal">Models</th>
                </tr>
              </thead>
              <tbody>
                {usage.agents.map((a) => (
                  <tr key={a.id} className="border-b" style={{ borderColor: FAINT }}>
                    <td className="py-2 font-serif text-base">{a.label}</td>
                    <td className="py-2 text-right font-mono text-sm tabular-nums">{money(a.cost)}</td>
                    <td className="py-2 pl-4 text-right font-mono text-sm tabular-nums" style={{ color: MUTED }}>
                      {pct(a.share, 1)}
                    </td>
                    <td className="py-2 pl-4 text-right font-mono text-sm tabular-nums">{compact(a.tokens, 2)}</td>
                    <td className="py-2 pl-4 text-right font-mono text-sm tabular-nums" style={{ color: MUTED }}>
                      {a.sessions}
                    </td>
                    <td className="py-2 pl-4 text-right font-mono text-sm tabular-nums" style={{ color: MUTED }}>
                      {a.days}
                    </td>
                    <td className="py-2 pl-4 text-right font-mono text-sm tabular-nums" style={{ color: MUTED }}>
                      {a.models}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {unpricedModels.length > 0 && (
          <section className="border-t py-8" style={{ borderColor: RULE }}>
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <h2 className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: RED }}>
                  Unpriced & free models · $0 on the list floor
                </h2>
 <p className="mt-2 font-serif text-base leading-tight tracking-[-0.02em]">
                  {unpricedModels.length} models with missingPricing ({compact(unpricedTokens, 2)} tokens)
                </p>
              </div>
              <div className="font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
                Sorted by total tokens · ~{money(usage.totals.estimatedUnpricedCost ?? 0)} est. at sibling/flash rates
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[660px] border-collapse">
                <thead>
                  <tr
                    className="border-b font-mono text-sm uppercase tracking-[0.08em]"
                    style={{ borderColor: INK, color: MUTED }}
                  >
                    <th className="w-8 py-2 text-left font-normal">No</th>
                    <th className="py-2 text-left font-normal">Model</th>
                    <th className="py-2 pl-4 text-right font-normal">Tokens</th>
                    <th className="py-2 pl-4 text-right font-normal">Input</th>
                    <th className="py-2 pl-4 text-right font-normal">Output</th>
                    <th className="py-2 pl-4 text-right font-normal">Cache Read</th>
                    <th className="py-2 pl-4 text-right font-normal">Days</th>
                    <th className="py-2 pl-4 text-right font-normal">Est. Value</th>
                  </tr>
                </thead>
                <tbody>
                  {unpricedModels.map((m, i) => (
                    <tr key={m.name} className="border-b" style={{ borderColor: FAINT }}>
                      <td className="py-2 font-mono text-sm tabular-nums" style={{ color: MUTED }}>
                        {String(i + 1).padStart(2, "0")}
                      </td>
                      <td className="py-2 font-mono text-sm">{m.name}</td>
                      <td className="py-2 pl-4 text-right font-mono text-sm tabular-nums">{compact(m.tokens, 2)}</td>
                      <td className="py-2 pl-4 text-right font-mono text-sm tabular-nums" style={{ color: MUTED }}>
                        {compact(m.input, 1)}
                      </td>
                      <td className="py-2 pl-4 text-right font-mono text-sm tabular-nums" style={{ color: MUTED }}>
                        {compact(m.output, 1)}
                      </td>
                      <td className="py-2 pl-4 text-right font-mono text-sm tabular-nums" style={{ color: MUTED }}>
                        {compact(m.cacheRead, 1)}
                      </td>
                      <td className="py-2 pl-4 text-right font-mono text-sm tabular-nums" style={{ color: MUTED }}>
                        {m.days}
                      </td>
                      <td className="py-2 pl-4 text-right font-mono text-sm tabular-nums" style={{ color: RED }}>
                        ~{money(m.estimatedCost ?? 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className="flex flex-col gap-8 border-t py-8 lg:grid lg:grid-cols-12 lg:gap-x-8" style={{ borderColor: RULE }}>
          <div className="lg:col-span-7">
            <h2 className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
              Keyboard
            </h2>
            <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
              {[
                ["I", "Open the index of plates"],
                ["0 – 9", "Jump straight to a plate"],
                ["← / →", "Previous or next plate"],
                ["Home / End", "First or last plate"],
                ["/", "Filter the plates, in the index"],
                ["R", "A random plate"],
                ["S", "Share this plate"],
                ["V", "Export a video for this plate"],
                ["H", "Hide or show the plate controls"],
                ["?", "This method sheet"],
                ["Esc", "Close a sheet"],
              ].map(([key, action]) => (
                <div key={key} className="flex items-baseline justify-between gap-4 border-b py-2" style={{ borderColor: FAINT }}>
                  <dt className="font-mono text-sm" style={{ color: RED }}>
                    {key}
                  </dt>
                  <dd className="text-right text-sm" style={{ color: MUTED }}>
                    {action}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-5">
            <h2 className="font-mono text-sm uppercase tracking-[0.1em]" style={{ color: MUTED }}>
              Take it with you
            </h2>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => void shareLink()}
                aria-keyshortcuts="S"
                className="flex min-h-12 items-center justify-between border px-2 py-2 text-left transition-colors duration-300 ease-fluid hover:bg-[#11160F]/[0.06] active:translate-y-px focus-visible:outline-2"
                style={{ borderColor: RULE }}
              >
                <span className="font-serif text-base">Share this plate</span>
                <span className="font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
                  share
                </span>
              </button>
              <a
                href={pdfHref}
                download={`usage-atlas-${slug}.pdf`}
                className="flex min-h-12 items-center justify-between border px-2 py-2 text-left transition-colors duration-300 ease-fluid hover:bg-[#11160F]/[0.06] active:translate-y-px focus-visible:outline-2"
                style={{ borderColor: RULE }}
              >
                <span className="font-serif text-base">Download the whole page (PDF)</span>
                <span className="font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
                  page
                </span>
              </a>
              <button
                type="button"
                onClick={onVideo}
                aria-keyshortcuts="V"
                className="flex min-h-12 items-center justify-between border px-2 py-2 text-left transition-colors duration-300 ease-fluid hover:bg-[#11160F]/[0.06] active:translate-y-px focus-visible:outline-2"
                style={{ borderColor: RULE }}
              >
                <span className="font-serif text-base">Export this plate as a video</span>
                <span className="font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
                  video
                </span>
              </button>
              <button
                type="button"
                onClick={download}
                className="flex min-h-12 items-center justify-between border px-2 py-2 text-left transition-colors duration-300 ease-fluid hover:bg-[#11160F]/[0.06] active:translate-y-px focus-visible:outline-2"
                style={{ borderColor: RULE }}
              >
                <span className="font-serif text-base">{saved ? "Daily ledger saved" : "Download the daily ledger"}</span>
                <span className="font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
                  csv
                </span>
              </button>
              <button
                type="button"
                onClick={copyLink}
                className="flex min-h-12 items-center justify-between border px-2 py-2 text-left transition-colors duration-300 ease-fluid hover:bg-[#11160F]/[0.06] active:translate-y-px focus-visible:outline-2"
                style={{ borderColor: RULE }}
              >
                <span className="font-serif text-base">
                  {copied === "done" ? "Link copied" : copied === "fail" ? "Copy failed — use the address bar" : "Copy this plate's link"}
                </span>
                <span className="font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
                  url
                </span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex min-h-12 items-center justify-between border px-2 py-2 text-left transition-colors duration-300 ease-fluid hover:bg-[#11160F]/[0.06] active:translate-y-px focus-visible:outline-2"
                style={{ borderColor: RULE }}
              >
                <span className="font-serif text-base">Print the current plate</span>
                <span className="font-mono text-sm uppercase tracking-[0.08em]" style={{ color: MUTED }}>
                  pdf
                </span>
              </button>
              <button
                type="button"
                onClick={onIndex}
                className="mt-2 flex items-center justify-between px-0 py-2 text-left font-serif text-base underline decoration-[rgba(17,22,15,0.35)] underline-offset-4 transition-colors duration-300 hover:decoration-[#B53217]"
              >
                <span>Open the index of plates</span>
                <span aria-hidden>→</span>
              </button>
            </div>
          </div>
        </section>

        <footer
          className="flex flex-wrap items-end justify-between gap-4 border-t pt-4 font-mono text-sm leading-relaxed"
          style={{ borderColor: RULE, color: MUTED }}
        >
          <div>
            Source: npx ccusage daily monthly weekly session blocks --json
            <br />
            {PLATES.length} plates · one record · generated {clockLabel(usage.generatedAt)}
          </div>
          <div className="uppercase tracking-[0.1em]" style={{ color: INK }}>
            Headline = list floor + labeled estimate
          </div>
        </footer>
      </div>
    </div>
  );
}
