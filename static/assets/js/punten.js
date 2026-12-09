// Punten voor oefenen. Ze worden berekend uit wat al bewaard is (leerpad, bewaarde woorden)
// plus een lokale teller voor de quizzen, zodat er geen aparte database nodig is.
// Punten spelen beloningen vrij (data/beloningen.json): gidsen en themakaarten, nooit kortingen.

const EXTRA = "wif-punten";

export const REGELS = [
  ["Les in het leerpad geslaagd (80% of meer)", 50],
  ["Elk procent van je beste score per les", "½"],
  ["Woord bewaard in Mijn woorden", 2],
  ["Juist antwoord in de quiz Le of la? of bij een themakaart", 1],
  ["Voorstel in de community goedgekeurd", 25],
  ["Je voorstel is gemaakt (extra)", 100],
  ["Stem op een voorstel van iemand anders", 1],
];

const leesJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export function extraPunten() { return leesJSON(EXTRA, { quiz: 0 }); }
export function quizPunt(n = 1) {
  const e = extraPunten();
  e.quiz = (e.quiz || 0) + n;
  localStorage.setItem(EXTRA, JSON.stringify(e));
  window.dispatchEvent(new CustomEvent("wif-punten"));
}

// Communitypunten komen uit Supabase (mijn_community_punten) en worden hier bewaard,
// zodat ze ook offline en op elke pagina meetellen. Bij afmelden blijven ze tot de volgende sync.
const COMMUNITY = "wif-community-punten";
export function bewaarCommunityPunten(p) {
  localStorage.setItem(COMMUNITY, JSON.stringify({ punten: p.punten || 0, voorstellen: p.voorstellen || 0, klaar: p.klaar || 0, stemmen: p.stemmen || 0 }));
  window.dispatchEvent(new CustomEvent("wif-punten"));
}

export function berekenPunten() {
  const lp = leesJSON("wif-leerpad", { lessen: {} });
  const lessen = Object.values(lp.lessen || {});
  const leerpad = lessen.reduce((n, l) => n + Math.round((l.best || 0) / 2) + (l.voltooid ? 50 : 0), 0);
  const woorden = leesJSON("wif-woorden", []).length * 2;
  const quiz = extraPunten().quiz || 0;
  const community = leesJSON(COMMUNITY, { punten: 0 }).punten || 0;
  return { totaal: leerpad + woorden + quiz + community, leerpad, woorden, quiz, community, geslaagd: lessen.filter((l) => l.voltooid).length };
}

let beloningen = null;
export async function laadBeloningen() {
  beloningen ??= fetch("/data/beloningen.json").then((r) => (r.ok ? r.json() : [])).catch(() => []);
  return beloningen;
}
