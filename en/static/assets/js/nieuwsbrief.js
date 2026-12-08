// Newsletter forms: [data-nieuwsbrief]. Posts to /api/nieuwsbrief (Worker → MailerLite).
// The consent box is never pre-ticked.
for (const form of document.querySelectorAll("form[data-nieuwsbrief]")) {
  const msg = form.querySelector(".nb-msg");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    if (!form.querySelector("[name=toestemming]").checked) { msg.textContent = "Please tick the box to sign up."; return; }
    const btn = form.querySelector("button");
    btn.disabled = true; msg.textContent = "One moment…";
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
        msg.textContent = "Merci, you're signed up! You'll get the newsletter from Koen and Bieke about once a month.";
      } else {
        msg.textContent = data.fout || "Something went wrong. Please try again later.";
      }
    } catch {
      msg.textContent = "No connection. Please try again later.";
    }
    btn.disabled = false;
  });
}
