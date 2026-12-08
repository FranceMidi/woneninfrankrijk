// Shows in the menu whether you're logged in.
import { supabaseEnabled, getUser } from "./store.js";
const link = document.querySelector("[data-account-link]");
if (link && supabaseEnabled) {
  getUser().then((u) => { if (u) { link.querySelector("span").textContent = "My words"; link.title = "Logged in as " + u.email; } });
}
