// Franse interface van France Midi Café (/fr/). Publiek: Franstalige Belgen en Zwitsers (vous-vorm).
// Sleutels van `paden` en `cats` zijn de Nederlandse paden/slugs: die blijven intern de sleutel van elke pagina.
// Teksten met een officieel feit: dezelfde controle als de Nederlandse versie.

const FM = "https://francemidi.com";

export default {
  taal: "fr",
  locale: "fr-FR",
  ogLocale: "fr_FR",
  taalNaam: "Français",
  slogan: "Vos repères en France",
  sloganKaart: "Vos repères<br>en France",
  titelHome: "Vivre en France, expliqué simplement | France Midi Café",
  homeOmschrijving: "Vos repères en France. Démarches, santé, logement et vie de tous les jours : des explications pratiques, vérifiées auprès des sources officielles.",
  kaartHome: { cat: "France Midi Café", title: "Vivre en France, expliqué simplement" },

  // Nederlandse sleutel → Frans pad (zonder /fr)
  paden: {
    "/over/": "/a-propos/",
    "/privacy/": "/confidentialite/",
    "/steun/": "/soutenir/",
    "/steun/bedankt/": "/soutenir/merci/",
    "/zoeken/": "/recherche/",
    "/sos/waar-ben-ik/": "/sos/ou-suis-je/",
  },
  cats: {
    huis: { slug: "logement", name: "Logement", intro: "Louer, assurer, l'énergie et l'eau : tout ce qui touche au toit au-dessus de votre tête." },
    administratie: { slug: "administration", name: "Administration", intro: "Séjour, impôts et guichets en ligne de l'État français." },
    gezondheid: { slug: "sante", name: "Santé", intro: "Assurance maladie, médecin traitant, mutuelle et pharmacie de garde." },
    "dagelijks-leven": { slug: "vie-quotidienne", name: "Vie quotidienne", intro: "Banque, déchets, téléphone et internet : les petites choses de chaque semaine." },
    vervoer: { slug: "transports", name: "Transports", intro: "Permis de conduire, immatriculation de votre voiture et contrôle technique." },
    werk: { slug: "travail", name: "Travail", intro: "Trouver un emploi en France ou lancer votre propre activité." },
    onderwijs: { slug: "ecole", name: "École", intro: "Le système scolaire français et comment inscrire votre enfant." },
    gemeente: { slug: "commune", name: "Commune", intro: "Permis de construire, élections et ce que vous réglez à la mairie." },
    "dieren-natuur": { slug: "animaux-nature", name: "Animaux & nature", intro: "Animaux de compagnie, chasse, champignons et la nature autour de chez vous." },
    "streek-cultuur": { slug: "region-culture", name: "Région & culture", intro: "Histoire, nature, traditions et fonctionnement de la France, vus du Gard et des Cévennes." },
    sos: { slug: "sos", name: "SOS", intro: "Numéros d'urgence et que faire quand les choses tournent mal." },
  },
  nood: {
    "112": "Numéro d'urgence européen, fonctionne partout, même sans carte SIM",
    "15": "SAMU : urgence médicale",
    "17": "Police ou gendarmerie",
    "18": "Pompiers : incendie, accident, personne en danger",
    "114": "Urgence par SMS, appli ou vidéo, pour les personnes sourdes ou malentendantes",
    "196": "Sauvetage en mer, depuis la côte",
  },

  ui: {
    kruimel: "Fil d'Ariane",
    home: "Accueil",
    naarInhoud: "Aller au contenu",
    logoTitel: "Vers l'accueil de France Midi Café",
    hoofdmenu: "Menu principal",
    onderwerpen: "Thèmes",
    sosTitel: "Numéros d'urgence et Où suis-je ?",
    zoeken: "Rechercher",
    zoekPlaceholder: "Rechercher : carte Vitale, caution…",
    steunTitel: "France Midi Café est gratuit. Soutenez le guide avec un café.",
    steunKnop: "☕ Soutenir",
    taal: "Langue",
    footTekst: "Des explications pratiques sur la vie en France, écrites par Koenraad et Bieke, un couple belge installé dans le Gard depuis 2016.",
    footNoot: "Nous vérifions chaque page auprès des sources officielles (service-public.fr, impots.gouv.fr, ameli.fr) et indiquons la date. Les règles changent : en cas de doute, la source officielle a toujours raison.",
    footFM: [[`${FM}/`, "francemidi.com"]],
    appOffline: "📲 Appli &amp; hors ligne",
    overGids: "À propos",
    privacy: "Confidentialité",
    steunGids: "☕ Soutenir le guide",
    gecontroleerdOp: "✓ Vérifié auprès des sources officielles le",
    inHetKort: "En bref",
    verderFM: "À lire aussi sur France Midi",
    bronnen: "Sources officielles",
    meerOver: (cat) => `Autres articles : ${cat}`,
    steunBox: `<div class="box box-steun"><p class="box-title">☕ Soutenir ce guide</p><p>Tout est gratuit et sans publicité. Une petite contribution nous aide à le garder ainsi.</p><p><a class="btn btn-rouge" href="/steun/">Offrez-nous un café</a></p></div>`,
    steunBalk: `<p class="steun-balk">☕ <b>Cet article vous a aidé ?</b> France Midi Café est gratuit et sans publicité. <a href="/steun/">Offrez-nous un café</a></p>`,
    onderwerp: "Thème",
    gecontroleerd: "Vérifié le",
    artikels: (n) => `${n} article${n > 1 ? "s" : ""}`,
    sosNood: "En cas d'urgence : appelez tout de suite",
    sosWaar: `<span><b>Où suis-je ?</b> Affichez votre position GPS et votre adresse, et faites-les lire à voix haute en français. Fonctionne aussi sans internet.</span>`,
    sosTip: `Dites d'abord calmement : <em>« Je m'appelle …, j'habite à … »</em>, puis ce qui s'est passé. Au 112, on parle souvent aussi anglais.`,
  },

  // Teksten voor de JavaScript (sleutel = de Nederlandse tekst in de .js-bestanden)
  js: {
    "Je bent offline. Bewaarde pagina's en taaltools werken gewoon.": "Vous êtes hors ligne. Les pages enregistrées fonctionnent normalement.",
    "Wat is bewaard?": "Qu'est-ce qui est enregistré ?",
    "✓ Je gebruikt France Midi Café nu als app.": "✓ Vous utilisez maintenant France Midi Café comme une appli.",
    "100% offline": "100 % hors ligne",
    "Gedeeltelijk offline": "Partiellement hors ligne",
    "Nog niet offline": "Pas encore hors ligne",
    "Vernieuwen": "Mettre à jour",
    "Alles offline bewaren": "Tout enregistrer hors ligne",
    "Je browser ondersteunt geen offline opslag. Probeer Chrome, Edge, Firefox of Safari.": "Votre navigateur ne permet pas l'enregistrement hors ligne. Essayez Chrome, Edge, Firefox ou Safari.",
    "Je bent nu offline. Probeer opnieuw als je internet hebt.": "Vous êtes hors ligne. Réessayez quand vous aurez internet.",
    "Bezig met bewaren…": "Enregistrement en cours…",
    "basis": "base",
    "pagina's": "pages",
    "uitspraak": "prononciation",
    "Klaar met {0}.": "Terminé : {0}.",
    "Bezig met {0}: {1} van {2}…": "En cours ({0}) : {1} sur {2}…",
    "Alles is bewaard. De app werkt nu ook zonder internet.": "Tout est enregistré. L'appli fonctionne maintenant aussi sans internet.",
    "Typ een zoekterm bovenaan.": "Tapez un mot-clé en haut de la page.",
    "{0} resultaten voor “{1}”": "{0} résultat(s) pour « {1} »",
    "Niets gevonden.": "Aucun résultat.",
    "Je toestel kan geen tekst voorlezen. Lees de zin zelf voor.": "Votre appareil ne peut pas lire de texte à voix haute. Lisez la phrase vous-même.",
    "Nauwkeurig tot op ongeveer {0} meter.": "Précision d'environ {0} mètres.",
    "Adres zoeken…": "Recherche de l'adresse…",
    "Geen internet: het adres kan niet opgezocht worden. Geef je coördinaten door, die zijn even goed.": "Pas d'internet : impossible de chercher l'adresse. Donnez vos coordonnées, elles suffisent.",
    "Geen adres gevonden voor deze plek. Geef je coördinaten door.": "Aucune adresse trouvée pour cet endroit. Donnez vos coordonnées.",
    "Je toestel geeft geen locatie door.": "Votre appareil ne fournit pas de position.",
    "Locatie bepalen… Sta toe dat de site je locatie gebruikt.": "Recherche de la position… Autorisez le site à utiliser votre position.",
    "📍 Opnieuw bepalen": "📍 Relancer la localisation",
    "Je gaf geen toestemming voor je locatie. Zet locatie aan voor deze site in de instellingen van je browser, of bel meteen 112.": "Vous n'avez pas autorisé la localisation. Activez-la pour ce site dans les réglages de votre navigateur, ou appelez tout de suite le 112.",
    "Je locatie lukt nu niet (geen gps-signaal?). Ga zo mogelijk naar buiten of bij een raam staan en probeer opnieuw.": "Impossible de vous localiser pour l'instant (pas de signal GPS ?). Sortez ou approchez-vous d'une fenêtre si possible, puis réessayez.",
    "Mijn locatie": "Ma position",
    "Hier ben ik": "Je suis ici",
    "Link gekopieerd: plak hem in WhatsApp of sms.": "Lien copié : collez-le dans WhatsApp ou un SMS.",
    "Gekopieerd.": "Copié.",
  },

  // ---------- pagina's ----------
  home: ({ cats, artikelsIn, esc, steun, sosLinks }) => `
<section class="hero"><div class="wrap hero-grid">
  <div>
    <p class="eyebrow" style="color:#ff9ea2">Vos repères en France</p>
    <h1>La vie quotidienne en France, <em>expliquée simplement.</em></h1>
    <p class="lead">De votre carte Vitale à la caution de votre location, en passant par l'assurance maladie et les impôts. Écrit par Koenraad et Bieke, Belges installés dans le Gard depuis 2016, et toujours vérifié auprès des sources officielles françaises.</p>
    <div class="ctas"><a class="btn btn-rouge" href="#onderwerpen">Voir les thèmes</a><a class="btn btn-line-light" href="/sos/">Numéros d'urgence</a></div>
  </div>
  <div class="hero-side">
    <p class="hero-side-title">Accès rapide</p>
    ${sosLinks}
    <a class="hero-sos" href="/sos/">🚨 Numéros d'urgence</a>
    <a href="/app/">📲 Appli gratuite, fonctionne aussi hors ligne</a>
    ${steun ? `<a href="/steun/">☕ Soutenir ce guide gratuit</a>` : ""}
  </div>
</div></section>

<section class="block" id="onderwerpen"><div class="wrap">
  <div class="head"><p class="eyebrow">Base de connaissances</p><h2>Sur quoi cherchez-vous des infos ?</h2></div>
  <div class="cats">
    ${cats.map((c) => `<a class="cat" href="/${c.nlSlug}/"><span class="cat-icon" aria-hidden="true">${c.icon}</span><h3>${c.name}</h3><p>${esc(c.intro)}</p><span class="cat-count">${artikelsIn(c)}</span></a>`).join("")}
  </div>
</div></section>`,
  // Snelkoppelingen op de startpagina: alleen getoond als het artikel in het Frans bestaat.
  homeLinks: [
    ["/gezondheid/ziekteverzekering-puma-carte-vitale/", "S'affilier à l'assurance maladie"],
    ["/administratie/eerste-belastingaangifte/", "Votre première déclaration d'impôts"],
    ["/vervoer/rijbewijs/", "Votre permis de conduire en France"],
    ["/huis/huren-in-frankrijk/", "Louer un logement"],
    ["/dagelijks-leven/hoeveel-geld-nodig/", "De combien d'argent avez-vous besoin ?"],
    ["/sos/waar-ben-ik/", "📍 Où suis-je ? (position GPS)"],
  ],

  over: () => ({
    title: "À propos de ce guide",
    description: "Qui écrit France Midi Café et comment nous vérifions les informations.",
    body: `<article class="article wrap"><header class="article-head"><p class="eyebrow">Qui sommes-nous</p><h1>À propos de ce guide</h1></header><div class="prose narrow">
<p>France Midi Café est le guide pratique de <a href="${FM}/">France Midi</a> pour la vie quotidienne en France. Comme au café du village, on y vient pour demander comment tout fonctionne. Nous sommes Koenraad et Bieke, un couple belge installé dans le Gard depuis 2016. Ce que nous écrivons ici, nous l'avons souvent vécu nous-mêmes : la première déclaration d'impôts, l'attente de la carte Vitale, une voiture belge qui devait recevoir une plaque française.</p>
<h2>Notre méthode</h2>
<ul><li>Nous vérifions chaque page auprès des sources officielles françaises : service-public.fr, impots.gouv.fr, ameli.fr et les sites des ministères. La date de cette vérification figure en haut de la page.</li><li>Nous écrivons tout nous-mêmes, en langage clair. Le guide existe d'abord en néerlandais ; la version française est traduite et relue à partir de celle-ci, avec les mêmes sources.</li><li>Les règles changent. Vous voyez une information qui n'est plus à jour ? Écrivez-nous à <a href="mailto:bonjour@francemidi.com">bonjour@francemidi.com</a>.</li></ul>
<h2>Ce que ce guide n'est pas</h2>
<p>Nous ne sommes ni avocats, ni notaires, ni conseillers fiscaux. Pour votre situation personnelle, la source officielle, ou un professionnel, a toujours le dernier mot.</p>
</div></article>`,
  }),

  privacy: () => ({
    title: "Confidentialité",
    description: "Quelles données France Midi Café conserve, pourquoi, et comment les faire effacer.",
    body: `<article class="article wrap"><header class="article-head"><p class="eyebrow">Confidentialité</p><h1>Politique de confidentialité</h1><p class="lead">France Midi Café est un guide de France Midi. Nous collectons le moins de données possible, et jamais à votre insu.</p></header><div class="prose narrow">
<h2>Qui est responsable ?</h2>
<p>France Midi (Koenraad et Bieke), Cardet, Gard. Les informations légales figurent dans les <a href="${FM}/mentions-legales.html">mentions légales</a> de France Midi. Questions sur vos données : <a href="mailto:bonjour@francemidi.com">bonjour@francemidi.com</a>.</p>
<h2>Votre position (SOS « Où suis-je ? »)</h2>
<p>Sur la page <a href="/sos/waar-ben-ik/">Où suis-je ?</a>, votre navigateur vous demande s'il peut utiliser votre position. Votre position reste sur votre appareil et nous ne la conservons nulle part. Uniquement si vous avez internet, vos coordonnées sont envoyées aux services d'adresses officiels français (IGN Géoplateforme et geo.api.gouv.fr) pour trouver l'adresse correspondante. Votre position n'est transmise à quelqu'un d'autre que si vous appuyez vous-même sur Partager.</p>
<h2>L'appli et l'enregistrement hors ligne</h2>
<p>Si vous installez l'appli ou choisissez « Tout enregistrer hors ligne », votre navigateur conserve les pages sur votre appareil. Ce sont uniquement des fichiers de ce site, pas des données personnelles. Vous les effacez via les réglages de votre navigateur (effacer les données du site) ou en supprimant l'appli.</p>
<h2>Statistiques de visite et cookies</h2>
<p>Ce site ne place pas de cookies publicitaires et ne vous suit pas d'un site à l'autre. Notre hébergeur (Cloudflare) tient des journaux techniques pour garder le site sûr et rapide. Pour savoir quelles pages sont lues, nous utilisons Cloudflare Web Analytics : les visites sont comptées sans cookies, sans rien enregistrer sur votre appareil et sans utiliser votre adresse IP pour vous suivre. Nous ne voyons que des totaux (nombre de visites par page, pays, commune approximative, type d'appareil), jamais qui vous êtes. Si vous choisissez une langue, un petit cookie technique (« taal ») la retient pour votre prochaine visite.</p>
<h2>Contributions</h2>
<p>Si vous faites une contribution via « Soutenir », le paiement passe par Stripe. Nous ne voyons jamais les données de votre carte.</p>
<h2>Vos droits</h2>
<p>Vous pouvez toujours consulter, faire corriger ou effacer vos données, et retirer votre consentement. Écrivez-nous à <a href="mailto:bonjour@francemidi.com">bonjour@francemidi.com</a>. Si notre réponse ne vous satisfait pas, vous pouvez introduire une réclamation auprès de la CNIL (cnil.fr).</p>
</div></article>`,
  }),

  steun: ({ esc, url, ontvanger }) => ({
    title: "Soutenir ce guide",
    description: "France Midi Café est gratuit et le restera. Une petite contribution aide à faire vivre le site et l'appli.",
    body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">☕ Libre</p><h1>Soutenir ce guide</h1><p class="lead">Tout France Midi Café est gratuit et le restera : les articles, les numéros d'urgence et l'appli hors ligne. Pas de publicité, pas de mur payant.</p></div></section>
<section class="block"><div class="wrap steun">
  <div class="steun-tekst">
    <h2>Que coûte ce guide ?</h2>
    <ul>
      <li><b>Vérification :</b> nous contrôlons chaque page auprès des sources officielles françaises, et à nouveau quand les règles changent.</li>
      <li><b>Traductions :</b> le guide existe en plusieurs langues, chaque version relue avec les mêmes sources.</li>
      <li><b>Hébergement et appli :</b> le site et l'appli hors ligne tournent sur des serveurs que nous payons.</li>
    </ul>
    <p>Ce guide vous a aidé ? Offrez-nous un croissant ou un café. Chaque contribution, petite ou grande, aide à garder le guide gratuit.</p>
    <p class="steun-knop"><a class="btn btn-rouge" href="${esc(url)}" target="_blank" rel="noopener">☕ Faire une contribution</a></p>
    <p class="steun-klein">Vous choisissez le montant et payez en toute sécurité via Stripe. Vous ne recevez rien en échange : c'est un remerciement, pas un achat. Bénéficiaire : ${esc(ontvanger)}.</p>
  </div>
</div></section>`,
  }),
  bedankt: () => ({
    title: "Merci beaucoup !",
    description: "Merci pour votre contribution à France Midi Café.",
    body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">☕ Merci</p><h1>Merci beaucoup !</h1><p class="lead">Votre contribution est bien arrivée. Grâce à vous, France Midi Café reste gratuit pour tous. Stripe vous envoie un reçu par e-mail.</p><p><a class="btn btn-rouge" href="/">Retour au guide</a></p></div></section>`,
  }),

  app: () => ({
    title: "L'appli : aussi hors ligne, sans internet",
    description: "Installez France Midi Café comme appli gratuite sur votre téléphone. Les numéros d'urgence, Où suis-je ? et tous les articles fonctionnent alors aussi sans internet.",
    body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">📲 Appli gratuite</p><h1>Partout, même sans internet</h1><p class="lead">Idéal à la cave, au magasin de bricolage ou dans les Cévennes sans 4G. Enregistrez tout sur votre appareil et installez l'appli sur votre écran d'accueil. Pas de compte, pas de magasin d'applications.</p></div></section>
<section class="block"><div class="wrap app-grid">
  <div class="app-kaart" id="app-status">
    <div class="app-kop"><h2>Enregistrement hors ligne</h2><span class="app-pill" data-status>Vérification…</span></div>
    <div class="app-rij"><span>Enregistré sur l'appareil</span><b data-pct>0%</b></div>
    <div class="app-balk"><div data-balk></div></div>
    <div class="app-tellers">
      <div><b data-paginas>–</b><span>Pages</span></div>
      <div><b data-artikels>–</b><span>Articles</span></div>
      <div hidden><b data-woorden>–</b><span>Mots et phrases</span></div>
      <div hidden><b data-audio>–</b><span>Enregistrements audio</span></div>
      <div><b data-opslag>–</b><span>Espace utilisé</span></div>
    </div>
    <div class="app-knoppen"><button class="btn btn-rouge" type="button" data-bewaar>Tout enregistrer hors ligne</button></div>
    <p class="app-melding" data-melding aria-live="polite"></p>
    <p class="app-klein">🔒 Tout reste dans votre navigateur. Les numéros d'urgence et la page d'accueil sont enregistrés tout de suite ; avec le bouton, tous les articles s'ajoutent (environ __OFFLINE_MB__ Mo, de préférence en wifi).</p>
  </div>
  <div class="app-kaart" id="app-install">
    <h2 id="installeren">Installer l'appli</h2>
    <p>France Midi Café apparaît alors comme une icône sur votre écran d'accueil et s'ouvre sans barre d'adresse, comme une appli normale.</p>
    <p><button class="btn btn-rouge" type="button" data-installeer hidden>📲 Installer l'appli</button></p>
    <div id="installeren-uitleg">
      <details data-android open><summary><b>Android (Chrome, Samsung Internet)</b></summary><ol><li>Touchez le bouton ci-dessus, ou ouvrez le menu ⋮ en haut à droite.</li><li>Choisissez <b>Installer l'application</b> ou <b>Ajouter à l'écran d'accueil</b>.</li></ol></details>
      <details data-ios><summary><b>iPhone et iPad (Safari)</b></summary><ol><li>Touchez le bouton de partage en bas (carré avec une flèche vers le haut).</li><li>Choisissez <b>Sur l'écran d'accueil</b> puis touchez <b>Ajouter</b>.</li><li>Ouvrez l'appli une fois avec internet : elle enregistre alors tout pour l'utilisation hors ligne.</li></ol></details>
      <details><summary><b>Ordinateur (Chrome, Edge)</b></summary><ol><li>Cliquez à droite dans la barre d'adresse sur l'icône avec la flèche (Installer).</li></ol></details>
    </div>
  </div>
</div></section>`,
  }),

  waarBenIk: ({ esc, nummers, fmtDate, gecontroleerd }) => ({
    title: "Où suis-je ? Donner votre position aux secours",
    description: "Affichez votre position GPS et votre adresse et faites-les lire à voix haute en français, pour les donner au 112, 15, 17 ou 18. Fonctionne aussi sans internet.",
    body: `<section class="cat-head cat-head-sos"><div class="wrap"><p class="eyebrow">🚨 SOS</p><h1>Où suis-je ?</h1><p class="lead">Appelez d'abord. Vous ne savez pas exactement où vous êtes ? Cette page affiche votre position et la lit à voix haute en français. Le GPS fonctionne aussi sans internet.</p>
<div class="sos-bel">${nummers.map((x) => `<a class="sos-num" href="tel:${x.nummer}"><b>${x.nummer}</b><span>${esc(x.wat)}</span></a>`).join("")}</div></div></section>
<section class="block"><div class="wrap" id="waarbenik">
  <p><button class="btn btn-rouge btn-groot" type="button" data-bepaal>📍 Trouver ma position</button></p>
  <p class="wbi-melding" data-melding aria-live="polite"></p>
  <div class="wbi-resultaat" data-resultaat hidden>
    <div class="wbi-blok">
      <p class="box-title">Vos coordonnées GPS</p>
      <p class="wbi-coord"><span>Latitude</span> <b data-lat></b></p>
      <p class="wbi-fr" lang="fr" data-lat-fr></p>
      <p class="wbi-coord"><span>Longitude</span> <b data-lon></b></p>
      <p class="wbi-fr" lang="fr" data-lon-fr></p>
      <p class="wbi-klein" data-nauwkeurig></p>
      <div class="wbi-knoppen">
        <button class="btn btn-line btn-small" type="button" data-actie="spreek-coord">🔊 Lire à voix haute</button>
        <button class="btn btn-line btn-small" type="button" data-actie="kopieer">Copier</button>
        <button class="btn btn-line btn-small" type="button" data-actie="deel">Partager</button>
        <a class="btn btn-line btn-small" data-kaart href="#" target="_blank" rel="noopener">Carte</a>
      </div>
    </div>
    <div class="wbi-blok">
      <p class="box-title">Adresse</p>
      <p class="wbi-adres" lang="fr" data-adres></p>
    </div>
    <div class="wbi-blok wbi-zin">
      <p class="box-title">Dites ceci au téléphone</p>
      <p lang="fr" data-zin></p>
      <button class="btn btn-rouge btn-small" type="button" data-actie="spreek-zin">🔊 Lire la phrase</button>
    </div>
  </div>
  <div class="box box-kort wbi-tips"><p class="box-title">Bon à savoir</p><ul>
    <li>Dites toujours vous-même où vous êtes, même si votre téléphone transmet votre position. Les secours en sont alors certains.</li>
    <li>Sourd ou malentendant ? Utilisez le <b>114</b> : par SMS, appli ou vidéo, 24 heures sur 24.</li>
    <li>Les secours vous rappellent parfois depuis le <b>0 800 112 112</b>. Décrochez.</li>
    <li>Votre position reste sur votre appareil. Uniquement pour chercher l'adresse (avec internet), vos coordonnées sont envoyées au service d'adresses officiel français.</li>
  </ul><p class="wbi-klein">Numéros d'urgence vérifiés le ${fmtDate(gecontroleerd)} sur <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F33954">service-public.gouv.fr</a>. Tous les numéros figurent sur la page <a href="/sos/noodnummers/">Numéros d'urgence</a>.</p></div>
</div></section>`,
  }),

  zoeken: () => ({ title: "Recherche", description: "Rechercher dans France Midi Café." }),
};
