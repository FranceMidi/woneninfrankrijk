// Maakt de deelkaarten (og:image, 1200x630) en de favicon-PNG's.
// Draai eerst `npm run build` (die schrijft .cache/deelkaarten.json), dan:
//   npm i --no-save playwright && node scripts/deelkaarten.mjs
// Zet CHROME=/pad/naar/chrome als Playwright geen eigen browser heeft.
// De PNG's komen in static/og/ en static/assets/img/ en gaan mee in git.
import { chromium } from "playwright";
import fs from "node:fs"; import path from "node:path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const list = JSON.parse(fs.readFileSync(path.join(ROOT, ".cache/deelkaarten.json"), "utf8"));
const fontUrl = (f) => "data:font/woff2;base64," + fs.readFileSync(path.join(ROOT, "static/assets/fonts", f)).toString("base64");
const logo = fs.readFileSync(path.join(ROOT, "static/assets/img/logo-wonen.svg"), "utf8");
const fav = fs.readFileSync(path.join(ROOT, "static/assets/img/favicon.svg"), "utf8");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const css = `
@font-face{font-family:A;src:url(${fontUrl("archivo-var.woff2")});font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:I;src:url(${fontUrl("instrument-sans-500.woff2")});font-weight:500}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#fbf6ee;font-family:I;position:relative;overflow:hidden}
.kol{position:absolute;left:72px;top:56px;bottom:56px;width:756px;display:flex;flex-direction:column}
.logo{width:340px;flex:none}
.logo svg{width:100%;height:auto;display:block}
.midden{flex:1;display:flex;flex-direction:column;justify-content:center;gap:18px;min-height:0;padding:20px 0}
.cat{align-self:flex-start;background:#c8643b;color:#fff;font:600 26px I;padding:10px 22px;border-radius:999px}
h1{font:800 64px/1.05 A;font-stretch:92%;color:#101d47;letter-spacing:-.01em;text-wrap:balance}
.sub{font:500 28px/1.35 I;color:#4f5873}
.url{flex:none;font:600 28px I;color:#4f5873}
.paneel{position:absolute;right:0;top:0;bottom:16px;width:300px;background:#c8643b;display:flex;align-items:center;justify-content:center}.paneel svg{width:190px;height:auto}
.tri{position:absolute;left:0;right:0;bottom:0;height:16px;background:linear-gradient(90deg,#1b2f6e 0 33.3%,#fff 33.3% 66.6%,#d7262e 66.6%)}
`;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const it of list) {
  const sub = it.sub ? (it.sub.length > 120 ? it.sub.slice(0, 117).replace(/\s+\S*$/, "") + "…" : it.sub) : "";
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
  <div class="kol"><div class="logo">${logo}</div>
  <div class="midden">${it.cat ? `<div class="cat">${esc(it.cat)}</div>` : ""}<h1>${esc(it.title)}</h1>${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</div>
  <div class="url">woneninfrankrijk.fr</div></div>
  <div class="paneel"><svg viewBox="8 8 48 42"><path d="M32 9 L55 29 H49 V49 H15 V29 H9 Z" fill="#fff"/><rect x="27" y="35" width="10" height="14" rx="2" fill="#1b2f6e"/></svg></div>
  <div class="tri"></div></body></html>`;
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  // titel kleiner maken tot alles in de middenzone past
  await page.evaluate(() => {
    const m = document.querySelector(".midden"), h = document.querySelector("h1");
    let px = 64;
    while (m.scrollHeight > m.clientHeight && px > 36) { px -= 2; h.style.fontSize = px + "px"; }
  });
  const out = path.join(ROOT, "static/og", it.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, type: "png" });
}
// favicons
const fp = await browser.newPage({ deviceScaleFactor: 1 });
for (const [n, s] of [["icon-32.png", 32], ["apple-touch-icon.png", 180], ["icon-512.png", 512]]) {
  await fp.setViewportSize({ width: s, height: s });
  await fp.setContent(`<style>*{margin:0}svg{width:${s}px;height:${s}px;display:block}</style>${fav}`);
  await fp.screenshot({ path: path.join(ROOT, "static/assets/img", n), omitBackground: true });
}
await browser.close();
console.log("klaar", list.length);
