import { esc, norm, speak, toggleWord, isSavedLocal, VERT, DATA, t } from "./store.js";
const el = document.getElementById("woordenboek");
const words = await fetch(DATA + "woorden.json").then((r) => r.json());
const cats = [...new Set(words.map((w) => w.cat))];
let q = new URLSearchParams(location.search).get("q") || "";
let cat = "";

el.innerHTML = `
  <div class="tool-bar"><label class="sr" for="wq">${t("Zoek een woord")}</label><input id="wq" type="search" placeholder="${t("Zoek in het Frans of Nederlands…")}" value="${esc(q)}" autocomplete="off"></div>
  <div class="chips" role="group" aria-label="${t("Thema")}">${["", ...cats].map((c) => `<button class="chip" type="button" data-cat="${esc(c)}" aria-pressed="${c === "" }">${c || t("Alles")}</button>`).join("")}</div>
  <p class="legend"><span class="g-m">${t("■ blauw = mannelijk (le, un)")}</span> · <span class="g-f">${t("■ rood = vrouwelijk (la, une)")}</span></p>
  <p class="count" aria-live="polite"></p>
  <ul class="words"></ul>`;
const list = el.querySelector(".words"), count = el.querySelector(".count");

const article = (w) => {
  if (!w.g) return "";
  if (w.pl) return "les ";
  if (/^[aeiouyhâéèêîôœ]/i.test(w.fr) && !w.hAspire) return "l'";
  return w.g === "m" ? "le " : "la ";
};
const genderNote = (w) => (w.g && (article(w) === "l'" || w.pl) ? ` <small>(${w.g === "m" ? "m." : t("v.")})</small>` : "");

function render() {
  const nq = norm(q.trim());
  const shown = words.filter((w) => (!cat || w.cat === cat) && (!nq || norm(w.fr).includes(nq) || norm(w[VERT]).includes(nq)));
  count.textContent = `${shown.length} ${shown.length === 1 ? t("woord") : t("woorden")}`;
  list.innerHTML = shown.map((w, i) => `
    <li class="word">
      <span class="word-fr ${w.g ? "g-" + w.g : ""}"><span class="art">${article(w)}</span>${esc(w.fr)}${genderNote(w)}</span>
      <span class="word-nl">${esc(w[VERT])}</span>
      ${w.ex ? `<span class="word-ex">${esc(w.ex)}</span>` : ""}
      <span class="word-actions">
        <button class="icon-btn" type="button" data-say="${esc(article(w) + w.fr)}" aria-label="${t("Uitspraak van {0}", esc(w.fr))}">🔊</button>
        ${VERT === "nl" ? `<button class="icon-btn" type="button" data-save="${words.indexOf(w)}" aria-pressed="${isSavedLocal(w.fr)}" aria-label="Bewaar ${esc(w.fr)}">${isSavedLocal(w.fr) ? "★" : "☆"}</button>` : ""}
      </span>
    </li>`).join("") || `<li class="empty">${t('Geen woorden gevonden. Probeer een ander woord of kies "Alles".')}</li>`;
}
el.querySelector("#wq").addEventListener("input", (e) => { q = e.target.value; render(); });
el.addEventListener("click", async (e) => {
  const c = e.target.closest("[data-cat]");
  if (c) { cat = c.dataset.cat; el.querySelectorAll("[data-cat]").forEach((b) => b.setAttribute("aria-pressed", b === c)); render(); }
  const s = e.target.closest("[data-say]"); if (s) speak(s.dataset.say);
  const v = e.target.closest("[data-save]");
  if (v) { const on = await toggleWord(words[+v.dataset.save]); v.setAttribute("aria-pressed", on); v.textContent = on ? "★" : "☆"; }
});
render();
