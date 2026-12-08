// Rekentool maandbudget. Alles blijft in de browser (localStorage), niets wordt verstuurd.
const POSTEN = [
  { id: "wonen", label: "Huur of afbetaling lening", hint: "per maand" },
  { id: "taxe", label: "Taxe foncière", hint: "per jaar", jaar: true },
  { id: "verzekering", label: "Woonverzekering", hint: "per jaar", jaar: true },
  { id: "energie", label: "Elektriciteit, gas, hout of stookolie", hint: "per maand, gemiddeld over het jaar" },
  { id: "water", label: "Water en afvalwater", hint: "per maand" },
  { id: "telecom", label: "Internet en gsm", hint: "per maand" },
  { id: "brandstof", label: "Brandstof of laden", hint: "per maand" },
  { id: "autoverz", label: "Autoverzekering", hint: "per jaar, alle wagens samen", jaar: true },
  { id: "autoonderhoud", label: "Onderhoud, banden, controle technique", hint: "per jaar", jaar: true },
  { id: "mutuelle", label: "Mutuelle", hint: "per maand, alle personen samen" },
  { id: "zorg", label: "Zorg die je zelf betaalt (tandarts, bril, …)", hint: "per jaar", jaar: true },
  { id: "boodschappen", label: "Boodschappen", hint: "per maand" },
  { id: "vrijetijd", label: "Uit eten, hobby's, verenigingen", hint: "per maand" },
  { id: "reizen", label: "Reizen naar België of Nederland", hint: "per jaar", jaar: true },
  { id: "reserve", label: "Reserve voor herstellingen en onverwachte kosten", hint: "per maand" },
];
const VOORBEELDEN = {
  lozere: { naam: "Koppel, eigen huis, dorp in de Lozère", personen: 2, v: { wonen: 0, taxe: 1100, verzekering: 340, energie: 200, water: 30, telecom: 60, brandstof: 250, autoverz: 1100, autoonderhoud: 1300, mutuelle: 250, zorg: 600, boodschappen: 650, vrijetijd: 150, reizen: 1800, reserve: 150 } },
  gard: { naam: "Koppel, huurhuis, dorp in de Gard", personen: 2, v: { wonen: 900, taxe: 0, verzekering: 300, energie: 150, water: 30, telecom: 60, brandstof: 200, autoverz: 1000, autoonderhoud: 1100, mutuelle: 180, zorg: 500, boodschappen: 650, vrijetijd: 150, reizen: 1800, reserve: 100 } },
  montpellier: { naam: "Alleenstaande, appartement in Montpellier", personen: 1, v: { wonen: 850, taxe: 0, verzekering: 240, energie: 75, water: 15, telecom: 40, brandstof: 80, autoverz: 500, autoonderhoud: 340, mutuelle: 60, zorg: 300, boodschappen: 350, vrijetijd: 120, reizen: 900, reserve: 50 } },
};
const ARMOEDE_1 = 1288; // INSEE, 2023, alleenstaande
const KEY = "wif-budget";
const fmt = (n) => Math.round(n).toLocaleString("nl-BE") + " €";
const root = document.getElementById("budget");

let state = JSON.parse(localStorage.getItem(KEY) || "null") || { personen: 2, inkomen: "", v: { ...VOORBEELDEN.gard.v } };

function render() {
  root.innerHTML = `
  <div class="bud-voorbeelden"><span>Start met een voorbeeld:</span>${Object.entries(VOORBEELDEN).map(([k, x]) => `<button type="button" class="chip" data-vb="${k}">${x.naam}</button>`).join("")}<button type="button" class="chip" data-leeg>Alles op nul</button></div>
  <div class="bud-grid">
    <form class="bud-form" onsubmit="return false">
      <label class="bud-rij bud-top"><span>Aantal volwassenen</span><select name="personen"><option value="1">1</option><option value="2">2</option></select></label>
      ${POSTEN.map((p) => `<label class="bud-rij"><span>${p.label}<small>${p.hint}</small></span><span class="bud-in"><input type="number" inputmode="decimal" min="0" step="10" name="${p.id}" value="${state.v[p.id] ?? 0}"><em>€</em></span></label>`).join("")}
      <label class="bud-rij bud-top"><span>Je netto inkomen of pensioen<small>per maand, na belasting (mag leeg)</small></span><span class="bud-in"><input type="number" inputmode="decimal" min="0" step="50" name="inkomen" value="${state.inkomen}"><em>€</em></span></label>
    </form>
    <div class="bud-res" aria-live="polite"></div>
  </div>`;
  root.querySelector("[name=personen]").value = String(state.personen);
  update();
}

function update() {
  const f = root.querySelector(".bud-form");
  state.personen = +f.personen.value;
  state.inkomen = f.inkomen.value;
  let maand = 0;
  for (const p of POSTEN) {
    const val = Math.max(0, parseFloat(f[p.id].value) || 0);
    state.v[p.id] = val;
    maand += p.jaar ? val / 12 : val;
  }
  localStorage.setItem(KEY, JSON.stringify(state));
  const armoede = ARMOEDE_1 * (state.personen === 2 ? 1.5 : 1);
  const ink = parseFloat(state.inkomen);
  const rest = isNaN(ink) ? null : ink - maand;
  root.querySelector(".bud-res").innerHTML = `
    <p class="bud-label">Jouw budget</p>
    <p class="bud-totaal">${fmt(maand)}<small> per maand</small></p>
    <p class="bud-jaar">${fmt(maand * 12)} per jaar</p>
    ${rest === null ? "" : `<p class="bud-rest ${rest < 0 ? "min" : "plus"}">${rest < 0 ? "Je komt " + fmt(-rest) + " per maand tekort." : "Je houdt " + fmt(rest) + " per maand over."}</p>`}
    <div class="bud-ijk"><p><b>Ter vergelijking</b></p>
    <ul><li>Armoedegrens ${state.personen === 2 ? "voor een koppel" : "voor een alleenstaande"}: ongeveer ${fmt(armoede)} per maand (INSEE, 2023)</li>
    <li>Minimum vieillesse (ASPA) 2026: ${state.personen === 2 ? "1.620 € voor een koppel" : "1.044 € voor een alleenstaande"}</li></ul></div>
    <p class="bud-note">Je cijfers blijven op dit toestel. Niets wordt verstuurd.</p>`;
}

root.addEventListener("input", update);
root.addEventListener("change", update);
root.addEventListener("click", (e) => {
  const vb = e.target.closest("[data-vb]");
  if (vb) { const x = VOORBEELDEN[vb.dataset.vb]; state = { personen: x.personen, inkomen: state.inkomen, v: { ...x.v } }; render(); }
  if (e.target.closest("[data-leeg]")) { state = { personen: state.personen, inkomen: "", v: {} }; render(); }
});
render();
