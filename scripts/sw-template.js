// Service worker van France Midi Café (cafe.francemidi.com) (offline-app). Gebouwd door scripts/build.mjs:
// bovenaan zet de build `const VERSIE = "..."`. Niet rechtstreeks in dist/ aanpassen.
//
// Caches
//   wif-kern    pagina's, CSS/JS, data, lettertypes, iconen (sleutel = pad zonder ?v=)
//   wif-audio   opgenomen uitspraak (/audio/fr/<hash>.mp3, verandert nooit)
//   wif-extern  de Supabase-bibliotheek van esm.sh, zodat inloggen offline niet crasht
//
// Per taal (offline-lijst.json → talen.<taal>):
//   "kern" (startpagina, SOS, app, zoeken; NL ook de taaltools) zodra een pagina in die taal
//   het vraagt (bericht "taal"), "alles" (alle artikels + uitspraak) pas als de gebruiker dat
//   vraagt op /app/ of de app op het beginscherm zet. Daarna houdt elke update dat bij.
// Vlaggen in de cache onthouden per taal wat bewaard is: /__wif-taal-<t> en /__wif-alles-<t>.
// "basis" (CSS, JS, iconen) is gedeeld en wordt altijd bij de installatie bewaard.

const KERN = "wif-kern";
const AUDIO = "wif-audio";
const EXTERN = "wif-extern";
const OUDE_ALLES = "/__wif-alles"; // vóór de meertalige app: betekende "alles in het Nederlands"
const VLAG_TAAL = (t) => `/__wif-taal-${t}`;
const VLAG_ALLES = (t) => `/__wif-alles-${t}`;
const taalVan = (pad) => (pad.match(/^\/(nl|fr|en|de)\//) || [])[1] || "nl";
const LIJST = "/offline-lijst.json";

const sleutel = (url) => { const u = new URL(url, self.location.origin); return u.origin === self.location.origin ? u.pathname : u.href; };

async function lijst() {
  const r = await fetch(`${LIJST}?v=${VERSIE}`, { cache: "no-store" });
  return r.json();
}

async function berichtAlle(bericht) {
  for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(bericht);
}

// Haalt een lijst bestanden op, met 6 tegelijk. `vernieuwen` = ook wat al in de cache zit opnieuw ophalen.
async function bewaar(cacheNaam, urls, { vernieuwen = false, soort = "" } = {}) {
  const cache = await caches.open(cacheNaam);
  let klaar = 0, mislukt = 0, i = 0;
  const totaal = urls.length;
  async function werker() {
    while (i < urls.length) {
      const url = urls[i++];
      try {
        if (!vernieuwen && (await cache.match(url))) { klaar++; continue; }
        const r = await fetch(url, { cache: "no-cache" });
        if (r.ok) { await cache.put(url, r); klaar++; } else mislukt++;
      } catch { mislukt++; }
      if ((klaar + mislukt) % 10 === 0) berichtAlle({ type: "voortgang", soort, klaar, mislukt, totaal });
    }
  }
  await Promise.all(Array.from({ length: 6 }, werker));
  await berichtAlle({ type: "voortgang", soort, klaar, mislukt, totaal, af: true });
  return { klaar, mislukt, totaal };
}

async function vlag(naam) { return !!(await (await caches.open(KERN)).match(naam)); }
async function zetVlag(naam) { await (await caches.open(KERN)).put(naam, new Response("1")); }

// Welke talen dit toestel gebruikt, en van welke alles bewaard moet blijven.
async function bewaardeTalen(l) {
  const talen = [], alles = [];
  for (const t of Object.keys(l.talen)) {
    if (await vlag(VLAG_TAAL(t))) talen.push(t);
    if (await vlag(VLAG_ALLES(t))) alles.push(t);
  }
  if (await vlag(OUDE_ALLES)) { if (!alles.includes("nl")) alles.push("nl"); if (!talen.includes("nl")) talen.push("nl"); }
  return { talen, alles };
}

async function taalBewaren(taal) {
  const l = await lijst();
  if (!l.talen[taal] || (await vlag(VLAG_TAAL(taal)))) return;
  await zetVlag(VLAG_TAAL(taal));
  await bewaar(KERN, l.talen[taal].kern, { soort: "kern" });
}

async function allesBewaren(taal, { vernieuwen = false } = {}) {
  const l = await lijst();
  const t = l.talen[taal] ? taal : "nl";
  await zetVlag(VLAG_TAAL(t));
  await zetVlag(VLAG_ALLES(t));
  await bewaar(KERN, [...l.basis, ...l.talen[t].kern, ...l.talen[t].paginas], { vernieuwen, soort: "paginas" });
  if (l.talen[t].audio.length) await bewaar(AUDIO, l.talen[t].audio, { soort: "audio" });
  await berichtAlle({ type: "alles-klaar" });
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const l = await lijst();
    // Bij een update alles wat al bewaard was mee vernieuwen.
    const { talen, alles } = await bewaardeTalen(l);
    const urls = [...l.basis];
    for (const t of talen) urls.push(...l.talen[t].kern);
    for (const t of alles) urls.push(...l.talen[t].paginas);
    await bewaar(KERN, urls, { vernieuwen: true, soort: "kern" });
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // Oude bestanden die niet meer op de site staan opruimen (vlaggen blijven).
    const l = await lijst();
    const geldig = new Set(l.basis);
    const audio = new Set();
    for (const t of Object.values(l.talen)) { t.kern.forEach((u) => geldig.add(u)); t.paginas.forEach((u) => geldig.add(u)); t.audio.forEach((u) => audio.add(u)); }
    const cache = await caches.open(KERN);
    for (const req of await cache.keys()) { const k = sleutel(req.url); if (!geldig.has(k) && !k.startsWith("/__wif")) await cache.delete(req); }
    const ac = await caches.open(AUDIO);
    for (const req of await ac.keys()) if (!audio.has(sleutel(req.url))) await ac.delete(req);
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  const d = event.data || {};
  if (d.type === "alles") event.waitUntil(allesBewaren(d.taal || "nl", { vernieuwen: !!d.vernieuwen }));
  if (d.type === "taal" && d.taal) event.waitUntil(taalBewaren(d.taal));
});

// Netwerk eerst voor pagina's (max. 4 s wachten), anders uit de cache.
async function pagina(request) {
  const cache = await caches.open(KERN);
  const key = sleutel(request.url);
  try {
    const net = await Promise.race([
      fetch(request),
      new Promise((_, nee) => setTimeout(() => nee(new Error("traag")), 4000)),
    ]);
    if (net.ok && net.type === "basic" && !net.redirected) cache.put(key, net.clone());
    return net;
  } catch {
    return (await cache.match(key)) || (await cache.match(key.endsWith("/") ? key : key + "/")) || (await cache.match(`/${taalVan(key)}/app/`)) || (await cache.match("/nl/app/")) || Response.error();
  }
}

// Cache eerst, en op de achtergrond bijwerken (CSS, JS, data, lettertypes).
async function bestand(request, cacheNaam) {
  const cache = await caches.open(cacheNaam);
  const key = sleutel(request.url);
  const bewaard = await cache.match(key);
  const net = fetch(request).then((r) => { if (r.ok) cache.put(key, r.clone()); return r; }).catch(() => null);
  return bewaard || (await net) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/stats") || url.pathname === LIJST) return;
    if (request.mode === "navigate") return event.respondWith(pagina(request));
    if (url.pathname.startsWith("/audio/")) {
      return event.respondWith(caches.open(AUDIO).then(async (c) => (await c.match(url.pathname)) || fetch(request).then((r) => { if (r.ok) c.put(url.pathname, r.clone()); return r; })));
    }
    if (url.pathname.startsWith("/og/")) return; // deelkaarten zijn niet nodig in de app
    return event.respondWith(bestand(request, KERN));
  }
  if (url.hostname === "esm.sh") return event.respondWith(bestand(request, EXTERN));
});
