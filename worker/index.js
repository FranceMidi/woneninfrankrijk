// Cloudflare Worker: serveert de statische site (dist/) en één API-route
// voor de nieuwsbrief. Inschrijvingen gaan naar MailerLite.
//
// Nodige instellingen in Cloudflare (Worker → Settings → Variables and Secrets):
//   MAILERLITE_API_KEY   (secret)  API-token uit MailerLite → Integrations → API
//   MAILERLITE_GROUP_ID  (tekst)   ID van de groep "Wonen in Frankrijk"
//
// Zonder die instellingen antwoordt de route met 503 en toont het formulier
// een nette foutmelding.

// Messages in Dutch (woneninfrankrijk.fr) or English (midifrance.com, TAAL = "en" in wrangler.en.jsonc).
const BERICHTEN = {
  nl: { post: "Alleen POST", andereSite: "Andere site", ongeldig: "Ongeldige aanvraag", email: "Dat e-mailadres lijkt niet te kloppen.", vinkje: "Vink het vakje aan om je in te schrijven.", nietKlaar: "Inschrijven lukt nog niet. Probeer het later opnieuw.", fout: "Er ging iets mis. Probeer het later opnieuw." },
  en: { post: "POST only", andereSite: "Other site", ongeldig: "Invalid request", email: "That email address doesn't look right.", vinkje: "Please tick the box to sign up.", nietKlaar: "Signing up isn't available yet. Please try again later.", fout: "Something went wrong. Please try again later." },
};

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function inschrijven(request, env) {
  const t = BERICHTEN[env.TAAL] || BERICHTEN.nl;
  if (request.method !== "POST") return reply(405, { ok: false, fout: t.post });
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return reply(403, { ok: false, fout: t.andereSite });

  let data;
  try { data = await request.json(); } catch { return reply(400, { ok: false, fout: t.ongeldig }); }

  const email = String(data.email || "").trim().toLowerCase();
  const naam = String(data.naam || "").trim().slice(0, 80);
  const bron = String(data.bron || "").trim().slice(0, 120);
  if (data.website) return reply(200, { ok: true }); // honeypot: bots vullen dit veld in
  if (!EMAIL_RE.test(email) || email.length > 200) return reply(400, { ok: false, fout: t.email });
  if (data.toestemming !== true) return reply(400, { ok: false, fout: t.vinkje });

  if (!env.MAILERLITE_API_KEY || !env.MAILERLITE_GROUP_ID) return reply(503, { ok: false, fout: t.nietKlaar });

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
  return reply(502, { ok: false, fout: t.fout });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const HOOFDDOMEIN = env.HOOFDDOMEIN || "woneninfrankrijk.fr";

    // www en andere hostnamen op onze zone → hoofddomein (301, pad en query behouden)
    if (url.hostname === "www." + HOOFDDOMEIN) {
      url.hostname = HOOFDDOMEIN;
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname === "/api/nieuwsbrief") return inschrijven(request, env);

    const res = await env.ASSETS.fetch(request);

    // workers.dev (productie en previews) niet laten indexeren: zoekmachines
    // moeten alleen het hoofddomein tonen.
    if (url.hostname.endsWith(".workers.dev")) {
      const kopie = new Response(res.body, res);
      kopie.headers.set("x-robots-tag", "noindex");
      return kopie;
    }
    return res;
  },
};
