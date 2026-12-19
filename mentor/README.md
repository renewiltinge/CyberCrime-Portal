# AI-mentor voor Hacker HQ

Een kleine Cloudflare Worker tussen de dojo en de Claude API. Hiermee kan Hacker HQ (`#/hq/mentor`):

| Werkvorm | Wat de mentor doet |
|---|---|
| Bevinding beoordelen | Leest een bevinding als reviewer: titel, CVSS, reproduceerbaarheid, impact en advies, met een verbeterd voorstel. |
| Managementsamenvatting | Schrijft de samenvatting van je rapport voor een directeur. Met één klik over te nemen in het rapport. |
| Hint bij een vraag | Kijkt naar je poging bij een vraag in een room en geeft één hint, nooit het antwoord. Ook via "Vraag de mentor" bij de hints in elke room. |
| Writeup van een machine | Maakt van je aantekeningen in het oefenlog een writeup voor je portfolio. |
| Coach | Sparren over leren, certificeringen, solliciteren en je bedrijf. |

Waarom een worker: de dojo draait in de browser, ook als los bestand. Een API-sleutel hoort daar niet. De worker bewaart
de sleutel als secret, accepteert alleen deze vijf taken (de prompts staan in `src/prompts.js`, aan de serverkant),
controleert een toegangscode en de herkomst, begrenst de grootte en het aantal verzoeken, en streamt het antwoord terug.

## Online zetten (eenmalig, ongeveer tien minuten)

Je hebt nodig: Node.js 20 of nieuwer, een gratis Cloudflare-account en een account in de Claude Console.

1. **API-sleutel.** Maak in de [Claude Console](https://platform.claude.com) een API-sleutel. Zet in de Console meteen een
   maandelijkse bestedingslimiet, bijvoorbeeld $10. Dan kan een fout nooit veel kosten.
2. **Installeren en inloggen bij Cloudflare:**
   ```bash
   cd mentor
   npm install
   npx wrangler login
   ```
3. **Herkomst.** Zet in `wrangler.toml` bij `ALLOWED_ORIGINS` waar je de dojo opent, komma-gescheiden:
   - `null` als je `index.html` als bestand opent (dat staat er al);
   - het adres van de online dojo, bijvoorbeeld `https://cybercrime-portal.<jouw-subdomein>.workers.dev`.
   De mentorpagina in HQ laat onder "Verbinding" zien welke herkomst de pagina heeft.
4. **Secrets.** Kies als toegangscode een lange willekeurige tekst (bijvoorbeeld uit je wachtwoordmanager):
   ```bash
   npx wrangler secret put ANTHROPIC_API_KEY -c wrangler.toml
   npx wrangler secret put MENTOR_CODE -c wrangler.toml
   ```
5. **Online zetten:**
   ```bash
   npm run deploy
   ```
   Wrangler toont het adres, bijvoorbeeld `https://nineminds-mentor.<jouw-subdomein>.workers.dev`.
6. **Koppelen.** Open Hacker HQ → AI-mentor, vul het adres en de toegangscode in en klik op *Opslaan en testen*.

Gebruik altijd `-c wrangler.toml` (de npm-scripts doen dat al): in de map erboven staat de `wrangler.jsonc` van de
dojo zelf, en die wil je hier niet raken.

## Kosten

De worker gebruikt standaard Claude Opus 5.5 ($4 per miljoen tokens in, $20 uit). Een beoordeling of samenvatting kost
meestal 1 tot 3 cent, een hint minder dan een cent. Onder elk antwoord staat het aantal tokens en een schatting.
De Cloudflare Worker past ruim in het gratis plan.

Een ander model kan met de variabele `MENTOR_MODEL` in `wrangler.toml`, bijvoorbeeld `claude-sonnet-5-5` (goedkoper)
of `claude-haiku-5-5` (het goedkoopst, minder diepgang). Bij Opus 5.5 en Sonnet 5.5 staat de server-side fallback aan:
als een veiligheidsfilter een vraag ten onrechte weigert, probeert de API het meteen op een ander model.

## Veiligheid en privacy

- De API-sleutel staat alleen als Cloudflare-secret in de worker. De browser kent alleen het adres en de toegangscode,
  in een eigen opslagsleutel (`nineminds-mentor`) die niet in de back-up van je voortgang meegaat.
- Zonder de juiste toegangscode (`X-Mentor-Code`, in vaste tijd vergeleken) en een toegestane herkomst doet de worker niets.
- De rate limiter staat op 10 verzoeken per minuut. Pas `simple = { limit, period }` aan in `wrangler.toml` als je wilt.
- Verzoeken zijn begrensd op 48 KB, velden op een maximale lengte, en het antwoord op 16.000 tokens.
- Wat je instuurt gaat naar de Claude API van Anthropic. Stuur geen echte klantgegevens, wachtwoorden of tokens mee;
  lak ze weg. De pagina vraagt daar eenmalig om een bevestiging.
- De mentor houdt zich aan de grens van de dojo (ADR-0004): geen werkende exploits, payloads of aanvalsinstructies
  tegen echte systemen.
- Uitgelekte toegangscode? Zet een nieuwe met `npx wrangler secret put MENTOR_CODE -c wrangler.toml`.

## Lokaal draaien en testen

```bash
cd mentor
npm test                         # tests zonder netwerk: de Anthropic-client krijgt een nep-fetch
printf 'ANTHROPIC_API_KEY="sk-ant-..."\nMENTOR_CODE="lokaal"\n' > .dev.vars
npm run dev                      # http://localhost:8787, in de echte Workers-runtime
```

`.dev.vars` staat in `.gitignore`. De browsertest van de mentorpagina staat in `tools/labtest-mentor.js` en bootst de
worker na, zodat er niets naar de API gaat.

## Routes

| Route | Wat |
|---|---|
| `GET /v1/ping` | Test de toegangscode; geeft het model terug. Kost niets. |
| `POST /v1/mentor` | `{ "task": "bevinding" \| "samenvatting" \| "hint" \| "writeup" \| "coach", "input": { ... } }` → `text/event-stream` met regels `data: {...}`: `{t:"text",v}` voor stukjes antwoord, dan `{t:"done",stop,model,usage,fallback}` of `{t:"error",v}`. |

Zie `docs/adr/0007-ai-mentor.md` voor de afwegingen.
