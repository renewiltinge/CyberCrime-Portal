# ADR-0007: Een AI-mentor in Hacker HQ via een eigen worker

- Status: Accepted
- Date: 2026-12-17
- Hangt samen met: ADR-0004 (offensieve oefenranges), ADR-0005 (Hacker HQ), ADR-0006 (werkplek van NineMinds)

## Context

René wil de kennis van Claude inzetten in zijn werkplek: feedback op bevindingen en rapporten, hulp als hij vastzit,
en een sparringpartner voor zijn loopbaan. De dojo is een statische site zonder server, die ook als los bestand
(`file://`) werkt en op Cloudflare Workers als statische assets staat. Een API-sleutel in de browser zou voor iedereen
met toegang tot de pagina leesbaar zijn.

## Beslissing

1. **Een aparte Cloudflare Worker** in `mentor/` (eigen `wrangler.toml`, eigen deploy) roept de Claude API aan met de
   officiële SDK (`@anthropic-ai/sdk`). De sleutel is een Cloudflare-secret. De map `mentor/` staat in `.assetsignore`,
   zodat de site hem niet als statisch bestand publiceert. De worker van de site zelf blijft ongewijzigd.
2. **Vaste taken, prompts aan de serverkant.** De worker kent vijf taken: bevinding, samenvatting, hint, writeup en
   coach. De systeemprompts staan in de worker; de pagina stuurt alleen gegevens, die als `<invoer>` (data, geen
   instructie) meegaan. Zo is de worker geen open proxy naar Claude, ook niet voor wie de toegangscode heeft.
3. **Toegang:** een toegangscode (`X-Mentor-Code`, vergeleken in vaste tijd), een lijst met toegestane herkomsten
   (`null` voor `file://`), een rate limiter, en grenzen aan de grootte van verzoek en antwoord.
4. **Model:** standaard Claude Opus 5.5, met adaptief denken en een vaste effort per taak (laag voor hints, middel voor
   de rest). Bij een weigering door een veiligheidsfilter springt de server-side fallback bij (`fallbacks: "default"`).
   Een weigering die toch overblijft, legt de pagina uit in plaats van een leeg antwoord te tonen.
5. **Streaming:** de worker zet de stroom van de API om in eenvoudige regels (`text`, `done`, `error`); de pagina toont
   het antwoord terwijl het binnenkomt, met een stopknop, het aantal tokens en een kostenschatting.
6. **In de browser:** het adres en de code staan in een eigen opslagsleutel, niet in de voortgang en dus niet in een
   back-up. Voor het eerste verzoek bevestigt de gebruiker dat er geen echte klantgegevens, wachtwoorden of tokens
   meegaan. Antwoorden worden als tekst naar DOM omgezet (koppen, lijsten, code, vet), nooit als HTML.
7. **Verwerking in het werk:** een samenvatting kan in het rapport (pdf en Markdown) worden overgenomen (`e.mgmt`),
   een writeup bij de machine in het oefenlog worden bewaard, en elke vraag in een room krijgt naast de hints een
   link "Vraag de mentor" zodra de mentor is ingesteld.

## Ethiek

De systeemprompt legt de grens van ADR-0004 vast: alleen legaal werk (eigen lab, oefenplatforms, bug bounty binnen de
regels, schriftelijke opdracht), geen werkende exploitcode, payloads of aanvalsinstructies tegen echte systemen, en
gevoelige gegevens uit de invoer worden niet herhaald. De hint-taak krijgt het antwoord alleen als docentnotitie en
mag het niet verklappen.

## Gevolgen

- De mentor werkt pas na een eenmalige installatie door de gebruiker (API-sleutel, Cloudflare-account); de
  stappen staan op de pagina en in `mentor/README.md`. Zonder worker blijft alles in de dojo werken zoals voorheen.
- Kosten zijn per gebruik en klein; een bestedingslimiet in de Claude Console is het aanbevolen vangnet.
- Tests: `mentor/` heeft eigen tests met een nagebootste API (`npm test`); `tools/labtest-mentor.js` test de pagina
  met een nagebootste worker. Geen van beide maakt echte API-verzoeken.
