import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "data");
fs.mkdirSync(DATA, { recursive: true });

const FORCE = process.argv.includes("--force");
const STALE_MS = 6 * 60 * 60 * 1000;

const COMMANDS = [
  ["daily", "daily.json"],
  ["monthly", "monthly.json"],
  ["weekly", "weekly.json"],
  ["session", "session.json"],
  ["blocks", "blocks.json"],
  ["claude daily", "agent-claude.json"],
  ["opencode daily", "agent-opencode.json"],
];

// Staleness check: skip network refresh if data is fresh.
const dataFiles = COMMANDS.map(([, f]) => path.join(DATA, f));
const allExist = dataFiles.every((f) => fs.existsSync(f));
if (allExist && !FORCE) {
  const newest = Math.max(...dataFiles.map((f) => fs.statSync(f).mtimeMs));
  if (Date.now() - newest < STALE_MS) {
    console.log("data is fresh (< 6h). Skipping refresh. Use --force to override.");
    try {
      execSync("node scripts/build-data.mjs", {
        cwd: ROOT,
        stdio: "inherit",
        env: { ...process.env, ATLAS_PRESERVE_GENERATED_AT: "1" },
      });
    } catch {}
    process.exit(0);
  }
}

function run(ccusageArgs) {
  // ccusage prints warnings to stderr; only stdout is JSON.
  const cmd = `npx -y ccusage@latest ${ccusageArgs} --json`;
  const out = execSync(cmd, {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    timeout: 300000,
    maxBuffer: 64 * 1024 * 1024,
  });
  const start = out.indexOf("{");
  const end = out.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error(`no JSON in output for: ${ccusageArgs}`);
  return out.slice(start, end + 1);
}

let ok = 0;
let failed = 0;
for (const [args, file] of COMMANDS) {
  const dest = path.join(DATA, file);
  try {
    const json = run(args);
    JSON.parse(json); // validate
    fs.writeFileSync(dest, json);
    console.log(`  ✓ ${file}  (${(json.length / 1024).toFixed(1)} KB)`);
    ok++;
  } catch (err) {
    failed++;
    console.warn(`  ✗ ${file}: ${err.message?.split("\n")[0] ?? err}`);
    if (!fs.existsSync(dest)) {
      console.warn(`    (no previous file to keep)`);
    } else {
      console.warn(`    (keeping previous ${file})`);
    }
  }
}

console.log(`\nrefresh: ${ok} ok, ${failed} failed`);
if (ok === 0) process.exit(1);
// Run the distillation step too, so usage.json is always in sync.
try {
  execSync("node scripts/build-data.mjs", { cwd: ROOT, stdio: "inherit" });
} catch (err) {
  console.error("build-data failed:", err.message);
  process.exit(1);
}
