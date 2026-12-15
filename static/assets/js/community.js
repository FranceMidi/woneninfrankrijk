// Community op /community/: voorstellen doen, stemmen en de roadmap (In de maak / Klaar).
// Data uit Supabase (zie supabase/community.sql). Lezen kan zonder account; voorstellen en stemmen na inloggen.
// Nieuwe voorstellen ziet alleen de indiener tot de beheerder ze goedkeurt.
import { esc, supabaseEnabled, getClient, getUser } from "./store.js";
import { bewaarCommunityPunten } from "./punten.js";

const SOORTEN = {
  themakaart: { naam: "Themakaart", icoon: "🗂️" },
  woorden: { naam: "Woorden", icoon: "🔤" },
  onderwerp: { naam: "Onderwerp", icoon: "📄" },
  anders: { naam: "Iets anders", icoon: "💡" },
};
const STATUS = { nieuw: "Wacht op goedkeuring", stemmen: "Open voor stemmen", in_de_maak: "In de maak", klaar: "Klaar", niet: "Niet gekozen" };

const el = {
  stem: document.getElementById("cm-stemmen"),
  maak: document.getElementById("cm-in-de-maak"),
  klaar: document.getElementById("cm-klaar"),
  eigen: document.getElementById("cm-eigen"),
  form: document.getElementById("cm-form"),
  beheer: document.getElementById("cm-beheer"),
  msg: document.getElementById("cm-msg"),
  filter: document.getElementById("cm-filter"),
};

let sb = null, user = null, beheerder = false, lijst = [], filter = "alle";

const melding = (tekst, soort = "ok") => { el.msg.className = "cm-msg " + soort; el.msg.textContent = tekst; el.msg.hidden = !tekst; };
const soortLabel = (s) => { const x = SOORTEN[s] || SOORTEN.anders; return `<span class="cm-soort cm-soort-${esc(s)}">${x.icoon} ${x.naam}</span>`; };
const stemTekst = (n) => (n === 1 ? "1 stem" : `${n} stemmen`);

function kaart(v, { stemknop = false, beheer = false } = {}) {
  const knop = stemknop
    ? user
      ? `<button type="button" class="cm-stemknop${v.mijn_stem ? " gestemd" : ""}" data-stem="${v.mijn_stem ? "uit" : "aan"}" aria-pressed="${v.mijn_stem}"><span aria-hidden="true">▲</span><b>${v.stemmen}</b><small>${v.mijn_stem ? "Gestemd" : "Stem"}</small></button>`
      : `<a class="cm-stemknop" href="/nl/mijn-lijst/" data-login title="Log in om te stemmen"><span aria-hidden="true">▲</span><b>${v.stemmen}</b><small>Stem</small></a>`
    : "";
  return `<article class="cm-kaart" data-id="${v.id}">
    ${knop}
    <div class="cm-body">
      <p class="cm-meta">${soortLabel(v.soort)}${v.van_mij ? ` <span class="cm-tag">Jouw voorstel</span>` : ""}${beheer || v.status === "nieuw" || v.status === "niet" ? ` <span class="cm-status cm-st-${v.status}">${STATUS[v.status]}</span>` : ""}</p>
      <h3>${esc(v.titel)}</h3>
      ${v.uitleg ? `<p class="cm-uitleg">${esc(v.uitleg)}</p>` : ""}
      ${!stemknop && v.status !== "nieuw" ? `<p class="cm-klein">${stemTekst(v.stemmen)}</p>` : ""}
      ${v.antwoord ? `<p class="cm-antwoord"><b>Koenraad en Bieke:</b> ${esc(v.antwoord)}</p>` : ""}
      ${v.status === "klaar" && v.url ? `<p><a class="btn btn-line btn-small" href="${esc(v.url)}">Bekijk het →</a></p>` : ""}
      ${v.van_mij && v.status === "nieuw" && !beheer ? `<p><button type="button" class="chip" data-wis>Verwijderen</button></p>` : ""}
      ${beheer ? beheerVelden(v) : ""}
    </div>
  </article>`;
}

function beheerVelden(v) {
  return `<div class="cm-beheer-velden">
    <p class="cm-klein">Ingediend door ${esc(v.indiener || "?")}</p>
    ${v.status === "nieuw" ? `<p><button type="button" class="btn btn-rouge btn-small" data-snel="stemmen">✓ Goedkeuren</button> <button type="button" class="chip" data-snel="niet">Niet kiezen</button></p>` : ""}
    <label>Titel <input data-f="titel" value="${esc(v.titel)}" maxlength="100"></label>
    <label>Status <select data-f="status">${Object.entries(STATUS).map(([k, t]) => `<option value="${k}"${k === v.status ? " selected" : ""}>${t}</option>`).join("")}</select></label>
    <label>Antwoord (zichtbaar voor iedereen) <textarea data-f="antwoord" rows="2" maxlength="1000">${esc(v.antwoord || "")}</textarea></label>
    <label>Link als het klaar is (bv. /themakaarten/bakker/) <input data-f="url" value="${esc(v.url || "")}" placeholder="/..."></label>
    <p><button type="button" class="btn btn-rouge btn-small" data-bewaar>Opslaan</button> <button type="button" class="chip" data-wis>Verwijderen</button></p>
  </div>`;
}

function toon() {
  const zicht = (s) => lijst.filter((v) => v.status === s);
  const stemmen = zicht("stemmen").filter((v) => filter === "alle" || v.soort === filter);
  el.stem.innerHTML = stemmen.length
    ? stemmen.map((v) => kaart(v, { stemknop: true })).join("")
    : `<p class="empty">${filter === "alle" ? "Er staan nog geen voorstellen open. Doe jij het eerste?" : "Nog geen voorstellen in deze soort."}</p>`;
  const maak = zicht("in_de_maak"), klaar = zicht("klaar");
  el.maak.innerHTML = maak.length ? maak.map((v) => kaart(v)).join("") : `<p class="empty">Hier komen de voorstellen waar we aan werken.</p>`;
  el.klaar.innerHTML = klaar.length ? klaar.map((v) => kaart(v)).join("") : `<p class="empty">Hier komt wat we dankzij jullie gemaakt hebben.</p>`;

  const eigen = lijst.filter((v) => v.van_mij && (v.status === "nieuw" || v.status === "niet"));
  el.eigen.hidden = !eigen.length;
  el.eigen.innerHTML = eigen.length ? `<h3 class="cm-h3">Jouw voorstellen die nog niet zichtbaar zijn</h3><p class="cm-klein">Wij lezen elk voorstel. Na goedkeuring komt het in de lijst hierboven en kan iedereen stemmen.</p>${eigen.map((v) => kaart(v)).join("")}` : "";

  if (beheerder) {
    const wacht = lijst.filter((v) => v.status === "nieuw");
    const rest = lijst.filter((v) => v.status !== "nieuw");
    el.beheer.hidden = false;
    el.beheer.innerHTML = `<h2>Beheer</h2><p class="cm-klein">Alleen jij ziet dit blok.</p>
      <h3 class="cm-h3">Wacht op goedkeuring (${wacht.length})</h3>${wacht.map((v) => kaart(v, { beheer: true })).join("") || `<p class="empty">Niets te keuren.</p>`}
      <details><summary class="cm-h3">Alle andere voorstellen (${rest.length})</summary>${rest.map((v) => kaart(v, { beheer: true })).join("")}</details>
      <div class="cm-beheerders"><h3 class="cm-h3">Beheerders</h3><ul id="cm-beheerders-lijst"><li class="cm-klein">Laden…</li></ul>
      <form data-beheerder class="cm-beheerder-form"><label for="cm-bh-mail">Beheerder toevoegen</label><input id="cm-bh-mail" type="email" required placeholder="e-mailadres"><button class="btn btn-rouge btn-small" type="submit">Toevoegen</button></form>
      <p class="cm-klein">De persoon moet al één keer ingelogd zijn op de site, met dat e-mailadres.</p></div>`;
    laadBeheerders();
    // Vanaf /beheer/ (link naar /community/#cm-beheer): naar het beheerblok scrollen zodra het er staat.
    if (location.hash === "#cm-beheer") el.beheer.scrollIntoView();
  }
}

async function laadBeheerders() {
  const ul = document.getElementById("cm-beheerders-lijst");
  if (!ul) return;
  const { data, error } = await sb.rpc("community_beheerders_lijst");
  if (error) { ul.innerHTML = `<li class="cm-klein">Kon de lijst niet laden.</li>`; return; }
  ul.innerHTML = (data || []).map((b) => `<li>${esc(b.email)}${b.ik ? " <small>(jij)</small>" : ` <button type="button" class="chip" data-bh-weg="${b.user_id}">Verwijderen</button>`}</li>`).join("");
}

async function laad() {
  if (!sb) return;
  const { data, error } = await sb.rpc("community_lijst");
  if (error) { console.warn(error); melding("De lijst kon niet geladen worden. Probeer het later opnieuw.", "fout"); return; }
  lijst = data || [];
  toon();
  if (user) {
    const { data: p } = await sb.rpc("mijn_community_punten");
    if (p?.[0]) bewaarCommunityPunten(p[0]);
  }
}

function formulier() {
  if (!user) {
    el.form.innerHTML = `<p><b>Heb je een idee?</b> Log in om iets voor te stellen of te stemmen. Dat gaat met Google of met een link per e-mail, zonder wachtwoord.</p><p><a class="btn btn-rouge" href="/nl/mijn-lijst/" data-login>Inloggen</a></p>`;
    return;
  }
  el.form.innerHTML = `<form data-voorstel>
    <fieldset class="cm-soorten"><legend>Wat stel je voor?</legend>
      ${Object.entries(SOORTEN).map(([k, s], i) => `<label><input type="radio" name="soort" value="${k}"${i === 0 ? " checked" : ""}> ${s.icoon} ${s.naam}</label>`).join("")}
    </fieldset>
    <label for="cm-titel">In één zin</label>
    <input id="cm-titel" name="titel" required minlength="3" maxlength="100" placeholder="Bv. een themakaart voor bij de bakker">
    <label for="cm-uitleg">Wat moet erin? <small>(niet verplicht)</small></label>
    <textarea id="cm-uitleg" name="uitleg" rows="3" maxlength="1000" placeholder="Welke woorden, welke situatie, waarom het je zou helpen…"></textarea>
    <p><button class="btn btn-rouge" type="submit">Voorstel insturen</button></p>
    <p class="cm-klein">Wij lezen elk voorstel voor het in de lijst komt. Je naam en e-mailadres worden nooit getoond.</p>
  </form>`;
}

document.addEventListener("click", async (e) => {
  // Inloggen gebeurt op /mijn-lijst/; daarna sturen we je hierheen terug.
  if (e.target.closest("[data-login]")) localStorage.setItem("wif-terug", "/nl/community/");

  const f = e.target.closest("#cm-filter [data-soort]");
  if (f) {
    filter = f.dataset.soort;
    el.filter.querySelectorAll("[data-soort]").forEach((b) => b.setAttribute("aria-pressed", String(b === f)));
    toon();
    return;
  }

  const weg = e.target.closest("[data-bh-weg]");
  if (weg && beheerder) {
    if (!weg.dataset.zeker) { weg.dataset.zeker = "1"; weg.textContent = "Zeker? Klik nog eens"; return; }
    const { error } = await sb.rpc("community_beheerder_verwijderen", { uid: weg.dataset.bhWeg });
    if (error) { melding("Verwijderen lukte niet.", "fout"); return; }
    melding("Beheerder verwijderd.");
    return laadBeheerders();
  }

  const kaartEl = e.target.closest(".cm-kaart");
  if (!kaartEl || !sb || !user) return;
  const id = kaartEl.dataset.id;

  const stem = e.target.closest("[data-stem]");
  if (stem) {
    stem.disabled = true;
    const { error } = stem.dataset.stem === "aan"
      ? await sb.from("voorstel_stemmen").insert({ voorstel_id: id })
      : await sb.from("voorstel_stemmen").delete().eq("voorstel_id", id).eq("user_id", user.id);
    if (error && !/duplicate key/i.test(error.message || "")) { stem.disabled = false; melding("Stemmen lukte niet. Probeer opnieuw.", "fout"); return; }
    return laad();
  }

  const wis = e.target.closest("[data-wis]");
  if (wis) {
    if (!wis.dataset.zeker) { wis.dataset.zeker = "1"; wis.textContent = "Zeker? Klik nog eens"; return; }
    const { error } = await sb.from("voorstellen").delete().eq("id", id);
    if (error) { melding("Verwijderen lukte niet.", "fout"); return; }
    melding("Het voorstel is verwijderd.");
    return laad();
  }

  const snel = e.target.closest("[data-snel]");
  if (snel && beheerder) {
    kaartEl.querySelector('[data-f="status"]').value = snel.dataset.snel;
    kaartEl.querySelector("[data-bewaar]").click();
    return;
  }

  const bewaar = e.target.closest("[data-bewaar]");
  if (bewaar && beheerder) {
    const waarde = (k) => kaartEl.querySelector(`[data-f="${k}"]`).value.trim();
    bewaar.disabled = true;
    const { error } = await sb.from("voorstellen").update({
      titel: waarde("titel"), status: waarde("status"), antwoord: waarde("antwoord") || null, url: waarde("url") || null,
    }).eq("id", id);
    bewaar.disabled = false;
    if (error) { melding("Opslaan lukte niet: " + error.message, "fout"); return; }
    melding("Opgeslagen.");
    laad();
  }
});

document.addEventListener("submit", async (e) => {
  const bh = e.target.closest("[data-beheerder]");
  if (bh && beheerder) {
    e.preventDefault();
    const mail = bh.querySelector("input").value.trim();
    const { data, error } = await sb.rpc("community_beheerder_toevoegen", { mail });
    if (error) { melding("Toevoegen lukte niet.", "fout"); return; }
    if (data === "geen_account") { melding(`Er is nog geen account met ${mail}. Laat die persoon eerst één keer inloggen op cafe.francemidi.com/nl/mijn-lijst/.`, "fout"); return; }
    bh.reset(); melding(`${mail} is nu beheerder.`);
    return laadBeheerders();
  }
  const form = e.target.closest("[data-voorstel]");
  if (!form) return;
  e.preventDefault();
  const d = new FormData(form);
  const titel = String(d.get("titel") || "").trim(), uitleg = String(d.get("uitleg") || "").trim();
  if (titel.length < 3) return melding("Beschrijf je voorstel in één zin.", "fout");
  const knop = form.querySelector("button[type=submit]");
  knop.disabled = true;
  const { error } = await sb.from("voorstellen").insert({ soort: d.get("soort"), titel, uitleg: uitleg || null });
  knop.disabled = false;
  if (error) {
    melding(/row-level security/i.test(error.message || "") ? "Je stuurde vandaag al 5 voorstellen. Morgen kan je weer." : "Insturen lukte niet. Probeer opnieuw.", "fout");
    return;
  }
  form.reset();
  melding("Bedankt! We lezen je voorstel. Zodra het goedgekeurd is, staat het in de lijst en krijg je 25 punten.");
  laad();
});

async function start() {
  if (!supabaseEnabled) { el.form.innerHTML = ""; return; }
  sb = await getClient();
  if (!sb) { melding("Geen verbinding. De community werkt alleen met internet.", "fout"); return; }
  user = await getUser();
  if (user) {
    const { data } = await sb.rpc("is_community_beheerder");
    beheerder = data === true;
  }
  formulier();
  laad();
}
start();
