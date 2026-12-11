import { esc, norm } from "./store.js";
const el = document.getElementById("zoekresultaten");
const q = new URLSearchParams(location.search).get("q") || "";
document.getElementById("q").value = q;
const idx = await fetch("/zoek-index.json").then((r) => r.json());
const terms = norm(q).split(/\s+/).filter(Boolean);
const scored = idx.map((p) => {
  const t = norm(p.t), d = norm(p.d), k = norm(p.k);
  let s = 0;
  for (const term of terms) { if (t.includes(term)) s += 5; if (d.includes(term)) s += 3; if (k.includes(term)) s += 1; }
  return { ...p, s };
}).filter((p) => terms.length && p.s >= terms.length).sort((a, b) => b.s - a.s);
el.innerHTML = !terms.length ? `<p class="empty">Typ een zoekterm bovenaan.</p>`
  : `<p class="count">${scored.length} resultaten voor “${esc(q)}”</p>` + (scored.map((p) => `<a class="result" href="${p.u}"><b>${esc(p.t)}</b><small>${esc(p.c)}</small><p>${esc(p.d)}</p></a>`).join("")
  || `<p class="empty">Niets gevonden. Zoek je een Frans woord? Probeer het <a href="/nl/taal/woordenboek/?q=${encodeURIComponent(q)}">woordenboek</a>.</p>`);
