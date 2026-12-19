# ADR-0006: Hacker HQ als werkplek van NineMinds

- Status: Accepted
- Date: 2026-12-17
- Hangt samen met: ADR-0001 (huisstijl), ADR-0002 (spelmechanieken), ADR-0005 (Hacker HQ)

## Context

René wil van Hacker HQ zijn eigen werkplek maken: meer geavanceerd gereedschap, sterkere visuals en animatie, en
een professionele uitstraling. NineMinds is zijn bedrijf. HQ moet dus niet alleen een leerdashboard zijn, maar ook
de plek waar hij werkt zoals een pentester bij een klant: met een opdrachtbevestiging vooraf, een rapport achteraf,
en beide op naam van NineMinds.

## Beslissing

1. **NineMinds is de afzender.** Een bedrijfsprofiel op `#/hq/bedrijf` (bedrijfsnaam, onderdeel, naam, functie,
   contact, KvK, plaats) vult het voorblad van elk document. Standaard staat er NineMinds · Security.
2. **Twee documenten in huisstijl, afdrukbaar als pdf:**
   - `#/hq/rapport/<id>`: rapport penetratietest met voorblad (Vertrouwelijk), managementsamenvatting met totaalbeeld
     en ernstverdeling, opdracht en scope, aanpak met de checklist per fase, overzicht met netwerkkaart, risico per
     host en bevindingentabel, de bevindingen zelf, en een bijlage met de hosts. De Markdown-export blijft bestaan.
   - `#/hq/roe/<id>`: opdrachtbevestiging en vrijwaring (partijen, doel, scope, testvenster, spelregels, vrijwaring
     met verwijzing naar art. 138ab Sr, ondertekening). Met een zichtbare waarschuwing dat het een sjabloon is en geen
     juridisch advies.
3. **De werkplek krijgt een opdrachtblok** (opdrachtgever, soort test, testvenster, bron-IP, contact, incidentnummer),
   een **live netwerkkaart** (operator, /24-segmenten, hosts met hun ernstigste bevinding), een **risicoraster** per
   host en ernst, en een **ernstbalk**. Een nmap-scan importeert direct als hosts.
4. **Vier nieuwe tools** in `assets/js/hq-pro.js`, ook in de Gereedschapskist:
   - `nmapparse`: normale, grepbare of XML-uitvoer lezen, met volgende stappen per dienst en import in de werkplek;
   - `attackpath`: AD-relaties als graaf, kortste pad (breedte-eerst), knelpunten, en relaties verbreken om te zien
     wat de verdediger wint;
   - `pwaudit`: statistiek over gekraakte wachtwoorden uit een audit (lengte, basiswoorden, maskers) met beleidsadvies;
   - `httpraw`: ruw verzoek naar curl, Python of fetch, met geheimen weggelakt voor een rapport.
5. **Het dashboard is een ops-console:** een getypte statusregel op het donkere scherm, een briefing van vandaag
   (regels die op je eigen stand letten: scope zonder opdracht, open kritieke bevindingen, herhalingen, tempo,
   zwakste domein), tellers die oplopen, en het gereedschap in vijf groepen langs de fasen van een test.

## Beweging

ADR-0001 houdt beweging klein. HQ mag meer bewegen, onder drie voorwaarden:

- Beweging betekent "de machine werkt": typen in de console (één keer per sessie), scanverkeer langs de lijnen van de
  netwerkkaart en het aanvalspad, een puls rond de operator, tellers en balken die opbouwen, en blokken die bij het
  scrollen binnenkomen. Geen decoratie zonder betekenis.
- Het scanverkeer en de puls staan alleen op het donkere machinescherm. Op papier staat alles stil.
- Bij `prefers-reduced-motion` staat alles stil en is alles direct zichtbaar; bij afdrukken ook.

## Kleur

Ongewijzigd. Vermiljoen alleen voor kritiek/hoog en "fout", violet alleen voor bewezen/goed. Middel is inkt, laag en
info zijn open. Op het donkere scherm gelden `--screen-fail` en `--screen-proof`. Ernst staat altijd ook als woord of
getal naast de kleur.

## Ethiek

Zoals ADR-0004: geen werkende exploits of payloads. De voorbeelddata (scan, AD-graaf, wachtwoorden, verzoek) is
verzonnen en gaat over `*.nm.lab`. De wachtwoordanalyse rapporteert patronen, nooit wie welk wachtwoord heeft.

## Gevolgen

- `STATE.hq.profile` en opdrachtvelden in `STATE.hq.eng[]`; alles blijft in de browser en gaat mee in de back-up.
- `tools/labtest-hq.js` test ook de documenten, de nmap-import, het aanvalspad en het weglakken.
