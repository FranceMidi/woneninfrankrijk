// Eigen bezoekersteller: schrijft per paginaweergave gemeente, regio, land en pagina weg
// in Cloudflare Analytics Engine (binding FC_VISITS, dataset sites_visits). Geen cookies, geen IP-adres.
const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python/i;
export async function countVisit(request, env, allowedHosts) {
  try {
    if (request.method !== 'POST' || !env.FC_VISITS) return new Response(null, { status: 204 });
    const ua = request.headers.get('user-agent') || '';
    if (!ua || BOTS.test(ua)) return new Response(null, { status: 204 });
    const raw = (await request.text()).slice(0, 400);
    let host = new URL(request.url).hostname, path = raw;
    try { const d = JSON.parse(raw); if (d && typeof d === 'object') { host = String(d.h || host); path = String(d.p || '/'); } } catch (e) {}
    host = host.replace(/^www\./, '');
    if (!allowedHosts.includes(host)) return new Response(null, { status: 204 });
    if (!path.startsWith('/') || /^(\/(nl|fr|en|de))?\/(stats|beheer|admin)\b/.test(path)) return new Response(null, { status: 204 });
    const cf = request.cf || {};
    env.FC_VISITS.writeDataPoint({
      indexes: [host],
      blobs: [cf.city || '', cf.region || '', cf.country || '', path.slice(0, 200), cf.postalCode || ''],
      doubles: [1],
    });
  } catch (e) { /* nooit de bezoeker storen */ }
  return new Response(null, { status: 204 });
}
