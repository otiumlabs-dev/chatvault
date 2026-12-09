import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("/Users/nag-ryo/my-project/blurshield/node_modules/@playwright/test");

const rootDir = path.resolve(import.meta.dirname, "..");
const storeDir = path.join(rootDir, "store-assets");
const siteDir = path.join(rootDir, "site");

fs.mkdirSync(storeDir, { recursive: true });

const promoHtml = `<!doctype html>
<html>
<body style="margin:0;padding:0;width:440px;height:280px;background:radial-gradient(circle at 20% 20%, #172554, #070d1a);color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;display:flex;flex-direction:column;justify-content:center;padding:28px;box-sizing:border-box;">
  <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
    <div style="width:36px;height:36px;border-radius:10px;background:linear-gradient(135deg,#38bdf8,#6366f1);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:18px;color:#070d1a;">C</div>
    <span style="font-size:24px;font-weight:800;letter-spacing:-0.02em;">ChatVault</span>
  </div>
  <div style="font-size:20px;font-weight:700;line-height:1.25;margin-bottom:14px;">
    Export AI Chats to Clean Markdown, Obsidian YAML &amp; JSON
  </div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;">
    <span style="background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.4);color:#7dd3fc;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;">ChatGPT · Claude · Gemini</span>
    <span style="background:rgba(52,211,153,0.16);border:1px solid rgba(52,211,153,0.4);color:#6ee7b7;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;">100% Local</span>
  </div>
</body>
</html>`;

function startStaticServer(dir) {
  const mime = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8"
  };
  const server = http.createServer((req, res) => {
    const reqPath = (req.url || "/").split("?")[0];
    const rel = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
    const filePath = path.join(dir, rel);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": mime[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

const browser = await chromium.launch();
const { server, port } = await startStaticServer(siteDir);

try {
  // 1. Hero screenshot (1280x800)
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1
  });
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle" });
  await page.screenshot({
    path: path.join(storeDir, "screenshot-1-hero.png")
  });

  // 2. Obsidian YAML Live Exporter screenshot (1280x800)
  await page.locator("#demo").scrollIntoViewIfNeeded();
  await page.click('[data-platform="claude"]');
  await page.click('[data-mode="obsidian"]');
  await page.waitForTimeout(200);
  await page.screenshot({
    path: path.join(storeDir, "screenshot-2-obsidian.png")
  });
  await page.close();

  // 3. 440x280 Promo Tile
  const promoPage = await browser.newPage({
    viewport: { width: 440, height: 280 },
    deviceScaleFactor: 1
  });
  await promoPage.setContent(promoHtml);
  await promoPage.screenshot({
    path: path.join(storeDir, "promo-tile-440x280.png")
  });
  await promoPage.close();
} finally {
  server.close();
  await browser.close();
}

console.log("Generated store assets in", storeDir);
