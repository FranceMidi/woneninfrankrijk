// Leerpad Frans: overzicht, quiz per les en voortgang.
// Voortgang staat altijd lokaal (localStorage). Ben je aangemeld, dan gaat hij ook naar Supabase
// (tabel learn_progress, zie supabase/schema.sql), zodat je hem op al je toestellen hebt.
import { esc, speak, supabaseEnabled, getClient, getUser } from "./store.js";

const KEY = "wif-leerpad";
const GESLAAGD = 0.8;
const leeg = () => ({ lessen: {}, fouten: {}, dagen: [] });
const lees = () => { try { return { ...leeg(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return leeg(); } };
const schrijf = (s) => localStorage.setItem(KEY, JSON.stringify(s));
const vandaag = () => new Date().toISOString().slice(0, 10);

// ---------- voortgang ----------
async function haalAccount() {
  if (!supabaseEnabled) return null;
  const user = await getUser().catch(() => null);
  if (!user) return null;
  const sb = await getClient();
  const { data, error } = await sb.from("learn_progress").select("les_id, best_score, voltooid, pogingen, updated_at");
  if (error) { console.warn(error); return user; }
  // samenvoegen: hoogste score wint
  const s = lees();
  for (const r of data) {
    const lok = s.lessen[r.les_id] || {};
    s.lessen[r.les_id] = {
      best: Math.max(lok.best || 0, r.best_score || 0),
      voltooid: Boolean(lok.voltooid || r.voltooid),
      pogingen: Math.max(lok.pogingen || 0, r.pogingen || 0),
      datum: lok.datum || (r.updated_at || "").slice(0, 10),
    };
  }
  schrijf(s);
  // lokaal gedane lessen die nog niet in het account staan, meenemen
  const ontbreekt = Object.entries(s.lessen).filter(([id]) => !data.some((r) => r.les_id === id));
  if (ontbreekt.length) {
    await sb.from("learn_progress").upsert(ontbreekt.map(([id, v]) => ({ les_id: id, best_score: v.best || 0, voltooid: !!v.voltooid, pogingen: v.pogingen || 0 })), { onConflict: "user_id,les_id" });
  }
  return user;
}

async function bewaarLes(lesId, score) {
  const s = lees();
  const oud = s.lessen[lesId] || { best: 0, voltooid: false, pogingen: 0 };
  const nieuw = { best: Math.max(oud.best, score), voltooid: oud.voltooid || score >= GESLAAGD * 100, pogingen: oud.pogingen + 1, datum: vandaag() };
  s.lessen[lesId] = nieuw;
  if (!s.dagen.includes(vandaag())) s.dagen = [...s.dagen, vandaag()].slice(-60);
  schrijf(s);
  if (supabaseEnabled) {
    const user = await getUser().catch(() => null);
    if (user) {
      const sb = await getClient();
      const { error } = await sb.from("learn_progress").upsert({ les_id: lesId, best_score: nieuw.best, voltooid: nieuw.voltooid, pogingen: nieuw.pogingen, updated_at: new Date().toISOString() }, { onConflict: "user_id,les_id" });
      if (error) console.warn(error);
    }
  }
  return nieuw;
}

function reeks(dagen) {
  const set = new Set(dagen);
  let n = 0;
  const d = new Date();
  if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1); // gisteren telt nog mee
  while (set.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ---------- data ----------
const LEERPAD = await fetch("/data/leerpad.json").then((r) => r.json());
const LESSEN = LEERPAD.flatMap((n) => n.lessen.map((l) => ({ ...l, niveauId: n.id })));

function toonStand() {
  const s = lees();
  const klaar = LESSEN.filter((l) => s.lessen[l.id]?.voltooid).length;
  const pct = Math.round((klaar / LESSEN.length) * 100);
  document.querySelectorAll("[data-lp-totaal] .lp-balk-vul").forEach((b) => (b.style.width = pct + "%"));
  const r = reeks(s.dagen);
  const stand = document.querySelector("[data-lp-stand]");
  if (stand) stand.innerHTML = klaar ? `<b>${klaar} van ${LESSEN.length} lessen</b> geslaagd (${pct}%)${r > 1 ? ` · 🔥 ${r} dagen op rij` : ""}` : "Nog niet begonnen. Start met les 1!";
  document.querySelectorAll("[data-les]").forEach((a) => {
    const v = s.lessen[a.dataset.les]; const st = a.querySelector(".lp-status");
    if (!st) return;
    if (v?.voltooid) { st.textContent = "✓"; st.className = "lp-status ok"; st.setAttribute("aria-label", `Geslaagd, beste score ${v.best}%`); a.classList.add("klaar"); }
    else if (v) { st.textContent = v.best + "%"; st.className = "lp-status bezig"; st.setAttribute("aria-label", `Beste score ${v.best}%`); }
  });
  const lesStand = document.querySelector("[data-lp-lesstand]");
  const quiz = document.getElementById("lp-quiz");
  if (lesStand && quiz) {
    const v = s.lessen[quiz.dataset.les];
    lesStand.innerHTML = v ? (v.voltooid ? `✓ Geslaagd, beste score <b>${v.best}%</b>.` : `Beste score <b>${v.best}%</b>. Haal 80% om de les af te ronden.`) + `<br><small>${klaar} van ${LESSEN.length} lessen geslaagd.</small>` : `Nog niet gedaan. <small>${klaar} van ${LESSEN.length} lessen geslaagd.</small>`;
  }
}

// ---------- quiz ----------
const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);
const kies = (a, n) => shuffle(a).slice(0, n);
const lidw = (w) => (w.pl ? "les " : w.g === "m" ? "un " : w.g === "f" ? "une " : "");

function maakVragen(les, ww) {
  const alleWoorden = LESSEN.flatMap((l) => l.woorden);
  const opties = (juist, pool, veld) => shuffle([juist, ...kies(pool.filter((x) => x[veld] !== juist[veld]), 3)]).map((x) => x[veld]);
  const v = [];
  for (const w of kies(les.woorden, 3)) v.push({ type: "nl-fr", vraag: `Hoe zeg je <b>${esc(w.nl)}</b> in het Frans?`, opties: opties(w, alleWoorden, "fr"), juist: w.fr, spreek: w.fr, woord: w });
  for (const w of kies(les.woorden.filter((x) => !v.some((q) => q.woord === x)), 2)) v.push({ type: "fr-nl", vraag: `Wat betekent <b lang="fr">${esc(w.fr)}</b>?`, opties: opties(w, alleWoorden, "nl"), juist: w.nl, spreek: w.fr, woord: w });
  const zn = les.woorden.filter((x) => x.g && !x.pl);
  for (const w of kies(zn, 2)) v.push({ type: "geslacht", vraag: `<b>un</b> of <b>une</b>? <b lang="fr">… ${esc(w.fr)}</b>`, opties: ["un", "une"], juist: w.g === "m" ? "un" : "une", spreek: lidw(w) + w.fr, woord: w });
  for (const z of kies(les.zinnen, 2)) v.push({ type: "luister", vraag: `🔊 Luister en kies de juiste vertaling.`, luister: z.fr, opties: shuffle([z, ...kies(les.zinnen.filter((x) => x !== z), 3)]).map((x) => x.nl), juist: z.nl, spreek: z.fr });
  if (ww) {
    const pers = ["je", "tu", "il", "nous", "vous", "ils"];
    const i = Math.floor(Math.random() * 6);
    const p = pers[i] === "je" && /^[aeiouhéèê]/i.test(ww.present[i]) ? "j'" : pers[i] + " ";
    const vormen = [...new Set(ww.present)].filter((x) => x !== ww.present[i]);
    v.push({ type: "werkwoord", vraag: `Vul aan (<i>${esc(ww.inf)}</i>): <b lang="fr">${esc(p)}…</b>`, opties: shuffle([ww.present[i], ...kies(vormen, 3)]), juist: ww.present[i], spreek: p + ww.present[i] });
  }
  // herhaling: woorden die je vroeger fout had, uit andere lessen
  const s = lees();
  const fout = Object.entries(s.fouten).filter(([fr, n]) => n > 0 && !les.woorden.some((w) => w.fr === fr)).map(([fr]) => alleWoorden.find((w) => w.fr === fr)).filter(Boolean);
  for (const w of kies(fout, 2)) v.push({ type: "herhaling", vraag: `Herhaling: hoe zeg je <b>${esc(w.nl)}</b>?`, opties: opties(w, alleWoorden, "fr"), juist: w.fr, spreek: w.fr, woord: w });
  // aanvullen tot 10
  for (const w of kies(les.woorden, 10)) { if (v.length >= 10) break; if (!v.some((q) => q.woord === w)) v.push({ type: "nl-fr", vraag: `Hoe zeg je <b>${esc(w.nl)}</b> in het Frans?`, opties: opties(w, alleWoorden, "fr"), juist: w.fr, spreek: w.fr, woord: w }); }
  return shuffle(v).slice(0, 10);
}

async function startQuiz(el) {
  const les = LESSEN.find((l) => l.id === el.dataset.les);
  if (!les) return;
  const ww = les.werkwoord ? (await fetch("/data/werkwoorden.json").then((r) => r.json())).find((x) => x.inf === les.werkwoord) : null;
  let vragen = [], i = 0, score = 0, beantwoord = false;

  function intro() {
    el.innerHTML = `<div class="quiz lp-q"><p class="quiz-progress">10 vragen · haal er 8 juist om de les af te ronden</p><p class="quiz-nl">Woorden, un/une, luisteren en het werkwoord van deze les.</p><div class="quiz-btns"><button class="btn btn-rouge" type="button" data-start>Start de quiz</button></div></div>`;
  }
  function toon() {
    if (i >= vragen.length) return einde();
    beantwoord = false;
    const q = vragen[i];
    el.innerHTML = `<div class="quiz lp-q"><p class="quiz-progress">Vraag ${i + 1} van ${vragen.length} · score ${score}</p>
      <p class="lp-vraag">${q.vraag}</p>${q.luister ? `<p><button class="btn btn-line btn-small" type="button" data-opnieuw>🔊 Nog eens</button></p>` : ""}
      <div class="lp-opties">${q.opties.map((o) => `<button class="btn lp-optie" type="button" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div>
      <p class="quiz-feedback" aria-live="polite"></p></div>`;
    if (q.luister) speak(q.luister);
  }
  async function einde() {
    const pct = Math.round((score / vragen.length) * 100);
    const v = await bewaarLes(les.id, pct);
    toonStand();
    const idx = LESSEN.findIndex((l) => l.id === les.id), volg = LESSEN[idx + 1];
    el.innerHTML = `<div class="quiz lp-q"><p class="eyebrow">${pct >= GESLAAGD * 100 ? "Les geslaagd!" : "Bijna"}</p><p class="quiz-word">${score} / ${vragen.length}</p>
      <p class="quiz-nl">${pct >= GESLAAGD * 100 ? "Très bien ! Deze les staat op groen." : "Nog even oefenen: bekijk de woorden hierboven en probeer opnieuw."}${v.best > pct ? ` Je beste score blijft ${v.best}%.` : ""}</p>
      <div class="quiz-btns"><button class="btn btn-line" type="button" data-start>Opnieuw</button>${volg && pct >= GESLAAGD * 100 ? `<a class="btn btn-rouge" href="/taal/leerpad/${volg.id}/">Volgende les →</a>` : ""}</div></div>`;
  }
  el.addEventListener("click", (e) => {
    if (e.target.closest("[data-start]")) { vragen = maakVragen(les, ww); i = 0; score = 0; return toon(); }
    if (e.target.closest("[data-opnieuw]")) return speak(vragen[i].luister);
    const b = e.target.closest("[data-o]"); if (!b || beantwoord) return;
    beantwoord = true;
    const q = vragen[i], ok = b.dataset.o === q.juist, fb = el.querySelector(".quiz-feedback");
    el.querySelectorAll("[data-o]").forEach((x) => { x.disabled = true; if (x.dataset.o === q.juist) x.classList.add("juist"); });
    if (!ok) b.classList.add("fout");
    if (ok) score++;
    if (q.woord) { const s = lees(); s.fouten[q.woord.fr] = Math.max(0, (s.fouten[q.woord.fr] || 0) + (ok ? -1 : 1)); schrijf(s); }
    fb.className = "quiz-feedback " + (ok ? "ok" : "ko");
    fb.textContent = ok ? "Juist!" : "Het juiste antwoord: " + q.juist;
    if (q.spreek) speak(q.spreek);
    setTimeout(() => { i++; toon(); }, ok ? 1100 : 2400);
  });
  intro();
}

// ---------- start ----------
document.addEventListener("click", (e) => { const b = e.target.closest("[data-spreek]"); if (b) speak(b.dataset.spreek); });
toonStand();
const quiz = document.getElementById("lp-quiz");
if (quiz) startQuiz(quiz);
haalAccount().then((user) => {
  toonStand();
  const a = document.querySelector("[data-lp-account]");
  if (a && user) a.innerHTML = `✓ Aangemeld als <b>${esc(user.email)}</b>: je vooruitgang staat in je account.`;
}).catch(() => {});
