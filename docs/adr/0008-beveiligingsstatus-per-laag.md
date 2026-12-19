# ADR-0008: Beveiligingsstatus per laag

- Status: aanvaard
- Datum: 2026-12-19

## Context

De eigenaar wil een klant per laag van de beveiliging (firewall, endpoints, identiteit, data enzovoort) kunnen laten zien hoe het ervoor staat, inclusief de kwetsbaarheden. Zo'n overzicht wordt snel een verkooppraatje ("alles is veilig"). Een pentester kan dat niet beloven: je kunt alleen aantonen wat je op een bepaalde datum hebt getoetst.

## Besluit

- Een pagina per opdracht in Hacker HQ (`#/hq/status/<id>`, code in `assets/js/hq-status.js`), met een klantversie in de huisstijl van het rapport (`#/hq/status/<id>/klant`).
- Een vast model van 12 lagen en 82 maatregelen met verwijzingen naar CIS Controls v8, ISO/IEC 27001:2022 Annex A en NIS2 art. 21.
- **Aantonen, niet beweren.** Elke maatregel begint op "Niet getoetst" en dat telt nooit als goed. "Voldoet" zonder bewijs of datum telt maar half en staat in de klantversie als "Voldoet (bewijs ontbreekt)". Een laag is pas op orde als elke maatregel die van toepassing is aantoonbaar voldoet en er geen kritieke of hoge kwetsbaarheid openstaat. De tekst zegt "aangetoond op <datum>", nooit "veilig", en eindigt met een vaste verantwoording.
- Kwetsbaarheden komen uit de bevindingen van de opdracht en uit een CSV-export van een scanner (Nessus/Tenable, OpenVAS/Greenbone), ontdubbeld per host en naam.
- Momentopnamen leggen het verloop vast voor een hertoets.
- Geheimen worden in de klantversie en de exports gemaskeerd.
- Alles blijft in de browser (localStorage), net als de rest van de werkplek.

## Gevolgen

- De status is streng: één "Deels" maakt een laag oranje. De drempels staan in `scoreAll` in `hq-status.js`.
- De verwijzingen naar CIS en ISO zijn naar beste kennis ingevuld en moeten één keer worden nagelopen voordat ze bij een echte klant worden gebruikt.
- Klantgegevens in localStorage: dezelfde waarschuwing als bij de werkplek; gebruik een eigen, beveiligde machine.
