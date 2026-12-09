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
export async function syncLocalToAccount() {
  const user = await getUser();
  if (!user) return;
  const local = readLocal();
  if (!local.length) return;
  const sb = await getClient();
  await sb.from("saved_words").upsert(local.map(({ fr, nl, gender }) => ({ fr, nl, gender })), { onConflict: "user_id,fr" });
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

export async function speak(text) {
  const id = (await laadOpnames())[text];
  if (speler) speler.pause();
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  if (id) {
    speler = new Audio(`/audio/fr/${id}.mp3`);
    try { await speler.play(); return; } catch { /* terugvallen op browserstem */ }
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
