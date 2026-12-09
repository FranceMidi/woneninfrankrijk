import { esc, speak, listWords, toggleWord, supabaseEnabled, getClient, getUser, syncLocalToAccount } from "./store.js";
const box = document.getElementById("account-box"), el = document.getElementById("mijnlijst");

async function renderAccount() {
  if (!supabaseEnabled) {
    box.innerHTML = `<p><b>Je woorden staan op dit toestel.</b> Accounts om je lijst op al je toestellen te hebben, komen binnenkort.</p>`;
    return;
  }
  const user = await getUser();
  if (user) {
    box.innerHTML = `<p>Aangemeld als <b>${esc(user.email)}</b>. Je lijst staat veilig in je account.</p><form><button class="btn btn-line btn-small" type="button" data-logout>Afmelden</button></form>`;
    return;
  }
  box.innerHTML = `<p><b>Je lijst en je leerpad op al je toestellen?</b> Log in met Google, of vul je e-mailadres in en je krijgt een link. Geen wachtwoord nodig.</p>
    <p class="login-google"><button class="btn btn-google" type="button" data-google><svg aria-hidden="true" viewBox="0 0 48 48" width="20" height="20"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Inloggen met Google</button></p>
    <p class="login-of"><span>of met een link per e-mail</span></p>
    <form data-login><label class="sr" for="mail">E-mailadres</label><input id="mail" type="email" required placeholder="jij@voorbeeld.be"><button class="btn btn-rouge btn-small" type="submit">Stuur me een link</button>
    <label class="login-ok"><input type="checkbox" id="nb-optin"><span>Stuur me ook de nieuwsbrief van Wonen in Frankrijk en France Midi (tips en af en toe een aanbod). Uitschrijven kan altijd. <a href="/privacy/">Privacy</a></span></label></form><p class="login-msg" aria-live="polite"></p>`;
}

box.addEventListener("submit", async (e) => {
  e.preventDefault();
  const sb = await getClient(), mail = box.querySelector("#mail").value, msg = box.querySelector(".login-msg");
  const { error } = await sb.auth.signInWithOtp({ email: mail, options: { emailRedirectTo: location.origin + "/mijn-lijst/" } });
  msg.textContent = error ? "Dat lukte niet: " + error.message : "Kijk in je mailbox en klik op de link.";
  // Nieuwsbrief alleen als het (niet vooraf aangevinkte) vakje bewust is aangevinkt.
  if (!error && box.querySelector("#nb-optin")?.checked) {
    fetch("/api/nieuwsbrief", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: mail, toestemming: true, bron: "account" }) }).catch(() => {});
  }
});
box.addEventListener("click", async (e) => {
  if (e.target.closest("[data-google]")) {
    // Nieuwsbriefkeuze onthouden tot we terug zijn van Google.
    if (box.querySelector("#nb-optin")?.checked) localStorage.setItem("wif-nb-optin", "1");
    const sb = await getClient();
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/mijn-lijst/" } });
    if (error) box.querySelector(".login-msg").textContent = "Inloggen met Google lukte niet: " + error.message;
    return;
  }
  if (e.target.closest("[data-logout]")) { const sb = await getClient(); await sb.auth.signOut(); renderAccount(); renderList(); }
});

async function renderList() {
  const words = await listWords();
  if (!words.length) { el.innerHTML = `<p class="empty">Nog geen woorden bewaard. Ga naar het <a href="/taal/woordenboek/">woordenboek</a> en klik op ☆ bij een woord.</p>`; return; }
  el.innerHTML = `<p class="count">${words.length} woorden · <button class="chip" type="button" data-csv>Download als lijst (CSV)</button></p><ul class="words">${words.map((w, i) => `
    <li class="word"><span class="word-fr ${w.gender ? "g-" + w.gender : ""}">${esc(w.fr)}</span><span class="word-nl">${esc(w.nl)}</span>
    <span class="word-actions"><button class="icon-btn" type="button" data-say="${esc(w.fr)}" data-g="${esc(w.gender || "")}" aria-label="Uitspraak">🔊</button><button class="icon-btn" type="button" data-del="${i}" aria-pressed="true" aria-label="Verwijder ${esc(w.fr)}">★</button></span></li>`).join("")}</ul>`;
  el.onclick = async (e) => {
    const s = e.target.closest("[data-say]"); if (s) speak(s.dataset.say, { geslacht: s.dataset.g });
    const d = e.target.closest("[data-del]"); if (d) { const w = words[+d.dataset.del]; await toggleWord({ fr: w.fr, nl: w.nl, g: w.gender }); renderList(); }
    if (e.target.closest("[data-csv]")) {
      const csv = "frans;nederlands;geslacht\n" + words.map((w) => [w.fr, w.nl, w.gender || ""].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(";")).join("\n");
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })), download: "mijn-franse-woorden.csv" });
      a.click();
    }
  };
}

if (supabaseEnabled) { const sb = await getClient(); sb?.auth.onAuthStateChange(async (ev) => { if (ev === "SIGNED_IN") {
  await syncLocalToAccount(); renderAccount(); renderList();
  // Kwam je hier om in te loggen vanuit de community? Dan terug daarheen.
  const terug = localStorage.getItem("wif-terug");
  if (terug && terug.startsWith("/")) { localStorage.removeItem("wif-terug"); location.href = terug; return; }
  nieuwsbriefNaGoogle();
} }); }
renderAccount(); renderList();

// Na terugkeer van Google: nieuwsbrief alleen als het vakje vóór het inloggen bewust was aangevinkt.
async function nieuwsbriefNaGoogle() {
  if (localStorage.getItem("wif-nb-optin") !== "1") return;
  const u = await getUser();
  if (!u) return;
  localStorage.removeItem("wif-nb-optin");
  fetch("/api/nieuwsbrief", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: u.email, naam: u.user_metadata?.full_name || "", toestemming: true, bron: "account-google" }) }).catch(() => {});
}
if (supabaseEnabled) nieuwsbriefNaGoogle();
