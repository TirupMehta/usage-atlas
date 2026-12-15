import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9222;

const LOOK_NAMES = [
  "command-deck",     // 0
  "paper-ledger",     // 1
  "phosphor-terminal",// 2
  "brutalist-poster", // 3
  "blueprint",        // 4
  "broadsheet",       // 5
  "museum",           // 6
  "trading-floor",    // 7
  "cartography",      // 8
  "risograph",        // 9
];

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getPageWsUrl() {
  for (let i = 0; i < 25; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json`);
      const targets = await res.json();
      const pageTarget = targets.find((t) => t.type === "page");
      if (pageTarget?.webSocketDebuggerUrl) {
        return pageTarget.webSocketDebuggerUrl;
      }
    } catch {
      // Chrome starting up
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
      if (msg.error) reject(msg.error);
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

export async function exportPagePdf({ pageIndex, outputPath, width = 1440 }) {
  const chrome = spawn(CHROME_PATH, [
    "--headless=new",
    `--remote-debugging-port=${PORT}`,
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--window-size=${width},1200`,
    `http://localhost:5173/#p=${pageIndex}`,
  ]);

  try {
    const wsUrl = await getPageWsUrl();
    const cdp = createCdpClient(wsUrl);
    await cdp.ready;

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("DOM.enable");

    // Force viewport layout at desktop breakpoint
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 1200,
      deviceScaleFactor: 2,
      mobile: false,
    });

    await cdp.send("Page.navigate", { url: `http://localhost:5173/#p=${pageIndex}` });

    // Wait for document, fonts, and React renders
    await sleep(1500);
    await cdp.send("Runtime.evaluate", {
      expression: `(async () => {
        if (document.fonts) await document.fonts.ready;
        await new Promise(r => setTimeout(r, 600));
      })()`,
      awaitPromise: true,
    });

    // Measure element bounding box and full scroll dimensions
    const evalRes = await cdp.send("Runtime.evaluate", {
      expression: `(() => {
        const body = document.body;
        const html = document.documentElement;
        const main = document.getElementById('content') || body;
        const h = Math.max(
          body.scrollHeight, body.offsetHeight,
          html.scrollHeight, html.offsetHeight,
          main.scrollHeight, main.offsetHeight
        );
        return {
          width: Math.max(html.scrollWidth, body.scrollWidth, ${width}),
          height: Math.ceil(h)
        };
      })()`,
      returnByValue: true,
    });

    const dim = evalRes.result.value;
    const paperWidthInches = width / 96;
    const paperHeightInches = dim.height / 96;

    console.log(`Printing page #${pageIndex} (${LOOK_NAMES[pageIndex]}): ${paperWidthInches.toFixed(2)}in x ${paperHeightInches.toFixed(2)}in...`);

    const pdfRes = await cdp.send("Page.printToPDF", {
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

    const buffer = Buffer.from(pdfRes.data, "base64");
    await fs.writeFile(outputPath, buffer);

    // Also write to public folder for web downloads
    const publicPath = path.join(path.dirname(outputPath), "public", path.basename(outputPath));
    try {
      await fs.writeFile(publicPath, buffer);
    } catch {
      // Ignore if public does not exist
    }

    console.log(`✓ Saved: ${outputPath} (${(buffer.length / 1024).toFixed(1)} KB)`);
    cdp.ws.close();
  } finally {
    chrome.kill();
    await sleep(400);
  }
}

async function main() {
  const arg = process.argv[2];
  const outDir = path.resolve(".");

  if (arg !== undefined && !isNaN(Number(arg))) {
    const pageIndex = Number(arg);
    const lookName = LOOK_NAMES[pageIndex] || `look-${pageIndex}`;
    await exportPagePdf({
      pageIndex,
      outputPath: path.join(outDir, `cc-usage-atlas-look-${String(pageIndex).padStart(2, "0")}-${lookName}.pdf`),
      width: 1440,
    });
    return;
  }

  // By default export Look 09 (Risograph, Key 9)
  console.log("Exporting Look 09 (Risograph)...");
  await exportPagePdf({
    pageIndex: 9,
    outputPath: path.join(outDir, "cc-usage-atlas-look-09-risograph.pdf"),
    width: 1440,
  });

  // Also export Look 08 (Cartography, 9th in 1-based order)
  console.log("Exporting Look 08 (Cartography)...");
  await exportPagePdf({
    pageIndex: 8,
    outputPath: path.join(outDir, "cc-usage-atlas-look-08-cartography.pdf"),
    width: 1440,
  });
}

main().catch((err) => {
  console.error("Export failed:", err);
  process.exit(1);
});
