// Engelse interface van France Midi Café (/en/). Publiek: Engelstaligen (Britten, Ieren, Amerikanen, ...),
// vaak van buiten de EU: verblijf, visum en titre de séjour vragen extra aandacht. Brits Engels (en-GB).
// Sleutels van `paden` en `cats` zijn de Nederlandse paden/slugs: die blijven intern de sleutel van elke pagina.

const FM = "https://francemidi.com";

export default {
  taal: "en",
  locale: "en-GB",
  ogLocale: "en_GB",
  taalNaam: "English",
  slogan: "Find your way in France",
  sloganKaart: "Find your way<br>in France",
  titelHome: "Life in France, clearly explained | France Midi Café",
  homeOmschrijving: "Find your way in France. Paperwork, healthcare, housing and everyday life: practical explanations, checked against official French sources.",
  kaartHome: { cat: "France Midi Café", title: "Life in France, clearly explained" },

  // Nederlandse sleutel → Engels pad (zonder /en)
  paden: {
    "/over/": "/about/",
    "/privacy/": "/privacy/",
    "/steun/": "/support/",
    "/steun/bedankt/": "/support/thank-you/",
    "/zoeken/": "/search/",
    "/sos/waar-ben-ik/": "/sos/where-am-i/",
    "/taal/": "/learn-french/",
    "/taal/leerpad/": "/learn-french/course/",
    "/taal/woordenboek/": "/learn-french/dictionary/",
    "/taal/zinnen/": "/learn-french/phrases/",
    "/taal/werkwoorden/": "/learn-french/verbs/",
    "/taal/le-la/": "/learn-french/le-or-la/",
    "/taal/getallen-en-tijd/": "/learn-french/numbers-and-time/",
  },
  // Lespagina's /taal/leerpad/<id>/ → /learn-french/course/<id>/ (ids komen uit data/en/leerpad.json)
  padPrefix: [["/taal/leerpad/", "/learn-french/course/"]],
  cats: {
    huis: { slug: "housing", name: "Housing", intro: "Renting, insurance, energy and water: everything to do with the roof over your head." },
    administratie: { slug: "paperwork", name: "Paperwork", intro: "Residence, visas, taxes and the French state's online services." },
    gezondheid: { slug: "health", name: "Health", intro: "Health insurance, your GP, top-up cover (mutuelle) and the duty pharmacy." },
    "dagelijks-leven": { slug: "daily-life", name: "Daily life", intro: "Banking, rubbish, phone and internet: the small things you deal with every week." },
    vervoer: { slug: "transport", name: "Transport", intro: "Driving licence, registering your car and the contrôle technique (MOT)." },
    werk: { slug: "work", name: "Work", intro: "Finding a job in France or starting your own business." },
    onderwijs: { slug: "school", name: "School", intro: "The French school system and how to enrol your child." },
    gemeente: { slug: "commune", name: "Your commune", intro: "Planning permission, elections and what you sort out at the mairie." },
    "dieren-natuur": { slug: "animals-nature", name: "Animals & nature", intro: "Pets, hunting, mushrooms and the countryside around your home." },
    "streek-cultuur": { slug: "region-culture", name: "Region & culture", intro: "History, nature, traditions and how France is governed, seen from the Gard and the Cévennes." },
    sos: { slug: "sos", name: "SOS", intro: "Emergency numbers and what to do when things go wrong." },
  },
  nood: {
    "112": "European emergency number, works everywhere, even without a SIM card",
    "15": "SAMU: medical emergency",
    "17": "Police or gendarmerie",
    "18": "Fire brigade: fire, accident, someone in danger",
    "114": "Emergency by text, app or video, for deaf or hard-of-hearing people",
    "196": "Sea rescue, from the coast",
  },

  ui: {
    kruimel: "Breadcrumb",
    home: "Home",
    naarInhoud: "Skip to content",
    logoTitel: "To the France Midi Café homepage",
    hoofdmenu: "Main menu",
    onderwerpen: "Topics",
    sosTitel: "Emergency numbers and Where am I?",
    zoeken: "Search",
    zoekPlaceholder: "Search: carte Vitale, deposit…",
    steunTitel: "France Midi Café is free. Support the guide with a coffee.",
    steunKnop: "☕ Support",
    taal: "Language",
    footTekst: "Practical explanations of life in France, written by Koenraad and Bieke, a Belgian couple living in the Gard since 2016.",
    footNoot: "We check every page against official sources (service-public.fr, impots.gouv.fr, ameli.fr) and show the date. Rules change: when in doubt, the official source is always right.",
    footFM: [[`${FM}/en`, "francemidi.com"]],
    appOffline: "📲 App &amp; offline",
    overGids: "About",
    privacy: "Privacy",
    steunGids: "☕ Support the guide",
    gecontroleerdOp: "✓ Checked against official sources on",
    inHetKort: "In short",
    verderFM: "Read more on France Midi",
    bronnen: "Official sources",
    meerOver: (cat) => `More on ${cat.toLowerCase()}`,
    steunBox: `<div class="box box-steun"><p class="box-title">☕ Support this guide</p><p>Everything here is free and ad-free. A small contribution helps keep it that way.</p><p><a class="btn btn-rouge" href="/steun/">Buy us a coffee</a></p></div>`,
    steunBalk: `<p class="steun-balk">☕ <b>Was this article helpful?</b> France Midi Café is free and ad-free. <a href="/steun/">Buy us a coffee</a></p>`,
    onderwerp: "Topic",
    gecontroleerd: "Checked",
    artikels: (n) => `${n} article${n > 1 ? "s" : ""}`,
    sosNood: "In an emergency: call straight away",
    sosWaar: `<span><b>Where am I?</b> Show your GPS position and address, and have them read out in French. Works without internet too.</span>`,
    sosTip: `Start calmly with: <em>« Je m'appelle …, j'habite à … »</em> (my name is …, I live in …), then say what happened. Can't find the words? Call 112: they often speak English.`,
  },

  // Teksten voor de JavaScript (sleutel = de Nederlandse tekst in de .js-bestanden)
  js: {
    "Je bent offline. Bewaarde pagina's en taaltools werken gewoon.": "You're offline. Saved pages still work.",
    "Wat is bewaard?": "What's saved?",
    "✓ Je gebruikt France Midi Café nu als app.": "✓ You're now using France Midi Café as an app.",
    "100% offline": "100% offline",
    "Gedeeltelijk offline": "Partly offline",
    "Nog niet offline": "Not offline yet",
    "Vernieuwen": "Update",
    "Alles offline bewaren": "Save everything offline",
    "Je browser ondersteunt geen offline opslag. Probeer Chrome, Edge, Firefox of Safari.": "Your browser doesn't support offline storage. Try Chrome, Edge, Firefox or Safari.",
    "Je bent nu offline. Probeer opnieuw als je internet hebt.": "You're offline. Try again when you have internet.",
    "Bezig met bewaren…": "Saving…",
    "basis": "basics",
    "pagina's": "pages",
    "uitspraak": "pronunciation",
    "Klaar met {0}.": "Done: {0}.",
    "Bezig met {0}: {1} van {2}…": "Saving {0}: {1} of {2}…",
    "Alles is bewaard. De app werkt nu ook zonder internet.": "Everything is saved. The app now works without internet too.",
    "Typ een zoekterm bovenaan.": "Type a search term at the top of the page.",
    "{0} resultaten voor “{1}”": "{0} result(s) for “{1}”",
    "Niets gevonden.": "Nothing found.",
    "Je toestel kan geen tekst voorlezen. Lees de zin zelf voor.": "Your device can't read text aloud. Read the sentence out yourself.",
    "Nauwkeurig tot op ongeveer {0} meter.": "Accurate to about {0} metres.",
    "Adres zoeken…": "Looking up the address…",
    "Geen internet: het adres kan niet opgezocht worden. Geef je coördinaten door, die zijn even goed.": "No internet: the address can't be looked up. Give your coordinates instead, they work just as well.",
    "Geen adres gevonden voor deze plek. Geef je coördinaten door.": "No address found for this spot. Give your coordinates instead.",
    "Je toestel geeft geen locatie door.": "Your device isn't sharing a location.",
    "Locatie bepalen… Sta toe dat de site je locatie gebruikt.": "Finding your location… Allow the site to use your location.",
    "📍 Opnieuw bepalen": "📍 Locate again",
    "Je gaf geen toestemming voor je locatie. Zet locatie aan voor deze site in de instellingen van je browser, of bel meteen 112.": "You didn't allow location access. Turn it on for this site in your browser settings, or call 112 straight away.",
    "Je locatie lukt nu niet (geen gps-signaal?). Ga zo mogelijk naar buiten of bij een raam staan en probeer opnieuw.": "Your location can't be found right now (no GPS signal?). If you can, go outside or stand by a window and try again.",
    "Mijn locatie": "My location",
    "Hier ben ik": "I'm here",
    "Link gekopieerd: plak hem in WhatsApp of sms.": "Link copied: paste it into WhatsApp or a text message.",
    "Gekopieerd.": "Copied.",
    // taaltools (woordenboek, zinnen, werkwoorden, le/la, getallen, leerpad)
    "Zoek een woord": "Search for a word",
    "Zoek in het Frans of Nederlands…": "Search in French or English…",
    "Thema": "Topic",
    "Alles": "All",
    "■ blauw = mannelijk (le, un)": "■ blue = masculine (le, un)",
    "■ rood = vrouwelijk (la, une)": "■ red = feminine (la, une)",
    "v.": "f.",
    "woord": "word",
    "woorden": "words",
    "Uitspraak van {0}": "Pronunciation of {0}",
    'Geen woorden gevonden. Probeer een ander woord of kies "Alles".': 'No words found. Try another word or choose "All".',
    "Situatie": "Situation",
    "Lees voor": "Read aloud",
    "nu": "now",
    "voltooid": "perfect",
    "verleden, gewoonte": "past, habit",
    "toekomst": "future",
    "Kies een werkwoord": "Choose a verb",
    "Uitspraak": "Pronunciation",
    "Voorbeeld:": "Example:",
    "Klaar!": "Done!",
    "Très bien ! Je kent je lidwoorden.": "Très bien ! You know your articles.",
    "Pas mal ! Nog een rondje?": "Pas mal ! Another round?",
    "Courage ! Oefening baart kunst.": "Courage ! Practice makes perfect.",
    "Nog een ronde": "Another round",
    "Woord {0} van {1} · score {2}": "Word {0} of {1} · score {2}",
    "Juist! ": "Correct! ",
    "Helaas: ": "Not quite: ",
    "Getallen": "Numbers",
    "Typ een getal en zie (en hoor) hoe je het in het Frans zegt. Let op 70 (soixante-dix), 80 (quatre-vingts) en 90 (quatre-vingt-dix): in België en Zwitserland zeggen ze septante en nonante, in Frankrijk niet.": "Type a number to see (and hear) how to say it in French. Watch out for 70 (soixante-dix), 80 (quatre-vingts) and 90 (quatre-vingt-dix): in Belgium and Switzerland they say septante and nonante, but not in France.",
    "Getal": "Number",
    "Bijvoorbeeld 1975 of 96": "For example 1975 or 96",
    "Oefening: welk getal hoor je?": "Practice: which number do you hear?",
    "🔊 Speel een getal": "🔊 Play a number",
    "Typ het getal": "Type the number",
    "Controleer": "Check",
    "Klokkijken": "Telling the time",
    "In officiële situaties (treinen, afspraken, de radio) gebruiken Fransen de 24-uursklok. In het dagelijks leven hoor je vaak de 12-uursvorm, met <em>et quart</em>, <em>et demie</em> en <em>moins le quart</em>.": "In official settings (trains, appointments, the radio) the French use the 24-hour clock. In everyday life you'll often hear the 12-hour form, with <em>et quart</em>, <em>et demie</em> and <em>moins le quart</em>.",
    "Nieuw uur": "New time",
    "🔊 Beluister": "🔊 Listen",
    "Telefoonnummers": "Phone numbers",
    "Een Frans nummer heeft 10 cijfers en wordt per twee uitgesproken: 06 12 34 56 78 is <em>zéro six, douze, trente-quatre, cinquante-six, soixante-dix-huit</em>. Gsm-nummers beginnen met 06 of 07.": "A French number has 10 digits and is read out in pairs: 06 12 34 56 78 is <em>zéro six, douze, trente-quatre, cinquante-six, soixante-dix-huit</em>. Mobile numbers start with 06 or 07.",
    "Nieuw nummer": "New number",
    "Formeel: ": "Formal: ",
    "Dagelijks: ": "Everyday: ",
    "Juist! {0} = {1}": "Correct! {0} = {1}",
    "Het was {0}: {1}": "It was {0}: {1}",
    "<b>{0} van {1} lessen</b> geslaagd ({2}%)": "<b>{0} of {1} lessons</b> passed ({2}%)",
    " · 🔥 {0} dagen op rij": " · 🔥 {0} days in a row",
    "Nog niet begonnen. Start met les 1!": "Not started yet. Begin with lesson 1!",
    "Geslaagd, beste score {0}%": "Passed, best score {0}%",
    "Beste score {0}%": "Best score {0}%",
    "✓ Geslaagd, beste score <b>{0}%</b>.": "✓ Passed, best score <b>{0}%</b>.",
    "Beste score <b>{0}%</b>. Haal 80% om de les af te ronden.": "Best score <b>{0}%</b>. Score 80% to complete the lesson.",
    "{0} van {1} lessen geslaagd.": "{0} of {1} lessons passed.",
    "Nog niet gedaan.": "Not done yet.",
    "Hoe zeg je <b>{0}</b> in het Frans?": "How do you say <b>{0}</b> in French?",
    'Wat betekent <b lang="fr">{0}</b>?': 'What does <b lang="fr">{0}</b> mean?',
    '<b>un</b> of <b>une</b>? <b lang="fr">… {0}</b>': '<b>un</b> or <b>une</b>? <b lang="fr">… {0}</b>',
    "🔊 Luister en kies de juiste vertaling.": "🔊 Listen and choose the right translation.",
    'Vul aan (<i>{0}</i>): <b lang="fr">{1}…</b>': 'Complete (<i>{0}</i>): <b lang="fr">{1}…</b>',
    "Herhaling: hoe zeg je <b>{0}</b>?": "Review: how do you say <b>{0}</b>?",
    "10 vragen · haal er 8 juist om de les af te ronden": "10 questions · get 8 right to complete the lesson",
    "Woorden, un/une, luisteren en het werkwoord van deze les.": "Words, un/une, listening and the verb of this lesson.",
    "Start de quiz": "Start the quiz",
    "Vraag {0} van {1} · score {2}": "Question {0} of {1} · score {2}",
    "🔊 Nog eens": "🔊 Again",
    "Les geslaagd!": "Lesson passed!",
    "Bijna": "Almost",
    "Très bien ! Deze les staat op groen.": "Très bien ! This lesson is now green.",
    "Nog even oefenen: bekijk de woorden hierboven en probeer opnieuw.": "A little more practice: look at the words above and try again.",
    " Je beste score blijft {0}%.": " Your best score stays at {0}%.",
    "Opnieuw": "Try again",
    "Volgende les →": "Next lesson →",
    "Juist!": "Correct!",
    "Het juiste antwoord: ": "The right answer: ",
  },

  // ---------- Learn French (taaltools en leerpad, gegevens in data/en/) ----------
  leren: {
    naam: "Learn French",
    tools: [
      { href: "/taal/leerpad/", name: "French course", icon: "🎓", text: "Step by step, the French you need for life here: short lessons with a quiz. You can see your progress." },
      { href: "/taal/woordenboek/", name: "Dictionary", icon: "📖", text: "Almost 900 French–English words for everyday life, with le or la." },
      { href: "/taal/zinnen/", name: "Useful phrases", icon: "💬", text: "Ready-made sentences for the doctor, the mairie, the garage…" },
      { href: "/taal/werkwoorden/", name: "Verbs", icon: "🔤", text: "The most important verbs, conjugated in four tenses." },
      { href: "/taal/le-la/", name: "Le or la?", icon: "🎯", text: "Practise the gender of French words with a quick quiz." },
      { href: "/taal/getallen-en-tijd/", name: "Numbers, time and phone numbers", icon: "🕒", text: "Soixante-dix, quatre-vingts, the time and phone numbers: train your ear." },
    ],
    index: {
      h1: "French for real life",
      lead: "A step-by-step course and five free tools to get to grips with everyday French: at the bakery, the mairie, the doctor's and on the phone.",
      description: "Free French course, dictionary, useful phrases, verbs and a le/la quiz for English speakers living in France.",
    },
    band: { eyebrow: "New · free", titel: "French course", tekst: (n) => `${n} short lessons with words, phrases and a quiz. Start at lesson 1 and track your progress.`, knop: "Start the course" },
    lp: {
      titel: "French course",
      kruimel: "Course",
      lead: "French for life in France, in short lessons: from arriving and paperwork to your home, health and village life. Every lesson has words, phrases, a verb, a tip and a quiz. Score 80% and the lesson turns green.",
      description: "Learn the French you need in France step by step: short lessons with words, phrases, verbs and a quiz. Track your progress.",
      nogNiet: "Not started yet.",
      niveau: "Level",
      nietGedaan: "Not done yet",
      account: '<p class="lp-account">Your progress is saved on this device.</p>',
      eyebrow: (n, les) => `🎓 Course · level ${n.nr} ${n.titel.replace(/&/g, "&amp;").replace(/</g, "&lt;")} · lesson ${les}`,
      luister: "Listen",
      woorden: "Words",
      zinnen: "Phrases",
      werkwoord: "Verb",
      meerTijden: 'More tenses in the <a href="/taal/werkwoorden/">verbs</a> tool.',
      quiz: "Quiz",
      geenJs: "Turn on JavaScript for the quiz.",
      stand: "Your progress",
      leesOok: "Read also",
      tip: "Tip for English speakers",
      volgende: "Next lesson",
      alle: "All lessons",
      overzicht: "Course overview",
      lesTitel: (l) => `${l.titel} · French course`,
      lesOmschrijving: (l, nr) => `Lesson ${nr} of level ${l.niveau.nr} (${l.niveau.titel}): ${l.doel}`,
    },
    toolPages: [
      { slug: "woordenboek", title: "French–English dictionary", description: "Look up French words for everyday life in France, with their article (le/la) and an example.", intro: "Almost 900 words you really need in France, with the right article. Search in French or in English.", mount: `<div id="woordenboek" class="tool-app"><noscript>Turn on JavaScript to use the dictionary.</noscript></div>`, script: "/assets/js/woordenboek.js" },
      { slug: "zinnen", title: "Useful French phrases", description: "Ready-made French phrases for the doctor, the mairie, the bakery, the garage and the phone.", intro: "Phrases you can use straight away, by situation. Tap 🔊 to hear them.", mount: `<div id="zinnen" class="tool-app"></div>`, script: "/assets/js/zinnen.js" },
      { slug: "werkwoorden", title: "French verbs", description: "The most important French verbs conjugated in the présent, passé composé, imparfait and futur simple.", intro: "The verbs you use every day, conjugated in the four tenses you need most.", mount: `<div id="werkwoorden" class="tool-app"></div>`, script: "/assets/js/werkwoorden.js" },
      { slug: "getallen-en-tijd", title: "Numbers, telling the time and phone numbers", description: "Practise French numbers, the time and phone numbers, with pronunciation.", intro: "French numbers trip everyone up, especially on the phone. Practise reading and listening here.", mount: `<div id="getallen" class="tool-app"></div>`, script: "/assets/js/getallen.js" },
      { slug: "le-la", title: "Le or la? The quiz", description: "Practise the gender of French nouns with a short quiz.", intro: "English has no gender for things, French does, and you simply have to learn it. Ten words per round: choose le or la.", mount: `<div id="lela" class="tool-app"></div>`, script: "/assets/js/lela.js" },
    ],
  },

  // ---------- pagina's ----------
  home: ({ cats, artikelsIn, esc, steun, sosLinks }) => `
<section class="hero"><div class="wrap hero-grid">
  <div>
    <p class="eyebrow" style="color:#ff9ea2">Find your way in France</p>
    <h1>Everyday life in France, <em>clearly explained.</em></h1>
    <p class="lead">From your carte Vitale to the deposit on your rental, health insurance and your first French tax return. Written by Koenraad and Bieke, Belgians living in the Gard since 2016, and always checked against official French sources.</p>
    <div class="ctas"><a class="btn btn-rouge" href="#onderwerpen">Browse the topics</a><a class="btn btn-line-light" href="/sos/">Emergency numbers</a></div>
  </div>
  <div class="hero-side">
    <p class="hero-side-title">Quick links</p>
    ${sosLinks}
    <a class="hero-sos" href="/sos/">🚨 Emergency numbers</a>
    <a href="/taal/leerpad/">🎓 Free French course for English speakers</a>
    <a href="/app/">📲 Free app, works offline too</a>
    ${steun ? `<a href="/steun/">☕ Support this free guide</a>` : ""}
  </div>
</div></section>

<section class="block" id="onderwerpen"><div class="wrap">
  <div class="head"><p class="eyebrow">Knowledge base</p><h2>What do you need to know?</h2></div>
  <div class="cats">
    ${cats.map((c) => `<a class="cat" href="/${c.nlSlug}/"><span class="cat-icon" aria-hidden="true">${c.icon}</span><h3>${c.name}</h3><p>${esc(c.intro)}</p><span class="cat-count">${artikelsIn(c)}</span></a>`).join("")}
  </div>
</div></section>`,
  // Snelkoppelingen op de startpagina: alleen getoond als het artikel in het Engels bestaat.
  homeLinks: [
    ["/administratie/verblijf-eu-burger/", "Residence rights, visas and permits"],
    ["/gezondheid/ziekteverzekering-puma-carte-vitale/", "Joining French health insurance"],
    ["/administratie/eerste-belastingaangifte/", "Your first French tax return"],
    ["/vervoer/rijbewijs/", "Your driving licence in France"],
    ["/huis/huren-in-frankrijk/", "Renting a home"],
    ["/sos/waar-ben-ik/", "📍 Where am I? (GPS position)"],
  ],

  over: () => ({
    title: "About this guide",
    description: "Who writes France Midi Café and how we check the information.",
    body: `<article class="article wrap"><header class="article-head"><p class="eyebrow">Who we are</p><h1>About this guide</h1></header><div class="prose narrow">
<p>France Midi Café is the practical guide to everyday life in France from <a href="${FM}/en">France Midi</a>. Just like the village café, it's where you come to ask how things work. We are Koenraad and Bieke, a Belgian couple who have lived in the Gard since 2016. Much of what we write here we went through ourselves: the first tax return, waiting for the carte Vitale, a foreign car that needed French plates.</p>
<h2>How we work</h2>
<ul><li>We check every page against official French sources: service-public.fr, impots.gouv.fr, ameli.fr and the ministries' websites. The date of that check is shown at the top of the page.</li><li>We write everything ourselves, in plain language. Where a French word matters (because you'll see it on a form or hear it at the counter), we add it.</li><li>The guide was first written in Dutch. The English version is translated from it and adapted for readers from outside the EU, with the same official sources.</li><li>Rules change. Spotted something that's out of date? Email us at <a href="mailto:bonjour@francemidi.com">bonjour@francemidi.com</a>.</li></ul>
<h2>What this guide is not</h2>
<p>We are not lawyers, notaries or tax advisers. For your personal situation, the official source, or a professional, always has the final word.</p>
</div></article>`,
  }),

  privacy: () => ({
    title: "Privacy",
    description: "What data France Midi Café keeps, why, and how to have it deleted.",
    body: `<article class="article wrap"><header class="article-head"><p class="eyebrow">Privacy</p><h1>Privacy policy</h1><p class="lead">France Midi Café is a guide by France Midi. We collect as little data as possible, and never without you knowing.</p></header><div class="prose narrow">
<h2>Who is responsible?</h2>
<p>France Midi (Koenraad and Bieke), Cardet, Gard, France. The legal details are in France Midi's <a href="${FM}/mentions-legales.html">mentions légales</a>. Questions about your data: <a href="mailto:bonjour@francemidi.com">bonjour@francemidi.com</a>.</p>
<h2>Your location (SOS “Where am I?”)</h2>
<p>On the <a href="/sos/waar-ben-ik/">Where am I?</a> page, your browser asks whether it may use your location. Your position stays on your device and we don't store it anywhere. Only if you have internet are your coordinates sent to the official French address services (IGN Géoplateforme and geo.api.gouv.fr) to find the matching address. Your position is only passed on to someone else if you press Share yourself.</p>
<h2>The app and offline storage</h2>
<p>If you install the app or choose “Save everything offline”, your browser stores the pages on your device. These are only files from this website, not personal data. You can remove them in your browser settings (clear site data) or by deleting the app.</p>
<h2>Visitor statistics and cookies</h2>
<p>This site uses no advertising cookies and doesn't track you across websites. Our host (Cloudflare) keeps technical logs to keep the site safe and fast. To see which pages are read, we use Cloudflare Web Analytics: visits are counted without cookies, without storing anything on your device and without using your IP address to follow you. We only see totals (visits per page, country, approximate town, type of device), never who you are. If you choose a language, a small technical cookie (“taal”) remembers it for your next visit.</p>
<h2>Contributions</h2>
<p>If you make a contribution via “Support”, the payment goes through Stripe. We never see your card details.</p>
<h2>Your rights</h2>
<p>You can always see, correct or delete your data, and withdraw your consent. Email us at <a href="mailto:bonjour@francemidi.com">bonjour@francemidi.com</a>. If you're not happy with our answer, you can complain to the French data protection authority, the CNIL (cnil.fr).</p>
</div></article>`,
  }),

  steun: ({ esc, url, ontvanger }) => ({
    title: "Support this guide",
    description: "France Midi Café is free and will stay free. A small contribution helps keep the site and the app running.",
    body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">☕ Optional</p><h1>Support this guide</h1><p class="lead">All of France Midi Café is free and will stay free: the articles, the emergency numbers and the offline app. No ads, no paywall.</p></div></section>
<section class="block"><div class="wrap steun">
  <div class="steun-tekst">
    <h2>What does this guide cost?</h2>
    <ul>
      <li><b>Checking:</b> we check every page against official French sources, and again whenever the rules change.</li>
      <li><b>Translations:</b> the guide exists in several languages, each version checked against the same sources.</li>
      <li><b>Hosting and app:</b> the website and the offline app run on servers we pay for.</li>
    </ul>
    <p>Did this guide help you? Buy us a croissant or a coffee. Every contribution, big or small, helps keep the guide free.</p>
    <p class="steun-knop"><a class="btn btn-rouge" href="${esc(url)}" target="_blank" rel="noopener">☕ Make a contribution</a></p>
    <p class="steun-klein">You choose the amount and pay securely via Stripe. You get nothing in return: it's a thank-you, not a purchase. Recipient: ${esc(ontvanger)}.</p>
  </div>
</div></section>`,
  }),
  bedankt: () => ({
    title: "Thank you!",
    description: "Thank you for your contribution to France Midi Café.",
    body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">☕ Thank you</p><h1>Thank you!</h1><p class="lead">Your contribution has arrived. Thanks to you, France Midi Café stays free for everyone. Stripe will email you a receipt.</p><p><a class="btn btn-rouge" href="/">Back to the guide</a></p></div></section>`,
  }),

  app: () => ({
    title: "The app: works offline, without internet",
    description: "Install France Midi Café as a free app on your phone. The emergency numbers, Where am I? and all articles then work without internet too.",
    body: `<section class="cat-head"><div class="wrap"><p class="eyebrow">📲 Free app</p><h1>Anywhere, even without internet</h1><p class="lead">Handy in the cellar, at the DIY store or in the Cévennes without 4G. Save everything on your device and add the app to your home screen. No account, no app store.</p></div></section>
<section class="block"><div class="wrap app-grid">
  <div class="app-kaart" id="app-status">
    <div class="app-kop"><h2>Offline storage</h2><span class="app-pill" data-status>Checking…</span></div>
    <div class="app-rij"><span>Saved on this device</span><b data-pct>0%</b></div>
    <div class="app-balk"><div data-balk></div></div>
    <div class="app-tellers">
      <div><b data-paginas>–</b><span>Pages</span></div>
      <div><b data-artikels>–</b><span>Articles</span></div>
      <div hidden><b data-woorden>–</b><span>Words and phrases</span></div>
      <div hidden><b data-audio>–</b><span>Audio recordings</span></div>
      <div><b data-opslag>–</b><span>Storage used</span></div>
    </div>
    <div class="app-knoppen"><button class="btn btn-rouge" type="button" data-bewaar>Save everything offline</button></div>
    <p class="app-melding" data-melding aria-live="polite"></p>
    <p class="app-klein">🔒 Everything stays in your browser. The emergency numbers and the homepage are saved straight away; the button adds all the articles (about __OFFLINE_MB__ MB, preferably over wifi).</p>
  </div>
  <div class="app-kaart" id="app-install">
    <h2 id="installeren">Install the app</h2>
    <p>France Midi Café then appears as an icon on your home screen and opens without an address bar, just like a normal app.</p>
    <p><button class="btn btn-rouge" type="button" data-installeer hidden>📲 Install the app</button></p>
    <div id="installeren-uitleg">
      <details data-android open><summary><b>Android (Chrome, Samsung Internet)</b></summary><ol><li>Tap the button above, or open the ⋮ menu at the top right.</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li></ol></details>
      <details data-ios><summary><b>iPhone and iPad (Safari)</b></summary><ol><li>Tap the share button at the bottom (a square with an arrow pointing up).</li><li>Choose <b>Add to Home Screen</b> and tap <b>Add</b>.</li><li>Open the app once with internet: it then saves everything for offline use.</li></ol></details>
      <details><summary><b>Computer (Chrome, Edge)</b></summary><ol><li>Click the icon with the arrow (Install) at the right of the address bar.</li></ol></details>
    </div>
  </div>
</div></section>`,
  }),

  waarBenIk: ({ esc, nummers, fmtDate, gecontroleerd }) => {
    const zinnen = [
      ["J'ai besoin d'aide.", "I need help."],
      ["Il y a un blessé.", "Someone is injured."],
      ["Quelqu'un a fait un malaise. Il ne respire plus.", "Someone has collapsed. He's not breathing."],
      ["Il y a un incendie.", "There's a fire."],
      ["J'ai eu un accident de voiture.", "I've had a car accident."],
      ["Je ne parle pas bien français. Vous parlez anglais ?", "I don't speak French well. Do you speak English?"],
      ["Je reste au téléphone.", "I'll stay on the line."],
    ];
    return {
      title: "Where am I? Give your location to the emergency services",
      description: "Show your GPS position and address and have them read out in French, to pass on to 112, 15, 17 or 18. Works without internet too.",
      body: `<section class="cat-head cat-head-sos"><div class="wrap"><p class="eyebrow">🚨 SOS</p><h1>Where am I?</h1><p class="lead">Call first. Not sure exactly where you are? This page shows your position and reads it out in French. GPS works without internet too.</p>
<div class="sos-bel">${nummers.map((x) => `<a class="sos-num" href="tel:${x.nummer}"><b>${x.nummer}</b><span>${esc(x.wat)}</span></a>`).join("")}</div></div></section>
<section class="block"><div class="wrap" id="waarbenik">
  <p><button class="btn btn-rouge btn-groot" type="button" data-bepaal>📍 Find my location</button></p>
  <p class="wbi-melding" data-melding aria-live="polite"></p>
  <div class="wbi-resultaat" data-resultaat hidden>
    <div class="wbi-blok">
      <p class="box-title">Your GPS coordinates</p>
      <p class="wbi-coord"><span>Latitude</span> <b data-lat></b></p>
      <p class="wbi-fr" lang="fr" data-lat-fr></p>
      <p class="wbi-coord"><span>Longitude</span> <b data-lon></b></p>
      <p class="wbi-fr" lang="fr" data-lon-fr></p>
      <p class="wbi-klein" data-nauwkeurig></p>
      <div class="wbi-knoppen">
        <button class="btn btn-line btn-small" type="button" data-actie="spreek-coord">🔊 Read aloud</button>
        <button class="btn btn-line btn-small" type="button" data-actie="kopieer">Copy</button>
        <button class="btn btn-line btn-small" type="button" data-actie="deel">Share</button>
        <a class="btn btn-line btn-small" data-kaart href="#" target="_blank" rel="noopener">Map</a>
      </div>
    </div>
    <div class="wbi-blok">
      <p class="box-title">Address</p>
      <p class="wbi-adres" lang="fr" data-adres></p>
    </div>
    <div class="wbi-blok wbi-zin">
      <p class="box-title">Say this on the phone (in French)</p>
      <p lang="fr" data-zin></p>
      <button class="btn btn-rouge btn-small" type="button" data-actie="spreek-zin">🔊 Read the sentence aloud</button>
    </div>
  </div>
  <h2 class="wbi-h2">Useful French phrases in an emergency</h2>
  <ul class="wbi-zinnen">${zinnen.map(([fr, en]) => `<li><button class="icon-btn" type="button" data-actie="spreek" data-tekst="${esc(fr)}" aria-label="Read aloud">🔊</button><span><b lang="fr">${esc(fr)}</b><br><span class="lp-nl">${esc(en)}</span></span></li>`).join("")}</ul>
  <div class="box box-kort wbi-tips"><p class="box-title">Good to know</p><ul>
    <li>Always say where you are yourself, even if your phone sends your position. Then the emergency services know for sure.</li>
    <li>Deaf or hard of hearing? Use <b>114</b>: by text, app or video, 24 hours a day.</li>
    <li>The emergency services sometimes call back from <b>0 800 112 112</b>. Pick up.</li>
    <li>The French read coordinates with <i>virgule</i> (comma) and the digits after it in pairs: 43,9812 becomes <i lang="fr">quarante-trois virgule quatre-vingt-dix-huit, douze</i>.</li>
    <li>Your position stays on your device. Only to look up the address (with internet) are your coordinates sent to the official French address service.</li>
  </ul><p class="wbi-klein">Emergency numbers checked on ${fmtDate(gecontroleerd)} at <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F33954">service-public.gouv.fr</a>. All the numbers are on the <a href="/sos/noodnummers/">Emergency numbers</a> page.</p></div>
</div></section>`,
    };
  },

  zoeken: () => ({ title: "Search", description: "Search France Midi Café." }),
};
