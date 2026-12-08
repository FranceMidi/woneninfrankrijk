# Setup: Cloudflare Workers, domeinen en Supabase

Deze stappen doe je één keer, met de accounts van France Midi.

## 1. Cloudflare Workers (gedaan op 8 december 2026)

De site draait als Worker met statische assets. De instellingen staan in `wrangler.jsonc` (naam `woneninfrankrijk`, map `./dist`, eigen 404-pagina).

1. Cloudflare → **Workers & Pages** → **Create** → **Import a repository** → kies `FranceMidi/woneninfrankrijk`.
2. Instellingen:
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Preview command: `npx wrangler versions upload` (of de standaard die Cloudflare voorstelt)
3. **Deploy**. De site staat dan op `woneninfrankrijk.koenraad-178.workers.dev`.

Elke push naar `main` zet de productieversie online. Elke andere branch of pull request krijgt een eigen **preview-link**, die Cloudflare als commentaar of check bij de PR zet.

## 2. Domein woneninfrankrijk.fr

1. Zet het domein in Cloudflare (**Add a site**) als het daar nog niet staat, en pas de nameservers aan bij je registrar.
2. In de Worker → **Settings → Domains & Routes → Add → Custom domain** → voeg `woneninfrankrijk.fr` en `www.woneninfrankrijk.fr` toe.
3. `www` hoeft geen eigen Redirect Rule: de Worker stuurt `www.woneninfrankrijk.fr` zelf met een 301 door naar `https://woneninfrankrijk.fr` (pad en query blijven behouden). Het adres `www` moet wel als Custom domain gekoppeld zijn.
4. Het workers.dev-adres en de previews blijven werken, maar krijgen de header `X-Robots-Tag: noindex`, zodat zoekmachines alleen woneninfrankrijk.fr tonen. Canonical-links, og:url, sitemap en robots.txt wijzen altijd naar woneninfrankrijk.fr.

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
   - Redirect URLs: `https://woneninfrankrijk.fr/mijn-lijst/` en `https://woneninfrankrijk.koenraad-178.workers.dev/mijn-lijst/` (en eventueel `https://*-woneninfrankrijk.koenraad-178.workers.dev/mijn-lijst/` voor previews)
5. **Authentication → Emails**: pas de teksten aan naar het Nederlands (optioneel). Voor veel aanmeldingen per dag stel je best een eigen SMTP in (bv. via MailerLite of een andere mailprovider).
6. **Project Settings → API**: kopieer de *Project URL* en de *publishable* key (of de oudere *anon public* key) en zet ze in `static/assets/js/config.js`. De anon key mag publiek staan; de tabel is beschermd met Row Level Security.

## 5. Nieuwsbrief via MailerLite

De nieuwsbriefformulieren (onder elk artikel, op de startpagina, op `/nieuwsbrief/` en als vakje bij het aanmaken van een account) sturen naar `/api/nieuwsbrief`. Die route draait in de Worker (`worker/index.js`) en zet de inschrijving in MailerLite. Het toestemmingsvakje staat nooit vooraf aangevinkt.

In MailerLite:

1. **Groep maken:** Subscribers → Groups → Create group, bijvoorbeeld "Wonen in Frankrijk". Open de groep: het nummer in de adresbalk is de **group ID**.
2. **Double opt-in aanzetten:** Account settings → Subscribe settings → Double opt-in for API and integrations. Dan krijgt elke nieuwe inschrijver eerst een bevestigingsmail (aangeraden voor GDPR, en het formulier zegt dat ook).
3. **Optioneel veld `bron`:** Subscribers → Fields → Create field "bron" (tekst). Dan zie je per inschrijver op welke pagina die zich inschreef (bijvoorbeeld `artikel:huis/zonnepanelen`).
4. **API-token maken:** Integrations → API → Generate new token. Kopieer het meteen.
5. **Welkomstmail:** Automations → nieuwe automatisering met trigger "When subscriber joins group" → groep "Wonen in Frankrijk". Hier kan je een welkomstmail met een link naar France Midi zetten.

In Cloudflare (Workers & Pages → woneninfrankrijk → Settings → Variables and Secrets):

| Naam | Type | Waarde |
|---|---|---|
| `MAILERLITE_API_KEY` | **Secret** | het API-token uit stap 4 |
| `MAILERLITE_GROUP_ID` | Text | de group ID uit stap 1 |

Daarna opnieuw deployen. Zolang die twee ontbreken, toont het formulier "Inschrijven lukt nog niet".

Het privacybeleid staat op `/privacy/` (gemaakt in `scripts/build.mjs`). Pas het aan als er iets verandert aan wat we bewaren.
