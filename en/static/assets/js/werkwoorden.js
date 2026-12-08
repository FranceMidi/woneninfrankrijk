import { esc, speak } from "./store.js";
const el = document.getElementById("werkwoorden");
const verbs = await fetch("/data/verbs.json").then((r) => r.json());
const TENSES = [["present", "Présent", "now"], ["passe_compose", "Passé composé", "completed past"], ["imparfait", "Imparfait", "ongoing past, habits"], ["futur", "Futur simple", "future"]];
const PRON = ["je", "tu", "il/elle/on", "nous", "vous", "ils/elles"];
let current = decodeURIComponent(location.hash.slice(1)) || verbs[0].inf;
el.innerHTML = `<div class="verb-pick" role="group" aria-label="Choose a verb">${verbs.map((v) => `<button class="chip" type="button" data-v="${esc(v.inf)}">${esc(v.inf)}</button>`).join("")}</div><div id="verb"></div>`;
const out = el.querySelector("#verb");
const withPron = (p, form) => (p === "je" && /^[aeiouhéèê]/i.test(form) ? "j'" : p + " ");
function render() {
  const v = verbs.find((x) => x.inf === current) || verbs[0];
  el.querySelectorAll("[data-v]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === v.inf));
  out.innerHTML = `<div class="verb-head"><h2>${esc(v.inf)} <button class="icon-btn" type="button" data-say="${esc(v.inf)}" aria-label="Pronunciation">🔊</button></h2><p>${esc(v.en)}${v.noot ? " · " + esc(v.noot) : ""}</p></div>
  <div class="tenses">${TENSES.map(([k, name, sub]) => `<div class="tense"><h3>${name} <small style="text-transform:none;letter-spacing:0;color:var(--ink-soft)">(${sub})</small></h3><ol>${v[k].map((f, i) => (f === "-" ? "" : `<li><span class="pr">${withPron(v.impersoneel ? "il" : PRON[i], f)}</span>${esc(f)}</li>`)).join("")}</ol></div>`).join("")}</div>
  ${v.vb ? `<p style="margin-top:16px"><b>Example:</b> <span lang="fr">${esc(v.vb.fr)}</span> <span style="color:var(--ink-soft)">(${esc(v.vb.en)})</span></p>` : ""}`;
}
el.addEventListener("click", (e) => {
  const b = e.target.closest("[data-v]"); if (b) { current = b.dataset.v; history.replaceState(null, "", "#" + encodeURIComponent(current)); render(); }
  const s = e.target.closest("[data-say]"); if (s) speak(s.dataset.say);
});
render();
