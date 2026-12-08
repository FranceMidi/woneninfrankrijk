// Nieuwsbriefformulieren: [data-nieuwsbrief]. Stuurt naar /api/nieuwsbrief (Worker → MailerLite).
// Het toestemmingsvakje staat nooit vooraf aangevinkt.
for (const form of document.querySelectorAll("form[data-nieuwsbrief]")) {
  const msg = form.querySelector(".nb-msg");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    if (!form.querySelector("[name=toestemming]").checked) { msg.textContent = "Vink het vakje aan om je in te schrijven."; return; }
    const btn = form.querySelector("button");
    btn.disabled = true; msg.textContent = "Even geduld…";
    try {
      const res = await fetch("/api/nieuwsbrief", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: f.get("email"), naam: f.get("naam") || "", website: f.get("website") || "", toestemming: true, bron: form.dataset.nieuwsbrief || location.pathname }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        form.reset();
        form.classList.add("nb-klaar");
        msg.textContent = data.nieuw === false
          ? "Merci! Dit adres stond al op de lijst van France Midi. Je krijgt de nieuwsbrief van Wonen in Frankrijk voortaan ook, zonder extra bevestiging."
          : "Merci! Kijk in je mailbox (en je spamfolder): je krijgt een bevestigingsmail. Klik op de link om je inschrijving te bevestigen.";
      } else {
        msg.textContent = data.fout || "Er ging iets mis. Probeer het later opnieuw.";
      }
    } catch {
      msg.textContent = "Geen verbinding. Probeer het later opnieuw.";
    }
    btn.disabled = false;
  });
}
