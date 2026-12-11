// Maakt de deelkaarten (og:image, 1200x630) en de favicon-PNG's.
// Draai eerst `npm run build` (die schrijft .cache/deelkaarten.json), dan:
//   npm i --no-save playwright && node scripts/deelkaarten.mjs   (ALLEEN=fr/ voor alleen de Franse kaarten)
// Zet CHROME=/pad/naar/chrome als Playwright geen eigen browser heeft.
// De PNG's komen in static/og/ en static/assets/img/ en gaan mee in git.
import { chromium } from "playwright";
import fs from "node:fs"; import path from "node:path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
// ALLEEN=fr/ maakt alleen de kaarten waarvan het bestand zo begint (en slaat de favicons over).
const ALLEEN = process.env.ALLEEN || "";
const list = JSON.parse(fs.readFileSync(path.join(ROOT, ".cache/deelkaarten.json"), "utf8")).filter((it) => it.file.startsWith(ALLEEN));
const fontUrl = (f) => "data:font/woff2;base64," + fs.readFileSync(path.join(ROOT, "static/assets/fonts", f)).toString("base64");
const logo = fs.readFileSync(path.join(ROOT, "static/assets/img/logo-cafe.svg"), "utf8").replace(/#0b1934|#0b1a34/g, "#ffffff");
const fav = fs.readFileSync(path.join(ROOT, "static/assets/img/favicon.svg"), "utf8");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const css = `
@font-face{font-family:A;src:url(${fontUrl("archivo-var.woff2")});font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:I;src:url(${fontUrl("instrument-sans-500.woff2")});font-weight:500}
@font-face{font-family:I;src:url(${fontUrl("instrument-sans-600.woff2")});font-weight:600}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#101d47;font-family:I;position:relative;overflow:hidden}
.l{position:absolute;left:0;top:0;bottom:0;width:330px;background:#c8643b;padding:64px 44px 60px 48px;display:flex;flex-direction:column;justify-content:space-between}
.cat{font:800 52px/1.02 A;font-stretch:80%;color:#fff;letter-spacing:-.01em;text-transform:uppercase;white-space:normal;width:100%}
.gids{font:500 22px/1.3 I;color:#fbe3d6}
.tri{position:absolute;left:330px;top:0;width:8px;height:630px;background:linear-gradient(180deg,#1b2f6e 0 33.3%,#fff 33.3% 66.6%,#d7262e 66.6%)}
.r{position:absolute;left:338px;right:0;top:0;bottom:0;padding:64px 72px 60px 66px;display:flex;flex-direction:column;gap:24px}
.midden{flex:1;min-height:0;display:flex;align-items:flex-start}
h1{font:800 80px/1 A;font-stretch:84%;letter-spacing:-.025em;color:#fff;text-wrap:balance}
.f{flex:none;display:flex;justify-content:space-between;align-items:flex-end}
.logo{width:330px}.logo svg{width:100%;height:auto;display:block}
.url{font:500 22px I;color:#b9c3e6}
`;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const it of list) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
  <div class="l"><div class="cat">${esc(it.cat)}</div><div class="gids">${it.slogan || "Wegwijs<br>in Frankrijk"}</div></div><div class="tri"></div>
  <div class="r"><div class="midden"><h1>${esc(it.title)}</h1></div>
  <div class="f"><div class="logo">${logo}</div><div class="url">cafe.francemidi.com</div></div></div>
  </body></html>`;
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  // titel kleiner maken tot alles in de middenzone past
  await page.evaluate(() => {
    const m = document.querySelector(".midden"), h = document.querySelector("h1");
    let px = 80;
    while (m.scrollHeight > m.clientHeight + 1 && px > 40) { px -= 2; h.style.fontSize = px + "px"; }
    const c = document.querySelector(".cat"); let cp = 52;
    const breed = () => { const r = document.createRange(); r.selectNodeContents(c); return r.getBoundingClientRect().width > c.clientWidth + 1; };
    while ((breed() || c.scrollWidth > c.clientWidth || c.scrollHeight > 300) && cp > 26) { cp -= 2; c.style.fontSize = cp + "px"; }
  });
  const out = path.join(ROOT, "static/og", it.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, type: "png" });
}
// favicons
if (ALLEEN) { await browser.close(); process.exit(0); }
const fp = await browser.newPage({ deviceScaleFactor: 1 });
for (const [n, s] of [["icon-32.png", 32], ["apple-touch-icon.png", 180], ["icon-192.png", 192], ["icon-512.png", 512]]) {
  await fp.setViewportSize({ width: s, height: s });
  await fp.setContent(`<style>*{margin:0}svg{width:${s}px;height:${s}px;display:block}</style>${fav}`);
  await fp.screenshot({ path: path.join(ROOT, "static/assets/img", n), omitBackground: true });
}
// maskable: volle donkerblauwe achtergrond, icoon binnen de veilige zone (80%)
await fp.setViewportSize({ width: 512, height: 512 });
await fp.setContent(`<style>*{margin:0}body{width:512px;height:512px;background:#0b1934;display:grid;place-items:center}svg{width:410px;height:410px;display:block}</style>${fav}`);
await fp.screenshot({ path: path.join(ROOT, "static/assets/img", "icon-maskable-512.png") });
await browser.close();
console.log("klaar", list.length);
