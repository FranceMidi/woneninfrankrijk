// Builds midifrance.com (English sister site of woneninfrankrijk.fr): en/content (Markdown) + en/data (JSON) → dist-en/.
// Usage: npm run build:en  →  Cloudflare Workers publishes dist-en/ (see wrangler.en.jsonc).
// Shared with the Dutch site: static/ (CSS, fonts, images), the Worker and the Supabase project.
// en/static/ is copied on top of static/, so English JS files replace the Dutch ones.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const EN = path.join(ROOT, "en");
const DIST = path.join(ROOT, "dist-en");
const SITE = "https://midifrance.com";
const FM = "https://francemidi.com";
const FM_EN = "https://francemidi.com/en/";

const CATEGORIES = [
  { slug: "residency", name: "Moving & residency", icon: "🛂", intro: "Visas, post-Brexit residence cards and staying legally in France." },
  { slug: "tax-admin", name: "Tax & paperwork", icon: "📋", intro: "French tax returns, UK and US pensions, online portals and inheritance." },
  { slug: "health", name: "Health", icon: "🩺", intro: "Getting into the French health system, the carte Vitale, top-up insurance and emergencies." },
  { slug: "home", name: "House & home", icon: "🏡", intro: "Buying, renting, septic tanks, property taxes and holiday lets." },
  { slug: "daily-life", name: "Money & daily life", icon: "🥖", intro: "Bank accounts, moving money, phones and what life here really costs." },
  { slug: "transport", name: "Driving", icon: "🚗", intro: "Swapping your licence and bringing your car to France." },
  { slug: "kids-school", name: "Kids & school", icon: "🎒", intro: "How French schools work, enrolling your child and international or bilingual options." },
  { slug: "work", name: "Work", icon: "💼", intro: "Working for yourself in France as a non-EU citizen." },
  { slug: "sos", name: "SOS", icon: "🚨", intro: "Emergency numbers and what to do when things go wrong." },
];

const LEERPAD = JSON.parse(fs.readFileSync(path.join(EN, "data/course.json"), "utf8"));
const LESSONS = LEERPAD.reduce((n, v) => n + v.lessen.length, 0);
const WORDS = JSON.parse(fs.readFileSync(path.join(EN, "data/words.json"), "utf8"));
const TOOLS = [
  { href: "/learn-french/course/", name: "French course", icon: "🎓", text: `${LESSONS} short lessons for real life in France, each with a quiz. Track your progress.` },
  { href: "/learn-french/dictionary/", name: "Dictionary", icon: "📖", text: `${Math.floor(WORDS.length / 100) * 100}+ everyday French words with le or la, and your own word list.` },
  { href: "/learn-french/phrases/", name: "Phrases", icon: "💬", text: "Ready-made sentences for the doctor, the mairie, the bank and the builder." },
  { href: "/learn-french/verbs/", name: "Verbs", icon: "🔤", text: "The most useful French verbs, conjugated in four tenses." },
  { href: "/learn-french/le-or-la/", name: "Le or la?", icon: "🎯", text: "Practise the gender of French nouns with a quick quiz." },
  { href: "/learn-french/numbers/", name: "Numbers, time & phone", icon: "🕒", text: "Soixante-dix, quatre-vingts, telling the time and phone numbers: train your ear." },
];

// ---------- helpers ----------
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const write = (rel, html) => {
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, rel.endsWith(".html") ? externalLinks(html) : html);
};
// Links to other sites (France Midi, official sources…) open in a new tab.
function externalLinks(html) {
  return html.replace(/<a\s([^>]*?)href="(https?:\/\/[^"]+)"([^>]*)>/g, (m, before, url, after) => {
    if (/^https?:\/\/(www\.)?midifrance\.com(\/|$)/.test(url) || /\btarget=/.test(before + after)) return m;
    const attrs = (before + after).replace(/\s*rel="[^"]*"/, "");
    return `<a ${attrs.trim() ? attrs.trim() + " " : ""}href="${url}" target="_blank" rel="noopener">`;
  });
}
const copyDir = (from, to) => {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    e.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
};
const fmtDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
const isoDate = (d) => new Date(d).toISOString().slice(0, 10);
const readJSON = (f) => JSON.parse(fs.readFileSync(path.join(EN, "data", f), "utf8"));
const BUILD_ID = Date.now().toString(36);

// ---------- layout ----------
function layout({ title, description, canonical, body, scripts = [], crumbs = [] }) {
  const fullTitle = title ? `${title} · Midi France` : "Midi France · Living in France, explained in plain English";
  const ogImg = fs.existsSync(path.join(EN, "static/og/general.png")) ? "/og/general.png" : "/og/algemeen.png";
  const crumbHtml = crumbs.length
    ? `<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a>${crumbs.map((c) => (c.href ? ` <span aria-hidden="true">›</span> <a href="${c.href}">${esc(c.name)}</a>` : ` <span aria-hidden="true">›</span> <span>${esc(c.name)}</span>`)).join("")}</nav>`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${canonical}">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/img/icon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<meta name="theme-color" content="#c8643b">
<link rel="stylesheet" href="/assets/site.css?v=${BUILD_ID}">
<link rel="stylesheet" href="/assets/en.css?v=${BUILD_ID}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Midi France">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${canonical}">
<meta property="og:locale" content="en_GB">
<meta property="og:image" content="${SITE}${ogImg}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title || "Midi France: living in France")}">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
<div class="tricolore" aria-hidden="true"></div>
<a class="skip" href="#content">Skip to content</a>
<header class="nav">
  <div class="wrap">
    <a class="logo" href="/" title="Midi France home page"><img src="/assets/img/logo-living.svg" alt="France Midi: Living in France" width="640" height="152"></a>
    <nav class="links" aria-label="Main menu">
      <a href="/#topics">Topics</a>
      <a href="/learn-french/course/" class="nav-leerpad">🎓 French course</a>
      <a href="/learn-french/">Language tools</a>
      <a href="/sos/" class="nav-sos">SOS</a>
      <a href="/my-words/" class="nav-account" data-account-link title="Log in to see your saved words and course progress on all your devices"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Log in</span></a>
    </nav>
    <form class="search" action="/search/" role="search"><label class="sr" for="q">Search</label><input id="q" name="q" type="search" placeholder="Search: carte Vitale, S1, driving licence…"></form>
  </div>
</header>
${crumbHtml}
<main id="content">
${body}
</main>
<footer class="foot">
  <div class="wrap foot-grid">
    <div>
      <a class="foot-fm" href="${FM_EN}" title="France Midi"><img class="foot-logo" src="/assets/img/logo-wit.svg" alt="France Midi" width="168" height="40"></a>
      <p>Plain-English guides to everyday life in France, written by Koen and Bieke, a Belgian couple who have lived in the Gard, in the south of France, since 2016.</p>
      <p class="foot-note">We check every page against the official French sources (service-public.fr, impots.gouv.fr, ameli.fr) and, where relevant, gov.uk and US government sites, and show the date. Rules change; if in doubt, the official source is always right.</p>
    </div>
    <div>
      <p class="foot-title">Topics</p>
      <ul>${CATEGORIES.map((c) => `<li><a href="/${c.slug}/">${c.name}</a></li>`).join("")}</ul>
    </div>
    <div>
      <p class="foot-title">Learn French</p>
      <ul>${TOOLS.map((t) => `<li><a href="${t.href}">${t.name}</a></li>`).join("")}</ul>
    </div>
    <div>
      <p class="foot-title">France Midi</p>
      <ul>
        <li><a href="${FM_EN}">About France Midi</a></li>
        <li><a href="${FM_EN}#help">Personal help with your move</a></li>
        <li><a href="${FM_EN}#stay">Try living here: stay with us</a></li>
        <li><a href="${FM_EN}#contact">Contact Koen &amp; Bieke</a></li>
      </ul>
    </div>
  </div>
  <div class="wrap foot-legal"><span>© ${new Date().getFullYear()} France Midi</span> <a href="/about/">About this guide</a> <a href="/newsletter/">Newsletter</a> <a href="/privacy/">Privacy</a> <a href="${FM}/mentions-legales.html">Legal notice</a> <a href="https://woneninfrankrijk.fr/" hreflang="nl">Nederlands</a></div>
</footer>
<script src="/assets/js/config.js?v=${BUILD_ID}"></script>
<script type="module" src="/assets/js/account.js?v=${BUILD_ID}"></script>
<script type="module" src="/assets/js/nieuwsbrief.js?v=${BUILD_ID}"></script>
${scripts.map((s) => `<script type="module" src="${s}?v=${BUILD_ID}"></script>`).join("\n")}
</body>
</html>`;
}

// ---------- content ----------
function loadArticles() {
  const out = [];
  for (const cat of CATEGORIES) {
    const dir = path.join(EN, "content", cat.slug);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".md"))) {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      for (const k of ["title", "description", "checked", "sources"]) {
        if (!data[k]) throw new Error(`${cat.slug}/${f}: frontmatter is missing '${k}'`);
      }
      const asText = (x) => (x && typeof x === "object" ? Object.entries(x).map(([k, v]) => `${k}: ${v}`).join(", ") : String(x));
      for (const k of ["summary", "keywords"]) if (Array.isArray(data[k])) data[k] = data[k].map(asText);
      out.push({ ...data, cat, slug: f.replace(/\.md$/, ""), html: marked.parse(content), text: content });
    }
  }
  return out.sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.title.localeCompare(b.title, "en"));
}

// Newsletter block (MailerLite via /api/nieuwsbrief). Consent box is never pre-ticked.
function newsletter(source, { heading = "Stay in the loop", text = "About once a month: new guides, French rules that change and practical tips from Koen and Bieke in the Gard. Now and then an offer from France Midi." } = {}) {
  const id = "nb-" + Math.random().toString(36).slice(2, 7);
  return `<section class="nb" aria-labelledby="${id}-t"><div class="nb-in">
  <div class="nb-tekst"><p class="eyebrow">Newsletter</p><h2 id="${id}-t">${heading}</h2><p>${text}</p></div>
  <form class="nb-form" data-nieuwsbrief="${esc(source)}" novalidate>
    <div class="nb-velden">
      <label class="sr" for="${id}-n">First name</label><input id="${id}-n" name="naam" type="text" autocomplete="given-name" placeholder="First name">
      <label class="sr" for="${id}-e">Email address</label><input id="${id}-e" name="email" type="email" required autocomplete="email" placeholder="you@example.com">
      <input class="nb-hp" name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="btn btn-rouge" type="submit">Sign up</button>
    </div>
    <label class="nb-ok"><input type="checkbox" name="toestemming" required><span>Yes, send me the Midi France and France Midi newsletter, with tips and the occasional offer. Unsubscribe with one click at the bottom of every email. Read our <a href="/privacy/">privacy policy</a>.</span></label>
    <p class="nb-msg" aria-live="polite"></p>
  </form>
</div></section>`;
}

function courseBand() {
  return `<a class="lp-band" href="/learn-french/course/"><span class="lp-band-icon" aria-hidden="true">🎓</span><span class="lp-band-tekst"><span class="eyebrow">Free · no account needed</span><b>French course for life in France</b><span>${LESSONS} short lessons with words, phrases, a verb and a quiz each. Start at lesson 1 and follow your progress.</span></span><span class="btn btn-rouge">Start the course</span></a>`;
}

function articlePage(a, siblings) {
  const fm = (a.francemidi || []).map((l) => `<li><a href="${l.url.startsWith("http") ? l.url : FM + l.url}">${esc(l.title)}</a></li>`).join("");
  const sources = a.sources.map((b) => `<li><a href="${esc(b.url)}" rel="noopener">${esc(b.title)}</a></li>`).join("");
  const more = siblings.filter((s) => s.slug !== a.slug).map((s) => `<li><a href="/${s.cat.slug}/${s.slug}/">${esc(s.title)}</a></li>`).join("");
  const body = `
<article class="article wrap">
  <header class="article-head">
    <p class="eyebrow"><a href="/${a.cat.slug}/">${a.cat.icon} ${a.cat.name}</a></p>
    <h1>${esc(a.title)}</h1>
    <p class="lead">${esc(a.description)}</p>
    <p class="checked">✓ Checked against the official sources on <time datetime="${isoDate(a.checked)}">${fmtDate(a.checked)}</time></p>
  </header>
  <div class="article-grid">
    <div class="prose">${a.html}</div>
    <aside class="side">
      ${a.summary ? `<div class="box box-kort"><p class="box-title">In short</p><ul>${a.summary.map((k) => `<li>${esc(k)}</li>`).join("")}</ul></div>` : ""}
      <div class="box box-fm"><p class="box-title">Need a hand?</p><ul>${fm}<li><a href="${FM_EN}#help">Ask Koen &amp; Bieke for personal help</a></li></ul></div>
      <div class="box"><p class="box-title">Official sources</p><ul class="bronnen">${sources}</ul></div>
      <div class="box box-kort"><p class="box-title">Learn the French for it</p><ul><li><a href="/learn-french/course/">Free French course: ${LESSONS} lessons</a></li><li><a href="/learn-french/phrases/">Ready-made phrases</a></li></ul></div>
      ${more ? `<div class="box"><p class="box-title">More on ${a.cat.name.toLowerCase()}</p><ul>${more}</ul></div>` : ""}
    </aside>
  </div>
</article>
<div class="wrap">${newsletter("en-article:" + a.cat.slug + "/" + a.slug)}</div>`;
  return layout({ title: a.title, description: a.description, canonical: `/${a.cat.slug}/${a.slug}/`, body, crumbs: [{ name: a.cat.name, href: `/${a.cat.slug}/` }, { name: a.title }] });
}

function categoryPage(cat, items) {
  const body = `
<section class="cat-head"><div class="wrap">
  <p class="eyebrow">${cat.icon} Topic</p>
  <h1>${cat.name}</h1>
  <p class="lead">${esc(cat.intro)}</p>
</div></section>
${cat.slug === "sos" ? sosCard() : ""}
<section class="block"><div class="wrap">
  <div class="cards">
    ${items.map((a) => `<a class="card" href="/${cat.slug}/${a.slug}/"><h2>${esc(a.title)}</h2><p>${esc(a.description)}</p><span class="card-meta">Checked ${fmtDate(a.checked)}</span></a>`).join("")}
  </div>
</div></section>`;
  return layout({ title: cat.name, description: cat.intro, canonical: `/${cat.slug}/`, body, crumbs: [{ name: cat.name }] });
}

function sosCard() {
  const n = readJSON("emergency.json");
  return `<section class="sos-band"><div class="wrap">
  <p class="eyebrow" style="color:#fff">In an emergency: call straight away</p>
  <div class="sos-grid">${n.map((x) => `<a class="sos-num" href="tel:${x.number.replace(/\s/g, "")}"><b>${x.number}</b><span>${esc(x.what)}</span></a>`).join("")}</div>
  <p class="sos-tip">Start calmly with: <em>« Je m'appelle …, j'habite à … »</em> (my name is…, I live in…), then say what happened. If the French won't come, call 112: operators can often switch to English.</p>
</div></section>`;
}

function homePage(articles) {
  const byCat = (slug) => articles.filter((a) => a.cat.slug === slug);
  const body = `
<section class="hero"><div class="wrap hero-grid">
  <div>
    <p class="eyebrow" style="color:#ff9ea2">Practical guide · in plain English</p>
    <h1>Life in France, <em>clearly explained.</em></h1>
    <p class="lead">From your residence card and carte Vitale to septic tanks, swapping your licence and the right phrase at the mairie. Written by Koen and Bieke, who moved to the Gard in 2016, and always checked against the official French sources.</p>
    <div class="ctas"><a class="btn btn-rouge" href="/learn-french/course/">🎓 Start the free French course</a><a class="btn btn-line-light" href="#topics">Browse the guides</a></div>
  </div>
  <div class="hero-side">
    <p class="hero-side-title">Most read</p>
    <a href="/residency/visas-for-non-eu-citizens/">Visas for Americans and post-Brexit Brits</a>
    <a href="/residency/brexit-withdrawal-agreement-card/">Renewing your Brexit residence card</a>
    <a href="/health/healthcare-puma-carte-vitale/">Joining French healthcare (and the S1)</a>
    <a href="/home/buying-a-house-in-france/">Buying a house, step by step</a>
    <a href="/transport/exchanging-your-driving-licence/">Swapping your UK or US licence</a>
    <a href="/daily-life/cost-of-living/">What does life here cost?</a>
    <a class="hero-sos" href="/sos/">🚨 Emergency numbers</a>
  </div>
</div></section>

<section class="block block-ciel"><div class="wrap">
  <div class="head"><p class="eyebrow">Learn French</p><h2>The French you actually need here</h2><p>Not school French, but the words and sentences for the baker, the doctor, the notaire and the plumber. Built for English speakers: we point out the false friends and the sounds that trip you up.</p></div>
  ${courseBand()}
  <div class="tools">${TOOLS.slice(1).map((t) => `<a class="tool" href="${t.href}"><span class="cat-icon" aria-hidden="true">${t.icon}</span><h3>${t.name}</h3><p>${t.text}</p></a>`).join("")}</div>
</div></section>

<section class="block" id="topics"><div class="wrap">
  <div class="head"><p class="eyebrow">Guides</p><h2>What do you need to know?</h2></div>
  <div class="cats">
    ${CATEGORIES.map((c) => `<a class="cat" href="/${c.slug}/"><span class="cat-icon" aria-hidden="true">${c.icon}</span><h3>${c.name}</h3><p>${esc(c.intro)}</p><span class="cat-count">${byCat(c.slug).length} guides</span></a>`).join("")}
  </div>
</div></section>

<section class="block"><div class="wrap">${newsletter("en-home")}</div></section>

<section class="block"><div class="wrap fm-band">
  <div>
    <p class="eyebrow">From the same people</p>
    <h2>Thinking of moving to the south of France?</h2>
    <p>This guide covers everyday life. For the big steps, like finding and buying a house, trying out life here off-season or starting a business, Koen and Bieke can help you personally through France Midi.</p>
  </div>
  <div class="fm-links">
    <a class="btn btn-rouge" href="${FM_EN}#help">Personal help with your move</a>
    <a class="btn btn-line" href="${FM_EN}#stay">Stay with us in the Gard</a>
    <a class="btn btn-line" href="${FM_EN}#contact">Get in touch</a>
  </div>
</div></section>`;
  return layout({ title: "", description: "Practical English guide to living in France for Brits, Americans and other internationals: residency, tax, healthcare, housing, driving and SOS, plus a free French course and language tools.", canonical: "/", body });
}

// ---------- language ----------
function learnIndex() {
  const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow">💬 Learn French</p><h1>French for real life</h1><p class="lead">A step-by-step course and five tools for the French you hear every day in France. Save the words you want to remember with the star, and find them in <a href="/my-words/">your own list</a>.</p></div></section>
<section class="block"><div class="wrap">${courseBand()}<div class="tools">${TOOLS.slice(1).map((t) => `<a class="tool" href="${t.href}"><span class="cat-icon" aria-hidden="true">${t.icon}</span><h3>${t.name}</h3><p>${t.text}</p></a>`).join("")}</div></div></section>`;
  return layout({ title: "Learn French", description: "A free French course, dictionary, phrases, verbs and a le/la quiz for English speakers living in France.", canonical: "/learn-french/", body, crumbs: [{ name: "Learn French" }] });
}

function toolPage({ slug, title, description, intro, mount, script }) {
  const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow"><a href="/learn-french/">💬 Learn French</a></p><h1>${title}</h1><p class="lead">${intro}</p></div></section>
<section class="block"><div class="wrap">${mount}</div></section>`;
  return layout({ title, description, canonical: `/learn-french/${slug}/`, body, scripts: [script], crumbs: [{ name: "Learn French", href: "/learn-french/" }, { name: title }] });
}

// ---------- build ----------
fs.rmSync(DIST, { recursive: true, force: true });
copyDir(path.join(ROOT, "static"), DIST);
// Dutch-only files we don't want on the English site
for (const f of ["og", "_redirects"]) fs.rmSync(path.join(DIST, f), { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, "og"), { recursive: true });
fs.copyFileSync(path.join(ROOT, "static/og/algemeen.png"), path.join(DIST, "og/algemeen.png"));
copyDir(path.join(EN, "static"), DIST);
fs.mkdirSync(path.join(DIST, "data"), { recursive: true });
for (const f of fs.readdirSync(path.join(EN, "data"))) fs.copyFileSync(path.join(EN, "data", f), path.join(DIST, "data", f));

const articles = loadArticles();
const urls = ["/", "/learn-french/", "/about/", "/my-words/"];

write("index.html", homePage(articles));
for (const cat of CATEGORIES) {
  const items = articles.filter((a) => a.cat.slug === cat.slug);
  write(`${cat.slug}/index.html`, categoryPage(cat, items));
  urls.push(`/${cat.slug}/`);
  for (const a of items) {
    write(`${cat.slug}/${a.slug}/index.html`, articlePage(a, items));
    urls.push(`/${cat.slug}/${a.slug}/`);
  }
}

write("learn-french/index.html", learnIndex());
const tools = [
  { slug: "dictionary", title: "French–English dictionary", description: "Look up everyday French words for life in France, with le or la and an example sentence.", intro: `${Math.floor(WORDS.length / 100) * 100}+ words you really need in France, with the right article. Search in French or English. Click ☆ to save a word to your list.`, mount: `<div id="woordenboek" class="tool-app"><noscript>Please turn on JavaScript to use the dictionary.</noscript></div>`, script: "/assets/js/woordenboek.js" },
  { slug: "phrases", title: "Everyday French phrases", description: "Ready-made French sentences for the doctor, the mairie, the baker, the garage and phone calls.", intro: "Sentences you can use straight away, by situation. Click 🔊 to hear them (your browser reads them aloud).", mount: `<div id="zinnen" class="tool-app"></div>`, script: "/assets/js/zinnen.js" },
  { slug: "verbs", title: "French verbs", description: "The most useful French verbs conjugated in présent, passé composé, imparfait and futur simple.", intro: "The verbs you use every day, in the four tenses you need most.", mount: `<div id="werkwoorden" class="tool-app"></div>`, script: "/assets/js/werkwoorden.js" },
  { slug: "numbers", title: "Numbers, telling the time and phone numbers", description: "Practise French numbers, the time and phone numbers, with pronunciation.", intro: "French numbers above sixty are a puzzle for everyone (soixante-dix is 'sixty-ten'), and phone numbers come in pairs. Practise reading and listening here.", mount: `<div id="getallen" class="tool-app"></div>`, script: "/assets/js/getallen.js" },
  { slug: "le-or-la", title: "Le or la? The quiz", description: "Practise the gender of French nouns with a short quiz.", intro: "English has no gender for things, French does, and you simply have to learn it. Ten words per round: pick le or la.", mount: `<div id="lela" class="tool-app"></div>`, script: "/assets/js/lela.js" },
];
for (const t of tools) {
  write(`learn-french/${t.slug}/index.html`, toolPage(t));
  urls.push(`/learn-french/${t.slug}/`);
}

// ---------- course ----------
const VERBS = readJSON("verbs.json");
const PRONOUNS = ["je", "tu", "il/elle", "nous", "vous", "ils/elles"];
const article = (w) => (w.pl ? "les " : w.g === "m" ? (/^[aeiouhéèêâîôû]/i.test(w.fr) ? "l'" : "le ") : w.g === "f" ? (/^[aeiouhéèêâîôû]/i.test(w.fr) ? "l'" : "la ") : "");
const allLessons = LEERPAD.flatMap((n) => n.lessen.map((l) => ({ ...l, level: n })));
const progressBar = `<div class="lp-balk" data-lp-totaal><div class="lp-balk-vul"></div></div>`;

{
  const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow"><a href="/learn-french/">💬 Learn French</a></p><h1>French course for life in France</h1><p class="lead">${LESSONS} short lessons, in the order you'll need them: arriving, paperwork, your house, health and getting around, and village life. Each lesson has words, phrases, a verb, a tip for English speakers and a quiz. Score 80% and the lesson turns green.</p>
<div class="lp-overzicht" data-lp-overzicht>${progressBar}<p class="lp-stand" data-lp-stand>Not started yet.</p></div></div></section>
<section class="block"><div class="wrap">
${LEERPAD.map((n) => `<div class="lp-niveau"><div class="lp-niveau-head"><p class="eyebrow">Level ${n.nr} · ${esc(n.niveau)}</p><h2>${esc(n.titel)}</h2><p>${esc(n.intro)}</p></div>
<ol class="lp-lessen">${n.lessen.map((l, i) => `<li><a class="lp-les" href="/learn-french/course/${l.id}/" data-les="${l.id}"><span class="lp-nr">${i + 1}</span><span class="lp-tekst"><b>${esc(l.titel)}</b><small>${esc(l.doel)}</small></span><span class="lp-status" aria-label="Not done yet">○</span></a></li>`).join("")}</ol></div>`).join("")}
<p class="lp-account" data-lp-account>Your progress is saved on this device. <a href="/my-words/">Log in</a> to have it on all your devices.</p>
</div></section>
<div class="wrap">${newsletter("en-course", { heading: "A French tip in your inbox", text: "About once a month: new lessons, useful phrases and practical news about life in France from Koen and Bieke." })}</div>`;
  write("learn-french/course/index.html", layout({ title: "French course for life in France", description: `Learn the French you need in France, step by step: ${LESSONS} short lessons for English speakers with words, phrases, verbs and a quiz. Free, with progress tracking.`, canonical: "/learn-french/course/", body, scripts: ["/assets/js/leerpad.js"], crumbs: [{ name: "Learn French", href: "/learn-french/" }, { name: "French course" }] }));
  urls.push("/learn-french/course/");
}

allLessons.forEach((l, idx) => {
  const ww = VERBS.find((v) => v.inf === l.werkwoord);
  const next = allLessons[idx + 1];
  const nr = l.level.lessen.findIndex((x) => x.id === l.id) + 1;
  const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow"><a href="/learn-french/course/">🎓 Course · level ${l.level.nr} ${esc(l.level.titel)} · lesson ${nr}</a></p><h1>${esc(l.titel)}</h1><p class="lead">${esc(l.doel)}</p></div></section>
<article class="article wrap lp-lespagina">
  <div class="article-grid">
    <div class="prose">
      ${marked.parse(l.uitleg)}
      ${l.tip ? `<div class="en-tip"><p class="box-title">Tip for English speakers</p>${marked.parse(l.tip)}</div>` : ""}
      <h2>Words</h2>
      <table class="lp-woorden"><tbody>${l.woorden.map((w) => `<tr><td lang="fr"><button class="lp-spreek" type="button" data-spreek="${esc(article(w) + w.fr)}" aria-label="Listen">🔊</button> <span class="lp-lidw">${esc(article(w))}</span><b>${esc(w.fr)}</b></td><td>${esc(w.en)}</td></tr>`).join("")}</tbody></table>
      <h2>Phrases</h2>
      <ul class="lp-zinnen">${l.zinnen.map((z) => `<li><button class="lp-spreek" type="button" data-spreek="${esc(z.fr)}" aria-label="Listen">🔊</button> <span lang="fr"><b>${esc(z.fr)}</b></span><br><span class="lp-nl">${esc(z.en)}</span></li>`).join("")}</ul>
      ${ww ? `<h2>Verb: ${esc(ww.inf)} (${esc(ww.en)})</h2>
      <table class="lp-werkwoord"><tbody>${ww.present.map((v, i) => `<tr><td>${PRONOUNS[i] === "je" && /^[aeiouhéèê]/i.test(v) ? "j'" : PRONOUNS[i]}</td><td lang="fr"><b>${esc(v)}</b></td></tr>`).join("")}</tbody></table>
      <p>More tenses on the <a href="/learn-french/verbs/#${encodeURIComponent(ww.inf)}">verbs page</a>.</p>` : ""}
      <h2 id="quiz">Quiz</h2>
      <div id="lp-quiz" class="lp-quiz" data-les="${l.id}"><noscript>Please turn on JavaScript for the quiz.</noscript></div>
    </div>
    <aside class="side">
      <div class="box box-kort"><p class="box-title">Your progress</p><p data-lp-lesstand>Not done yet.</p>${progressBar}</div>
      ${l.artikel ? `<div class="box"><p class="box-title">Read also</p><ul><li><a href="${l.artikel.href}">${esc(l.artikel.titel)}</a></li></ul></div>` : ""}
      ${next ? `<div class="box"><p class="box-title">Next lesson</p><ul><li><a href="/learn-french/course/${next.id}/">${esc(next.titel)}</a></li></ul></div>` : ""}
      <div class="box"><p class="box-title">All lessons</p><ul><li><a href="/learn-french/course/">Course overview</a></li></ul></div>
    </aside>
  </div>
</article>`;
  write(`learn-french/course/${l.id}/index.html`, layout({ title: `${l.titel} · French course`, description: `Lesson ${nr} of level ${l.level.nr} (${l.level.titel}): ${l.doel}`, canonical: `/learn-french/course/${l.id}/`, body, scripts: ["/assets/js/leerpad.js"], crumbs: [{ name: "Learn French", href: "/learn-french/" }, { name: "Course", href: "/learn-french/course/" }, { name: l.titel }] }));
  urls.push(`/learn-french/course/${l.id}/`);
});

write("my-words/index.html", layout({
  title: "My words",
  description: "Your own list of saved French words.",
  canonical: "/my-words/",
  crumbs: [{ name: "My words" }],
  scripts: ["/assets/js/mijnlijst.js"],
  body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">⭐ Log in and my words</p><h1>Your own word list</h1><p class="lead">Words you save in the dictionary end up here. Without an account they stay on this device; with a free account you have them on your phone and your computer, together with your course progress.</p></div></section>
<section class="block"><div class="wrap"><div id="account-box" class="account-box"></div><div id="mijnlijst" class="tool-app"></div></div></section>`,
}));

write("about/index.html", layout({
  title: "About this guide",
  description: "Who writes Midi France and how we check the information.",
  canonical: "/about/",
  crumbs: [{ name: "About this guide" }],
  body: `<article class="article wrap"><header class="article-head"><p class="eyebrow">About us</p><h1>About this guide</h1></header><div class="prose narrow">
<p>Midi France is the English-language practical guide of <a href="${FM_EN}">France Midi</a>. We are Koen and Bieke, a Belgian couple who moved to the Gard, between the Cévennes and Nîmes, in 2016. Most of what we write about, we've been through ourselves: the first tax return, waiting for a carte Vitale, a foreign car that needed French plates, a septic tank inspection.</p>
<p>We also run a Dutch-language version of this guide, <a href="https://woneninfrankrijk.fr/" hreflang="nl">woneninfrankrijk.fr</a>. This English site is not a translation: we rewrote each guide for people coming from the UK, the US and elsewhere, because your situation (visas, Brexit, the S1, a US tax return) is often different.</p>
<h2>How we work</h2>
<ul><li>We check every page against the official French sources: service-public.fr, impots.gouv.fr, ameli.fr and the ministries, and gov.uk or US government sites where your home country matters. The date of that check is at the top.</li><li>We write everything ourselves, in plain English. Where a French word matters (because you'll see it on a form or hear it at the counter), we add it.</li><li>Rules change. Spotted something out of date? Let us know via <a href="${FM_EN}#contact">France Midi</a>.</li></ul>
<h2>What this guide is not</h2>
<p>We're not lawyers, notaires, immigration advisers or tax advisers. For your personal situation, the official source or a professional always has the final word.</p>
</div></article>`,
}));

write("budget/index.html", layout({
  title: "Calculator: how much money do you need in France?",
  description: "Build your monthly budget for life in France: housing, energy, car, top-up health insurance, groceries. With examples for the Lozère, the Gard and Montpellier.",
  canonical: "/budget/",
  crumbs: [{ name: "Money & daily life", href: "/daily-life/" }, { name: "Budget calculator" }],
  scripts: ["/assets/js/budget.js"],
  body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">🧮 Calculator</p><h1>How much money do you need in France?</h1><p class="lead">Fill in your own amounts or start from an example. Each item and the difference between town and countryside is explained in <a href="/daily-life/cost-of-living/">our guide</a>.</p></div></section>
<section class="block"><div class="wrap"><div id="budget" class="tool-app"><noscript>Please turn on JavaScript to use the calculator.</noscript></div>
<p class="bud-disclaimer">The examples are rough estimates to get you started, not official figures. Prices vary a lot by house, village and lifestyle.</p></div></section>
<div class="wrap">${newsletter("en-budget-tool", { heading: "Planning your move?", text: "Sign up for practical tips about housing, money and paperwork in France, about once a month, from Koen and Bieke in the Gard." })}</div>`,
}));
urls.push("/budget/");

write("newsletter/index.html", layout({
  title: "Newsletter",
  description: "Sign up for the Midi France newsletter: new guides, rule changes and tips from the south of France.",
  canonical: "/newsletter/",
  crumbs: [{ name: "Newsletter" }],
  body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">✉️ Newsletter</p><h1>The Midi France newsletter</h1><p class="lead">French rules change all the time. We keep track and send you what you need to know, in plain English, about once a month.</p></div></section>
<section class="block"><div class="wrap">${newsletter("en-newsletter-page", { heading: "Sign up for free" })}</div></section>`,
}));
urls.push("/newsletter/");

write("privacy/index.html", layout({
  title: "Privacy",
  description: "What data Midi France keeps, why, and how to have it deleted.",
  canonical: "/privacy/",
  crumbs: [{ name: "Privacy" }],
  body: `<article class="article wrap"><header class="article-head"><p class="eyebrow">Privacy</p><h1>Privacy policy</h1><p class="lead">Midi France is a guide by France Midi. We collect as little data as possible, and never without you knowing.</p></header><div class="prose narrow">
<h2>Who is responsible?</h2>
<p>France Midi (Koen and Bieke), Cardet, Gard, France. Our legal details are in France Midi's <a href="${FM}/mentions-legales.html">legal notice</a>. Questions about your data: <a href="mailto:bonjour@francemidi.com">bonjour@francemidi.com</a>.</p>
<h2>Newsletter</h2>
<ul>
<li><b>What:</b> your email address, your first name if you give it, the page where you signed up, the time and your IP address as proof of your consent.</li>
<li><b>Why:</b> to send you the Midi France and France Midi newsletter, with tips and the occasional offer of our services. The legal basis is your <b>consent</b>: you tick the box yourself.</li>
<li><b>Where:</b> with MailerLite, our email provider, a company based in the European Union. We never sell or share your address with anyone else.</li>
<li><b>How long:</b> until you unsubscribe. We then delete your data, except what we must keep by law as proof of your earlier consent.</li>
<li><b>Unsubscribe:</b> with one click at the bottom of every email, or by emailing us.</li>
</ul>
<h2>Your word list, course progress and account</h2>
<p>Words you save without an account stay in your own browser only. If you create an account, we store your email address, your word list and your course progress with Supabase (servers in the EU) so you can see them on all your devices. If you log in with Google, Google only gives us your name and email address; Google doesn't see what you do on this site. An account does <b>not</b> sign you up for the newsletter: for that you tick a separate box.</p>
<h2>Statistics and cookies</h2>
<p>This site uses no advertising cookies and doesn't follow you from site to site. Our host (Cloudflare) keeps technical logs to keep the site safe and fast.</p>
<h2>Your rights</h2>
<p>Under the GDPR you can always see, correct or delete your data, and withdraw your consent. Email us at <a href="mailto:bonjour@francemidi.com">bonjour@francemidi.com</a>. If you're not happy with our answer, you can complain to the CNIL, the French data protection authority (cnil.fr).</p>
</div></article>`,
}));
urls.push("/privacy/");

write("zoek-index.json", JSON.stringify(articles.map((a) => ({ t: a.title, d: a.description, u: `/${a.cat.slug}/${a.slug}/`, c: a.cat.name, k: (a.keywords || []).join(" ") + " " + a.text.replace(/[#*_>\[\]()`-]/g, " ").slice(0, 4000) }))));
write("search/index.html", layout({ title: "Search", description: "Search Midi France.", canonical: "/search/", crumbs: [{ name: "Search" }], scripts: ["/assets/js/zoeken.js"], body: `<section class="cat-head"><div class="wrap"><h1>Search</h1></div></section><section class="block"><div class="wrap"><div id="zoekresultaten" class="tool-app"></div></div></section>` }));

write("404.html", layout({ title: "Page not found", description: "This page doesn't exist.", canonical: "/404", body: `<section class="cat-head"><div class="wrap"><h1>Oops, this page doesn't exist</h1><p class="lead">Try the <a href="/">home page</a> or the search box at the top.</p></div></section>` }));

const today = isoDate(new Date());
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join("\n")}\n</urlset>\n`);
write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
write("_redirects", `# Short addresses\n/course       /learn-french/course/      301\n/dictionary   /learn-french/dictionary/  301\n/emergency    /sos/emergency-numbers/    301\n`);

console.log(`Done: ${articles.length} articles, ${allLessons.length} lessons, ${urls.length} pages in dist-en/`);
