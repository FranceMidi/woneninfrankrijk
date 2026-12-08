# Setup: Cloudflare Pages, domeinen en Supabase

Deze stappen doe je één keer, met de accounts van France Midi.

## 1. Cloudflare Pages

1. Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → kies `FranceMidi/woneninfrankrijk`.
2. Instellingen:
   - Production branch: `main`
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION` = `22`
3. **Save and Deploy**. De site staat dan op `woneninfrankrijk.pages.dev`.

## 2. Domein woneninfrankrijk.fr

1. Zet het domein in Cloudflare (**Add a site**) als het daar nog niet staat, en pas de nameservers aan bij je registrar.
2. In het Pages-project → **Custom domains** → voeg `woneninfrankrijk.fr` en `www.woneninfrankrijk.fr` toe.
3. Laat `www` doorverwijzen naar het hoofddomein: **Rules → Redirect Rules** in de zone woneninfrankrijk.fr, of een Bulk Redirect `www.woneninfrankrijk.fr` → `https://woneninfrankrijk.fr` (301, pad behouden).

## 3. leveninfrankrijk.com doorverwijzen

1. Zet `leveninfrankrijk.com` ook in Cloudflare.
2. Maak een DNS-record zodat het domein via Cloudflare loopt: type `A`, naam `@`, waarde `192.0.2.1`, **proxied** (oranje wolk). Doe hetzelfde voor `www`. (Dit IP-adres wordt nooit echt gebruikt; de regel hieronder vangt alles op.)
3. **Rules → Redirect Rules → Create rule**:
   - Als: *All incoming requests*
   - Dan: *Dynamic redirect*, expressie `concat("https://woneninfrankrijk.fr", http.request.uri.path)`, statuscode **301**, query string behouden.

## 4. Supabase (accounts en bewaarde woorden)

Zonder deze stap werkt de site gewoon; woorden worden dan alleen op het toestel bewaard.

1. Supabase → **New project** (regio: West EU, bv. Paris of Frankfurt). Naam bv. `woneninfrankrijk`.
2. **SQL Editor** → plak de inhoud van `supabase/schema.sql` → **Run**.
3. **Authentication → Providers → Email**: aan laten, "Confirm email" aan.
4. **Authentication → URL Configuration**:
   - Site URL: `https://woneninfrankrijk.fr`
   - Redirect URLs: `https://woneninfrankrijk.fr/mijn-lijst/` en `https://*.woneninfrankrijk.pages.dev/mijn-lijst/`
5. **Authentication → Emails**: pas de teksten aan naar het Nederlands (optioneel). Voor veel aanmeldingen per dag stel je best een eigen SMTP in (bv. via MailerLite of een andere mailprovider).
6. **Project Settings → API**: kopieer de *Project URL* en de *anon public* key en zet ze in `static/assets/js/config.js`. De anon key mag publiek staan; de tabel is beschermd met Row Level Security.
