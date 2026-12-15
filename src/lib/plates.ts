/**
 * The ten plates. One manifest drives the index, the dock, the transition
 * curtain, the document theme, and the keyboard map, so adding an eleventh
 * look means adding one entry here plus one component in App.
 */
export type Plate = {
  key: number;
  name: string;
  kicker: string;
  blurb: string;
  bg: string;
  fg: string;
  accent: string;
  scheme: "light" | "dark";
};

export const PLATES: Plate[] = [
  {
    key: 0,
    name: "Command deck",
    kicker: "Ops console",
    blurb:
      "An operating report for a one-person, multi-agent practice: one audited ledger, one rising curve, and the console behind it.",
    bg: "#0A0A0B",
    fg: "#FFFFFF",
    accent: "#E9B872",
    scheme: "dark",
  },
  {
    key: 1,
    name: "Paper ledger",
    kicker: "Audit",
    blurb:
      "A formal audit on warm stock. Hairline rules, a monthly record, and one sentence set large enough to carry the verdict.",
    bg: "#F2EFE7",
    fg: "#17140E",
    accent: "#A8402A",
    scheme: "light",
  },
  {
    key: 2,
    name: "Phosphor terminal",
    kicker: "TTY / lime",
    blurb:
      "An always-on lab log in lime and graphite. Prompts, ASCII heatmaps, and panels that read like a shipped run record.",
    bg: "#07080A",
    fg: "#C3CCC7",
    accent: "#B6F24A",
    scheme: "dark",
  },
  {
    key: 3,
    name: "Brutalist poster",
    kicker: "Poster",
    blurb:
      "White stock, black rules, signal red. The audited total set at the scale of a front-page headline.",
    bg: "#FFFFFF",
    fg: "#0A0A0A",
    accent: "#C92D0A",
    scheme: "light",
  },
  {
    key: 4,
    name: "Blueprint",
    kicker: "Drafting",
    blurb:
      "A technical drawing on navy. Every figure is dimensioned, hatched, and filed in a title block — evidence, not decoration.",
    bg: "#0A1B2E",
    fg: "#CFE6FA",
    accent: "#7EC4FF",
    scheme: "dark",
  },
  {
    key: 5,
    name: "Broadsheet",
    kicker: "Newsprint",
    blurb:
      "A late edition on newsprint. Masthead, columns, classifieds, and a headline that carries the number with its context.",
    bg: "#F2F1EC",
    fg: "#12100C",
    accent: "#8C2F1B",
    scheme: "light",
  },
  {
    key: 6,
    name: "Museum",
    kicker: "Exhibition",
    blurb:
      "A bone white gallery. Numbered plates, enormous air, and labels that tell you exactly what you are looking at.",
    bg: "#FBFBF9",
    fg: "#1A1A1A",
    accent: "#6F6A60",
    scheme: "light",
  },
  {
    key: 7,
    name: "Trading floor",
    kicker: "Market",
    blurb:
      "A terminal for a market that only exists here: five agents on the tape, monthly totals, and a ledger marked to market.",
    bg: "#050505",
    fg: "#E8E8E8",
    accent: "#FFB020",
    scheme: "dark",
  },
  {
    key: 8,
    name: "Cartography",
    kicker: "Survey",
    blurb:
      "A survey of a modern working practice. Parchment, contour lines, a compass rose, and landmarks named after models.",
    bg: "#E9DFC6",
    fg: "#3B2F1E",
    accent: "#7A3B2E",
    scheme: "light",
  },
  {
    key: 9,
    name: "Risograph",
    kicker: "Print",
    blurb:
      "Two inks, loose registration, and enough grain to feel printed. A zine about leverage, measured to the cent.",
    bg: "#F7F3E8",
    fg: "#1A1A1A",
    accent: "#1B3FD8",
    scheme: "light",
  },
];

export const plateAt = (n: number): Plate =>
  PLATES[Math.min(Math.max(Math.round(n), 0), PLATES.length - 1)];

/** Hex + alpha, so the dock can borrow any plate accent without another token set. */
export function alpha(hex: string, value: number): string {
  const h = hex.replace("#", "");
  if (h.length !== 6) return hex;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${value})`;
}

/** URL slug for a plate, derived from its name so the manifest stays the one source of truth. */
export const plateSlug = (plate: Plate): string =>
  plate.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const slugAt = (n: number): string => plateSlug(plateAt(n));

/** Canonical href for a plate: `#paper-ledger`. Legacy `#p=1` still parses (see below). */
export const plateHref = (n: number) => `#${slugAt(n)}`;

/**
 * Parse a location hash to a plate index. Accepts the canonical slug form
 * (`#paper-ledger`), an optional leading slash (`#/paper-ledger`), and the
 * legacy numeric form (`#p=1`) so old shared links never break.
 */
export function plateIndexFromHash(hash: string): number | null {
  const raw = hash.replace(/^#\/?/, "").trim().toLowerCase();
  if (!raw) return null;
  const legacy = raw.match(/^p=(\d+)$/);
  if (legacy) {
    const n = Number(legacy[1]);
    return Number.isInteger(n) && n >= 0 && n < PLATES.length ? n : null;
  }
  const idx = PLATES.findIndex((p) => plateSlug(p) === raw);
  return idx >= 0 ? idx : null;
}
