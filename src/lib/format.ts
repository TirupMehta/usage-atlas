export const nf = new Intl.NumberFormat("en-US");

export function money(n: number, digits = 2): string {
  return `$${n.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

/** Split a dollar amount into a large whole part and a small cents part. */
export function moneyParts(n: number): { whole: string; cents: string } {
  let whole = Math.floor(n);
  let cents = Math.round((n - whole) * 100);
  if (cents === 100) {
    whole += 1;
    cents = 0;
  }
  return {
    whole: `$${whole.toLocaleString("en-US")}`,
    cents: String(cents).padStart(2, "0"),
  };
}

const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
  "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function underThousand(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const r = n % 10;
    return r ? `${TENS[t]} ${ONES[r]}` : TENS[t];
  }
  const h = Math.floor(n / 100);
  const r = n % 100;
  return r ? `${ONES[h]} hundred and ${underThousand(r)}` : `${ONES[h]} hundred`;
}

/** Integer to English words, up to billions. Used by the editorial plates so
 *  their prose survives a data refresh. */
export function numberWord(value: number): string {
  const n = Math.round(Math.abs(value));
  if (!Number.isFinite(n)) return "zero";
  if (n === 0) return "zero";
  const sign = value < 0 ? "minus " : "";
  const scales: [number, string][] = [
    [1_000_000_000, "billion"],
    [1_000_000, "million"],
    [1_000, "thousand"],
  ];
  for (const [size, label] of scales) {
    if (n >= size) {
      const head = Math.floor(n / size);
      const tail = n % size;
      return `${sign}${underThousand(head)} ${label}${tail ? ` ${underThousand(tail)}` : ""}`;
    }
  }
  return sign + underThousand(n);
}

const DIGITS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

/** "8.52" -> "eight point five two". Rounds to `digits` places first. */
export function decimalWords(value: number, digits = 2): string {
  const fixed = Math.abs(value).toFixed(digits);
  const [whole, fraction] = fixed.split(".");
  const frac = fraction.split("").map((d) => DIGITS[Number(d)]).join(" ");
  return `${numberWord(Number(whole))}${frac ? ` point ${frac}` : ""}`;
}

/** "8.52 billion", "196", "9.4 million" with the scale in words. */
export function wordsForCompact(value: number, digits = 2): string {
  const n = Math.abs(value);
  if (n >= 1_000_000_000) return `${decimalWords(n / 1_000_000_000, digits)} billion`;
  if (n >= 1_000_000) return `${decimalWords(n / 1_000_000, digits)} million`;
  if (n >= 1_000) return `${decimalWords(n / 1_000, digits)} thousand`;
  return numberWord(n);
}

export function capFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function compact(n: number, digits = 2): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000_000) return `${(n / 1_000_000_000_000).toFixed(digits)}T`;
  if (abs >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(digits)}B`;
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(digits)}M`;
  if (abs >= 1_000) return `${(n / 1_000).toFixed(digits)}K`;
  return String(Math.round(n));
}

export function pct(n: number, digits = 1): string {
  return `${(n * 100).toFixed(digits)}%`;
}

export function shortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function longDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function monthLabel(period: string): string {
  const [y, m] = period.split("-");
  const d = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

export function clockLabel(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
