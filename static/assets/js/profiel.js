// Profielblok op /mijn-lijst/: punten, beloningen en (als je bent aangemeld) de nieuwsbrief.
import { esc, supabaseEnabled, getUser, getClient, syncLeerpad } from "./store.js";
import { berekenPunten, laadBeloningen, REGELS, bewaarCommunityPunten } from "./punten.js";

const el = document.getElementById("profiel");

async function toon() {
  const p = berekenPunten();
  const bel = (await laadBeloningen()).filter((b) => b.url); // alleen tonen wat echt te downloaden is
  const volgende = bel.find((b) => b.punten > p.totaal);
  el.innerHTML = `
  <div class="prof-grid">
    <div class="prof-kaart prof-punten">
      <p class="box-title">Jouw punten</p>
      <p class="prof-totaal"><b>${p.totaal}</b> pt</p>
      <p class="prof-klein">Verdiend met oefenen: leerpad ${p.leerpad} · woorden ${p.woorden} · quiz ${p.quiz}${p.community ? ` · community ${p.community}` : ""}</p>
      ${volgende ? `<div class="app-balk"><div style="width:${Math.min(100, Math.round((p.totaal / volgende.punten) * 100))}%"></div></div><p class="prof-klein">Nog ${volgende.punten - p.totaal} punten tot <b>${esc(volgende.titel)}</b>.</p>` : ""}
      <details class="prof-regels"><summary>Hoe verdien je punten?</summary><ul>${REGELS.map(([t, n]) => `<li>${esc(t)}: <b>${n}</b></li>`).join("")}</ul><p class="prof-klein">Begin met het <a href="/taal/leerpad/">leerpad</a> of de quiz <a href="/taal/le-la/">Le of la?</a>, of doe een voorstel in de <a href="/community/">community</a>.</p></details>
    </div>
    <div class="prof-kaart">
      <p class="box-title">Vrij te spelen</p>
      ${bel.length ? `<ul class="prof-bel">${bel.map((b) => {
        const open = p.totaal >= b.punten;
        return `<li class="${open ? "open" : ""}"><span class="prof-bel-icoon" aria-hidden="true">${open ? "🎁" : "🔒"}</span><span><b>${esc(b.titel)}</b><br><small>${esc(b.tekst || "")}</small></span>${open ? `<a class="btn btn-rouge btn-small" href="${esc(b.url)}" download>Download</a>` : `<span class="prof-nodig">${b.punten} pt</span>`}</li>`;
      }).join("")}</ul>` : `<p class="prof-klein">Verzamel punten met het leerpad, de quiz en je woordenlijst. Met je punten speel je printbare themakaarten vrij.</p>`}
    </div>
    <div class="prof-kaart" id="prof-nb" hidden></div>
  </div>`;
  nieuwsbrief();
}

async function nieuwsbrief() {
  const box = el.querySelector("#prof-nb");
  if (!supabaseEnabled) return;
  const u = await getUser().catch(() => null);
  if (!u) return;
  const al = localStorage.getItem("wif-nb-ingeschreven") === u.email;
  box.hidden = false;
  box.innerHTML = `<p class="box-title">Nieuwsbrief en updates</p>
    ${al ? `<p>✓ Je bent ingeschreven met <b>${esc(u.email)}</b>. Uitschrijven doe je met één klik onderaan elke mail.</p>`
      : `<label class="login-ok"><input type="checkbox" data-nb><span>Ja, stuur me de nieuwsbrief van Wonen in Frankrijk en France Midi op <b>${esc(u.email)}</b>: praktische tips, nieuwe onderwerpen en af en toe een aanbod. Uitschrijven kan altijd. <a href="/privacy/">Privacy</a></span></label>
         <p><button class="btn btn-rouge btn-small" type="button" data-nb-opslaan>Opslaan</button></p><p class="login-msg" aria-live="polite"></p>`}`;
  box.querySelector("[data-nb-opslaan]")?.addEventListener("click", async () => {
    const msg = box.querySelector(".login-msg");
    if (!box.querySelector("[data-nb]").checked) { msg.textContent = "Vink het vakje aan om je in te schrijven."; return; }
    try {
      const r = await fetch("/api/nieuwsbrief", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: u.email, naam: u.user_metadata?.full_name || "", toestemming: true, bron: "profiel" }) });
      const j = await r.json();
      if (!j.ok) { msg.textContent = j.fout || "Dat lukte niet."; return; }
      localStorage.setItem("wif-nb-ingeschreven", u.email);
      msg.textContent = j.nieuw ? "Bedankt! Kijk in je mailbox om te bevestigen." : "Je stond al ingeschreven. Bedankt!";
    } catch { msg.textContent = "Geen verbinding. Probeer opnieuw als je internet hebt."; }
  });
}

toon();
addEventListener("wif-punten", toon);
// Leerpad en communitypunten ophalen voor wie is aangemeld (voorstellen en stemmen op /community/).
(async () => {
  if (!supabaseEnabled) return;
  const u = await getUser().catch(() => null);
  if (!u) return;
  const sb = await getClient();
  try { await syncLeerpad(sb); } catch { /* offline */ }
  try {
    const { data } = await sb.rpc("mijn_community_punten");
    if (data?.[0]) bewaarCommunityPunten(data[0]);
  } catch { /* offline: bewaarde punten blijven staan */ }
})();
addEventListener("storage", toon);
