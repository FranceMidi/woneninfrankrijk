// Rekentool maandbudget. Alles blijft in de browser (localStorage), niets wordt verstuurd.
const POSTEN = [
  { id: "wonen", label: "Rent or mortgage", hint: "per month" },
  { id: "taxe", label: "Taxe foncière (property tax)", hint: "per year", jaar: true },
  { id: "verzekering", label: "Home insurance", hint: "per year", jaar: true },
  { id: "energie", label: "Electricity, gas, firewood or heating oil", hint: "per month, averaged over the year" },
  { id: "water", label: "Water and sewage", hint: "per month" },
  { id: "telecom", label: "Internet and mobile", hint: "per month" },
  { id: "brandstof", label: "Fuel or charging", hint: "per month" },
  { id: "autoverz", label: "Car insurance", hint: "per year, all cars together", jaar: true },
  { id: "autoonderhoud", label: "Servicing, tyres, contrôle technique (MOT)", hint: "per year", jaar: true },
  { id: "mutuelle", label: "Mutuelle (top-up health insurance)", hint: "per month, everyone together" },
  { id: "zorg", label: "Healthcare you pay yourself (dentist, glasses…)", hint: "per year", jaar: true },
  { id: "boodschappen", label: "Groceries", hint: "per month" },
  { id: "vrijetijd", label: "Eating out, hobbies, clubs", hint: "per month" },
  { id: "reizen", label: "Trips home (UK, US…)", hint: "per year", jaar: true },
  { id: "reserve", label: "Buffer for repairs and surprises", hint: "per month" },
];
const VOORBEELDEN = {
  lozere: { naam: "Couple, own house, village in the Lozère", personen: 2, v: { wonen: 0, taxe: 1100, verzekering: 340, energie: 200, water: 30, telecom: 60, brandstof: 250, autoverz: 1100, autoonderhoud: 1300, mutuelle: 250, zorg: 600, boodschappen: 650, vrijetijd: 150, reizen: 2000, reserve: 150 } },
  gard: { naam: "Couple, rented house, village in the Gard", personen: 2, v: { wonen: 900, taxe: 0, verzekering: 300, energie: 150, water: 30, telecom: 60, brandstof: 200, autoverz: 1000, autoonderhoud: 1100, mutuelle: 180, zorg: 500, boodschappen: 650, vrijetijd: 150, reizen: 2000, reserve: 100 } },
  montpellier: { naam: "Single person, flat in Montpellier", personen: 1, v: { wonen: 850, taxe: 0, verzekering: 240, energie: 75, water: 15, telecom: 40, brandstof: 80, autoverz: 500, autoonderhoud: 340, mutuelle: 60, zorg: 300, boodschappen: 350, vrijetijd: 120, reizen: 1000, reserve: 50 } },
};
const ARMOEDE_1 = 1288; // INSEE, 2023, alleenstaande
const KEY = "mf-budget";
const fmt = (n) => (n < 0 ? "-" : "") + "€" + Math.abs(Math.round(n)).toLocaleString("en-GB");
const root = document.getElementById("budget");

let state = JSON.parse(localStorage.getItem(KEY) || "null") || { personen: 2, inkomen: "", v: { ...VOORBEELDEN.gard.v } };

function render() {
  root.innerHTML = `
  <div class="bud-voorbeelden"><span>Start from an example:</span>${Object.entries(VOORBEELDEN).map(([k, x]) => `<button type="button" class="chip" data-vb="${k}">${x.naam}</button>`).join("")}<button type="button" class="chip" data-leeg>Reset to zero</button></div>
  <div class="bud-grid">
    <form class="bud-form" onsubmit="return false">
      <label class="bud-rij bud-top"><span>Number of adults</span><select name="personen"><option value="1">1</option><option value="2">2</option></select></label>
      ${POSTEN.map((p) => `<label class="bud-rij"><span>${p.label}<small>${p.hint}</small></span><span class="bud-in"><input type="number" inputmode="decimal" min="0" step="10" name="${p.id}" value="${state.v[p.id] ?? 0}"><em>€</em></span></label>`).join("")}
      <label class="bud-rij bud-top"><span>Your net income or pension<small>per month, after tax (optional)</small></span><span class="bud-in"><input type="number" inputmode="decimal" min="0" step="50" name="inkomen" value="${state.inkomen}"><em>€</em></span></label>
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
    <p class="bud-label">Your budget</p>
    <p class="bud-totaal">${fmt(maand)}<small> per month</small></p>
    <p class="bud-jaar">${fmt(maand * 12)} per year</p>
    ${rest === null ? "" : `<p class="bud-rest ${rest < 0 ? "min" : "plus"}">${rest < 0 ? "You're " + fmt(-rest) + " a month short." : "You have " + fmt(rest) + " a month left over."}</p>`}
    <div class="bud-ijk"><p><b>For comparison</b></p>
    <ul><li>Poverty line ${state.personen === 2 ? "for a couple" : "for a single person"}: about ${fmt(armoede)} a month (INSEE, 2023)</li>
    <li>French minimum old-age income (ASPA) 2026: ${state.personen === 2 ? "€1,620 for a couple" : "€1,044 for a single person"}</li></ul></div>
    <p class="bud-note">Your figures stay on this device. Nothing is sent anywhere.</p>`;
}

root.addEventListener("input", update);
root.addEventListener("change", update);
root.addEventListener("click", (e) => {
  const vb = e.target.closest("[data-vb]");
  if (vb) { const x = VOORBEELDEN[vb.dataset.vb]; state = { personen: x.personen, inkomen: state.inkomen, v: { ...x.v } }; render(); }
  if (e.target.closest("[data-leeg]")) { state = { personen: state.personen, inkomen: "", v: {} }; render(); }
});
render();
