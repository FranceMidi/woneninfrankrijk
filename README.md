# France Midi Café (cafe.francemidi.com)

Vroeger woneninfrankrijk.fr (dat domein stuurt nu door). Praktische kennisbank over leven in Frankrijk (huis, administratie, gezondheid, dagelijks leven, vervoer, werk, onderwijs, SOS) plus taaltools (woordenboek, praktijkzinnen, werkwoorden, le/la-quiz). Aanvulling op [francemidi.com](https://francemidi.com).

## Hoe het in elkaar zit

| Map | Wat |
|---|---|
| `content/<categorie>/*.md` | De artikels. Bovenaan staat frontmatter met titel, beschrijving, controledatum, bronnen en links naar France Midi |
| `data/*.json` | Woordenboek, praktijkzinnen, werkwoorden, noodnummers |
| `static/` | CSS, JavaScript, fonts, `_headers` en `_redirects` voor Cloudflare |
| `scripts/build.mjs` | Bouwt alles naar `dist/` |
| `supabase/schema.sql` | Tabel en beveiliging voor bewaarde woorden |

```bash
npm install
npm run build      # maakt dist/
npm run dev        # bouwt en toont de site op http://localhost:3000
```

## Een artikel toevoegen

Maak een nieuw `.md`-bestand in de juiste map onder `content/`. Verplicht in de frontmatter: `title`, `description`, `gecontroleerd` (datum van controle bij de officiële bron) en `bronnen` (lijst met `titel` en `url`). Optioneel: `kort` (samenvatting in de zijbalk), `francemidi` (links naar France Midi), `trefwoorden` (voor de zoekfunctie) en `volgorde`.

Regel: elke Franse regel controleren bij een officiële bron (service-public.fr, impots.gouv.fr, ameli.fr…) en de controledatum aanpassen.

## Online zetten

Zie [SETUP.md](SETUP.md) voor Cloudflare Workers, de domeinen en Supabase.

## Deelkaarten en favicon

Elke pagina heeft een eigen deelkaart (`og:image`, 1200x630) in `static/og/`. Die kaart verschijnt bij delen via WhatsApp, Facebook of LinkedIn. Na nieuwe artikels maak je ze zo opnieuw:

```
npm run build
npm i --no-save playwright && node scripts/deelkaarten.mjs
```

Zolang een nieuw artikel nog geen eigen kaart heeft, gebruikt het de algemene kaart. Het favicon is `static/assets/img/favicon.svg`: een terracotta huisje met tricolore. Het script maakt daar ook de PNG-versies van.

## Offline-app (PWA)

De site is ook een installeerbare app die zonder internet werkt (`/app/`).

- `scripts/build.mjs` maakt bij elke build `dist/manifest.webmanifest`, `dist/offline-lijst.json` en `dist/sw.js` (uit `scripts/sw-template.js`, met de build-versie bovenaan).
- **Kern** (taaltools, SOS, startpagina, CSS/JS/data) wordt bij het eerste bezoek bewaard. **Alle artikels en de opgenomen uitspraak** pas als de gebruiker op `/app/` "Alles offline bewaren" kiest of de app installeert. Na elke deploy werkt de app wat bewaard is zelf bij.
- Nieuwe pagina's en audio komen automatisch in de lijst; daar hoef je niets voor te doen.
- `/sos/waar-ben-ik/` gebruikt gps (werkt offline) en, met internet, de adresdienst van IGN (`data.geopf.fr/geocodage/reverse`) en `geo.api.gouv.fr`. Daarvoor staat `geolocation=(self)` in `static/_headers`.
