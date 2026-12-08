// Toont in het menu of je bent aangemeld.
import { supabaseEnabled, getUser } from "./store.js";
const link = document.querySelector("[data-account-link]");
if (link && supabaseEnabled) {
  getUser().then((u) => { if (u) { link.querySelector("span").textContent = "Mijn woorden"; link.title = "Aangemeld als " + u.email; } });
}
