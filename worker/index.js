// Cloudflare Worker: serveert de statische site (dist/), de API-route voor de
// nieuwsbrief en de interne statistiekenpagina /stats/ (zie stats.js). Inschrijvingen gaan naar MailerLite.
//
// Nodige instellingen in Cloudflare (Worker → Settings → Variables and Secrets):
//   MAILERLITE_API_KEY   (secret)  API-token uit MailerLite → Integrations → API
//   MAILERLITE_GROUP_ID  (tekst)   ID van de groep "Wonen in Frankrijk"
//
// Zonder die instellingen antwoordt de route met 503 en toont het formulier
// een nette foutmelding.

import { stats } from "./stats.js";
import { countVisit } from "./visits.js";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function inschrijven(request, env) {
  if (request.method !== "POST") return reply(405, { ok: false, fout: "Alleen POST" });
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return reply(403, { ok: false, fout: "Andere site" });

  let data;
  try { data = await request.json(); } catch { return reply(400, { ok: false, fout: "Ongeldige aanvraag" }); }

  const email = String(data.email || "").trim().toLowerCase();
  const naam = String(data.naam || "").trim().slice(0, 80);
  const bron = String(data.bron || "").trim().slice(0, 120);
  if (data.website) return reply(200, { ok: true }); // honeypot: bots vullen dit veld in
  if (!EMAIL_RE.test(email) || email.length > 200) return reply(400, { ok: false, fout: "Dat e-mailadres lijkt niet te kloppen." });
  if (data.toestemming !== true) return reply(400, { ok: false, fout: "Vink het vakje aan om je in te schrijven." });

  if (!env.MAILERLITE_API_KEY || !env.MAILERLITE_GROUP_ID) return reply(503, { ok: false, fout: "Inschrijven lukt nog niet. Probeer het later opnieuw." });

  const body = {
    email,
    groups: [String(env.MAILERLITE_GROUP_ID)],
    ip_address: request.headers.get("cf-connecting-ip") || undefined,
    fields: { ...(naam ? { name: naam } : {}), ...(bron ? { bron } : {}) },
  };
  const res = await fetch("https://connect.mailerlite.com/api/subscribers", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json", authorization: `Bearer ${env.MAILERLITE_API_KEY}` },
    body: JSON.stringify(body),
  });
  // 201 = nieuw adres (krijgt de double opt-in-mail als die in MailerLite aanstaat),
  // 200 = adres bestond al in MailerLite (bv. via een andere France Midi-site): geen bevestigingsmail.
  if (res.status === 201) return reply(200, { ok: true, nieuw: true });
  if (res.status === 200) return reply(200, { ok: true, nieuw: false });
  console.log("MailerLite", res.status, (await res.text()).slice(0, 300));
  return reply(502, { ok: false, fout: "Er ging iets mis. Probeer het later opnieuw." });
}

const HOOFDDOMEIN = "cafe.francemidi.com";
const OUDE_DOMEINEN = ["woneninfrankrijk.fr", "www.woneninfrankrijk.fr"];
const TAAL = "nl"; // oorspronkelijke taal: oude adressen zonder taal gaan hierheen
// Talen die af zijn en die de startpagina volgens de browser kiest. Zelfde lijst als `live` in scripts/build.mjs.
const LIVE = ["nl", "fr", "en"];
// Bestanden die voor alle talen dezelfde zijn en dus niet onder /nl/ staan.
const GEDEELD = /^\/(assets|og|audio|data|themakaarten|api|stats|sw\.js|manifest(-\w+)?\.webmanifest|offline-lijst\.json|zoek-index(-\w+)?\.json|sitemap\.xml|robots\.txt|llms(-full)?\.txt|404\.html|favicon\.ico|\.well-known|__wif)/;

// Taal voor de startpagina: eerst de keuze uit de taalkiezer (cookie), dan de taal van de browser.
// Nederlands, Frans en Duits naar hun eigen versie; alle andere talen naar Engels (zodra live).
function kiesTaal(request) {
  const cookie = (request.headers.get("cookie") || "").match(/(?:^|;\s*)taal=(\w+)/)?.[1];
  if (cookie && LIVE.includes(cookie)) return cookie;
  const voorkeur = (request.headers.get("accept-language") || "")
    .split(",")
    .map((d) => { const [tag, q] = d.trim().split(";q="); return { t: tag.slice(0, 2).toLowerCase(), q: q ? parseFloat(q) : 1 }; })
    .filter((x) => x.t)
    .sort((a, b) => b.q - a.q);
  for (const { t } of voorkeur) if (LIVE.includes(t)) return t;
  return LIVE.includes("en") ? "en" : TAAL;
}
const isTaalPad = (p) => /^\/(nl|fr|en|de)(\/|$)/.test(p);
// Oud pad (zonder taal) → nieuw pad: /huis/ wordt /nl/huis/, gedeelde bestanden blijven.
const nieuwPad = (p) => (p === "/" ? `/${TAAL}/` : GEDEELD.test(p) || isTaalPad(p) ? p : `/${TAAL}${p}`);

// Service worker voor het oude domein: wist de offline-cache, schrijft zich uit en
// laadt open vensters opnieuw op het nieuwe adres.
const OPRUIM_SW = `self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: "window" })) {
    const u = new URL(c.url);
    c.navigate("https://${HOOFDDOMEIN}" + (u.pathname === "/" ? "/${TAAL}/" : "/${TAAL}" + u.pathname));
  }
})()));`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // woneninfrankrijk.fr is verhuisd naar cafe.francemidi.com: elke pagina 301 naar haar nieuwe adres.
    if (OUDE_DOMEINEN.includes(url.hostname)) {
      // Wie de oude app op zijn gsm heeft: die service worker ruimt zichzelf op en stuurt door.
      if (url.pathname === "/sw.js") return new Response(OPRUIM_SW, { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-cache" } });
      // Formulieren op nog openstaande oude pagina's blijven werken.
      if (url.pathname === "/api/nieuwsbrief") return inschrijven(request, env);
      if (url.pathname === "/api/v") return new Response(null, { status: 204 });
      return Response.redirect(`https://${HOOFDDOMEIN}${nieuwPad(url.pathname)}${url.search}`, 301);
    }

    // Startpagina: naar de taal van de bezoeker (302, varieert per browsertaal en cookie).
    if (url.pathname === "/") {
      const r = new Response(null, { status: 302, headers: { location: `${url.origin}/${kiesTaal(request)}/${url.search}`, vary: "accept-language, cookie", "cache-control": "private, no-store" } });
      return r;
    }
    if (/^\/(nl|fr|en|de)$/.test(url.pathname)) return Response.redirect(`${url.origin}${url.pathname}/${url.search}`, 301);
    // Beheer heet op alle France Midi-sites /beheer/: /admin (ook /nl/admin/) verwijst blijvend door.
    if (/^(\/(nl|fr|en|de))?\/admin(\/.*)?$/.test(url.pathname)) return Response.redirect(`${url.origin}/${TAAL}/beheer/${url.search}`, 301);
    // Oude adressen zonder taal op het nieuwe domein (bv. gedeelde links): naar /nl/…
    if (!GEDEELD.test(url.pathname) && !isTaalPad(url.pathname)) {
      return Response.redirect(`${url.origin}${nieuwPad(url.pathname)}${url.search}`, 301);
    }

    if (url.pathname === "/api/nieuwsbrief") return inschrijven(request, env);
    if (url.pathname === "/api/v") return countVisit(request, env, [HOOFDDOMEIN]);
    if (url.pathname === "/stats" || url.pathname.startsWith("/stats/")) return stats(request, env);

    // AI-agents: wie om Markdown vraagt, krijgt de Markdown-versie van een artikel (index.md naast index.html).
    const wilMd = /text\/markdown/i.test(request.headers.get("accept") || "");
    if (wilMd && url.pathname.endsWith("/")) {
      const md = await env.ASSETS.fetch(new Request(`${url.origin}${url.pathname}index.md`, request));
      if (md.ok) return new Response(md.body, { headers: { "content-type": "text/markdown; charset=utf-8", vary: "accept", "x-robots-tag": "noindex", "x-markdown-tokens": String(Math.ceil(Number(md.headers.get("content-length") || 0) / 4)) } });
    }

    let res = await env.ASSETS.fetch(request);
    if (url.pathname.endsWith(".md") && res.ok) {
      res = new Response(res.body, res);
      res.headers.set("content-type", "text/markdown; charset=utf-8");
      res.headers.set("x-robots-tag", "noindex");
    }
    if (/^\/llms(-full)?\.txt$/.test(url.pathname) && res.ok) {
      res = new Response(res.body, res);
      res.headers.set("content-type", "text/plain; charset=utf-8");
    }
    // Startpagina's per taal: wijs agents de weg naar llms.txt en de sitemap.
    if (/^\/(nl|fr|en|de)\/$/.test(url.pathname) && res.ok) {
      res = new Response(res.body, res);
      res.headers.set("link", '</llms.txt>; rel="describedby"; type="text/plain", </sitemap.xml>; rel="sitemap"; type="application/xml"');
      if (wilMd) res.headers.append("vary", "accept");
    }

    // workers.dev (productie en previews) niet laten indexeren: zoekmachines
    // moeten alleen cafe.francemidi.com tonen.
    if (url.hostname.endsWith(".workers.dev")) {
      const kopie = new Response(res.body, res);
      kopie.headers.set("x-robots-tag", "noindex");
      return kopie;
    }
    return res;
  },
};
