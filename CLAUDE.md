# Instructies voor deze repo (France Midi Café, cafe.francemidi.com)

## Vaste regel: elke site en elk artikel ook klaar voor AI-agents

Sinds 17/12/2026 geldt voor al onze sites (Le Clos Licagnas, France Midi, Ferrocie, France Midi Café en elke nieuwe site): alles wat we publiceren, moet ook goed leesbaar zijn voor AI-agents en AI-zoekmachines (ChatGPT, Claude, Perplexity, Google AI). Een wijziging is pas af als dit klopt.

Wat er op deze site staat, en hoe je het bijhoudt (alles wordt gemaakt door `scripts/build.mjs`, bij elke build):

- **`llms.txt` en `llms-full.txt`** in de root van `dist/`: een overzicht met alle artikels in alle live talen, en alle Nederlandse artikels in één bestand. Nieuwe artikels komen er vanzelf in. Een nieuwe taaltool komt er in via de lijst `TOOLS`; een ander nieuw soort pagina zet je er zelf bij.
- **Een Markdown-versie van elk artikel** (`<taal>/<categorie>/<slug>/index.md`, naast `index.html`), met de officiële bronnen en de controledatum, en met volledige links.
- **`worker/index.js`**: een agent die vraagt om `Accept: text/markdown` krijgt een artikel als Markdown; de startpagina's per taal sturen een `Link`-header naar `/llms.txt` en de sitemap; `.md` en `llms*.txt` krijgen het juiste type. Laat dit staan als je de Worker aanpast.
- **`robots.txt`** met `Content-Signal: search=yes, ai-input=yes, ai-train=no`.
- **Gestructureerde gegevens (JSON-LD)** via `layout({ jsonld })`: WebSite op de startpagina's, Article en BreadcrumbList op elk artikel (met `dateModified` = de controledatum en de officiële bronnen in `isBasedOn`). Een nieuw type pagina krijgt de passende schema.org-gegevens, die moeten kloppen met wat zichtbaar op de pagina staat.

Bij een nieuwe site: neem dit hele pakket over vóór de site live gaat.
