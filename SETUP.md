# Setup: Cloudflare Workers, domeinen en Supabase

Deze stappen doe je één keer, met de accounts van France Midi.

## 0. Verhuis naar France Midi Café (cafe.francemidi.com/nl/), december 2026

Sinds deze verhuis heet de site **France Midi Café** en staan alle pagina's onder `https://cafe.francemidi.com/nl/`. Gedeelde bestanden (`/assets`, `/og`, `/audio`, `/data`, `/themakaarten`, `/api`, `/stats`, `/sw.js` …) blijven bovenaan, zodat later `/fr/`, `/en/` en `/de/` erbij kunnen. `woneninfrankrijk.fr` (en `www`) stuurt elke pagina met een 301 door naar hetzelfde pad onder `/nl/`; de oude offline-app ruimt zichzelf op.

**Volgorde is belangrijk: eerst stap 1, dan pas de pull request mergen.** Anders stuurt woneninfrankrijk.fr door naar een adres dat nog niet bestaat.

1. Cloudflare → **Workers & Pages → woneninfrankrijk → Settings → Domains & Routes → Add → Custom domain** → `cafe.francemidi.com`. Laat `woneninfrankrijk.fr` en `www.woneninfrankrijk.fr` gewoon gekoppeld: die moeten blijven doorsturen (minstens een jaar).
2. Mergen. De deploy zet de nieuwe site live.
3. Supabase → **Authentication → URL Configuration**: Site URL `https://cafe.francemidi.com`, en bij Redirect URLs `https://cafe.francemidi.com/nl/mijn-lijst/` toevoegen (de oude mag blijven staan).
4. Stripe → de Payment Link van de steunknop → **Na betaling** → `https://cafe.francemidi.com/nl/steun/bedankt/` (de oude werkt via de doorverwijzing, maar zo is het netjes).
5. Statistieken: Web Analytics moet aanstaan voor `francemidi.com` (automatische installatie geldt dan ook voor cafe.). Staat er een secret `CF_SITE_TAG` op de Worker, verwijder het of vervang het door de site tag van francemidi.com. `/stats/` toont vanaf nu cafe.francemidi.com; de cijfers van woneninfrankrijk.fr blijven in Cloudflare zelf.
6. Google Search Console: zorg dat `francemidi.com` als domeinproperty geverifieerd is (dekt cafe.), dien `https://cafe.francemidi.com/sitemap.xml` in, en ga dan in de property `woneninfrankrijk.fr` naar **Instellingen → Adreswijziging** en kies de nieuwe site ([uitleg Google](https://support.google.com/webmasters/answer/9370220)).
7. Goed om te weten: woorden en voortgang die iemand **zonder in te loggen** bewaarde, staan in de browser bij het oude adres en komen niet mee. Wie ingelogd is, vindt alles terug.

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

## 6. Statistiekenpagina /stats/

Net als op francemidi.com/stats/ is er een interne pagina met bezoekers, meest gelezen pagina's, cijfers per rubriek, herkomst, landen, toestellen en het aantal nieuwsbriefinschrijvers. De code staat in `worker/stats.js`. De pagina is beveiligd met een code, krijgt `noindex` en staat niet in de sitemap.

1. **Web Analytics aanzetten:** Cloudflare → **Analytics & Logs → Web Analytics → Add a site** → `woneninfrankrijk.fr` → automatische installatie (het domein loopt via Cloudflare, dus er hoeft niets in de code). Cijfers verschijnen vanaf dan, niet met terugwerkende kracht.
2. In de Worker → **Settings → Variables and Secrets**, telkens type **Secret**:

| Naam | Waarde |
|---|---|
| `STATS_CODE` | een wachtwoord naar keuze om /stats/ te openen (mag hetzelfde zijn als op francemidi.com) |
| `CF_API_TOKEN` | API-token met enkel *Account › Account Analytics › Read* (hetzelfde token als bij francemidi.com werkt) |
| `CF_ACCOUNT_ID` | je Cloudflare account-ID |
| `CF_SITE_TAG` | optioneel: de site tag van Web Analytics voor woneninfrankrijk.fr |

3. Opnieuw deployen en naar https://woneninfrankrijk.fr/stats/ gaan. De browser onthoudt de code 90 dagen.

Het nieuwsbriefblok gebruikt de bestaande `MAILERLITE_API_KEY` en `MAILERLITE_GROUP_ID` (alleen lezen).

**Blok "Accounts" (ingeschreven leden, december 2026):** toont hoeveel mensen een account maakten, hoeveel nieuw of ingelogd zijn in de gekozen periode, hoeveel het leerpad Frans volgen, woorden bewaren of meedoen in de community, en nieuwe accounts per maand. Alleen totalen, geen e-mailadressen.

1. Supabase → **SQL Editor** → plak de inhoud van `supabase/ledencijfers.sql` → **Run**.
2. Supabase → **Project Settings → API Keys** → kopieer de **secret key** (`sb_secret_…`; de oudere `service_role`-sleutel werkt ook).
3. Cloudflare → Worker woneninfrankrijk → **Settings → Variables and Secrets** → secret `SUPABASE_SECRET_KEY` met die sleutel. Deze sleutel nooit in de code of in `config.js` zetten.

Een account komt niet automatisch in MailerLite: alleen wie bij het aanmaken (of later op het profiel) het nieuwsbriefvakje aanvinkt, wordt ingeschreven (bron `account`, `account-google` of `profiel`).

## 7. Google Search Console

De sitemap (`/sitemap.xml`) en `robots.txt` worden bij elke build gemaakt in `scripts/build.mjs`. Artikels krijgen als `lastmod` hun controledatum.

1. https://search.google.com/search-console → **Property toevoegen** → **Domein** → `woneninfrankrijk.fr`.
2. Google toont een TXT-record. Cloudflare herkent dit meestal en biedt aan het record automatisch toe te voegen; anders: Cloudflare → woneninfrankrijk.fr → DNS → Add record → type `TXT`, naam `@`, de waarde van Google.
3. Terug in Search Console op **Verifiëren** klikken.
4. **Sitemaps** → `https://woneninfrankrijk.fr/sitemap.xml` indienen.
5. Optioneel: **URL-inspectie** → `https://woneninfrankrijk.fr/` → **Indexering aanvragen**, om de startpagina sneller te laten crawlen.

## Community (voorstellen en stemmen, /community/)

1. Supabase → **SQL Editor** → plak `supabase/community.sql` → **Run**. Onderaan moet `3 | true | true` staan.
2. Maak jezelf beheerder (één keer, met het e-mailadres waarmee je op de site inlogt; log eerst één keer in op /mijn-lijst/ zodat het account bestaat):
   ```sql
   insert into public.community_beheerders (user_id)
   select id from auth.users where email = 'JOUW@EMAILADRES' on conflict do nothing;
   ```
3. Op /community/ zie je dan onderaan het blok **Beheer**. Daar voeg je ook andere beheerders toe (bv. Bieke) met hun e-mailadres; zij moeten wel al één keer ingelogd zijn. Alleen de allereerste beheerder gaat via SQL. In het blok Beheer kan je verder nieuwe voorstellen goedkeuren of niet kiezen, en gekozen voorstellen op *In de maak* en *Klaar* (met link) zetten.

Punten: 25 per goedgekeurd voorstel, +100 als het klaar is, 1 per stem op een voorstel van iemand anders. Ze tellen mee in het profiel op /mijn-lijst/.
