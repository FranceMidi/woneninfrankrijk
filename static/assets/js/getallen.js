import { esc, speak, t } from "./store.js";
const el = document.getElementById("getallen");

// Getal naar Franse woorden (huidige schrijfwijze met koppeltekens, regels van 1990).
const U = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const T = { 2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante" };
function below100(n) {
  if (n < 20) return U[n];
  if (n < 70) {
    const t = Math.floor(n / 10), u = n % 10;
    return T[t] + (u === 0 ? "" : u === 1 ? "-et-un" : "-" + U[u]);
  }
  if (n < 80) return n === 71 ? "soixante-et-onze" : "soixante-" + U[n - 60];
  if (n === 80) return "quatre-vingts";
  return "quatre-vingt-" + U[n - 80];
}
function below1000(n) {
  if (n < 100) return below100(n);
  const h = Math.floor(n / 100), r = n % 100;
  const head = h === 1 ? "cent" : U[h] + "-cent" + (r === 0 ? "s" : "");
  return r === 0 ? head : head + "-" + below100(r);
}
export function nombre(n) {
  if (n < 1000) return below1000(n);
  if (n < 1000000) {
    const th = Math.floor(n / 1000), r = n % 1000;
    let head = th === 1 ? "mille" : below1000(th).replace(/s$/, "") + "-mille";
    return r === 0 ? head : head + "-" + below1000(r);
  }
  const m = Math.floor(n / 1000000), r = n % 1000000;
  const head = (m === 1 ? "un million" : below1000(m) + " millions");
  return r === 0 ? head : head + " " + nombre(r);
}

// Klok
const HOURS = (h) => (h === 0 ? "minuit" : h === 12 ? "midi" : nombre(h) + (h === 1 ? " heure" : " heures"));
function formeel(h, m) { return `${h === 0 ? "zéro heure" : nombre(h) + (h === 1 ? " heure" : " heures")}${m ? " " + nombre(m) : ""}`; }
function informeel(h, m) {
  let hh = h % 12, next = (h + 1) % 12;
  const name = (x, real) => (real === 0 ? "minuit" : real === 12 ? "midi" : nombre(x === 0 ? 12 : x) + (x === 1 ? " heure" : " heures"));
  if (m === 0) return name(hh, h);
  if (m === 15) return name(hh, h) + " et quart";
  if (m === 30) return name(hh, h) + (h === 0 || h === 12 ? " et demi" : " et demie");
  if (m === 45) return name(next, (h + 1) % 24) + " moins le quart";
  if (m < 30) return name(hh, h) + " " + nombre(m);
  return name(next, (h + 1) % 24) + " moins " + nombre(60 - m);
}
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pad = (n) => String(n).padStart(2, "0");

el.innerHTML = `
<section class="phrase-group">
  <h2>${t("Getallen")}</h2>
  <p class="legend">${t("Typ een getal en zie (en hoor) hoe je het in het Frans zegt. Let op 70 (soixante-dix), 80 (quatre-vingts) en 90 (quatre-vingt-dix): in België en Zwitserland zeggen ze septante en nonante, in Frankrijk niet.")}</p>
  <div class="tool-bar"><label class="sr" for="nr">${t("Getal")}</label><input id="nr" type="search" inputmode="numeric" placeholder="${t("Bijvoorbeeld 1975 of 96")}" autocomplete="off"></div>
  <p class="quiz-word" id="nr-out" style="font-size:30px" lang="fr" aria-live="polite"></p>
  <div class="quiz" style="text-align:left;max-width:none;margin-top:18px">
    <p class="eyebrow">${t("Oefening: welk getal hoor je?")}</p>
    <div class="tool-bar" style="margin-top:12px"><button class="btn btn-rouge btn-small" type="button" data-nr-play>${t("🔊 Speel een getal")}</button><input id="nr-guess" type="search" inputmode="numeric" placeholder="${t("Typ het getal")}" style="flex:0 1 200px"><button class="btn btn-line btn-small" type="button" data-nr-check>${t("Controleer")}</button></div>
    <p class="quiz-feedback" id="nr-fb" aria-live="polite"></p>
  </div>
</section>
<section class="phrase-group">
  <h2>${t("Klokkijken")}</h2>
  <p class="legend">${t("In officiële situaties (treinen, afspraken, de radio) gebruiken Fransen de 24-uursklok. In het dagelijks leven hoor je vaak de 12-uursvorm, met <em>et quart</em>, <em>et demie</em> en <em>moins le quart</em>.")}</p>
  <div class="quiz" style="max-width:none">
    <p class="quiz-word" id="klok-cijfers">--:--</p>
    <p class="phrase-fr" id="klok-formeel" lang="fr"></p>
    <p class="phrase-nl" id="klok-informeel" lang="fr"></p>
    <div class="quiz-btns"><button class="btn btn-rouge btn-small" type="button" data-klok>${t("Nieuw uur")}</button><button class="btn btn-line btn-small" type="button" data-klok-say>${t("🔊 Beluister")}</button></div>
  </div>
</section>
<section class="phrase-group">
  <h2>${t("Telefoonnummers")}</h2>
  <p class="legend">${t("Een Frans nummer heeft 10 cijfers en wordt per twee uitgesproken: 06 12 34 56 78 is <em>zéro six, douze, trente-quatre, cinquante-six, soixante-dix-huit</em>. Gsm-nummers beginnen met 06 of 07.")}</p>
  <div class="quiz" style="max-width:none">
    <p class="quiz-word" id="tel-cijfers"></p>
    <p class="phrase-fr" id="tel-woorden" lang="fr"></p>
    <div class="quiz-btns"><button class="btn btn-rouge btn-small" type="button" data-tel>${t("Nieuw nummer")}</button><button class="btn btn-line btn-small" type="button" data-tel-say>${t("🔊 Beluister")}</button></div>
  </div>
</section>`;

const $ = (s) => el.querySelector(s);
$("#nr").addEventListener("input", (e) => {
  const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
  $("#nr-out").textContent = Number.isFinite(n) && n < 1e9 ? nombre(n) : "";
});
let secret = null;
let klok = null, tel = null;
function newKlok() {
  const h = rnd(0, 23), m = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55][rnd(0, 11)];
  klok = { h, m };
  $("#klok-cijfers").textContent = `${pad(h)}:${pad(m)}`;
  $("#klok-formeel").textContent = t("Formeel: ") + formeel(h, m);
  $("#klok-informeel").textContent = t("Dagelijks: ") + informeel(h, m) + (h >= 12 ? " (de l'après-midi / du soir)" : h > 0 ? " (du matin)" : "");
}
function newTel() {
  const parts = ["0" + [6, 7, 1, 4][rnd(0, 3)], pad(rnd(0, 99)), pad(rnd(0, 99)), pad(rnd(0, 99)), pad(rnd(0, 99))];
  tel = parts;
  $("#tel-cijfers").textContent = parts.join(" ");
  $("#tel-woorden").textContent = ["zéro " + nombre(+parts[0][1]), ...parts.slice(1).map((p) => (p[0] === "0" ? "zéro " + nombre(+p[1]) : nombre(+p)))].join(", ");
}
el.addEventListener("click", (e) => {
  if (e.target.closest("[data-nr-play]")) { secret = rnd(0, 1) ? rnd(60, 99) : rnd(1900, 2030); speak(nombre(secret)); $("#nr-fb").textContent = ""; $("#nr-guess").value = ""; $("#nr-guess").focus(); }
  if (e.target.closest("[data-nr-check]")) {
    if (secret === null) return;
    const g = parseInt($("#nr-guess").value, 10), fb = $("#nr-fb"), ok = g === secret;
    fb.className = "quiz-feedback " + (ok ? "ok" : "ko");
    fb.textContent = ok ? t("Juist! {0} = {1}", secret, nombre(secret)) : t("Het was {0}: {1}", secret, nombre(secret));
  }
  if (e.target.closest("[data-klok]")) newKlok();
  if (e.target.closest("[data-klok-say]")) speak(informeel(klok.h, klok.m));
  if (e.target.closest("[data-tel]")) newTel();
  if (e.target.closest("[data-tel-say]")) speak($("#tel-woorden").textContent, { stukken: $("#tel-woorden").textContent.split(", ") });
});
newKlok(); newTel();
