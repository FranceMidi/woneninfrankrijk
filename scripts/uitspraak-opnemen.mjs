// Neemt ontbrekende Franse uitspraak op via de ElevenLabs TTS-API (stem Clémence).
// Gebruik: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=~/.ccr/ca-bundle.crt node scripts/uitspraak-opnemen.mjs <lijst.json> [max]
// (Node-fetch gaat anders niet via de proxy en krijgt dan 401 "no xi-api-key".)
// De API-sleutel wordt door de netwerkproxy toegevoegd (Network secret voor api.elevenlabs.io).
// id = eerste 12 hex tekens van sha1(tekst), zoals de bestaande opnames.
import fs from "fs"; import crypto from "crypto";
// STEM=<voice_id> kiest een andere stem (vrouw: Clémence i21CEl4V2LyRfaESBSjO, man: Paul K 0igQGE0lbNpTaWsexf1r).
// OPNIEUW=1 neemt ook teksten op die al een opname hebben (nieuwe bestandsnaam, zie hieronder).
const VOICE = process.env.STEM || "i21CEl4V2LyRfaESBSjO", MODEL = "eleven_multilingual_v2";
const lijst = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const max = Number(process.argv[3] || Infinity);
const JSONF = "data/uitspraak.json";
const have = JSON.parse(fs.readFileSync(JSONF, "utf8"));
const OPNIEUW = process.env.OPNIEUW === "1";
const todo = lijst.filter((t) => t && (OPNIEUW || !(t in have))).slice(0, max);
const bewaar = () => fs.writeFileSync(JSONF, "{\n" + Object.entries(have).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n}\n");
let klaar = 0, fout = 0;
async function neem(t) {
  // Bij OPNIEUW krijgt de mp3 een nieuwe naam (<sha1>-<stem>), want browsers en de offline-app
  // bewaren /audio/fr/<id>.mp3 voor altijd: een overschreven bestand met dezelfde naam zie je niet.
  const id = crypto.createHash("sha1").update(t).digest("hex").slice(0, 12) + (OPNIEUW ? "-" + VOICE.slice(0, 6).toLowerCase() : "");
  const f = `static/audio/fr/${id}.mp3`;
  if (OPNIEUW || !fs.existsSync(f)) {
    for (let poging = 1; ; poging++) {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_64`, {
        method: "POST", headers: { "content-type": "application/json", accept: "audio/mpeg" },
        body: JSON.stringify({ text: t, model_id: MODEL, language_code: "fr" }),
      });
      if (r.ok) { fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); break; }
      const msg = await r.text();
      if ((r.status === 429 || r.status >= 500) && poging < 6) { await new Promise((s) => setTimeout(s, 2000 * poging)); continue; }
      throw new Error(`${r.status} ${msg.slice(0, 200)}`);
    }
  }
  have[t] = id; klaar++;
}
const queue = [...todo];
await Promise.all(Array.from({ length: 3 }, async () => {
  while (queue.length) { const t = queue.shift(); try { await neem(t); } catch (e) { fout++; console.error("FOUT", JSON.stringify(t), e.message); if (/401|403|quota/i.test(e.message)) { queue.length = 0; } } if (klaar % 50 === 0) bewaar(); }
}));
bewaar();
console.log("opgenomen", klaar, "fouten", fout, "van", todo.length);
