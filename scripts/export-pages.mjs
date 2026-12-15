import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

/**
 * Exports all ten plates as full-page PDFs into public/downloads/<slug>.pdf.
 * Each PDF opens with the print-only ledger brief (the case, method, limits
 * and skeptic Q&A) and then the complete plate.
 *
 * Usage: node scripts/export-pages.mjs [slug ...]
 * Point it at a running server with ATLAS_URL (default http://localhost:5173).
 */
const CHROME_PATH = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = (process.env.ATLAS_URL || "http://localhost:5173").replace(/\/$/, "");
const PORT = Number(process.env.CDP_PORT || 9333);
const SLUGS = [
  "command-deck",
  "paper-ledger",
  "phosphor-terminal",
  "brutalist-poster",
  "blueprint",
  "broadsheet",
  "museum",
  "trading-floor",
  "cartography",
  "risograph",
];
const OUT_DIR = path.resolve("public/downloads");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getPageWsUrl() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const targets = await res.json();
      const pageTarget = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
      if (pageTarget) return pageTarget.webSocketDebuggerUrl;
    } catch {
      /* Chrome still starting */
    }
    await sleep(200);
  }
  throw new Error("Could not find a page target in Chrome");
}

function createCdpClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 1;
  const pending = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const msgId = id++;
      pending.set(msgId, { resolve, reject });
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  const ready = new Promise((resolve, reject) => {
    ws.onopen = () => resolve();
    ws.onerror = (e) => reject(e);
  });
  return { ws, send, ready };
}

async function evaluate(cdp, expression, awaitPromise = false) {
  const res = await cdp.send("Runtime.evaluate", {
    expression,
    awaitPromise,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.text || "Runtime evaluation failed");
  }
  return res.result?.value;
}

async function exportSlug(cdp, slug) {
  await cdp.send("Emulation.setEmulatedMedia", { media: "screen" });
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.send("Page.navigate", { url: `${BASE_URL}/#${slug}` });

  // Wait for fonts, the lazy plate chunk and the count-up hero.
  await evaluate(
    cdp,
    `(async () => {
      const started = Date.now();
      while (Date.now() - started < 15000) {
        const main = document.getElementById("content");
        if (main && main.innerText.trim().length > 200) break;
        await new Promise((r) => setTimeout(r, 150));
      }
      if (document.fonts) await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 900));
    })()`,
    true,
  );

  // Walk the whole page so reveal observers fire before printing.
  await evaluate(
    cdp,
    `(async () => {
      const step = 500;
      const max = document.documentElement.scrollHeight;
      for (let y = 0; y <= max; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 70));
      }
      window.scrollTo(0, max);
      await new Promise((r) => setTimeout(r, 500));
      window.dispatchEvent(new Event("beforeprint"));
      await new Promise((r) => setTimeout(r, 250));
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 350));
    })()`,
    true,
  );

  await cdp.send("Emulation.setEmulatedMedia", { media: "print" });
  await sleep(250);

  // Keep the brief at the top of one continuous tall page for this export.
  const dims = await evaluate(
    cdp,
    `(() => {
      const style = document.createElement("style");
      style.textContent = "@media print { .print-brief { break-after: auto !important; page-break-after: auto !important; } }";
      document.head.appendChild(style);
      const html = document.documentElement;
      const body = document.body;
      const h = Math.max(body.scrollHeight, body.offsetHeight, html.scrollHeight, html.offsetHeight);
      return { width: Math.max(1440, html.scrollWidth), height: Math.ceil(h) };
    })()`,
  );

  const paperWidthInches = 1440 / 96;
  const paperHeightInches = (dims.height + 8) / 96;
  const pdf = await cdp.send("Page.printToPDF", {
    landscape: false,
    displayHeaderFooter: false,
    printBackground: true,
    scale: 1,
    paperWidth: paperWidthInches,
    paperHeight: paperHeightInches,
    marginTop: 0,
    marginBottom: 0,
    marginLeft: 0,
    marginRight: 0,
    preferCSSPageSize: false,
    generateTaggedPDF: true,
  });

  const buffer = Buffer.from(pdf.data, "base64");
  const outPath = path.join(OUT_DIR, `${slug}.pdf`);
  await fs.writeFile(outPath, buffer);
  console.log(`Saved ${path.relative(process.cwd(), outPath)} — ${(buffer.length / 1024).toFixed(1)} KB (${dims.height}px tall)`);
}

async function main() {
  const slugs = process.argv.slice(2).filter((s) => SLUGS.includes(s));
  const targets = slugs.length ? slugs : SLUGS;
  await fs.mkdir(OUT_DIR, { recursive: true });

  const chrome = spawn(
    CHROME_PATH,
    [
      "--headless=new",
      `--remote-debugging-port=${PORT}`,
      "--disable-gpu",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      "--window-size=1440,1200",
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  let cdp;
  try {
    const wsUrl = await getPageWsUrl();
    cdp = createCdpClient(wsUrl);
    await cdp.ready;
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    for (const slug of targets) {
      await exportSlug(cdp, slug);
    }
    cdp.ws.close();
  } finally {
    chrome.kill();
    await sleep(500);
  }
}

main().catch((err) => {
  console.error("Export failed:", err);
  process.exit(1);
});
