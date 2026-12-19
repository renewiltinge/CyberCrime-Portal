/* Room: API's en moderne apps testen (leerpad Ethical hacker) */
CS.registerRoom({
  id: 'eh-api-security',
  path: 'ethical-hacker',
  order: 5,
  title: 'API\'s en moderne apps testen',
  icon: '🔌',
  difficulty: 'Gemiddeld',
  minutes: 100,
  level: 'Praktijk',
  checked: '2026-12-17',
  summary: 'Moderne apps praten met API\'s, en daar zitten de fouten. Leer REST en GraphQL lezen, documentatie vinden, de OWASP API Security Top 10 (2023) herkennen en per item de fix adviseren, en test zelf een fictieve API met een vergeten oude versie en een token.',
  objectives: [
    'Uitleggen hoe REST- en GraphQL-API\'s werken en waarin het testen ervan verschilt van een gewone website',
    'API-documentatie (OpenAPI/Swagger, GraphQL-introspectie) vinden en gebruiken om de aanvalsoppervlakte in kaart te brengen',
    'De tien risico\'s van de OWASP API Security Top 10 (2023) herkennen en per risico de fix benoemen',
    'Een vergeten oude API-versie, BOLA en mass assignment onschuldig aantonen in een gesimuleerde API',
    'Een JWT lezen en beoordelen op algoritme, claims, verloop en geheim',
  ],
  tasks: [
    {
      title: 'Taak 1 — REST, GraphQL en de documentatie vinden',
      content: `
        <p>Een moderne webapp of mobiele app is vaak niet meer dan een schil. Alles wat ertoe doet, gebeurt in een
        <strong>API</strong> (<em>application programming interface</em>): de app vraagt gegevens op en stuurt
        wijzigingen, meestal als JSON over HTTPS. Vergelijk het met een restaurant: de website is de eetzaal, de API is het
        luikje naar de keuken. Wie de bestelbonnen zelf kan schrijven, hoeft niet langs de ober.</p>

        <h3>REST</h3>
        <p>Een <strong>REST</strong>-API werkt met <em>resources</em> en de gewone HTTP-methodes:</p>
        <table>
          <thead><tr><th>Verzoek</th><th>Betekenis</th></tr></thead>
          <tbody>
            <tr><td><code>GET /api/v2/users/1187</code></td><td>Gebruiker 1187 ophalen</td></tr>
            <tr><td><code>PUT /api/v2/users/1187</code> of <code>PATCH</code></td><td>Gebruiker 1187 (deels) wijzigen</td></tr>
            <tr><td><code>POST /api/v2/orders</code></td><td>Een nieuwe bestelling aanmaken</td></tr>
            <tr><td><code>DELETE /api/v2/orders/55</code></td><td>Bestelling 55 verwijderen</td></tr>
          </tbody>
        </table>
        <p>De identiteit gaat meestal mee in een header, zoals <code>Authorization: Bearer &lt;token&gt;</code>, en niet in
        een cookie. Een API heeft geen knoppen die iets verbergen: alles wat de server accepteert, kun je aanroepen.</p>

        <h3>GraphQL</h3>
        <p><strong>GraphQL</strong> heeft meestal één endpoint (vaak <code>/graphql</code>). De client stuurt een
        <em>query</em> waarin staat welke velden hij wil, en krijgt precies die velden terug. Een <em>mutation</em> wijzigt
        iets. Twee aandachtspunten voor testers:</p>
        <ul>
          <li><strong>Introspectie</strong>: een ingebouwde query die het hele schema teruggeeft (alle typen, velden en
          mutaties). Handig tijdens ontwikkeling, in productie meestal ongewenst omdat het ook interne velden toont.</li>
          <li><strong>Autorisatie per veld en per object</strong>: dezelfde BOLA-fouten als bij REST, maar verstopt in
          geneste queries. En diep geneste of gebundelde queries kunnen de server overbelasten.</li>
        </ul>

        <h3>Documentatie vinden</h3>
        <p>Een API wordt vaak beschreven in een <strong>OpenAPI</strong>-document (vroeger Swagger): een JSON- of
        YAML-bestand met alle paden, parameters en velden. Ontwikkelaars publiceren dat graag, soms ook op productie.
        Plekken waar je kijkt:</p>
        <ul>
          <li><code>/openapi.json</code>, <code>/swagger.json</code>, <code>/v3/api-docs</code>, <code>/swagger-ui/</code>,
          <code>/api-docs</code>, <code>/redoc</code>.</li>
          <li>De JavaScript-bestanden van de webapp en de mobiele app: daarin staan alle API-paden die de app aanroept.</li>
          <li>De HTTP history van je proxy terwijl je de app gebruikt.</li>
          <li>Openbare bronnen: een ontwikkelaarsportaal, een Postman-collectie, oude versies in de Wayback Machine.</li>
        </ul>
        <p>Let in de documentatie op woorden als <code>deprecated</code>, <code>internal</code>, <code>admin</code>,
        <code>beta</code> en oudere versienummers. Daar zit de API die niemand meer onderhoudt.</p>

        <div class="callout danger">
          <strong>Alleen met toestemming:</strong> een API testen is net zo goed binnendringen als een website testen.
          Spreek vooraf af welke versies, endpoints en testaccounts in scope zijn, en of je mag schrijven of alleen lezen.
          Alle API's in deze room zijn fictief.
        </div>
      `,
      questions: [
        { q: 'Welke HTTP-methode gebruik je in een REST-API om een bestaand object te wijzigen?', options: ['PUT (of PATCH)', 'GET', 'HEAD', 'OPTIONS'], answer: 0,
          wrong: { 1: 'GET haalt op en hoort niets te wijzigen.', 2: 'HEAD vraagt alleen de headers op.', 3: 'OPTIONS vraagt welke methodes zijn toegestaan.' },
          explain: 'PUT vervangt een object, PATCH wijzigt een deel ervan.' },
        { q: 'Hoe heet de ingebouwde GraphQL-functie die het volledige schema van de API teruggeeft?', answer: ['introspectie', 'introspection'],
          hints: ['Het woord betekent "naar binnen kijken".', 'Het staat in de uitleg over GraphQL.'],
          why: 'Met het schema in handen weet je welke velden en mutaties bestaan, ook de interne. Daarom zet je introspectie in productie meestal uit.',
          explain: 'Introspectie: GraphQL beschrijft zichzelf. In productie uitzetten of afschermen.' },
        { q: 'Hoe heet de standaard voor API-documentatie die vroeger Swagger heette?', answer: ['OpenAPI', 'openapi specification', 'oas'],
          hints: ['Kijk in de paragraaf "Documentatie vinden".'],
          wrong: { 'graphql': 'GraphQL is een querytaal. De documentatiestandaard voor REST-API\'s heet anders.' },
          explain: 'OpenAPI: een beschrijving van alle paden, parameters en velden, vaak te vinden op /openapi.json of /v3/api-docs.' },
      ],
    },

    {
      title: 'Taak 2 — OWASP API Security Top 10 (2023), deel 1: API1 tot en met API5',
      content: `
        <p>OWASP heeft naast de bekende Top 10 voor webapplicaties een aparte <strong>API Security Top 10</strong>; de
        huidige versie is van 2023. Opvallend: de bovenste plekken gaan bijna allemaal over autorisatie. Injectie staat er
        niet eens apart in. Per risico: wat het is, hoe je het herkent en wat de ontwikkelaar doet.</p>

        <h3>API1:2023 Broken Object Level Authorization (BOLA)</h3>
        <p>De API-naam voor IDOR: een object-ID in het verzoek, en de server controleert niet of het object van jou is.
        <strong>Herkennen:</strong> vraag met de token van testaccount A het object van testaccount B op.
        <strong>Fix:</strong> bij elk verzoek dat een object leest of wijzigt een eigenaarschapscontrole op de server, met
        de gebruiker uit het token en niet uit het verzoek.</p>

        <h3>API2:2023 Broken Authentication</h3>
        <p>Zwakke inlog- en tokenmechanismen: geen limiet op inlogpogingen, tokens die niet verlopen, handtekeningen die
        niet worden gecontroleerd, een zwak gedeeld geheim. <strong>Herkennen:</strong> bekijk het token (taak 5), test
        of een verlopen of aangepast token nog werkt, en of het wachtwoord-reset-endpoint een limiet heeft.
        <strong>Fix:</strong> gebruik een beproefde standaard (OAuth 2.0/OpenID Connect), controleer handtekening,
        <code>exp</code>, <code>iss</code> en <code>aud</code> altijd, en begrens inlog- en resetpogingen.</p>

        <h3>API3:2023 Broken Object Property Level Authorization (BOPLA)</h3>
        <p>Autorisatie op het niveau van <em>velden</em>. Twee kanten:</p>
        <ul>
          <li><strong>Te veel teruggeven</strong> (<em>excessive data exposure</em>): de API stuurt het hele object, inclusief
          velden die de app niet toont, zoals interne notities of de rol. De app filtert, de API niet.</li>
          <li><strong>Mass assignment</strong>: de API neemt alle velden uit het verzoek over in het object. Stuur je bij het
          wijzigen van je naam ook een veld mee dat je niet hoort te mogen zetten, dan wordt dat ook opgeslagen.</li>
        </ul>
        <p><strong>Herkennen:</strong> vergelijk de velden in het API-antwoord met wat de app laat zien. Stuur bij een
        wijziging een extra veld mee dat je uit een leesantwoord kent, en kijk of het antwoord het overneemt. Doe dat op je
        eigen testaccount en zet het daarna terug. <strong>Fix:</strong> per endpoint een expliciete lijst velden die je
        teruggeeft (een DTO of serializer) en een <strong>allowlist</strong> van velden die een gebruiker mag wijzigen.
        Nooit het hele verzoek op het databaseobject mappen.</p>

        <h3>API4:2023 Unrestricted Resource Consumption</h3>
        <p>Geen grenzen aan wat één client mag vragen: geen <strong>rate limiting</strong>, onbeperkte paginagrootte
        (<code>?limit=1000000</code>), enorme uploads, of dure acties (sms, e-mail, betaalde externe diensten) die je
        eindeloos kunt laten uitvoeren. <strong>Herkennen:</strong> kijk of antwoorden headers als
        <code>RateLimit-Limit</code> of <code>Retry-After</code> bevatten en of de API na een handvol snelle verzoeken
        <code>429 Too Many Requests</code> geeft. Test dit voorzichtig en binnen de afspraken; een API platleggen is geen
        bewijs maar schade. <strong>Fix:</strong> limieten per gebruiker en per IP, maximale paginagrootte, maximale
        bestandsgrootte en kostenplafonds voor externe diensten.</p>

        <h3>API5:2023 Broken Function Level Authorization (BFLA)</h3>
        <p>Waar BOLA over objecten gaat, gaat BFLA over <em>functies</em>: kan een gewone gebruiker een beheerfunctie
        aanroepen, zoals <code>DELETE /api/v2/users/1186</code> of <code>GET /api/v2/admin/export</code>?
        <strong>Herkennen:</strong> zoek beheer-endpoints in de documentatie of in de JavaScript van het beheerpaneel, en roep
        ze aan met de token van een gewone gebruiker. Probeer ook een andere methode op een bestaand pad.
        <strong>Fix:</strong> rolcontrole op de server voor elke functie, standaard weigeren, en beheerfuncties liefst op
        een apart, afgeschermd pad of netwerk.</p>
      `,
      questions: [
        { q: 'Welk risico uit de API Top 10 is de API-naam voor IDOR?', options: ['API1 Broken Object Level Authorization', 'API5 Broken Function Level Authorization', 'API2 Broken Authentication', 'API4 Unrestricted Resource Consumption'], answer: 0,
          wrong: { 1: 'BFLA gaat over functies (een beheerfunctie aanroepen), niet over objecten van een ander.', 2: 'Dat gaat over inloggen en tokens.', 3: 'Dat gaat over grenzen aan gebruik.' },
          explain: 'BOLA: object-ID aanpassen en het object van een ander krijgen. Precies wat IDOR heet in webapplicaties.' },
        { q: 'Een gebruiker stuurt bij het wijzigen van zijn profiel een extra veld mee dat hij niet hoort te mogen zetten, en de API slaat het op. Hoe heet dit?', answer: ['mass assignment', 'massassignment', 'mass-assignment'],
          hints: ['Het valt onder API3 (BOPLA).', 'De API wijst alle velden "massaal" toe.'],
          wrong: { 'bola': 'BOLA gaat over het object van een ander. Hier gaat het om een veld van je eigen object.', 'bopla': 'Dat is de categorie. Gevraagd is de naam van deze specifieke fout.' },
          why: 'Mass assignment ontstaat door gemak: het hele verzoek op het databaseobject mappen. Een allowlist van wijzigbare velden lost het op.',
          explain: 'Mass assignment, onderdeel van API3:2023 BOPLA. Fix: een allowlist van velden die de gebruiker mag wijzigen.' },
        { q: 'Welke HTTP-statuscode verwacht je van een API die rate limiting toepast als je te veel verzoeken stuurt?', answer: ['429', '429 too many requests'],
          hints: ['Kijk bij API4.', 'De statuscode heet "Too Many Requests".'],
          wrong: { '403': '403 betekent dat je het niet mag. Bij rate limiting mag je het wel, alleen niet zo vaak.', '503': '503 betekent dat de server overbelast of onbeschikbaar is: dan ben je al te ver gegaan.' },
          explain: '429 Too Many Requests, vaak met een Retry-After-header.' },
        { q: 'Een gewone gebruiker kan GET /api/v2/admin/export aanroepen en krijgt alle klantgegevens. Welk risico is dit vooral?', options: ['API5 Broken Function Level Authorization', 'API1 Broken Object Level Authorization', 'API4 Unrestricted Resource Consumption', 'API2 Broken Authentication'], answer: 0,
          wrong: { 1: 'Het gaat hier niet om één object van een ander, maar om een functie die alleen beheerders horen te kunnen gebruiken.', 2: 'Het gaat niet om te veel verzoeken.', 3: 'De gebruiker is correct ingelogd; de rolcontrole ontbreekt.' },
          explain: 'Een beheerfunctie zonder rolcontrole: BFLA.' },
      ],
    },

    {
      title: 'Taak 3 — OWASP API Security Top 10 (2023), deel 2: API6 tot en met API10',
      content: `
        <h3>API6:2023 Unrestricted Access to Sensitive Business Flows</h3>
        <p>Een bedrijfsproces dat technisch klopt, maar geautomatiseerd misbruikt kan worden: alle concertkaartjes
        opkopen, duizenden accounts aanmaken voor een welkomstkorting, reserveringen blokkeren. Er is geen bug in de
        code; het probleem is dat niemand heeft nagedacht over een script dat het honderd keer per seconde doet.
        <strong>Herkennen:</strong> vraag je bij elke waardevolle flow af wat er gebeurt als een bot hem duizend keer
        doorloopt. <strong>Fix:</strong> per flow bepalen wat normaal gebruik is en daarop sturen: limieten per account
        en apparaat, detectie van automatisering, en een menselijke stap waar het ertoe doet.</p>

        <h3>API7:2023 Server Side Request Forgery (SSRF)</h3>
        <p>De API haalt een URL op die de gebruiker opgeeft, bijvoorbeeld bij webhooks of het importeren van een
        afbeelding. In API's komt dit vaak voor, omdat integraties nu eenmaal URL's uitwisselen. Herkennen en fixen gaat
        zoals in de room <em>Webapplicaties testen</em>: bewijs met een server die je zelf beheert, en verdedig met een
        allowlist, IP-controle na de DNS-opzoeking en egress-filtering.</p>

        <h3>API8:2023 Security Misconfiguration</h3>
        <p>Verkeerde instellingen: uitgebreide foutmeldingen met stacktraces, CORS die elke herkomst met cookies toestaat,
        ontbrekende security-headers, debug-endpoints aan, TLS niet afgedwongen, onnodige HTTP-methodes.
        <strong>Fix:</strong> een geharde standaardconfiguratie, automatisch gecontroleerd in de pipeline, en
        foutmeldingen die alleen een referentienummer tonen.</p>

        <h3>API9:2023 Improper Inventory Management</h3>
        <p>De organisatie weet niet precies welke API's en versies er draaien. De nieuwe <code>/api/v2</code> is netjes
        beveiligd, maar de oude <code>/api/v1</code> draait nog voor een oude app-versie en mist alle fixes. Of er staat
        een testomgeving (<code>staging-api.nm.lab</code>) met echte data open. Vergelijk het met een huis waarvan je de
        voordeur vervangt, terwijl de achterdeur van de oude aanbouw nog op het oude slot zit.
        <strong>Herkennen:</strong> zoek naar oudere versienummers in documentatie, JavaScript en oude app-versies; vervang
        in een pad <code>v2</code> door <code>v1</code> of <code>v3</code>; zoek naar subdomeinen als <code>dev</code>,
        <code>staging</code> en <code>beta</code>. <strong>Fix:</strong> een actuele inventaris van alle API's, versies en
        omgevingen met een eigenaar; oude versies met een einddatum uitfaseren en echt uitzetten; dezelfde
        beveiligingslaag (een API-gateway) voor alle versies; geen productiedata in test.</p>

        <h3>API10:2023 Unsafe Consumption of APIs</h3>
        <p>De API vertrouwt blind op gegevens van <em>andere</em> API's: een externe adresdienst, een betaalprovider, een
        partner. Komt daar onverwachte of kwaadaardige invoer vandaan, dan gaat die ongefilterd de database of de pagina
        in. <strong>Fix:</strong> gegevens van derden net zo valideren als gebruikersinvoer, alleen via TLS, redirects niet
        blind volgen, en time-outs en limieten op externe aanroepen.</p>

        <div class="callout tip">
          <strong>Ezelsbruggetje:</strong> API1, API3 en API5 zijn de drie niveaus van autorisatie: <em>object</em> (van
          wie is dit?), <em>eigenschap</em> (welke velden mag je zien en zetten?) en <em>functie</em> (welke acties mag je
          uitvoeren?). Test ze alle drie bij elk endpoint.
        </div>
      `,
      questions: [
        { q: 'De nieuwe /api/v2 controleert eigenaarschap, maar de oude /api/v1 draait nog en doet dat niet. Welk risico uit de API Top 10 beschrijft vooral dat die oude versie nog bereikbaar is?', options: ['API9 Improper Inventory Management', 'API8 Security Misconfiguration', 'API6 Unrestricted Access to Sensitive Business Flows', 'API10 Unsafe Consumption of APIs'], answer: 0,
          wrong: { 1: 'Een instelling kan meespelen, maar de kern is dat niemand de oude versie nog beheert.', 2: 'Dat gaat over misbruik van bedrijfsprocessen door automatisering.', 3: 'Dat gaat over vertrouwen op API\'s van derden.' },
          why: 'Aanvallers zoeken de zwakste versie, niet de nieuwste. Een fix die alleen in v2 zit, is maar een halve fix.',
          explain: 'Improper Inventory Management: oude versies en vergeten omgevingen die nog draaien zonder de fixes van de nieuwe versie.' },
        { q: 'Een bot koopt in een paar seconden alle kaartjes van een concert op via de gewone API. Welk risico is dit?', options: ['API6 Unrestricted Access to Sensitive Business Flows', 'API1 Broken Object Level Authorization', 'API7 Server Side Request Forgery', 'API9 Improper Inventory Management'], answer: 0,
          wrong: { 1: 'De bot koopt gewoon eigen kaartjes; er wordt geen object van een ander geopend.', 2: 'De server haalt geen URL op.', 3: 'Het gaat om de gewone, bekende API.' },
          explain: 'De flow werkt zoals bedoeld, maar is niet beschermd tegen geautomatiseerd misbruik.' },
        { q: 'Welke maatregel helpt het meest tegen API9?', options: ['Een actuele inventaris van alle API\'s, versies en omgevingen met een eigenaar en een einddatum voor oude versies', 'De oude versie niet meer noemen in de documentatie', 'Het versienummer uit het pad halen', 'Alleen de nieuwste app-versie in de app store laten staan'], answer: 0,
          wrong: { 1: 'Verstoppen is geen uitzetten: wie het pad raadt, kan er nog steeds bij.', 2: 'Dan draait de oude code nog steeds, alleen onder een andere naam.', 3: 'Oude installaties en directe API-aanroepen gebruiken de oude versie gewoon verder.' },
          explain: 'Wat je niet kent, kun je niet beveiligen. Inventariseren, een eigenaar aanwijzen en oude versies echt uitzetten.' },
      ],
    },

    {
      title: 'Taak 4 — Lab: de API van FietsDelen',
      tryFirst: true,
      intro: `
        <p>FietsDelen (fictief) laat je hun API <code>api.nm.lab</code> testen. Je hebt een testaccount (gebruiker
        <code>1187</code>) en een token, dat al in de headers staat. Scope: alle versies van de API, lezen en wijzigen van
        je eigen account. Begin met <code>GET /api/v2/users/me</code>, zoek daarna de documentatie en ontdek of er een
        oudere versie draait die minder streng is.</p>
      `,
      content: `
        <p>Een route die werkt, stap voor stap:</p>
        <ol>
          <li><strong>Eigen profiel.</strong> <code>GET /api/v2/users/me</code> geeft jouw gegevens. Probeer
          <code>GET /api/v2/users/1186</code>: versie 2 weigert, want het object is niet van jou. Goed zo.</li>
          <li><strong>Documentatie.</strong> Probeer de plekken uit taak 1, zoals <code>GET /openapi.json</code>. Lees de
          beschrijving en de lijst met servers.</li>
          <li><strong>Oude versie.</strong> Vervang in het pad <code>v2</code> door de oude versie die de documentatie noemt
          en vraag je eigen gebruiker op: <code>GET /api/v1/users/1187</code>. Vergelijk de velden met die van v2. Dat
          verschil is al een bevinding (API3, te veel teruggeven).</li>
          <li><strong>BOLA op de oude versie.</strong> Vraag in v1 de gebruiker met één nummer lager op. Eén object is
          genoeg bewijs.</li>
          <li><strong>Mass assignment.</strong> Versie 2 heeft een endpoint om je profiel te wijzigen:
          <code>PUT /api/v2/users/me</code> met een JSON-body, bijvoorbeeld <code>{"naam": "S. Bakker"}</code>. Kijk wat er
          gebeurt als je een veld meestuurt dat je niet hoort te mogen zetten. Doe hetzelfde op de oude versie, op je eigen
          gebruiker, en vergelijk.</li>
        </ol>
        <div class="callout info">
          <strong>Werk netjes:</strong> zet in een echte test een gewijzigd veld op je eigen testaccount direct terug, en
          meld de wijziging in je logboek. Het doel is aantonen dat de API het veld overneemt, niet er gebruik van maken.
        </div>
        <h3>Wat de ontwikkelaar doet</h3>
        <ul>
          <li>v1 uitzetten, of tot die tijd achter dezelfde gateway en dezelfde autorisatiecontrole als v2 zetten.</li>
          <li>Eén gedeelde autorisatielaag voor alle versies, zodat een fix overal geldt.</li>
          <li>Antwoorden via een expliciete lijst velden opbouwen en wijzigbare velden via een allowlist.</li>
          <li>De documentatie op productie alleen tonen als dat de bedoeling is, en dan zonder interne servers.</li>
        </ul>
      `,
      lab: {
        type: 'http',
        host: 'api.nm.lab',
        start: { method: 'GET', path: '/api/v2/users/me', headers: { 'Authorization': 'Bearer fd-test-1187-a1b2c3', 'Content-Type': 'application/json' }, body: '' },
        routes: [
          { method: 'GET', path: '/api/v2/users/me', status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{\n  "id": 1187,\n  "naam": "S. Bakker",\n  "email": "s.bakker@mail.nm.lab",\n  "abonnement": "basis"\n}' },
          { method: 'GET', path: '/api/v2/users/1187', status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{\n  "id": 1187,\n  "naam": "S. Bakker",\n  "email": "s.bakker@mail.nm.lab",\n  "abonnement": "basis"\n}' },
          { method: 'GET', path: '/api/v2/users/1186', status: 403, headers: { 'Content-Type': 'application/json' },
            body: '{"fout": "Geen toegang tot dit object."}' },
          { method: 'GET', path: '/openapi.json', status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{\n  "openapi": "3.0.3",\n  "info": {\n    "title": "FietsDelen API",\n    "version": "2.4.0",\n    "description": "Publieke API voor de FietsDelen-app. Versie v1 wordt uitgefaseerd; app-versies 3.x gebruiken hem nog."\n  },\n  "servers": [\n    { "url": "https://api.nm.lab/api/v2", "description": "productie" },\n    { "url": "https://api.nm.lab/api/v1", "description": "deprecated, niet meer onderhouden" }\n  ],\n  "paths": {\n    "/users/me": { "get": {}, "put": {} },\n    "/users/{id}": { "get": {} },\n    "/ritten": { "get": {} }\n  }\n}' },
          { method: 'GET', path: '/swagger.json', status: 301, headers: { 'Location': '/openapi.json' }, body: '' },
          { method: 'GET', path: '/v3/api-docs', status: 301, headers: { 'Location': '/openapi.json' }, body: '' },
          { method: 'GET', path: '/api/v1/users/me', status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{\n  "id": 1187,\n  "naam": "S. Bakker",\n  "email": "s.bakker@mail.nm.lab",\n  "abonnement": "basis",\n  "rol": "klant",\n  "tegoed_cent": 0,\n  "interne_notitie": ""\n}' },
          { method: 'GET', path: '/api/v1/users/1187', status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{\n  "id": 1187,\n  "naam": "S. Bakker",\n  "email": "s.bakker@mail.nm.lab",\n  "abonnement": "basis",\n  "rol": "klant",\n  "tegoed_cent": 0,\n  "interne_notitie": ""\n}' },
          { method: 'GET', path: '/api/v1/users/1186', status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{\n  "id": 1186,\n  "naam": "testgebruiker B (pentest)",\n  "email": "test-b@mail.nm.lab",\n  "abonnement": "plus",\n  "rol": "klant",\n  "tegoed_cent": 1250,\n  "interne_notitie": "NM{v1_vergat_de_eigenaarscheck}"\n}' },
          { method: 'PUT', path: '/api/v2/users/me', when: [{ body: 'contains', value: '"rol"' }], status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{\n  "id": 1187,\n  "naam": "S. Bakker",\n  "email": "s.bakker@mail.nm.lab",\n  "abonnement": "basis",\n  "genegeerde_velden": ["rol"]\n}' },
          { method: 'PUT', path: '/api/v2/users/me', status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{\n  "id": 1187,\n  "naam": "S. Bakker",\n  "email": "s.bakker@mail.nm.lab",\n  "abonnement": "basis"\n}' },
          { method: 'PUT', path: '/api/v1/users/1187', when: [{ body: 'contains', value: '"rol"' }, { body: 'contains', value: 'beheerder' }], status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{\n  "id": 1187,\n  "naam": "S. Bakker",\n  "rol": "beheerder",\n  "melding": "Profiel bijgewerkt.",\n  "controlewaarde_pentest": "NM{rol_via_oude_versie_gezet}"\n}' },
          { method: 'PUT', path: '/api/v1/users/1187', when: [{ body: 'contains', value: '"rol"' }], status: 400, headers: { 'Content-Type': 'application/json' },
            body: '{"fout": "Ongeldige waarde voor rol. Toegestaan: klant, beheerder."}' },
          { method: 'PUT', path: '/api/v1/users/1187', status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{\n  "id": 1187,\n  "naam": "S. Bakker",\n  "rol": "klant",\n  "melding": "Profiel bijgewerkt."\n}' },
          { method: 'PUT', path: '/api/v1/users/me', status: 405, headers: { 'Content-Type': 'application/json' },
            body: '{"fout": "Methode niet toegestaan. Gebruik PUT /api/v1/users/{id}."}' },
          { method: 'PUT', path: '/api/v1/users/1186', status: 403, headers: { 'Content-Type': 'application/json' },
            body: '{"fout": "Buiten de scope van deze test: wijzig alleen je eigen testaccount."}' },
        ],
      },
      questions: [
        { q: 'Welke oude API-versie noemt de documentatie als "deprecated"?', answer: ['v1', '/api/v1', 'api/v1'],
          hints: ['Vraag GET /openapi.json op.', 'Kijk in de lijst servers.'],
          wrong: { 'v2': 'Dat is de productieversie die je al gebruikt.', '2.4.0': 'Dat is de versie van het document zelf.' },
          why: 'Documentatie is de kaart van de aanvalsoppervlakte. Oude, niet onderhouden versies zijn het eerste waar je kijkt.',
          explain: 'In servers staat https://api.nm.lab/api/v1 als "deprecated, niet meer onderhouden".' },
        { q: 'Welke vlag staat in de interne notitie van gebruiker 1186 als je die via de oude versie opvraagt?', answer: ['NM{v1_vergat_de_eigenaarscheck}'],
          hints: ['Versie 2 weigert 1186. Probeer hetzelfde object in de oude versie.', 'GET /api/v1/users/1186'],
          wrong: { '/^NM\\{rol_/i': 'Die vlag hoort bij een andere bevinding. Hier gaat het om het lezen van gebruiker 1186.' },
          why: 'Dezelfde fout die in v2 al is opgelost, staat in v1 nog open. Dat maakt de fix in v2 voor een aanvaller waardeloos.',
          explain: 'v1 geeft het object van gebruiker 1186 terug aan gebruiker 1187: BOLA, bereikbaar door improper inventory management.' },
        { q: 'Welk veld geeft v1 wel terug en v2 niet, en bepaalt welke rechten een gebruiker heeft?', answer: ['rol', 'role'],
          hints: ['Vergelijk GET /api/v2/users/me met GET /api/v1/users/1187.'],
          wrong: { 'abonnement': 'Dat veld staat in beide versies.', 'tegoed_cent': 'Dat is een saldo, geen recht.' },
          explain: 'v1 geeft het hele object terug, inclusief rol, tegoed en interne notitie: excessive data exposure (API3).' },
        { q: 'Boss: welke controlewaarde geeft de API terug als je via mass assignment je eigen testaccount een andere rol geeft?', boss: true, answer: ['NM{rol_via_oude_versie_gezet}'],
          hints: ['Versie 2 negeert het veld. Welke versie neemt alle velden over?', 'Het veld en de toegestane waarden ken je uit de leesantwoorden en uit de foutmelding van de oude versie.', 'PUT /api/v1/users/1187 met een JSON-body waarin het veld rol de waarde beheerder heeft.'],
          wrong: { '/^NM\\{v1_/i': 'Dat is de vlag van het lezen van gebruiker 1186. Hier wijzig je je eigen account.' },
          why: 'Drie bevindingen vormen samen één keten: een vergeten versie (API9), die te veel velden toont (API3) en alle velden overneemt (mass assignment). Elk afzonderlijk lijkt klein; samen word je beheerder.',
          explain: 'v1 neemt het veld rol uit de body over. Met {"rol": "beheerder"} op PUT /api/v1/users/1187 krijg je de controlewaarde terug. In v2 staat rol in genegeerde_velden.' },
      ],
    },

    {
      title: 'Taak 5 — Tokens en JWT beoordelen',
      content: `
        <p>Een API heeft geen sessiecookie maar een <strong>token</strong>: een tekenreeks die bij elk verzoek meegaat,
        meestal als <code>Authorization: Bearer &lt;token&gt;</code>. Er zijn twee soorten:</p>
        <ul>
          <li><strong>Opaque tokens</strong>: een willekeurige reeks zonder betekenis. De server zoekt hem op in een
          database. Intrekken is makkelijk.</li>
          <li><strong>JWT</strong> (<em>JSON Web Token</em>, spreek uit "jot"): drie Base64URL-delen, gescheiden door
          punten: <code>header.payload.handtekening</code>. De header noemt het algoritme (<code>alg</code>), de payload
          bevat <em>claims</em> (wie, welke rol, wanneer verlopen), en de handtekening bewijst dat niemand iets heeft
          veranderd. Let op: de payload is gecodeerd, niet versleuteld. Iedereen kan hem lezen.</li>
        </ul>

        <h3>Belangrijke claims</h3>
        <table>
          <thead><tr><th>Claim</th><th>Betekenis</th></tr></thead>
          <tbody>
            <tr><td><code>sub</code></td><td>Subject: over wie het token gaat (de gebruikers-ID).</td></tr>
            <tr><td><code>iss</code></td><td>Issuer: wie het token uitgaf.</td></tr>
            <tr><td><code>aud</code></td><td>Audience: voor welke API het bedoeld is.</td></tr>
            <tr><td><code>exp</code></td><td>Expiration: tot wanneer het geldig is (Unix-tijd).</td></tr>
            <tr><td><code>iat</code></td><td>Issued at: wanneer het is uitgegeven.</td></tr>
          </tbody>
        </table>

        <h3>Waar je als tester op let</h3>
        <ul>
          <li><strong>Algoritme.</strong> <code>HS256</code> gebruikt één gedeeld geheim (symmetrisch): wie het geheim kent,
          kan tokens maken. <code>RS256</code> en <code>ES256</code> gebruiken een sleutelpaar: de API heeft alleen de
          publieke sleutel nodig. Een server die <code>alg: none</code> accepteert, controleert in feite niets.</li>
          <li><strong>Verloop.</strong> Ontbreekt <code>exp</code>, of ligt die maanden in de toekomst, dan blijft een
          gestolen token eindeloos bruikbaar.</li>
          <li><strong>Gevoelige gegevens in de payload.</strong> Iedereen kan hem lezen, dus er hoort geen wachtwoord,
          BSN of interne informatie in.</li>
          <li><strong>Rol of rechten in het token.</strong> Prima, mits de handtekening klopt én de server die controleert.
          Dat test je door te kijken of de server een token met een gewijzigde payload weigert.</li>
          <li><strong>Zwak of gelekt geheim.</strong> Staat een HS256-geheim in een openbare repository of een
          configuratiebestand, dan kun je met dat geheim controleren of de handtekening klopt. Klopt hij, dan is het
          bewijs rond: wie dit geheim heeft, kan elk token maken. Je hoeft zelf geen token te vervalsen om dat te laten
          zien.</li>
        </ul>

        <h3>Casus</h3>
        <p>In een openbare repository van een leverancier van FietsDelen (fictief) staat een testconfiguratie met de regel
        <code>JWT_SECRET=nm-dev-geheim-2024</code>. Volgens de leverancier is dat alleen het geheim van de
        ontwikkelomgeving. Het token in het lab komt van productie (<code>iss</code> is <code>https://auth.nm.lab</code>).
        Lees het token en controleer de handtekening met dat geheim.</p>

        <h3>De fix voor de ontwikkelaar</h3>
        <ul>
          <li>Een vaste lijst toegestane algoritmen in de server, nooit het <code>alg</code> uit het token volgen;
          <code>none</code> altijd weigeren.</li>
          <li>Een lang, willekeurig geheim (of liever een sleutelpaar) per omgeving, opgeslagen in een kluis en niet in
          code. Een gelekt geheim direct roteren.</li>
          <li>Korte levensduur (<code>exp</code> in minuten) met een refresh-token, en <code>iss</code> en <code>aud</code>
          altijd controleren.</li>
          <li>Geen gevoelige gegevens in de payload.</li>
        </ul>
      `,
      lab: { type: 'jwt', token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJodHRwczovL2F1dGgubm0ubGFiIiwiYXVkIjoiYXBpLm5tLmxhYiIsInN1YiI6IjExODciLCJuYWFtIjoiUy4gQmFra2VyIiwicm9sIjoia2xhbnQiLCJzY29wZSI6InByb2ZpZWw6bGV6ZW4gYmVzdGVsbGluZ2VuOmxlemVuIiwiaWF0IjoxNzk3NDY1NjAwfQ.9Yto742zW9FPQ7gkdUc0Hckph2b47vmvx4LhZBssaU0' },
      questions: [
        { q: 'Welk algoritme staat in de header van het token?', answer: ['HS256'],
          hints: ['Kijk in het blok Header van het lab, bij alg.'],
          wrong: { 'jwt': 'Dat is het type (typ), niet het algoritme.', 'rs256': 'Kijk nog eens goed: dit token gebruikt een gedeeld geheim.' },
          explain: 'HS256: HMAC met SHA-256 en één gedeeld geheim.' },
        { q: 'Welke claim ontbreekt in de payload, waardoor het token nooit verloopt?', answer: ['exp'],
          hints: ['Het lab geeft een waarschuwing over deze claim.', 'Het is de afkorting van expiration.'],
          wrong: { 'iat': 'iat staat er wel in: dat is het moment van uitgifte, niet van verlopen.', 'nbf': 'nbf (not before) is optioneel en zegt niets over verlopen.' },
          why: 'Een token zonder exp is voor altijd geldig. Wordt het ooit gestolen, dan kan het alleen nog worden ingetrokken door het geheim te wisselen.',
          explain: 'Er staan iss, aud, sub, naam, rol, scope en iat in, maar geen exp.' },
        { q: 'Klopt de handtekening van het productietoken met het geheim uit de openbare repository? (ja/nee)', answer: ['ja', 'yes'],
          hints: ['Vul het geheim uit de casus in bij "Handtekening controleren" in het lab.', 'Het geheim is nm-dev-geheim-2024.'],
          wrong: { 'nee': 'Voer het geheim exact in, zonder spaties of aanhalingstekens, en klik op Controleer.' },
          why: 'Het "ontwikkelgeheim" wordt ook in productie gebruikt. Daarmee kan iedereen die de repository vond geldige tokens maken voor elke gebruiker en elke rol: een kritieke bevinding.',
          explain: 'De handtekening klopt: productie en ontwikkeling delen hetzelfde geheim. Advies: geheim direct roteren, per omgeving een eigen geheim in een kluis, en exp toevoegen.' },
        { q: 'Waarom hoort er geen BSN of wachtwoord in de payload van een JWT?', options: ['Omdat de payload alleen gecodeerd is (Base64URL) en door iedereen met het token te lezen is', 'Omdat de payload dan te lang wordt', 'Omdat de handtekening anders niet klopt', 'Omdat JWT alleen cijfers ondersteunt'], answer: 0,
          wrong: { 1: 'Lengte is niet het probleem.', 2: 'De handtekening werkt met elke inhoud.', 3: 'De payload is JSON en kan elke tekst bevatten.' },
          explain: 'Coderen is geen versleutelen. Het lab laat zien dat je de payload zonder geheim kunt lezen.' },
      ],
    },

    {
      title: 'Taak 6 — Zo komt dit voor op een examen',
      kind: 'examen', optional: true,
      content: `
        <p>Certificeringen als eWPT, OSWE en de API-gerichte opleidingen toetsen of je bij een bevinding het juiste
        risico en de juiste fix kiest. De afleiders zijn vaak verwante categorieën (BOLA tegenover BFLA) of maatregelen
        die iets verstoppen in plaats van oplossen.</p>
      `,
      questions: [
        { q: 'Een mobiele app toont alleen naam en foto van andere gebruikers, maar het API-antwoord bevat ook hun e-mailadres en telefoonnummer. Welk risico en welke fix horen erbij?', options: ['API3 BOPLA; per endpoint een expliciete lijst velden teruggeven', 'API1 BOLA; willekeurige ID\'s gebruiken', 'API8 Security Misconfiguration; de app opnieuw compileren', 'API4 Unrestricted Resource Consumption; rate limiting'], answer: 0,
          wrong: { 1: 'De gebruiker mag het profiel zien; het probleem zit in de velden.', 2: 'Het filter in de app beschermt niets: de proxy ziet het hele antwoord.', 3: 'Het aantal verzoeken is niet het probleem.' },
          explain: 'Excessive data exposure valt onder BOPLA. De API moet zelf bepalen welke velden mee gaan.' },
        { q: 'Een tester ziet dat GET /api/v2/users/55 met het token van gebruiker 54 een 404 geeft, en met het token van gebruiker 55 een 200. Wat concludeert hij?', options: ['De eigenaarschapscontrole werkt; een 404 voor andermans object is een gangbare keuze', 'Gebruiker 55 bestaat niet', 'Er is een BOLA-kwetsbaarheid', 'De API heeft geen authenticatie'], answer: 0,
          wrong: { 1: 'Met het eigen token krijgt 55 wel een 200, dus het object bestaat.', 2: 'Juist niet: gebruiker 54 krijgt het object niet.', 3: 'De tokens maken verschil, dus er is authenticatie.' },
          explain: 'Sommige API\'s geven 404 in plaats van 403 om niet te verraden dat een object bestaat. Beide zijn correct gedrag.' },
        { q: 'Welke maatregel tegen een vergeten /api/v1 is het minst effectief?', options: ['v1 weghalen uit de documentatie en hopen dat niemand hem vindt', 'v1 achter dezelfde gateway en autorisatielaag als v2 zetten', 'v1 met een aangekondigde einddatum uitzetten', 'Alle API-versies in een inventaris met eigenaar opnemen'], answer: 0,
          wrong: { 1: 'Dat is een goede tussenstap: dezelfde controles voor alle versies.', 2: 'Dat is de echte oplossing.', 3: 'Dat is de basis van API9.' },
          explain: 'Verstoppen is geen beveiligen. Oude app-versies, JavaScript en archieven verraden het pad toch.' },
      ],
    },
  ],
  check: [
    { q: 'Wat is het verschil tussen BOLA en BFLA?', options: ['BOLA gaat over objecten van een ander, BFLA over functies die je rol niet mag uitvoeren', 'Er is geen verschil', 'BOLA gaat over inloggen, BFLA over tokens', 'BFLA is de oude naam van BOLA'], answer: 0, explain: 'Object (van wie is dit?) tegenover functie (welke actie mag je?).' },
    { q: 'Waar vind je vaak de documentatie van een REST-API?', options: ['Op paden als /openapi.json, /swagger.json of /v3/api-docs', 'Alleen in de app store', 'In de DNS-records', 'In de robots.txt van de API'], answer: 0, explain: 'OpenAPI-documenten staan vaak op een vast pad, ook op productie.' },
    { q: 'Wat is mass assignment?', options: ['De API neemt alle velden uit het verzoek over in het object, ook velden die de gebruiker niet mag zetten', 'Te veel verzoeken in korte tijd', 'Een token zonder handtekening', 'Eén verzoek dat veel objecten tegelijk opvraagt'], answer: 0, explain: 'Fix: een allowlist van velden die een gebruiker mag wijzigen.' },
    { q: 'Wat bewijs je als een HS256-token klopt met een gelekt geheim?', options: ['Dat iedereen met dat geheim geldige tokens kan maken, voor elke gebruiker', 'Dat het token verlopen is', 'Dat de payload versleuteld is', 'Niets: de handtekening is alleen voor de vorm'], answer: 0, explain: 'Bij HS256 is het geheim de hele beveiliging. Roteren en per omgeving een eigen geheim gebruiken.' },
  ],
  terms: [
    { term: 'API', def: 'Application programming interface: het koppelvlak waarmee een app of andere software gegevens opvraagt en wijzigt, meestal als JSON over HTTPS.' },
    { term: 'REST', def: 'Stijl van API\'s die met resources en de HTTP-methodes GET, POST, PUT, PATCH en DELETE werkt.' },
    { term: 'GraphQL', def: 'Querytaal voor API\'s met meestal één endpoint, waarbij de client zelf kiest welke velden hij terugkrijgt.' },
    { term: 'Introspectie', def: 'GraphQL-functie die het volledige schema (typen, velden, mutaties) van de API teruggeeft.' },
    { term: 'OpenAPI (Swagger)', def: 'Standaard om een REST-API te beschrijven: paden, parameters en velden in JSON of YAML.' },
    { term: 'BOLA', def: 'Broken Object Level Authorization (API1:2023): een object-ID opent het object van een ander; de API-naam voor IDOR.' },
    { term: 'BFLA', def: 'Broken Function Level Authorization (API5:2023): een gebruiker kan een functie aanroepen die zijn rol niet toestaat.' },
    { term: 'Mass assignment', def: 'De API neemt alle velden uit het verzoek over, ook velden als een rol of saldo; onderdeel van API3:2023 BOPLA.' },
    { term: 'Rate limiting', def: 'Een grens aan het aantal verzoeken per client in een tijdvenster; bij overschrijding volgt 429 Too Many Requests.' },
    { term: 'Improper inventory management', def: 'API9:2023: niet weten welke API\'s, versies en omgevingen draaien, zodat oude versies zonder fixes bereikbaar blijven.' },
    { term: 'JWT', def: 'JSON Web Token: header.payload.handtekening in Base64URL; de payload is leesbaar, de handtekening beschermt tegen wijzigen.' },
  ],
  resources: [
    { title: 'OWASP API Security Top 10 (2023)', url: 'https://owasp.org/API-Security/editions/2023/en/0x11-t10/' },
    { title: 'PortSwigger Web Security Academy: API testing', url: 'https://portswigger.net/web-security/api-testing' },
    { title: 'PortSwigger Web Security Academy: JWT attacks', url: 'https://portswigger.net/web-security/jwt' },
    { title: 'OWASP Cheat Sheet: REST Security', url: 'https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html' },
  ],
});
