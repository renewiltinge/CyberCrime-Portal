/* Room: Bug bounty en responsible disclosure */
CS.registerRoom({
  id: 'eh-bug-bounty-cvd',
  path: 'ethical-hacker',
  order: 8,
  title: 'Bug bounty en responsible disclosure',
  icon: '🐞',
  difficulty: 'Gemiddeld',
  minutes: 90,
  level: 'Praktijk',
  checked: '2026-12-17',
  summary: 'Van programma lezen tot beloning: hoe bug-bountyplatforms werken, hoe je scope en regels leest, hoe je een webdoel passief verkent, waarom de meeste "header-meldingen" niets opleveren, hoe je een rapport schrijft dat wordt geaccepteerd, en hoe je in Nederland verantwoord meldt zonder programma.',
  objectives: [
    'Uitleggen hoe HackerOne, Bugcrowd, Intigriti en YesWeHack werken, en het verschil tussen een bug-bountyprogramma en een VDP',
    'Een programmapagina lezen: in scope, out of scope, verboden testtypes en safe harbour',
    'Een recon-workflow voor een webdoel opzetten met subdomeinen, archieven, JavaScript-bestanden en parameters, binnen de scope',
    'Beoordelen welke bevindingen een programma accepteert en waarom duplicates en N/A ontstaan',
    'Een rapport schrijven met titel, samenvatting, reproductiestappen, impact, bewijs en advies, en de ernst onderbouwen met CVSS',
    'Zonder programma verantwoord melden via security.txt, de NCSC-leidraad CVD of het DIVD, en weten wat je nooit doet',
  ],
  tasks: [
    {
      title: 'Taak 1 — Hoe bug bounty werkt',
      content: `
        <p>Een bug-bountyprogramma is een openbare uitnodiging: "vind lekken in onze systemen, meld ze bij ons, en als ze
        geldig zijn, betalen we je." Vergelijk het met een prijsvraag waarbij alleen de eerste goede inzending wint. Het
        is een van de weinige manieren waarop je zonder dienstverband legaal echte productiesystemen mag testen, maar
        alleen binnen de regels van dat programma.</p>

        <h3>De platforms</h3>
        <p>De meeste programma's lopen via een platform dat de meldingen ontvangt, beoordeelt en uitbetaalt:</p>
        <ul>
          <li><strong>HackerOne</strong> (Verenigde Staten): het grootste platform, met veel bekende techbedrijven en overheden.</li>
          <li><strong>Bugcrowd</strong> (Verenigde Staten): bekend om zijn <em>Vulnerability Rating Taxonomy</em> (VRT), een lijst die per soort fout een prioriteit (P1 tot P5) voorstelt.</li>
          <li><strong>Intigriti</strong> (België): Europees platform, met veel Nederlandse en Belgische programma's.</li>
          <li><strong>YesWeHack</strong> (Frankrijk): Europees platform, ook met veel overheidsprogramma's.</li>
        </ul>
        <p>Daarnaast hebben sommige organisaties een eigen programma op hun website, zonder platform.</p>

        <h3>Programma of VDP?</h3>
        <ul>
          <li>Een <strong>bug-bountyprogramma (BBP)</strong> betaalt geld per geldige melding, afhankelijk van de ernst.</li>
          <li>Een <strong>vulnerability disclosure program (VDP)</strong> nodigt uit tot melden maar betaalt niet; je krijgt
          hooguit een vermelding in een "hall of fame" of een bedankje. In Nederland is dat de gebruikelijke vorm: een
          CVD-beleid is in feite een VDP.</li>
          <li>Programma's zijn <strong>openbaar</strong> (iedereen mag meedoen) of <strong>privé</strong> (alleen op
          uitnodiging, vaak na goede eerdere meldingen). Privéprogramma's hebben minder concurrentie.</li>
        </ul>

        <h3>Wat er met je melding gebeurt</h3>
        <p>Na het indienen beoordeelt een <strong>triageteam</strong> (van het platform of de organisatie) je melding. De
        uitkomsten die je het vaakst ziet:</p>
        <table>
          <thead><tr><th>Status</th><th>Betekenis</th><th>Gevolg</th></tr></thead>
          <tbody>
            <tr><td><strong>Triaged / geaccepteerd</strong></td><td>Geldig en nieuw; gaat naar de organisatie.</td><td>Beloning als het programma betaalt.</td></tr>
            <tr><td><strong>Duplicate</strong></td><td>Geldig, maar iemand anders meldde het eerder.</td><td>Meestal geen beloning.</td></tr>
            <tr><td><strong>Informative</strong></td><td>Klopt, maar heeft te weinig impact om te herstellen of te belonen.</td><td>Geen beloning, meestal geen strafpunten.</td></tr>
            <tr><td><strong>Not applicable (N/A)</strong></td><td>Geen echte kwetsbaarheid, buiten scope, of in strijd met de regels.</td><td>Geen beloning; op platforms als HackerOne kost het reputatie.</td></tr>
          </tbody>
        </table>

        <h3>Realistische verwachtingen</h3>
        <p>Veel beginners verwachten snel geld. De werkelijkheid: de bekende programma's worden door duizenden mensen
        getest, de eenvoudige fouten zijn allang gemeld, en een groot deel van de eerste meldingen eindigt als duplicate of
        N/A. Wie volhoudt, kiest een paar programma's, leert die applicaties door en door kennen en zoekt naar logische
        fouten die scanners niet vinden. Bug bounty is een geweldige leerschool en een mooie aanvulling op je portfolio,
        maar voor de meesten geen vast inkomen.</p>
      `,
      questions: [
        { q: 'Je melding is geldig, maar iemand anders meldde hetzelfde lek een dag eerder. Welke status krijg je meestal?', answer: ['duplicate', 'dupe', 'dubbel', 'dubbele melding'],
          hints: ['Kijk in de tabel met statussen.', 'Het Engelse woord voor "dubbel".'],
          wrong: { '/n\\/?a|not applicable/i': 'N/A betekent dat het geen geldige of toegestane melding is; jouw melding was wel geldig.', 'informative': 'Informative gaat over te weinig impact, niet over een eerdere melder.' },
          why: 'Duplicates zijn de belangrijkste reden waarom beginners weinig verdienen; je wint ze alleen door sneller of dieper te zijn dan anderen.',
          explain: 'Een geldige melding die eerder door iemand anders is gedaan, wordt een duplicate.' },
        { q: 'Welk platform gebruikt de Vulnerability Rating Taxonomy (VRT) met prioriteiten van P1 tot P5?', options: ['HackerOne', 'Bugcrowd', 'Intigriti', 'YesWeHack'], answer: 1,
          wrong: { 0: 'HackerOne werkt vooral met CVSS en een eigen ernstschaal.', 2: 'Intigriti is een Europees platform; de VRT is van een ander.', 3: 'YesWeHack is Frans; de VRT is van een Amerikaans platform.' },
          explain: 'De VRT is van Bugcrowd.' },
        { q: 'Een organisatie nodigt uit tot melden, belooft geen aangifte te doen bij goed gedrag, maar betaalt niet. Wat heeft ze?', options: ['Een vulnerability disclosure program (VDP)', 'Een privé bug-bountyprogramma', 'Een red-teamopdracht', 'Een pentestcontract'], answer: 0,
          wrong: { 1: 'Een bug-bountyprogramma betaalt per geldige melding, ook als het privé is.', 2: 'Een red-teamopdracht is een betaalde opdracht met een getekend contract.', 3: 'Een pentestcontract is een opdracht aan een vaste partij, geen openbare uitnodiging.' },
          explain: 'Een VDP of CVD-beleid nodigt uit tot melden zonder geldbeloning.' },
      ],
    },

    {
      title: 'Taak 2 — Een programma en de scope lezen',
      tryFirst: true,
      intro: '<p>Hieronder staat de programmapagina van het fictieve bug-bountyprogramma van Tulpwinkel B.V. In het lab staat de scope ervan. Controleer voor vier domeinen of je ze mag testen, en beantwoord de vragen met de programmatekst. De uitleg over safe harbour en verboden testtypes staat in de ingeklapte tekst.</p><pre><code>Tulpwinkel B.V. — bug-bountyprogramma (fictief)\n\nIn scope\n  *.winkel.nm.lab          alle subdomeinen\n  api.winkel.nm.lab        REST-API (ook apart genoemd)\nOut of scope\n  status.winkel.nm.lab     statuspagina van een externe leverancier\n  alles van derden (betaalprovider, chatwidget)\n\nNiet toegestaan\n  - denial of service en belastingtests\n  - social engineering en phishing van medewerkers\n  - fysieke toegang tot kantoren\n  - geautomatiseerde scans boven 5 verzoeken per seconde\n  - gegevens van andere klanten inzien; gebruik twee eigen testaccounts\nNiet belonen we\n  - ontbrekende security-headers zonder aantoonbare impact\n  - versienummers in headers\n\nSafe harbour: houd je je aan deze regels, dan doen wij geen aangifte\nen beschouwen wij je onderzoek als geautoriseerd.\nVermeld in elk verzoek de header X-Bugbounty: &lt;je gebruikersnaam&gt;.</code></pre>',
      content: `
        <p>Een programmapagina is je opdrachtbrief. Bij een pentest teken je een contract; bij bug bounty accepteer je de
        regels van het programma. Wat erin staat, is de grens van je toestemming. Lees hem dus helemaal, ook de kleine
        lettertjes, en lees hem opnieuw als het programma wordt bijgewerkt.</p>

        <h3>In scope en out of scope</h3>
        <ul>
          <li>Een <strong>wildcard</strong> als <code>*.winkel.nm.lab</code> betekent: subdomeinen van
          <code>winkel.nm.lab</code>. Een ander domein dat er alleen op lijkt, zoals <code>winkel-partner.nm.lab</code>, valt
          er niet onder.</li>
          <li><strong>Uitsluitingen gaan voor.</strong> Staat een subdomein onder out of scope, dan test je het niet, ook al
          valt het onder de wildcard. In de scope-checker schrijf je zo'n uitsluiting met een <code>!</code> ervoor.</li>
          <li><strong>Diensten van derden</strong> (betaalprovider, chatwidget, hosting) zijn bijna altijd uitgesloten: de
          organisatie kan geen toestemming geven voor systemen die niet van haar zijn. Wijst een subdomein via DNS naar een
          externe dienst, bedenk dan eerst van wie het systeem erachter is.</li>
          <li>Twijfel je? Vraag het via het platform voordat je test. Testen en achteraf vragen werkt niet.</li>
        </ul>

        <h3>Verboden testtypes</h3>
        <p>Vrijwel elk programma verbiedt denial of service, social engineering, fysieke toegang en het inzien van
        gegevens van echte klanten. Veel programma's stellen een maximum aan het aantal verzoeken per seconde, en sommige
        vragen je een eigen header mee te sturen, zodat ze jouw verkeer kunnen herkennen. Houd je daaraan: het is ook in je
        eigen belang, want zo kan de organisatie jouw tests onderscheiden van een echte aanval.</p>

        <h3>Safe harbour</h3>
        <p>Een <strong>safe-harbourclausule</strong> is de belofte van de organisatie dat ze geen juridische stappen neemt
        zolang je je aan de regels houdt, en dat ze je onderzoek als geautoriseerd beschouwt. In Nederland bindt zo'n
        belofte het Openbaar Ministerie niet, maar een duidelijke toestemming van de rechthebbende maakt dat je niet
        "wederrechtelijk" handelt, en het OM weegt het mee. Ga je buiten de regels, dan vervalt de bescherming.</p>

        <h3>Twee eigen testaccounts</h3>
        <p>Veel lekken gaan over toegang tot gegevens van een ander (bijvoorbeeld een IDOR, zie de room
        <code>owasp-top-10</code>). Die toon je nooit aan met het account van een echte klant. Je maakt twee eigen
        accounts, A en B, en laat zien dat A de gegevens van B kan zien. Zo bewijs je het lek zonder iemands privacy te
        schenden.</p>
      `,
      lab: {
        type: 'scope',
        scope: ['*.winkel.nm.lab', 'api.winkel.nm.lab', '!status.winkel.nm.lab'],
        test: ['shop.winkel.nm.lab', 'status.winkel.nm.lab', 'winkel-partner.nm.lab', 'api.winkel.nm.lab'],
      },
      questions: [
        { q: 'Welk subdomein valt wel onder de wildcard, maar is toch uitgesloten?', answer: ['status.winkel.nm.lab'],
          hints: ['Kijk in de programmatekst onder "Out of scope".', 'Het is de statuspagina van een externe leverancier.'],
          wrong: { 'winkel-partner.nm.lab': 'Dat domein valt helemaal niet onder de wildcard; het is geen subdomein van winkel.nm.lab. Gevraagd is een uitgesloten subdomein.' },
          why: 'Een uitsluiting gaat altijd voor een wildcard; wie dat mist, test buiten zijn toestemming.',
          explain: 'status.winkel.nm.lab is uitgesloten omdat het van een externe leverancier is.' },
        { q: 'Waarom valt winkel-partner.nm.lab buiten scope?', options: [
            'Het is geen subdomein van winkel.nm.lab, maar een ander domein dat erop lijkt',
            'Omdat het in de lijst "Niet toegestaan" staat',
            'Omdat het een API is',
            'Het valt wel binnen scope'],
          answer: 0,
          wrong: { 1: 'Die lijst gaat over testtypes, niet over domeinen.', 2: 'Er is niets wat erop wijst dat het een API is; de API van het programma is api.winkel.nm.lab.', 3: 'De wildcard dekt alleen subdomeinen van winkel.nm.lab.' },
          explain: 'Een wildcard *.winkel.nm.lab dekt namen die eindigen op .winkel.nm.lab; winkel-partner.nm.lab doet dat niet.' },
        { q: 'Hoeveel verzoeken per seconde mag een geautomatiseerde scan maximaal doen in dit programma?', answer: ['5', 'vijf'],
          hints: ['Kijk in de programmatekst onder "Niet toegestaan".'],
          explain: 'Het programma verbiedt geautomatiseerde scans boven 5 verzoeken per seconde.' },
        { q: 'Welke header moet je volgens het programma in elk verzoek meesturen?', answer: ['X-Bugbounty', 'x-bugbounty:', 'X-Bugbounty: <je gebruikersnaam>'],
          hints: ['Kijk helemaal onderaan de programmatekst.', 'Het is een eigen header die met X- begint.'],
          explain: 'Het programma vraagt de header X-Bugbounty met je gebruikersnaam, zodat jouw verkeer herkenbaar is.' },
      ],
    },

    {
      title: 'Taak 3 — Recon op een webdoel',
      tryFirst: true,
      intro: '<p>Het lab is een bouwer voor zoekmachine-dorks op het domein <code>winkel.nm.lab</code>. Stel een paar zoekopdrachten samen: alleen pagina\'s van dit domein, alleen PDF-bestanden, en pagina\'s met "login" in de URL. Beantwoord daarna de vragen; de uitleg over de hele recon-workflow staat eronder.</p>',
      content: `
        <p>Bij een pentest krijg je vaak een lijst met systemen. Bij bug bounty krijg je een wildcard, en de kunst is
        juist om de delen te vinden waar anderen nog niet keken. Recon is daarom de helft van het werk. De basisregel:
        <strong>alles wat je verzamelt, toets je aan de scope</strong> voordat je er actief iets mee doet.</p>

        <h3>1. Subdomeinen vinden</h3>
        <ul>
          <li><strong>Certificate Transparency (CT):</strong> elk publiek vertrouwd TLS-certificaat wordt in openbare logs
          geregistreerd. Wie in die logs zoekt (bijvoorbeeld via crt.sh), ziet welke hostnamen een organisatie ooit een
          certificaat gaf, ook vergeten testomgevingen. Dit is passief: je raakt het doel niet aan.</li>
          <li><strong>Passieve DNS en verzameltools:</strong> tools als <code>subfinder</code> en <code>amass</code>
          combineren veel openbare bronnen tot één lijst.</li>
          <li><strong>Controleren wat leeft:</strong> pas daarna kijk je welke namen echt een webserver hebben, en dan wel
          binnen de snelheidslimiet van het programma.</li>
        </ul>

        <h3>2. Archieven en zoekmachines</h3>
        <p>De <strong>Wayback Machine</strong> van het Internet Archive bewaart oude versies van websites. Oude URL's
        laten paden zien die niet meer gelinkt zijn maar soms nog werken: een vergeten beheerpagina of een oude API-versie.
        Zoekmachines vinden met <strong>dorks</strong> (zoekopdrachten met operatoren) bestanden en pagina's die per ongeluk
        zijn geïndexeerd:</p>
        <table>
          <thead><tr><th>Operator</th><th>Doet</th><th>Voorbeeld</th></tr></thead>
          <tbody>
            <tr><td><code>site:</code></td><td>alleen resultaten van dit domein (en subdomeinen)</td><td><code>site:winkel.nm.lab</code></td></tr>
            <tr><td><code>-site:</code></td><td>een (sub)domein uitsluiten</td><td><code>site:winkel.nm.lab -site:www.winkel.nm.lab</code></td></tr>
            <tr><td><code>filetype:</code> of <code>ext:</code></td><td>alleen een bepaald bestandstype</td><td><code>site:winkel.nm.lab filetype:pdf</code></td></tr>
            <tr><td><code>inurl:</code></td><td>woord in de URL</td><td><code>site:winkel.nm.lab inurl:login</code></td></tr>
            <tr><td><code>intitle:</code></td><td>woord in de paginatitel</td><td><code>site:winkel.nm.lab intitle:"index of"</code></td></tr>
          </tbody>
        </table>

        <h3>3. JavaScript-bestanden lezen</h3>
        <p>Moderne webapps sturen veel logica naar de browser in JavaScript-bestanden. Daarin staan vaak API-paden,
        namen van functies die alleen beheerders zien, en soms per ongeluk een sleutel of een intern hostnaam. Je leest ze
        gewoon in de ontwikkelaarstools van je browser of met een proxy als Burp Suite. Vind je een sleutel, dan
        <strong>meld</strong> je hem; je gebruikt hem niet om "even te kijken" wat je ermee kunt.</p>

        <h3>4. Parameters</h3>
        <p>Elke parameter in een URL of formulier (<code>?id=</code>, <code>?redirect=</code>, <code>?bestand=</code>) is
        een plek waar de applicatie invoer verwerkt. Verzamel ze uit je archiefresultaten, je JavaScript en je eigen
        browsen. Een lijst parameters per functie is het startpunt voor je tests, bijvoorbeeld op toegangscontrole met je
        twee testaccounts.</p>

        <div class="callout warn">
          <strong>Opsec en ethiek:</strong> passieve recon raakt het doel niet, maar wat je vindt kan gevoelig zijn
          (persoonsgegevens in een geïndexeerde PDF bijvoorbeeld). Download niet meer dan nodig, deel niets, en meld wat
          ernstig is. Gebruik dorks alleen voor domeinen die in scope zijn of van jezelf.
        </div>
      `,
      lab: { type: 'dork', domain: 'winkel.nm.lab' },
      questions: [
        { q: 'Welke operator beperkt zoekresultaten tot één domein?', answer: ['site:', 'site'],
          hints: ['Kijk in de eerste rij van de tabel.', 'Het Engelse woord voor een website.'],
          wrong: { '/inurl/i': 'inurl: zoekt een woord in de URL, maar beperkt niet tot een domein.' },
          explain: 'site: beperkt de resultaten tot een domein en zijn subdomeinen.' },
        { q: 'In welke openbare logs vind je hostnamen waarvoor een organisatie ooit een TLS-certificaat kreeg? Geef de Engelse naam.', answer: ['Certificate Transparency', 'certificate transparency logs', 'CT', 'ct logs', 'ct-logs'],
          hints: ['Het is de eerste bron onder "Subdomeinen vinden".', 'De afkorting is CT.'],
          wrong: { '/wayback/i': 'De Wayback Machine bewaart oude webpagina\'s, geen certificaatregistraties.', '/crt\\.?sh/i': 'crt.sh is een zoekdienst op deze logs; gevraagd is de naam van de logs zelf.' },
          why: 'CT-logs vinden vergeten test- en acceptatieomgevingen zonder dat je het doel aanraakt.',
          explain: 'Certificate Transparency-logs registreren alle publiek vertrouwde certificaten.' },
        { q: 'In een JavaScript-bestand van een in-scope app vind je een API-sleutel. Wat doe je?', options: [
            'De vondst melden met de plek waar hij staat, zonder de sleutel zelf te gebruiken',
            'De sleutel gebruiken om te kijken welke gegevens je ermee kunt ophalen, zodat de impact duidelijk is',
            'De sleutel delen in een forum om te vragen wat hij is',
            'Niets doen; JavaScript is toch openbaar'],
          answer: 0,
          wrong: { 1: 'Daarmee ga je verder dan nodig en raak je mogelijk gegevens of systemen van derden. Vraag het programma eerst of je de impact mag aantonen.', 2: 'Een sleutel delen is zelf een lek.', 3: 'Openbaar bereikbaar betekent niet dat de sleutel daar hoort; het kan een ernstige bevinding zijn.' },
          explain: 'Meld de sleutel en de vindplaats. Gebruik hem alleen als het programma dat uitdrukkelijk toestaat, en dan minimaal.' },
      ],
    },

    {
      title: 'Taak 4 — Wat levert wél iets op? Headers en lage impact',
      tryFirst: true,
      intro: '<p>Het lab beoordeelt de antwoordheaders van <code>shop.winkel.nm.lab</code>. Bekijk welke security-headers ontbreken en welke vlaggen de sessiecookie mist. Lees daarna de uitleg: waarom levert een melding "deze headers ontbreken" in de meeste programma\'s niets op, en wanneer wel?</p>',
      content: `
        <p>De headers die een webserver terugstuurt, vertellen veel over hoe zorgvuldig hij is ingericht. Een paar
        belangrijke:</p>
        <ul>
          <li><strong>Strict-Transport-Security (HSTS):</strong> dwingt de browser om alleen HTTPS te gebruiken.</li>
          <li><strong>Content-Security-Policy (CSP):</strong> bepaalt van welke bronnen scripts mogen komen; beperkt de schade van XSS.</li>
          <li><strong>X-Content-Type-Options: nosniff:</strong> laat de browser het opgegeven bestandstype respecteren.</li>
          <li><strong>X-Frame-Options</strong> of de CSP-regel <code>frame-ancestors</code>: voorkomt dat de site in een frame van een ander wordt geladen (clickjacking).</li>
          <li><strong>Cookievlaggen:</strong> <code>HttpOnly</code> (JavaScript kan de cookie niet lezen), <code>Secure</code> (alleen over HTTPS) en <code>SameSite</code> (niet mee met verzoeken van andere sites).</li>
          <li><strong>Server</strong> en <strong>X-Powered-By</strong> verraden soms software en versie.</li>
        </ul>

        <h3>De headers van shop.winkel.nm.lab</h3>
        <pre><code>HTTP/1.1 200 OK
Server: Apache/2.4.29 (Ubuntu)
X-Powered-By: PHP/7.2.24
Content-Type: text/html; charset=UTF-8
Set-Cookie: PHPSESSID=9f2c41ab7e; path=/
Set-Cookie: taal=nl; path=/; Secure
X-Frame-Options: SAMEORIGIN</code></pre>

        <h3>Waarom dit meestal geen beloning oplevert</h3>
        <p>Het is verleidelijk om meteen te melden: "HSTS en CSP ontbreken, de sessiecookie heeft geen HttpOnly en de
        server toont zijn versie." Maar kijk naar de programmatekst uit taak 2: ontbrekende headers zonder aantoonbare
        impact en versienummers worden niet beloond. Dat is bij de meeste programma's zo. Zo'n melding wordt
        <strong>Informative</strong> of <strong>N/A</strong>, en elke scanner vindt hetzelfde in een seconde.</p>
        <p>Een ontbrekende maatregel is een <em>verzwakking</em>, geen lek. Hij wordt pas interessant als je hem kunt
        koppelen aan een echte aanval, een <strong>keten</strong>:</p>
        <ul>
          <li>Je vindt een echte XSS, én de sessiecookie mist <code>HttpOnly</code>. Dan kan een aanvaller via die XSS de
          sessie overnemen. Dat verhoogt de impact van de XSS-melding aanzienlijk.</li>
          <li>De beheerpagina mist bescherming tegen framing, én er is een gevoelige actie met één klik. Dan kun je een
          clickjacking-scenario laten zien.</li>
          <li>Een oud versienummer is pas relevant als je aantoont dat een bekende kwetsbaarheid van die versie hier
          werkelijk misbruikt kan worden; dat toon je binnen de regels en minimaal aan.</li>
        </ul>

        <div class="callout tip">
          <strong>Tip:</strong> noteer zwakke headers wel in je eigen recon-notities. Ze zeggen iets over hoe het team
          werkt, en ze zijn de bouwstenen van een keten die je later misschien vindt. In een <em>pentestrapport</em> neem je
          ze vaak wel op, als lage bevinding met advies; bij bug bounty bepaalt het programma wat telt.
        </div>
      `,
      lab: {
        type: 'headers',
        headers: 'HTTP/1.1 200 OK\nServer: Apache/2.4.29 (Ubuntu)\nX-Powered-By: PHP/7.2.24\nContent-Type: text/html; charset=UTF-8\nSet-Cookie: PHPSESSID=9f2c41ab7e; path=/\nSet-Cookie: taal=nl; path=/; Secure\nX-Frame-Options: SAMEORIGIN',
      },
      questions: [
        { q: 'Welke cookievlag zorgt ervoor dat JavaScript de PHPSESSID-cookie niet kan lezen, en ontbreekt hier?', answer: ['HttpOnly', 'http-only', 'httponly'],
          hints: ['Kijk naar de lijst met cookievlaggen.', 'De naam zegt: alleen via HTTP.'],
          wrong: { 'secure': 'Secure ontbreekt ook, maar die vlag gaat over HTTPS, niet over JavaScript.', 'samesite': 'SameSite gaat over verzoeken van andere sites.' },
          explain: 'HttpOnly maakt de cookie onleesbaar voor JavaScript; PHPSESSID heeft hem niet.' },
        { q: 'Welke PHP-versie lekt de server?', answer: ['7.2.24', 'PHP/7.2.24', 'php 7.2.24'],
          hints: ['Kijk naar de header X-Powered-By.'],
          wrong: { '2.4.29': 'Dat is de Apache-versie uit de Server-header.' },
          explain: 'X-Powered-By: PHP/7.2.24 verraadt de PHP-versie.' },
        { q: 'Je dient bij Tulpwinkel alleen in: "HSTS en CSP ontbreken." Wat is de meest waarschijnlijke uitkomst?', options: [
            'Informative of N/A: het programma beloont ontbrekende headers zonder aantoonbare impact niet',
            'Een hoge beloning, want twee headers ontbreken',
            'Duplicate, want headers worden altijd als eerste gemeld',
            'Triaged als kritiek'],
          answer: 0,
          wrong: { 1: 'Het aantal ontbrekende headers maakt geen verschil; de impact telt.', 2: 'Het kan best een duplicate zijn, maar de reden dat het niets oplevert, staat al in de programmaregels.', 3: 'Zonder aangetoonde aanval is er geen kritieke impact.' },
          why: 'Wie leert wat programma\'s niet belonen, verspilt geen tijd en houdt een goede reputatie op het platform.',
          explain: 'De programmatekst sluit ontbrekende headers zonder impact uit; zo\'n melding wordt Informative of N/A.' },
      ],
    },

    {
      title: 'Taak 5 — Het rapport en de ernst',
      tryFirst: true,
      intro: '<p>Je vond bij Tulpwinkel dat je met testaccount A de facturen van testaccount B kunt opvragen door een nummer in de URL te veranderen. Stel in het CVSS-lab de vector samen voor dit lek en vergelijk je uitkomst met de uitleg hieronder. Beantwoord daarna de vragen over het rapport.</p>',
      content: `
        <p>Een triager leest tientallen meldingen per dag. Een rapport dat hij in vijf minuten kan reproduceren, wordt
        sneller en beter beoordeeld. Een vaag rapport wordt teruggestuurd met vragen, of eindigt als N/A. De room
        <code>pentest-methodiek-rapportage</code> behandelt het pentestrapport; een bug-bountyrapport is korter en draait
        om één bevinding.</p>

        <h3>De zes onderdelen</h3>
        <ol>
          <li><strong>Titel:</strong> soort fout, plek en gevolg in één zin. Niet "IDOR gevonden!!", maar
          "IDOR op /api/v2/facturen/{id}: ingelogde gebruiker kan facturen van andere klanten lezen".</li>
          <li><strong>Samenvatting:</strong> twee of drie zinnen voor iemand die de techniek niet kent.</li>
          <li><strong>Stappen om te reproduceren:</strong> genummerd, met de exacte verzoeken, en met jouw twee
          testaccounts. Iemand anders moet het zonder vragen kunnen nadoen.</li>
          <li><strong>Impact:</strong> wat kan een aanvaller hiermee, in de taal van het bedrijf? "Alle facturen van alle
          klanten, met naam, adres en bestelling, zijn leesbaar voor iedere ingelogde gebruiker."</li>
          <li><strong>Bewijs:</strong> het verzoek en antwoord (bij voorkeur als tekst), screenshots of een korte video.
          Alleen gegevens van je eigen testaccounts.</li>
          <li><strong>Advies:</strong> kort en concreet, bijvoorbeeld "controleer bij elk verzoek of de factuur bij de
          ingelogde gebruiker hoort".</li>
        </ol>

        <h3>De ernst onderbouwen met CVSS</h3>
        <p>Veel programma's vragen een CVSS-score. De meeste werken nog met CVSS v3.1; sommige platforms ondersteunen ook
        al CVSS 4.0. De room <code>kwetsbaarheden-cvss</code> legt alle metrieken uit. Voor deze IDOR:</p>
        <ul>
          <li>Via internet bereikbaar: <strong>AV:N</strong>. Geen bijzondere voorwaarden: <strong>AC:L</strong>.</li>
          <li>Je moet ingelogd zijn als gewone klant: <strong>PR:L</strong>. Geen actie van een slachtoffer nodig: <strong>UI:N</strong>.</li>
          <li>Je blijft binnen dezelfde applicatie: <strong>S:U</strong>.</li>
          <li>Je kunt alle facturen lezen: <strong>C:H</strong>. Niets wijzigen of platleggen: <strong>I:N</strong>, <strong>A:N</strong>.</li>
        </ul>
        <p>Dat geeft <code>CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N</code>, een basisscore van <strong>6.5</strong>
        (Medium). Zou je met hetzelfde lek facturen van anderen ook kunnen <em>wijzigen</em>, dan wordt integriteit
        <strong>I:H</strong> en stijgt de score naar 8.1. De ernstklassen van CVSS v3.1: 0.1–3.9 Low, 4.0–6.9 Medium,
        7.0–8.9 High en 9.0–10.0 Critical.</p>

        <h3>Eerlijk scoren</h3>
        <p>Overdrijf niet. Een triager die ziet dat je C:H claimt terwijl je één e-mailadres kunt zien, past de score aan
        en vertrouwt je volgende melding minder. Kun je iets niet aantonen, schrijf dan "mogelijk" en leg uit waarom,
        zonder het zelf verder uit te proberen buiten de regels.</p>

        <h3>Na het indienen</h3>
        <p>Reageer snel en vriendelijk op vragen. Publiceren over je vondst mag pas als het programma openbaarmaking
        toestaat, meestal pas na herstel en soms helemaal niet.</p>
      `,
      lab: { type: 'cvss', vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N' },
      questions: [
        { q: 'Welke waarde krijgt Privileges Required (PR) bij deze IDOR, waarvoor je als gewone klant ingelogd moet zijn?', answer: ['L', 'PR:L', 'low'],
          hints: ['Kijk in de opsomming onder "De ernst onderbouwen met CVSS".', 'Een gewone gebruiker heeft lage rechten.'],
          wrong: { 'n': 'PR:N betekent dat je helemaal niet hoeft in te loggen; hier moet dat wel.', 'h': 'PR:H betekent beheerdersrechten; een gewone klant is genoeg.' },
          explain: 'Een gewoon klantaccount is nodig: PR:L.' },
        { q: 'Welke basisscore hoort bij de vector voor het lezen van andermans facturen?', answer: ['6.5', '6,5'],
          hints: ['De score staat in de uitleg; je kunt hem ook in het lab narekenen.'],
          wrong: { '8.1': 'Dat is de score als je facturen ook kunt wijzigen (I:H).', '/^7\\.5|^7,5/': 'Die score hoort bij een lek zonder inlog (PR:N); hier moet je ingelogd zijn.' },
          explain: 'AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N geeft 6.5 (Medium).' },
        { q: 'Welke titel past het best bij dit rapport?', options: [
            'IDOR op /api/v2/facturen/{id}: ingelogde gebruiker kan facturen van andere klanten lezen',
            'Kritiek lek gevonden!!!',
            'Facturen',
            'Mogelijke security issue, graag naar kijken'],
          answer: 0,
          wrong: { 1: 'Geen soort fout, geen plek en geen gevolg; de uitroeptekens helpen ook niet.', 2: 'Eén woord zegt de triager niets.', 3: 'Te vaag: wat, waar en met welk gevolg?' },
          explain: 'Een goede titel noemt soort fout, plek en gevolg.' },
        { q: 'Boss — Vier onderzoekers melden dezelfde IDOR bij Tulpwinkel. Welke melding wordt het snelst geaccepteerd én blijft binnen de regels?', boss: true, options: [
            'Reproductiestappen met twee eigen testaccounts, verzoek en antwoord als tekst, vector AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N met uitleg, en een concreet advies',
            'Een screenshot van de facturen van vijf echte klanten als bewijs, met de score 9.8 omdat "alle klanten getroffen zijn"',
            'Een script dat alle factuurnummers afloopt en 12.000 facturen opslaat om de omvang aan te tonen, met de score 6.5',
            'De vector AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:N, omdat je met de URL ook zonder inlog misschien wel iets kunt, zonder reproductiestappen'],
          answer: 0,
          wrong: { 1: 'Echte klantgegevens inzien is in strijd met de regels, en 9.8 gaat uit van PR:N en volledige impact op C, I en A; dat klopt niet.', 2: 'De score klopt, maar massaal facturen downloaden is niet proportioneel, schendt de snelheidslimiet en maakt jou tot een datalek.', 3: 'Een score op een vermoeden, zonder stappen, wordt teruggestuurd; PR:N en I:H zijn niet aangetoond.' },
          why: 'Een triager beloont een melding die reproduceerbaar, eerlijk gescoord en binnen de regels is; elk van die drie kan een melding laten mislukken.',
          explain: 'Alleen de eerste combineert eigen testaccounts, een kloppende vector en reproduceerbare stappen met advies.' },
      ],
    },

    {
      title: 'Taak 6 — CVD in Nederland en wat je nooit doet',
      content: `
        <p>Niet elke organisatie heeft een bug-bountyprogramma. Vind je toch iets, bijvoorbeeld omdat je het toevallig
        tegenkwam, dan is <strong>Coordinated Vulnerability Disclosure (CVD)</strong> de weg. In de room
        <code>eh-de-carriere</code> las je over de wet en het OM-beleid; hier gaat het om de praktijk van het melden.</p>

        <h3>Waar meld je?</h3>
        <ol>
          <li><strong>security.txt:</strong> veel organisaties zetten op <code>/.well-known/security.txt</code> een klein
          tekstbestand (standaard RFC 9116) met een contactadres (<code>Contact:</code>), een vervaldatum
          (<code>Expires:</code>) en vaak een link naar hun beleid (<code>Policy:</code>). De room
          <code>kwetsbaarheden-cvss</code> laat er een zien.</li>
          <li><strong>Een CVD-beleid op de website:</strong> zoek naar "responsible disclosure" of "kwetsbaarheid melden".
          Lees de regels; ze vervangen hier het programma.</li>
          <li><strong>Het NCSC:</strong> meldingen over systemen van de Rijksoverheid en vitale aanbieders kun je bij het
          Nationaal Cyber Security Centrum doen; het NCSC kan ook bemiddelen als een organisatie niet reageert. Het NCSC
          publiceerde de <strong>Leidraad CVD</strong> die veel Nederlandse organisaties volgen.</li>
          <li><strong>Het DIVD:</strong> het Dutch Institute for Vulnerability Disclosure is een Nederlandse stichting
          van vrijwillige onderzoekers die internet onderzoekt op bekende, ernstige kwetsbaarheden en de eigenaren
          waarschuwt. Het is een mooie plek om ervaring op te doen met verantwoord melden in teamverband.</li>
        </ol>

        <h3>Hoe ziet een CVD-traject eruit?</h3>
        <p>Je meldt vertrouwelijk, met dezelfde onderdelen als in taak 5. De organisatie bevestigt de ontvangst en
        werkt aan herstel. Je spreekt samen een termijn af voordat er iets openbaar wordt; in veel CVD-beleid staat een
        hersteltermijn van ongeveer 60 dagen, maar ingewikkelde problemen (bijvoorbeeld in hardware) kunnen langer duren.
        Na herstel mag je, in overleg, publiceren of krijg je een vermelding.</p>

        <h3>Wat je nooit doet</h3>
        <ul>
          <li><strong>Data downloaden</strong> of bewaren, ook niet "als bewijs". Eén record van je eigen account of een
          onleesbaar gemaakt fragment is genoeg.</li>
          <li><strong>Doorpakken:</strong> met een gevonden wachtwoord, sleutel of toegang verder het netwerk in gaan,
          rechten verhogen of andere systemen proberen.</li>
          <li><strong>Denial of service</strong> of iets doen wat de dienst kan verstoren (art. 138b Sr).</li>
          <li><strong>Social engineering</strong> of phishing van medewerkers zonder uitdrukkelijke toestemming.</li>
          <li><strong>Gegevens wijzigen of wissen</strong> (art. 350a Sr), ook niet om te laten zien dat het kan.</li>
          <li><strong>Openbaar maken</strong> voordat de organisatie kon herstellen, of dreigen met openbaarmaking om geld
          te vragen. Dat laatste is afpersing, geen bug bounty.</li>
        </ul>

        <div class="callout danger">
          <strong>De kernregel:</strong> toon het bestaan van het lek aan met zo min mogelijk toegang, stop dan, en
          meld. Alles daarna is aan de organisatie.
        </div>
      `,
      lab: {
        type: 'ordering',
        prompt: 'Zet de stappen van een verantwoorde melding zonder bug-bountyprogramma in de juiste volgorde.',
        items: [
          { id: 'publiceer', label: 'Na herstel, in overleg, publiceren of een vermelding krijgen' },
          { id: 'zoek', label: 'security.txt of het CVD-beleid van de organisatie zoeken en lezen' },
          { id: 'stop', label: 'Het lek minimaal aantonen en dan stoppen' },
          { id: 'termijn', label: 'Ontvangst laten bevestigen en een hersteltermijn afspreken' },
          { id: 'meld', label: 'Vertrouwelijk melden met reproductiestappen, impact en advies' },
        ],
        correct: ['stop', 'zoek', 'meld', 'termijn', 'publiceer'],
        flag: 'NM{melden_niet_doorpakken}',
        explain: 'Minimaal aantonen en stoppen, het beleid zoeken, vertrouwelijk melden, een termijn afspreken, en pas na herstel in overleg publiceren.',
      },
      questions: [
        { q: 'Welke vlag verschijnt als de stappen in de juiste volgorde staan?', answer: ['NM{melden_niet_doorpakken}'],
          hints: ['Je stopt eerst met testen voordat je iets anders doet.', 'Publiceren komt altijd als laatste, en alleen in overleg.'],
          explain: 'De juiste volgorde levert NM{melden_niet_doorpakken} op.' },
        { q: 'Op welk pad zoek je het security.txt-bestand van een website?', answer: ['/.well-known/security.txt', '.well-known/security.txt'],
          hints: ['Het staat in een map met een punt ervoor.', 'De map heet .well-known.'],
          wrong: { '/security.txt': 'Dat was een oudere plek; de standaard (RFC 9116) noemt /.well-known/security.txt.' },
          explain: 'RFC 9116 plaatst het bestand op /.well-known/security.txt.' },
        { q: 'Welke Nederlandse stichting van vrijwillige onderzoekers waarschuwt eigenaren van systemen met bekende kwetsbaarheden? Geef de afkorting.', answer: ['DIVD', 'dutch institute for vulnerability disclosure'],
          hints: ['Kijk bij punt 4 onder "Waar meld je?".', 'Dutch Institute for Vulnerability Disclosure.'],
          wrong: { 'ncsc': 'Het NCSC is een overheidsorganisatie, geen stichting van vrijwilligers.' },
          explain: 'Het DIVD (Dutch Institute for Vulnerability Disclosure) bestaat uit vrijwillige onderzoekers.' },
        { q: 'Je vindt een lek en mailt: "Betaal € 2.000, anders publiceer ik het." Wat is dit?', options: ['Afpersing', 'Een gewone bug-bountymelding', 'Coordinated vulnerability disclosure', 'Een VDP-melding'], answer: 0,
          wrong: { 1: 'Bij bug bounty bepaalt het programma de beloning; je dreigt niet.', 2: 'CVD is vertrouwelijk melden zonder dreiging.', 3: 'Een VDP betaalt niet, en dreigen hoort er nooit bij.' },
          explain: 'Geld eisen onder dreiging van openbaarmaking is afpersing en strafbaar.' },
      ],
    },
  ],
  check: [
    { q: 'Wat is het verschil tussen een bug-bountyprogramma en een VDP?', options: ['Een bug-bountyprogramma betaalt voor geldige meldingen, een VDP niet', 'Een VDP is alleen voor overheden', 'Er is geen verschil', 'Een VDP staat altijd op HackerOne'], answer: 0, explain: 'Beide nodigen uit tot melden; alleen een bug-bountyprogramma betaalt.' },
    { q: 'Een subdomein valt onder de wildcard, maar staat onder out of scope. Mag je het testen?', options: ['Nee, uitsluitingen gaan voor', 'Ja, de wildcard gaat voor', 'Alleen passief', 'Alleen met een scanner'], answer: 0, explain: 'Een uitsluiting gaat altijd voor een wildcard.' },
    { q: 'Hoe toon je een IDOR aan zonder iemands privacy te schenden?', options: ['Met twee eigen testaccounts', 'Met het account van een echte klant', 'Door alle records te downloaden', 'Door een medewerker om een account te vragen via phishing'], answer: 0, explain: 'Account A leest de gegevens van account B; beide zijn van jou.' },
    { q: 'Waarom levert "X-Content-Type-Options ontbreekt" in de meeste programma\'s niets op?', options: ['Het is een verzwakking zonder aangetoonde impact', 'Omdat deze header niet bestaat', 'Omdat het een DoS-melding is', 'Omdat headers altijd out of scope zijn'], answer: 0, explain: 'Pas in een keten met een echte aanval krijgt zo\'n ontbrekende maatregel waarde.' },
  ],
  terms: [
    { term: 'Bug-bountyprogramma (BBP)', def: 'Openbare of privé-uitnodiging van een organisatie om lekken te melden, met een geldbeloning voor geldige, nieuwe meldingen.' },
    { term: 'Vulnerability disclosure program (VDP)', def: 'Uitnodiging om kwetsbaarheden te melden, zonder geldbeloning. Een Nederlands CVD-beleid is in feite een VDP.' },
    { term: 'Scope (bug bounty)', def: 'De lijst met domeinen, apps en testtypes die je mag raken. Uitsluitingen gaan voor wildcards.' },
    { term: 'Safe harbour', def: 'Belofte van een organisatie om geen juridische stappen te nemen tegen onderzoekers die zich aan de programmaregels houden.' },
    { term: 'Triage', def: 'Beoordeling van een melding door het platform of de organisatie: geldig, nieuw, en hoe ernstig.' },
    { term: 'Duplicate', def: 'Geldige melding van een lek dat iemand anders eerder meldde; levert meestal niets op.' },
    { term: 'Not applicable (N/A)', def: 'Melding die geen echte kwetsbaarheid is, buiten scope valt of de regels schendt; kost op sommige platforms reputatie.' },
    { term: 'Certificate Transparency', def: 'Openbare logs van uitgegeven TLS-certificaten; een passieve bron om subdomeinen te vinden.' },
    { term: 'Dork', def: 'Zoekopdracht met operatoren als site:, filetype: en inurl: om geïndexeerde pagina\'s en bestanden te vinden.' },
    { term: 'IDOR', def: 'Insecure Direct Object Reference: je krijgt toegang tot een object van een ander door een kenmerk (zoals een nummer) te veranderen, omdat de server niet controleert of het van jou is.' },
    { term: 'security.txt', def: 'Tekstbestand op /.well-known/security.txt (RFC 9116) met het contactadres en beleid voor het melden van kwetsbaarheden.' },
    { term: 'DIVD', def: 'Dutch Institute for Vulnerability Disclosure: stichting van vrijwillige onderzoekers die eigenaren waarschuwt voor bekende kwetsbaarheden.' },
  ],
  resources: [
    { title: 'NCSC — Kwetsbaarheid melden (CVD)', url: 'https://www.ncsc.nl/contact/kwetsbaarheid-melden' },
    { title: 'DIVD — Dutch Institute for Vulnerability Disclosure', url: 'https://www.divd.nl/' },
    { title: 'securitytxt.org — uitleg en generator voor security.txt (RFC 9116)', url: 'https://securitytxt.org/' },
    { title: 'FIRST — CVSS v3.1-calculator', url: 'https://www.first.org/cvss/calculator/3.1' },
  ],
});
