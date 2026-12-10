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

const HOOFDDOMEIN = "woneninfrankrijk.fr";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // www en andere hostnamen op onze zone → hoofddomein (301, pad en query behouden)
    if (url.hostname === "www." + HOOFDDOMEIN) {
      url.hostname = HOOFDDOMEIN;
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname === "/api/nieuwsbrief") return inschrijven(request, env);
    if (url.pathname === "/api/v") return countVisit(request, env, [HOOFDDOMEIN]);
    if (url.pathname === "/stats" || url.pathname.startsWith("/stats/")) return stats(request, env);

    const res = await env.ASSETS.fetch(request);

    // workers.dev (productie en previews) niet laten indexeren: zoekmachines
    // moeten alleen woneninfrankrijk.fr tonen.
    if (url.hostname.endsWith(".workers.dev")) {
      const kopie = new Response(res.body, res);
      kopie.headers.set("x-robots-tag", "noindex");
      return kopie;
    }
    return res;
  },
};
