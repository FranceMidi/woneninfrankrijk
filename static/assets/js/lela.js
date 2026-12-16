import { esc, speak, VERT, DATA, t } from "./store.js";
import { quizPunt } from "./punten.js";
const el = document.getElementById("lela");
const all = (await fetch(DATA + "woorden.json").then((r) => r.json())).filter((w) => w.g && !w.pl);
let round = [], i = 0, score = 0, answered = false;
function start() {
  round = [...all].sort(() => Math.random() - 0.5).slice(0, 10); i = 0; score = 0; show();
}
function show() {
  if (i >= round.length) {
    el.innerHTML = `<div class="quiz"><p class="eyebrow">${t("Klaar!")}</p><p class="quiz-word">${score} / ${round.length}</p><p class="quiz-nl">${score >= 8 ? t("Très bien ! Je kent je lidwoorden.") : score >= 5 ? t("Pas mal ! Nog een rondje?") : t("Courage ! Oefening baart kunst.")}</p><div class="quiz-btns"><button class="btn btn-rouge" type="button" data-restart>${t("Nog een ronde")}</button></div></div>`;
    return;
  }
  answered = false;
  const w = round[i];
  el.innerHTML = `<div class="quiz"><p class="quiz-progress">${t("Woord {0} van {1} · score {2}", i + 1, round.length, score)}</p><p class="quiz-word" lang="fr">${esc(w.fr)}</p><p class="quiz-nl">${esc(w[VERT])}</p>
  <div class="quiz-btns"><button class="btn quiz-btn-le" type="button" data-g="m">le</button><button class="btn quiz-btn-la" type="button" data-g="f">la</button></div>
  <p class="quiz-feedback" aria-live="polite"></p></div>`;
}
el.addEventListener("click", (e) => {
  if (e.target.closest("[data-restart]")) return start();
  const b = e.target.closest("[data-g]"); if (!b || answered) return;
  answered = true;
  const w = round[i], ok = b.dataset.g === w.g, fb = el.querySelector(".quiz-feedback");
  if (ok) { score++; quizPunt(); }
  fb.className = "quiz-feedback " + (ok ? "ok" : "ko");
  fb.textContent = (ok ? t("Juist! ") : t("Helaas: ")) + (w.g === "m" ? "le " : "la ") + w.fr + (w.tip ? " · " + w.tip : "");
  speak((w.g === "m" ? "le " : "la ") + w.fr);
  setTimeout(() => { i++; show(); }, ok ? 1100 : 2200);
});
start();
