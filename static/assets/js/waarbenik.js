// SOS "Waar ben ik?": gps-positie (werkt ook zonder internet), Franse uitspraak van de
// coördinaten en, met internet, het adres via de officiële Franse adresdienst (IGN Géoplateforme).
// De positie wordt nergens bewaard.
const el = document.getElementById("waarbenik");
const $ = (s) => el.querySelector(s);
const tr = (s, ...a) => ((window.WIF_T || {})[s] ?? s).replace(/\{(\d)\}/g, (m, i) => a[i]);

const EEN = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const TIEN = { 2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante" };
export function getal(n) {
  if (n < 20) return EEN[n];
  if (n < 70) { const t = Math.floor(n / 10), e = n % 10; return TIEN[t] + (e === 0 ? "" : e === 1 ? "-et-un" : "-" + EEN[e]); }
  if (n < 80) return n === 71 ? "soixante-et-onze" : "soixante-" + EEN[n - 60];
  if (n === 80) return "quatre-vingts";
  return "quatre-vingt-" + EEN[n - 80];
}
// 43,98123 → "quarante-trois virgule quatre-vingt-dix-huit, douze, trois" (Fransen lezen decimalen per twee)
function graadInWoorden(x) {
  const [heel, ruw] = Math.abs(x).toFixed(5).split(".");
  const dec = ruw.replace(/0+$/, "");
  const h0 = +heel;
  if (!dec) return h0 < 100 ? getal(h0) : "cent " + (h0 % 100 ? getal(h0 % 100) : "");
  const paren = dec.match(/.{1,2}/g).map((p) => (p.length === 2 && p[0] === "0" ? "zéro " + EEN[+p[1]] : getal(+p)));
  const h = +heel;
  const heelTekst = h < 100 ? getal(h) : "cent " + (h % 100 ? getal(h % 100) : "");
  return `${heelTekst} virgule ${paren.join(", ")}`;
}
const komma = (x) => Math.abs(x).toFixed(5).replace(".", ",");

let pos = null, adres = "";

function zin() {
  if (!pos) return "";
  const { latitude: la, longitude: lo } = pos.coords;
  const waar = adres ? `Je suis à ${adres}. ` : "";
  return `Bonjour, j'ai besoin d'aide. ${waar}Mes coordonnées GPS sont : latitude ${la >= 0 ? "nord" : "sud"} ${graadInWoorden(la)} ; longitude ${lo >= 0 ? "est" : "ouest"} ${graadInWoorden(lo)}.`;
}

function spreek(tekst) {
  if (!("speechSynthesis" in window)) { alertMelding(tr("Je toestel kan geen tekst voorlezen. Lees de zin zelf voor.")); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(tekst);
  u.lang = "fr-FR";
  u.rate = 0.8;
  const fr = speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith("fr"));
  if (fr) u.voice = fr;
  speechSynthesis.speak(u);
}
function alertMelding(t) { $("[data-melding]").textContent = t; }

function toon() {
  const { latitude: la, longitude: lo, accuracy } = pos.coords;
  $("[data-resultaat]").hidden = false;
  $("[data-lat]").textContent = `${komma(la)}° ${la >= 0 ? "N" : "S"}`;
  $("[data-lon]").textContent = `${komma(lo)}° ${lo >= 0 ? "E" : "O"}`;
  $("[data-nauwkeurig]").textContent = tr("Nauwkeurig tot op ongeveer {0} meter.", Math.round(accuracy));
  $("[data-lat-fr]").textContent = graadInWoorden(la);
  $("[data-lon-fr]").textContent = graadInWoorden(lo);
  $("[data-adres]").textContent = adres || (navigator.onLine ? tr("Adres zoeken…") : tr("Geen internet: het adres kan niet opgezocht worden. Geef je coördinaten door, die zijn even goed."));
  $("[data-zin]").textContent = zin();
  $("[data-kaart]").href = `https://www.openstreetmap.org/?mlat=${la.toFixed(5)}&mlon=${lo.toFixed(5)}#map=17/${la.toFixed(5)}/${lo.toFixed(5)}`;
}

async function zoekAdres() {
  if (!navigator.onLine) return;
  const { latitude: la, longitude: lo } = pos.coords;
  try {
    const r = await fetch(`https://data.geopf.fr/geocodage/reverse?lon=${lo}&lat=${la}&limit=1`);
    const j = await r.json();
    const p = j.features?.[0]?.properties;
    if (p && p.distance < 250) adres = p.label;
    else if (p) adres = `près de ${p.label}`;
  } catch { /* geen adres, coördinaten volstaan */ }
  if (!adres) {
    try {
      const r = await fetch(`https://geo.api.gouv.fr/communes?lat=${la}&lon=${lo}&fields=nom,codeDepartement&format=json`);
      const c = (await r.json())[0];
      if (c) adres = `la commune de ${c.nom} (${c.codeDepartement})`;
    } catch { /* ook goed */ }
  }
  if (!adres) adres = "";
  $("[data-adres]").textContent = adres || tr("Geen adres gevonden voor deze plek. Geef je coördinaten door.");
  $("[data-zin]").textContent = zin();
}

function bepaal() {
  if (!("geolocation" in navigator)) { alertMelding(tr("Je toestel geeft geen locatie door.")); return; }
  alertMelding(tr("Locatie bepalen… Sta toe dat de site je locatie gebruikt."));
  $("[data-bepaal]").disabled = true;
  navigator.geolocation.getCurrentPosition(
    (p) => { pos = p; adres = ""; alertMelding(""); $("[data-bepaal]").disabled = false; $("[data-bepaal]").textContent = tr("📍 Opnieuw bepalen"); toon(); zoekAdres(); },
    (err) => {
      $("[data-bepaal]").disabled = false;
      alertMelding(err.code === 1
        ? tr("Je gaf geen toestemming voor je locatie. Zet locatie aan voor deze site in de instellingen van je browser, of bel meteen 112.")
        : tr("Je locatie lukt nu niet (geen gps-signaal?). Ga zo mogelijk naar buiten of bij een raam staan en probeer opnieuw."));
    },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
  );
}

el.addEventListener("click", async (e) => {
  const k = e.target.closest("button,[data-actie]");
  if (!k) return;
  const actie = k.dataset.actie;
  if (k.matches("[data-bepaal]")) return bepaal();
  if (actie === "spreek-zin") return spreek(zin());
  if (actie === "spreek-coord") return spreek(`latitude ${graadInWoorden(pos.coords.latitude)}. longitude ${graadInWoorden(pos.coords.longitude)}.`);
  if (actie === "spreek") return spreek(k.dataset.tekst);
  if (actie === "kopieer") {
    const t = `${komma(pos.coords.latitude)}, ${komma(pos.coords.longitude)}${adres ? " · " + adres : ""}`;
    try { await navigator.clipboard.writeText(t.replace(/(\d),(\d)/g, "$1.$2")); alertMelding(tr("Gekopieerd.")); } catch { alertMelding(t); }
  }
  if (actie === "deel") {
    const { latitude: la, longitude: lo } = pos.coords;
    const tekst = `${tr("Hier ben ik")}: ${la.toFixed(5)}, ${lo.toFixed(5)}${adres ? " (" + adres + ")" : ""}`;
    const url = `https://www.openstreetmap.org/?mlat=${la.toFixed(5)}&mlon=${lo.toFixed(5)}#map=17/${la.toFixed(5)}/${lo.toFixed(5)}`;
    if (navigator.share) navigator.share({ title: tr("Mijn locatie"), text: tekst, url }).catch(() => {});
    else { try { await navigator.clipboard.writeText(`${tekst} ${url}`); alertMelding(tr("Link gekopieerd: plak hem in WhatsApp of sms.")); } catch { alertMelding(`${tekst} ${url}`); } }
  }
});
