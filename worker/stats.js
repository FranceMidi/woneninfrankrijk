// Bezoekersstatistieken (/stats/), alleen voor Koenraad. Zelfde opzet als francemidi.com/stats/.
//
// Instellen in Cloudflare (Workers & Pages → woneninfrankrijk → Settings → Variables and Secrets),
// telkens als type "Secret":
//   STATS_CODE     een wachtwoord naar keuze om /stats/ te openen
//   CF_API_TOKEN   API-token met enkel "Account › Account Analytics › Read" (dezelfde als bij francemidi.com mag)
//   CF_ACCOUNT_ID  je Cloudflare account-ID
//   CF_SITE_TAG    (optioneel) de site tag van Web Analytics voor cafe.francemidi.com
//   SUPABASE_SECRET_KEY  (optioneel) de geheime sleutel uit Supabase → Project Settings → API Keys
//                  (sb_secret_… of de oudere service_role-sleutel), voor het blok "Accounts".
//                  Vraagt ook dat supabase/ledencijfers.sql in Supabase gedraaid is.
// Zonder CF_API_TOKEN toont /stats/ enkel de nieuwsbriefcijfers (als MailerLite gekoppeld is).
//
// Na de juiste code bewaart de browser een cookie (90 dagen, alleen voor /stats).
// De pagina zelf staat niet in dist/, dus ook niet in de sitemap; ze krijgt noindex.

const COOKIE = "wif_stats";
const HOST = "cafe.francemidi.com"; // tot december 2026: woneninfrankrijk.fr

async function token(code) {
  const data = new TextEncoder().encode("woneninfrankrijk-stats|" + String(code).trim());
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function readCookie(request) {
  const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)wif_stats=([a-f0-9]{64})/);
  return m ? m[1] : "";
}

const NOINDEX = "noindex, nofollow";
const html = (body, status = 200) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", "x-robots-tag": NOINDEX },
  });
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": NOINDEX },
  });

// ---------- gegevens ----------

const DIMS = {
  pages: "requestPath",
  referrers: "refererHost",
  countries: "countryName",
  devices: "deviceType",
  browsers: "userAgentBrowser",
  systems: "userAgentOS",
};

async function cloudflare(env, days) {
  if (!env.CF_API_TOKEN || !env.CF_ACCOUNT_ID) return { configured: false };
  const iso = (d) => d.toISOString().slice(0, 10);
  const to = new Date();
  const from = new Date(Date.now() - (days - 1) * 86400000);
  const site = env.CF_SITE_TAG ? `siteTag: ${JSON.stringify(String(env.CF_SITE_TAG))}` : `requestHost: ${JSON.stringify(HOST)}`;
  const f = `{ date_geq: "${iso(from)}", date_leq: "${iso(to)}", ${site} }`;
  const g = (alias, dim, limit, order) =>
    `${alias}: rumPageloadEventsAdaptiveGroups(filter: ${f}, limit: ${limit}, orderBy: [${order}]) { count sum { visits } dimensions { ${dim} } }`;

  const query = `{ viewer { accounts(filter: { accountTag: ${JSON.stringify(String(env.CF_ACCOUNT_ID))} }) {
    total: rumPageloadEventsAdaptiveGroups(filter: ${f}, limit: 1) { count sum { visits } }
    ${g("perDay", "date", 200, "date_ASC")}

    ${g("perHour", "datetimeHour", 5000, "datetimeHour_ASC")}
    ${Object.entries(DIMS).map(([a, d]) => g(a, d, a === "pages" ? 200 : 15, "count_DESC")).join("\n")}
  } } }`;

  const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: { authorization: `Bearer ${env.CF_API_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body || body.errors) {
    const msg = (body && body.errors && body.errors.map((e) => e.message).join("; ")) || `HTTP ${res.status}`;
    return { configured: true, error: msg };
  }
  const acc = (body.data && body.data.viewer && body.data.viewer.accounts && body.data.viewer.accounts[0]) || {};
  const rows = (list, dim) =>
    (list || []).map((r) => ({ key: dim ? r.dimensions[dim] : null, views: r.count, visits: (r.sum && r.sum.visits) || 0 }));
  const out = { configured: true, from: iso(from), to: iso(to), total: rows(acc.total)[0] || { views: 0, visits: 0 }, perDay: rows(acc.perDay, "date"), perHour: rows(acc.perHour, 'datetimeHour') };
  for (const [a, d] of Object.entries(DIMS)) out[a] = rows(acc[a], d);
  out.places = await places(env, days, HOST);
  return out;
}

// Steden en gemeenten uit de eigen teller (Analytics Engine, dataset sites_visits).
async function places(env, days, host) {
  if (!env.FC_VISITS) return { configured: false };
  const h = String(host).replace(/^www\./, '').replace(/'/g, '');
  const sql = `SELECT blob1 AS city, blob2 AS region, blob3 AS country, SUM(_sample_interval) AS views
    FROM sites_visits WHERE index1 = '${h}' AND timestamp > NOW() - INTERVAL '${Number(days)}' DAY
    GROUP BY city, region, country ORDER BY views DESC LIMIT 60 FORMAT JSON`;
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/analytics_engine/sql`, {
      method: 'POST', headers: { authorization: `Bearer ${env.CF_API_TOKEN}` }, body: sql,
    });
    const txt = await res.text();
    if (!res.ok) return { configured: true, error: txt.slice(0, 300) };
    const data = (JSON.parse(txt).data || []).map((r) => ({ city: r.city, region: r.region, country: r.country, views: Number(r.views) || 0 }));
    return { configured: true, rows: data };
  } catch (e) {
    return { configured: true, error: String(e).slice(0, 300) };
  }
}

// Aantal inschrijvers in de MailerLite-groep "Wonen in Frankrijk" (alleen lezen).
async function nieuwsbrief(env) {
  if (!env.MAILERLITE_API_KEY || !env.MAILERLITE_GROUP_ID) return { configured: false };
  const id = String(env.MAILERLITE_GROUP_ID);
  for (let page = 1; page <= 5; page++) {
    const res = await fetch(`https://connect.mailerlite.com/api/groups?limit=100&page=${page}`, {
      headers: { accept: "application/json", authorization: `Bearer ${env.MAILERLITE_API_KEY}` },
    });
    if (!res.ok) return { configured: true, error: `MailerLite HTTP ${res.status}` };
    const body = await res.json().catch(() => null);
    const list = (body && body.data) || [];
    const g = list.find((x) => String(x.id) === id);
    if (g) return { configured: true, name: g.name, active: g.active_count || 0, unconfirmed: g.unconfirmed_count || 0, unsubscribed: g.unsubscribed_count || 0 };
    if (list.length < 100) break;
  }
  return { configured: true, error: "Groep niet gevonden in MailerLite" };
}

// Ledencijfers uit Supabase (accounts op het Café): enkel totalen, via de functie cafe_ledencijfers.
const SUPABASE_URL = "https://mcqemnntiyvhpjlrtldf.supabase.co"; // zelfde project als static/assets/js/config.js
async function leden(env, days) {
  const key = String(env.SUPABASE_SECRET_KEY || "");
  if (!key) return { configured: false };
  const headers = { "content-type": "application/json", accept: "application/json", apikey: key };
  if (!key.startsWith("sb_")) headers.authorization = `Bearer ${key}`; // oudere service_role-sleutel (JWT)
  const res = await fetch(`${String(env.SUPABASE_URL || SUPABASE_URL)}/rest/v1/rpc/cafe_ledencijfers`, {
    method: "POST", headers, body: JSON.stringify({ dagen: days }),
  });
  const txt = await res.text();
  if (!res.ok) {
    const geenFunctie = res.status === 404 || /cafe_ledencijfers/.test(txt);
    return { configured: true, error: geenFunctie ? "Draai eerst supabase/ledencijfers.sql in Supabase (SQL Editor)." : `Supabase HTTP ${res.status}: ${txt.slice(0, 200)}` };
  }
  return { configured: true, ...JSON.parse(txt) };
}

// Ledenlijst (e-mailadressen) uit Supabase, plus of elk adres in de MailerLite-groep staat.
// Alleen achter de statscode; wordt pas geladen als je op "Toon ledenlijst" klikt.
async function ledenlijst(env) {
  const key = String(env.SUPABASE_SECRET_KEY || "");
  if (!key) return { configured: false };
  const headers = { "content-type": "application/json", accept: "application/json", apikey: key };
  if (!key.startsWith("sb_")) headers.authorization = `Bearer ${key}`;
  const res = await fetch(`${String(env.SUPABASE_URL || SUPABASE_URL)}/rest/v1/rpc/cafe_ledenlijst`, { method: "POST", headers, body: "{}" });
  const txt = await res.text();
  if (!res.ok) {
    const geenFunctie = res.status === 404 || /cafe_ledenlijst/.test(txt);
    return { configured: true, error: geenFunctie ? "Draai eerst de nieuwste supabase/ledencijfers.sql in Supabase (SQL Editor)." : `Supabase HTTP ${res.status}: ${txt.slice(0, 200)}` };
  }
  const rows = JSON.parse(txt) || [];
  const nb = await nieuwsbriefAdressen(env).catch(() => null);
  for (const r of rows) r.nieuwsbrief = nb ? nb.get(String(r.email || "").toLowerCase()) || "" : null;
  return { configured: true, rows, nieuwsbrief: Boolean(nb) };
}

// E-mailadres → status ("active", "unconfirmed", "unsubscribed", …) in de MailerLite-groep.
async function nieuwsbriefAdressen(env) {
  if (!env.MAILERLITE_API_KEY || !env.MAILERLITE_GROUP_ID) return null;
  const map = new Map();
  let cursor = "";
  for (let i = 0; i < 20; i++) {
    const res = await fetch(`https://connect.mailerlite.com/api/groups/${encodeURIComponent(String(env.MAILERLITE_GROUP_ID))}/subscribers?limit=1000${cursor ? "&cursor=" + encodeURIComponent(cursor) : ""}`, {
      headers: { accept: "application/json", authorization: `Bearer ${env.MAILERLITE_API_KEY}` },
    });
    if (!res.ok) return null;
    const body = await res.json();
    for (const sub of body.data || []) map.set(String(sub.email || "").toLowerCase(), sub.status || "");
    cursor = (body.meta && body.meta.next_cursor) || "";
    if (!cursor) break;
  }
  return map;
}

// ---------- pagina's ----------

const HEAD = `<!doctype html><html lang="nl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Statistieken · Wonen in Frankrijk</title>
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css">`;

function loginPage(error) {
  return html(`${HEAD}
<style>.st-login{max-width:420px;margin:0 auto;padding:64px 20px}.st-login h1{font-size:40px;margin-top:6px}.st-login form{display:flex;gap:10px;margin-top:20px}
.st-login input{flex:1;font:inherit;font-size:18px;padding:12px 14px;border:2px solid var(--line);border-radius:10px}</style>
</head><body><div class="tricolore" aria-hidden="true"></div><main><div class="st-login">
<p class="eyebrow">Intern</p><h1>Statistieken</h1>
<form method="post" action="/stats/"><input type="password" name="code" autocomplete="current-password" placeholder="Code" required aria-label="Code">
<button class="btn btn-rouge" type="submit">Openen</button></form>
${error ? '<p style="color:var(--rouge);font-weight:600;margin-top:12px">Verkeerde code.</p>' : ""}
</div></main></body></html>`, 401);
}

function statsPage() {
  return html(`${HEAD}
<style>
  .st { padding: 36px 20px 80px; }
  .st h1 { font-size: clamp(30px, 4vw, 42px); margin: 6px 0 4px; }
  .st h1 span { color: var(--terra); }
  .st-bar { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin: 14px 0 22px; }
  .st-bar button { font: inherit; font-size: 14px; padding: 7px 14px; border-radius: 999px; border: 1.5px solid var(--line); background: #fff; cursor: pointer; }
  .st-bar button[aria-pressed="true"] { background: var(--bleu-deep); color: #fff; border-color: var(--bleu-deep); }
  .st-note { font-size: 14px; color: var(--ink-soft); }
  .st-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-bottom: 22px; }
  .st-kpi { background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 16px 18px; }
  .st-kpi b { display: block; font-size: 30px; color: var(--bleu-deep); font-variant-numeric: tabular-nums; }
  .st-kpi span { font-size: 13px; color: var(--ink-soft); }
  .st-kpi.terra b { color: var(--terra); }
  .st-card { background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 18px 20px; margin-bottom: 16px; }
  .st-card h2 { font-size: 17px; margin: 0 0 12px; color: var(--bleu-deep); font-stretch: 100%; }
  .st-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; margin-bottom: 16px; }
  .st-grid .st-card { margin: 0; }
  .st-row { display: grid; grid-template-columns: 1fr auto; gap: 10px; font-size: 14px; padding: 5px 0; position: relative; }
  .st-row i { position: absolute; left: 0; top: 2px; bottom: 2px; background: rgba(200, 100, 59, .13); border-radius: 4px; z-index: 0; }
  .st-row span, .st-row em, .st-row a { position: relative; z-index: 1; padding: 0 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .st-row a { color: inherit; text-decoration: none; }
  .st-row a:hover { text-decoration: underline; }
  .st-row em { font-style: normal; font-variant-numeric: tabular-nums; color: var(--ink-soft); }
  .st-chart svg { width: 100%; height: 180px; display: block; }
  .st-err { background: #fff4f4; border-color: #f2c4c6; }
  .st-fm { margin-top: 26px; font-size: 14px; }
  .st-jump { display: flex; gap: 8px; flex-wrap: wrap; margin: 0 0 6px; }
  .st-jump a { font-size: 14px; padding: 6px 12px; border-radius: 999px; background: var(--terra); color: #fff; text-decoration: none; font-weight: 600; }
  .st-jump a.alt { background: #fff; color: var(--bleu-deep); border: 1.5px solid var(--line); }
  #accounts, #nieuwsbrief { scroll-margin-top: 16px; }
  .st-leden { width: 100%; border-collapse: collapse; font-size: 14px; margin-top: 10px; }
  .st-leden th, .st-leden td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--line); vertical-align: top; }
  .st-leden th { font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: var(--ink-soft); }
  .st-leden td.n { font-variant-numeric: tabular-nums; text-align: right; }
  .st-leden-wrap { overflow-x: auto; }
  .st-knop { font: inherit; font-size: 14px; padding: 7px 14px; border-radius: 999px; border: 1.5px solid var(--bleu-deep); background: #fff; color: var(--bleu-deep); cursor: pointer; margin-top: 12px; }
</style>
</head>
<body>
<div class="tricolore" aria-hidden="true"></div>
<main><div class="wrap st">
  <p class="eyebrow">Intern · niet geïndexeerd</p>
  <h1>Bezoekers <span>cafe.francemidi.com</span></h1>
  <nav class="st-jump" aria-label="Spring naar"><a href="#accounts">👥 Accounts en ledenlijst ↓</a><a class="alt" href="#nieuwsbrief">✉️ Nieuwsbrief ↓</a></nav>
  <div class="st-bar" id="range">
    <button data-d="7">7 dagen</button>
    <button data-d="30" aria-pressed="true">30 dagen</button>
    <button data-d="90">90 dagen</button>
    <span class="st-note" id="period"></span>
  </div>
  <div id="cf"><p class="st-note">Laden…</p></div>
  <div id="accounts"><div id="leden"></div></div>
  <div id="nieuwsbrief"><div id="nb"></div></div>
  <p class="st-fm"><a href="https://francemidi.com/stats/" target="_blank" rel="noopener">Statistieken van francemidi.com en de subdomeinen</a></p>
</div></main>

<script>
(function () {
  try { localStorage.setItem('wif_nocount', '1'); } catch (e) {}
  var nf = new Intl.NumberFormat('nl-BE');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var RUBRIEK = { '': 'Startpagina', huis: 'Huis', administratie: 'Administratie', gezondheid: 'Gezondheid', 'dagelijks-leven': 'Dagelijks leven', vervoer: 'Vervoer', werk: 'Werk', onderwijs: 'Onderwijs', gemeente: 'Gemeente', 'dieren-natuur': 'Dieren & natuur', 'streek-cultuur': 'Streek & cultuur', sos: 'SOS', taal: 'Frans leren (taaltools)', budget: 'Budget', zoeken: 'Zoeken', 'mijn-lijst': 'Mijn lijst', nieuwsbrief: 'Nieuwsbrief', over: 'Over', privacy: 'Privacy' };

  var TALEN = { nl: 'Nederlands', fr: 'Frans', en: 'Engels', de: 'Duits' };
  // Rubriekslugs uit i18n/fr.mjs en i18n/en.mjs → Nederlandse sleutel (aanvullen bij een nieuwe taal).
  var SLUG_NL = { logement: 'huis', housing: 'huis', administration: 'administratie', paperwork: 'administratie', sante: 'gezondheid', health: 'gezondheid',
    'vie-quotidienne': 'dagelijks-leven', 'daily-life': 'dagelijks-leven', transports: 'vervoer', transport: 'vervoer', travail: 'werk', work: 'werk',
    ecole: 'onderwijs', school: 'onderwijs', commune: 'gemeente', 'animaux-nature': 'dieren-natuur', 'animals-nature': 'dieren-natuur', 'region-culture': 'streek-cultuur',
    'a-propos': 'over', about: 'over', confidentialite: 'privacy', soutenir: 'steun', support: 'steun', recherche: 'zoeken', search: 'zoeken' };
  RUBRIEK.steun = 'Steun';
  function perTaal(pages) {
    var sum = {};
    (pages || []).forEach(function (p) {
      var seg = String(p.key || '/').split('/')[1] || '';
      var name = TALEN[seg] || 'Zonder taal (startpagina, stats…)';
      sum[name] = (sum[name] || 0) + p.views;
    });
    return Object.keys(sum).map(function (k) { return { key: k, views: sum[k] }; }).sort(function (a, b) { return b.views - a.views; });
  }

  function list(rows, label, max, link) {
    rows = (rows || []).slice(0, max || 15);
    if (!rows.length) return '<p class="st-note">Nog geen gegevens.</p>';
    var top = Math.max.apply(null, rows.map(function (r) { return r.views; })) || 1;
    return rows.map(function (r) {
      var k = label ? label(r.key) : r.key;
      var txt = link ? '<a href="' + esc(r.key) + '" target="_blank" rel="noopener" title="' + esc(k) + '">' + esc(k) + '</a>' : '<span title="' + esc(k) + '">' + esc(k) + '</span>';
      return '<div class="st-row"><i style="width:' + (r.views / top * 100).toFixed(1) + '%"></i>' + txt + '<em>' + nf.format(r.views) + '</em></div>';
    }).join('');
  }

  function perRubriek(pages) {
    var sum = {};
    (pages || []).forEach(function (p) {
      var delen = String(p.key || '/').split('/');
      if (TALEN[delen[1]]) delen.splice(1, 1); // /nl/huis/… → huis
      var seg = delen[1] || '';
      seg = SLUG_NL[seg] || seg; // Franse/Engelse rubrieknaam → zelfde rubriek als in het Nederlands
      var name = RUBRIEK[seg] || 'Andere';
      sum[name] = (sum[name] || 0) + p.views;
    });
    return Object.keys(sum).map(function (k) { return { key: k, views: sum[k] }; }).sort(function (a, b) { return b.views - a.views; });
  }

  function chart(rows, from, to) {
    var map = {}; (rows || []).forEach(function (r) { map[r.key] = r; });
    var days = [], d = new Date(from + 'T00:00:00Z'), end = new Date(to + 'T00:00:00Z');
    while (d <= end) { var k = d.toISOString().slice(0, 10); days.push({ k: k, v: map[k] ? map[k].visits : 0, p: map[k] ? map[k].views : 0 }); d = new Date(d.getTime() + 86400000); }
    var W = 800, H = 180, pad = 24, max = Math.max(1, Math.max.apply(null, days.map(function (x) { return x.p; })));
    var bw = (W - pad) / days.length;
    var bars = days.map(function (x, i) {
      var hp = (x.p / max) * (H - pad), hv = (x.v / max) * (H - pad);
      var lbl = x.k.slice(8, 10) + '/' + x.k.slice(5, 7) + ': ' + x.v + ' bezoeken, ' + x.p + ' paginaweergaven';
      return '<g><title>' + lbl + '</title><rect x="' + (pad + i * bw + 1) + '" y="' + (H - pad - hp) + '" width="' + Math.max(1, bw - 2) + '" height="' + hp + '" fill="rgba(200,100,59,.25)"/>' +
             '<rect x="' + (pad + i * bw + 1) + '" y="' + (H - pad - hv) + '" width="' + Math.max(1, bw - 2) + '" height="' + hv + '" fill="#1b2f6e"/></g>';
    }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Bezoeken per dag">' +
      '<text x="0" y="12" font-size="11" fill="#888">' + max + '</text>' + bars +
      '<text x="' + pad + '" y="' + (H - 6) + '" font-size="11" fill="#888">' + from.slice(8) + '/' + from.slice(5, 7) + '</text>' +
      '<text x="' + W + '" y="' + (H - 6) + '" font-size="11" fill="#888" text-anchor="end">' + to.slice(8) + '/' + to.slice(5, 7) + '</text></svg>' +
      '<p class="st-note">Donkerblauw = bezoeken, terracotta = paginaweergaven. Beweeg over een dag voor de cijfers.</p>';
  }

  function bars(vals, labels, aria, note) {
    var W = 800, H = 150, pad = 18, max = Math.max.apply(null, vals) || 1, bw = W / vals.length;
    var b = vals.map(function (v, i) {
      var h = v / max * (H - pad - 14);
      return '<g><title>' + labels[i] + ': ' + v + ' weergaven</title><rect x="' + (i * bw + 2) + '" y="' + (H - pad - h) + '" width="' + (bw - 4) + '" height="' + h + '" fill="#d9622b" rx="2"/>' +
        '<text x="' + (i * bw + bw / 2) + '" y="' + (H - 4) + '" font-size="11" fill="#888" text-anchor="middle">' + labels[i] + '</text></g>';
    }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + aria + '">' + b + '</svg><p class="st-note">' + note + '</p>';
  }
  function timeCharts(rows) {
    var hrs = new Array(24).fill(0), wd = new Array(7).fill(0);
    var fH = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', hour12: false });
    var fW = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Paris', weekday: 'short' });
    var wmap = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
    (rows || []).forEach(function (r) {
      var d = new Date(r.key); if (isNaN(d)) return;
      hrs[parseInt(fH.format(d), 10) % 24] += r.views; wd[wmap[fW.format(d)]] += r.views;
    });
    if (!hrs.some(Boolean)) return '';
    var hl = hrs.map(function (_, i) { return i + 'u'; });
    var best = hrs.indexOf(Math.max.apply(null, hrs)), bestD = wd.indexOf(Math.max.apply(null, wd));
    var dn = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
    return '<div class="st-grid">' +
      '<div class="st-card st-chart"><h2>Per uur van de dag</h2>' + bars(hrs, hl, 'Paginaweergaven per uur', 'Franse tijd. Drukst rond ' + best + 'u.') + '</div>' +
      '<div class="st-card st-chart"><h2>Per dag van de week</h2>' + bars(wd, ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'], 'Paginaweergaven per weekdag', 'Drukste dag: ' + dn[bestD] + '.') + '</div>' +
    '</div>';
  }
  function placesCard(p) {
    if (!p || !p.configured) return '<div class="st-card"><h2>Steden en gemeenten</h2><p class="st-note">Nog niet gekoppeld: voeg in Cloudflare de Analytics Engine-binding FC_VISITS toe (dataset sites_visits). Daarna worden bezoeken per gemeente geteld.</p></div>';
    if (p.error) return '<div class="st-card"><h2>Steden en gemeenten</h2><p class="st-note">Nog geen gegevens of fout: ' + esc(p.error) + '</p></div>';
    var rows = (p.rows || []).map(function (r) {
      var k = (r.city || 'Onbekend') + (r.region ? ' (' + r.region + ')' : '') + (r.country && r.country !== 'FR' ? ' · ' + r.country : '');
      return { key: k, views: r.views };
    });
    return '<div class="st-card"><h2>Steden en gemeenten</h2>' + list(rows, null, 30) +
      '<p class="st-note">Bij benadering, op basis van het netwerk van de bezoeker (bij mobiel internet soms de stad van de provider). Bezoeken vanuit een browser waarin je deze statistieken al eens opende, tellen niet mee.</p></div>';
  }

  var devices = { desktop: 'Computer', mobile: 'Smartphone', tablet: 'Tablet' };
  var refLabel = function (h) { return h ? h.replace(/^www\\./, '') : 'Rechtstreeks / onbekend'; };

  function renderCf(cf) {
    var el = document.getElementById('cf');
    if (!cf || !cf.configured) {
      el.innerHTML = '<div class="st-card st-err"><h2>Cloudflare-statistieken nog niet gekoppeld</h2><p class="st-note">Zet in Cloudflare (Worker woneninfrankrijk → Settings → Variables and Secrets) de secrets CF_API_TOKEN en CF_ACCOUNT_ID, dezelfde als bij francemidi.com. Daarna verschijnen hier bezoekers, herkomst, landen en toestellen.</p></div>';
      return;
    }
    if (cf.error) {
      el.innerHTML = '<div class="st-card st-err"><h2>Cloudflare gaf een fout</h2><p class="st-note">' + esc(cf.error) + '</p></div>';
      return;
    }
    document.getElementById('period').textContent = cf.from.split('-').reverse().join('/') + ' – ' + cf.to.split('-').reverse().join('/');
    var t = cf.total, pv = t.visits ? (t.views / t.visits).toFixed(1).replace('.', ',') : '–';
    var leeg = !t.views ? '<div class="st-card st-err"><h2>Nog geen bezoekers gemeten</h2><p class="st-note">Staat Web Analytics al aan voor cafe.francemidi.com? Cloudflare → Analytics &amp; Logs → Web Analytics → Add a site → francemidi.com (automatische installatie). Cijfers verschijnen vanaf dan, niet met terugwerkende kracht.</p></div>' : '';
    el.innerHTML = leeg +
      '<div class="st-kpis" id="kpis">' +
        '<div class="st-kpi"><b>' + nf.format(t.visits) + '</b><span>bezoeken</span></div>' +
        '<div class="st-kpi"><b>' + nf.format(t.views) + '</b><span>paginaweergaven</span></div>' +
        '<div class="st-kpi"><b>' + pv + '</b><span>pagina’s per bezoek</span></div>' +
      '</div>' +
      '<div class="st-card st-chart"><h2>Per dag</h2>' + chart(cf.perDay, cf.from, cf.to) + '</div>' +
      timeCharts(cf.perHour) +
      '<div class="st-grid">' +
        '<div class="st-card"><h2>Meest bekeken pagina’s</h2>' + list(cf.pages, null, 25, true) + '</div>' +
        '<div class="st-card"><h2>Per rubriek</h2>' + list(perRubriek(cf.pages), null, 20) + '<p class="st-note">Alle talen samen.</p><h2 style="margin-top:18px">Per taal</h2>' + list(perTaal(cf.pages), null, 6) + '</div>' +
      '</div>' +
      '<div class="st-grid">' +
        '<div class="st-card"><h2>Waar komen ze vandaan</h2>' + list(cf.referrers, refLabel) + '</div>' +
        placesCard(cf.places) +
        '<div class="st-card"><h2>Landen</h2>' + list(cf.countries) + '</div>' +
        '<div class="st-card"><h2>Toestellen</h2>' + list(cf.devices, function (k) { return devices[k] || k; }) +
          '<h2 style="margin-top:18px">Browsers</h2>' + list(cf.browsers, null, 6) +
          '<h2 style="margin-top:18px">Systemen</h2>' + list(cf.systems, null, 6) + '</div>' +
      '</div>';
  }

  function renderLeden(l, days) {
    var el = document.getElementById('leden');
    if (!l || !l.configured) {
      el.innerHTML = '<div class="st-card"><h2>Accounts</h2><p class="st-note">Nog niet gekoppeld: draai <code>supabase/ledencijfers.sql</code> in Supabase (SQL Editor) en zet in Cloudflare het secret SUPABASE_SECRET_KEY (Supabase → Project Settings → API Keys → secret key).</p></div>';
      return;
    }
    if (l.error) { el.innerHTML = '<div class="st-card st-err"><h2>Accounts</h2><p class="st-note">' + esc(l.error) + '</p></div>'; return; }
    var k = function (v, t, cls) { return '<div class="st-kpi' + (cls ? ' ' + cls : '') + '"><b>' + nf.format(v || 0) + '</b><span>' + t + '</span></div>'; };
    var maanden = (l.per_maand || []).slice();
    while (maanden.length > 1 && !maanden[0].aantal) maanden.shift(); // lege maanden vóór de eerste account weglaten
    var mn = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
    var grafiek = maanden.length > 1 ? '<div class="st-chart" style="margin-top:14px">' + bars(maanden.map(function (m) { return m.aantal; }), maanden.map(function (m) { return mn[parseInt(m.maand.slice(5), 10) - 1]; }), 'Nieuwe accounts per maand', 'Nieuwe accounts per maand (laatste 12 maanden).').split(' weergaven</title>').join(' accounts</title>') + '</div>' : '';
    el.innerHTML = '<div class="st-card"><h2>Accounts (aangemeld op het Café, totaal sinds de start)</h2>' +
      '<div class="st-kpis" style="margin:0 0 12px">' +
        k(l.totaal, 'accounts', 'terra') + k(l.nieuw, 'nieuw, laatste ' + days + ' dagen') + k(l.actief, 'ingelogd, laatste ' + days + ' dagen') +
      '</div><div class="st-kpis" style="margin:0">' +
        k(l.leerpad, 'volgen het leerpad Frans') + k(l.leerpad_actief, 'leerpad gebruikt, laatste ' + days + ' dagen') + k(l.lessen_klaar, 'lessen voltooid (samen)') +
        k(l.woorden, 'bewaren woorden in Mijn lijst') + k(l.community, 'doen mee in de community') +
      '</div>' + grafiek +
      '<p class="st-note">' + nf.format(l.bevestigd || 0) + ' van de ' + nf.format(l.totaal || 0) + ' bevestigden hun e-mailadres of logden al eens in; ' + nf.format(l.google || 0) + ' via Google. Een account komt niet automatisch op de nieuwsbrief: alleen wie het vakje aanvinkt, komt in MailerLite (blok hieronder).</p>' +
      '<button class="st-knop" id="toon-leden" type="button">Toon ledenlijst (e-mailadressen)</button><div id="ledenlijst"></div></div>';
    document.getElementById('toon-leden').addEventListener('click', laadLeden);
  }

  var NB = { active: 'ja', unconfirmed: 'nog bevestigen', unsubscribed: 'uitgeschreven', bounced: 'bounce', junk: 'spam' };
  var datum = function (s) { return s ? new Date(s).toLocaleDateString('nl-BE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Paris' }) : '–'; };
  function laadLeden() {
    var knop = document.getElementById('toon-leden'), el = document.getElementById('ledenlijst');
    if (el.dataset.geladen) { // al geladen: gewoon open- of dichtvouwen
      el.hidden = !el.hidden;
      knop.textContent = el.hidden ? 'Toon ledenlijst (e-mailadressen)' : 'Verberg ledenlijst';
      return;
    }
    knop.disabled = true; knop.textContent = 'Laden…';
    fetch('/stats/leden', { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        el.dataset.geladen = '1';
        knop.disabled = false; knop.textContent = 'Verberg ledenlijst';
        if (!d || !d.configured) { el.innerHTML = '<p class="st-note">Nog niet gekoppeld (SUPABASE_SECRET_KEY ontbreekt).</p>'; return; }
        if (d.error) { el.innerHTML = '<p class="st-note" style="color:var(--rouge)">' + esc(d.error) + '</p>'; return; }
        var rows = d.rows || [];
        if (!rows.length) { el.innerHTML = '<p class="st-note">Nog geen accounts.</p>'; return; }
        var nbTxt = function (r) { return d.nieuwsbrief ? (r.nieuwsbrief ? (NB[r.nieuwsbrief] || r.nieuwsbrief) : 'nee') : '?'; };
        el.innerHTML = '<div class="st-leden-wrap"><table class="st-leden"><thead><tr><th>E-mail</th><th>Naam</th><th>Aangemaakt</th><th>Laatst ingelogd</th><th>Via</th><th>Nieuwsbrief</th><th>Lessen</th><th>Woorden</th></tr></thead><tbody>' +
          rows.map(function (r) {
            return '<tr><td>' + esc(r.email) + (r.bevestigd ? '' : ' <span class="st-note">(niet bevestigd)</span>') + '</td><td>' + esc(r.naam || '') + '</td><td>' + datum(r.aangemaakt) + '</td><td>' + datum(r.login) + '</td><td>' + (r.google ? 'Google' : 'e-mail') + '</td><td>' + esc(nbTxt(r)) + '</td><td class="n">' + nf.format(r.lessen || 0) + '</td><td class="n">' + nf.format(r.woorden || 0) + '</td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<p class="st-note">Nieuwsbrief = staat in de MailerLite-groep. Mail alleen wie daar "ja" heeft: de anderen gaven geen toestemming voor mailings. <a href="#" id="leden-csv">Download als CSV</a></p>';
        document.getElementById('leden-csv').addEventListener('click', function (e) {
          e.preventDefault();
          var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
          var csv = ['email;naam;aangemaakt;laatst_ingelogd;via;nieuwsbrief;lessen;woorden'].concat(rows.map(function (r) {
            return [r.email, r.naam || '', datum(r.aangemaakt), datum(r.login), r.google ? 'Google' : 'e-mail', nbTxt(r), r.lessen || 0, r.woorden || 0].map(q).join(';');
          })).join('\\n');
          var a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
          a.download = 'cafe-leden-' + new Date().toISOString().slice(0, 10) + '.csv';
          a.click();
        });
      })
      .catch(function (e) { el.innerHTML = '<p class="st-note">Kon niet laden: ' + esc(e) + '</p>'; });
  }

  function renderNb(nb) {
    var el = document.getElementById('nb');
    if (!nb || !nb.configured) { el.innerHTML = ''; return; }
    if (nb.error) { el.innerHTML = '<div class="st-card st-err"><h2>Nieuwsbrief</h2><p class="st-note">' + esc(nb.error) + '</p></div>'; return; }
    el.innerHTML = '<div class="st-card"><h2>Nieuwsbrief “' + esc(nb.name) + '” (MailerLite, totaal sinds de start)</h2><div class="st-kpis" style="margin:0">' +
      '<div class="st-kpi terra"><b>' + nf.format(nb.active) + '</b><span>actieve inschrijvers</span></div>' +
      '<div class="st-kpi"><b>' + nf.format(nb.unconfirmed) + '</b><span>nog niet bevestigd</span></div>' +
      '<div class="st-kpi"><b>' + nf.format(nb.unsubscribed) + '</b><span>uitgeschreven</span></div></div></div>';
  }

  var gesprongen = false;
  function spring() {
    if (gesprongen || !location.hash) return;
    var doel = document.getElementById(location.hash.slice(1));
    if (doel) { gesprongen = true; doel.scrollIntoView(); }
  }
  var cur = '30';
  function load() {
    [].forEach.call(document.querySelectorAll('#range button'), function (x) { x.setAttribute('aria-pressed', x.dataset.d === cur ? 'true' : 'false'); });
    document.getElementById('cf').innerHTML = '<p class="st-note">Laden…</p>';
    fetch('/stats/data?days=' + cur, { credentials: 'same-origin' })
      .then(function (r) { if (r.status === 401) { location.reload(); return null; } return r.json(); })
      .then(function (d) { if (!d) return; renderCf(d.cf); renderLeden(d.leden, d.days); renderNb(d.nieuwsbrief); spring(); })
      .catch(function (e) { document.getElementById('cf').innerHTML = '<p class="st-note">Kon niet laden: ' + esc(e) + '</p>'; });
  }
  document.getElementById('range').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    cur = b.dataset.d; load();
  });
  load();
})();
</script>
</body>
</html>`);
}

// ---------- route ----------

export async function stats(request, env) {
  const url = new URL(request.url);
  const code = String(env.STATS_CODE || "");
  if (!code) return html("STATS_CODE is nog niet ingesteld in Cloudflare.", 503);
  const good = await token(code);

  if (request.method === "POST" && (url.pathname === "/stats/" || url.pathname === "/stats")) {
    const form = await request.formData().catch(() => null);
    const given = String((form && form.get("code")) || "");
    if (given && (await token(given)) === good) {
      return new Response(null, {
        status: 303,
        headers: {
          location: "/stats/",
          "cache-control": "no-store",
          "set-cookie": `${COOKIE}=${good}; Path=/stats; Max-Age=7776000; HttpOnly; Secure; SameSite=Strict`,
        },
      });
    }
    await new Promise((r) => setTimeout(r, 800));
    return loginPage(true);
  }

  if (readCookie(request) !== good) {
    return /^\/stats\/(data|leden)/.test(url.pathname) ? json({ error: "niet ingelogd" }, 401) : loginPage(false);
  }

  if (url.pathname.startsWith("/stats/leden")) {
    return json(await ledenlijst(env).catch((e) => ({ configured: true, error: String(e) })));
  }

  if (url.pathname.startsWith("/stats/data")) {
    const days = Math.min(Math.max(parseInt(url.searchParams.get("days") || "30", 10) || 30, 1), 180);
    const [cf, nb, ld] = await Promise.all([
      cloudflare(env, days).catch((e) => ({ configured: true, error: String(e) })),
      nieuwsbrief(env).catch((e) => ({ configured: true, error: String(e) })),
      leden(env, days).catch((e) => ({ configured: true, error: String(e) })),
    ]);
    return json({ days, host: HOST, cf, leden: ld, nieuwsbrief: nb });
  }

  if (url.pathname === "/stats") return Response.redirect(new URL("/stats/", url).toString(), 301);
  return statsPage();
}
