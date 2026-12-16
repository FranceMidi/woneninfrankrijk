// Bewaarde woorden: altijd lokaal (localStorage), en gesynchroniseerd met Supabase als je bent aangemeld.
const KEY = "wif-woorden";
const cfg = window.WIF_CONFIG || {};
export const supabaseEnabled = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey);

let clientPromise = null;
export function getClient() {
  if (!supabaseEnabled) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import("https://esm.sh/@supabase/supabase-js@2").then(({ createClient }) =>
      createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: true, detectSessionInUrl: true } })
    ).catch(() => { clientPromise = null; return null; }); // offline zonder bewaarde bibliotheek: lokaal verder
  }
  return clientPromise;
}

export async function getUser() {
  const sb = await getClient();
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getSession();
    return data.session?.user ?? null;
  } catch { return null; }
}

const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const writeLocal = (list) => localStorage.setItem(KEY, JSON.stringify(list));

export async function listWords() {
  const user = await getUser();
  if (!user) return readLocal();
  const sb = await getClient();
  const { data, error } = await sb.from("saved_words").select("fr, nl, gender, created_at").order("created_at", { ascending: false });
  if (error) { console.warn(error); return readLocal(); }
  writeLocal(data);
  return data;
}

export function isSavedLocal(fr) { return readLocal().some((w) => w.fr === fr); }

export async function toggleWord(word) {
  const list = readLocal();
  const exists = list.some((w) => w.fr === word.fr);
  const next = exists ? list.filter((w) => w.fr !== word.fr) : [{ fr: word.fr, nl: word.nl, gender: word.g || null, created_at: new Date().toISOString() }, ...list];
  writeLocal(next);
  const user = await getUser();
  if (user) {
    const sb = await getClient();
    if (exists) await sb.from("saved_words").delete().eq("fr", word.fr);
    else await sb.from("saved_words").upsert({ fr: word.fr, nl: word.nl, gender: word.g || null }, { onConflict: "user_id,fr" });
  }
  return !exists;
}

// Na aanmelden: lokaal bewaarde woorden mee naar het account nemen.
// Ook het leerpad: lokaal gedane lessen naar het account, en lessen uit het account naar dit toestel
// (hoogste score wint), zodat je punten en voortgang meteen kloppen, zonder eerst het leerpad te openen.
export async function syncLocalToAccount() {
  const user = await getUser();
  if (!user) return;
  const sb = await getClient();
  const local = readLocal();
  if (local.length) await sb.from("saved_words").upsert(local.map(({ fr, nl, gender }) => ({ fr, nl, gender })), { onConflict: "user_id,fr" });
  await syncLeerpad(sb);
}

const LP_KEY = "wif-leerpad";
export async function syncLeerpad(sb) {
  let s;
  try { s = { lessen: {}, fouten: {}, dagen: [], ...JSON.parse(localStorage.getItem(LP_KEY)) }; } catch { s = { lessen: {}, fouten: {}, dagen: [] }; }
  const { data, error } = await sb.from("learn_progress").select("les_id, best_score, voltooid, pogingen, updated_at");
  if (error) { console.warn(error); return; }
  for (const r of data) {
    const lok = s.lessen[r.les_id] || {};
    s.lessen[r.les_id] = {
      best: Math.max(lok.best || 0, r.best_score || 0),
      voltooid: Boolean(lok.voltooid || r.voltooid),
      pogingen: Math.max(lok.pogingen || 0, r.pogingen || 0),
      datum: lok.datum || (r.updated_at || "").slice(0, 10),
    };
  }
  localStorage.setItem(LP_KEY, JSON.stringify(s));
  const teSturen = Object.entries(s.lessen).filter(([id, v]) => {
    const r = data.find((x) => x.les_id === id);
    return !r || (v.best || 0) > (r.best_score || 0) || (v.voltooid && !r.voltooid);
  });
  if (teSturen.length) {
    const { error: e2 } = await sb.from("learn_progress").upsert(teSturen.map(([id, v]) => ({ les_id: id, best_score: v.best || 0, voltooid: !!v.voltooid, pogingen: v.pogingen || 0, updated_at: new Date().toISOString() })), { onConflict: "user_id,les_id" });
    if (e2) console.warn(e2);
  }
  window.dispatchEvent(new CustomEvent("wif-punten"));
}

// Wat je echt zegt, los van de getoonde tekst: "enchanté(e)" → "enchanté" (of "enchantée"),
// "belge / néerlandais(e)" → "belge", "il/elle/on" → "il", « … » weg.
export function spreektekst(text, geslacht = "m") {
  return String(text)
    .replace(/«\s*(…|\.\.\.)\s*»/g, "ça")
    .replace(/([\p{L}'’-]+(?:\([\p{L}]+\))*)\s+\/\s+[\p{L}'’()-]+/gu, "$1")
    .replace(/([\p{L}]+)(?:\/[\p{L}]+)+/gu, "$1")
    .replace(/\(([\p{L}]+)\)/gu, (_, x) => (geslacht === "f" ? x : ""))
    .replace(/\s+([,.!?])/g, (m, c) => (c === "," || c === "." ? c : m))
    .replace(/\s{2,}/g, " ")
    .trim();
}

// Opgenomen uitspraak (ElevenLabs, Clémence en Paul): /data/uitspraak.json koppelt tekst aan /audio/fr/<id>.mp3.
// Teksten zonder opname vallen terug op de stem van de browser.
let opnames = null;
const laadOpnames = () => (opnames ??= fetch("/data/uitspraak.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
laadOpnames();
let speler = null;

export async function speak(text, { stukken, geslacht } = {}) {
  const o = await laadOpnames();
  if (speler) speler.pause();
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  // Mijn lijst bewaart woorden zonder lidwoord: zoek de opname met le/la/l'/les.
  let id = o[text];
  if (!id && geslacht) for (const lw of geslacht === "f" ? ["la ", "l'", "les "] : ["le ", "l'", "les "]) if (o[lw + text]) { id = o[lw + text]; break; }
  // Teksten die uit vaste stukjes bestaan (telefoonnummers): de opnames na elkaar afspelen.
  const ids = id ? [id] : stukken?.every((t) => o[t]) ? stukken.map((t) => o[t]) : null;
  if (ids) {
    try {
      for (const x of ids) {
        const a = (speler = new Audio(`/audio/fr/${x}.mp3`));
        await a.play();
        await new Promise((ok) => { a.onended = a.onpause = ok; });
        if (speler !== a) return; // intussen op een andere knop gedrukt
      }
      return;
    } catch { /* terugvallen op browserstem */ }
  }
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(spreektekst(text));
  u.lang = "fr-FR";
  u.rate = 0.9;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

export const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const norm = (s = "") => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// Taal van de pagina. De taaltools bestaan in het Nederlands en het Engels: de Engelse gegevens staan
// in /data/en/ met de vertaling in het veld `en` (Nederlands: `nl`). Teksten gaan via window.WIF_T.
export const TAAL = document.documentElement.lang || "nl";
export const VERT = TAAL === "nl" ? "nl" : "en";
export const DATA = TAAL === "nl" ? "/data/" : `/data/${TAAL}/`;
export const t = (s, ...a) => ((window.WIF_T || {})[s] ?? s).replace(/\{(\d)\}/g, (m, i) => a[i]);
