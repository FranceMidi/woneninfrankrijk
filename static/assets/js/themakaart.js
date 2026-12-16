// Themakaart: uitspraak, woorden bewaren, snel overhoren, opslaan als PNG en printen op A4.
import { speak, toggleWord, isSavedLocal, esc } from "./store.js";
import { quizPunt } from "./punten.js";

const el = document.getElementById("themakaart");
const id = el.dataset.id;
const alle = await fetch("/data/themakaarten.json").then((r) => r.json());
const steun = await fetch("/data/steun.json").then((r) => r.json()).catch(() => ({}));
const t = alle.find((x) => x.id === id);
const lw = (w) => w.lw ?? (/^[aeiouhéèêâîôû]/i.test(w.fr) ? "l'" : w.g === "m" ? "le " : "la ");
const beeld = (w) => `/themakaarten/${id}/${w.beeld}.webp`;

// Sterretjes juist zetten
el.querySelectorAll("[data-bewaar]").forEach((b) => {
  const w = JSON.parse(b.dataset.bewaar);
  const aan = isSavedLocal(w.fr);
  b.textContent = aan ? "★" : "☆";
  b.setAttribute("aria-pressed", aan);
});

el.addEventListener("click", async (e) => {
  const say = e.target.closest("[data-say]");
  if (say) return speak(say.dataset.say);
  const bew = e.target.closest("[data-bewaar]");
  if (bew) {
    const aan = await toggleWord(JSON.parse(bew.dataset.bewaar));
    bew.textContent = aan ? "★" : "☆";
    bew.setAttribute("aria-pressed", aan);
    return;
  }
  if (e.target.closest("[data-png]")) return png();
  if (e.target.closest("[data-print]")) return window.print();
});
document.querySelector("[data-overhoor]")?.addEventListener("click", () => quiz());

// ---------- snel overhoren: tekening tonen, kies het juiste woord ----------
function quiz() {
  const box = el.querySelector("[data-quiz]");
  const ronde = [...t.woorden].sort(() => Math.random() - 0.5);
  let i = 0, score = 0;
  box.hidden = false;
  box.scrollIntoView({ behavior: "smooth", block: "start" });
  const vraag = () => {
    if (i >= ronde.length) {
      box.innerHTML = `<div class="quiz"><p class="eyebrow">Klaar!</p><p class="quiz-word">${score} / ${ronde.length}</p><p class="quiz-nl">${score >= 10 ? "Très bien ! Je kent deze kaart." : "Nog een keer? Oefening baart kunst."}</p><div class="quiz-btns"><button class="btn btn-rouge" type="button" data-opnieuw>Nog een keer</button> <button class="btn btn-line" type="button" data-sluit>Sluiten</button></div>${steun.url ? `<p class="steun-regel">Heb je iets aan deze kaarten? <a href="/nl/steun/">Steun de gids met een koffie ☕</a></p>` : ""}</div>`;
      box.querySelector("[data-opnieuw]").onclick = quiz;
      box.querySelector("[data-sluit]").onclick = () => (box.hidden = true);
      return;
    }
    const w = ronde[i];
    const keuzes = [w, ...t.woorden.filter((x) => x !== w).sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);
    box.innerHTML = `<div class="quiz tk-q"><p class="quiz-progress">Vraag ${i + 1} van ${ronde.length} · score ${score}</p><img src="${beeld(w)}" alt="" width="180" height="180"><p class="quiz-nl">Hoe heet dit in het Frans?</p>
      <div class="tk-keuzes">${keuzes.map((k) => `<button class="btn btn-line" type="button" data-k="${esc(k.fr)}" lang="fr">${esc(lw(k) + k.fr)}</button>`).join("")}</div><p class="quiz-feedback" aria-live="polite"></p></div>`;
    box.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => {
      const ok = b.dataset.k === w.fr;
      if (ok) { score++; quizPunt(); }
      box.querySelectorAll("[data-k]").forEach((x) => (x.disabled = true));
      const fb = box.querySelector(".quiz-feedback");
      fb.className = "quiz-feedback " + (ok ? "ok" : "ko");
      fb.textContent = (ok ? "Juist! " : "Helaas: ") + lw(w) + w.fr + " = " + w.nl;
      speak(lw(w) + w.fr);
      setTimeout(() => { i++; vraag(); }, ok ? 1200 : 2400);
    }));
  };
  vraag();
}

// ---------- opslaan als afbeelding (PNG, staand formaat voor gsm en print) ----------
const laad = (src) => new Promise((ok, nee) => { const im = new Image(); im.onload = () => ok(im); im.onerror = nee; im.src = src; });
async function png() {
  const W = 1240, H = 1754, kol = t.woorden.length > 12 ? 4 : 3, rijen = Math.ceil(t.woorden.length / kol);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  await document.fonts?.ready;
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  // tricolore + titel
  [["#1b2f6e", 0], ["#ffffff", W / 3], ["#d7262e", (2 * W) / 3]].forEach(([k, l]) => { x.fillStyle = k; x.fillRect(l, 0, W / 3, 14); });
  x.fillStyle = "#101d47"; x.font = "800 64px Archivo, sans-serif"; x.textAlign = "center";
  x.fillText(t.titel, W / 2, 110);
  x.fillStyle = "#4f5873"; x.font = "italic 36px 'Instrument Sans', sans-serif";
  x.fillText(t.fr, W / 2, 160);
  const top = 200, celH = (H - top - 110) / rijen, celW = W / kol;
  const beelden = await Promise.all(t.woorden.map((w) => laad(beeld(w)).catch(() => null)));
  t.woorden.forEach((w, i) => {
    const cx = (i % kol) * celW, cy = top + Math.floor(i / kol) * celH;
    x.strokeStyle = "#d9deeb"; x.lineWidth = 2; x.strokeRect(cx + 16, cy + 10, celW - 32, celH - 20);
    const s = Math.min(celW - 120, celH - 150);
    if (beelden[i]) x.drawImage(beelden[i], cx + (celW - s) / 2, cy + 22, s, s);
    x.textAlign = "center";
    const lid = lw(w).trim(), woord = (lid.endsWith("'") ? "" : " ") + w.fr;
    // lettergrootte verkleinen tot het woord in de cel past (4 kolommen bij 16 woorden)
    let fs = kol === 4 ? 34 : 40;
    do { x.font = `700 ${fs}px Archivo, sans-serif`; fs -= 2; } while (fs > 18 && x.measureText(lid + woord).width > celW - 44);
    const bl = x.measureText(lid).width, bw = x.measureText(woord).width, start = cx + celW / 2 - (bl + bw) / 2;
    x.textAlign = "left";
    x.fillStyle = w.g === "m" ? "#1f5fbf" : "#d7262e"; x.fillText(lid, start, cy + s + 70);
    x.fillStyle = "#101d47"; x.fillText(woord, start + bl, cy + s + 70);
    x.textAlign = "center"; x.fillStyle = "#4f5873";
    let fn = kol === 4 ? 26 : 30;
    do { x.font = `${fn}px 'Instrument Sans', sans-serif`; fn -= 2; } while (fn > 14 && x.measureText(w.nl).width > celW - 44);
    x.fillText(w.nl, cx + celW / 2, cy + s + 110);
  });
  x.fillStyle = "#4f5873"; x.font = "26px 'Instrument Sans', sans-serif"; x.textAlign = "center";
  x.fillText("le = blauw · la = rood · cafe.francemidi.com/nl/taal/themakaarten", W / 2, H - 50);
  const a = document.createElement("a");
  a.download = `themakaart-${id}.png`;
  a.href = c.toDataURL("image/png");
  a.click();
}
