/* Room: Threat modeling voor pentesters en ontwikkelteams (leerpad Ethical hacker) */
CS.registerRoom({
  id: 'eh-threat-modeling',
  path: 'ethical-hacker',
  order: 16,
  title: 'Threat modeling: eerst tekenen, dan testen',
  difficulty: 'Gemiddeld',
  level: 'Gevorderd',
  checked: '2026-12-17',
  minutes: 100,
  summary: 'Een goede tester begint niet met een scanner, maar met een tekening. Je modelleert stap voor stap een fictief zorgportaal: dataflowdiagram en vertrouwensgrenzen, STRIDE per element, een aanvalsboom, PASTA en LINDDUN, risico wegen, en van elke dreiging een testcase en een maatregel maken.',
  objectives: [
    'Uitleggen waarom threat modeling vóór een pentest en vóór het bouwen meer oplevert dan erna, aan de hand van de vier vragen van het Threat Modeling Manifesto',
    'Een dataflowdiagram (DFD) lezen en tekenen met externe entiteiten, processen, datastores, dataflows en vertrouwensgrenzen',
    'Met STRIDE per element dreigingen vinden en elke categorie koppelen aan het beveiligingsdoel dat wordt geschonden',
    'Een aanvalsboom opbouwen met EN- en OF-takken en bepalen welke maatregel de meeste paden afsluit',
    'PASTA en LINDDUN plaatsen, risico wegen met kans maal impact en uitleggen waarom DREAD als methode in onbruik raakte',
    'Van een dreiging een testcase en een maatregel maken, en hulpmiddelen als OWASP Threat Dragon en de Microsoft Threat Modeling Tool inzetten',
  ],
  tasks: [
    {
      title: 'Taak 1 — Waarom threat modeling vóór de test',
      tryFirst: true,
      intro: `<p>Huisartsenzorg Polderveld (fictief) bouwt een patiëntenportaal op <code>portaal.polderzorg.nm.lab</code>.
        Over zes weken staat een pentest gepland. De productowner vraagt of je "alvast even wilt meedenken". Doorloop
        de kick-off in het lab en kies telkens wat het meeste oplevert.</p>`,
      content: `
        <p>Een architect die een brug ontwerpt, rekent eerst uit welke krachten erop komen en bouwt dan. Hij laat de brug
        niet eerst bouwen om daarna met vrachtwagens te testen waar hij doorbuigt. <strong>Threat modeling</strong>
        (dreigingsmodellering) is dat rekenwerk voor software: je bekijkt het ontwerp en vraagt je systematisch af wat er
        mis kan gaan, voordat er een regel code of een testuur is besteed.</p>

        <h3>De vier vragen</h3>
        <p>Het <strong>Threat Modeling Manifesto</strong> (2020, opgesteld door onder anderen Adam Shostack en
        Avi Douglen) vat elke methode samen in vier vragen:</p>
        <ol>
          <li><strong>Waar werken we aan?</strong> Een model van het systeem: meestal een dataflowdiagram.</li>
          <li><strong>Wat kan er misgaan?</strong> Dreigingen vinden, bijvoorbeeld met STRIDE of een aanvalsboom.</li>
          <li><strong>Wat gaan we eraan doen?</strong> Per dreiging een besluit: oplossen, beperken, overdragen of bewust accepteren.</li>
          <li><strong>Hebben we het goed genoeg gedaan?</strong> Terugkijken: klopt het model nog, zijn de maatregelen getest?</li>
        </ol>
        <p>Het manifest noemt ook waarden, in de vorm "dit boven dat": een cultuur van ontwerpfouten vinden en oplossen
        boven het afvinken van eisen; mensen en samenwerking boven processen en tools; een reis van begrip boven een
        momentopname; threat modeling <em>doen</em> boven erover praten; en voortdurend bijwerken boven één keer opleveren.</p>

        <h3>Waarom vóór de test</h3>
        <ul>
          <li><strong>Goedkoper</strong>: een ontwerpfout (bijvoorbeeld "de dossier-API controleert niet van wie een dossier
          is") los je op een whiteboard in tien minuten op. Na livegang kost dezelfde fout een herbouw, een melding bij de
          Autoriteit Persoonsgegevens en misschien een datalek.</li>
          <li><strong>Betere pentest</strong>: het model vertelt de tester waar de waardevolle data staat, welke grenzen
          worden overgestoken en welke aannames het team doet. De tester besteedt zijn uren dan aan de plekken die ertoe
          doen, in plaats van aan een brede scan.</li>
          <li><strong>Dingen die een scanner niet ziet</strong>: ontbrekende autorisatie, een helpdesk die telefoonnummers
          wijzigt na één belletje, een testomgeving met echte patiëntgegevens. Dat zijn ontwerp- en procesfouten, geen
          kwetsbare softwareversies.</li>
        </ul>

        <h3>Wie doet het?</h3>
        <p>Threat modeling is teamwerk: ontwikkelaars kennen het systeem, de productowner kent het belang van de data,
        beheer kent de omgeving en de security-specialist kent de aanvalspatronen. Als pentester ben je vaak gast in zo'n
        sessie, of je maakt zelf een licht model aan het begin van een opdracht om je testplan op te baseren. Dat model
        hoort dan ook in je rapport: het laat zien wat je wel en niet hebt bekeken.</p>

        <div class="callout info"><strong>Ethiek en scope:</strong> een threat model is een denkoefening op papier, maar
        de testcases die eruit komen voer je alleen uit binnen een getekende opdracht, op de afgesproken systemen en in
        de afgesproken periode. Zonder toestemming is binnendringen in een geautomatiseerd werk strafbaar
        (art. 138ab Sr), ook als je "alleen even wilde checken of het model klopte".</div>
      `,
      lab: {
        type: 'scenario',
        title: 'De kick-off met het portaalteam',
        scenario: 'Je bent security-consultant bij een fictief testbureau. Het team van Huisartsenzorg Polderveld bouwt een patiëntenportaal waar patiënten afspraken maken, hun dossier inzien en labuitslagen ontvangen. De pentest staat over zes weken gepland.',
        pass: 4,
        flag: 'NM{eerst_tekenen_dan_testen}',
        steps: [
          { situation: 'De productowner zegt: "We hebben toch al een pentest gepland, is threat modeling dan nog nodig?"', choices: [
            { label: 'Ja: het model vindt ontwerpfouten nu, als ze goedkoop zijn, en maakt de pentest straks gerichter', good: true, feedback: 'Goed. Threat modeling en pentesten vullen elkaar aan; het een stuurt het ander.' },
            { label: 'Nee, een pentest vindt alles wat een model ook zou vinden', good: false, feedback: 'Fout. Een pentest is een momentopname van wat gebouwd is; procesfouten en ontbrekende eisen vindt hij vaak niet, en herstellen is dan duurder.' },
            { label: 'Alleen als de wet het verplicht', good: false, feedback: 'Fout. Dat is precies de "afvinkcultuur" waar het manifest voor waarschuwt.' },
          ] },
          { situation: 'Wie nodig je uit voor de eerste sessie van twee uur?', choices: [
            { label: 'Een ontwikkelaar, de architect, de productowner, iemand van beheer en jijzelf', good: true, feedback: 'Goed. Kennis van het systeem, de data en de omgeving zit bij verschillende mensen.' },
            { label: 'Alleen jijzelf, dan gaat het sneller', good: false, feedback: 'Fout. Zonder het team mis je hoe het systeem echt werkt en draagt niemand de maatregelen.' },
            { label: 'Alleen de CISO, want die beslist', good: false, feedback: 'Fout. De CISO beslist over risico, maar kent de dataflows niet in detail.' },
          ] },
          { situation: 'Waar begin je in de sessie mee?', choices: [
            { label: 'Samen een dataflowdiagram tekenen: wie praat met wat, waar staat de data, waar liggen de grenzen', good: true, feedback: 'Goed. Vraag 1: waar werken we aan? Zonder model is "wat kan er misgaan" gokken.' },
            { label: 'Een kwetsbaarheidsscan op de testomgeving draaien', good: false, feedback: 'Fout. Dat is testen, geen modelleren, en zonder getekende opdracht mag je dat niet eens.' },
            { label: 'De OWASP Top 10 voorlezen', good: false, feedback: 'Niet ideaal. Een lijst helpt bij vraag 2, maar eerst moet je weten wat je bouwt.' },
          ] },
          { situation: 'Het team vindt twintig dreigingen. De architect wil ze "allemaal oplossen voor livegang".', choices: [
            { label: 'Per dreiging een besluit nemen (oplossen, beperken, overdragen, accepteren) op basis van risico, en dat vastleggen met een eigenaar', good: true, feedback: 'Goed. Vraag 3 gaat over besluiten, niet over alles oplossen. Een bewust geaccepteerd risico is een geldig besluit.' },
            { label: 'Alleen de dreigingen oplossen die de pentester straks vindt', good: false, feedback: 'Fout. Dan gebruik je het model niet en laat je het toeval beslissen.' },
            { label: 'Alles op "geaccepteerd" zetten, dan kan het project door', good: false, feedback: 'Fout. Accepteren zonder afweging en zonder verantwoordelijke is geen besluit.' },
          ] },
          { situation: 'Drie maanden na livegang komt er een koppeling met een externe app voor thuismetingen bij.', choices: [
            { label: 'Het bestaande model bijwerken: nieuwe externe entiteit, nieuwe dataflow over een vertrouwensgrens, en daarvoor STRIDE opnieuw doorlopen', good: true, feedback: 'Goed. Het model is een levend document; elke grote wijziging is een aanleiding om vraag 4 te stellen.' },
            { label: 'Niets doen, het model is al af', good: false, feedback: 'Fout. "Continuous refinement over a single delivery": een model dat niet meegroeit, beschrijft een systeem dat niet meer bestaat.' },
            { label: 'Een volledig nieuw model vanaf nul maken', good: false, feedback: 'Niet nodig. Bijwerken is sneller en behoudt de besluiten die al genomen zijn.' },
          ] },
        ],
      },
      questions: [
        { q: 'Welke vlag geeft het lab als je minstens vier van de vijf keuzes goed hebt?', answer: ['NM{eerst_tekenen_dan_testen}'], encoded: true,
          hints: ['Speel de kick-off in het lab tot het einde.', 'Kies steeds de optie die samenwerking, een model en bewuste besluiten combineert.'],
          explain: 'De vlag verschijnt als je de vier vragen van het manifest in de goede volgorde toepast.' },
        { q: 'Wat is de eerste van de vier vragen uit het Threat Modeling Manifesto?', options: [
            'Wat kan er misgaan?', 'Waar werken we aan?', 'Wat gaan we eraan doen?', 'Hebben we het goed genoeg gedaan?'],
          answer: 1,
          wrong: { 0: 'Dat is vraag 2. Zonder model weet je niet waar het mis kan gaan.', 2: 'Dat is vraag 3.', 3: 'Dat is vraag 4, de terugblik.' },
          explain: 'Eerst het model (waar werken we aan?), dan de dreigingen, dan de maatregelen, dan de terugblik.' },
        { q: 'Welke fout vindt threat modeling typisch wel en een geautomatiseerde kwetsbaarheidsscan typisch niet?', options: [
            'Een verouderde webserverversie met een bekende CVE',
            'Een verlopen TLS-certificaat',
            'Een helpdesk die na één telefoontje het telefoonnummer voor de sms-code van een patiënt wijzigt',
            'Een open poort 3389 op internet'],
          answer: 2,
          wrong: { 0: 'Versies en CVE\'s vindt een scanner juist goed.', 1: 'Certificaten controleert een scanner automatisch.', 3: 'Open poorten vindt een poortscan.' },
          why: 'De duurste incidenten in de zorg begonnen vaak bij een proces of een ontbrekende controle, niet bij een verouderde versie.',
          explain: 'Een procesfout in de helpdesk zit in het ontwerp van de dienst. Die vind je door de dataflows en de mensen erin te modelleren.' },
      ],
    },
    {
      title: 'Taak 2 — Het dataflowdiagram en de vertrouwensgrenzen',
      content: `
        <p>Een <strong>dataflowdiagram</strong> (DFD) is de plattegrond van je systeem. Het laat niet zien hoe de code
        eruitziet, maar welke gegevens van waar naar waar gaan. Er zijn maar vijf bouwstenen:</p>
        <table>
          <thead><tr><th>Element</th><th>Vorm</th><th>Wat het is</th><th>Voorbeeld in het portaal</th></tr></thead>
          <tbody>
            <tr><td><strong>Externe entiteit</strong></td><td>Rechthoek</td><td>Iets buiten jouw controle dat met het systeem praat</td><td>Patiënt, huisarts, laboratorium</td></tr>
            <tr><td><strong>Proces</strong></td><td>Cirkel of afgeronde rechthoek</td><td>Code die gegevens bewerkt</td><td>Webfrontend, dossierservice</td></tr>
            <tr><td><strong>Datastore</strong></td><td>Twee evenwijdige lijnen</td><td>Plek waar gegevens blijven staan</td><td>Dossierdatabase, auditlog</td></tr>
            <tr><td><strong>Dataflow</strong></td><td>Pijl</td><td>Gegevens die bewegen, met protocol</td><td>HTTPS-verzoek, FHIR-bericht</td></tr>
            <tr><td><strong>Vertrouwensgrens</strong></td><td>Stippellijn</td><td>Plek waar het vertrouwensniveau verandert</td><td>Internet naar DMZ, DMZ naar intern</td></tr>
          </tbody>
        </table>

        <figure class="diagram">
          <svg viewBox="0 0 760 330" role="img" aria-label="Dataflowdiagram van het patiëntenportaal">
            <rect x="10" y="40" width="110" height="40" fill="none" stroke="currentColor"/>
            <text x="65" y="65" fill="currentColor" font-size="13" text-anchor="middle">Patiënt</text>
            <rect x="10" y="240" width="110" height="40" fill="none" stroke="currentColor"/>
            <text x="65" y="265" fill="currentColor" font-size="13" text-anchor="middle">Huisarts</text>
            <rect x="10" y="140" width="110" height="40" fill="none" stroke="currentColor"/>
            <text x="65" y="165" fill="currentColor" font-size="13" text-anchor="middle">Inlogdienst</text>
            <line x1="150" y1="10" x2="150" y2="320" stroke="var(--accent)" stroke-dasharray="6 4"/>
            <text x="155" y="22" fill="currentColor" font-size="13">grens 1: internet | DMZ</text>
            <ellipse cx="235" cy="60" rx="70" ry="24" fill="none" stroke="currentColor"/>
            <text x="235" y="65" fill="currentColor" font-size="13" text-anchor="middle">Webfrontend</text>
            <ellipse cx="235" cy="260" rx="70" ry="24" fill="none" stroke="currentColor"/>
            <text x="235" y="265" fill="currentColor" font-size="13" text-anchor="middle">Medewerkerportaal</text>
            <line x1="320" y1="10" x2="320" y2="320" stroke="var(--accent)" stroke-dasharray="6 4"/>
            <text x="325" y="22" fill="currentColor" font-size="13">grens 2: DMZ | intern</text>
            <ellipse cx="400" cy="160" rx="62" ry="24" fill="none" stroke="currentColor"/>
            <text x="400" y="165" fill="currentColor" font-size="13" text-anchor="middle">API-gateway</text>
            <ellipse cx="545" cy="70" rx="68" ry="24" fill="none" stroke="currentColor"/>
            <text x="545" y="75" fill="currentColor" font-size="13" text-anchor="middle">Dossierservice</text>
            <ellipse cx="545" cy="250" rx="72" ry="24" fill="none" stroke="currentColor"/>
            <text x="545" y="255" fill="currentColor" font-size="13" text-anchor="middle">Afsprakenservice</text>
            <line x1="635" y1="10" x2="635" y2="320" stroke="var(--accent)" stroke-dasharray="6 4"/>
            <text x="640" y="22" fill="currentColor" font-size="13">grens 3: data</text>
            <line x1="650" y1="55" x2="750" y2="55" stroke="currentColor"/><line x1="650" y1="85" x2="750" y2="85" stroke="currentColor"/>
            <text x="700" y="75" fill="currentColor" font-size="13" text-anchor="middle">Dossier-DB</text>
            <line x1="650" y1="235" x2="750" y2="235" stroke="currentColor"/><line x1="650" y1="265" x2="750" y2="265" stroke="currentColor"/>
            <text x="700" y="255" fill="currentColor" font-size="13" text-anchor="middle">Afspraken-DB</text>
            <rect x="480" y="140" width="130" height="40" fill="none" stroke="currentColor"/>
            <text x="545" y="165" fill="currentColor" font-size="13" text-anchor="middle">Lab Westkust</text>
            <line x1="120" y1="60" x2="165" y2="60" stroke="currentColor"/>
            <line x1="120" y1="260" x2="165" y2="260" stroke="currentColor"/>
            <line x1="120" y1="160" x2="175" y2="80" stroke="var(--muted)"/>
            <line x1="300" y1="70" x2="345" y2="150" stroke="currentColor"/>
            <line x1="300" y1="250" x2="345" y2="170" stroke="currentColor"/>
            <line x1="455" y1="150" x2="485" y2="85" stroke="currentColor"/>
            <line x1="455" y1="170" x2="485" y2="240" stroke="currentColor"/>
            <line x1="545" y1="140" x2="545" y2="94" stroke="var(--muted)"/>
            <line x1="613" y1="70" x2="650" y2="70" stroke="currentColor"/>
            <line x1="617" y1="250" x2="650" y2="250" stroke="currentColor"/>
          </svg>
          <figcaption>Vereenvoudigd DFD van portaal.polderzorg.nm.lab. Stippellijnen zijn vertrouwensgrenzen. Het lab levert labuitslagen direct aan de dossierservice.</figcaption>
        </figure>

        <h3>Vertrouwensgrenzen: daar zit de actie</h3>
        <p>Een <strong>vertrouwensgrens</strong> (trust boundary) is elke plek waar gegevens van een minder vertrouwde naar
        een meer vertrouwde zone gaan, of andersom: internet naar je webserver, een gebruiker naar een beheerfunctie, je
        netwerk naar een externe partij. Bijna elke kwetsbaarheid zit op of vlak achter zo'n grens, omdat daar invoer
        binnenkomt die je niet zelf hebt gemaakt. Als tester markeer je dus eerst alle dataflows die een grens kruisen.</p>
        <table>
          <thead><tr><th>Dataflow</th><th>Van</th><th>Naar</th><th>Welke grens</th></tr></thead>
          <tbody>
            <tr><td>F1 Inloggen (HTTPS)</td><td>Patiënt</td><td>Webfrontend</td><td>1</td></tr>
            <tr><td>F2 Dossier opvragen (REST)</td><td>Webfrontend</td><td>API-gateway</td><td>2</td></tr>
            <tr><td>F3 Dossier lezen (SQL)</td><td>Dossierservice</td><td>Dossier-DB</td><td>3</td></tr>
            <tr><td>F4 Labuitslag (FHIR via HTTPS)</td><td>Lab Westkust</td><td>Dossierservice</td><td>externe partij binnen het interne net (eigen grens)</td></tr>
            <tr><td>F5 Afspraak-sms</td><td>Afsprakenservice</td><td>Sms-leverancier</td><td>naar buiten (niet getekend)</td></tr>
          </tbody>
        </table>
        <p>Valt je iets op bij F4? Een externe partij die rechtstreeks met een interne service praat, zonder de gateway, is
        een klassieke vondst in een DFD. De vraag aan het team is dan: hoe weet de dossierservice dat een bericht echt van
        het lab komt, en wat gebeurt er als het lab zelf wordt gehackt? Zo levert tekenen al vragen op voordat je iets test.</p>

        <h3>Tips voor een bruikbaar DFD</h3>
        <ul>
          <li>Begin op hoog niveau (niveau 0: het hele systeem als één proces) en zoom pas in waar het spannend wordt.</li>
          <li>Zet op elke pijl het protocol en wat er overgaat (wachtwoord, sessietoken, dossier, BSN).</li>
          <li>Vergeet de minder zichtbare stromen niet: back-ups, logging, beheer, monitoring, de testomgeving.</li>
          <li>Een DFD is nooit af. Laat het team zeggen wat er niet klopt; dat gesprek is de helft van de waarde.</li>
        </ul>
        <p>Sorteer in het lab de zestien onderdelen van het portaal in de vier soorten DFD-elementen.</p>
      `,
      lab: {
        type: 'connections',
        prompt: 'Sorteer de onderdelen van het patiëntenportaal in de vier soorten DFD-elementen.',
        flag: 'NM{grenzen_eerst_markeren}',
        groups: [
          { name: 'Externe entiteit', items: ['Patiënt', 'Huisarts', 'Laboratorium Westkust', 'Landelijke inlogdienst'] },
          { name: 'Proces', items: ['Webfrontend', 'API-gateway', 'Dossierservice', 'Afsprakenservice'] },
          { name: 'Datastore', items: ['Dossierdatabase', 'Afsprakendatabase', 'Auditlog', 'Uploadopslag'] },
          { name: 'Dataflow', items: ['HTTPS-inlogverzoek', 'FHIR-bericht met labuitslag', 'SQL-query naar dossiers', 'Sms met afspraakcode'] },
        ],
      },
      questions: [
        { q: 'Welke vlag geeft het lab als je alle vier de groepen hebt gevonden?', answer: ['NM{grenzen_eerst_markeren}'], encoded: true,
          hints: ['Een externe entiteit is iets waar het team geen controle over heeft.', 'Alles wat gegevens bewaart is een datastore, ook een log of een bestandsopslag.'],
          explain: 'Patiënt, huisarts, lab en inlogdienst zijn extern; de services zijn processen; databases, log en opslag zijn datastores; de rest zijn stromen.' },
        { q: 'Hoeveel vertrouwensgrenzen in de tekening kruist dataflow F2 (webfrontend naar API-gateway)?', answer: ['1', 'een', 'één'],
          hints: ['Kijk in de tabel met dataflows.', 'De webfrontend staat in de DMZ, de gateway intern.'],
          wrong: { '2': 'Je telt ook grens 1 mee, maar die ligt tussen de patiënt en de webfrontend.', '0': 'De DMZ en het interne net zijn twee zones; daartussen ligt grens 2.' },
          explain: 'F2 kruist alleen grens 2: van de DMZ naar het interne net.' },
        { q: 'Waarom is dataflow F4 (lab rechtstreeks naar de dossierservice) een interessante vondst?', options: [
            'Omdat FHIR een verouderd protocol is',
            'Omdat een externe partij zonder tussenkomst van de gateway bij een interne service komt, zodat authenticatie en controle van die berichten de enige verdediging zijn',
            'Omdat labuitslagen geen persoonsgegevens zijn',
            'Het is geen vondst: alles wat intern is, is veilig'],
          answer: 1,
          wrong: { 0: 'FHIR is een moderne standaard (HL7) voor zorgdata. Het protocol is niet het probleem, de route wel.', 2: 'Labuitslagen zijn gezondheidsgegevens: een bijzondere categorie onder de AVG.', 3: 'Het idee dat intern veilig is, is precies wat aanvallers misbruiken. Zie zero trust.' },
          why: 'Leveranciers en koppelingen zijn een veelgebruikte ingang (supply chain). In een DFD zie je ze direct als een pijl die een grens kruist.',
          explain: 'Een externe pijl die een grens overslaat, verdient eigen maatregelen: wederzijdse TLS, een handtekening op het bericht en validatie van de inhoud.' },
      ],
    },
    {
      title: 'Taak 3 — STRIDE per element',
      tryFirst: true,
      intro: `<p>Het DFD staat. Nu vraag 2: wat kan er misgaan? Het team noemt zes dreigingen voor het portaal. Bepaal in
        het lab bij elke dreiging de STRIDE-categorie. Twijfel je? Vraag je af welk beveiligingsdoel wordt geschonden.</p>`,
      content: `
        <p><strong>STRIDE</strong> werd eind jaren negentig bij Microsoft bedacht door Loren Kohnfelder en Praerit Garg.
        Het is een geheugensteun: zes soorten dingen die mis kunnen gaan, elk het spiegelbeeld van een beveiligingsdoel.</p>
        <table>
          <thead><tr><th>Letter</th><th>Dreiging</th><th>Schendt</th><th>Voorbeeld in het portaal</th></tr></thead>
          <tbody>
            <tr><td><strong>S</strong></td><td>Spoofing (zich voordoen als)</td><td>Authenticatie</td><td>Inloggen als een andere patiënt</td></tr>
            <tr><td><strong>T</strong></td><td>Tampering (knoeien)</td><td>Integriteit</td><td>Een labuitslag onderweg aanpassen</td></tr>
            <tr><td><strong>R</strong></td><td>Repudiation (ontkennen)</td><td>Onweerlegbaarheid</td><td>"Ik heb dat dossier niet gewijzigd" en er is geen spoor</td></tr>
            <tr><td><strong>I</strong></td><td>Information disclosure (lekken)</td><td>Vertrouwelijkheid</td><td>Een foutmelding met interne tabelnamen</td></tr>
            <tr><td><strong>D</strong></td><td>Denial of service (onbeschikbaar maken)</td><td>Beschikbaarheid</td><td>Een upload van 2 GB legt de service plat</td></tr>
            <tr><td><strong>E</strong></td><td>Elevation of privilege (rechten verhogen)</td><td>Autorisatie</td><td>Een patiënt bereikt een beheerfunctie</td></tr>
          </tbody>
        </table>

        <h3>STRIDE per element</h3>
        <p>Je kunt bij elk element alle zes de letters proberen, maar niet elke letter past bij elk element. Een datastore
        kan zich niet "voordoen als" iemand; een externe entiteit kun je niet platleggen binnen je eigen ontwerp. De variant
        <strong>STRIDE-per-element</strong> zegt welke letters je minimaal nagaat:</p>
        <table>
          <thead><tr><th>Element</th><th>S</th><th>T</th><th>R</th><th>I</th><th>D</th><th>E</th></tr></thead>
          <tbody>
            <tr><td>Externe entiteit</td><td>x</td><td></td><td>x</td><td></td><td></td><td></td></tr>
            <tr><td>Proces</td><td>x</td><td>x</td><td>x</td><td>x</td><td>x</td><td>x</td></tr>
            <tr><td>Datastore</td><td></td><td>x</td><td>(x, als het een log is)</td><td>x</td><td>x</td><td></td></tr>
            <tr><td>Dataflow</td><td></td><td>x</td><td></td><td>x</td><td>x</td><td></td></tr>
          </tbody>
        </table>
        <p>Zo maak je van een DFD met twintig elementen een gestructureerde lijst vragen. Bij de auditlog vraag je
        bijvoorbeeld: kan iemand hem aanpassen (T), kan iemand hem lezen die dat niet mag (I), kan hij vollopen zodat
        nieuwe regels verdwijnen (D), en kan iemand ontkennen dat hij iets deed omdat de log niet volledig is (R)?</p>

        <h3>Valkuilen</h3>
        <ul>
          <li><strong>Discussie over de letter</strong>: of iets T of E is, maakt minder uit dan dat je de dreiging vindt.
          STRIDE is een zoeklamp, geen indeling voor het rapport.</li>
          <li><strong>Alleen techniek</strong>: spoofing via de helpdesk is net zo goed spoofing als een vervalst token.</li>
          <li><strong>Geen context</strong>: een dreiging zonder element ("SQL-injectie") is geen dreiging in het model.
          Schrijf "de dossierservice bouwt de SQL-query naar Dossier-DB met invoer van de patiënt".</li>
        </ul>
        <p>Voor wie het speels wil oefenen bestaat het kaartspel <em>Elevation of Privilege</em> van Microsoft, dat per
        STRIDE-letter kaarten met dreigingen heeft. Teams spelen het tijdens een modelsessie.</p>
      `,
      lab: {
        type: 'scenario',
        title: 'Zes dreigingen, zes letters',
        scenario: 'Het team van het patiëntenportaal heeft zes dreigingen opgeschreven. Kies bij elke dreiging de STRIDE-categorie die het best past.',
        pass: 5,
        flag: 'NM{stride_per_element}',
        steps: [
          { situation: 'Een aanvaller belt de helpdesk, noemt naam en geboortedatum van een patiënt en laat het mobiele nummer voor de sms-code wijzigen.', choices: [
            { label: 'S — Spoofing', good: true, feedback: 'Goed. De aanvaller doet zich voor als de patiënt; de zwakke identiteitscheck is de authenticatiefout.' },
            { label: 'E — Elevation of privilege', good: false, feedback: 'Niet de beste keuze. De aanvaller krijgt geen hogere rechten in het systeem, hij wordt iemand anders.' },
            { label: 'I — Information disclosure', good: false, feedback: 'Lekken volgt misschien later; de kern is dat hij zich als een ander voordoet.' },
          ] },
          { situation: 'Labuitslagen komen via de koppeling binnen zonder handtekening op het bericht. Iemand op het pad kan een waarde aanpassen.', choices: [
            { label: 'T — Tampering', good: true, feedback: 'Goed. De integriteit van de uitslag is niet gegarandeerd.' },
            { label: 'R — Repudiation', good: false, feedback: 'Fout. Het gaat niet om ontkennen, maar om wijzigen.' },
            { label: 'D — Denial of service', good: false, feedback: 'Fout. De uitslag komt aan, alleen met de verkeerde waarde.' },
          ] },
          { situation: 'In het medewerkerportaal gebruiken drie baliemedewerkers samen het account balie01. Er is een onterechte wijziging in een dossier en niemand weet wie het deed.', choices: [
            { label: 'R — Repudiation', good: true, feedback: 'Goed. Met een gedeeld account is niet aan te tonen wie wat deed; iedereen kan het ontkennen.' },
            { label: 'S — Spoofing', good: false, feedback: 'Bijna. Een gedeeld account helpt spoofing, maar het probleem in deze situatie is dat niemand verantwoordelijk te maken is.' },
            { label: 'T — Tampering', good: false, feedback: 'De wijziging is tampering, maar de dreiging die hier beschreven wordt, is het ontbreken van een spoor.' },
          ] },
          { situation: 'Bij een fout in de dossierservice toont de webfrontend een stacktrace met de databasenaam, de tabel patient_dossier en de versie van het framework.', choices: [
            { label: 'I — Information disclosure', good: true, feedback: 'Goed. Interne informatie lekt naar buiten en helpt een aanvaller bij de volgende stap.' },
            { label: 'T — Tampering', good: false, feedback: 'Fout. Er wordt niets gewijzigd.' },
            { label: 'E — Elevation of privilege', good: false, feedback: 'Fout. Niemand krijgt meer rechten door een foutmelding.' },
          ] },
          { situation: 'De afsprakenservice heeft geen limiet op het aantal afspraakverzoeken per account. Een script kan alle tijdsloten van een week bezetten.', choices: [
            { label: 'D — Denial of service', good: true, feedback: 'Goed. Echte patiënten kunnen geen afspraak meer maken: de dienst is voor hen niet beschikbaar.' },
            { label: 'S — Spoofing', good: false, feedback: 'Fout. Het script gebruikt een gewoon, eigen account.' },
            { label: 'I — Information disclosure', good: false, feedback: 'Fout. Er lekt niets; de beschikbaarheid lijdt.' },
          ] },
          { situation: 'De API-gateway stuurt /api/beheer/gebruikers door zonder te controleren of de aanvrager de rol beheerder heeft. Een ingelogde patiënt kan zo accounts aanmaken.', choices: [
            { label: 'E — Elevation of privilege', good: true, feedback: 'Goed. Een gewone gebruiker voert een beheerfunctie uit: de autorisatie ontbreekt.' },
            { label: 'S — Spoofing', good: false, feedback: 'Fout. De patiënt logt in als zichzelf; hij krijgt alleen meer rechten dan hij hoort te hebben.' },
            { label: 'R — Repudiation', good: false, feedback: 'Fout. Het gaat niet om ontkennen.' },
          ] },
        ],
      },
      questions: [
        { q: 'Welke vlag geeft het lab bij minstens vijf goede keuzes?', answer: ['NM{stride_per_element}'], encoded: true,
          hints: ['Vraag je bij elke dreiging af welk beveiligingsdoel wordt geschonden.', 'Ontkennen zonder spoor is R; meer rechten dan je rol is E.'],
          explain: 'S, T, R, I, D, E: de zes dreigingen staan in de volgorde van het acroniem.' },
        { q: 'Welk beveiligingsdoel schendt een dreiging uit de categorie Elevation of privilege?', options: ['Authenticatie', 'Integriteit', 'Beschikbaarheid', 'Autorisatie'], answer: 3,
          wrong: { 0: 'Authenticatie is het spiegelbeeld van Spoofing: wie ben je?', 1: 'Integriteit hoort bij Tampering.', 2: 'Beschikbaarheid hoort bij Denial of service.' },
          explain: 'Elevation of privilege: je mag meer dan je rol toestaat. Dat is een autorisatiefout.' },
        { q: 'Welke drie STRIDE-categorieën ga je volgens STRIDE-per-element minimaal na bij een dataflow?', options: [
            'S, R en E', 'T, I en D', 'Alle zes', 'Alleen I'],
          answer: 1,
          wrong: { 0: 'S en R horen bij externe entiteiten; E bij processen.', 2: 'Alle zes gelden voor een proces.', 3: 'Afluisteren (I) is belangrijk, maar een stroom kan ook gewijzigd (T) of geblokkeerd (D) worden.' },
          why: 'Wie per element de juiste letters afloopt, vergeet minder en hoeft niet bij elk element zes discussies te voeren.',
          explain: 'Een dataflow kan worden gewijzigd (T), afgeluisterd (I) en onderbroken (D).' },
      ],
    },
    {
      title: 'Taak 4 — Aanvalsbomen: denken als de aanvaller',
      content: `
        <p>STRIDE vertrekt vanuit het systeem. Een <strong>aanvalsboom</strong> (attack tree) vertrekt vanuit het doel van
        de aanvaller. Bruce Schneier beschreef de methode in 1999: zet het doel bovenaan als wortel, en schrijf eronder
        alle manieren om het te bereiken. Elke manier splitst weer in deelstappen, tot je bij concrete handelingen bent.</p>

        <h3>OF en EN</h3>
        <ul>
          <li>Een <strong>OF-knoop</strong>: één van de takken is genoeg. "Dossier inzien" lukt via een fout in de API
          <em>of</em> via een gestolen sessie <em>of</em> via een gelekte kopie.</li>
          <li>Een <strong>EN-knoop</strong>: alle takken zijn nodig. "Inloggen als patiënt" vraagt het wachtwoord
          <em>en</em> de sms-code.</li>
        </ul>
        <p>Aan de bladeren hang je eigenschappen: kosten, benodigde kennis, kans op ontdekking. Bij een OF-knoop telt de
        goedkoopste tak, bij een EN-knoop tel je de takken op. Zo zie je waar een aanvaller naartoe getrokken wordt: niet
        naar de moeilijkste weg, maar naar de goedkoopste.</p>
        <pre><code>Doel: dossier van een andere patiënt inzien  [OF]
├── Fout in de dossier-API: geen eigenaarcheck (IDOR)
│     └── eigen account aanmaken, dossier-ID in het verzoek wijzigen
├── Sessie van een patiënt overnemen  [OF]
│     ├── Phishing met nep-inlogpagina die de sessie onderschept
│     └── Inloggen als patiënt  [EN]
│           ├── wachtwoord (gelekt, hergebruikt)
│           └── sms-code (telefoonnummer laten wijzigen via helpdesk)
└── Gelekte kopie van de data
      └── testomgeving met echte gegevens, vindbaar via een zoekmachine</code></pre>

        <h3>Van boom naar graaf</h3>
        <p>Grote bomen worden onoverzichtelijk. Daarom tekenen veel teams en tools ze als <strong>graaf</strong>: knopen
        met gerichte relaties. Dat is hetzelfde idee als BloodHound voor Active Directory. Het lab hieronder toont de boom
        van het portaal als graaf. Het rekent het kortste pad uit en laat je relaties uitzetten, zodat je ziet welk pad
        dan overblijft. Let op: de graaf kent alleen OF-paden. Een EN-knoop zoals "wachtwoord en sms-code" staat er als
        één stap in; bij een echte boom weeg je die zwaarder.</p>
        <p>Zet in het lab de start op <code>aanvaller</code> en het doel op <code>dossier-van-ander</code>. Bekijk het
        kortste pad. Zet daarna de relatie <code>GeenEigenaarcheck</code> uit en kijk wat er overblijft.</p>

        <div class="callout tip"><strong>Voor de pentester:</strong> elk blad in de boom is een kandidaat-testcase. De
        IDOR-tak test je met twee eigen testaccounts (A vraagt het dossier van B op); de helpdesktak alleen als de
        opdracht social engineering expliciet toestaat, met een vooraf afgesproken scenario; de testomgevingstak door
        te controleren of die vanaf internet bereikbaar is en wat erin staat, zonder echte gegevens te downloaden.</div>
        <div class="callout info"><strong>Wat de verdediger had kunnen zien:</strong> een account dat in korte tijd veel
        verschillende dossier-ID's opvraagt (IDOR), een sessie die ineens vanaf een ander land wordt gebruikt
        (onderschepte sessie), een nummerwijziging gevolgd door een aanmelding binnen een uur (helpdesk), en verkeer naar
        de testomgeving van buiten de VPN.</div>
      `,
      lab: {
        type: 'attackpath',
        start: 'aanvaller',
        target: 'dossier-van-ander',
        graph: `# bron -> doel : relatie   (aanvalsboom van portaal.polderzorg.nm.lab als graaf, fictief)
aanvaller -> eigen-patientaccount : MaaktAccountAan
eigen-patientaccount -> dossier-api : VraagtDossierOp
dossier-api -> dossier-van-ander : GeenEigenaarcheck
aanvaller -> phishingmail : Verstuurt
phishingmail -> nep-inlogpagina : LoktPatient
nep-inlogpagina -> sessie-van-patient : OnderscheptSessie
sessie-van-patient -> dossier-van-ander : LeestDossier
aanvaller -> helpdesk : BeltAlsPatient
helpdesk -> nieuw-telefoonnummer : ZwakkeIdentiteitscheck
nieuw-telefoonnummer -> sms-code : OntvangtCode
sms-code -> sessie-van-patient : LogtIn
aanvaller -> zoekmachine : ZoektSubdomeinen
zoekmachine -> testomgeving : VindtTestportaal
testomgeving -> kopie-productiedata : BevatEchteData
kopie-productiedata -> dossier-van-ander : BevatDossiers`,
      },
      questions: [
        { q: 'Hoeveel relaties (stappen) telt het kortste pad van aanvaller naar dossier-van-ander?', answer: ['3', 'drie'],
          hints: ['Zet start en doel in het lab en tel de genummerde stappen.', 'Tel pijlen, geen knopen. Het pad loopt via het eigen account.'],
          wrong: { '4': 'Dat is de lengte na het uitzetten van een relatie, of van de phishingtak.', '5': 'Dat is de helpdesktak.' },
          explain: 'aanvaller, eigen-patientaccount, dossier-api, dossier-van-ander: drie relaties. De goedkoopste weg is een eigen account en een ontbrekende eigenaarcheck.' },
        { q: 'Je zet GeenEigenaarcheck uit. Hoeveel relaties telt het kortste pad dat dan overblijft?', answer: ['4', 'vier'],
          hints: ['Zet in het lab de relatie GeenEigenaarcheck uit en kijk opnieuw.', 'Zowel de phishingtak als de testomgevingstak zijn even lang.'],
          wrong: { '3': 'Dat was het pad met de eigenaarcheck nog aan.', '5': 'Dat is de helpdesktak; er zijn kortere.' },
          explain: 'Na het herstel van de IDOR zijn de phishingtak en de testomgevingstak elk vier stappen. Daarom stop je niet na één maatregel.' },
        { q: 'Via welke knoop komen zowel de phishingtak als de helpdesktak bij het doel?', answer: ['sessie-van-patient'],
          hints: ['Zoek de knoop vlak voor dossier-van-ander waar twee takken samenkomen.', 'Het is iets wat de aanvaller overneemt, niet iets wat hij maakt.'],
          wrong: { 'sms-code': 'Die zit alleen in de helpdesktak.', 'nep-inlogpagina': 'Die zit alleen in de phishingtak.' },
          explain: 'Beide takken eindigen in een overgenomen sessie. Maatregelen daar (sessie binden aan apparaat, afwijkend gebruik detecteren) raken beide takken.' },
        { q: 'Welke maatregel sluit de tak via de testomgeving het best af?', options: [
            'De testomgeving een moeilijkere subdomeinnaam geven',
            'Geen echte patiëntgegevens in de testomgeving (synthetische of goed gepseudonimiseerde data) en de omgeving alleen via de VPN bereikbaar maken',
            'Een robots.txt die zoekmachines weert',
            'MFA voor patiënten verplichten'],
          answer: 1,
          wrong: { 0: 'Verstoppen is geen beveiliging: subdomeinen staan in certificaatlogs.', 2: 'robots.txt is een verzoek, geen slot, en wijst aanvallers juist de weg.', 3: 'MFA beschermt het portaal, niet een kopie van de data in een andere omgeving.' },
          explain: 'Haal de waarde weg (geen echte data) en verklein het oppervlak (alleen via de VPN). Dan heeft de hele tak geen doel meer.' },
      ],
    },
    {
      title: 'Taak 5 — PASTA, LINDDUN en risico wegen',
      content: `
        <p>STRIDE en aanvalsbomen zijn technieken. Daarnaast bestaan er complete <strong>methodes</strong> die zeggen in
        welke volgorde je werkt en wat je oplevert. Twee die je als tester moet kunnen plaatsen:</p>

        <h3>PASTA: risicogericht, in zeven fasen</h3>
        <p><strong>PASTA</strong> (Process for Attack Simulation and Threat Analysis, Tony UcedaVélez en Marco Morana,
        2015) begint bij de bedrijfsdoelen en eindigt bij risico's in geld en impact. Het is zwaarder dan STRIDE, maar
        sluit goed aan bij hoe een bestuur over risico praat. De zeven fasen:</p>
        <ol>
          <li>Doelen vaststellen (bedrijf, compliance, wat mag niet gebeuren)</li>
          <li>Technische scope bepalen (componenten, infrastructuur, afhankelijkheden)</li>
          <li>De applicatie ontleden (DFD, vertrouwensgrenzen, rollen)</li>
          <li>Dreigingen analyseren (wie zijn de aanvallers, wat zie je in dreigingsinformatie)</li>
          <li>Kwetsbaarheden en zwakheden analyseren (bekende fouten, eerdere testresultaten)</li>
          <li>Aanvallen modelleren en simuleren (aanvalsbomen, scenario's)</li>
          <li>Risico en impact analyseren (restrisico, maatregelen, prioriteit)</li>
        </ol>

        <h3>LINDDUN: privacy-dreigingen</h3>
        <p>Een zorgportaal kan perfect beveiligd zijn en toch de privacy schenden, bijvoorbeeld door te veel te bewaren of
        gegevens te koppelen. <strong>LINDDUN</strong> (KU Leuven) doet voor privacy wat STRIDE doet voor beveiliging. De
        letters staan voor: <em>Linking</em> (gegevens aan elkaar koppelen), <em>Identifying</em> (iemand identificeren),
        <em>Non-repudiation</em> (iemand kan iets niet ontkennen terwijl dat juist zou moeten kunnen), <em>Detecting</em>
        (afleiden dát iemand ergens in staat), <em>Data disclosure</em> (te veel gegevens verwerken of delen),
        <em>Unawareness and unintervenability</em> (de betrokkene weet het niet of kan er niets aan doen) en
        <em>Non-compliance</em> (strijd met wet- en regelgeving zoals de AVG). Voorbeeld: de pushmelding "Uw uitslag van
        de soa-poli staat klaar" op een vergrendeld scherm is Detecting en Data disclosure tegelijk.</p>
        <p>Let op het verschil met STRIDE: bij STRIDE is <em>Repudiation</em> een dreiging (iemand kan iets ontkennen); bij
        LINDDUN is <em>Non-repudiation</em> soms de dreiging (iemand kan niet anoniem zijn waar dat wel zou moeten).</p>

        <h3>Risico wegen: kans maal impact</h3>
        <p>Niet elke dreiging is even erg. De meest gebruikte weging is eenvoudig: geef de kans en de impact een score van
        1 tot 5 en vermenigvuldig. Dat levert een getal van 1 tot 25:</p>
        <table>
          <thead><tr><th>Risico (kans x impact)</th><th>Niveau</th><th>Gebruikelijk besluit</th></tr></thead>
          <tbody>
            <tr><td>1 tot en met 6</td><td>Laag</td><td>Accepteren of meenemen in regulier onderhoud</td></tr>
            <tr><td>8 tot en met 12</td><td>Midden</td><td>Inplannen, eigenaar en termijn vastleggen</td></tr>
            <tr><td>15 tot en met 25</td><td>Hoog</td><td>Oplossen vóór livegang, of besluit door het management</td></tr>
          </tbody>
        </table>
        <p>Spreek per score af wat hij betekent ("kans 5 = elke aanvaller met een browser kan het"), anders scoort ieder op
        gevoel. Voor technische kwetsbaarheden in een rapport gebruik je daarnaast vaak CVSS; voor een threat model is kans
        maal impact meestal genoeg.</p>

        <h3>DREAD: een historisch voorbeeld met kritiek</h3>
        <p>Microsoft gebruikte begin jaren 2000 <strong>DREAD</strong>: <em>Damage</em>, <em>Reproducibility</em>,
        <em>Exploitability</em>, <em>Affected users</em> en <em>Discoverability</em>, elk op een schaal, en dan het
        gemiddelde. Microsoft stopte er zelf mee rond 2008. De kritiek:</p>
        <ul>
          <li>De scores zijn subjectief: twee mensen geven dezelfde dreiging heel verschillende cijfers.</li>
          <li><em>Discoverability</em> beloont verstoppen: een fout die "moeilijk te vinden" is, scoort lager, terwijl
          aanvallers hem toch vinden. Dat is security through obscurity.</li>
          <li>Een gemiddelde verbergt uitschieters: een dreiging met maximale schade maar lage vindbaarheid zakt weg.</li>
        </ul>
        <p>Je komt DREAD nog tegen in oudere documenten en sommige tools. Weet wat het is, en waarom je het liever niet
        gebruikt.</p>
        <p>Zet in het lab de zeven fasen van PASTA in de goede volgorde.</p>
      `,
      lab: {
        type: 'ordering',
        title: 'De zeven fasen van PASTA',
        prompt: 'Zet de fasen van PASTA op volgorde, van bedrijfsdoel tot risicobesluit.',
        items: [
          { id: 'a', label: 'Doelen vaststellen: wat mag er voor Polderveld nooit gebeuren?' },
          { id: 'b', label: 'Technische scope bepalen: portaal, services, databases, koppelingen' },
          { id: 'c', label: 'De applicatie ontleden: DFD, vertrouwensgrenzen en rollen' },
          { id: 'd', label: 'Dreigingen analyseren: welke aanvallers richten zich op de zorg?' },
          { id: 'e', label: 'Kwetsbaarheden en zwakheden analyseren: eerdere testresultaten en bekende fouten' },
          { id: 'f', label: 'Aanvallen modelleren: aanvalsbomen en scenario\'s' },
          { id: 'g', label: 'Risico en impact analyseren: prioriteit, maatregelen en restrisico' },
        ],
        correct: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
        flag: 'NM{van_bedrijfsdoel_naar_risico}',
        explain: 'PASTA gaat van buiten naar binnen: eerst het belang, dan de techniek, dan de dreigingen en aanvallen, en tot slot het risicobesluit.',
      },
      questions: [
        { q: 'Welke vlag geeft het lab als de fasen in de goede volgorde staan?', answer: ['NM{van_bedrijfsdoel_naar_risico}'], encoded: true,
          hints: ['Fase 1 gaat over het bedrijf, fase 7 over het risicobesluit.', 'Eerst ontleden (DFD), dan dreigingen, dan kwetsbaarheden, dan aanvallen modelleren.'],
          explain: 'De volgorde is a tot en met g.' },
        { q: 'Een dreiging heeft kans 3 en impact 5. Wat is de risicoscore volgens kans maal impact?', answer: ['15'],
          hints: ['Vermenigvuldig de twee scores.'],
          wrong: { '8': 'Je telde op in plaats van te vermenigvuldigen.', '4': 'Dat is het gemiddelde; vermenigvuldig.' },
          explain: '3 x 5 = 15: het laagste getal in de band Hoog.' },
        { q: 'Welke LINDDUN-letter past het best bij: uit het feit dat iemand een account heeft bij de poli voor verslavingszorg, leid je al iets gevoeligs af, ook zonder het dossier te zien?', options: [
            'Linking', 'Detecting', 'Non-compliance', 'Unawareness'],
          answer: 1,
          wrong: { 0: 'Linking gaat over gegevens uit verschillende bronnen aan elkaar koppelen.', 2: 'Non-compliance gaat over strijd met wet- en regelgeving.', 3: 'Unawareness gaat over de betrokkene die niet weet wat er met zijn gegevens gebeurt.' },
          why: 'Een inlogpagina die zegt "onbekend e-mailadres" of "wachtwoord onjuist" verraadt al of iemand patiënt is. In de zorg is dat zelf een gevoelig gegeven.',
          explain: 'Detecting: alleen al vaststellen dat iemand in een systeem voorkomt, onthult iets.' },
        { q: 'Wat is de belangrijkste kritiek op de D van Discoverability in DREAD?', options: [
            'Hij is te moeilijk te berekenen',
            'Hij beloont het verstoppen van fouten: moeilijk vindbaar scoort lager, terwijl aanvallers de fout toch vinden',
            'Hij gaat over beschikbaarheid in plaats van vertrouwelijkheid',
            'Hij bestaat alleen in PASTA'],
          answer: 1,
          wrong: { 0: 'Het is juist een simpel cijfer; het probleem is de betekenis.', 2: 'De D van DREAD staat voor Damage en Discoverability, niet voor denial of service.', 3: 'Discoverability hoort bij DREAD, niet bij PASTA.' },
          explain: 'Security through obscurity werkt niet: een verborgen fout blijft een fout.' },
      ],
    },
    {
      title: 'Taak 6 — Van dreiging naar testcase en maatregel',
      tryFirst: true,
      intro: `<p>Het team heeft het model van het portaal vastgelegd in <code>model/dreigingen.csv</code> en een testplan
        geschreven. Jij bereidt de pentest voor. Controleer welke dreigingen nog open staan, welke zware dreigingen geen
        testcase hebben, en lees het testplan. Begin met <code>ls</code> en <code>cat</code>.</p>`,
      content: `
        <p>Een threat model levert pas iets op als elke dreiging een besluit, een maatregel en een manier om dat te
        controleren heeft. Voor een pentester is dat goud: het model wordt een testplan.</p>

        <h3>De keten: dreiging, testcase, maatregel, detectie</h3>
        <table>
          <thead><tr><th>Dreiging</th><th>Testcase</th><th>Maatregel</th><th>Detectie</th></tr></thead>
          <tbody>
            <tr><td>Patiënt A vraagt dossier van patiënt B op (IDOR, E)</td><td>Met twee testaccounts: A vraagt het dossier-ID van B op, verwacht 403</td><td>Eigenaarcheck op elk object in de dossierservice</td><td>Alarm op een account dat veel verschillende dossier-ID's opvraagt</td></tr>
            <tr><td>Labuitslag onderweg gewijzigd (T)</td><td>Bericht met ongeldige handtekening aanbieden in de testomgeving, verwacht afwijzing</td><td>Wederzijdse TLS en een handtekening op het bericht</td><td>Log en alarm bij afgewezen berichten</td></tr>
            <tr><td>Wijziging zonder spoor (R)</td><td>Wijziging in testdossier doen, nagaan of de auditlog gebruiker, tijd en oude en nieuwe waarde vastlegt</td><td>Persoonlijke accounts, alleen-toevoegen-log</td><td>Controle op gedeelde accounts</td></tr>
          </tbody>
        </table>
        <p>Een testcase is concreet: met welk account, op welk systeem, welke handeling, en wat je verwacht. Een dreiging
        zonder testcase blijft een aanname. Een dreiging met status <em>Geaccepteerd</em> test je niet, maar je noemt hem in
        je rapport, zodat duidelijk is dat het een bewust besluit was en geen vergetelheid.</p>

        <h3>Hulpmiddelen</h3>
        <ul>
          <li><strong>OWASP Threat Dragon</strong>: gratis en open source, in de browser of als desktopapp. Je tekent een
          DFD, markeert vertrouwensgrenzen, en voegt per element dreigingen toe met STRIDE, LINDDUN of CIA, met status,
          ernst en maatregel. Het model is een JSON-bestand dat je naast de code in Git bewaart.</li>
          <li><strong>Microsoft Threat Modeling Tool</strong>: gratis Windows-programma met sjablonen (onder meer voor
          Azure). Het genereert uit een DFD automatisch een lijst STRIDE-dreigingen per element en interactie, die je
          daarna beoordeelt.</li>
          <li><strong>Threat modeling as code</strong>: tools als OWASP pytm en Threagile beschrijven het systeem in code of
          YAML en genereren daaruit diagram en dreigingen. Handig als je het model in de ontwikkelstraat wilt meenemen.</li>
        </ul>
        <p>Het gereedschap is bijzaak. Het manifest zegt het al: mensen en samenwerking boven tools. Een foto van een
        whiteboard met een goede discussie is meer waard dan een prachtig diagram dat niemand begrijpt.</p>

        <h3>In je rapport</h3>
        <p>Als je pentest op een threat model is gebaseerd, schrijf dat op. Vermeld welke dreigingen je hebt getest, welke
        maatregelen werkten, welke niet, en welke dreigingen buiten de test vielen. Een bevinding die rechtstreeks een
        dreiging uit het model bevestigt, is voor het team makkelijk te plaatsen: ze hadden hem al voorzien, alleen de
        maatregel werkte niet.</p>

        <p>Typ in de terminal: <code>ls</code>, <code>cat model/dreigingen.csv</code>, <code>grep -c Open model/dreigingen.csv</code>,
        <code>grep Hoog model/dreigingen.csv</code> en <code>cat testplan.md</code>.</p>
      `,
      lab: {
        type: 'terminal',
        user: 'tester', host: 'nm-voorbereiding',
        home: '/home/tester/polderzorg', cwd: '/home/tester/polderzorg',
        motd: 'Voorbereiding pentest portaal.polderzorg.nm.lab (fictief). Opdracht getekend, testperiode 11 t/m 22 januari, alleen de acceptatieomgeving met testaccounts.',
        fs: {
          '/home/tester/polderzorg/model/dreigingen.csv': 'id;element;stride;dreiging;kans;impact;risico;niveau;status;maatregel;testcase\n'
            + 'T-01;Patiënt naar webfrontend;S;Inloggen met gelekt wachtwoord zonder tweede factor;4;4;16;Hoog;Gemitigeerd;MFA via inlogdienst verplicht;TC-01\n'
            + 'T-02;Dossierservice;E;Patiënt vraagt dossier van ander op via ander ID (IDOR);4;5;20;Hoog;Open;Eigenaarcheck op elk object;TC-02\n'
            + 'T-03;Labkoppeling (dataflow);T;Labuitslag onderweg aangepast;2;5;10;Midden;Open;Wederzijdse TLS en handtekening op bericht;TC-03\n'
            + 'T-04;Dossierdatabase;I;Back-upexport in publiek leesbare opslag;3;5;15;Hoog;Open;Opslag privé en versleuteld, toegang via rol;-\n'
            + 'T-05;Medewerkerportaal;R;Huisarts ontkent wijziging in dossier;3;3;9;Midden;Open;Persoonlijke accounts en alleen-toevoegen-auditlog;TC-05\n'
            + 'T-06;Afsprakenservice;D;Onbeperkt afspraakverzoeken per account;4;2;8;Midden;Gemitigeerd;Limiet per account en IP;TC-06\n'
            + 'T-07;Webfrontend;I;Stacktrace met interne namen in foutmelding;4;2;8;Midden;Open;Generieke foutpagina;TC-07\n'
            + 'T-08;Helpdesk;S;Aanvaller laat telefoonnummer wijzigen;3;5;15;Hoog;Open;Terugbelprocedure en controle via inlogdienst;TC-08\n'
            + 'T-09;Testomgeving;I;Kopie met echte patiëntgegevens in test;3;5;15;Hoog;Open;Synthetische testdata;-\n'
            + 'T-10;Sms-leverancier (dataflow);D;Sms-bombardement en kosten via codeverzoeken;3;2;6;Laag;Geaccepteerd;Limiet per nummer en budgetalarm;-\n'
            + 'T-11;API-gateway;E;Beheer-endpoint zonder rolcontrole;2;5;10;Midden;Open;Rolcontrole, beheer alleen intern bereikbaar;TC-11\n'
            + 'T-12;Uploadopslag;T;Geüploade PDF overschrijft bestand van ander;2;4;8;Midden;Open;Unieke opslagnamen, geen invoer in pad;TC-12\n',
          '/home/tester/polderzorg/testplan.md': '# Testplan pentest patiëntenportaal (concept)\n\nBron: model/dreigingen.csv (Threat Dragon-export, versie 0.9)\nOmgeving: acceptatie, testaccounts testpatient-a, testpatient-b, testarts-01\n\nTC-02  Log in als testpatient-a en vraag het dossier-ID van testpatient-b op. Verwacht: 403 en een logregel.\nTC-03  Bied in de acceptatieomgeving een labbericht met ongeldige handtekening aan. Verwacht: afwijzing.\nTC-05  Wijzig als testarts-01 een testdossier. Verwacht: auditregel met gebruiker, tijd, oude en nieuwe waarde.\nTC-07  Veroorzaak een fout met een ongeldige datum. Verwacht: generieke foutpagina zonder stacktrace.\nTC-08  ALLEEN met schriftelijk akkoord voor social engineering: vooraf afgesproken belscenario met de helpdesk.\nTC-11  Roep als testpatient-a een beheer-endpoint aan. Verwacht: 403.\nTC-12  Upload twee bestanden met dezelfde naam vanaf twee accounts. Verwacht: geen overschrijving.\n\nOpen punt: T-04 en T-09 hebben nog geen testcase. Voorstel volgt na overleg met beheer.\nReviewcode voor dit plan: NM{van_dreiging_naar_testcase}\n',
          '/home/tester/polderzorg/notities.txt': 'Notities kick-off\n- Productowner: dossierinzage moet in maart live.\n- Beheer: testomgeving is "tijdelijk" gevuld met een kopie van productie. Nagaan!\n- Helpdesk-test alleen met akkoord van de praktijkmanager.\n',
        },
      },
      questions: [
        { q: 'Hoeveel dreigingen in het model hebben de status Open?', answer: ['9', 'negen'],
          hints: ['Tel de regels met Open in de kolom status.', 'grep -c telt het aantal regels met een treffer.'],
          wrong: { '12': 'Dat is het totale aantal dreigingen. Een paar zijn Gemitigeerd of Geaccepteerd.', '10': 'Tel nog eens: T-01 en T-06 zijn Gemitigeerd, T-10 is Geaccepteerd.' },
          explain: 'grep -c Open geeft 9: van de twaalf zijn er twee gemitigeerd en één geaccepteerd.' },
        { q: 'Hoeveel dreigingen met niveau Hoog en status Open hebben nog geen testcase (een streepje in de laatste kolom)?', answer: ['2', 'twee'],
          hints: ['Filter eerst op Hoog.', 'Kijk in de laatste kolom van de regels met status Open.'],
          wrong: { '1': 'Er zijn er twee: kijk naar T-04 en nog een andere.', '3': 'T-10 heeft ook geen testcase, maar die is Laag en Geaccepteerd.' },
          explain: 'T-04 (back-upexport) en T-09 (testomgeving met echte data) zijn Hoog en Open zonder testcase. Precies de twee die je testplan nog moet dekken.' },
        { q: 'Welke dreiging is bewust geaccepteerd? Geef het ID.', answer: ['T-10', 't10'],
          hints: ['Zoek de status Geaccepteerd.'],
          wrong: { 't-06': 'T-06 is Gemitigeerd, niet geaccepteerd.', 't-01': 'T-01 is Gemitigeerd.' },
          explain: 'T-10 (sms-kosten) is Laag en bewust geaccepteerd. Je test hem niet, maar noemt het besluit in je rapport.' },
        { q: 'Wat is de reviewcode in het testplan?', answer: ['NM{van_dreiging_naar_testcase}'],
          hints: ['Lees testplan.md.'],
          explain: 'Het testplan koppelt elke testcase aan een dreiging uit het model.' },
        { q: 'Boss: Polderveld wil patiënten een foto van een huiduitslag laten uploaden. De dossierservice stuurt die foto naar een externe beoordelingsdienst van een andere partij en krijgt een advies terug. In je DFD wordt dat een nieuwe pijl die een vertrouwensgrens kruist. Welke drie STRIDE-letters ga je volgens STRIDE-per-element minimaal na voor die pijl? Geef de drie letters.', boss: true,
          answer: ['TID', 'T I D', 'T,I,D', 'T, I, D', 'T-I-D'],
          hints: ['Bepaal eerst welk soort DFD-element de nieuwe pijl is.', 'Kijk in taak 3 naar de tabel STRIDE-per-element.', 'Een stroom kan worden gewijzigd, afgeluisterd en onderbroken.'],
          wrong: { 'stride': 'Alle zes gelden voor een proces. De vraag gaat over de pijl zelf.', 'sr': 'S en R horen bij een externe entiteit, zoals de beoordelingsdienst zelf, niet bij de pijl.', 'sre': 'Dat is geen combinatie uit de tabel; kijk welk element een pijl is.' },
          why: 'Elke nieuwe koppeling met een externe partij is een nieuwe pijl over een grens. Wie meteen de juiste vragen stelt (versleuteld, ondertekend, wat als de dienst niet antwoordt), voorkomt dat gezondheidsdata onbeschermd het huis verlaat.',
          explain: 'Een pijl is een dataflow: Tampering (is de foto of het advies onderweg te wijzigen?), Information disclosure (is de foto afluisterbaar, en wat bewaart de externe partij?) en Denial of service (wat doet het portaal als de dienst niet antwoordt?). De externe dienst zelf is een externe entiteit en krijgt daarnaast S en R, en LINDDUN hoort er ook bij: het is gezondheidsdata.' },
      ],
    },
  ],
  terms: [
    { term: 'Threat modeling', def: 'Systematisch nagaan wat er in een ontwerp mis kan gaan en wat je eraan doet, bij voorkeur voordat er gebouwd of getest wordt.' },
    { term: 'Threat Modeling Manifesto', def: 'Document uit 2020 met vier vragen (waar werken we aan, wat kan er misgaan, wat doen we eraan, hebben we het goed genoeg gedaan) en een reeks waarden.' },
    { term: 'Dataflowdiagram (DFD)', def: 'Tekening van een systeem met externe entiteiten, processen, datastores, dataflows en vertrouwensgrenzen.' },
    { term: 'Vertrouwensgrens', def: 'Plek in een DFD waar gegevens van een zone met het ene vertrouwensniveau naar een andere gaan; daar zitten de meeste dreigingen.' },
    { term: 'STRIDE', def: 'Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege: zes dreigingscategorieën van Microsoft.' },
    { term: 'STRIDE-per-element', def: 'Variant die per soort DFD-element zegt welke STRIDE-categorieën je nagaat, bijvoorbeeld T, I en D voor een dataflow.' },
    { term: 'Aanvalsboom', def: 'Boom met het doel van de aanvaller als wortel en de manieren om het te bereiken als takken, met OF- en EN-knopen (Schneier, 1999).' },
    { term: 'PASTA', def: 'Process for Attack Simulation and Threat Analysis: risicogerichte methode in zeven fasen, van bedrijfsdoel tot risicobesluit.' },
    { term: 'LINDDUN', def: 'Methode voor privacydreigingen: Linking, Identifying, Non-repudiation, Detecting, Data disclosure, Unawareness and unintervenability, Non-compliance.' },
    { term: 'DREAD', def: 'Oude scoringsmethode van Microsoft (Damage, Reproducibility, Exploitability, Affected users, Discoverability), verlaten omdat ze subjectief is en verstoppen beloont.' },
    { term: 'OWASP Threat Dragon', def: 'Open-source tool om DFD\'s te tekenen en per element dreigingen met status en maatregel vast te leggen.' },
    { term: 'Microsoft Threat Modeling Tool', def: 'Gratis Windows-tool die uit een DFD automatisch STRIDE-dreigingen per element en interactie genereert.' },
  ],
  resources: [
    { title: 'Threat Modeling Manifesto', url: 'https://www.threatmodelingmanifesto.org/' },
    { title: 'OWASP Threat Modeling Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html' },
    { title: 'LINDDUN privacy threat modeling', url: 'https://linddun.org/' },
    { title: 'OWASP Threat Dragon', url: 'https://owasp.org/www-project-threat-dragon/' },
  ],
  check: [
    { q: 'Welk DFD-element tekent je als twee evenwijdige lijnen?', options: ['Proces', 'Externe entiteit', 'Datastore', 'Vertrouwensgrens'], answer: 2, explain: 'Een datastore: een plek waar gegevens blijven staan, zoals een database of een log.' },
    { q: 'Wat telt bij een OF-knoop in een aanvalsboom?', options: ['De som van alle takken', 'De goedkoopste tak', 'De duurste tak', 'Het gemiddelde'], answer: 1, explain: 'Bij OF is één tak genoeg, dus de aanvaller kiest de goedkoopste. Bij EN tel je op.' },
    { q: 'Een gedeeld account balie01 maakt dat niemand een wijziging aan een persoon kan koppelen. Welke STRIDE-categorie?', options: ['Spoofing', 'Repudiation', 'Tampering', 'Denial of service'], answer: 1, explain: 'Repudiation: zonder persoonlijk spoor kan iedereen ontkennen.' },
    { q: 'Waarom hoort een threat model in je pentestrapport?', options: ['Om het rapport langer te maken', 'Omdat het laat zien welke dreigingen je testte, welke maatregelen werkten en wat buiten de test viel', 'Omdat de wet dat eist', 'Het hoort er niet in'], answer: 1, explain: 'Het model maakt je dekking en je aannames zichtbaar voor de klant.' },
  ],
});
