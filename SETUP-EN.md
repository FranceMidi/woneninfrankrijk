# midifrance.com: de Engelstalige zustersite

Zelfde repo als woneninfrankrijk.fr, maar een eigen build en een eigen Cloudflare Worker.

| | woneninfrankrijk.fr | midifrance.com |
|---|---|---|
| Inhoud | `content/`, `data/` | `en/content/`, `en/data/` |
| Build | `npm run build` → `dist/` | `npm run build:en` → `dist-en/` |
| Worker-config | `wrangler.jsonc` | `wrangler.en.jsonc` |
| Statische bestanden | `static/` | `static/` + `en/static/` (Engelse JS en logo vervangen de Nederlandse) |
| MailerLite-groep | Wonen in Frankrijk | Midi France (EN), id staat in `wrangler.en.jsonc` |
| Supabase | project woneninfrankrijk | **hetzelfde project** (kolom `nl` bevat bij Engelse woorden de Engelse vertaling) |

Lokaal bekijken: `npm run dev:en`.

## Eenmalig instellen (Koen)

### 1. Domein in Cloudflare
1. Cloudflare-dashboard → **Add a domain** → `midifrance.com` → plan **Free**.
2. Cloudflare toont twee nameservers (iets als `xxx.ns.cloudflare.com`).
3. LWS → Mijn domeinen → `midifrance.com` → **Nameservers / DNS-servers wijzigen** → vul de twee Cloudflare-nameservers in.
4. Wacht tot Cloudflare het domein op **Active** zet (meestal binnen een uur).

### 2. Tweede Worker uit dezelfde repo (na de merge van de PR)
1. Workers & Pages → **Create** → **Import a repository** → `FranceMidi/woneninfrankrijk`.
2. Project name: `midifrance`
3. Build command: `npm run build:en`
4. Deploy command: `npx wrangler deploy --config wrangler.en.jsonc`
5. Production branch: `main` → **Deploy**.

### 3. Domein koppelen
Worker `midifrance` → Settings → **Domains & Routes** → Add → **Custom domain** → `midifrance.com`, en nog eens voor `www.midifrance.com` (de Worker stuurt www door).

### 4. MailerLite-sleutel
Worker `midifrance` → Settings → **Variables and Secrets** → Add → type **Secret** → naam `MAILERLITE_API_KEY` → dezelfde sleutel als bij woneninfrankrijk. (De groep-id staat al in de config.)

### 5. Supabase
1. Authentication → **URL Configuration** → Redirect URLs → **Add URL** → `https://midifrance.com/**`
2. Authentication → **Email Templates** → vervang de teksten van *Magic Link* en *Confirm signup* door de tweetalige versies uit de projectmap (`woneninfrankrijk/supabase-mails/*-nl-en.html`). Engelstalige gebruikers krijgen dan een Engelse mail, de anderen de Nederlandse.

Google-login hoeft niet aangepast te worden: de terugkeer-URL blijft die van Supabase.
