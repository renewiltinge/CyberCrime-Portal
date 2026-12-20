# ADR-0005: Hacker HQ, een tweede portaal voor de ethical hacker

- Status: Accepted
- Date: 2026-12-17
- Hangt samen met: ADR-0001 (huisstijl), ADR-0004 (offensieve oefenranges)

## Context

René wil binnen de dojo een tweede portaal om een carrière als ethical hacker te beginnen: veel lesstof, en een
dashboard met gereedschap en algoritmes die hem verder helpen. De dojo had al een offensief pad, oefenranges en een
Gereedschapskist, maar geen plek die de route naar een baan zichtbaar maakt, en geen gereedschap voor het werk zelf
(scope, scan plannen, enumereren, bevindingen vastleggen, rapporteren).

## Beslissing

1. **Een nieuw leerpad `ethical-hacker`** met negen rooms: carrière en wet, hacklab en werkmethode, diensten
   enumereren, webapplicaties, API's, Linux-privesc, Windows en AD door de ogen van een aanvaller, bug bounty en CVD,
   en een proefpentest. Plus een leerroute `ethical-hacker` (27 rooms) met proefexamen.
2. **Hacker HQ op `#/hq`** (`assets/js/hq.js`), bereikbaar via de topbalk en een blok op de startpagina:
   - een dojo-rang (Aspirant tot Red teamer) uit de voortgang op de carrièreroute;
   - een skill-radar over acht domeinen, uit de bestaande rooms;
   - vijf mijlpalen (basis, eJPT-, PNPT-, OSCP-niveau, specialist) met een doel en streefdatum, en het tempo dat
     daarvoor nodig is;
   - een pentest-werkplek per opdracht: scope met live controle, hosts, bevindingen met CVSS, een checklist per fase en
     een rapport in Markdown;
   - een oefenlog voor machines op externe oefenplatforms, en een activiteitenkaart (dojo-antwoorden en het oefenlog).
3. **Acht nieuwe labs** (`assets/js/hacker-labs.js`), ook in de Gereedschapskist en in rooms te gebruiken:
   `nmapbuilder`, `portref`, `scope`, `headers`, `entropy`, `wordlist`, `dork`, `cheatsheet`.
4. **Alles blijft in de browser.** HQ bewaart in `STATE.hq` en `STATE.act`; dat gaat mee in de bestaande back-up.

## Grens

Het gereedschap helpt denken, plannen en rapporteren; het valt niets aan. Er gaat niets het netwerk op (de dork-bouwer
opent alleen op verzoek een zoekmachine in je eigen browser). De spiekbrief bevat enumeratie en standaardgereedschap,
bewust geen exploits, payloads of reverse shells. De woordenlijst-generator en de nmap-bouwer zeggen erbij dat ze
alleen voor je lab of een schriftelijke opdracht zijn. De werkplek waarschuwt dat er geen echte klantgegevens in horen.
De grens uit ADR-0004 blijft gelden voor de nieuwe rooms.

## Gevolgen

Positief: de leerling ziet waar hij staat en wat de volgende stap is, oefent de professionele kant (scope, notities,
rapport) en heeft het gereedschap van een pentester op één plek.

Negatief: de rang en de mijlpalen zijn een dojo-maat, geen certificaat; HQ zegt dat ook. De kraaktijden in de
entropie-rekenaar zijn een orde van grootte voor één GPU en verouderen; werk ze bij als de hardware verandert.
