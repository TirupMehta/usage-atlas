# Usage Atlas

**Leverage, measured — not a token scoreboard.**

An audited operating record of one person running a multi-agent practice, set ten ways. One local [`ccusage`](https://github.com/ryoppippi/ccusage) ledger, ten art-directed readings: an operations console, an audit, a terminal, a poster, a technical drawing, a newspaper, a gallery, a trading floor, a map, and a risograph print.

React 19 · Vite 8 · TypeScript · Tailwind CSS v4 · PWA · zero runtime UI dependencies

![Usage Atlas — index of plates](docs/preview.png)

> Token volume alone is not proof of engineering skill, and this atlas does not claim it is. It records inputs, efficiency and cadence from one local `ccusage` export — reconciled to the cent — and leaves the verdict to shipped work.

## Contents

- [Why this exists](#why-this-exists)
- [The ten plates](#the-ten-plates)
- [Features](#features)
- [Quick start](#quick-start)
- [Commands](#commands)
- [Design system](#design-system)
- [Architecture](#architecture)
- [Data & methodology](#data--methodology)
- [Exports: PDF & film](#exports-pdf--film)
- [PWA & accessibility](#pwa--accessibility)
- [Refreshing the ledger](#refreshing-the-ledger)
- [Publishing on tirup.in](#publishing-on-tirupin)
- [License](#license)

## Why this exists

Most token dashboards stop at a bigger number. Usage Atlas treats the ledger like an editorial artefact and answers the obvious objection before it is raised:

- **The claim is narrow and verifiable.** One `ccusage` export produces one JSON ledger (`src/data/usage.json`); every plate, PDF and film reads from it. It shows a sustained multi-agent practice — agent CLIs, models evaluated, sessions, cache reuse, active days, exact accounting — not a skill score.
- **Floor and estimate are never mixed silently.** The **list floor** prices models at published list rates and counts unpriced models as **$0**. The **headline total** adds a separately labeled mid-tier estimate for models `ccusage` marks `missingPricing`. The estimate is not an invoice.
- **One-cent honesty.** Totals are computed before rounding, so rounded components can differ from the unrounded headline by one cent. That is disclosed everywhere.
- **Nothing hidden.** Quiet days and zero months are shown; subscriptions, credits, free tiers, cloud runs, teammates and deleted sessions are excluded and labeled as such.
- **Where it lives.** The index **Read it right** section, the method sheet's **Skeptic's check** and **What this does not claim**, the **Ledger brief** that closes every PDF, the film's record scenes and closing line, and the figure-free FAQPage JSON-LD in `index.html`.

## The ten plates

| Key | Plate | Look | Route |
|---|---|---|---|
| 0 | Command deck | Bone-and-gold operating report, one serif figure, flat chart | `#command-deck` |
| 1 | Paper ledger | Warm cream audit, hairline tables, a word reveal | `#paper-ledger` |
| 2 | Phosphor terminal | Monospace zsh session, lime ASCII charts | `#phosphor-terminal` |
| 3 | Brutalist poster | White, black rules, signal red, oversized numerals | `#brutalist-poster` |
| 4 | Blueprint | Navy and cyan drafting sheet, parts list, title block | `#blueprint` |
| 5 | Broadsheet | Newsprint masthead, columns, classifieds, weather box | `#broadsheet` |
| 6 | Museum | Bone white, enormous air, numbered plates | `#museum` |
| 7 | Trading floor | Black terminal, amber ticker, order book, monthly totals | `#trading-floor` |
| 8 | Cartography | Parchment, ink contours, compass rose, survey legend | `#cartography` |
| 9 | Risograph | Two colour overprint, grain, loose registration | `#risograph` |

Legacy numeric hashes (`#p=4`) still resolve.

![Command deck plate](docs/plate-command-deck.png)

## Features

- **Index of plates** — the front door: live SVG previews, instant filter (`/` or `Ctrl+F`), keyboard-navigable filtered rows, empty state, random plate, and the **Read it right** case strip.
- **Plate switcher dock** — 64px plate number, name and kicker, prev/next, Index / Method / Share / Print, **Download page** PDF, **Export video**, freshness timestamp, and a persistent **Hide ×** control (restore via `Show controls` or `H`). It steps aside while reading down a page and returns on scroll up or focus.
- **Method & sources** — the case, skeptic's check, arithmetic, limits, per-agent and unpriced-model tables, daily CSV, share, link copy, print, PDF and video.
- **Whole-page PDFs** — one print-ready PDF per plate, artwork first and the **Ledger brief** as its closing panel/page. Regenerate all ten with `npm run export:pages`.
- **Plate films** — 17s, 1280×720, 30fps personalised films rendered live with Canvas 2D and recorded with `MediaRecorder` (MP4/H.264 preferred, WebM fallback). Shows total with floor/estimate split, tokens, sessions, models, cache hit, top agents and model, monthly bars, active-day cadence and the closing line.
- **Keyboard-first** — `I` index, `/` filter, `0–9` jump, `←/→` walk, `Home/End` ends, `R` random, `S` share, `V` film, `H` hide/show dock, `?`/`M` method, `Esc` close.
- **PWA & offline** — installable manifest, generated icons, production-only service worker with network-first navigations and cache-first hashed assets.
- **No external UI packages** — the only runtime dependencies are React, React DOM and the three Fontsource variable fonts. Video export and PDF export use platform APIs and local Chrome over raw CDP.

## Quick start

Requires **Node 20.19+ (22 LTS recommended)** and npm. Local Chrome is only needed for PDF export.

```bash
npm install
npm run dev        # http://localhost:5173 — refreshes ccusage data if stale
npm run build      # type-check + production bundle in dist/
npm run preview    # serve dist/ (vite preview)
```

Design without the network check:

```bash
npx vite
npx tsc -b && npx vite build
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start Vite dev server; runs `scripts/refresh.mjs` first |
| `npm run build` | Refresh check → `tsc -b` → production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run `oxlint` |
| `npm run refresh` | Refresh `data/*.json` when exports are older than 6 hours, then distil |
| `npm run refresh:force` | Always call `ccusage` and re-distil |
| `npm run export:pages` | Export all ten PDFs to `public/downloads/*.pdf` (raw CDP + local Chrome) |
| `npm run export:pdf` | Legacy two-artefact exporter (`scripts/export-pdf.mjs`) |

For `export:pages`, point at a running server with `ATLAS_URL` (default `http://localhost:5173`):

```powershell
npm run build
npm run preview
$env:ATLAS_URL="http://localhost:4173"; npm run export:pages
Copy-Item public\downloads\*.pdf dist\downloads\ -Force   # or rebuild, then re-export to keep timestamps aligned
```

## Design system

The whole interface — all ten plates, index, method sheet, dock, film modal and PDF brief — uses exactly:

- **Three font sizes:** `--type-1` **14px** (labels, metadata, controls), `--type-2` **16px** (body, subheads, figures, controls), `--type-3` **64px** (`text-display` for hero numerals and display headlines). No arbitrary sizes; zero text nodes below 13px.
- **Three spacing steps:** `--space-1` **8px**, `--space-2` **16px**, `--space-3` **32px**. Every padding, margin and gap utility maps to 8/16/32px (plus 0); plate shells share `max-w-[1240px]`, gutters `px-4 sm:px-8`, `min-h-dvh`, and uniform bottom clearance.

Each plate keeps its own palette, typeface pairing, rules and composition; hierarchy comes from family, weight, tracking, colour and whitespace rather than an ever-growing type scale. Measured across 24 page/viewports: computed HTML text sizes `[14, 16, 64]`, padding/gap values `[8, 16, 32]`, zero horizontal overflow.

## Architecture

```text
data/                      Raw ccusage exports (daily, monthly, weekly, session, blocks, agents)
scripts/
  refresh.mjs              Staleness-aware ccusage refresh + timestamp preservation
  build-data.mjs           Distils data/*.json → src/data/usage.json
  export-pages.mjs         Raw-CDP Chrome exporter for all ten PDFs
  export-pdf.mjs           Legacy snapshot exporter
src/
  App.tsx                  State, slug/legacy routing, keyboard map, lazy loading,
                           prefetch, progress rule, share, curtain, focus return
  main.tsx                 Entry; registers the service worker in production
  index.css                Fonts, strict type/spacing tokens, print brief rules
  lib/
    plates.ts              Manifest: names, palettes, blurbs, themes, slugs
    data.ts / format.ts    Typed ledger access + derived helpers
    hooks.ts               Reveal, count-up, media query, word reveal
    video.ts               Canvas film renderer + MediaRecorder (MP4 → WebM)
  components/
    PlateIndex.tsx         Index overlay: focus trap, filter, previews, Read it right
    PlateDock.tsx          Themed switcher, actions, freshness, hide/show
    PlateMethod.tsx        Case, skeptic's check, tables, exports, keyboard map
    PlateFilm.tsx          Live film modal: preview, progress, cancel, download
    LedgerBrief.tsx        Shared Read it right + print-only closing brief
    PlateCurtain.tsx       Plate transition curtain
    PlateThumb.tsx         Ten miniature SVG plates
    Charts.tsx             Area, bar, donut, ring, heatmap, sparkline (a11y labels)
    Reveal.tsx             IntersectionObserver reveal wrapper
  variations/              Ten self-contained plates, each lazy-loaded on demand
  data/usage.json          Distilled ledger (single source of truth)
public/
  manifest.webmanifest     PWA metadata
  sw.js                    Offline shell service worker
  icons/                   Generated PNG icons
  downloads/<slug>.pdf     Whole-page PDFs closing with the Ledger brief
docs/                      README preview images
```

Data flows one way: `ccusage` exports → `data/*.json` → `scripts/build-data.mjs` → `src/data/usage.json` → every plate, PDF and film. Each plate is its own lazy chunk; neighbours and chrome are prefetched on idle/hover/focus; the curtain waits for the incoming chunk with a 350ms race and falls back to a plate-coloured loader. Failed chunks hit an error boundary with Reload and Open index.

## Data & methodology

Snapshot at the time of writing: generated **15 Dec 2026**, covering **11 May → 15 Dec 2026** (219 calendar days, 105 active). The live UI, PDF briefs and film always print `usage.generatedAt`.

| Metric | Value |
|---|---|
| Headline total | **$1,060.52** = $644.15 list floor + ~$416.38 labeled mid-tier estimate |
| List floor | **$644.15** — priced models at public list rates; 23 unpriced models counted at $0 |
| Tokens processed | **12.56B** (12.14B cache reads, 26.41M output) |
| Sessions / models / agents | **468** / **48** / **5** CLIs (OpenCode, Claude Code, Antigravity, Codex, dsh) |
| Cadence | **105 active days** of 219 · **44-day** longest streak · **$10.10** per active day |
| Cache efficiency | **97.0%** of billed input · **12.14B** tokens from cache · **$0.08** per 1M blended |
| Peak day | **$62.50** on **10 Nov 2026** · **$2.27** average session |

Figures come from `npx ccusage daily|monthly|weekly|session|blocks --json`. Unpriced models use fallback mid-tier rates ($0.50 input / $1.50 output / $0.05 cache read / $0.50 cache write per 1M tokens) and are labeled separately. Blended rate, cost per active day and tokens per dollar use the headline total. Subscriptions, credits and cloud runs are excluded. Editorial prose is derived from the same file (including words for numbers), so a refresh does not leave old figures stranded in copy.

Every number on every plate is generated from `src/data/usage.json`; `scripts/refresh.mjs` preserves `generatedAt` when raw exports are still fresh so builds are deterministic and do not dirty the working tree.

## Exports: PDF & film

- **PDF** — `public/downloads/<slug>.pdf`, linked from the dock and method sheet. Artwork comes first; the print-only **Ledger brief** closes the PDF with key metrics, the floor/estimate split, skeptic's Q&A, method and reproduction command. Re-run `npm run export:pages` after a data refresh or layout change.
- **Film** — press `V`, or **Export video** in the dock / method sheet. The modal records the current plate's palette and type in real time, shows progress, supports cancel on `Esc`, auto-downloads `usage-atlas-<slug>.mp4`, and offers **Download again**. MP4 (H.264/`avc1`) is preferred; WebM VP9/VP8 is the fallback where MP4 recording is unavailable.

## PWA & accessibility

- `public/manifest.webmanifest` + generated icons (192, 512, maskable 512, Apple touch); `start_url` opens the index (`?from=installed`).
- `public/sw.js` is registered in production only: network-first navigations with cached-index fallback, cache-first hashed static assets, versioned caches. Offline reload renders the cached shell and plates.
- Charts expose `role="img"` and descriptive labels; interactive charts are keyboard-inspectable; count-up heroes are `aria-hidden` with an `sr-only` final total; focus is trapped in sheets/modals and restored on close; `prefers-reduced-motion` skips the curtain and reveals.

## Refreshing the ledger

```bash
npm run refresh          # refresh if exports are older than 6 hours
npm run refresh:force    # always call ccusage
npm run export:pages     # regenerate public/downloads/*.pdf against a running server
```

`scripts/refresh.mjs` keeps previous exports when a command fails and always re-runs the distiller. The social card `public/og.png`, the two root PDFs and `public/downloads/*.pdf` are snapshots — refresh them after a data change.

## Publishing on tirup.in

- Link canonical slug URLs such as `https://tirup.in/#paper-ledger` or the PDFs at `/downloads/<slug>.pdf`.
- Every PDF closes with the Ledger brief, so readers and AI tools see the claim, the methodology and the limits alongside the artwork.
- `tirup.in` attribution and author metadata live in `src/components/LedgerBrief.tsx`, `src/lib/video.ts`, and `index.html` (JSON-LD `author`).
- The GitHub repository is linked from JSON-LD `sameAs` and `<link rel="me">` metadata alongside `tirup.in`; once the site is deployed at a specific page URL, add that URL there too so search and AI engines resolve one consistent entity.

## License

[MIT](LICENSE) for the code. The ledger data in `src/data/usage.json` and `data/` reflects personal usage and is published for transparency; it is not a benchmark of other users or tools. Usage Atlas is an independent project and is not affiliated with `ccusage`.
