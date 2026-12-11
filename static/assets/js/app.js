// Offline-app: registreert de service worker (sw.js), de knop "Installeer de app"
// en de statuspagina /app/. Werkt zonder account.
const sw = "serviceWorker" in navigator;
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let installPrompt = null;
const TAAL = document.documentElement.lang || "nl";
const LOCALE = TAAL === "nl" ? "nl-BE" : TAAL;
const t = (s, ...a) => ((window.WIF_T || {})[s] ?? s).replace(/\{(\d)\}/g, (m, i) => a[i]);

// Taalkiezer: de keuze onthouden voor de startpagina (cafe.francemidi.com/ volgt anders de browser).
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-taal]");
  if (a) document.cookie = `taal=${a.dataset.taal}; path=/; max-age=31536000; samesite=lax`;
});

if (sw) {
  navigator.serviceWorker.register("/sw.js").catch((e) => console.warn("Service worker", e));
  // De basis van deze taal (startpagina, SOS, app) offline bewaren. De service worker doet dat één keer per taal.
  navigator.serviceWorker.ready.then((reg) => reg.active?.postMessage({ type: "taal", taal: TAAL }));
}

// Als app op het beginscherm: meteen alles offline bewaren (één keer per taal).
const ALLES_SLEUTEL = TAAL === "nl" ? "wif-alles" : `wif-alles-${TAAL}`;
if (sw && standalone && !localStorage.getItem(ALLES_SLEUTEL)) {
  navigator.serviceWorker.ready.then((reg) => { reg.active?.postMessage({ type: "alles", taal: TAAL }); localStorage.setItem(ALLES_SLEUTEL, "1"); });
}

addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  document.querySelectorAll("[data-installeer]").forEach((b) => (b.hidden = false));
});
addEventListener("appinstalled", () => {
  installPrompt = null;
  localStorage.setItem(ALLES_SLEUTEL, "1");
  navigator.serviceWorker?.ready.then((reg) => reg.active?.postMessage({ type: "alles", taal: TAAL }));
  toonInstallStatus();
});

document.addEventListener("click", async (e) => {
  const knop = e.target.closest("[data-installeer]");
  if (!knop) return;
  e.preventDefault();
  if (installPrompt) {
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
  } else {
    location.href = `/${TAAL}/app/#installeren`;
  }
});

// ---------- statuspagina /app/ ----------
const app = document.getElementById("app-status");
const $ = (sel) => app?.querySelector(sel);
const mb = (b) => (b / 1048576).toLocaleString(LOCALE, { maximumFractionDigits: 1 }) + " MB";
let lijst = null;

function toonInstallStatus() {
  const el = document.getElementById("app-install");
  if (!el) return;
  if (standalone) el.innerHTML = `<p class="app-ok">${t("✓ Je gebruikt France Midi Café nu als app.")}</p>`;
  else if (installPrompt) el.querySelector("[data-installeer]").hidden = false;
}

async function telBewaard() {
  if (!app || !("caches" in window)) return;
  lijst ??= await fetch("/offline-lijst.json", { cache: "no-store" }).then((r) => r.json()).then((l) => ({ basis: l.basis, ...(l.talen[TAAL] || l.talen.nl) })).catch(() => null);
  if (!lijst) return;
  const sleutels = async (naam) => new Set((await (await caches.open(naam)).keys()).map((r) => new URL(r.url).pathname));
  const kern = await sleutels("wif-kern");
  const audio = await sleutels("wif-audio");
  const telIn = (lst, set) => lst.filter((u) => set.has(u)).length;
  const alleBlad = [...lijst.kern, ...lijst.paginas].filter((u) => u.endsWith("/"));
  const blad = telIn(alleBlad, kern);
  const art = telIn(lijst.artikels, kern);
  const aud = telIn(lijst.audio, audio);
  const totaal = lijst.basis.length + lijst.kern.length + lijst.paginas.length + lijst.audio.length;
  const bewaard = telIn([...lijst.basis, ...lijst.kern, ...lijst.paginas], kern) + aud;
  const pct = Math.round((bewaard / totaal) * 100);
  $("[data-pct]").textContent = pct + "%";
  $("[data-balk]").style.width = pct + "%";
  $("[data-paginas]").textContent = `${blad} / ${alleBlad.length}`;
  $("[data-artikels]").textContent = `${art} / ${lijst.artikels.length}`;
  $("[data-audio]").textContent = `${aud} / ${lijst.audio.length}`;
  $("[data-woorden]").textContent = lijst.woorden.toLocaleString(LOCALE);
  const est = await navigator.storage?.estimate?.();
  $("[data-opslag]").textContent = est?.usage ? mb(est.usage) : "–";
  const status = $("[data-status]");
  if (pct === 100) { status.textContent = t("100% offline"); status.className = "app-pill app-pill-ok"; }
  else if (bewaard > 0) { status.textContent = t("Gedeeltelijk offline"); status.className = "app-pill app-pill-half"; }
  else { status.textContent = t("Nog niet offline"); status.className = "app-pill"; }
  $("[data-bewaar]").textContent = pct === 100 ? t("Vernieuwen") : t("Alles offline bewaren");
}

if (app) {
  toonInstallStatus();
  if (!sw || !("caches" in window)) {
    app.innerHTML = `<p>${t("Je browser ondersteunt geen offline opslag. Probeer Chrome, Edge, Firefox of Safari.")}</p>`;
  } else {
    telBewaard();
    $("[data-bewaar]").addEventListener("click", async () => {
      if (!navigator.onLine) { $("[data-melding]").textContent = t("Je bent nu offline. Probeer opnieuw als je internet hebt."); return; }
      const reg = await navigator.serviceWorker.ready;
      const vernieuwen = $("[data-bewaar]").textContent === t("Vernieuwen");
      navigator.storage?.persist?.();
      localStorage.setItem(ALLES_SLEUTEL, "1");
      reg.active.postMessage({ type: "alles", taal: TAAL, vernieuwen });
      $("[data-bewaar]").disabled = true;
      $("[data-melding]").textContent = t("Bezig met bewaren…");
    });
    navigator.serviceWorker.addEventListener("message", (e) => {
      const d = e.data || {};
      if (d.type === "voortgang") {
        const wat = t({ kern: "basis", paginas: "pagina's", audio: "uitspraak" }[d.soort] || "");
        $("[data-melding]").textContent = d.af ? t("Klaar met {0}.", wat) : t("Bezig met {0}: {1} van {2}…", wat, d.klaar, d.totaal);
        telBewaard();
      }
      if (d.type === "alles-klaar") {
        $("[data-bewaar]").disabled = false;
        $("[data-melding]").textContent = t("Alles is bewaard. De app werkt nu ook zonder internet.");
        telBewaard();
      }
    });
  }
  const uitleg = document.getElementById("installeren-uitleg");
  if (uitleg && ios) uitleg.querySelector("[data-ios]")?.setAttribute("open", "");
}

// Kleine melding bovenaan als je offline bent.
function offlineBalk() {
  let b = document.getElementById("offline-balk");
  if (navigator.onLine) { b?.remove(); return; }
  if (b) return;
  b = document.createElement("div");
  b.id = "offline-balk";
  b.className = "offline-balk";
  b.innerHTML = `${t("Je bent offline. Bewaarde pagina's en taaltools werken gewoon.")} <a href="/${TAAL}/app/">${t("Wat is bewaard?")}</a>`;
  document.body.prepend(b);
}
addEventListener("online", offlineBalk);
addEventListener("offline", offlineBalk);
offlineBalk();
