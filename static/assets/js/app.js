// Offline-app: registreert de service worker (sw.js), de knop "Installeer de app"
// en de statuspagina /app/. Werkt zonder account.
const sw = "serviceWorker" in navigator;
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let installPrompt = null;

if (sw) {
  navigator.serviceWorker.register("/sw.js").catch((e) => console.warn("Service worker", e));
}

// Als app op het beginscherm: meteen alles offline bewaren (één keer).
if (sw && standalone && !localStorage.getItem("wif-alles")) {
  navigator.serviceWorker.ready.then((reg) => { reg.active?.postMessage({ type: "alles" }); localStorage.setItem("wif-alles", "1"); });
}

addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  document.querySelectorAll("[data-installeer]").forEach((b) => (b.hidden = false));
});
addEventListener("appinstalled", () => {
  installPrompt = null;
  localStorage.setItem("wif-alles", "1");
  navigator.serviceWorker?.ready.then((reg) => reg.active?.postMessage({ type: "alles" }));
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
    location.href = "/nl/app/#installeren";
  }
});

// ---------- statuspagina /app/ ----------
const app = document.getElementById("app-status");
const $ = (sel) => app?.querySelector(sel);
const mb = (b) => (b / 1048576).toLocaleString("nl-BE", { maximumFractionDigits: 1 }) + " MB";
let lijst = null;

function toonInstallStatus() {
  const el = document.getElementById("app-install");
  if (!el) return;
  if (standalone) el.innerHTML = `<p class="app-ok">✓ Je gebruikt France Midi Café nu als app.</p>`;
  else if (installPrompt) el.querySelector("[data-installeer]").hidden = false;
}

async function telBewaard() {
  if (!app || !("caches" in window)) return;
  lijst ??= await fetch("/offline-lijst.json", { cache: "no-store" }).then((r) => r.json()).catch(() => null);
  if (!lijst) return;
  const sleutels = async (naam) => new Set((await (await caches.open(naam)).keys()).map((r) => new URL(r.url).pathname));
  const kern = await sleutels("wif-kern");
  const audio = await sleutels("wif-audio");
  const telIn = (lst, set) => lst.filter((u) => set.has(u)).length;
  const alleBlad = [...lijst.kern, ...lijst.paginas].filter((u) => u.endsWith("/"));
  const blad = telIn(alleBlad, kern);
  const art = telIn(lijst.artikels, kern);
  const aud = telIn(lijst.audio, audio);
  const totaal = lijst.kern.length + lijst.paginas.length + lijst.audio.length;
  const bewaard = telIn([...lijst.kern, ...lijst.paginas], kern) + aud;
  const pct = Math.round((bewaard / totaal) * 100);
  $("[data-pct]").textContent = pct + "%";
  $("[data-balk]").style.width = pct + "%";
  $("[data-paginas]").textContent = `${blad} / ${alleBlad.length}`;
  $("[data-artikels]").textContent = `${art} / ${lijst.artikels.length}`;
  $("[data-audio]").textContent = `${aud} / ${lijst.audio.length}`;
  $("[data-woorden]").textContent = lijst.woorden.toLocaleString("nl-BE");
  const est = await navigator.storage?.estimate?.();
  $("[data-opslag]").textContent = est?.usage ? mb(est.usage) : "–";
  const status = $("[data-status]");
  if (pct === 100) { status.textContent = "100% offline"; status.className = "app-pill app-pill-ok"; }
  else if (bewaard > 0) { status.textContent = "Gedeeltelijk offline"; status.className = "app-pill app-pill-half"; }
  else { status.textContent = "Nog niet offline"; status.className = "app-pill"; }
  $("[data-bewaar]").textContent = pct === 100 ? "Vernieuwen" : "Alles offline bewaren";
}

if (app) {
  toonInstallStatus();
  if (!sw || !("caches" in window)) {
    app.innerHTML = `<p>Je browser ondersteunt geen offline opslag. Probeer Chrome, Edge, Firefox of Safari.</p>`;
  } else {
    telBewaard();
    $("[data-bewaar]").addEventListener("click", async () => {
      if (!navigator.onLine) { $("[data-melding]").textContent = "Je bent nu offline. Probeer opnieuw als je internet hebt."; return; }
      const reg = await navigator.serviceWorker.ready;
      const vernieuwen = $("[data-bewaar]").textContent === "Vernieuwen";
      navigator.storage?.persist?.();
      localStorage.setItem("wif-alles", "1");
      reg.active.postMessage({ type: "alles", vernieuwen });
      $("[data-bewaar]").disabled = true;
      $("[data-melding]").textContent = "Bezig met bewaren…";
    });
    navigator.serviceWorker.addEventListener("message", (e) => {
      const d = e.data || {};
      if (d.type === "voortgang") {
        const wat = { kern: "basis", paginas: "pagina's", audio: "uitspraak" }[d.soort] || "";
        $("[data-melding]").textContent = d.af ? `Klaar met ${wat}.` : `Bezig met ${wat}: ${d.klaar} van ${d.totaal}…`;
        telBewaard();
      }
      if (d.type === "alles-klaar") {
        $("[data-bewaar]").disabled = false;
        $("[data-melding]").textContent = "Alles is bewaard. De app werkt nu ook zonder internet.";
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
  b.innerHTML = `Je bent offline. Bewaarde pagina's en taaltools werken gewoon. <a href="/nl/app/">Wat is bewaard?</a>`;
  document.body.prepend(b);
}
addEventListener("online", offlineBalk);
addEventListener("offline", offlineBalk);
offlineBalk();
