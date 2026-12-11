// Toont in het menu of je bent aangemeld.
import { supabaseEnabled, getUser } from "./store.js";
const link = document.querySelector("[data-account-link]");
if (link && supabaseEnabled) {
  getUser().then((u) => { if (u) { const sp = link.querySelector("span"); sp.textContent = "Mijn woorden"; sp.classList.remove("sr"); link.title = "Aangemeld als " + u.email; } });
}
