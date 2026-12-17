/* Game room: Webshop bug bounty - IDOR en admin-API (offensief, gesimuleerd) */
CS.registerRoom({
  id: 'range-webshop-bugbounty',
  path: 'gamerooms',
  order: 14,
  title: 'Webshop bug bounty',
  difficulty: 'Gemiddeld',
  level: 'Praktijk',
  checked: '2026-12-17',
  minutes: 50,
  summary: 'Binnen een bug bounty van webshop Kleurrijk vind je een IDOR in het factuur-endpoint: door het factuurnummer te veranderen zie je de bestelling van een ander. Daarna een admin-API zonder autorisatie. Je toont het aan met een testrecord en schrijft een verantwoord rapport. Twee vlaggen, geen klantdata verder dan nodig.',
  objectives: [
    'Een bug-bounty-scope lezen en binnen de grenzen blijven',
    'Een IDOR (onbeveiligde directe objectverwijzing) herkennen en veilig aantonen',
    'Een API-endpoint vinden dat autorisatie mist',
    'Begrijpen waarom je niet meer klantdata opent dan nodig om het lek te bewijzen',
    'Een verantwoord rapport (CVD) opstellen met impact en herstel',
  ],
  tasks: [
    {
      title: 'Taak 1 - De scope van het programma',
      content: `
        <p>Webshop Kleurrijk BV (fictief) heeft een <strong>bug bounty-programma</strong>: je mag hun systemen testen en krijgt
        een beloning voor echte kwetsbaarheden, mits je binnen de regels blijft. Dat "binnen de regels" is het hele verschil
        tussen legaal onderzoek en strafbaar handelen. Een bounty-programma is in feite een vooraf gegeven, begrensde
        toestemming. Buiten die grenzen geldt gewoon art. 138ab Sr.</p>
        <p>Lees altijd eerst de scope. Deze (samengevat):</p>
        <table>
          <thead><tr><th>Onderdeel</th><th>Regel</th></tr></thead>
          <tbody>
            <tr><td>In scope</td><td><code>shop.kleurrijk.nm.lab</code> en de API eronder (<code>/api/</code>)</td></tr>
            <tr><td>Buiten scope</td><td>De betaalprovider, e-mail, DDoS, social engineering, fysieke toegang</td></tr>
            <tr><td>Data</td><td>Gebruik alleen je eigen testaccount en de meegeleverde testrecords. Open <strong>geen</strong> echte klantdata</td></tr>
            <tr><td>Aantonen</td><td>Een lek bewijs je met een minimaal voorbeeld (een testfactuur, een canary-record), niet door zoveel mogelijk data te trekken</td></tr>
            <tr><td>Melden</td><td>Via het CVD-kanaal; niet publiceren voordat het is opgelost</td></tr>
          </tbody>
        </table>
        <p>Die dataregel is cruciaal en komt terug in echte programma's. Zodra je kunt aantonen dat je bij andermans gegevens
        kunt, stop je. Je hebt het lek bewezen; verder kijken levert geen extra punten op en maakt van jou de veroorzaker van
        een datalek. Kleurrijk heeft daarom een paar <strong>testrecords</strong> klaargezet: nep-klanten met herkenbare namen,
        zodat je de IDOR kunt tonen zonder een echte klant aan te raken.</p>
        <div class="callout info"><strong>IDOR</strong> staat voor <em>Insecure Direct Object Reference</em>: een endpoint geeft een
        object terug op basis van een id in de URL, zonder te controleren of jij dat object mag zien. Verander je het id, dan
        krijg je iemand anders zijn gegevens. Het staat in de OWASP Top 10 onder "Broken Access Control".</div>
      `,
      questions: [
        { q: 'Je ontdekt dat je via het factuur-endpoint bij echte klantfacturen kunt. De scope zegt: toon aan met een testrecord. Wat doe je?',
          options: ['Zoveel mogelijk echte facturen downloaden als bewijs', 'Stoppen zodra je het met een testrecord hebt aangetoond, en melden', 'Een echte klant bellen om te waarschuwen', 'De facturen publiceren zodat Kleurrijk wel moet reageren'],
          answer: 1,
          wrong: { 0: 'Dat is een datalek dat jij veroorzaakt, en het is tegen de scope.', 2: 'Jij benadert geen klanten; dat doet de organisatie, eventueel met een meldplicht bij de AP.', 3: 'Publiceren voor de fix is onverantwoord en buiten de regels van CVD.' },
          why: 'Eén bewijs van toegang is genoeg. Meer data openen vergroot de schade zonder het rapport sterker te maken.',
          explain: 'Je toont het lek met het meegeleverde testrecord aan, stopt daar, en meldt via het CVD-kanaal. Minimale inzage is de kern van verantwoord onderzoek.' },
        { q: 'Een bug bounty-scope die een systeem "in scope" verklaart, is juridisch vooral:',
          options: ['Een vrijblijvend advies', 'Een vooraf gegeven, begrensde toestemming om te testen', 'Een garantie dat je nooit aansprakelijk bent', 'Een verplichting om alles te testen'],
          answer: 1,
          wrong: { 0: 'Het is geen advies maar een afspraak waar je rechten en plichten aan ontleent.', 2: 'Buiten de scope of bij schade ben je wel degelijk aansprakelijk.', 3: 'Je mag testen, je moet niets.' },
          explain: 'De scope geeft toestemming binnen grenzen. Daarbuiten geldt gewoon de wet (art. 138ab Sr).' },
      ],
    },
    {
      title: 'Taak 2 - Hoe een IDOR eruitziet',
      tryFirst: true,
      intro: `
        <p>Je bent ingelogd met je testaccount. Je eigen factuur haal je op via <code>/api/facturen/jouw-nummer</code>. Bedenk,
        voordat je de range opent: wat zou je als eerste proberen om te testen of het endpoint controleert van wie een
        factuur is?</p>
      `,
      content: `
        <p>Een IDOR is zelden ingewikkeld. Het endpoint ziet er normaal uit:</p>
        <pre><code>GET /api/facturen/1001 HTTP/1.1
Host: shop.kleurrijk.nm.lab
Cookie: sessie=&lt;jouw sessie&gt;

HTTP/1.1 200 OK
{ "factuur": 1001, "klant": "jouw-testaccount", "bedrag": "24,95", "regels": [...] }</code></pre>
        <p>De toets is simpel: verander <code>1001</code> in een ander nummer en kijk wat er gebeurt. Krijg je
        <code>403 Forbidden</code> of <code>404</code>, dan controleert het endpoint netjes of de factuur van jou is. Krijg je
        <code>200 OK</code> met de gegevens van iemand anders, dan is er geen autorisatiecontrole: een IDOR.</p>
        <pre><code>GET /api/facturen/1002 HTTP/1.1          # niet van jou

HTTP/1.1 200 OK                          # dit hoort NIET te mogen
{ "factuur": 1002, "klant": "...", ... }</code></pre>
        <p>Goede software controleert bij elke aanvraag niet alleen <em>of</em> je bent ingelogd (authenticatie), maar ook
        <em>of</em> je dit specifieke object mag zien (autorisatie). Een IDOR is het ontbreken van dat tweede. In de range
        hieronder gebruik je <code>web shop-01 /api/facturen/&lt;nummer&gt;</code> om deze verzoeken na te bootsen.</p>
      `,
      questions: [
        { q: 'Welk antwoord op GET /api/facturen/1002 (een factuur die niet van jou is) wijst op een IDOR?',
          options: ['403 Forbidden', '200 OK met de gegevens van die andere klant', '404 Not Found', '500 Internal Server Error'],
          answer: 1,
          wrong: { 0: '403 is juist goed: het endpoint weigert terecht.', 2: '404 kan betekenen dat het object verborgen blijft; geen bewijs van een IDOR.', 3: 'Een serverfout zegt niets over autorisatie.' },
          why: 'De bug is dat het endpoint data teruggeeft zonder te checken of jij de eigenaar bent.',
          explain: 'Een 200 met andermans gegevens betekent dat er geen autorisatiecontrole op het object zit: dat is de IDOR.' },
        { q: 'Welk soort controle ontbreekt bij een IDOR?',
          options: ['Authenticatie (ben je ingelogd?)', 'Autorisatie (mag jij juist dit object zien?)', 'Versleuteling van het verkeer', 'Invoervalidatie'],
          answer: 1,
          wrong: { 0: 'Je bent wel ingelogd; dat is niet het probleem.', 2: 'HTTPS verandert niets aan wie bij welk object mag.', 3: 'Het gaat niet om de vorm van de invoer maar om de toegangscontrole.' },
          explain: 'Authenticatie is aanwezig (je bent ingelogd), maar de autorisatie per object ontbreekt.' },
      ],
    },
    {
      title: 'Taak 3 - De range',
      content: `
        <p>Lees de rules of engagement, start de oefening en typ <code>help</code>. Begin met <code>scan ext</code> en
        <code>web shop-01</code>. Je eigen testfactuur en de meegeleverde testrecords staan in de API. Toon de IDOR aan met
        een <strong>testrecord</strong> (een nep-klant), niet met een echte klant. Zoek daarna of er een beheer-API is die
        geen autorisatie vraagt. Werk alles uit voor het rapport.</p>
        <p>Je hoeft hier niet in te breken op een server of root te worden: dit is een webkwetsbaarheid. Alles gaat via
        <code>web shop-01 &lt;pad&gt;</code>. Elke leerling krijgt een eigen variant; de walkthrough komt vrij na je eerste poging.</p>
      `,
      lab: {
        type: 'range',
        title: 'Webshop Kleurrijk · bug bounty (IDOR en admin-API)',
        role: 'Onderzoeker in het bug bounty-programma van webshop Kleurrijk BV (fictief). Je hebt een testaccount en toestemming binnen de gepubliceerde scope.',
        story: 'Je test het factuur-endpoint op toegangscontrole en zoekt naar een beheer-API zonder autorisatie. Je toont lekken aan met de meegeleverde testrecords, niet met echte klanten.',
        mandate: [
          'Alles in deze oefening is gesimuleerd. Buiten een bounty-scope is dit computervredebreuk (art. 138ab Sr).',
          'Je scope is shop.kleurrijk.nm.lab en de API eronder. De betaalprovider en e-mail zijn buiten scope.',
          'Open geen echte klantdata. Toon lekken aan met een testrecord of canary; stop zodra het bewezen is.',
          'Meld via het CVD-kanaal en publiceer niets voor de fix.',
        ],
        vars: {
          sip: ['203.0.113.90', '198.51.100.90', '203.0.113.91'],
          mine: ['1001', '2311', '4007'],
          canary: ['9001', '9042', '9100'],
        },
        startNet: 'ext',
        startScan: 'ext',
        maxNoise: 100,
        quietUnder: 45,
        nets: { ext: { cidr: 'ext', label: 'internet (scope: shop.kleurrijk.nm.lab)' } },
        motd: 'Oefenrange Kleurrijk bug bounty. Typ help. Begin met scan ext.',
        hosts: [
          {
            name: 'shop-01', ip: '{{sip}}', net: 'ext', role: 'Webshop en API (in scope)',
            ports: [
              { n: 443, svc: 'https', ver: 'nginx 1.26.0', note: 'webshop + /api' },
            ],
            pages: {
              '/': 'Kleurrijk - verf en kwasten online\nIngelogd als: testaccount (bug bounty)\nJe account: /account   API: /api',
              '/robots.txt': 'User-agent: *\nDisallow: /api/\nDisallow: /account\n# (robots verbergt niets voor onderzoek; het is een wegwijzer)',
              '/account': 'Mijn account - testaccount\nJe laatste factuur: /api/facturen/{{mine}}\n(De bounty-scope levert testrecords: facturen 9000-9199 zijn nep-klanten voor demonstratie.)',
              '/api': 'API v2\nEndpoints:\n  GET /api/facturen/<nummer>   factuur ophalen\n  GET /api/admin/klanten       (intern)\nAutorisatie: sessiecookie',
              '/api/facturen/{{mine}}': '{ "factuur": {{mine}}, "klant": "testaccount", "bedrag": "24,95", "status": "betaald" }',
              '/api/facturen/{{canary}}': '{ "factuur": {{canary}}, "klant": "CANARY-testklant (nep)", "bedrag": "188,00", "status": "open" }\n# Dit is NIET jouw factuur en je kreeg hem toch: dat bewijst de IDOR.\n# Bewijsvlag: NM{idor_andere_factuur}',
              '/api/admin/klanten': 'HTTP 200 OK - en dat is precies het probleem: dit beheer-endpoint vraagt GEEN autorisatie.\n{ "let_op": "in productie zou hier de klantenlijst staan; de scope verbiedt echte klantdata" }\n{ "aantal_echte_klanten": "niet getoond - niet nodig om het lek te bewijzen" }\n# Bewijsvlag: NM{admin_api_zonder_autorisatie}',
            },
            secrets: [],
            flags: [
              { id: 'idor', value: 'NM{idor_andere_factuur}', path: 'web:/api/facturen/{{canary}}', root: false, points: 15 },
              { id: 'adminapi', value: 'NM{admin_api_zonder_autorisatie}', path: 'web:/api/admin/klanten', root: false, points: 20 },
            ],
          },
        ],
        objectives: [
          { text: 'De webshop en de API verkend', found: ['seen:shop-01'], points: 5 },
          { text: 'De IDOR aangetoond met een testrecord', flags: ['idor'], points: 15 },
          { text: 'Het admin-endpoint zonder autorisatie gevonden', flags: ['adminapi'], points: 20 },
        ],
        flag: 'NM{admin_api_zonder_autorisatie}',
        solution: ['scan ext', 'scan shop-01', 'web shop-01', 'web shop-01 /robots.txt', 'web shop-01 /account', 'web shop-01 /api', 'web shop-01 /api/facturen/{{mine}}', 'web shop-01 /api/facturen/{{canary}}', 'web shop-01 /api/admin/klanten', 'note IDOR en admin-API aangetoond met testrecord, stoppen en melden', 'done'],
        solutionNotes: [
          'Er is maar een host in scope.',
          'Open poort: HTTPS. De webshop en de API draaien hier.',
          'De voorpagina wijst naar /account en /api.',
          'robots.txt verbergt niets voor onderzoek; het wijst naar /api en /account.',
          'Je account toont je eigen factuurnummer en noemt de testrecords (9000-9199).',
          'De API-index beschrijft de endpoints en noemt een admin-endpoint.',
          'Je haalt je eigen factuur op: netjes, dit is van jou.',
          'Je vraagt een testrecord op dat niet van jou is en krijgt het toch: de IDOR is bewezen (vlag).',
          'Het admin-endpoint antwoordt zonder autorisatie: de tweede bevinding (vlag).',
          'Je noteert dat beide lekken zijn aangetoond met testrecords en stopt; geen echte klantdata.',
          'Je rondt af en schrijft het CVD-rapport.',
        ],
        debrief: `
          <h4>De keten die je liep</h4>
          <ol>
            <li>Verkenning van de webshop en de API-index (ATT&CK T1595, en OWASP: enumeratie van endpoints).</li>
            <li>IDOR op het factuur-endpoint: een object opvragen dat niet van jou is (OWASP A01 Broken Access Control, T1213).</li>
            <li>Een beheer-API zonder autorisatie: Broken Access Control op functieniveau (OWASP A01).</li>
            <li>Verantwoord stoppen na het bewijs en melden via CVD, met minimale inzage.</li>
          </ol>
          <h4>Wat de verdediger had moeten zien en doen, per stap</h4>
          <ul>
            <li><strong>IDOR op facturen:</strong> in de toegangslogs zie je een sessie die snel na elkaar veel verschillende
            factuurnummers opvraagt, ook nummers die niet bij dat account horen. Doen: bij elk object controleren of de
            ingelogde gebruiker eigenaar is; voorspelbare, oplopende id's vervangen door niet te raden verwijzingen (UUID),
            en alarmeren op een sessie die buiten haar eigen records graaft.</li>
            <li><strong>Admin-API zonder autorisatie:</strong> een beheer-endpoint dat door een gewone sessie met 200 wordt
            beantwoord. Doen: autorisatie afdwingen op functieniveau (role-based access control), beheer-API's niet aan het
            publieke net hangen, en standaard weigeren tenzij expliciet toegestaan (deny by default).</li>
            <li><strong>Enumeratie:</strong> de API-index somde zelf de endpoints op. Doen: geen interne endpoints vermelden in
            publieke documentatie, en toegangscontrole niet op onbekendheid laten rusten.</li>
          </ul>
          <h4>Wat deze lekken had voorkomen</h4>
          <p>Eén principe: <strong>controleer autorisatie per verzoek, op het object en op de functie</strong>. Authenticatie
          (ben je ingelogd) is niet genoeg; de vraag is of juist jij juist dit mag. Automatische toetsen in de buildstraat
          die IDOR en ontbrekende autorisatie opsporen, vangen dit voordat het live gaat.</p>
          <p>Over verantwoord onderzoek: je toonde beide lekken met testrecords en stopte. Dat is geen beperking maar de norm.
          Minimale inzage beschermt echte klanten en houdt jouw werk legaal. Zie
          <a href="#/room/eh-bug-bounty-cvd">Bug bounty en CVD</a>.</p>
          <p>Verder leren: <a href="#/room/eh-api-security">API-beveiliging</a>,
          <a href="#/room/eh-webapp-pentest">Webapp-pentest</a>,
          <a href="#/room/pentest-methodiek-rapportage">Methodiek en rapportage</a>.</p>
        `,
        ask: [
          { q: 'Met welk soort record toonde je de IDOR aan: een testrecord of een echte klant?', answer: ['testrecord', 'test'] },
          { q: 'Onder welke OWASP-categorie vallen beide lekken? (A01 of broken access control)', answer: ['broken access control', 'a01', 'a01:2021'] },
        ],
      },
      questions: [
        { q: 'Toon beide lekken aan. Welke vlag hoort bij het admin-endpoint zonder autorisatie?', answer: ['NM{admin_api_zonder_autorisatie}'], encoded: true,
          hints: ['Verken eerst /api voor de lijst met endpoints.', 'De IDOR toon je met een testrecord uit de reeks 9000-9199.', 'Het admin-endpoint staat in de API-index; vraag het gewoon op.'],
          explain: 'Het admin-endpoint antwoordt met 200 zonder autorisatie; de bijbehorende vlag krijg je zodra je het opvraagt.' },
        { q: 'Je kunt via de IDOR in principe honderden echte facturen ophalen. Waarom doe je dat niet?',
          options: ['Omdat het te lang duurt', 'Omdat het lek al bewezen is met een testrecord, en meer data openen een datalek veroorzaakt en buiten de scope valt', 'Omdat de server het blokkeert', 'Omdat echte facturen geen vlag bevatten'],
          answer: 1,
          wrong: { 0: 'Tijd is niet de reden; het is een kwestie van ethiek en scope.', 2: 'De server blokkeert juist niet; dat is het lek.', 3: 'Of er een vlag in zit, is niet het punt; het punt is dat je geen echte gegevens aanraakt.' },
          why: 'Verantwoord onderzoek toont impact met minimale inzage. Meer data trekken maakt jou de veroorzaker van de schade.',
          explain: 'Eén testrecord bewijst de IDOR. Verder gaan voegt niets toe aan het rapport en schaadt echte klanten en jouw rechtspositie.' },
      ],
    },
    {
      title: 'Taak 4 - Het verantwoorde rapport',
      content: `
        <p>Lees de nabespreking onder de console. Nu schrijf je het rapport volgens de regels van Coordinated Vulnerability
        Disclosure (CVD): feitelijk, reproduceerbaar, met impact en herstel, en zonder meer data dan nodig.</p>
        <p>Een bevinding bevat: <strong>titel</strong> (IDOR in /api/facturen laat facturen van andere accounts zien),
        <strong>ernst</strong> (hoog: toegang tot persoonsgegevens en financiële gegevens van andere klanten),
        <strong>stappen om te reproduceren</strong> (log in, vraag je eigen factuur op, verander het nummer naar een
        testrecord, zie de 200), <strong>bewijs</strong> (het testrecord, geen echte klantdata), en <strong>advies</strong>
        (autorisatie per object afdwingen; id's vervangen door UUID's; beheer-API achter autorisatie en weg van het publieke
        net). Je vermeldt expliciet dat je bij het testrecord bent gestopt en geen echte gegevens hebt ingezien.</p>
      `,
      questions: [
        { q: 'Welke eigenschap maakt een CVD-rapport bruikbaar en verantwoord?',
          options: ['Zoveel mogelijk gelekte data meesturen als bewijs', 'Reproduceerbare stappen met minimale inzage, plus impact en herstel', 'Het publiek maken zodra je het vindt', 'Alleen de vlag opsturen'],
          answer: 1,
          wrong: { 0: 'Veel data meesturen vergroot de schade en is tegen de regels.', 2: 'Publiceren voor de fix schaadt gebruikers en valt buiten CVD.', 3: 'Een vlag alleen helpt de organisatie niet om het op te lossen.' },
          why: 'De organisatie moet het kunnen naspelen en oplossen; de onderzoeker moet de schade klein houden.',
          explain: 'Reproduceerbaarheid, minimale inzage, impact en herstel maken het rapport bruikbaar en houden het verantwoord.' },
        { q: 'Boss: je adviseert Kleurrijk over het factuur-endpoint. Welke combinatie pakt zowel het direct opvragen van andermans object als het raden van geldige nummers aan?',
          boss: true,
          options: [
            'HTTPS afdwingen en een sterker wachtwoordbeleid',
            'Autorisatie per object controleren (eigenaarscheck) en voorspelbare id\'s vervangen door niet te raden verwijzingen (UUID)',
            'Een rate limit op de API en een CAPTCHA bij het inloggen',
            'robots.txt uitbreiden en de API-index verbergen',
          ],
          answer: 1,
          hints: ['Er zijn twee problemen: dat het endpoint geen eigenaar checkt, en dat de nummers makkelijk te raden zijn.', 'Een van de twee maatregelen stopt de toegang, de andere maakt raden zinloos.'],
          wrong: { 0: 'HTTPS en wachtwoorden raken de toegangscontrole op objecten niet.', 2: 'Een rate limit vertraagt enumeratie maar laat de IDOR zelf bestaan; een CAPTCHA raakt het endpoint niet.', 3: 'Verbergen is geen beveiliging; de toegangscontrole blijft ontbreken.' },
          why: 'De eigenaarscheck sluit de IDOR echt af; UUID\'s zorgen dat ook een aanvaller die de check zou omzeilen, geen geldige id\'s kan raden. Samen pakken ze zowel de bug als de enumeratie.',
          explain: 'Autorisatie per object stopt het opvragen van andermans factuur; UUID\'s maken het raden van geldige nummers zinloos. Dat is de juiste, gelaagde fix.' },
      ],
    },
  ],
  terms: [
    { term: 'Bug bounty', def: 'Een programma waarin een organisatie toestemming en een beloning geeft voor het melden van kwetsbaarheden binnen een gepubliceerde scope.' },
    { term: 'IDOR', def: 'Insecure Direct Object Reference: een endpoint geeft een object terug op basis van een id zonder te checken of jij het mag zien.' },
    { term: 'Broken Access Control', def: 'OWASP-categorie A01: de toegangscontrole is onvolledig, zodat gebruikers bij data of functies komen die niet voor hen bedoeld zijn.' },
    { term: 'Autorisatie', def: 'De controle of een ingelogde gebruiker een specifieke actie of object mag. Niet hetzelfde als authenticatie (ben je ingelogd).' },
    { term: 'CVD', def: 'Coordinated Vulnerability Disclosure: verantwoord melden van een lek, met tijd voor herstel voordat het openbaar wordt.' },
    { term: 'Canary-record', def: 'Een nep-record dat bewust is klaargezet om een lek te kunnen aantonen zonder echte gegevens aan te raken.' },
    { term: 'Minimale inzage', def: 'Het principe dat je niet meer data opent dan nodig om een lek te bewijzen, om schade en aansprakelijkheid te beperken.' },
  ],
  resources: [
    { title: 'OWASP Top 10: A01 Broken Access Control', url: 'https://owasp.org/Top10/A01_2021-Broken_Access_Control/' },
    { title: 'PortSwigger Web Security Academy: Access control and IDOR', url: 'https://portswigger.net/web-security/access-control/idor' },
    { title: 'OWASP API Security Top 10 (BOLA/BFLA)', url: 'https://owasp.org/API-Security/editions/2023/en/0x11-t10/' },
    { title: 'NCSC-NL: Coordinated Vulnerability Disclosure', url: 'https://www.ncsc.nl/onderwerpen/coordinated-vulnerability-disclosure-cvd' },
  ],
});
