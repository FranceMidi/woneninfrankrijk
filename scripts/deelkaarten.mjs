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
const logo = fs.readFileSync(path.join(ROOT, "static/assets/img/logo-wonen.svg"), "utf8").replace(/#0b1934|#0b1a34/g, "#ffffff");
const fav = fs.readFileSync(path.join(ROOT, "static/assets/img/favicon.svg"), "utf8");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const css = `
@font-face{font-family:A;src:url(${fontUrl("archivo-var.woff2")});font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:I;src:url(${fontUrl("instrument-sans-500.woff2")});font-weight:500}
@font-face{font-family:I;src:url(${fontUrl("instrument-sans-600.woff2")});font-weight:600}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#101d47;font-family:I;position:relative;overflow:hidden;color:#fff}
.kol{position:absolute;left:72px;top:56px;bottom:50px;width:600px;display:flex;flex-direction:column}
.logo{width:300px;flex:none}
.logo svg{width:100%;height:auto;display:block}
.midden{flex:1;display:flex;flex-direction:column;justify-content:center;gap:20px;min-height:0;padding:16px 0}
.cat{display:flex;align-items:center;gap:12px;color:#f0a77e;font:600 24px I;letter-spacing:.06em;text-transform:uppercase}
.cat:before{content:"";width:34px;height:4px;background:#c8643b;border-radius:2px}
h1{font:800 70px/1.02 A;font-stretch:88%;letter-spacing:-.02em;color:#fff;text-wrap:balance}
.sub{font:500 26px/1.35 I;color:#c9d1ee}
.url{flex:none;font:600 24px I;color:#b9c3e6}
.land{position:absolute;right:0;top:0;width:520px;height:630px;clip-path:polygon(18% 0,100% 0,100% 100%,0 100%)}
.land svg{display:block}
.tri{position:absolute;left:0;right:0;bottom:0;height:10px;background:linear-gradient(90deg,#1b2f6e 0 33.3%,#fff 33.3% 66.6%,#d7262e 66.6%)}
`;
// Eigen illustratie: Provençaals landschap met mas, cipressen en lavendel.
const LAND = `<svg viewBox="0 0 600 630" width="520" height="630" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6b26b"/><stop offset=".55" stop-color="#f7d6a3"/><stop offset="1" stop-color="#fbeed8"/></linearGradient>
<linearGradient id="lav" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8e6fc0"/><stop offset="1" stop-color="#5b3f8f"/></linearGradient></defs>
<rect width="600" height="630" fill="url(#sky)"/><circle cx="420" cy="220" r="78" fill="#fff3d6" opacity=".9"/>
<path d="M0 330 Q120 260 240 300 T480 280 T600 300 V630 H0Z" fill="#d79a6b" opacity=".75"/>
<path d="M0 380 Q150 320 300 360 T600 350 V630 H0Z" fill="#b8693f"/>
<path d="M0 420 Q200 390 380 410 T600 400 V630 H0Z" fill="#7c8a4a"/>
<g fill="#3e4f2a"><path d="M90 420 q12 -90 14 -120 q2 30 14 120z"/><path d="M122 418 q9 -65 11 -88 q2 22 11 88z"/><path d="M470 405 q12 -95 14 -125 q2 30 14 125z"/></g>
<rect x="230" y="355" width="70" height="48" fill="#f3e3cc"/><path d="M222 357 L265 330 L308 357Z" fill="#c8643b"/><rect x="258" y="375" width="14" height="28" fill="#1b2f6e"/>
<path d="M0 450 H600 V630 H0Z" fill="url(#lav)"/>
${Array.from({ length: 9 }, (_, i) => `<path d="M300 450 L${-400 + i * 150} 630" stroke="#c9b3ea" stroke-width="10" opacity=".55"/>`).join("")}
</svg>`;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const it of list) {
  const sub = it.sub ? (it.sub.length > 120 ? it.sub.slice(0, 117).replace(/\s+\S*$/, "") + "…" : it.sub) : "";
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
  <div class="kol"><div class="logo">${logo}</div>
  <div class="midden">${it.cat ? `<div class="cat">${esc(it.cat)}</div>` : ""}<h1>${esc(it.title)}</h1>${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</div>
  <div class="url">woneninfrankrijk.fr</div></div>
  <div class="land">${LAND}</div>
  <div class="tri"></div></body></html>`;
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  // titel kleiner maken tot alles in de middenzone past
  await page.evaluate(() => {
    const m = document.querySelector(".midden"), h = document.querySelector("h1");
    let px = 70;
    while (m.scrollHeight > m.clientHeight && px > 40) { px -= 2; h.style.fontSize = px + "px"; }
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
