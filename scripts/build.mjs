// Bouwt France Midi Café (cafe.francemidi.com, vroeger woneninfrankrijk.fr): van content/ (Markdown) en data/ (JSON) naar dist/.
// Gebruik: npm run build  →  Cloudflare Workers publiceert de map dist/ (zie wrangler.jsonc).
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIST = path.join(ROOT, "dist");
const SITE = "https://cafe.francemidi.com";
// Talen. Elke pagina heeft een Nederlandse sleutel (bv. /gezondheid/mutuelle/): templates linken
// altijd met die sleutel, en bij het wegschrijven wordt elke link naar het pad in de taal van de
// pagina vertaald (/fr/sante/mutuelle/). Bestaat een pagina niet in die taal, dan wordt de link
// gewone tekst. Gedeelde bestanden (assets, data, audio, deelkaarten…) staan bovenaan.
// live = in sitemap, hreflang, taalkiezer en de taalkeuze op /. Een taal die niet live is,
// wordt wel gebouwd (om na te lezen) maar krijgt noindex. Zet ook LIVE in worker/index.js.
import FR from "../i18n/fr.mjs";
import EN from "../i18n/en.mjs";
const TALEN = {
  nl: { live: true, locale: "nl-BE", ogLocale: "nl_BE", taalNaam: "Nederlands" },
  fr: { live: true, ...FR },
  en: { live: true, ...EN },
};
const LIVE = Object.keys(TALEN).filter((t) => TALEN[t].live);
let TAAL = "nl";
let PREFIX = "/" + TAAL;
let T = TALEN.nl;
const GEDEELD = /^\/(assets|og|audio|data|themakaarten|api|stats|sw\.js|manifest(-\w+)?\.webmanifest|offline-lijst\.json|zoek-index(-\w+)?\.json|sitemap\.xml|robots\.txt|llms(-full)?\.txt|404\.html|favicon\.ico|__wif)/;
const FM = "https://francemidi.com";
const STEUN = JSON.parse(fs.readFileSync(new URL("../data/steun.json", import.meta.url), "utf8"));
const steunBoxNL = STEUN.url ? `<div class="box box-steun"><p class="box-title">☕ Steun deze gids</p><p>Alles hier is gratis en zonder reclame. Een kleine bijdrage helpt om dat zo te houden.</p><p><a class="btn btn-rouge" href="/steun/">Trakteer ons op een koffie</a></p></div>` : "";
const steunBox = () => (!STEUN.url ? "" : TAAL === "nl" ? steunBoxNL : T.ui.steunBox);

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
  { href: "/taal/themakaarten/", name: "Themakaarten", icon: "🗂️", text: "Woorden per situatie met tekening, uitspraak en voorbeeldzin. Om af te drukken voor op de koelkast." },
  { href: "/taal/le-la/", name: "Le of la?", icon: "🎯", text: "Oefen het geslacht van Franse woorden met een snelle quiz." },
  { href: "/taal/getallen-en-tijd/", name: "Getallen, klok en telefoon", icon: "🕒", text: "Soixante-dix, quatre-vingts, het uur en telefoonnummers: oefen met je oren." },
  { href: "/taal/kompas/", name: "Frans kompas", icon: "🧭", text: "Nord, sud-ouest, plein sud: de windrichting en de ligging van een huis in het Frans, en een pijl terug naar je auto. Werkt zonder internet." },
];

// Teksten van de taaltools in het Nederlands (andere talen: `leren` in i18n/<taal>.mjs).
const LEREN_NL = {
  naam: "Frans leren",
  tools: TOOLS,
  index: {
    h1: "Frans voor het echte leven",
    lead: 'Een leerpad en vijf tools om het Frans van elke dag onder de knie te krijgen. Woorden die je wilt onthouden, bewaar je met het sterretje in <a href="/mijn-lijst/">je eigen lijst</a>.',
    description: "Woordenboek, praktijkzinnen, werkwoorden en le/la-quiz voor Nederlandstaligen in Frankrijk.",
  },
  band: { eyebrow: "Nieuw · gratis", titel: "Leerpad Frans", tekst: (n) => `${n} korte lessen met woorden, zinnen en een quiz. Begin bij les 1 en volg je vooruitgang.`, knop: "Start het leerpad" },
  lp: {
    titel: "Leerpad Frans",
    kruimel: "Leerpad",
    lead: "Frans voor het leven hier, in korte lessen: eerst aankomen, dan de papieren. Elke les heeft woorden, zinnen, een werkwoord en een quiz. Haal 80% en de les staat op groen.",
    description: "Leer stap voor stap het Frans dat je nodig hebt in Frankrijk: korte lessen met woorden, zinnen, werkwoorden en een quiz. Volg je vooruitgang.",
    nogNiet: "Nog niet begonnen.",
    niveau: "Niveau",
    nietGedaan: "Nog niet gedaan",
    account: '<p class="lp-account" data-lp-account>Je vooruitgang wordt op dit toestel bewaard. <a href="/mijn-lijst/">Log in</a> om hem op al je toestellen te hebben.</p>',
    eyebrow: (n, les) => `🎓 Leerpad · niveau ${n.nr} ${esc(n.titel)} · les ${les}`,
    luister: "Luister",
    woorden: "Woorden",
    zinnen: "Zinnen",
    werkwoord: "Werkwoord",
    meerTijden: 'Meer tijden vind je bij de <a href="/taal/werkwoorden/">werkwoorden</a>.',
    quiz: "Quiz",
    geenJs: "Zet JavaScript aan voor de quiz.",
    stand: "Jouw stand",
    leesOok: "Lees ook",
    tip: "Tip",
    volgende: "Volgende les",
    alle: "Alle lessen",
    overzicht: "Overzicht van het leerpad",
    lesTitel: (l) => `${l.titel} · Leerpad Frans`,
    lesOmschrijving: (l, nr) => `Les ${nr} van niveau ${l.niveau.nr} (${l.niveau.titel}): ${l.doel}`,
  },
};

// ---------- helpers ----------
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// ---------- talen en paden ----------
// Vertaald pad (zonder taalprefix) van een Nederlandse sleutel, bv. fr + /gezondheid/mutuelle/ → /sante/mutuelle/.
const ART_PADEN = {}; // taal → Map(sleutel → pad), gevuld door loadArticles
function vertaalPad(taal, sleutel) {
  if (taal === "nl" || sleutel === "/") return sleutel;
  const L = TALEN[taal];
  if (ART_PADEN[taal]?.has(sleutel)) return ART_PADEN[taal].get(sleutel);
  if (L.paden?.[sleutel]) return L.paden[sleutel];
  for (const [van, naar] of L.padPrefix || []) if (sleutel.startsWith(van)) return naar + sleutel.slice(van.length);
  const m = sleutel.match(/^\/([^/]+)\/(.*)$/);
  if (m && L.cats?.[m[1]]) return `/${L.cats[m[1]].slug}/${m[2]}`;
  return sleutel;
}
const BESTAAT = {}; // taal → Set van sleutels die gebouwd zijn
const isPagina = (u) => !GEDEELD.test(u) && !/^\/(nl|fr|en|de)(\/|$)/.test(u) && !/\.[a-z0-9]{2,5}$/i.test(u.split(/[?#]/)[0]);
// Absoluut pad van een sleutel in een taal (null als die pagina in die taal niet bestaat).
function lokaal(u, taal = TAAL) {
  if (!u.startsWith("/") || u.startsWith("//") || !isPagina(u)) return u;
  const [, p, rest] = u.match(/^([^?#]*)(.*)$/);
  if (taal === "nl") return "/nl" + u;
  if (!BESTAAT[taal]?.has(p)) return null;
  return "/" + taal + vertaalPad(taal, p) + rest;
}
const canon = (sleutel) => "/" + TAAL + vertaalPad(TAAL, sleutel);

// Pagina's worden eerst verzameld en pas op het einde weggeschreven, zodat links en hreflang
// weten welke pagina's in welke taal bestaan.
const UIT = [];
const write = (rel, html) => {
  const isHtml = rel.endsWith(".html");
  if (isHtml && rel !== "404.html") {
    const sleutel = "/" + rel.replace(/index\.html$/, "");
    (BESTAAT[TAAL] ??= new Set()).add(sleutel);
    UIT.push({ taal: TAAL, sleutel, html });
    return;
  }
  const file = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, isHtml ? externeLinks(linksLokaal(html.replace("<!--ALT-->\n", "").replace("<!--TAALKIEZER-->", ""), "nl")) : html);
};
// Interne links (href, src, action) naar pagina's krijgen hun taalpad; gedeelde bestanden niet.
// Een link naar een pagina die in deze taal niet bestaat, wordt gewone tekst.
function linksLokaal(html, taal) {
  if (taal !== "nl") {
    html = html.replace(/<a\s([^>]*?)href="(\/[^"]*)"([^>]*)>([\s\S]*?)<\/a>/g, (m, voor, url, na, tekst) => (isPagina(url) && lokaal(url, taal) === null ? tekst : m));
  }
  return html.replace(/\b(href|src|action)="(\/[^"]*)"/g, (m, attr, url) => `${attr}="${lokaal(url, taal) ?? url}"`);
}
// hreflang en taalkiezer: alle live talen waarin deze pagina bestaat.
function talenVan(sleutel, taal) {
  return Object.keys(TALEN).filter((t) => (TALEN[t].live || t === taal) && BESTAAT[t]?.has(sleutel));
}
// x-default (voor alle andere talen): de Engelse versie van dezelfde pagina, anders de eerste live taal.
// Nooit "/": die stuurt door per browsertaal, en Google koos ze daardoor boven /nl/ en /en/ (23/12/2026).
const xDefault = (talen) => (talen.includes("en") ? "en" : talen[0]);
function afwerken({ taal, sleutel, html }) {
  const talen = talenVan(sleutel, taal);
  const url = (t) => `${SITE}/${t}${vertaalPad(t, sleutel)}`;
  const live = talen.filter((t) => TALEN[t].live);
  const alt = TALEN[taal].live && talen.length > 1
    ? live.map((t) => `<link rel="alternate" hreflang="${t}" href="${url(t)}">`).join("\n") + `\n<link rel="alternate" hreflang="x-default" href="${url(xDefault(live))}">\n`
    : "";
  const kiezer = talen.length > 1
    ? `<nav class="talen" aria-label="${taal === "nl" ? "Taal" : TALEN[taal].ui.taal}">${talen.map((t) => (t === taal ? `<span aria-current="true" lang="${t}" title="${TALEN[t].taalNaam}">${t.toUpperCase()}</span>` : `<a href="${url(t).slice(SITE.length)}" hreflang="${t}" lang="${t}" title="${TALEN[t].taalNaam}" data-taal="${t}">${t.toUpperCase()}</a>`)).join("")}</nav>`
    : "";
  html = html.replace("<!--ALT-->\n", alt).replace("<!--TAALKIEZER-->", kiezer);
  if (!TALEN[taal].live) html = html.replace("<head>", '<head><meta name="robots" content="noindex">');
  // Franse typografie: vaste spatie voor : ; ? ! » en na «, alleen in tekst (niet in tags).
  if (taal === "fr") html = html.replace(/>([^<]+)</g, (m, t) => ">" + t.replace(/ ([:;?!»])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/(\d) (?=\d{3}\b)/g, "$1\u00a0") + "<");
  const file = path.join(DIST, taal, vertaalPad(taal, sleutel), "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, externeLinks(linksLokaal(html, taal)));
}
// Links naar andere sites (France Midi, officiële bronnen…) openen in een nieuw venster.
function externeLinks(html) {
  return html.replace(/<a\s([^>]*?)href="(https?:\/\/[^"]+)"([^>]*)>/g, (m, voor, url, na) => {
    if (/^https?:\/\/((www\.)?woneninfrankrijk\.fr|cafe\.francemidi\.com)(\/|$)/.test(url) || /\btarget=/.test(voor + na)) return m;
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
const fmtDate = (d) => new Date(d).toLocaleDateString(T.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
const isoDate = (d) => new Date(d).toISOString().slice(0, 10);
const readJSON = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, "data", f), "utf8"));

// ---------- layout ----------
// Deelkaarten (og:image): per pagina static/og/<pad>.png, gemaakt met scripts/deelkaarten.mjs.
// Ontbreekt er een (bv. nieuw artikel), dan valt de pagina terug op de algemene kaart.
const DEELKAARTEN = [];
function ogBeeld(canonical, title, description, crumbs) {
  // Nederlands: static/og/<pad>.png; andere talen: static/og/<taal>/<vertaald pad>.png
  const pad = TAAL === "nl" ? canonical : `/${TAAL}${canonical === "/" ? "/algemeen/" : vertaalPad(TAAL, canonical)}`;
  const naam = pad === "/" ? "algemeen" : pad.replace(/^\/|\/$/g, "") || "algemeen";
  const algemeen = TAAL === "nl" ? "algemeen" : `${TAAL}/algemeen`;
  // links = terracotta kolom (categorie), title = grote titel rechts
  const kaart = canonical === "/"
    ? (TAAL === "nl" ? { cat: "France Midi Café", title: "Leven in Frankrijk, helder uitgelegd" } : T.kaartHome)
    : crumbs.length > 1 ? { cat: crumbs[0].name, title } : { cat: title, title: description };
  if (!canonical.startsWith("/404")) DEELKAARTEN.push({ file: `${naam}.png`, ...kaart, ...(TAAL === "nl" ? {} : { slogan: T.sloganKaart }) });
  const bestaat = fs.existsSync(path.join(ROOT, "static/og", `${naam}.png`));
  const algBestaat = fs.existsSync(path.join(ROOT, "static/og", `${algemeen}.png`));
  return `/og/${bestaat ? naam : algBestaat ? algemeen : "algemeen"}.png`;
}

// Voettekst voor andere talen dan Nederlands (geen taaltools, nieuwsbrief en community).
function voetAnders() {
  const U = T.ui;
  return `<footer class="foot">
  <div class="wrap foot-grid">
    <div>
      <a class="foot-fm" href="https://francemidi.com" title="francemidi.com"><img class="foot-logo" src="/assets/img/logo-wit.svg" alt="France Midi" width="168" height="40"></a>
      <p>${U.footTekst}</p>
      <p class="foot-note">${U.footNoot}</p>
    </div>
    <div>
      <p class="foot-title">${U.onderwerpen}</p>
      <ul>${CATEGORIES.filter((c) => VERTAALD[TAAL].some((a) => a.cat.slug === c.slug)).map((c) => `<li><a href="/${c.slug}/">${catNaam(c)}</a></li>`).join("")}</ul>
    </div>${T.leren ? `
    <div>
      <p class="foot-title">${T.leren.naam}</p>
      <ul>${T.leren.tools.map((t) => `<li><a href="${t.href}">${t.name}</a></li>`).join("")}</ul>
    </div>` : ""}
    <div>
      <p class="foot-title">France Midi</p>
      <ul>
        ${U.footFM.map(([u, t]) => `<li><a href="${u}">${t}</a></li>`).join("")}${STEUN.url ? `
        <li><a href="/steun/">${U.steunGids}</a></li>` : ""}
      </ul>
    </div>
  </div>
  <div class="wrap foot-legal"><span>© ${new Date().getFullYear()} France Midi</span> <a href="/app/">${U.appOffline}</a> ${STEUN.url ? `<a href="/steun/">${U.steunGids}</a> ` : ""}<a href="/over/">${U.overGids}</a> <a href="/privacy/">${U.privacy}</a> <a href="${FM}/mentions-legales.html">Mentions légales</a></div>
</footer>`;
}
const catNaam = (c) => (TAAL === "nl" ? c.name : T.cats[c.slug].name);
const catIntro = (c) => (TAAL === "nl" ? c.intro : T.cats[c.slug].intro);

function layout({ title, description, canonical, body, scripts = [], crumbs = [], jsonld = null }) {
  // Gestructureerde gegevens (schema.org) voor zoekmachines en AI-agents: WebSite op de startpagina,
  // Article + BreadcrumbList op artikels (meegegeven via jsonld).
  const ld = [];
  if (canonical === "/") ld.push({ "@context": "https://schema.org", "@type": "WebSite", name: "France Midi Café", url: `${SITE}/${TAAL}/`, inLanguage: T.locale || "nl-BE", description, publisher: { "@type": "Organization", name: "France Midi", url: FM } });
  if (jsonld) ld.push(...[].concat(jsonld));
  const ldHtml = ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`).join("\n");
  const ogImg = ogBeeld(canonical, title, description, crumbs);
  const nl = TAAL === "nl", U = T.ui || {};
  const fullTitle = title ? `${title} · France Midi Café` : nl ? "Leven in Frankrijk, helder uitgelegd | France Midi Café" : T.titelHome;
  const crumbHtml = crumbs.length
    ? `<nav class="crumbs wrap" aria-label="${nl ? "Kruimelpad" : U.kruimel}"><a href="/">${nl ? "Home" : U.home}</a>${crumbs.map((c) => (c.href ? ` <span aria-hidden="true">›</span> <a href="${c.href}">${esc(c.name)}</a>` : ` <span aria-hidden="true">›</span> <span>${esc(c.name)}</span>`)).join("")}</nav>`
    : "";
  return `<!doctype html>
<html lang="${TAAL}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${canon(canonical)}">
<!--ALT-->
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/img/icon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<meta name="theme-color" content="#0b1934">
<link rel="manifest" href="/manifest${nl ? "" : "-" + TAAL}.webmanifest">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="FM Café">
<link rel="stylesheet" href="/assets/site.css?v=${BUILD_ID}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="France Midi Café">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${canon(canonical)}">
<meta property="og:locale" content="${T.ogLocale}">
<meta property="og:image" content="${SITE}${ogImg}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title || "France Midi Café")}">
<meta name="twitter:card" content="summary_large_image">
${ldHtml}
</head>
<body>
<div class="tricolore" aria-hidden="true"></div>
<a class="skip" href="#inhoud">${nl ? "Naar de inhoud" : U.naarInhoud}</a>
<header class="nav">
  <div class="wrap">
    <a class="logo" href="/" title="${nl ? "Naar de startpagina van France Midi Café" : U.logoTitel}"><img src="/assets/img/logo-cafe.svg" alt="France Midi Café" width="613" height="96"></a>
    ${nl ? `<nav class="links" aria-label="Hoofdmenu">
      <a href="/#onderwerpen">Onderwerpen</a>
      <a href="/taal/">Frans leren</a>
      <a href="/sos/" class="nav-sos" title="Noodnummers en Waar ben ik?">SOS</a>
      <a href="/mijn-lijst/" class="nav-account" data-account-link title="Inloggen om je bewaarde woorden op al je toestellen te zien"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="sr">Inloggen</span></a>
    </nav>
    <a class="nav-zoek" href="/zoeken/" title="Zoeken in de gids"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="sr">Zoeken</span></a>${STEUN.url ? `
    <a class="nav-steun" href="/steun/" title="France Midi Café is gratis. Steun de gids met een koffie.">☕ Steun</a>` : ""}` : `<nav class="links" aria-label="${U.hoofdmenu}">
      <a href="/#onderwerpen">${U.onderwerpen}</a>${T.leren ? `
      <a href="/taal/">${T.leren.naam}</a>` : ""}
      <a href="/sos/" class="nav-sos" title="${U.sosTitel}">SOS</a>
    </nav>
    <a class="nav-zoek" href="/zoeken/" title="${U.zoeken}"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="sr">${U.zoeken}</span></a>${STEUN.url ? `
    <a class="nav-steun" href="/steun/" title="${U.steunTitel}">${U.steunKnop}</a>` : ""}`}<!--TAALKIEZER-->
  </div>
</header>
${crumbHtml}
<main id="inhoud">
${body}
</main>
${nl ? `<footer class="foot">
  <div class="wrap foot-grid">
    <div>
      <a class="foot-fm" href="https://francemidi.com" title="Naar francemidi.com"><img class="foot-logo" src="/assets/img/logo-wit.svg" alt="France Midi" width="168" height="40"></a>
      <p>Praktische uitleg in het Nederlands over het leven in Frankrijk, geschreven door Koenraad en Bieke, een Vlaams koppel dat sinds 2016 in de Gard woont.</p>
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
        <li><a href="${FM}/blog/">Nieuws op de blog</a></li>${STEUN.url ? `
        <li><a href="/steun/">☕ Steun deze gids</a></li>` : ""}
      </ul>
    </div>
  </div>
  <div class="wrap foot-legal"><span>© ${new Date().getFullYear()} France Midi</span> <a href="/app/">📲 App &amp; offline</a> <a href="/community/">💡 Community</a> ${STEUN.url ? `<a href="/steun/">☕ Steun deze gids</a> ` : ""}<a href="/over/">Over deze gids</a> <a href="/nieuwsbrief/">Nieuwsbrief</a> <a href="/privacy/">Privacy</a> <a href="${FM}/mentions-legales.html">Mentions légales</a></div>
</footer>` : voetAnders()}
${nl ? `<script src="/assets/js/config.js?v=${BUILD_ID}"></script>
<script type="module" src="/assets/js/account.js?v=${BUILD_ID}"></script>
<script type="module" src="/assets/js/nieuwsbrief.js?v=${BUILD_ID}"></script>` : `<script>window.WIF_T=${JSON.stringify(T.js).replace(/</g, "\\u003c")}</script>`}
<script src="/assets/js/app.js?v=${BUILD_ID}" defer></script>
${scripts.map((s) => `<script type="module" src="${s}?v=${BUILD_ID}"></script>`).join("\n")}
<script>try{if(!localStorage.getItem("wif_nocount"))navigator.sendBeacon("/api/v",JSON.stringify({h:location.hostname,p:location.pathname}))}catch(e){}</script>
</body>
</html>`;
}

const BUILD_ID = Date.now().toString(36);

// ---------- content ----------
// Nederlands: content/<categorie>/<slug>.md. Vertalingen: vertaling/<taal>/<categorie>/<zelfde bestandsnaam>.md,
// met in de frontmatter `slug:` voor het vertaalde adres (categorienamen komen uit i18n/<taal>.mjs).
function loadArticles(taal = "nl") {
  const out = [];
  ART_PADEN[taal] = new Map();
  for (const cat of CATEGORIES) {
    const dir = taal === "nl" ? path.join(ROOT, "content", cat.slug) : path.join(ROOT, "vertaling", taal, cat.slug);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".md"))) {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      for (const k of ["title", "description", "gecontroleerd", "bronnen"]) {
        if (!data[k]) throw new Error(`${cat.slug}/${f}: frontmatter mist '${k}'`);
      }
      // YAML leest "Tekst: meer tekst" als object en "112" als getal; maak er altijd tekst van.
      const asText = (x) => (x && typeof x === "object" ? Object.entries(x).map(([k, v]) => `${k}: ${v}`).join(", ") : String(x));
      for (const k of ["kort", "trefwoorden"]) if (Array.isArray(data[k])) data[k] = data[k].map(asText);
      const slug = f.replace(/\.md$/, "");
      if (taal !== "nl") {
        if (!fs.existsSync(path.join(ROOT, "content", cat.slug, f))) throw new Error(`vertaling/${taal}/${cat.slug}/${f}: geen Nederlands origineel met die naam`);
        ART_PADEN[taal].set(`/${cat.slug}/${slug}/`, `/${TALEN[taal].cats[cat.slug].slug}/${data.slug || slug}/`);
      }
      out.push({ ...data, cat, slug, html: marked.parse(content), text: content });
    }
  }
  return out.sort((a, b) => (a.volgorde ?? 99) - (b.volgorde ?? 99) || a.title.localeCompare(b.title, taal));
}

// Nieuwsbriefblok (MailerLite via /api/nieuwsbrief). Toestemmingsvakje nooit vooraf aangevinkt.
function nieuwsbrief(bron, { titel = "Blijf op de hoogte", tekst = "Ongeveer één keer per maand: nieuwe gidsen, Franse regels die veranderen en praktische tips van Koenraad en Bieke uit de Gard. Af en toe ook een aanbod van France Midi." } = {}) {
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
    <label class="nb-ok"><input type="checkbox" name="toestemming" required><span>Ja, stuur me de nieuwsbrief van France Midi, met tips en af en toe een aanbod. Uitschrijven kan met één klik onderaan elke mail. Lees ons <a href="/privacy/">privacybeleid</a>.</span></label>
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
    <p class="eyebrow"><a href="/${a.cat.slug}/">${a.cat.icon} ${catNaam(a.cat)}</a></p>
    <h1>${esc(a.title)}</h1>
    <p class="lead">${esc(a.description)}</p>
    <p class="checked">${TAAL === "nl" ? "✓ Gecontroleerd bij de officiële bronnen op" : T.ui.gecontroleerdOp} <time datetime="${isoDate(a.gecontroleerd)}">${fmtDate(a.gecontroleerd)}</time></p>
  </header>
  <div class="article-grid">
    <div class="prose">${a.html}</div>
    <aside class="side">
      ${a.kort ? `<div class="box box-kort"><p class="box-title">${TAAL === "nl" ? "In het kort" : T.ui.inHetKort}</p><ul>${a.kort.map((k) => `<li>${esc(k)}</li>`).join("")}</ul></div>` : ""}
      ${fm ? `<div class="box box-fm"><p class="box-title">${TAAL === "nl" ? "Verder lezen op France Midi" : T.ui.verderFM}</p><ul>${fm}</ul></div>` : ""}
      <div class="box"><p class="box-title">${TAAL === "nl" ? "Officiële bronnen" : T.ui.bronnen}</p><ul class="bronnen">${bronnen}</ul></div>
      ${more ? `<div class="box"><p class="box-title">${TAAL === "nl" ? `Meer over ${a.cat.name.toLowerCase()}` : T.ui.meerOver(catNaam(a.cat))}</p><ul>${more}</ul></div>` : ""}
      ${steunBox()}
    </aside>
  </div>
</article>
${STEUN.url ? `<div class="wrap">${TAAL === "nl" ? `<p class="steun-balk">☕ <b>Had je iets aan dit artikel?</b> France Midi Café is gratis en zonder reclame. <a href="/steun/">Trakteer ons op een koffie</a></p>` : T.ui.steunBalk}</div>` : ""}
${TAAL === "nl" ? `<div class="wrap">${nieuwsbrief("artikel:" + a.cat.slug + "/" + a.slug)}</div>` : ""}`;
  return layout({
    title: a.title,
    description: a.description,
    canonical: `/${a.cat.slug}/${a.slug}/`,
    body,
    crumbs: [{ name: catNaam(a.cat), href: `/${a.cat.slug}/` }, { name: a.title }],
    jsonld: [
      { "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.description, inLanguage: T.locale || "nl-BE", dateModified: isoDate(a.gecontroleerd), url: SITE + canon(`/${a.cat.slug}/${a.slug}/`), mainEntityOfPage: SITE + canon(`/${a.cat.slug}/${a.slug}/`), author: { "@type": "Organization", name: "France Midi", url: FM }, publisher: { "@type": "Organization", name: "France Midi", url: FM, logo: { "@type": "ImageObject", url: `${SITE}/assets/img/icon-512.png` } }, isBasedOn: (a.bronnen || []).map((b) => b.url).filter(Boolean) },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "France Midi Café", item: `${SITE}/${TAAL}/` },
        { "@type": "ListItem", position: 2, name: catNaam(a.cat), item: SITE + canon(`/${a.cat.slug}/`) },
        { "@type": "ListItem", position: 3, name: a.title, item: SITE + canon(`/${a.cat.slug}/${a.slug}/`) },
      ] },
    ],
  });
}

function categoryPage(cat, items) {
  const body = `
<section class="cat-head"><div class="wrap">
  <p class="eyebrow">${cat.icon} ${TAAL === "nl" ? "Onderwerp" : T.ui.onderwerp}</p>
  <h1>${catNaam(cat)}</h1>
  <p class="lead">${esc(catIntro(cat))}</p>
</div></section>
${cat.slug === "sos" ? sosCard() : ""}
<section class="block"><div class="wrap">
  <div class="cards">
    ${items.map((a) => `<a class="card" href="/${cat.slug}/${a.slug}/"><h2>${esc(a.title)}</h2><p>${esc(a.description)}</p><span class="card-meta">${TAAL === "nl" ? "Gecontroleerd" : T.ui.gecontroleerd} ${fmtDate(a.gecontroleerd)}</span></a>`).join("")}
  </div>
</div></section>`;
  return layout({ title: catNaam(cat), description: catIntro(cat), canonical: `/${cat.slug}/`, body, crumbs: [{ name: catNaam(cat) }] });
}

function sosCard() {
  const n = readJSON("noodnummers.json");
  const nl = TAAL === "nl";
  return `<section class="sos-band"><div class="wrap">
  <p class="eyebrow" style="color:#fff">${nl ? "Bij nood: bel meteen" : T.ui.sosNood}</p>
  <div class="sos-grid">${n.nood.map((x) => `<a class="sos-num" href="tel:${x.nummer.replace(/\s/g, "")}"><b>${x.nummer}</b><span>${esc(nl ? x.wat : T.nood[x.nummer])}</span></a>`).join("")}</div>
  <a class="sos-waar" href="/sos/waar-ben-ik/"><span aria-hidden="true">📍</span>${nl ? `<span><b>Waar ben ik?</b> Toon je gps-positie en adres, en laat ze in het Frans voorlezen. Werkt ook zonder internet.</span>` : T.ui.sosWaar}</a>
  <p class="sos-tip">${nl ? `Zeg eerst rustig: <em>« Je m'appelle …, j'habite à … »</em>, dan wat er gebeurd is. Vind je de woorden niet: bel 112, daar spreken ze vaak ook Engels.` : T.ui.sosTip}</p>
</div></section>`;
}

function homePage(articles) {
  const byCat = (slug) => articles.filter((a) => a.cat.slug === slug);
  const body = `
<section class="hero"><div class="wrap hero-grid">
  <div>
    <p class="eyebrow" style="color:#ff9ea2">Wegwijs in Frankrijk · in het Nederlands</p>
    <h1>Het Franse dagelijkse leven, <em>helder uitgelegd.</em></h1>
    <p class="lead">Van je carte Vitale tot de borg van je huurhuis en de juiste zin aan het loket van de mairie. Geschreven door Koenraad en Bieke, Vlamingen in de Gard sinds 2016, en altijd nagekeken bij de officiële Franse bronnen.</p>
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
    <a href="/app/">📲 Gratis app, werkt ook offline</a>
    <a href="/community/">💡 Community: stel voor, stem mee</a>
    ${STEUN.url ? `<a href="/steun/">☕ Steun deze gratis gids</a>` : ""}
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

<section class="block"><div class="wrap cm-band">
  <div><p class="eyebrow">💡 Community</p><h2>Wat mist er nog?</h2><p>Een themakaart voor bij de garage, woorden voor de moestuin, een onderwerp dat je nergens uitgelegd vindt? Doe een voorstel en stem op dat van anderen. Wij kiezen wat we uitwerken, en jij verdient punten.</p></div>
  <p><a class="btn btn-rouge" href="/community/">Stel voor en stem mee</a></p>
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
  return layout({ title: "", description: "Wegwijs in Frankrijk. Papieren, gezondheid, je huis en Frans leren: praktische uitleg, nagekeken bij de officiële bronnen, en een community voor al je vragen.", canonical: "/", body });
}

// ---------- taal ----------
// S = teksten van de taaltools per taal (LEREN_NL hieronder, of `leren` in i18n/<taal>.mjs).
function taalIndex(S = LEREN_NL, LP = LEERPAD) {
  const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow">💬 ${S.naam}</p><h1>${S.index.h1}</h1><p class="lead">${S.index.lead}</p></div></section>
<section class="block"><div class="wrap">${leerpadBand(LP, S)}<div class="tools">${S.tools.map((t) => `<a class="tool" href="${t.href}"><span class="cat-icon" aria-hidden="true">${t.icon}</span><h3>${t.name}</h3><p>${t.text}</p></a>`).join("")}</div></div></section>`;
  return layout({ title: S.naam, description: S.index.description, canonical: "/taal/", body, crumbs: [{ name: S.naam }] });
}

function toolPage({ slug, title, description, intro, mount, script }, S = LEREN_NL) {
  const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow"><a href="/taal/">💬 ${S.naam}</a></p><h1>${title}</h1><p class="lead">${intro}</p></div></section>
<section class="block"><div class="wrap">${mount}</div></section>`;
  return layout({ title, description, canonical: `/taal/${slug}/`, body, scripts: [script], crumbs: [{ name: S.naam, href: "/taal/" }, { name: title }] });
}

// ---------- build ----------
fs.rmSync(DIST, { recursive: true, force: true });
copyDir(path.join(ROOT, "static"), DIST);
fs.mkdirSync(path.join(DIST, "data"), { recursive: true });
copyDir(path.join(ROOT, "data"), path.join(DIST, "data")); // ook data/<taal>/ voor de taaltools in andere talen

const articles = loadArticles();
const VERTAALD = {};
for (const t of Object.keys(TALEN)) if (t !== "nl") VERTAALD[t] = loadArticles(t);
const urls = ["/", "/taal/", "/over/", "/mijn-lijst/"];
const URLS = { nl: urls };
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


// ---------- Frans kompas (offline: sensor + gps, niets wordt verstuurd) ----------
const KOMPAS_WOORDEN = [
  ["le nord", "het noorden"], ["le sud", "het zuiden"], ["l'est", "het oosten"], ["l'ouest", "het westen"],
  ["plein sud", "pal op het zuiden"], ["l'exposition", "de ligging (naar de zon)"], ["la boussole", "het kompas"], ["ensoleillé", "zonnig"],
  ["l'adret", "de zonnige berghelling (naar het zuiden)"], ["l'ubac", "de schaduwhelling (naar het noorden)"], ["le soleil levant", "de opkomende zon (oosten)"], ["le soleil couchant", "de ondergaande zon (westen)"],
];
const KOMPAS_ZINNEN = [
  ["Quelle est l'exposition du jardin ?", "Naar welke kant ligt de tuin?"],
  ["La terrasse est orientée sud-ouest.", "Het terras ligt op het zuidwesten."],
  ["La maison est exposée plein sud.", "Het huis ligt pal op het zuiden."],
  ["Le jardin est à l'ombre l'après-midi ?", "Ligt de tuin 's middags in de schaduw?"],
  ["Je suis garé au nord du village.", "Ik sta geparkeerd aan de noordkant van het dorp."],
];
write("taal/kompas/index.html", layout({
  title: "Frans kompas: windrichting en ligging in het Frans",
  description: "Kompas op je gsm dat de windrichting in het Frans toont en voorleest (nord, sud-ouest, plein sud), de ligging van een huis of tuin bepaalt en je terugwijst naar je auto. Werkt zonder internet.",
  canonical: "/taal/kompas/",
  crumbs: [{ name: "Frans leren", href: "/taal/" }, { name: "Frans kompas" }],
  scripts: ["/assets/js/kompas.js"],
  body: `<section class="cat-head"><div class="wrap"><p class="eyebrow"><a href="/taal/">💬 Frans leren</a></p><h1>🧭 Frans kompas</h1><p class="lead">Bij een huisbezoek, een wandeling of aan de telefoon met de bezorger: zie en hoor de windrichting in het Frans, bepaal de ligging van een gevel of tuin, en vind je auto terug. Werkt zonder internet.</p></div></section>
<section class="block"><div class="wrap" id="kompas">
  <p><button class="btn btn-rouge btn-groot" type="button" data-start>🧭 Start het kompas</button></p>
  <div class="kp" data-kompas hidden>
    <div class="kp-modus" role="group" aria-label="Wat wil je weten?"><button class="chip" type="button" data-modus="kijk" aria-pressed="true">Waar kijk ik naartoe?</button><button class="chip" type="button" data-modus="ligging" aria-pressed="false">Ligging van een gevel of tuin</button></div>
    <div class="kp-wijzer">
      <div class="kp-roos" data-roos aria-hidden="true"><span class="kp-n">N</span><span class="kp-e">E</span><span class="kp-s">S</span><span class="kp-o">O</span></div>
      <div class="kp-naald" aria-hidden="true"></div>
      <div class="kp-pijl" data-pijl hidden aria-hidden="true">⬆</div>
    </div>
    <p class="kp-fr" lang="fr" data-fr aria-live="polite">…</p>
    <p class="kp-nl"><span data-nl></span> · <span data-graden></span></p>
    <p class="kp-zin"><b lang="fr" data-zin></b> <button class="btn btn-line btn-small" type="button" data-spreek>🔊 Lees voor</button></p>
    <p class="wbi-melding" data-melding aria-live="polite"></p>
    <div class="kp-terug wbi-blok">
      <p class="box-title">Terug naar je auto of je huis</p>
      <p>Bewaar de plek waar je nu staat. Daarna wijst de groene pijl op het kompas de weg terug, met de afstand in vogelvlucht.</p>
      <p class="kp-rij"><select data-doel aria-label="Welke plek"><option value="auto">Mijn auto</option><option value="huis">Mijn huis of gîte</option><option value="plek">Andere plek</option></select> <button class="btn btn-line btn-small" type="button" data-bewaar>📍 Bewaar deze plek</button></p>
      <p class="kp-afstand"><b data-afstand></b></p>
      <p class="wbi-klein" data-bewaard></p>
    </div>
  </div>
  <div class="box box-kort wbi-tips"><p class="box-title">Zo gebruik je het</p><ul>
    <li><b>Richting:</b> hou je gsm plat voor je en kijk over de bovenkant. Bovenaan staat de richting in het Frans.</li>
    <li><b>Ligging (exposition):</b> ga met je rug tegen de gevel of aan de rand van het terras staan en kijk naar buiten. Een huis <i lang="fr">exposé plein sud</i> krijgt de hele dag zon, ook in de winter; een gevel op het westen krijgt in de zomer de hete namiddagzon.</li>
    <li>Blijf weg van metaal, auto's en magneten (een gsm-hoesje met magneet stoort het kompas). Draai bij twijfel een paar keer een acht met je gsm.</li>
    <li>Je positie blijft op je toestel. Er wordt niets doorgestuurd of bewaard op onze server.</li>
  </ul></div>
  <h2 class="wbi-h2">De woorden</h2>
  <ul class="wbi-zinnen kp-woorden">${KOMPAS_WOORDEN.map(([fr, nl]) => `<li><button class="icon-btn" type="button" data-say="${esc(fr)}" aria-label="Lees voor">🔊</button><span><b lang="fr">${esc(fr)}</b><br><span class="lp-nl">${esc(nl)}</span></span></li>`).join("")}</ul>
  <h2 class="wbi-h2">Handige zinnen</h2>
  <ul class="wbi-zinnen">${KOMPAS_ZINNEN.map(([fr, nl]) => `<li><button class="icon-btn" type="button" data-say="${esc(fr)}" aria-label="Lees voor">🔊</button><span><b lang="fr">${esc(fr)}</b><br><span class="lp-nl">${esc(nl)}</span></span></li>`).join("")}</ul>
  <p>Weet je niet waar je bent in een noodgeval? Gebruik dan <a href="/sos/waar-ben-ik/">Waar ben ik?</a>: dat toont je adres en gps-coördinaten en leest ze in het Frans voor.</p>
</div></section>`,
}));
urls.push("/taal/kompas/");

function leerpadBand(LP = LEERPAD, S = LEREN_NL) {
  const lessen = LP.reduce((n, v) => n + v.lessen.length, 0);
  return `<a class="lp-band" href="/taal/leerpad/"><span class="lp-band-icon" aria-hidden="true">🎓</span><span class="lp-band-tekst"><span class="eyebrow">${S.band.eyebrow}</span><b>${S.band.titel}</b><span>${S.band.tekst(lessen)}</span></span><span class="btn btn-rouge">${S.band.knop}</span></a>`;
}

// ---------- themakaarten ----------
const THEMAKAARTEN = readJSON("themakaarten.json");
const WINKELS = readJSON("winkels.json");
// Winkellink: zoekpagina, eventueel verpakt in partnertracking (zie data/winkels.json).
const winkelLink = (id, q) => {
  const w = WINKELS.winkels[id];
  const url = w.zoek.replace("{q}", encodeURIComponent(q));
  if (!w.partner) return url;
  return w.partner.includes("{url}") ? w.partner.replace("{url}", encodeURIComponent(url)) : url + (url.includes("?") ? "&" : "?") + w.partner;
};
const winkelBlok = (t) => {
  const ids = (t.winkels || []).filter((id) => WINKELS.winkels[id]);
  if (!ids.length) return "";
  const partner = ids.some((id) => WINKELS.winkels[id].partner);
  return `<div class="tk-winkels"><p class="eyebrow">Zelf kopen</p><h2>Dit vind je bij</h2><div class="tk-acties">${ids.map((id) => `<a class="btn btn-line btn-small" href="${esc(winkelLink(id, t.zoek || t.fr))}" target="_blank" rel="${partner && WINKELS.winkels[id].partner ? "sponsored noopener" : "noopener"}">${esc(WINKELS.winkels[id].naam)} ↗</a>`).join("")}</div>${partner ? `<p class="tk-melding">${esc(WINKELS.melding)}</p>` : ""}</div>`;
};
const lidwoord = (w) => w.lw ?? (/^[aeiouhéèêâîôû]/i.test(w.fr) ? "l'" : w.g === "m" ? "le " : "la ");
{
  const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow"><a href="/taal/">💬 Frans leren</a></p><h1>Themakaarten</h1><p class="lead">Per situatie de woorden die je nodig hebt, met een tekening, le of la in kleur, een voorbeeldzin en de uitspraak. Bewaar ze op je gsm of druk ze af voor op de koelkast.</p></div></section>
<section class="block"><div class="wrap"><div class="tk-overzicht">${THEMAKAARTEN.map((t) => `<a class="tk-tegel" href="/taal/themakaarten/${t.id}/"><img src="/themakaarten/${t.id}/${t.woorden[0].beeld}.webp" alt="" width="96" height="96" loading="lazy"><span><b>${esc(t.titel)}</b><small lang="fr">${esc(t.fr)}</small><small>${t.woorden.length} woorden</small></span></a>`).join("")}</div></div></section>`;
  write("taal/themakaarten/index.html", layout({ title: "Themakaarten Frans", description: "Franse woordkaarten per situatie, met tekening, le of la, voorbeeldzin en uitspraak. Om op je gsm te bewaren of af te drukken.", canonical: "/taal/themakaarten/", body, crumbs: [{ name: "Frans leren", href: "/taal/" }, { name: "Themakaarten" }] }));
  urls.push("/taal/themakaarten/");
}
THEMAKAARTEN.forEach((t, idx) => {
  const vorige = THEMAKAARTEN[idx - 1], volgende = THEMAKAARTEN[idx + 1];
  const deel = encodeURIComponent(`Handig als je in Frankrijk woont: de Franse themakaart "${t.titel}" met tekeningen en uitspraak ${SITE}${PREFIX}/taal/themakaarten/${t.id}/`);
  const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow"><a href="/taal/themakaarten/">🗂️ Themakaarten</a></p><h1>${t.icoon} ${esc(t.titel)}</h1><p class="lead">${esc(t.intro)}</p>
<div class="tk-nav">${vorige ? `<a class="btn btn-line btn-small" href="/taal/themakaarten/${vorige.id}/">← ${esc(vorige.titel)}</a>` : ""}<a class="btn btn-line btn-small" href="/taal/themakaarten/">Alle kaarten</a>${volgende ? `<a class="btn btn-line btn-small" href="/taal/themakaarten/${volgende.id}/">${esc(volgende.titel)} →</a>` : ""}<button class="btn btn-rouge btn-small" type="button" data-overhoor>🎯 Snel overhoren</button></div></div></section>
<section class="block"><div class="wrap" id="themakaart" data-id="${t.id}">
  <div class="tk-quiz" data-quiz hidden></div>
  <p class="tk-printtitel"><b>${esc(t.titel)}</b> · <i lang="fr">${esc(t.fr)}</i> · le = blauw, la = rood · cafe.francemidi.com</p>
  <div class="tk-kaarten${t.woorden.length > 12 ? " tk-16" : ""}">${t.woorden.map((w) => `
    <article class="tk-kaart">
      <div class="tk-knoppen"><button class="icon-btn" type="button" data-bewaar="${esc(JSON.stringify({ fr: w.fr, nl: w.nl, g: w.g }))}" aria-pressed="false" aria-label="Bewaar ${esc(w.fr)} in Mijn woorden">☆</button><button class="icon-btn" type="button" data-say="${esc(lidwoord(w) + w.fr)}" aria-label="Luister">🔊</button></div>
      <img src="/themakaarten/${t.id}/${w.beeld}.webp" alt="${esc(w.nl)}" width="240" height="240" loading="lazy">
      <h2 lang="fr"><span class="tk-lw tk-${w.g}">${esc(lidwoord(w).trim())}</span>${lidwoord(w).endsWith("'") ? "" : " "}${esc(w.fr)}</h2>
      <p class="tk-nl">${esc(w.nl)}</p>
      <p class="tk-ex"><button class="tk-luister" type="button" data-say="${esc(w.ex)}" aria-label="Luister naar de zin">🔊</button> <b lang="fr">${esc(w.ex)}</b><br><span>${esc(w.exnl)}</span></p>
    </article>`).join("")}</div>
  ${t.zinnen?.length ? `<h2 class="wbi-h2">Handige zinnen</h2><ul class="wbi-zinnen">${t.zinnen.map((z) => `<li><button class="icon-btn" type="button" data-say="${esc(z.fr)}" aria-label="Lees voor">🔊</button><span><b lang="fr">${esc(z.fr)}</b><br><span class="lp-nl">${esc(z.nl)}</span></span></li>`).join("")}</ul>` : ""}
  <div class="tk-bewaarblok">
    <div><p class="eyebrow">Voor op je gsm of de koelkast</p><h2>Bewaar deze themakaart</h2><p>Als afbeelding op je telefoon, of afgedrukt op één A4 aan de koelkast of in de garage.</p>
    <div class="tk-acties"><button class="btn btn-rouge btn-small" type="button" data-png>⬇️ Opslaan als afbeelding</button><a class="btn btn-line btn-small" href="https://wa.me/?text=${deel}" target="_blank" rel="noopener">Deel via WhatsApp</a><button class="btn btn-line btn-small" type="button" data-print>🖨️ Print op A4</button></div></div>
  </div>
  ${winkelBlok(t)}
</div></section>`;
  write(`taal/themakaarten/${t.id}/index.html`, layout({ title: `${t.titel}: Franse themakaart`, description: `${t.titel} in het Frans: ${t.woorden.slice(0, 6).map((w) => lidwoord(w) + w.fr).join(", ")}… met tekening, uitspraak en voorbeeldzin.`, canonical: `/taal/themakaarten/${t.id}/`, body, scripts: ["/assets/js/themakaart.js"], crumbs: [{ name: "Frans leren", href: "/taal/" }, { name: "Themakaarten", href: "/taal/themakaarten/" }, { name: t.titel }] }));
  urls.push(`/taal/themakaarten/${t.id}/`);
});

// ---------- leerpad ----------
const WERKWOORDEN = JSON.parse(fs.readFileSync(path.join(ROOT, "data/werkwoorden.json"), "utf8"));
const PERSONEN = ["je", "tu", "il/elle", "nous", "vous", "ils/elles"];
const lidw = (w) => (w.pl ? "les " : w.g === "m" ? (/^[aeiouhéèêâîôû]/i.test(w.fr) ? "l'" : "le ") : w.g === "f" ? (/^[aeiouhéèêâîôû]/i.test(w.fr) ? "l'" : "la ") : "");
const voortgangBalk = `<div class="lp-balk" data-lp-totaal><div class="lp-balk-vul"></div></div>`;

// Overzicht en lespagina's van het leerpad. LP = leerpad.json, WW = werkwoorden.json, S = teksten,
// V = veld met de vertaling (nl of en). Geeft de gebouwde sleutels terug.
function leerpadPaginas(LP, WW, S, V) {
  const L = S.lp, gebouwd = [];
  const alleLessen = LP.flatMap((n) => n.lessen.map((l) => ({ ...l, niveau: n })));
  {
    const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow"><a href="/taal/">💬 ${S.naam}</a></p><h1>${L.titel}</h1><p class="lead">${L.lead}</p>
<div class="lp-overzicht" data-lp-overzicht>${voortgangBalk}<p class="lp-stand" data-lp-stand>${L.nogNiet}</p></div></div></section>
<section class="block"><div class="wrap">
${LP.map((n) => `<div class="lp-niveau"><div class="lp-niveau-head"><p class="eyebrow">${L.niveau} ${n.nr} · ${esc(n.niveau)}</p><h2>${esc(n.titel)}</h2><p>${esc(n.intro)}</p></div>
<ol class="lp-lessen">${n.lessen.map((l, i) => `<li><a class="lp-les" href="/taal/leerpad/${l.id}/" data-les="${l.id}"><span class="lp-nr">${i + 1}</span><span class="lp-tekst"><b>${esc(l.titel)}</b><small>${esc(l.doel)}</small></span><span class="lp-status" aria-label="${L.nietGedaan}">○</span></a></li>`).join("")}</ol></div>`).join("")}
${L.account}
</div></section>`;
    write("taal/leerpad/index.html", layout({ title: L.titel, description: L.description, canonical: "/taal/leerpad/", body, scripts: ["/assets/js/leerpad.js"], crumbs: [{ name: S.naam, href: "/taal/" }, { name: L.kruimel }] }));
    gebouwd.push("/taal/leerpad/");
  }

  alleLessen.forEach((l, idx) => {
    const ww = WW.find((v) => v.inf === l.werkwoord);
    const volgende = alleLessen[idx + 1];
    const nrInNiveau = l.niveau.lessen.findIndex((x) => x.id === l.id) + 1;
    const body = `
<section class="cat-head"><div class="wrap"><p class="eyebrow"><a href="/taal/leerpad/">${L.eyebrow(l.niveau, nrInNiveau)}</a></p><h1>${esc(l.titel)}</h1><p class="lead">${esc(l.doel)}</p></div></section>
<article class="article wrap lp-lespagina">
  <div class="article-grid">
    <div class="prose">
      ${marked.parse(l.uitleg)}${l.tip ? `
      <div class="box box-kort lp-tip"><p class="box-title">💡 ${L.tip}</p>${marked.parse(l.tip)}</div>` : ""}
      <h2>${L.woorden}</h2>
      <table class="lp-woorden"><tbody>${l.woorden.map((w) => `<tr><td lang="fr"><button class="lp-spreek" type="button" data-spreek="${esc(lidw(w) + w.fr)}" aria-label="${L.luister}">🔊</button> <span class="lp-lidw">${esc(lidw(w))}</span><b>${esc(w.fr)}</b></td><td>${esc(w[V])}</td></tr>`).join("")}</tbody></table>
      <h2>${L.zinnen}</h2>
      <ul class="lp-zinnen">${l.zinnen.map((z) => `<li><button class="lp-spreek" type="button" data-spreek="${esc(z.fr)}" aria-label="${L.luister}">🔊</button> <span lang="fr"><b>${esc(z.fr)}</b></span><br><span class="lp-nl">${esc(z[V])}</span></li>`).join("")}</ul>
      ${ww ? `<h2>${L.werkwoord}: ${esc(ww.inf)} (${esc(ww[V])})</h2>
      <table class="lp-werkwoord"><tbody>${ww.present.map((v, i) => `<tr><td>${PERSONEN[i] === "je" && /^[aeiouhéèê]/i.test(v) ? "j'" : PERSONEN[i]}</td><td lang="fr"><b>${esc(v)}</b></td></tr>`).join("")}</tbody></table>
      <p>${L.meerTijden}</p>` : ""}
      <h2 id="quiz">${L.quiz}</h2>
      <div id="lp-quiz" class="lp-quiz" data-les="${l.id}"><noscript>${L.geenJs}</noscript></div>
    </div>
    <aside class="side">
      <div class="box box-kort"><p class="box-title">${L.stand}</p><p data-lp-lesstand>${L.nietGedaan}.</p>${voortgangBalk}</div>
      ${l.artikel ? `<div class="box"><p class="box-title">${L.leesOok}</p><ul><li><a href="${l.artikel.href}">${esc(l.artikel.titel)}</a></li></ul></div>` : ""}
      ${volgende ? `<div class="box"><p class="box-title">${L.volgende}</p><ul><li><a href="/taal/leerpad/${volgende.id}/">${esc(volgende.titel)}</a></li></ul></div>` : ""}
      <div class="box"><p class="box-title">${L.alle}</p><ul><li><a href="/taal/leerpad/">${L.overzicht}</a></li></ul></div>
    </aside>
  </div>
</article>`;
    write(`taal/leerpad/${l.id}/index.html`, layout({ title: L.lesTitel(l), description: L.lesOmschrijving(l, nrInNiveau), canonical: `/taal/leerpad/${l.id}/`, body, scripts: ["/assets/js/leerpad.js"], crumbs: [{ name: S.naam, href: "/taal/" }, { name: L.kruimel, href: "/taal/leerpad/" }, { name: l.titel }] }));
    gebouwd.push(`/taal/leerpad/${l.id}/`);
  });
  return gebouwd;
}
urls.push(...leerpadPaginas(LEERPAD, WERKWOORDEN, LEREN_NL, "nl"));

write("mijn-lijst/index.html", layout({
  title: "Mijn woorden",
  description: "Je eigen lijst met bewaarde Franse woorden.",
  canonical: "/mijn-lijst/",
  crumbs: [{ name: "Mijn woorden" }],
  scripts: ["/assets/js/mijnlijst.js", "/assets/js/profiel.js"],
  body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">⭐ Mijn profiel</p><h1>Je punten en je woordenlijst</h1><p class="lead">Oefen en verdien punten. Woorden die je in het woordenboek bewaart, komen hier. Zonder account blijven ze op dit toestel; met een gratis account heb je ze op je gsm én je computer.</p></div></section>
<section class="block"><div class="wrap"><div id="profiel" class="profiel"></div><div id="account-box" class="account-box"></div><h2 class="prof-h2">Mijn woorden</h2><div id="mijnlijst" class="tool-app"></div></div></section>`,
}));

write("over/index.html", layout({
  title: "Over deze gids",
  description: "Wie schrijft France Midi Café en hoe we de informatie controleren.",
  canonical: "/over/",
  crumbs: [{ name: "Over deze gids" }],
  body: `<article class="article wrap"><header class="article-head"><p class="eyebrow">Over ons</p><h1>Over deze gids</h1></header><div class="prose narrow">
<p>France Midi Café is de praktische gids van <a href="${FM}/">France Midi</a> voor het dagelijkse leven in Frankrijk. Zoals in het café van het dorp kan je hier terecht om te vragen hoe alles werkt. Wij zijn Koenraad en Bieke, een Vlaams koppel dat in 2016 naar de Gard verhuisde. Wat we hier schrijven, hebben we meestal zelf meegemaakt: de eerste aangifte bij de belastingen, wachten op een carte Vitale, een Belgische auto die een Franse nummerplaat moest krijgen.</p>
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
<div class="wrap">${nieuwsbrief("budget-tool", { titel: "Plannen om te verhuizen?", tekst: "Schrijf je in en krijg ongeveer één keer per maand praktische tips over wonen, geld en papierwerk in Frankrijk, van Koenraad en Bieke uit de Gard." })}</div>`,
}));
urls.push("/budget/");

write("nieuwsbrief/index.html", layout({
  title: "Nieuwsbrief",
  description: "Schrijf je in op de nieuwsbrief van France Midi Café: nieuwe gidsen, regelwijzigingen en tips uit de Gard.",
  canonical: "/nieuwsbrief/",
  crumbs: [{ name: "Nieuwsbrief" }],
  body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">✉️ Nieuwsbrief</p><h1>De nieuwsbrief van France Midi Café</h1><p class="lead">Franse regels veranderen voortdurend. Wij volgen ze op en sturen je ongeveer één keer per maand wat je moet weten, in gewone taal.</p></div></section>
<section class="block"><div class="wrap">${nieuwsbrief("nieuwsbrief-pagina", { titel: "Schrijf je gratis in" })}</div></section>`,
}));
urls.push("/nieuwsbrief/");

write("privacy/index.html", layout({
  title: "Privacy",
  description: "Welke gegevens France Midi Café bewaart, waarom, en hoe je ze laat wissen.",
  canonical: "/privacy/",
  crumbs: [{ name: "Privacy" }],
  body: `<article class="article wrap"><header class="article-head"><p class="eyebrow">Privacy</p><h1>Privacybeleid</h1><p class="lead">France Midi Café is een gids van France Midi. We verzamelen zo weinig mogelijk gegevens, en nooit zonder dat je het weet.</p></header><div class="prose narrow">
<h2>Wie is verantwoordelijk?</h2>
<p>France Midi (Koenraad en Bieke), Cardet, Gard. De wettelijke gegevens staan in de <a href="${FM}/mentions-legales.html">mentions légales</a> van France Midi. Vragen over je gegevens: <a href="mailto:bonjour@francemidi.com">bonjour@francemidi.com</a>.</p>
<h2>Nieuwsbrief</h2>
<ul>
<li><b>Wat:</b> je e-mailadres, je voornaam als je die invult, de pagina waar je je inschreef, het tijdstip en je IP-adres als bewijs van je toestemming.</li>
<li><b>Waarom:</b> om je de nieuwsbrief van France Midi te sturen, met tips en af en toe een aanbod van onze diensten. De rechtsgrond is je <b>toestemming</b>: je vinkt zelf het vakje aan.</li>
<li><b>Waar:</b> bij MailerLite, onze verzenddienst, een bedrijf gevestigd in de Europese Unie. We verkopen of delen je adres met niemand anders.</li>
<li><b>Hoe lang:</b> tot je je uitschrijft. Daarna wissen we je gegevens, behalve wat we wettelijk moeten bewaren als bewijs van je eerdere toestemming.</li>
<li><b>Uitschrijven:</b> met één klik onderaan elke mail, of met een mailtje aan ons.</li>
</ul>
<h2>Je locatie (SOS "Waar ben ik?")</h2>
<p>Op de pagina <a href="/sos/waar-ben-ik/">Waar ben ik?</a> vraagt je browser of hij je locatie mag gebruiken. Je positie blijft op je toestel en wij bewaren ze nergens. Alleen als je internet hebt, sturen we je coördinaten naar de officiële Franse adresdiensten (IGN Géoplateforme en geo.api.gouv.fr) om er een adres bij te zoeken. Je positie gaat alleen naar iemand anders als je zelf op Delen drukt.</p>
<h2>De app en offline opslag</h2>
<p>Installeer je de app of druk je op "Alles offline bewaren", dan bewaart je browser de pagina's, de taaltools en de uitspraak op je toestel. Dat zijn alleen bestanden van deze site, geen persoonlijke gegevens. Je wist ze via de instellingen van je browser (sitegegevens wissen) of door de app te verwijderen.</p>
<h2>Je woordenlijst en account</h2>
<p>Woorden die je bewaart zonder account, blijven alleen in je eigen browser. Maak je een account, dan bewaren we je e-mailadres, je woordenlijst en je vooruitgang in het leerpad bij Supabase (servers in de EU), om alles op al je toestellen te tonen. Log je in met Google, dan krijgen we van Google alleen je naam en e-mailadres; Google ziet niet wat je op deze site doet. Een account maakt je <b>niet</b> automatisch ingeschreven op de nieuwsbrief: daarvoor vink je apart een vakje aan.</p>
<h2>Bezoekersstatistieken en cookies</h2>
<p>Deze site plaatst geen advertentiecookies en volgt je niet van site naar site. Onze hosting (Cloudflare) houdt technische logs bij om de site veilig en snel te houden. Om te zien welke pagina's gelezen worden, gebruiken we Cloudflare Web Analytics: dat telt bezoeken zonder cookies, zonder iets op je toestel te bewaren en zonder je IP-adres te gebruiken om je te volgen. We zien alleen totalen (zoals aantal bezoeken per pagina, land, gemeente bij benadering en type toestel), nooit wie je bent.</p>
<h2>Je rechten</h2>
<p>Je kan je gegevens altijd inkijken, laten verbeteren of wissen, en je toestemming intrekken. Mail ons op <a href="mailto:bonjour@francemidi.com">bonjour@francemidi.com</a>. Ben je niet tevreden over ons antwoord, dan kan je klacht indienen bij de CNIL (cnil.fr).</p>
</div></article>`,
}));
urls.push("/privacy/");


// ---------- steun deze gids (alleen als er een betaallink is) ----------
if (STEUN.url) {
  write("steun/index.html", layout({
    title: "Steun deze gids",
    description: "France Midi Café is gratis en blijft gratis. Met een kleine bijdrage help je de site, de app en de themakaarten draaiende te houden.",
    canonical: "/steun/",
    crumbs: [{ name: "Steun deze gids" }],
    body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">☕ Vrijwillig</p><h1>Steun deze gids</h1><p class="lead">Alles in France Midi Café is gratis en blijft gratis: de artikels, het woordenboek, het leerpad, de themakaarten en de offline app. Geen reclame, geen betaalmuur.</p></div></section>
<section class="block"><div class="wrap steun">
  <div class="steun-tekst">
    <h2>Wat kost het om dit te maken?</h2>
    <ul>
      <li><b>Nakijken:</b> elke pagina controleren we bij de officiële Franse bronnen, en opnieuw als de regels veranderen.</li>
      <li><b>Franse stemmen:</b> steeds meer woorden krijgen een natuurlijk klinkende Franse stem (ElevenLabs, betaald per opname) in plaats van de computerstem van je toestel.</li>
      <li><b>Tekeningen:</b> elke themakaart heeft eigen tekeningen, gemaakt met een betaalde tekentool (ElevenLabs, betaald per beeld).</li>
      <li><b>Hosting en app:</b> de site, de offline app en je bewaarde woorden draaien op servers die we betalen.</li>
    </ul>
    <p>Heb je iets aan deze gids gehad? Trakteer ons op een croissant of een koffie. Elke bijdrage, klein of groot, helpt om de gids gratis te houden.</p>
    <p class="steun-knop"><a class="btn btn-rouge" href="${esc(STEUN.url)}" target="_blank" rel="noopener">☕ Geef een bijdrage</a></p>
    <p class="steun-klein">Je kiest zelf het bedrag en betaalt veilig via Stripe. Je krijgt er niets extra voor: het is een bedankje, geen aankoop. Ontvanger: ${esc(STEUN.ontvanger)}.</p>
  </div>
</div></section>`,
  }));
  urls.push("/steun/");
  // bedankpagina: Stripe stuurt hierheen na betaling (niet in de sitemap, noindex)
  write("steun/bedankt/index.html", layout({
    title: "Merci beaucoup !",
    description: "Bedankt voor je bijdrage aan France Midi Café.",
    canonical: "/steun/bedankt/",
    crumbs: [{ name: "Steun deze gids", href: "/steun/" }, { name: "Bedankt" }],
    body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">☕ Merci</p><h1>Merci beaucoup !</h1><p class="lead">Je bijdrage is goed aangekomen. Daarmee houden we France Midi Café gratis voor iedereen. Je krijgt van Stripe een ontvangstbewijs per e-mail.</p><p><a class="btn btn-rouge" href="/">Terug naar de gids</a> <a class="btn btn-line" href="/taal/themakaarten/">Naar de themakaarten</a></p></div></section>`,
  }).replace("<head>", '<head><meta name="robots" content="noindex">'));
}

// ---------- app & offline ----------
const WOORDEN_TOTAAL = readJSON("woorden.json").length + readJSON("zinnen.json").reduce((n, g) => n + g.zinnen.length, 0);
write("app/index.html", layout({
  title: "De app: ook offline, zonder internet",
  description: "Installeer France Midi Café als gratis app op je gsm. Woordenboek, praktijkzinnen, SOS en alle artikels werken dan ook zonder internet: in de kelder, in de bouwmarkt of in de bergen.",
  canonical: "/app/",
  crumbs: [{ name: "App & offline" }],
  body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">📲 Gratis app</p><h1>Werkt overal, ook zonder internet</h1><p class="lead">Ideaal in de kelder, in de bouwmarkt of in de Cevennen zonder 4G. Bewaar alles op je toestel en installeer de app op je beginscherm. Geen account nodig, geen app store nodig.</p></div></section>
<section class="block"><div class="wrap app-grid">
  <div class="app-kaart" id="app-status">
    <div class="app-kop"><h2>Offline opslag</h2><span class="app-pill" data-status>Even kijken…</span></div>
    <div class="app-rij"><span>Lokaal bewaard</span><b data-pct>0%</b></div>
    <div class="app-balk"><div data-balk></div></div>
    <div class="app-tellers">
      <div><b data-paginas>–</b><span>Pagina's</span></div>
      <div><b data-artikels>–</b><span>Artikels</span></div>
      <div><b data-woorden>–</b><span>Woorden en zinnen</span></div>
      <div><b data-audio>–</b><span>Opnames uitspraak</span></div>
      <div><b data-opslag>–</b><span>Opslagruimte</span></div>
    </div>
    <div class="app-knoppen"><button class="btn btn-rouge" type="button" data-bewaar>Alles offline bewaren</button></div>
    <p class="app-melding" data-melding aria-live="polite"></p>
    <p class="app-klein">🔒 Alles blijft in je eigen browser. De taaltools, SOS en de startpagina worden meteen bewaard; met de knop komen alle artikels en de opgenomen uitspraak erbij (ongeveer __OFFLINE_MB__ MB, liefst via wifi).</p>
  </div>
  <div class="app-kaart" id="app-install">
    <h2 id="installeren">Installeer de app</h2>
    <p>Dan staat France Midi Café als icoon op je beginscherm en opent het zonder adresbalk, net als een gewone app.</p>
    <p><button class="btn btn-rouge" type="button" data-installeer hidden>📲 Installeer de app</button></p>
    <div id="installeren-uitleg">
      <details data-android open><summary><b>Android (Chrome, Samsung Internet)</b></summary><ol><li>Tik op de knop hierboven, of open het menu ⋮ rechtsboven.</li><li>Kies <b>App installeren</b> of <b>Toevoegen aan startscherm</b>.</li></ol></details>
      <details data-ios><summary><b>iPhone en iPad (Safari)</b></summary><ol><li>Tik onderaan op de deelknop (vierkant met pijl omhoog).</li><li>Kies <b>Zet op beginscherm</b> en tik op <b>Voeg toe</b>.</li><li>Open de app één keer met internet, dan bewaart ze alles voor offline gebruik.</li></ol></details>
      <details><summary><b>Computer (Chrome, Edge)</b></summary><ol><li>Klik rechts in de adresbalk op het icoon met het pijltje (Installeren).</li></ol></details>
    </div>
  </div>
</div></section>`,
}));
urls.push("/app/");

// Community: voorstellen en stemmen (static/assets/js/community.js, supabase/community.sql).
// Geen datums en geen aankondigingen: de roadmap toont alleen wat in de maak en wat klaar is.
write("community/index.html", layout({
  title: "Community: stel voor en stem mee",
  description: "Welke themakaart, welke woorden of welk onderwerp wil jij in France Midi Café? Doe een voorstel, stem op dat van anderen en verdien punten.",
  canonical: "/community/",
  crumbs: [{ name: "Community" }],
  scripts: ["/assets/js/community.js"],
  body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">💡 Community</p><h1>Stel voor en stem mee</h1><p class="lead">Welke themakaart, welke woorden of welk onderwerp mist er nog? Doe een voorstel en stem op dat van anderen. Wij bekijken de lijst en kiezen wat we uitwerken.</p>
  <ul class="cm-hoe"><li><b>25 punten</b> als je voorstel goedgekeurd is</li><li><b>+100 punten</b> als we het maken</li><li><b>1 punt</b> per stem op een voorstel van iemand anders</li></ul></div></section>
<section class="block"><div class="wrap cm-grid">
  <div>
    <p id="cm-msg" class="cm-msg" role="status" hidden></p>
    <div class="cm-kop"><h2>Open voor stemmen</h2>
      <div id="cm-filter" class="chips" role="group" aria-label="Filter op soort"><button class="chip" type="button" data-soort="alle" aria-pressed="true">Alles</button><button class="chip" type="button" data-soort="themakaart" aria-pressed="false">🗂️ Themakaarten</button><button class="chip" type="button" data-soort="woorden" aria-pressed="false">🔤 Woorden</button><button class="chip" type="button" data-soort="onderwerp" aria-pressed="false">📄 Onderwerpen</button><button class="chip" type="button" data-soort="anders" aria-pressed="false">💡 Iets anders</button></div>
    </div>
    <div id="cm-stemmen" class="cm-lijst"><p class="empty">Laden…</p></div>
    <div id="cm-eigen" class="cm-lijst cm-eigen" hidden></div>
    <h2 class="cm-roadmap-titel" id="roadmap">Roadmap</h2>
    <div class="cm-roadmap">
      <div><h3 class="cm-h3">🛠️ In de maak</h3><div id="cm-in-de-maak" class="cm-lijst"></div></div>
      <div><h3 class="cm-h3">✅ Klaar</h3><div id="cm-klaar" class="cm-lijst"></div></div>
    </div>
    <div id="cm-beheer" class="cm-beheer" hidden></div>
  </div>
  <aside class="side"><div class="box box-kort cm-voorstel"><p class="box-title">Doe een voorstel</p><div id="cm-form"><p>Voorstellen en stemmen kan met internet en een gratis account.</p></div></div>
  <div class="box"><p class="box-title">Wat past hier?</p><ul><li>Een <b>themakaart</b> voor een plek of situatie (de bakker, de garage, de dokter…)</li><li><b>Woorden</b> of zinnen die je mist in het woordenboek</li><li>Een <b>onderwerp</b> dat we moeten uitleggen</li><li>Iets anders dat het leven in Frankrijk makkelijker maakt</li></ul></div></aside>
</div></section>`,
}));
urls.push("/community/");

// Beheer (/beheer/): vaste plek voor het beheer, zoals op alle France Midi-sites (/beheer/ en /stats/).
// Niet in de sitemap en noindex. Het oude /admin verwijst hierheen (worker/index.js).
write("beheer/index.html", layout({
  title: "Beheer",
  description: "Beheer van France Midi Café.",
  canonical: "/beheer/",
  crumbs: [{ name: "Beheer" }],
  body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">Beheer</p><h1>Beheer France Midi Café</h1><p class="lead">Alles om de site te beheren op één plek. Zelfde adressen als op de andere France Midi-sites: /beheer/ en /stats/.</p></div></section>
<section class="block"><div class="wrap"><div class="cards">
  <a class="card" href="/stats/"><h3>📊 Statistieken</h3><p>Bezoekers, populairste pagina's, rubrieken en nieuwsbriefinschrijvers (met je statscode).</p></a>
  <a class="card" href="/stats/#accounts"><h3>👥 Accounts en ledenlijst</h3><p>Hoeveel mensen een account hebben, wie het leerpad volgt, en de lijst met e-mailadressen (met je statscode).</p></a>
  <a class="card" href="/community/#cm-beheer"><h3>💡 Community</h3><p>Voorstellen goedkeuren, status en roadmap aanpassen, beheerders toevoegen. Log in met je beheerdersaccount; het beheerblok staat onderaan.</p></a>
  <a class="card" href="https://supabase.com/dashboard" target="_blank" rel="noopener"><h3>🗄️ Supabase</h3><p>Database: accounts, community, leerpad (SQL Editor).</p></a>
  <a class="card" href="https://dash.cloudflare.com" target="_blank" rel="noopener"><h3>☁️ Cloudflare</h3><p>Worker, geheimen (STATS_CODE, MailerLite) en Web Analytics.</p></a>
</div></div></section>`,
}).replace("<head>", '<head><meta name="robots" content="noindex">'));

{
  const n = readJSON("noodnummers.json");
  const ZINNEN = [
    ["J'ai besoin d'aide.", "Ik heb hulp nodig."],
    ["Il y a un blessé.", "Er is een gewonde."],
    ["Quelqu'un a fait un malaise. Il ne respire plus.", "Iemand is onwel geworden. Hij ademt niet meer."],
    ["Il y a un incendie.", "Er is brand."],
    ["J'ai eu un accident de voiture.", "Ik heb een auto-ongeluk gehad."],
    ["Je ne parle pas bien français. Parlez lentement, s'il vous plaît.", "Ik spreek niet goed Frans. Spreek traag, alstublieft."],
    ["Je reste au téléphone.", "Ik blijf aan de lijn."],
  ];
  write("sos/waar-ben-ik/index.html", layout({
    title: "Waar ben ik? Je locatie doorgeven aan de hulpdiensten",
    description: "Toon je gps-positie en adres en laat ze in het Frans voorlezen, om door te geven aan de 112, 15, 17 of 18. Werkt ook zonder internet.",
    canonical: "/sos/waar-ben-ik/",
    crumbs: [{ name: "SOS", href: "/sos/" }, { name: "Waar ben ik?" }],
    scripts: ["/assets/js/waarbenik.js"],
    body: `<section class="cat-head cat-head-sos"><div class="wrap"><p class="eyebrow">🚨 SOS</p><h1>Waar ben ik?</h1><p class="lead">Bel eerst. Weet je niet precies waar je bent, dan toont deze pagina je positie en leest ze in het Frans voor. Gps werkt ook zonder internet.</p>
<div class="sos-bel">${n.nood.filter((x) => ["112", "15", "17", "18"].includes(x.nummer)).map((x) => `<a class="sos-num" href="tel:${x.nummer}"><b>${x.nummer}</b><span>${esc(x.wat)}</span></a>`).join("")}</div></div></section>
<section class="block"><div class="wrap" id="waarbenik">
  <p><button class="btn btn-rouge btn-groot" type="button" data-bepaal>📍 Bepaal mijn locatie</button></p>
  <p class="wbi-melding" data-melding aria-live="polite"></p>
  <div class="wbi-resultaat" data-resultaat hidden>
    <div class="wbi-blok">
      <p class="box-title">Jouw gps-coördinaten</p>
      <p class="wbi-coord"><span>Latitude</span> <b data-lat></b></p>
      <p class="wbi-fr" lang="fr" data-lat-fr></p>
      <p class="wbi-coord"><span>Longitude</span> <b data-lon></b></p>
      <p class="wbi-fr" lang="fr" data-lon-fr></p>
      <p class="wbi-klein" data-nauwkeurig></p>
      <div class="wbi-knoppen">
        <button class="btn btn-line btn-small" type="button" data-actie="spreek-coord">🔊 Lees voor</button>
        <button class="btn btn-line btn-small" type="button" data-actie="kopieer">Kopieer</button>
        <button class="btn btn-line btn-small" type="button" data-actie="deel">Deel</button>
        <a class="btn btn-line btn-small" data-kaart href="#" target="_blank" rel="noopener">Kaart</a>
      </div>
    </div>
    <div class="wbi-blok">
      <p class="box-title">Adres</p>
      <p class="wbi-adres" lang="fr" data-adres></p>
    </div>
    <div class="wbi-blok wbi-zin">
      <p class="box-title">Zeg dit aan de telefoon</p>
      <p lang="fr" data-zin></p>
      <button class="btn btn-rouge btn-small" type="button" data-actie="spreek-zin">🔊 Lees de zin voor</button>
    </div>
  </div>
  <h2 class="wbi-h2">Handige zinnen in nood</h2>
  <ul class="wbi-zinnen">${ZINNEN.map(([fr, nl]) => `<li><button class="icon-btn" type="button" data-actie="spreek" data-tekst="${esc(fr)}" aria-label="Lees voor">🔊</button><span><b lang="fr">${esc(fr)}</b><br><span class="lp-nl">${esc(nl)}</span></span></li>`).join("")}</ul>
  <div class="box box-kort wbi-tips"><p class="box-title">Goed om te weten</p><ul>
    <li>Zeg altijd zelf waar je bent, ook als je telefoon je positie doorgeeft. Dan weten de hulpdiensten het zeker.</li>
    <li>Doof of slechthorend? Gebruik de <b>114</b>: per sms, app of video, 24 uur op 24.</li>
    <li>De hulpdiensten bellen je soms terug vanaf <b>0 800 112 112</b>. Neem dan op.</li>
    <li>Coördinaten lezen Fransen met <i>virgule</i> en de cijfers erna per twee: 43,9812 wordt <i lang="fr">quarante-trois virgule quatre-vingt-dix-huit, douze</i>.</li>
    <li>Je auto terugvinden of de windrichting in het Frans zeggen? Gebruik het <a href="/taal/kompas/">Frans kompas</a>, ook zonder internet.</li>
    <li>Je positie blijft op je toestel. Alleen om het adres op te zoeken (met internet) gaan je coördinaten naar de officiële Franse adresdienst.</li>
  </ul><p class="wbi-klein">Noodnummers nagekeken op ${fmtDate(n.gecontroleerd)} bij <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F33954">service-public.gouv.fr</a>. Alle nummers staan op de pagina <a href="/sos/noodnummers/">Noodnummers</a>.</p></div>
</div></section>`,
  }));
  urls.push("/sos/waar-ben-ik/");
}

// Zoekindex + zoekpagina
write("zoek-index.json", JSON.stringify(articles.map((a) => ({ t: a.title, d: a.description, u: `${PREFIX}/${a.cat.slug}/${a.slug}/`, c: a.cat.name, k: (a.trefwoorden || []).join(" ") + " " + a.text.replace(/[#*_>\[\]()`-]/g, " ").slice(0, 4000) }))));
write("zoeken/index.html", layout({ title: "Zoeken", description: "Zoek in France Midi Café.", canonical: "/zoeken/", crumbs: [{ name: "Zoeken" }], scripts: ["/assets/js/zoeken.js"], body: `<section class="cat-head"><div class="wrap"><h1>Zoeken</h1><form class="search search-groot" action="/zoeken/" role="search"><label class="sr" for="q">Zoeken</label><input id="q" name="q" type="search" placeholder="Zoek: carte vitale, borg…" autofocus></form></div></section><section class="block"><div class="wrap"><div id="zoekresultaten" class="tool-app"></div></div></section>` }));

write("404.html", layout({ title: "Pagina niet gevonden", description: "Deze pagina bestaat niet.", canonical: "/404", body: `<section class="cat-head"><div class="wrap"><h1>Oeps, deze pagina bestaat niet</h1><p class="lead">Probeer de <a href="/">startpagina</a> of de zoekfunctie bovenaan.</p></div></section>` }));

// ---------- andere talen ----------
// Kleinere site: kennisbank, SOS, app, steun, over, privacy en zoeken. Taaltools en leerpad alleen
// als i18n/<taal>.mjs `leren` heeft (gegevens in data/<taal>/). Geen nieuwsbrief, community, account
// of themakaarten: die bestaan (voorlopig) alleen in het Nederlands.
for (const taal of Object.keys(VERTAALD)) {
  TAAL = taal; PREFIX = "/" + taal; T = TALEN[taal];
  const arts = VERTAALD[taal];
  const lijst = (URLS[taal] = ["/"]);
  const cats = CATEGORIES.filter((c) => arts.some((a) => a.cat.slug === c.slug));
  const heeft = (k) => ART_PADEN[taal].has(k) || k === "/sos/waar-ben-ik/";
  const sosLinks = T.homeLinks.filter(([k]) => heeft(k)).map(([k, tekst]) => `<a href="${k}">${esc(tekst)}</a>`).join("\n    ");
  write("index.html", layout({
    title: "",
    description: T.homeOmschrijving,
    canonical: "/",
    body: T.home({ cats: cats.map((c) => ({ ...T.cats[c.slug], nlSlug: c.slug, icon: c.icon })), artikelsIn: (c) => T.ui.artikels(arts.filter((a) => a.cat.slug === c.nlSlug).length), esc, steun: !!STEUN.url, sosLinks }),
  }));
  for (const cat of cats) {
    const items = arts.filter((a) => a.cat.slug === cat.slug);
    write(`${cat.slug}/index.html`, categoryPage(cat, items));
    lijst.push(`/${cat.slug}/`);
    for (const a of items) {
      write(`${cat.slug}/${a.slug}/index.html`, articlePage(a, items));
      lijst.push(`/${cat.slug}/${a.slug}/`);
      lastmods[`${taal}:/${cat.slug}/${a.slug}/`] = isoDate(a.gecontroleerd);
    }
  }
  const pagina = (sleutel, p, extra = {}) => { write(sleutel.slice(1) + "index.html", layout({ ...p, canonical: sleutel, crumbs: [{ name: p.title }], ...extra })); };
  pagina("/over/", T.over()); lijst.push("/over/");
  pagina("/privacy/", T.privacy()); lijst.push("/privacy/");
  if (STEUN.url) {
    pagina("/steun/", T.steun({ esc, url: STEUN.url, ontvanger: STEUN.ontvanger })); lijst.push("/steun/");
    const b = T.bedankt();
    write("steun/bedankt/index.html", layout({ ...b, canonical: "/steun/bedankt/", crumbs: [{ name: T.steun({ esc, url: "", ontvanger: "" }).title, href: "/steun/" }, { name: b.title }] }).replace("<head>", '<head><meta name="robots" content="noindex">'));
  }
  pagina("/app/", T.app()); lijst.push("/app/");
  if (T.leren) {
    const lees = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, "data", taal, f), "utf8"));
    const LP = lees("leerpad.json");
    write("taal/index.html", taalIndex(T.leren, LP)); lijst.push("/taal/");
    for (const tp of T.leren.toolPages) { write(`taal/${tp.slug}/index.html`, toolPage(tp, T.leren)); lijst.push(`/taal/${tp.slug}/`); }
    lijst.push(...leerpadPaginas(LP, lees("werkwoorden.json"), T.leren, "en"));
  }
  {
    const n = readJSON("noodnummers.json");
    const nummers = n.nood.filter((x) => ["112", "15", "17", "18"].includes(x.nummer)).map((x) => ({ nummer: x.nummer, wat: T.nood[x.nummer] }));
    const p = T.waarBenIk({ esc, nummers, fmtDate, gecontroleerd: n.gecontroleerd });
    write("sos/waar-ben-ik/index.html", layout({ ...p, canonical: "/sos/waar-ben-ik/", scripts: ["/assets/js/waarbenik.js"], crumbs: [{ name: "SOS", href: "/sos/" }, { name: p.title.split("?")[0] + "?" }] }));
    lijst.push("/sos/waar-ben-ik/");
  }
  write(`zoek-index-${taal}.json`, JSON.stringify(arts.map((a) => ({ t: a.title, d: a.description, u: `/${taal}${ART_PADEN[taal].get(`/${a.cat.slug}/${a.slug}/`)}`, c: T.cats[a.cat.slug].name, k: (a.trefwoorden || []).join(" ") + " " + a.text.replace(/[#*_>\[\]()`-]/g, " ").slice(0, 4000) }))));
  { const z = T.zoeken(); write("zoeken/index.html", layout({ ...z, canonical: "/zoeken/", crumbs: [{ name: z.title }], scripts: ["/assets/js/zoeken.js"], body: `<section class="cat-head"><div class="wrap"><h1>${z.title}</h1><form class="search search-groot" action="/zoeken/" role="search"><label class="sr" for="q">${T.ui.zoeken}</label><input id="q" name="q" type="search" placeholder="${T.ui.zoekPlaceholder}" autofocus></form></div></section><section class="block"><div class="wrap"><div id="zoekresultaten" class="tool-app"></div></div></section>` })); }
  write(`manifest-${taal}.webmanifest`, JSON.stringify({
    name: "France Midi Café", short_name: "FM Café", description: T.slogan, id: `/${taal}/`, start_url: `/${taal}/?bron=app`, scope: "/",
    display: "standalone", background_color: "#fbf6ee", theme_color: "#0b1934", lang: taal, dir: "ltr", categories: ["education", "travel", "reference"],
    icons: [
      { src: "/assets/img/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/assets/img/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/assets/img/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }, null, 1));
}
TAAL = "nl"; PREFIX = "/nl"; T = TALEN.nl;

// Alle verzamelde pagina's wegschrijven (links per taal, hreflang, taalkiezer).
for (const p of UIT) afwerken(p);

// Sitemap: alle live talen, met hreflang-verwijzingen tussen de vertalingen.
const today = isoDate(new Date());
const meerTalig = LIVE.length > 1;
const sitemapRegels = LIVE.flatMap((t) => URLS[t].map((u) => {
  const alt = meerTalig ? talenVan(u, t).filter((x) => TALEN[x].live) : [];
  const links = alt.length > 1 ? alt.map((x) => `<xhtml:link rel="alternate" hreflang="${x}" href="${SITE}/${x}${vertaalPad(x, u)}"/>`).join("") + `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/${xDefault(alt)}${vertaalPad(xDefault(alt), u)}"/>` : "";
  return `  <url><loc>${SITE}/${t}${vertaalPad(t, u)}</loc><lastmod>${lastmods[t === "nl" ? u : `${t}:${u}`] || today}</lastmod>${links}</url>`;
}));
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${meerTalig ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ""}>\n${sitemapRegels.join("\n")}\n</urlset>\n`);
write("robots.txt", `User-agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=no\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);

// ---------- voor AI-agents: Markdown-versie van elk artikel, llms.txt en llms-full.txt ----------
// Elk artikel krijgt naast index.html een index.md (zelfde map). De Worker geeft die terug aan wie
// "Accept: text/markdown" vraagt. Zie ook CLAUDE.md.
const mdArtikel = (a, t) => {
  const pad = t === "nl" ? `/nl/${a.cat.slug}/${a.slug}/` : `/${t}${ART_PADEN[t].get(`/${a.cat.slug}/${a.slug}/`)}`;
  const bronnen = (a.bronnen || []).map((b) => `- [${b.titel || b.url}](${b.url})`).join("\n");
  const md = `# ${a.title}\n\n> ${a.description}\n\nBron: ${SITE}${pad}\nGecontroleerd bij de officiële bronnen op: ${isoDate(a.gecontroleerd)}\n\n${a.text.trim().replace(/\]\((\/[^)\s]*)\)/g, (m, u) => `](${SITE}${lokaal(u, t) || lokaal(u, "nl")})`)}\n${bronnen ? `\n## Officiële bronnen\n\n${bronnen}\n` : ""}`;
  return { pad, md };
};
const MD = {};
for (const t of LIVE) {
  MD[t] = (t === "nl" ? articles : VERTAALD[t]).map((a) => ({ a, ...mdArtikel(a, t) }));
  for (const { pad, md } of MD[t]) {
    const f = path.join(DIST, pad.slice(1), "index.md");
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, md);
  }
}
const TAALLABEL = { nl: "Nederlands", fr: "Français", en: "English", de: "Deutsch" };
fs.writeFileSync(path.join(DIST, "llms.txt"), [
  "# France Midi Café",
  "",
  "> Gratis, praktische kennisbank over leven in Frankrijk (huis, administratie, gezondheid, dagelijks leven, vervoer, werk, onderwijs, SOS) en taaltools voor Nederlandstaligen. Elk artikel is gecontroleerd bij de officiële Franse bronnen; de controledatum staat bij elk artikel. Een project van France Midi (https://francemidi.com).",
  "",
  "Elk artikel bestaat ook als Markdown: zet index.md achter het adres, of vraag de pagina op met de header Accept: text/markdown.",
  "",
  ...LIVE.flatMap((t) => [`## Artikels (${TAALLABEL[t] || t})`, "", ...CATEGORIES.flatMap((c) => MD[t].filter((x) => x.a.cat.slug === c.slug).map((x) => `- [${x.a.title}](${SITE}${x.pad}index.md): ${x.a.description}`)), ""]),
  "## Taaltools (Nederlands)",
  "",
  ...TOOLS.map((tl) => `- [${tl.name}](${SITE}/nl${tl.href}): ${tl.text}`),
  "",
  "## Meer",
  "",
  `- [Alle Nederlandse artikels in één bestand](${SITE}/llms-full.txt)`,
  `- [Sitemap](${SITE}/sitemap.xml)`,
  `- [France Midi: verhuizen, kopen en verhuren in het zuiden van Frankrijk](${FM}/llms.txt)`,
  "",
].join("\n"));
fs.writeFileSync(path.join(DIST, "llms-full.txt"), `# France Midi Café: alle artikels (Nederlands)\n\n` + MD.nl.map((x) => x.md).join("\n---\n\n"));


// ---------- offline-app: manifest, lijst en service worker ----------
// Per taal: "kern" (startpagina, SOS, app, zoeken; voor NL ook de taaltools) bewaart de app zodra je
// een pagina in die taal opent, "paginas" en "audio" pas op vraag (/app/). "basis" (CSS, JS, iconen)
// is voor alle talen dezelfde.
const alleBestanden = (dir, base = "") => fs.readdirSync(path.join(DIST, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? alleBestanden(path.join(dir, e.name), `${base}/${e.name}`) : [`${base}/${e.name}`]));
const paginaUrl = (f) => f.replace(/index\.html$/, "");
const KERN_MAPPEN = { nl: ["taal", "sos", "app", "mijn-lijst", "zoeken", "budget"] };
const TAALDATA = (t) => (fs.existsSync(path.join(DIST, "data", t)) ? alleBestanden(path.join("data", t)).map((f) => `/data/${t}${f}`) : []);
const basis = [...alleBestanden("assets").map((f) => "/assets" + f), "/404.html"];
const audio = alleBestanden("audio").map((f) => "/audio" + f);
const grootte = (lst) => lst.reduce((n, u) => n + fs.statSync(path.join(DIST, u.endsWith("/") ? u + "index.html" : u)).size, 0) / 1048576;
const offline = { versie: BUILD_ID, basis, talen: {} };
for (const t of Object.keys(TALEN)) {
  const pre = "/" + t;
  const htmlPaginas = alleBestanden(t).map((f) => pre + f).filter((f) => f.endsWith(".html")).map(paginaUrl);
  const mappen = KERN_MAPPEN[t] || ["sos", "app", vertaalPad(t, "/zoeken/").split("/")[1], ...(TALEN[t].leren ? [vertaalPad(t, "/taal/").split("/")[1]] : [])];
  const isKern = (u) => u === pre + "/" || new RegExp(`^${pre}/(${mappen.join("|")})/`).test(u);
  const nl = t === "nl";
  const eigen = nl
    ? [...alleBestanden("data").map((f) => "/data" + f).filter((f) => !Object.keys(TALEN).some((x) => f.startsWith(`/data/${x}/`))), ...alleBestanden("themakaarten").map((f) => "/themakaarten" + f), "/zoek-index.json", "/manifest.webmanifest"]
    : [`/zoek-index-${t}.json`, `/manifest-${t}.webmanifest`, ...(TALEN[t].leren ? [...TAALDATA(t), "/data/uitspraak.json"] : [])];
  offline.talen[t] = {
    kern: [...eigen, ...htmlPaginas.filter(isKern)],
    paginas: htmlPaginas.filter((u) => !isKern(u)),
    audio: nl ? audio : [],
    artikels: (nl ? articles : VERTAALD[t]).map((a) => `${pre}${nl ? `/${a.cat.slug}/${a.slug}/` : ART_PADEN[t].get(`/${a.cat.slug}/${a.slug}/`)}`),
    woorden: nl ? WOORDEN_TOTAAL : 0,
  };
}
write("offline-lijst.json", JSON.stringify(offline));
write("sw.js", `const VERSIE = ${JSON.stringify(BUILD_ID)};\n` + fs.readFileSync(path.join(ROOT, "scripts/sw-template.js"), "utf8"));
write("manifest.webmanifest", JSON.stringify({
  name: "France Midi Café",
  short_name: "FM Café",
  description: "Praktische gids en Frans voor het dagelijkse leven in Frankrijk, ook offline.",
  id: "/",
  start_url: "/nl/?bron=app",
  scope: "/",
  display: "standalone",
  background_color: "#fbf6ee",
  theme_color: "#0b1934",
  lang: "nl",
  dir: "ltr",
  categories: ["education", "travel", "reference"],
  icons: [
    { src: "/assets/img/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/assets/img/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/assets/img/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
  shortcuts: [
    { name: "SOS: Waar ben ik?", short_name: "SOS", url: "/nl/sos/waar-ben-ik/", icons: [{ src: "/assets/img/icon-192.png", sizes: "192x192" }] },
    { name: "Woordenboek", url: "/nl/taal/woordenboek/", icons: [{ src: "/assets/img/icon-192.png", sizes: "192x192" }] },
    { name: "Praktijkzinnen", url: "/nl/taal/zinnen/", icons: [{ src: "/assets/img/icon-192.png", sizes: "192x192" }] },
    { name: "Mijn woorden", url: "/nl/mijn-lijst/", icons: [{ src: "/assets/img/icon-192.png", sizes: "192x192" }] },
  ],
}, null, 1));
for (const [t, l] of Object.entries(offline.talen)) {
  const f = path.join(DIST, t, vertaalPad(t, "/app/").slice(1), "index.html");
  fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace("__OFFLINE_MB__", Math.ceil(grootte(basis) + grootte(l.kern) + grootte(l.paginas) + grootte(l.audio))));
  console.log(`Offline ${t}: kern ${l.kern.length} bestanden (${grootte(l.kern).toFixed(1)} MB), pagina's ${l.paginas.length} (${grootte(l.paginas).toFixed(1)} MB), audio ${l.audio.length} (${grootte(l.audio).toFixed(1)} MB)`);
}

console.log(`Klaar: ${articles.length} artikels, ${urls.length} pagina's in dist/`);

fs.mkdirSync(path.join(ROOT, ".cache"), { recursive: true });
fs.writeFileSync(path.join(ROOT, ".cache/deelkaarten.json"), JSON.stringify(DEELKAARTEN, null, 1));
