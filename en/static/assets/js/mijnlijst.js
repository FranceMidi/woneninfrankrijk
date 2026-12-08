import { esc, speak, listWords, toggleWord, supabaseEnabled, getClient, getUser, syncLocalToAccount } from "./store.js";
const box = document.getElementById("account-box"), el = document.getElementById("mijnlijst");

async function renderAccount() {
  if (!supabaseEnabled) {
    box.innerHTML = `<p><b>Your words are saved on this device.</b> Accounts to have your list on all your devices are coming soon.</p>`;
    return;
  }
  const user = await getUser();
  if (user) {
    box.innerHTML = `<p>Logged in as <b>${esc(user.email)}</b>. Your list and course progress are safe in your account.</p><form><button class="btn btn-line btn-small" type="button" data-logout>Log out</button></form>`;
    return;
  }
  box.innerHTML = `<p><b>Your word list and course progress on all your devices?</b> Log in with Google, or enter your email address and we'll send you a link. No password needed.</p>
    <p class="login-google"><button class="btn btn-google" type="button" data-google><svg aria-hidden="true" viewBox="0 0 48 48" width="20" height="20"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Log in with Google</button></p>
    <p class="login-of"><span>or with a link by email</span></p>
    <form data-login><label class="sr" for="mail">Email address</label><input id="mail" type="email" required placeholder="you@example.com"><button class="btn btn-rouge btn-small" type="submit">Send me a link</button>
    <label class="login-ok"><input type="checkbox" id="nb-optin"><span>Also send me the Midi France and France Midi newsletter (tips and the occasional offer). Unsubscribe any time. <a href="/privacy/">Privacy</a></span></label></form><p class="login-msg" aria-live="polite"></p>`;
}

box.addEventListener("submit", async (e) => {
  e.preventDefault();
  const sb = await getClient(), mail = box.querySelector("#mail").value, msg = box.querySelector(".login-msg");
  const { error } = await sb.auth.signInWithOtp({ email: mail, options: { emailRedirectTo: location.origin + "/my-words/", data: { lang: "en", site: "midifrance" } } });
  msg.textContent = error ? "That didn't work: " + error.message : "Check your inbox and click the link.";
  // Nieuwsbrief alleen als het (niet vooraf aangevinkte) vakje bewust is aangevinkt.
  if (!error && box.querySelector("#nb-optin")?.checked) {
    fetch("/api/nieuwsbrief", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: mail, toestemming: true, bron: "en-account" }) }).catch(() => {});
  }
});
box.addEventListener("click", async (e) => {
  if (e.target.closest("[data-google]")) {
    // Nieuwsbriefkeuze onthouden tot we terug zijn van Google.
    if (box.querySelector("#nb-optin")?.checked) localStorage.setItem("mf-nb-optin", "1");
    const sb = await getClient();
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/my-words/" } });
    if (error) box.querySelector(".login-msg").textContent = "Logging in with Google didn't work: " + error.message;
    return;
  }
  if (e.target.closest("[data-logout]")) { const sb = await getClient(); await sb.auth.signOut(); renderAccount(); renderList(); }
});

async function renderList() {
  const words = await listWords();
  if (!words.length) { el.innerHTML = `<p class="empty">No words saved yet. Go to the <a href="/learn-french/dictionary/">dictionary</a> and click ☆ next to a word.</p>`; return; }
  el.innerHTML = `<p class="count">${words.length} words · <button class="chip" type="button" data-csv>Download as a list (CSV)</button></p><ul class="words">${words.map((w, i) => `
    <li class="word"><span class="word-fr ${w.gender ? "g-" + w.gender : ""}">${esc(w.fr)}</span><span class="word-nl">${esc(w.en)}</span>
    <span class="word-actions"><button class="icon-btn" type="button" data-say="${esc(w.fr)}" aria-label="Pronunciation">🔊</button><button class="icon-btn" type="button" data-del="${i}" aria-pressed="true" aria-label="Remove ${esc(w.fr)}">★</button></span></li>`).join("")}</ul>`;
  el.onclick = async (e) => {
    const s = e.target.closest("[data-say]"); if (s) speak(s.dataset.say);
    const d = e.target.closest("[data-del]"); if (d) { const w = words[+d.dataset.del]; await toggleWord({ fr: w.fr, en: w.en, g: w.gender }); renderList(); }
    if (e.target.closest("[data-csv]")) {
      const csv = "french;english;gender\n" + words.map((w) => [w.fr, w.en, w.gender || ""].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(";")).join("\n");
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })), download: "my-french-words.csv" });
      a.click();
    }
  };
}

if (supabaseEnabled) { const sb = await getClient(); sb.auth.onAuthStateChange(async (ev) => { if (ev === "SIGNED_IN") {
  await syncLocalToAccount(); renderAccount(); renderList();
  nieuwsbriefNaGoogle();
} }); }
renderAccount(); renderList();

// Na terugkeer van Google: nieuwsbrief alleen als het vakje vóór het inloggen bewust was aangevinkt.
async function nieuwsbriefNaGoogle() {
  if (localStorage.getItem("mf-nb-optin") !== "1") return;
  const u = await getUser();
  if (!u) return;
  localStorage.removeItem("mf-nb-optin");
  fetch("/api/nieuwsbrief", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: u.email, naam: u.user_metadata?.full_name || "", toestemming: true, bron: "en-account-google" }) }).catch(() => {});
}
if (supabaseEnabled) nieuwsbriefNaGoogle();
