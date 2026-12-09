// Bouwt woneninfrankrijk.fr: van content/ (Markdown) en data/ (JSON) naar dist/.
// Gebruik: npm run build  →  Cloudflare Workers publiceert de map dist/ (zie wrangler.jsonc).
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIST = path.join(ROOT, "dist");
const SITE = "https://woneninfrankrijk.fr";
const FM = "https://francemidi.com";

const CATEGORIES = [
  { slug: "huis", name: "Huis", icon: "🏡", intro: "Huren, verzekeren, energie en water: alles rond je dak boven je hoofd." },
  { slug: "administratie", name: "Administratie", icon: "📋", intro: "Verblijf, belastingen en de online loketten van de Franse staat." },
  { slug: "gezondheid", name: "Gezondheid", icon: "🩺", intro: "Ziekteverzekering, huisarts, mutuelle en de apotheek van wacht." },
  { slug: "dagelijks-leven", name: "Dagelijks leven", icon: "🥖", intro: "Bank, afval, telefoon en internet: de kleine dingen die je elke week tegenkomt." },
  { slug: "vervoer", name: "Vervoer", icon: "🚗", intro: "Rijbewijs, inschrijving van je auto en de contrôle technique." },
  { slug: "werk", name: "Werk", icon: "💼", intro: "Werk zoeken in Frankrijk of je eigen zaak starten." },
  { slug: "onderwijs", name: "Onderwijs", icon: "🎒", intro: "Het Franse schoolsysteem en hoe je je kind inschrijft." },
  { slug: "gemeente", name: "Gemeente", icon: "🏛️", intro: "Bouwvergunningen, verkiezingen en wat je op de mairie regelt." },
  { slug: "dieren-natuur", name: "Dieren & natuur", icon: "🐾", intro: "Huisdieren, de jacht, paddenstoelen en de natuur rond je huis." },
  { slug: "streek-cultuur", name: "Streek & cultuur", icon: "🗺️", intro: "Geschiedenis, natuur, tradities en hoe Frankrijk bestuurd wordt, vanuit de Gard en de Cevennen." },
  { slug: "sos", name: "SOS", icon: "🚨", intro: "Noodnummers en wat je doet als het misloopt." },
];

const LEERPAD = JSON.parse(fs.readFileSync(path.join(ROOT, "data/leerpad.json"), "utf8"));
const TOOLS = [
  { href: "/taal/leerpad/", name: "Leerpad Frans", icon: "🎓", text: "Stap voor stap Frans voor het leven hier, in korte lessen met quiz. Je ziet je vooruitgang." },
  { href: "/taal/woordenboek/", name: "Woordenboek", icon: "📖", text: "Ruim 800 woorden Frans–Nederlands, met le of la en je eigen woordenlijst." },
  { href: "/taal/zinnen/", name: "Praktijkzinnen", icon: "💬", text: "Kant-en-klare zinnen voor de dokter, de mairie, de garage…" },
  { href: "/taal/werkwoorden/", name: "Werkwoorden", icon: "🔤", text: "De belangrijkste werkwoorden vervoegd in vier tijden." },
  { href: "/taal/le-la/", name: "Le of la?", icon: "🎯", text: "Oefen het geslacht van Franse woorden met een snelle quiz." },
  { href: "/taal/getallen-en-tijd/", name: "Getallen, klok en telefoon", icon: "🕒", text: "Soixante-dix, quatre-vingts, het uur en telefoonnummers: oefen met je oren." },
];

// ---------- helpers ----------
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const write = (rel, html) => {
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, rel.endsWith(".html") ? externeLinks(html) : html);
};
// Links naar andere sites (France Midi, officiële bronnen…) openen in een nieuw venster.
function externeLinks(html) {
  return html.replace(/<a\s([^>]*?)href="(https?:\/\/[^"]+)"([^>]*)>/g, (m, voor, url, na) => {
    if (/^https?:\/\/(www\.)?woneninfrankrijk\.fr(\/|$)/.test(url) || /\btarget=/.test(voor + na)) return m;
    const attrs = (voor + na).replace(/\s*rel="[^"]*"/, "");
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
const fmtDate = (d) => new Date(d).toLocaleDateString("nl-BE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
const isoDate = (d) => new Date(d).toISOString().slice(0, 10);
const readJSON = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, "data", f), "utf8"));

// ---------- layout ----------
// Deelkaarten (og:image): per pagina static/og/<pad>.png, gemaakt met scripts/deelkaarten.mjs.
// Ontbreekt er een (bv. nieuw artikel), dan valt de pagina terug op de algemene kaart.
const DEELKAARTEN = [];
function ogBeeld(canonical, title, description, crumbs) {
  const naam = canonical === "/" ? "algemeen" : canonical.replace(/^\/|\/$/g, "") || "algemeen";
  // links = terracotta kolom (categorie), title = grote titel rechts
  const kaart = canonical === "/"
    ? { cat: "Wonen in Frankrijk", title: "Het Franse dagelijkse leven helder uitgelegd" }
    : crumbs.length > 1 ? { cat: crumbs[0].name, title } : { cat: title, title: description };
  if (!canonical.startsWith("/404")) DEELKAARTEN.push({ file: `${naam}.png`, ...kaart });
  const bestaat = fs.existsSync(path.join(ROOT, "static/og", `${naam}.png`));
  return `/og/${bestaat ? naam : "algemeen"}.png`;
}

function layout({ title, description, canonical, body, scripts = [], crumbs = [] }) {
  const ogImg = ogBeeld(canonical, title, description, crumbs);
  const fullTitle = title ? `${title} · Wonen in Frankrijk` : "Wonen in Frankrijk · praktische gids voor Nederlandstaligen";
  const crumbHtml = crumbs.length
    ? `<nav class="crumbs wrap" aria-label="Kruimelpad"><a href="/">Home</a>${crumbs.map((c) => (c.href ? ` <span aria-hidden="true">›</span> <a href="${c.href}">${esc(c.name)}</a>` : ` <span aria-hidden="true">›</span> <span>${esc(c.name)}</span>`)).join("")}</nav>`
    : "";
  return `<!doctype html>
<html lang="nl">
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
<meta property="og:type" content="website">
<meta property="og:site_name" content="Wonen in Frankrijk">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${canonical}">
<meta property="og:locale" content="nl_BE">
<meta property="og:image" content="${SITE}${ogImg}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title || "Wonen in Frankrijk")}">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
<div class="tricolore" aria-hidden="true"></div>
<a class="skip" href="#inhoud">Naar de inhoud</a>
<header class="nav">
  <div class="wrap">
    <a class="logo" href="/" title="Naar de startpagina van Wonen in Frankrijk"><img src="/assets/img/logo-wonen.svg" alt="France Midi: Wonen in Frankrijk" width="640" height="152"></a>
    <nav class="links" aria-label="Hoofdmenu">
      <a href="/#onderwerpen">Onderwerpen</a>
      <a href="/taal/">Frans leren</a>
      <a href="/taal/leerpad/" class="nav-leerpad">Leerpad</a>
      <a href="/sos/" class="nav-sos">SOS</a>
      <a href="/mijn-lijst/" class="nav-account" data-account-link title="Inloggen om je bewaarde woorden op al je toestellen te zien"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Inloggen</span></a>
    </nav>
    <form class="search" action="/zoeken/" role="search"><label class="sr" for="q">Zoeken</label><input id="q" name="q" type="search" placeholder="Zoek: carte vitale, borg, rijbewijs…"></form>
  </div>
</header>
${crumbHtml}
<main id="inhoud">
${body}
</main>
<footer class="foot">
  <div class="wrap foot-grid">
    <div>
      <a class="foot-fm" href="https://francemidi.com" title="Naar francemidi.com"><img class="foot-logo" src="/assets/img/logo-wit.svg" alt="France Midi" width="168" height="40"></a>
      <p>Praktische uitleg in het Nederlands over het leven in Frankrijk, geschreven door Koen en Bieke, een Vlaams koppel dat sinds 2016 in de Gard woont.</p>
      <p class="foot-note">We controleren elke pagina bij de officiële bronnen (service-public.fr, impots.gouv.fr, ameli.fr) en vermelden de datum. Regels veranderen; bij twijfel heeft de officiële bron altijd gelijk.</p>
    </div>
    <div>
      <p class="foot-title">Onderwerpen</p>
      <ul>${CATEGORIES.map((c) => `<li><a href="/${c.slug}/">${c.name}</a></li>`).join("")}</ul>
    </div>
    <div>
      <p class="foot-title">Frans leren</p>
      <ul>${TOOLS.map((t) => `<li><a href="${t.href}">${t.name}</a></li>`).join("")}</ul>
    </div>
    <div>
      <p class="foot-title">France Midi</p>
      <ul>
        <li><a href="${FM}/">francemidi.com</a></li>
        <li><a href="${FM}/diensten/">Hulp bij kopen en verhuren</a></li>
        <li><a href="${FM}/proefwonen/">Proefwonen in de Gard</a></li>
        <li><a href="${FM}/blog/">Nieuws op de blog</a></li>
      </ul>
    </div>
  </div>
  <div class="wrap foot-legal"><span>© ${new Date().getFullYear()} France Midi</span> <a href="/over/">Over deze gids</a> <a href="/nieuwsbrief/">Nieuwsbrief</a> <a href="/privacy/">Privacy</a> <a href="${FM}/mentions-legales.html">Mentions légales</a></div>
</footer>
<script src="/assets/js/config.js?v=${BUILD_ID}"></script>
<script type="module" src="/assets/js/account.js?v=${BUILD_ID}"></script>
<script type="module" src="/assets/js/nieuwsbrief.js?v=${BUILD_ID}"></script>
${scripts.map((s) => `<script type="module" src="${s}?v=${BUILD_ID}"></script>`).join("\n")}
</body>
</html>`;
}

const BUILD_ID = Date.now().toString(36);

// ---------- content ----------
function loadArticles() {
  const out = [];
  for (const cat of CATEGORIES) {
    const dir = path.join(ROOT, "content", cat.slug);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".md"))) {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      for (const k of ["title", "description", "gecontroleerd", "bronnen"]) {
        if (!data[k]) throw new Error(`${cat.slug}/${f}: frontmatter mist '${k}'`);
      }
      // YAML leest "Tekst: meer tekst" als object en "112" als getal; maak er altijd tekst van.
      const asText = (x) => (x && typeof x === "object" ? Object.entries(x).map(([k, v]) => `${k}: ${v}`).join(", ") : String(x));
      for (const k of ["kort", "trefwoorden"]) if (Array.isArray(data[k])) data[k] = data[k].map(asText);
      out.push({ ...data, cat, slug: f.replace(/\.md$/, ""), html: marked.parse(content), text: content });
    }
  }
  return out.sort((a, b) => (a.volgorde ?? 99) - (b.volgorde ?? 99) || a.title.localeCompare(b.title, "nl"));
}

// Nieuwsbriefblok (MailerLite via /api/nieuwsbrief). Toestemmingsvakje nooit vooraf aangevinkt.
function nieuwsbrief(bron, { titel = "Blijf op de hoogte", tekst = "Ongeveer één keer per maand: nieuwe gidsen, Franse regels die veranderen en praktische tips van Koen en Bieke uit de Gard. Af en toe ook een aanbod van France Midi." } = {}) {
  const id = "nb-" + Math.random().toString(36).slice(2, 7);
  return `<section class="nb" aria-labelledby="${id}-t"><div class="nb-in">
  <div class="nb-tekst"><p class="eyebrow">Nieuwsbrief</p><h2 id="${id}-t">${titel}</h2><p>${tekst}</p></div>
  <form class="nb-form" data-nieuwsbrief="${esc(bron)}" novalidate>
    <div class="nb-velden">
      <label class="sr" for="${id}-n">Voornaam</label><input id="${id}-n" name="naam" type="text" autocomplete="given-name" placeholder="Voornaam">
      <label class="sr" for="${id}-e">E-mailadres</label><input id="${id}-e" name="email" type="email" required autocomplete="email" placeholder="jij@voorbeeld.be">
      <input class="nb-hp" name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="btn btn-rouge" type="submit">Inschrijven</button>
    </div>
    <label class="nb-ok"><input type="checkbox" name="toestemming" required><span>Ja, stuur me de nieuwsbrief van Wonen in Frankrijk en France Midi, met tips en af en toe een aanbod. Uitschrijven kan met één klik onderaan elke mail. Lees ons <a href="/privacy/">privacybeleid</a>.</span></label>
    <p class="nb-msg" aria-live="polite"></p>
  </form>
</div></section>`;
}

function articlePage(a, siblings) {
  const fm = (a.francemidi || [])
    .map((l) => `<li><a href="${l.url.startsWith("http") ? l.url : FM + l.url}">${esc(l.titel)}</a></li>`)
    .join("");
  const bronnen = a.bronnen.map((b) => `<li><a href="${esc(b.url)}" rel="noopener">${esc(b.titel)}</a></li>`).join("");
  const more = siblings.filter((s) => s.slug !== a.slug).map((s) => `<li><a href="/${s.cat.slug}/${s.slug}/">${esc(s.title)}</a></li>`).join("");
  const body = `
<article class="article wrap">
  <header class="article-head">
    <p class="eyebrow"><a href="/${a.cat.slug}/">${a.cat.icon} ${a.cat.name}</a></p>
    <h1>${esc(a.title)}</h1>
    <p class="lead">${esc(a.description)}</p>
    <p class="checked">✓ Gecontroleerd bij de officiële bronnen op <time datetime="${isoDate(a.gecontroleerd)}">${fmtDate(a.gecontroleerd)}</time></p>
  </header>
  <div class="article-grid">
    <div class="prose">${a.html}</div>
    <aside class="side">
      ${a.kort ? `<div class="box box-kort"><p class="box-title">In het kort</p><ul>${a.kort.map((k) => `<li>${esc(k)}</li>`).join("")}</ul></div>` : ""}
      ${fm ? `<div class="box box-fm"><p class="box-title">Verder lezen op France Midi</p><ul>${fm}</ul></div>` : ""}
      <div class="box"><p class="box-title">Officiële bronnen</p><ul class="bronnen">${bronnen}</ul></div>
      ${more ? `<div class="box"><p class="box-title">Meer over ${a.cat.name.toLowerCase()}</p><ul>${more}</ul></div>` : ""}
    </aside>
  </div>
</article>
<div class="wrap">${nieuwsbrief("artikel:" + a.cat.slug + "/" + a.slug)}</div>`;
  return layout({
    title: a.title,
    description: a.description,
    canonical: `/${a.cat.slug}/${a.slug}/`,
    body,
    crumbs: [{ name: a.cat.name, href: `/${a.cat.slug}/` }, { name: a.title }],
  });
}

function categoryPage(cat, items) {
  const body = `
<section class="cat-head"><div class="wrap">
  <p class="eyebrow">${cat.icon} Onderwerp</p>
  <h1>${cat.name}</h1>
  <p class="lead">${esc(cat.intro)}</p>
</div></section>
${cat.slug === "sos" ? sosCard() : ""}
<section class="block"><div class="wrap">
  <div class="cards">
    ${items.map((a) => `<a class="card" href="/${cat.slug}/${a.slug}/"><h2>${esc(a.title)}</h2><p>${esc(a.description)}</p><span class="card-meta">Gecontroleerd ${fmtDate(a.gecontroleerd)}</span></a>`).join("")}
  </div>
</div></section>`;
  return layout({ title: cat.name, description: cat.intro, canonical: `/${cat.slug}/`, body, crumbs: [{ name: cat.name }] });
}

function sosCard() {
  const n = readJSON("noodnummers.json");
  return `<section class="sos-band"><div class="wrap">
  <p class="eyebrow" style="color:#fff">Bij nood: bel meteen</p>
  <div class="sos-grid">${n.nood.map((x) => `<a class="sos-num" href="tel:${x.nummer.replace(/\s/g, "")}"><b>${x.nummer}</b><span>${esc(x.wat)}</span></a>`).join("")}</div>
  <p class="sos-tip">Zeg eerst rustig: <em>« Je m'appelle …, j'habite à … »</em>, dan wat er gebeurd is. Vind je de woorden niet: bel 112, daar spreken ze vaak ook Engels.</p>
</div></section>`;
}

function homePage(articles) {
  const byCat = (slug) => articles.filter((a) => a.cat.slug === slug);
  const body = `
<section class="hero"><div class="wrap hero-grid">
  <div>
    <p class="eyebrow" style="color:#ff9ea2">Praktische gids · in het Nederlands</p>
    <h1>Het Franse dagelijkse leven, <em>helder uitgelegd.</em></h1>
    <p class="lead">Van je carte Vitale tot de borg van je huurhuis en de juiste zin aan het loket van de mairie. Geschreven door Koen en Bieke, Vlamingen in de Gard sinds 2016, en altijd nagekeken bij de officiële Franse bronnen.</p>
    <div class="ctas"><a class="btn btn-rouge" href="#onderwerpen">Bekijk de onderwerpen</a><a class="btn btn-line-light" href="/taal/">Frans oefenen</a></div>
  </div>
  <div class="hero-side">
    <p class="hero-side-title">Snel naar</p>
    <a href="/taal/leerpad/">🎓 Leerpad Frans: start bij les 1</a>
    <a href="/dagelijks-leven/hoeveel-geld-nodig/">Hoeveel geld heb je nodig?</a>
    <a href="/gezondheid/ziekteverzekering-puma-carte-vitale/">Aansluiten bij de ziekteverzekering</a>
    <a href="/administratie/eerste-belastingaangifte/">Je eerste belastingaangifte</a>
    <a href="/vervoer/rijbewijs/">Je rijbewijs in Frankrijk</a>
    <a href="/huis/huren-in-frankrijk/">Een woning huren</a>
    <a class="hero-sos" href="/sos/">🚨 Noodnummers</a>
  </div>
</div></section>

<section class="block" id="onderwerpen"><div class="wrap">
  <div class="head"><p class="eyebrow">Kennisbank</p><h2>Waar zoek je info over?</h2></div>
  <div class="cats">
    ${CATEGORIES.map((c) => `<a class="cat" href="/${c.slug}/"><span class="cat-icon" aria-hidden="true">${c.icon}</span><h3>${c.name}</h3><p>${esc(c.intro)}</p><span class="cat-count">${byCat(c.slug).length} artikels</span></a>`).join("")}
  </div>
</div></section>

<section class="block block-ciel"><div class="wrap">
  <div class="head"><p class="eyebrow">Frans leren</p><h2>Taaltools voor elke dag</h2><p>Geen schoolfrans, maar de woorden en zinnen die je echt nodig hebt bij de bakker, de dokter en de notaris. Bewaar woorden in je eigen lijst.</p></div>
  ${leerpadBand()}
  <div class="tools">${TOOLS.map((t) => `<a class="tool" href="${t.href}"><span class="cat-icon" aria-hidden="true">${t.icon}</span><h3>${t.name}</h3><p>${t.text}</p></a>`).join("")}</div>
</div></section>

<section class="block"><div class="wrap">${nieuwsbrief("home")}</div></section>

<section class="block"><div class="wrap fm-band">
  <div>
    <p class="eyebrow">Van dezelfde makers</p>
    <h2>Plannen om naar het zuiden te verhuizen?</h2>
    <p>Deze gids gaat over het leven van elke dag. Voor de grote stappen, zoals een huis kopen, proefwonen in de Gard of je eigen zaak opstarten, helpen we je verder op France Midi.</p>
  </div>
  <div class="fm-links">
    <a class="btn btn-rouge" href="${FM}/diensten/">Hulp bij kopen en verhuren</a>
    <a class="btn btn-line" href="${FM}/proefwonen/">Proefwonen in de Gard</a>
    <a class="btn btn-line" href="${FM}/gids-micro-entreprise/">Gratis gids micro-entreprise</a>
  </div>
</div></section>`;
  return layout({ title: "", description: "Praktische Nederlandstalige gids over wonen en leven in Frankrijk: administratie, huis, zorg, vervoer, werk en SOS, plus woordenboek en taaltools.", canonical: "/", body });
}

// ---------- taal ----------
function taalIndex() {
  const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow">💬 Frans leren</p><h1>Frans voor het echte leven</h1><p class="lead">Een leerpad en vijf tools om het Frans van elke dag onder de knie te krijgen. Woorden die je wilt onthouden, bewaar je met het sterretje in <a href="/mijn-lijst/">je eigen lijst</a>.</p></div></section>
<section class="block"><div class="wrap">${leerpadBand()}<div class="tools">${TOOLS.map((t) => `<a class="tool" href="${t.href}"><span class="cat-icon" aria-hidden="true">${t.icon}</span><h3>${t.name}</h3><p>${t.text}</p></a>`).join("")}</div></div></section>`;
  return layout({ title: "Frans leren", description: "Woordenboek, praktijkzinnen, werkwoorden en le/la-quiz voor Nederlandstaligen in Frankrijk.", canonical: "/taal/", body, crumbs: [{ name: "Frans leren" }] });
}

function toolPage({ slug, title, description, intro, mount, script }) {
  const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow"><a href="/taal/">💬 Frans leren</a></p><h1>${title}</h1><p class="lead">${intro}</p></div></section>
<section class="block"><div class="wrap">${mount}</div></section>`;
  return layout({ title, description, canonical: `/taal/${slug}/`, body, scripts: [script], crumbs: [{ name: "Frans leren", href: "/taal/" }, { name: title }] });
}

// ---------- build ----------
fs.rmSync(DIST, { recursive: true, force: true });
copyDir(path.join(ROOT, "static"), DIST);
fs.mkdirSync(path.join(DIST, "data"), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, "data"))) fs.copyFileSync(path.join(ROOT, "data", f), path.join(DIST, "data", f));

const articles = loadArticles();
const urls = ["/", "/taal/", "/over/", "/mijn-lijst/"];
// lastmod in de sitemap: voor artikels de controledatum (zodat Google ziet welke echt veranderden), anders de builddatum.
const lastmods = {};

write("index.html", homePage(articles));
for (const cat of CATEGORIES) {
  const items = articles.filter((a) => a.cat.slug === cat.slug);
  write(`${cat.slug}/index.html`, categoryPage(cat, items));
  urls.push(`/${cat.slug}/`);
  for (const a of items) {
    write(`${cat.slug}/${a.slug}/index.html`, articlePage(a, items));
    urls.push(`/${cat.slug}/${a.slug}/`);
    lastmods[`/${cat.slug}/${a.slug}/`] = isoDate(a.gecontroleerd);
  }
}

write("taal/index.html", taalIndex());
const tools = [
  { slug: "woordenboek", title: "Woordenboek Frans–Nederlands", description: "Zoek Franse woorden voor het dagelijkse leven, met lidwoord (le/la) en voorbeeldzin.", intro: "Ruim 800 woorden die je echt nodig hebt in Frankrijk, met het juiste lidwoord. Zoek in het Frans of in het Nederlands. Klik op ☆ om een woord te bewaren.", mount: `<div id="woordenboek" class="tool-app"><noscript>Zet JavaScript aan om het woordenboek te gebruiken.</noscript></div>`, script: "/assets/js/woordenboek.js" },
  { slug: "zinnen", title: "Praktijkzinnen", description: "Kant-en-klare Franse zinnen voor de dokter, de mairie, de bakker, de garage en de telefoon.", intro: "Zinnen die je zo kunt gebruiken, per situatie. Klik op 🔊 om ze te horen (je browser leest ze voor).", mount: `<div id="zinnen" class="tool-app"></div>`, script: "/assets/js/zinnen.js" },
  { slug: "werkwoorden", title: "Franse werkwoorden", description: "De belangrijkste Franse werkwoorden vervoegd in présent, passé composé, imparfait en futur simple.", intro: "De werkwoorden die je elke dag gebruikt, vervoegd in de vier tijden die je het meest nodig hebt.", mount: `<div id="werkwoorden" class="tool-app"></div>`, script: "/assets/js/werkwoorden.js" },
  { slug: "getallen-en-tijd", title: "Getallen, klokkijken en telefoonnummers", description: "Oefen Franse getallen, het uur en telefoonnummers, met uitspraak.", intro: "De getallen zijn voor Belgen en Nederlanders een struikelblok, zeker aan de telefoon. Oefen hier met lezen en luisteren.", mount: `<div id="getallen" class="tool-app"></div>`, script: "/assets/js/getallen.js" },
  { slug: "le-la", title: "Le of la? De quiz", description: "Oefen het geslacht van Franse zelfstandige naamwoorden met een korte quiz.", intro: "Het geslacht van een Frans woord moet je gewoon kennen. Tien woorden per ronde, kies le of la.", mount: `<div id="lela" class="tool-app"></div>`, script: "/assets/js/lela.js" },
];
for (const t of tools) {
  write(`taal/${t.slug}/index.html`, toolPage(t));
  urls.push(`/taal/${t.slug}/`);
}

function leerpadBand() {
  const lessen = LEERPAD.reduce((n, v) => n + v.lessen.length, 0);
  return `<a class="lp-band" href="/taal/leerpad/"><span class="lp-band-icon" aria-hidden="true">🎓</span><span class="lp-band-tekst"><span class="eyebrow">Nieuw · gratis</span><b>Leerpad Frans</b><span>${lessen} korte lessen met woorden, zinnen en een quiz. Begin bij les 1 en volg je vooruitgang.</span></span><span class="btn btn-rouge">Start het leerpad</span></a>`;
}

// ---------- leerpad ----------
const WERKWOORDEN = JSON.parse(fs.readFileSync(path.join(ROOT, "data/werkwoorden.json"), "utf8"));
const PERSONEN = ["je", "tu", "il/elle", "nous", "vous", "ils/elles"];
const lidw = (w) => (w.pl ? "les " : w.g === "m" ? (/^[aeiouhéèêâîôû]/i.test(w.fr) ? "l'" : "le ") : w.g === "f" ? (/^[aeiouhéèêâîôû]/i.test(w.fr) ? "l'" : "la ") : "");
const alleLessen = LEERPAD.flatMap((n) => n.lessen.map((l) => ({ ...l, niveau: n })));
const voortgangBalk = `<div class="lp-balk" data-lp-totaal><div class="lp-balk-vul"></div></div>`;

{
  const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow"><a href="/taal/">💬 Frans leren</a></p><h1>Leerpad Frans</h1><p class="lead">Frans voor het leven hier, in korte lessen: eerst aankomen, dan de papieren. Elke les heeft woorden, zinnen, een werkwoord en een quiz. Haal 80% en de les staat op groen.</p>
<div class="lp-overzicht" data-lp-overzicht>${voortgangBalk}<p class="lp-stand" data-lp-stand>Nog niet begonnen.</p></div></div></section>
<section class="block"><div class="wrap">
${LEERPAD.map((n) => `<div class="lp-niveau"><div class="lp-niveau-head"><p class="eyebrow">Niveau ${n.nr} · ${esc(n.niveau)}</p><h2>${esc(n.titel)}</h2><p>${esc(n.intro)}</p></div>
<ol class="lp-lessen">${n.lessen.map((l, i) => `<li><a class="lp-les" href="/taal/leerpad/${l.id}/" data-les="${l.id}"><span class="lp-nr">${i + 1}</span><span class="lp-tekst"><b>${esc(l.titel)}</b><small>${esc(l.doel)}</small></span><span class="lp-status" aria-label="Nog niet gedaan">○</span></a></li>`).join("")}</ol></div>`).join("")}
<p class="lp-account" data-lp-account>Je vooruitgang wordt op dit toestel bewaard. <a href="/mijn-lijst/">Log in</a> om hem op al je toestellen te hebben.</p>
</div></section>`;
  write("taal/leerpad/index.html", layout({ title: "Leerpad Frans", description: "Leer stap voor stap het Frans dat je nodig hebt in Frankrijk: korte lessen met woorden, zinnen, werkwoorden en een quiz. Volg je vooruitgang.", canonical: "/taal/leerpad/", body, scripts: ["/assets/js/leerpad.js"], crumbs: [{ name: "Frans leren", href: "/taal/" }, { name: "Leerpad" }] }));
  urls.push("/taal/leerpad/");
}

alleLessen.forEach((l, idx) => {
  const ww = WERKWOORDEN.find((v) => v.inf === l.werkwoord);
  const volgende = alleLessen[idx + 1];
  const nrInNiveau = l.niveau.lessen.findIndex((x) => x.id === l.id) + 1;
  const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow"><a href="/taal/leerpad/">🎓 Leerpad · niveau ${l.niveau.nr} ${esc(l.niveau.titel)} · les ${nrInNiveau}</a></p><h1>${esc(l.titel)}</h1><p class="lead">${esc(l.doel)}</p></div></section>
<article class="article wrap lp-lespagina">
  <div class="article-grid">
    <div class="prose">
      ${marked.parse(l.uitleg)}
      <h2>Woorden</h2>
      <table class="lp-woorden"><tbody>${l.woorden.map((w) => `<tr><td lang="fr"><button class="lp-spreek" type="button" data-spreek="${esc(lidw(w) + w.fr)}" aria-label="Luister">🔊</button> <span class="lp-lidw">${esc(lidw(w))}</span><b>${esc(w.fr)}</b></td><td>${esc(w.nl)}</td></tr>`).join("")}</tbody></table>
      <h2>Zinnen</h2>
      <ul class="lp-zinnen">${l.zinnen.map((z) => `<li><button class="lp-spreek" type="button" data-spreek="${esc(z.fr)}" aria-label="Luister">🔊</button> <span lang="fr"><b>${esc(z.fr)}</b></span><br><span class="lp-nl">${esc(z.nl)}</span></li>`).join("")}</ul>
      ${ww ? `<h2>Werkwoord: ${esc(ww.inf)} (${esc(ww.nl)})</h2>
      <table class="lp-werkwoord"><tbody>${ww.present.map((v, i) => `<tr><td>${PERSONEN[i] === "je" && /^[aeiouhéèê]/i.test(v) ? "j'" : PERSONEN[i]}</td><td lang="fr"><b>${esc(v)}</b></td></tr>`).join("")}</tbody></table>
      <p>Meer tijden vind je bij de <a href="/taal/werkwoorden/">werkwoorden</a>.</p>` : ""}
      <h2 id="quiz">Quiz</h2>
      <div id="lp-quiz" class="lp-quiz" data-les="${l.id}"><noscript>Zet JavaScript aan voor de quiz.</noscript></div>
    </div>
    <aside class="side">
      <div class="box box-kort"><p class="box-title">Jouw stand</p><p data-lp-lesstand>Nog niet gedaan.</p>${voortgangBalk}</div>
      ${l.artikel ? `<div class="box"><p class="box-title">Lees ook</p><ul><li><a href="${l.artikel.href}">${esc(l.artikel.titel)}</a></li></ul></div>` : ""}
      ${volgende ? `<div class="box"><p class="box-title">Volgende les</p><ul><li><a href="/taal/leerpad/${volgende.id}/">${esc(volgende.titel)}</a></li></ul></div>` : ""}
      <div class="box"><p class="box-title">Alle lessen</p><ul><li><a href="/taal/leerpad/">Overzicht van het leerpad</a></li></ul></div>
    </aside>
  </div>
</article>`;
  write(`taal/leerpad/${l.id}/index.html`, layout({ title: `${l.titel} · Leerpad Frans`, description: `Les ${nrInNiveau} van niveau ${l.niveau.nr} (${l.niveau.titel}): ${l.doel}`, canonical: `/taal/leerpad/${l.id}/`, body, scripts: ["/assets/js/leerpad.js"], crumbs: [{ name: "Frans leren", href: "/taal/" }, { name: "Leerpad", href: "/taal/leerpad/" }, { name: l.titel }] }));
  urls.push(`/taal/leerpad/${l.id}/`);
});

write("mijn-lijst/index.html", layout({
  title: "Mijn woorden",
  description: "Je eigen lijst met bewaarde Franse woorden.",
  canonical: "/mijn-lijst/",
  crumbs: [{ name: "Mijn woorden" }],
  scripts: ["/assets/js/mijnlijst.js"],
  body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">⭐ Inloggen en mijn woorden</p><h1>Je eigen woordenlijst</h1><p class="lead">Woorden die je in het woordenboek bewaart, komen hier. Zonder account blijven ze op dit toestel; met een gratis account heb je ze op je gsm én je computer.</p></div></section>
<section class="block"><div class="wrap"><div id="account-box" class="account-box"></div><div id="mijnlijst" class="tool-app"></div></div></section>`,
}));

write("over/index.html", layout({
  title: "Over deze gids",
  description: "Wie schrijft Wonen in Frankrijk en hoe we de informatie controleren.",
  canonical: "/over/",
  crumbs: [{ name: "Over deze gids" }],
  body: `<article class="article wrap"><header class="article-head"><p class="eyebrow">Over ons</p><h1>Over deze gids</h1></header><div class="prose narrow">
<p>Wonen in Frankrijk is de praktische gids van <a href="${FM}/">France Midi</a>. Wij zijn Koen en Bieke, een Vlaams koppel dat in 2016 naar de Gard verhuisde. Wat we hier schrijven, hebben we meestal zelf meegemaakt: de eerste aangifte bij de belastingen, wachten op een carte Vitale, een Belgische auto die een Franse nummerplaat moest krijgen.</p>
<h2>Hoe we werken</h2>
<ul><li>Elke pagina controleren we bij de officiële Franse bronnen: service-public.fr, impots.gouv.fr, ameli.fr en de sites van de ministeries. De datum van die controle staat bovenaan.</li><li>We schrijven alles zelf, in gewone taal. Waar een Frans woord belangrijk is (omdat je het op een formulier of aan het loket tegenkomt), zetten we het erbij.</li><li>Regels veranderen. Zie je iets dat niet meer klopt? Laat het ons weten via <a href="${FM}/">francemidi.com</a>.</li></ul>
<h2>Wat deze gids niet is</h2>
<p>We zijn geen advocaten, notarissen of belastingadviseurs. Voor jouw persoonlijke situatie is de officiële bron, of een professional, altijd beslissend.</p>
</div></article>`,
}));

write("budget/index.html", layout({
  title: "Rekentool: hoeveel geld heb je nodig in Frankrijk?",
  description: "Maak je maandbudget voor een leven in Frankrijk: wonen, energie, auto, mutuelle, boodschappen. Met voorbeelden voor de Lozère, de Gard en Montpellier.",
  canonical: "/budget/",
  crumbs: [{ name: "Dagelijks leven", href: "/dagelijks-leven/" }, { name: "Rekentool budget" }],
  scripts: ["/assets/js/budget.js"],
  body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">🧮 Rekentool</p><h1>Hoeveel geld heb je nodig in Frankrijk?</h1><p class="lead">Vul je eigen bedragen in of start met een voorbeeld. Uitleg over elke post en de verschillen tussen stad en platteland lees je in <a href="/dagelijks-leven/hoeveel-geld-nodig/">onze gids</a>.</p></div></section>
<section class="block"><div class="wrap"><div id="budget" class="tool-app"><noscript>Zet JavaScript aan om de rekentool te gebruiken.</noscript></div>
<p class="bud-disclaimer">De voorbeelden zijn ruwe schattingen om je op weg te helpen, geen officiële cijfers. Prijzen verschillen sterk per huis, dorp en levensstijl.</p></div></section>
<div class="wrap">${nieuwsbrief("budget-tool", { titel: "Plannen om te verhuizen?", tekst: "Schrijf je in en krijg ongeveer één keer per maand praktische tips over wonen, geld en papierwerk in Frankrijk, van Koen en Bieke uit de Gard." })}</div>`,
}));
urls.push("/budget/");

write("nieuwsbrief/index.html", layout({
  title: "Nieuwsbrief",
  description: "Schrijf je in op de nieuwsbrief van Wonen in Frankrijk: nieuwe gidsen, regelwijzigingen en tips uit de Gard.",
  canonical: "/nieuwsbrief/",
  crumbs: [{ name: "Nieuwsbrief" }],
  body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">✉️ Nieuwsbrief</p><h1>De nieuwsbrief van Wonen in Frankrijk</h1><p class="lead">Franse regels veranderen voortdurend. Wij volgen ze op en sturen je ongeveer één keer per maand wat je moet weten, in gewone taal.</p></div></section>
<section class="block"><div class="wrap">${nieuwsbrief("nieuwsbrief-pagina", { titel: "Schrijf je gratis in" })}</div></section>`,
}));
urls.push("/nieuwsbrief/");

write("privacy/index.html", layout({
  title: "Privacy",
  description: "Welke gegevens Wonen in Frankrijk bewaart, waarom, en hoe je ze laat wissen.",
  canonical: "/privacy/",
  crumbs: [{ name: "Privacy" }],
  body: `<article class="article wrap"><header class="article-head"><p class="eyebrow">Privacy</p><h1>Privacybeleid</h1><p class="lead">Wonen in Frankrijk is een gids van France Midi. We verzamelen zo weinig mogelijk gegevens, en nooit zonder dat je het weet.</p></header><div class="prose narrow">
<h2>Wie is verantwoordelijk?</h2>
<p>France Midi (Koen en Bieke), Cardet, Gard. De wettelijke gegevens staan in de <a href="${FM}/mentions-legales.html">mentions légales</a> van France Midi. Vragen over je gegevens: <a href="mailto:bonjour@francemidi.com">bonjour@francemidi.com</a>.</p>
<h2>Nieuwsbrief</h2>
<ul>
<li><b>Wat:</b> je e-mailadres, je voornaam als je die invult, de pagina waar je je inschreef, het tijdstip en je IP-adres als bewijs van je toestemming.</li>
<li><b>Waarom:</b> om je de nieuwsbrief van Wonen in Frankrijk en France Midi te sturen, met tips en af en toe een aanbod van onze diensten. De rechtsgrond is je <b>toestemming</b>: je vinkt zelf het vakje aan.</li>
<li><b>Waar:</b> bij MailerLite, onze verzenddienst, een bedrijf gevestigd in de Europese Unie. We verkopen of delen je adres met niemand anders.</li>
<li><b>Hoe lang:</b> tot je je uitschrijft. Daarna wissen we je gegevens, behalve wat we wettelijk moeten bewaren als bewijs van je eerdere toestemming.</li>
<li><b>Uitschrijven:</b> met één klik onderaan elke mail, of met een mailtje aan ons.</li>
</ul>
<h2>Je woordenlijst en account</h2>
<p>Woorden die je bewaart zonder account, blijven alleen in je eigen browser. Maak je een account, dan bewaren we je e-mailadres, je woordenlijst en je vooruitgang in het leerpad bij Supabase (servers in de EU), om alles op al je toestellen te tonen. Log je in met Google, dan krijgen we van Google alleen je naam en e-mailadres; Google ziet niet wat je op deze site doet. Een account maakt je <b>niet</b> automatisch ingeschreven op de nieuwsbrief: daarvoor vink je apart een vakje aan.</p>
<h2>Bezoekersstatistieken en cookies</h2>
<p>Deze site plaatst geen advertentiecookies en volgt je niet van site naar site. Onze hosting (Cloudflare) houdt technische logs bij om de site veilig en snel te houden. Om te zien welke pagina's gelezen worden, gebruiken we Cloudflare Web Analytics: dat telt bezoeken zonder cookies, zonder iets op je toestel te bewaren en zonder je IP-adres te gebruiken om je te volgen. We zien alleen totalen (zoals aantal bezoeken per pagina, land en type toestel), nooit wie je bent.</p>
<h2>Je rechten</h2>
<p>Je kan je gegevens altijd inkijken, laten verbeteren of wissen, en je toestemming intrekken. Mail ons op <a href="mailto:bonjour@francemidi.com">bonjour@francemidi.com</a>. Ben je niet tevreden over ons antwoord, dan kan je klacht indienen bij de CNIL (cnil.fr).</p>
</div></article>`,
}));
urls.push("/privacy/");

// Zoekindex + zoekpagina
write("zoek-index.json", JSON.stringify(articles.map((a) => ({ t: a.title, d: a.description, u: `/${a.cat.slug}/${a.slug}/`, c: a.cat.name, k: (a.trefwoorden || []).join(" ") + " " + a.text.replace(/[#*_>\[\]()`-]/g, " ").slice(0, 4000) }))));
write("zoeken/index.html", layout({ title: "Zoeken", description: "Zoek in Wonen in Frankrijk.", canonical: "/zoeken/", crumbs: [{ name: "Zoeken" }], scripts: ["/assets/js/zoeken.js"], body: `<section class="cat-head"><div class="wrap"><h1>Zoeken</h1></div></section><section class="block"><div class="wrap"><div id="zoekresultaten" class="tool-app"></div></div></section>` }));

write("404.html", layout({ title: "Pagina niet gevonden", description: "Deze pagina bestaat niet.", canonical: "/404", body: `<section class="cat-head"><div class="wrap"><h1>Oeps, deze pagina bestaat niet</h1><p class="lead">Probeer de <a href="/">startpagina</a> of de zoekfunctie bovenaan.</p></div></section>` }));

const today = isoDate(new Date());
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${lastmods[u] || today}</lastmod></url>`).join("\n")}\n</urlset>\n`);
write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`Klaar: ${articles.length} artikels, ${urls.length} pagina's in dist/`);

fs.mkdirSync(path.join(ROOT, ".cache"), { recursive: true });
fs.writeFileSync(path.join(ROOT, ".cache/deelkaarten.json"), JSON.stringify(DEELKAARTEN, null, 1));
