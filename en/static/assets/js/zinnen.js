import { esc, speak } from "./store.js";
const el = document.getElementById("zinnen");
const groups = await fetch("/data/phrases.json").then((r) => r.json());
el.innerHTML = `
  <div class="chips" role="group" aria-label="Situation">${groups.map((g) => `<a class="chip" href="#${g.id}">${esc(g.title)}</a>`).join("")}</div>
  ${groups.map((g) => `<section class="phrase-group" id="${g.id}"><h2>${esc(g.title)}</h2>${g.phrases.map((z) => `
    <div class="phrase"><span class="phrase-fr" lang="fr">${esc(z.fr)}</span><span class="phrase-nl">${esc(z.en)}</span><button class="icon-btn" type="button" data-say="${esc(z.fr)}" aria-label="Read aloud">🔊</button></div>`).join("")}</section>`).join("")}`;
el.addEventListener("click", (e) => { const s = e.target.closest("[data-say]"); if (s) speak(s.dataset.say); });
