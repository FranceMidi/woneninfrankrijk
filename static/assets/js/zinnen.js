import { esc, speak, VERT, DATA, t } from "./store.js";
const el = document.getElementById("zinnen");
const groups = await fetch(DATA + "zinnen.json").then((r) => r.json());
el.innerHTML = `
  <div class="chips" role="group" aria-label="${t("Situatie")}">${groups.map((g, i) => `<a class="chip" href="#${g.id}">${esc(g.titel)}</a>`).join("")}</div>
  ${groups.map((g) => `<section class="phrase-group" id="${g.id}"><h2>${esc(g.titel)}</h2>${g.zinnen.map((z) => `
    <div class="phrase"><span class="phrase-fr" lang="fr">${esc(z.fr)}</span><span class="phrase-nl">${esc(z[VERT])}</span><button class="icon-btn" type="button" data-say="${esc(z.fr)}" aria-label="${t("Lees voor")}">🔊</button></div>`).join("")}</section>`).join("")}`;
el.addEventListener("click", (e) => { const s = e.target.closest("[data-say]"); if (s) speak(s.dataset.say); });
