# DESIGN.md — Cyber Dojo

De dojo draagt de NineMinds-huisstijl ([ADR-0001](docs/adr/0001-de-dojo-draagt-de-nineminds-huisstijl.md)).
De bron is `DESIGN.md` in de NineMinds-repository; dit bestand zegt alleen hoe die stijl op
een leerportaal is toegepast. Tokens, letters en het teken komen uit [`nineminds/`](nineminds/README.md),
de opmaak staat in [`assets/css/style.css`](assets/css/style.css), de iconen in
[`assets/js/icons.js`](assets/js/icons.js).

## Wat de kleuren betekenen

| Kleur | Token | Betekent in de dojo | Nooit voor |
|---|---|---|---|
| Violet | `--nm-verdict-verified` (`--good`) | Een goed antwoord, een gevonden vlag, een voltooide room, een gehaald examen, een verdiende badge | Knoppen, voortgang, categorieën, versiering |
| Vermiljoen | `--nm-verdict-failed` (`--bad`) | Een fout antwoord, iets dat in een lab faalt, een rode vlag in een phishingmail | Waarschuwingen, "moeilijk" |
| Inkt | `--nm-text`, `--nm-interactive` | Al het andere: tekst, primaire knoppen, voortgangsbalken, de actieve taak | — |

Er is geen derde signaalkleur. "Let op" is een callout met dat woord erboven en een rozige
ondergrond (`--nm-surface-tint`); moeilijkheid zijn drie blokjes; een gemiddelde CVSS-score
is inkt met het woord "Medium". Kleur is nooit het enige signaal: goed en fout hebben ook
een vinkje of kruis en een woord.

## Letters

**Archivo** voor alles wat een mens schreef: titels, lesstof, vragen, knoppen.
**Martian Mono** alleen voor wat een machine maakte of telt: XP, levels, tellers ("3/16"),
stempels ("TAAK 2 VAN 7"), vlaggen en antwoorden die je intypt, en alle labuitvoer.

## Vorm

Vierkante hoeken, haarlijnen, geen schaduwen. Een kaart is een rand óf een ondergrond.
Hoofdsecties sluiten af met een harde lijn van 2px in inkt, zoals de werkkaart van NineMinds.

## Bouwstenen

| Onderdeel | Waar | Vorm |
|---|---|---|
| Topbalk | `renderTopbar` | Teken (beweegt alleen bij een goed antwoord), "Cyber Dojo", Leerpaden · Oefenen · Gereedschap, zoeken (`/`), thema, level en XP |
| Ga verder | `renderHome` | Eén blok met de volgende room, zijn voortgang en één knop; eronder de vier tellers |
| Leerpaden | `renderHome`, `renderPath` | Een genummerde lijst met een getekend teken per pad; een pad opent zijn rooms op een lijn met een knooppunt per room (leeg, half, violet = af) |
| Room | `renderRoom` | Kop met stempel, doelen met vinkjes, links de taken als lijn (op een telefoon genummerde vakjes die meelopen), rechts de tekst op leesbreedte |
| Vraag | `renderQuestion` | Een open plek: gestippeld op een verzonken ondergrond, rand doorgetrokken bij focus, een bewezen blok als het goed is |
| Hints | `renderQuestion` | Lagen die open blijven staan, genummerd in Martian Mono; de prijs in XP staat op de knop, in inkt |
| Boss-vraag | `renderQuestion` | Dezelfde open plek met een doorgetrokken rand van 2px in inkt; violet pas als hij bewezen is |
| Triomfregel | `triumph` | Eén regel op het donkere scherm die een machine typt (`> VLAG GEACCEPTEERD`) met de XP die optelt; violet, want bewezen |
| Rang | `rankBlock` | Een regel met het woord van de rang en wat de volgende vraagt; inkt, geen kleur per rang |
| Zwakke plekken | `weakTable` | Een tabel met haarlijnen; het aandeel fouten is een getal in Martian Mono, niet vermiljoen (het is een overzicht, geen oordeel) |
| Dagpuzzel | `renderPuzzle` | De opgave op het donkere scherm, het antwoord als open plek |
| Resultaatkaart | `renderCard` | Een kaart met een rand van 2px in inkt en het teken in violet; drukt af zonder balk en voet |
| Incidentconsole | `game.js` | Een HUD met klok, schade en doelen in drie vakken, daaronder het donkere scherm. Een melding is vet, een gevolg vermiljoen met het woord "Gevolg", een gehaald doel en de gewonnen nabespreking violet |
| Lab | `labs.js` | Een raam met een kopregel `LAB`; machine-uitvoer is een donker scherm in beide thema's |
| Room af | `renderRoomDone` | Het bewezen blok met het NineMinds-teken in violet |
| Hacker HQ | `hq.js` | Kop met een rangblok in een rand; skill-radar in inkt met een vlak in de verzonken ondergrond (een domein op 100% krijgt een violette stip); mijlpalen op een lijn met knooppunten zoals een leerpad; een activiteitenkaart in grijstinten van inkt, geen kleur |
| HQ-gereedschap | `hacker-labs.js` | Labs met kopregel `LAB`; commando's op het donkere scherm; "goed"/"in scope" violet met vinkje, "mist"/"buiten scope" vermiljoen met kruis, "zwak" inkt |
| HQ-werkplek | `hq-pro.js` | Ops-console en netwerkkaart op het donkere scherm; ernst als balk en raster: kritiek/hoog vermiljoen, middel inkt, laag en info open, altijd met getal |
| Documenten | `hq-pro.js` | Rapport en opdrachtbevestiging als vel papier: voorblad met het teken en *Vertrouwelijk* in vermiljoen, genummerde secties onder een inktlijn; afdrukbaar, het voorblad op een eigen pagina |
| AI-mentor | `hq-mentor.js` | Het antwoord als vel papier met een inktlijn erboven; de status op een machineregel met knipperende cursor; klaar violet, fout of weigering vermiljoen; `[aanvullen: ...]` onderstreept met een stippellijn, niet in kleur |
| Voet | `renderFooter` | *Een product van* met het woordmerk, en de regel over ethiek |

## Beweging

Alleen wat iets zegt: het teken bij een goed antwoord, een fout antwoord dat even schudt, een
melding die binnenschuift, en de triomfregel die zichzelf typt bij een vlag of een boss-vraag. Alles staat stil bij `prefers-reduced-motion`.

Hacker HQ mag meer bewegen, maar alleen als "de machine werkt" (ADR-0006): de console typt één keer per
sessie, scanverkeer loopt over de lijnen van de netwerkkaart en het aanvalspad, tellers en balken bouwen op, en
blokken komen binnen bij het scrollen. Ook dat staat stil bij minder beweging en bij afdrukken.

## Telefoon

Op 390px breed scrolt geen enkele pagina horizontaal (alle rooms en pagina's gecontroleerd);
brede tabellen en logregels scrollen binnen hun eigen vak. Invoervelden zijn 16px, zodat iOS
niet inzoomt. Knoppen en antwoordopties zijn minstens 44px hoog; chips in labs 32px.
