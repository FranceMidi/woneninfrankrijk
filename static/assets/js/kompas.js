// Frans Kompas: windrichting in het Frans (met opgenomen uitspraak), de ligging (exposition) van een
// gevel of tuin, en een pijl terug naar een bewaarde plek (auto, huis). Werkt zonder internet:
// het kompas gebruikt de sensor van je toestel, de pijl het gps. Niets verlaat je toestel.
import { speak } from "./store.js";

const el = document.getElementById("kompas");
const $ = (s) => el.querySelector(s);
const R16 = [
  ["nord", "noorden"], ["nord-nord-est", "noordnoordoosten"], ["nord-est", "noordoosten"], ["est-nord-est", "oostnoordoosten"],
  ["est", "oosten"], ["est-sud-est", "oostzuidoosten"], ["sud-est", "zuidoosten"], ["sud-sud-est", "zuidzuidoosten"],
  ["sud", "zuiden"], ["sud-sud-ouest", "zuidzuidwesten"], ["sud-ouest", "zuidwesten"], ["ouest-sud-ouest", "westzuidwesten"],
  ["ouest", "westen"], ["ouest-nord-ouest", "westnoordwesten"], ["nord-ouest", "noordwesten"], ["nord-nord-ouest", "noordnoordwesten"],
];
const R8 = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ouest", "ouest", "nord-ouest"];
const lidV = (r) => (r === "est" || r === "ouest" ? "l'" : "le ");
const naarZin = (r) => `Je regarde vers ${lidV(r)}${r}.`;
const exposZin = (r, plein) => (plein ? `La maison est exposée plein ${r}.` : r === "est" || r === "ouest" ? `La maison est exposée à l'${r}.` : `La maison est exposée au ${r}.`);

let koers = null, modus = "kijk", pos = null, wacht = null;
const PLEKKEN = "wif-kompas-plekken";
const plekken = () => { try { return JSON.parse(localStorage.getItem(PLEKKEN)) || {}; } catch { return {}; } };

function richting(h) {
  const r16 = R16[Math.round(h / 22.5) % 16];
  const r8 = R8[Math.round(h / 45) % 8];
  const plein = [0, 90, 180, 270].some((a) => Math.min(Math.abs(h - a), 360 - Math.abs(h - a)) <= 5);
  return { r16, r8, plein };
}

function teken() {
  if (koers == null) return;
  const h = koers, { r16, r8, plein } = richting(h);
  $("[data-roos]").style.transform = `rotate(${-h}deg)`;
  $("[data-graden]").textContent = `${Math.round(h)}°`;
  // In de ligging-modus kijk je met je rug tegen de gevel naar buiten: de gevel is dan naar die kant gericht.
  $("[data-fr]").textContent = modus === "ligging" ? (plein ? `exposition plein ${r8}` : `exposition ${r16[0]}`) : (plein ? `plein ${r8}` : r16[0]);
  $("[data-nl]").textContent = modus === "ligging" ? `de gevel kijkt naar het ${r16[1]}` : `je kijkt naar het ${r16[1]}`;
  $("[data-zin]").textContent = modus === "ligging" ? exposZin(r8, plein) : naarZin(r8);
  tekenPijl();
}

function tekenPijl() {
  const p = plekken()[$("[data-doel]").value];
  const pijl = $("[data-pijl]");
  if (!p || !pos) { pijl.hidden = true; $("[data-afstand]").textContent = p ? "Gps zoeken…" : "Bewaar eerst een plek."; return; }
  const { afstand, peiling } = meet(pos.coords.latitude, pos.coords.longitude, p.lat, p.lon);
  pijl.hidden = false;
  pijl.style.transform = `rotate(${peiling - (koers ?? 0)}deg)`;
  $("[data-afstand]").textContent = afstand < 1000 ? `${Math.round(afstand)} m` : `${(afstand / 1000).toFixed(1).replace(".", ",")} km`;
  if (koers == null) $("[data-afstand]").textContent += " (zonder kompas wijst de pijl ten opzichte van het noorden)";
}

function meet(la1, lo1, la2, lo2) {
  const r = Math.PI / 180, f1 = la1 * r, f2 = la2 * r, dl = (lo2 - lo1) * r, df = f2 - f1;
  const a = Math.sin(df / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2;
  const afstand = 2 * 6371000 * Math.asin(Math.sqrt(a));
  const y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
  return { afstand, peiling: (Math.atan2(y, x) / r + 360) % 360 };
}

function opKoers(e) {
  let h = null;
  if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading; // iPhone
  else if (e.absolute && typeof e.alpha === "number") h = 360 - e.alpha; // Android
  if (h == null) return;
  h = (h + (screen.orientation?.angle || 0) + 360) % 360;
  // licht afvlakken
  koers = koers == null ? h : (koers + ((((h - koers) % 360) + 540) % 360 - 180) * 0.25 + 360) % 360;
  $("[data-melding]").textContent = "";
  requestAnimationFrame(teken);
}

async function start() {
  $("[data-start]").closest("p").hidden = true;
  $("[data-kompas]").hidden = false;
  let geweigerd = false;
  try {
    // iPhone/iPad vragen toestemming; andere browsers kennen dit soms ook, maar geven de sensor toch door.
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      geweigerd = (await DeviceOrientationEvent.requestPermission()) !== "granted";
    }
  } catch { /* oudere toestellen vragen niets */ }
  if ("ondeviceorientationabsolute" in window) addEventListener("deviceorientationabsolute", opKoers);
  addEventListener("deviceorientation", opKoers);
  setTimeout(() => {
    if (koers != null) return;
    $("[data-melding]").textContent = geweigerd
      ? "Je gaf geen toestemming voor het kompas. Op een iPhone kun je dat opnieuw toelaten: herlaad de pagina en druk nog eens op Start."
      : "Dit toestel geeft geen kompasrichting door. Op een computer werkt het kompas niet; probeer het op je gsm. De pijl naar je auto werkt wel.";
  }, 2500);
  volgGps();
}

function volgGps() {
  if (!("geolocation" in navigator) || wacht != null) return;
  wacht = navigator.geolocation.watchPosition((p) => { pos = p; tekenPijl(); }, () => { $("[data-afstand]").textContent = "Geen gps: geef je browser toestemming voor je locatie."; }, { enableHighAccuracy: true, maximumAge: 5000 });
}

function bewaar() {
  const doel = $("[data-doel]").value;
  if (!("geolocation" in navigator)) return;
  const opslaan = (p) => {
    const alle = plekken();
    alle[doel] = { lat: p.coords.latitude, lon: p.coords.longitude, t: Date.now() };
    localStorage.setItem(PLEKKEN, JSON.stringify(alle));
    pos = p; volgGps(); tekenPijl();
    $("[data-bewaard]").textContent = `Bewaard: ${doel === "auto" ? "je auto" : doel === "huis" ? "je huis" : "deze plek"} (${new Date().toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" })}).`;
  };
  // Het gps loopt al: neem de laatste positie (minder dan 30 seconden oud).
  if (pos && Date.now() - pos.timestamp < 30000) return opslaan(pos);
  $("[data-afstand]").textContent = "Plek bepalen…";
  navigator.geolocation.getCurrentPosition(opslaan, () => { $("[data-afstand]").textContent = "Geen gps: geef je browser toestemming voor je locatie."; }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 });
}

el.addEventListener("click", (e) => {
  if (e.target.closest("[data-start]")) return start();
  if (e.target.closest("[data-bewaar]")) return bewaar();
  const m = e.target.closest("[data-modus]");
  if (m) { modus = m.dataset.modus; el.querySelectorAll("[data-modus]").forEach((b) => b.setAttribute("aria-pressed", b === m)); return teken(); }
  if (e.target.closest("[data-spreek]")) { const z = $("[data-zin]").textContent; if (z) speak(z); return; }
  const s = e.target.closest("[data-say]");
  if (s) speak(s.dataset.say);
});
$("[data-doel]").addEventListener("change", tekenPijl);
