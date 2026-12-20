/* Room: OSINT en passieve verkenning voor een pentest (leerpad Ethical hacker) */
CS.registerRoom({
  id: 'eh-osint-recon',
  path: 'ethical-hacker',
  order: 10,
  title: 'OSINT en passieve verkenning voor een pentest',
  difficulty: 'Gemiddeld',
  level: 'Praktijk',
  checked: '2026-12-17',
  minutes: 110,
  summary: 'Voordat je één poort scant, weet je al veel: uit certificaatlogs, DNS, WHOIS, archieven, documenten en openbare code. Je brengt een fictief logistiekbedrijf in kaart binnen een getekende scope, leert wat wel en niet mag (AVG, geen social engineering zonder toestemming) en schrijft een verkenningsrapport.',
  objectives: [
    'Een OSINT-opdracht afbakenen met scope en rules of engagement, en passieve van actieve verkenning onderscheiden',
    'Subdomeinen en infrastructuur vinden met Certificate Transparency, DNS (records, zone transfer, SPF en DMARC), WHOIS/RDAP en ASN-gegevens',
    'Archieven, documentmetadata en openbare bronnen gebruiken om technologie, interne namen en het e-mailformaat af te leiden',
    'Gelekte wachtwoorden en secrets in openbare code verantwoord vaststellen: bestaan aantonen, niet gebruiken, direct melden',
    'Bevindingen samenvatten in een verkenningsrapport met prioriteiten en adviezen voor de verdediger',
  ],
  tasks: [
    {
      title: 'Taak 1 — Eerst de scope, dan pas zoeken',
      content: `
        <p>Een inbreker die een bedrijfspand wil binnenkomen, loopt eerst een paar keer langs. Waar zijn de ingangen, wie
        rookt er buiten met de deur op een kier, welke bestelbus staat er elke ochtend? Hij raakt nog niets aan, maar weet
        daarna veel. Een pentester doet hetzelfde met openbare bronnen: <strong>OSINT</strong> (<em>open source
        intelligence</em>). In MITRE ATT&amp;CK heet deze fase <em>Reconnaissance</em> (TA0043); de echte aanvaller doet
        het ook, dus de klant moet weten wat er over hem te vinden is.</p>

        <h3>Passief en actief</h3>
        <table>
          <thead><tr><th>Soort</th><th>Wat het is</th><th>Voorbeelden</th></tr></thead>
          <tbody>
            <tr><td><strong>Passief</strong></td><td>Je vraagt informatie op bij derden. Het doel ziet niets van jou.</td><td>Certificaatlogs (crt.sh), WHOIS/RDAP, zoekmachines, het Internet Archive, Shodan en Censys, openbare code op GitHub.</td></tr>
            <tr><td><strong>Semi-passief</strong></td><td>Normaal verkeer dat niet opvalt.</td><td>Een DNS-query naar de nameserver van het doel, de website bezoeken als gewone bezoeker.</td></tr>
            <tr><td><strong>Actief</strong></td><td>Je raakt de systemen van het doel aan op een manier die je in logs terugziet.</td><td>Een zone transfer proberen, poortscans, mappen zoeken, inlogpogingen.</td></tr>
          </tbody>
        </table>
        <p>Passief is niet automatisch "alles mag". Ook passief verzamelen valt onder je opdracht, en zodra je persoonsgegevens
        verzamelt, geldt de AVG.</p>

        <h3>Wat er in de opdrachtbevestiging staat</h3>
        <ul>
          <li><strong>Scope:</strong> domeinen, IP-reeksen en uitsluitingen. Een subdomein dat naar een externe partij wijst
          (een webbureau, een cloud-CDN, een SaaS-dienst) is niet automatisch van de klant. Daarvoor is aparte toestemming
          nodig.</li>
          <li><strong>Welke technieken:</strong> mag je alleen passief zoeken, of ook actief testen? Valt
          <strong>social engineering</strong> (bellen, phishing, langs de receptie lopen) erbinnen? Zonder uitdrukkelijke
          toestemming niet, ook niet "even een medewerker op LinkedIn benaderen".</li>
          <li><strong>Omgang met persoonsgegevens:</strong> je verzamelt alleen wat nodig is voor de opdracht
          (dataminimalisatie), je slaat het versleuteld op en je verwijdert het na afloop. Een profiel van iemands
          privéleven hoort nooit in een pentestrapport.</li>
          <li><strong>Wat te doen bij een vondst</strong> die meteen gevaar oplevert, zoals een gelekte sleutel: direct melden
          aan de contactpersoon, niet wachten tot het rapport.</li>
        </ul>

        <div class="callout danger">
          <strong>Wet en toestemming:</strong> openbare informatie lezen is niet strafbaar, maar alles wat daarna komt wel als
          je geen toestemming hebt. Inloggen met een gevonden wachtwoord of sleutel is computervredebreuk (art. 138ab Sr). En
          wie gestolen gegevens zoals een combolijst downloadt of bewaart, kan onder art. 139g Sr vallen (het voorhanden hebben
          van gegevens die door computervredebreuk zijn verkregen). Je stelt vast <em>dat</em> iets gelekt is, je haalt het
          niet op.
        </div>

        <h3>De opdracht in deze room</h3>
        <p>Tulpveld Logistiek B.V. (fictief) laat NineMinds een externe pentest doen. Fase 1 is een OSINT-verkenning. De scope
        uit de opdrachtbevestiging staat in het lab. Het webbureau dat de publieke website host, heeft geen toestemming
        gegeven, daarom is <code>www</code> uitgesloten. Social engineering valt buiten de opdracht.</p>
        <p>Controleer in het lab per doel of het binnen de scope valt. Let op het verschil tussen een subdomein van
        <code>tulpveld.nm.lab</code> en een domein dat er alleen op lijkt, en reken na welke adressen in
        <code>203.0.113.0/26</code> vallen (dat zijn de adressen .0 tot en met .63).</p>
      `,
      lab: {
        type: 'scope',
        scope: ['*.tulpveld.nm.lab', 'tulpveld.nm.lab', '203.0.113.0/26', '!www.tulpveld.nm.lab'],
        test: ['vpn.tulpveld.nm.lab', 'www.tulpveld.nm.lab', 'tulpveld-portaal.nm.lab', '203.0.113.40', '203.0.113.90'],
      },
      questions: [
        { q: 'Welk IP-adres uit de testlijst valt buiten de scope?', answer: ['203.0.113.90'],
          hints: ['Een /26 bevat 64 adressen.', 'De reeks loopt van 203.0.113.0 tot en met 203.0.113.63.'],
          wrong: { '203.0.113.40': 'Dat adres valt binnen 203.0.113.0/26: .40 ligt tussen .0 en .63.' },
          why: 'Eén verkeerd gerekend subnet en je scant een systeem van een ander. Laat een checker meekijken, maar reken ook zelf.',
          explain: '203.0.113.0/26 loopt tot .63. Het adres .90 hoort bij een andere eigenaar.' },
        { q: 'Welke van deze handelingen is passieve verkenning?', options: ['In de certificaatlogs zoeken naar hostnamen van het doel', 'Een zone transfer vragen aan de nameserver van het doel', 'Een poortscan op het IP-bereik van het doel', 'Een medewerker bellen met een smoes om het VPN-adres te weten te komen'], answer: 0,
          wrong: { 1: 'Een zone transfer is een verzoek aan de server van het doel en staat in zijn logs: actief.', 2: 'Een poortscan is actief, en luidruchtig.', 3: 'Dat is social engineering. Buiten deze opdracht en zonder toestemming nooit.' },
          why: 'Of iets passief of actief is, bepaalt of het in de logs van de klant zichtbaar is en of het onder je toestemming valt.',
          explain: 'Bij crt.sh vraag je een derde partij wat die al weet. Het doel ziet daar niets van.' },
        { q: 'Je vindt het openbare Instagram-account van een systeembeheerder van Tulpveld, met vakantiefoto\'s en de naam van zijn hond. Wat doe je?', options: ['Niets verzamelen: het is privé en niet nodig voor de opdracht', 'De foto\'s opslaan voor een wachtwoordlijst', 'Hem een bericht sturen om te zien of hij reageert', 'De gegevens in het rapport zetten als bewijs van slechte privacy'], answer: 0,
          wrong: { 1: 'Daarmee bouw je een profiel van iemands privéleven. Dat is niet nodig en niet proportioneel (AVG).', 2: 'Contact zoeken is social engineering en valt buiten de opdracht.', 3: 'Privégegevens van een medewerker horen niet in een rapport dat door veel handen gaat.' },
          why: 'Dataminimalisatie is geen formaliteit. Je rapport wordt gedeeld; alles wat erin staat, kan ook weer lekken.',
          explain: 'Een pentester verzamelt wat nodig is om de organisatie te beschermen, niet wat er over een persoon te vinden is.' },
      ],
    },

    {
      title: 'Taak 2 — Certificaatlogs en DNS',
      tryFirst: true,
      intro: `
        <p>Je werkt vanaf je testmachine. Zoek eerst passief welke hostnamen Tulpveld ooit een certificaat gaf, kijk daarna
        in DNS waar ze naartoe wijzen en hoe de mail is ingericht. De zone transfer is een actieve test op de nameservers;
        die staan in de scope en de klant heeft hem toegestaan. De opdrachten staan in de uitleg; in je notities staat
        ook een lijstje.</p>
      `,
      content: `
        <h3>Certificate Transparency</h3>
        <p>Elk publiek vertrouwd TLS-certificaat wordt sinds 2018 in openbare, alleen-aanvulbare logs gezet:
        <strong>Certificate Transparency</strong> (CT). Bedoeld om misbruik door certificaatautoriteiten te vinden, maar
        handig voor iedereen die wil weten welke hostnamen een organisatie heeft. Ook een vergeten acceptatie- of
        testomgeving staat erin, zodra iemand er ooit een certificaat voor aanvroeg. De zoekdienst <strong>crt.sh</strong>
        doorzoekt die logs. Let op: een naam in CT bewijst dat er ooit een certificaat was, niet dat de host nog bestaat.</p>
        <pre><code>curl -s "https://crt.sh/?q=%25.tulpveld.nm.lab&amp;output=json" | jq -r '.[].name_value' | sort -u</code></pre>
        <p>Het <code>%25</code> is een URL-gecodeerd procentteken, het jokerteken van crt.sh.</p>

        <h3>DNS: welke records vertellen wat?</h3>
        <table>
          <thead><tr><th>Record</th><th>Wat je eruit leert</th></tr></thead>
          <tbody>
            <tr><td><code>A</code> / <code>AAAA</code></td><td>Het IP-adres van een host. Valt het in de scope, of wijst het naar een derde?</td></tr>
            <tr><td><code>CNAME</code></td><td>Een alias naar een andere naam, vaak een externe dienst (CDN, SaaS). Een CNAME naar een dienst die niet meer bestaat, kan een <em>subdomain takeover</em> mogelijk maken.</td></tr>
            <tr><td><code>MX</code></td><td>Wie de mail ontvangt: eigen server of een mailprovider.</td></tr>
            <tr><td><code>TXT</code></td><td>SPF, verificatiecodes van SaaS-diensten (welke clouddiensten gebruikt men?) en soms vergeten notities.</td></tr>
            <tr><td><code>NS</code></td><td>Welke nameservers gezaghebbend zijn voor het domein.</td></tr>
          </tbody>
        </table>
        <p>Opdrachten die in het lab werken:</p>
        <pre><code>dig +short tulpveld.nm.lab NS
dig +short tulpveld.nm.lab MX
dig +short tulpveld.nm.lab TXT
dig +short _dmarc.tulpveld.nm.lab TXT
dig +short www.tulpveld.nm.lab
dig +short vpn.tulpveld.nm.lab
dig +short acc-portaal.tulpveld.nm.lab
dig planning-test.tulpveld.nm.lab
dig axfr tulpveld.nm.lab @ns1.tulpveld.nm.lab
dig axfr tulpveld.nm.lab @ns2.tulpveld.nm.lab</code></pre>

        <h3>SPF en DMARC</h3>
        <p><strong>SPF</strong> (een TXT-record dat begint met <code>v=spf1</code>) zegt welke servers namens het domein mogen
        mailen. Het slot telt: <code>-all</code> betekent "alle anderen weigeren", <code>~all</code> "verdacht markeren"
        (softfail). <strong>DMARC</strong> (TXT-record op <code>_dmarc.</code>) zegt wat een ontvanger moet doen als SPF en
        DKIM niet kloppen: <code>p=none</code> (alleen rapporteren), <code>p=quarantine</code> (naar spam) of
        <code>p=reject</code> (weigeren). Met <code>p=none</code> kan iedereen mail sturen die van het domein lijkt te komen.
        Dat is een bevinding, ook al test je zelf geen phishing.</p>

        <h3>Zone transfer</h3>
        <p>Een <strong>zone transfer</strong> (AXFR) is bedoeld om een secundaire nameserver de hele zone te laten kopiëren.
        Staat hij open voor iedereen, dan krijg je in één keer alle records, ook interne namen die nooit publiek bedoeld
        waren. Het is een actief verzoek aan de server van het doel: alleen binnen je scope.</p>

        <div class="callout tip">
          <strong>Werkwijze:</strong> zet elke hostnaam die je vindt in één lijst met kolommen: naam, IP, bron (CT, DNS,
          AXFR), binnen scope ja/nee, en een opmerking ("acceptatie", "externe partij"). Die lijst is de basis van je rapport
          in taak 6.
        </div>
      `,
      lab: {
        type: 'terminal',
        user: 'tester',
        host: 'nm-recon',
        home: '/home/tester',
        cwd: '/home/tester',
        motd: 'NineMinds testmachine (oefenomgeving). Opdracht: Tulpveld Logistiek B.V., fase 1 OSINT. Lees eerst ~/opdracht/scope.txt. Alle bronnen en antwoorden zijn gesimuleerd.',
        fs: {
          '/home/tester/opdracht/scope.txt': 'Opdracht 2026-118 · Tulpveld Logistiek B.V. (fictief)\nFase 1: OSINT en verkenning, 14 t/m 18 december 2026\n\nIn scope:\n  *.tulpveld.nm.lab en tulpveld.nm.lab\n  203.0.113.0/26\nUitgesloten:\n  www.tulpveld.nm.lab (gehost door een webbureau, geen toestemming)\n\nToegestaan: passieve bronnen, DNS-queries, zone transfer op ns1/ns2\nNiet toegestaan: social engineering, inloggen met gevonden gegevens, aanvallen op derden\nContact bij kritieke vondst: security@tulpveld.nm.lab, 06-00000000 (fictief)\n',
          '/home/tester/opdracht/notities.txt': 'Lijstje voor vandaag:\n1. crt.sh (zie taak)\n2. NS, MX, TXT, _dmarc\n3. elke nieuwe naam: dig +short <naam>\n4. AXFR op beide nameservers\n',
        },
        commands: {
          'curl -s "https://crt.sh/?q=%25.tulpveld.nm.lab&output=json" | jq -r \'.[].name_value\' | sort -u': '*.tulpveld.nm.lab\nacc-portaal.tulpveld.nm.lab\nautodiscover.tulpveld.nm.lab\nbuild.tulpveld.nm.lab\nklantportaal.tulpveld.nm.lab\nmail.tulpveld.nm.lab\nplanning-test.tulpveld.nm.lab\ntulpveld.nm.lab\nvpn.tulpveld.nm.lab\nwww.tulpveld.nm.lab',
          'dig +short tulpveld.nm.lab NS': 'ns1.tulpveld.nm.lab.\nns2.tulpveld.nm.lab.',
          'dig +short tulpveld.nm.lab MX': '10 mx1.mailfabriek.example.\n20 mx2.mailfabriek.example.',
          'dig +short tulpveld.nm.lab TXT': '"v=spf1 ip4:203.0.113.25 include:_spf.mailfabriek.example include:servers.nieuwsbriefdienst.example ~all"\n"nieuwsbriefdienst-verificatie=8f31c0d27a"\n"planbord-saas-domain-verification=Qx81mZ0"',
          'dig +short _dmarc.tulpveld.nm.lab TXT': '"v=DMARC1; p=none; rua=mailto:dmarc@tulpveld.nm.lab"',
          'dig +short www.tulpveld.nm.lab': 'tulpveld.cdn-bureau.example.\n198.51.100.24',
          'dig +short vpn.tulpveld.nm.lab': '203.0.113.10',
          'dig +short acc-portaal.tulpveld.nm.lab': '203.0.113.37',
          'dig +short klantportaal.tulpveld.nm.lab': '203.0.113.36',
          'dig +short build.tulpveld.nm.lab': '203.0.113.14',
          'dig +short mail.tulpveld.nm.lab': 'mx1.mailfabriek.example.\n198.51.100.61',
          'dig +short autodiscover.tulpveld.nm.lab': 'autodiscover.mailfabriek.example.\n198.51.100.62',
          'dig planning-test.tulpveld.nm.lab': '; <<>> DiG 9.18.24 <<>> planning-test.tulpveld.nm.lab\n;; global options: +cmd\n;; Got answer:\n;; ->>HEADER<<- opcode: QUERY, status: NXDOMAIN, id: 40211\n;; flags: qr aa rd; QUERY: 1, ANSWER: 0, AUTHORITY: 1, ADDITIONAL: 1\n\n;; AUTHORITY SECTION:\ntulpveld.nm.lab.        3600    IN      SOA     ns1.tulpveld.nm.lab. hostmaster.tulpveld.nm.lab. 2026121501 7200 3600 1209600 3600\n\n;; Query time: 18 msec\n;; SERVER: 203.0.113.2#53(ns1.tulpveld.nm.lab) (UDP)\n;; WHEN: Thu Dec 17 10:12:40 CET 2026',
          'dig axfr tulpveld.nm.lab @ns1.tulpveld.nm.lab': '; <<>> DiG 9.18.24 <<>> axfr tulpveld.nm.lab @ns1.tulpveld.nm.lab\n;; global options: +cmd\ntulpveld.nm.lab.             3600 IN SOA   ns1.tulpveld.nm.lab. hostmaster.tulpveld.nm.lab. 2026121501 7200 3600 1209600 3600\ntulpveld.nm.lab.             3600 IN NS    ns1.tulpveld.nm.lab.\ntulpveld.nm.lab.             3600 IN NS    ns2.tulpveld.nm.lab.\ntulpveld.nm.lab.             3600 IN MX    10 mx1.mailfabriek.example.\ntulpveld.nm.lab.             3600 IN MX    20 mx2.mailfabriek.example.\ntulpveld.nm.lab.             3600 IN TXT   "v=spf1 ip4:203.0.113.25 include:_spf.mailfabriek.example include:servers.nieuwsbriefdienst.example ~all"\n_dmarc.tulpveld.nm.lab.      3600 IN TXT   "v=DMARC1; p=none; rua=mailto:dmarc@tulpveld.nm.lab"\nacc-portaal.tulpveld.nm.lab. 3600 IN A     203.0.113.37\nautodiscover.tulpveld.nm.lab. 3600 IN CNAME autodiscover.mailfabriek.example.\nbuild.tulpveld.nm.lab.       3600 IN A     203.0.113.14\nklantportaal.tulpveld.nm.lab. 3600 IN A    203.0.113.36\nmail.tulpveld.nm.lab.        3600 IN CNAME mx1.mailfabriek.example.\nns1.tulpveld.nm.lab.         3600 IN A     203.0.113.2\nns2.tulpveld.nm.lab.         3600 IN A     203.0.113.3\nsmtp-relay.tulpveld.nm.lab.  3600 IN A     203.0.113.25\nvpn.tulpveld.nm.lab.         3600 IN A     203.0.113.10\nwww.tulpveld.nm.lab.         3600 IN CNAME tulpveld.cdn-bureau.example.\ndc01.intern.tulpveld.nm.lab. 3600 IN A     10.40.0.10\nfs01.intern.tulpveld.nm.lab. 3600 IN A     10.40.0.12\nwms.intern.tulpveld.nm.lab.  3600 IN A     10.40.0.31\nnotitie.tulpveld.nm.lab.     3600 IN TXT   "wms gemigreerd naar 10.40.0.31 (ticket 4471) - controle-ID NM{zone_transfer_staat_open}"\ntulpveld.nm.lab.             3600 IN SOA   ns1.tulpveld.nm.lab. hostmaster.tulpveld.nm.lab. 2026121501 7200 3600 1209600 3600\n;; Query time: 31 msec\n;; SERVER: 203.0.113.2#53(ns1.tulpveld.nm.lab) (TCP)\n;; WHEN: Thu Dec 17 10:14:02 CET 2026\n;; XFR size: 22 records (messages 1, bytes 1187)',
          'dig axfr tulpveld.nm.lab @ns2.tulpveld.nm.lab': '; <<>> DiG 9.18.24 <<>> axfr tulpveld.nm.lab @ns2.tulpveld.nm.lab\n;; global options: +cmd\n; Transfer failed.',
        },
      },
      questions: [
        { q: 'Welke hostnaam uit de certificaatlogs wijst op een acceptatieomgeving?', answer: ['acc-portaal.tulpveld.nm.lab', 'acc-portaal'],
          hints: ['Draai de crt.sh-opdracht uit de uitleg.', 'Acceptatie wordt vaak afgekort tot drie letters.'],
          wrong: { '/planning-test/i': 'Dat is een testomgeving, en DNS zegt NXDOMAIN: die bestaat niet meer. Gevraagd is de acceptatieomgeving.', '/klantportaal/i': 'Dat is de productieversie van het portaal.' },
          why: 'Acceptatieomgevingen zijn vaak minder goed beveiligd dan productie, maar draaien wel met echte code en soms echte data.',
          explain: 'acc-portaal.tulpveld.nm.lab (203.0.113.37) staat in CT en bestaat nog in DNS: binnen scope en een goede kandidaat voor fase 2.' },
        { q: 'Welke DMARC-policy (de waarde van p=) heeft tulpveld.nm.lab?', answer: ['none', 'p=none'],
          hints: ['Vraag het TXT-record op van _dmarc.tulpveld.nm.lab.'],
          wrong: { 'reject': 'Dat zou de veilige instelling zijn. Kijk nog eens naar het record.', 'quarantine': 'Kijk nog eens naar het record.', '~all': 'Dat is het einde van het SPF-record, niet de DMARC-policy.' },
          why: 'Met p=none weigert niemand nagemaakte mail namens Tulpveld. Voor een CEO-fraude of phishingcampagne is dat een open deur.',
          explain: 'p=none: ontvangers rapporteren alleen. Advies: via p=quarantine naar p=reject, na analyse van de rua-rapporten.' },
        { q: 'Welke vlag staat in de zone die een van de nameservers zomaar weggeeft?', answer: ['NM{zone_transfer_staat_open}'],
          hints: ['Probeer de zone transfer op beide nameservers.', 'Eén weigert ("Transfer failed"), de andere geeft alle records. Zoek het TXT-record met een notitie.'],
          why: 'De open AXFR lekt ook interne namen (dc01, fs01, wms) en een intern adresbereik. Die kennis spaart een aanvaller na een eerste inbraak veel zoekwerk.',
          explain: 'ns1 staat AXFR toe voor iedereen, ns2 niet. Fix: zone transfers alleen toestaan naar de secundaire nameservers (op IP-adres of met TSIG), en interne namen niet in de publieke zone zetten.' },
        { q: 'www.tulpveld.nm.lab wijst via een CNAME naar tulpveld.cdn-bureau.example. Wat betekent dat voor je test?', options: ['De website draait bij een derde partij; ook zonder de uitsluiting zou je daar aparte toestemming voor nodig hebben', 'Je mag het IP-adres van de CDN scannen, want de naam is van Tulpveld', 'Een CNAME is altijd een kwetsbaarheid', 'Niets: CNAME-records zijn alleen voor mail'], answer: 0,
          wrong: { 1: 'De naam is van Tulpveld, de server niet. Toestemming moet komen van wie de server beheert.', 2: 'Alleen een CNAME naar een dienst die niet meer bestaat, kan een takeover-risico zijn.', 3: 'CNAME is een algemene alias. Voor mail is er het MX-record.' },
          why: 'Wat in DNS onder de naam van de klant staat, draait vaak bij anderen. Toestemming volgt de eigenaar van het systeem, niet de naam.',
          explain: 'De CNAME en het IP-adres 198.51.100.24 horen bij het webbureau. Daarom staat www buiten de scope.' },
      ],
    },

    {
      title: 'Taak 3 — WHOIS, RDAP, ASN en zoekmachines voor apparaten',
      content: `
        <p>DNS vertelt welke namen naar welke adressen wijzen. De volgende vraag is: <strong>van wie</strong> zijn die
        adressen, en wat draait erop? Daarvoor gebruik je registratiegegevens en zoekmachines die het hele internet
        scannen.</p>

        <h3>WHOIS en RDAP</h3>
        <p><strong>WHOIS</strong> is het oude tekstprotocol om registratiegegevens op te vragen bij een domeinregistry of
        een regionaal internetregister (zoals RIPE NCC in Europa). <strong>RDAP</strong> is de moderne opvolger: dezelfde
        gegevens, maar in JSON en met een vast formaat. Sinds de AVG zijn persoonsgegevens van registranten meestal
        afgeschermd ("REDACTED FOR PRIVACY"). Wat je nog wel ziet: registrar, aanmaakdatum, nameservers en, bij IP-adressen,
        de eigenaar van het netblok.</p>

        <h3>ASN en IP-reeksen</h3>
        <p>Het internet bestaat uit netwerken die elk een <strong>Autonomous System Number</strong> (ASN) hebben en via BGP
        bekendmaken welke IP-reeksen ze routeren. Een groot bedrijf heeft soms een eigen ASN; een kleiner bedrijf zoals
        Tulpveld krijgt een blok van zijn provider. In de RIPE-database staat dan een <code>inetnum</code> met de naam van de
        klant. Zo vind je reeksen die je via DNS nooit zou zien, en zo controleer je of een adres echt van de klant is.</p>

        <h3>Shodan en Censys</h3>
        <p>Diensten als <strong>Shodan</strong> en <strong>Censys</strong> scannen continu het hele IPv4-internet en
        bewaren wat ze zien: open poorten, banners, versienummers, paginatitels en TLS-certificaten. Jij zoekt in hun
        database; het doel ziet jou niet. Twee kanttekeningen:</p>
        <ul>
          <li>De gegevens kunnen <strong>verouderd</strong> zijn. Kijk naar de datum "last seen" en bevestig later, binnen je
          scope, met je eigen scan.</li>
          <li>Het is een momentopname van wat <em>iedereen</em> kan zien. Wat jij in Shodan vindt, vindt een aanvaller ook.
          Dat maakt het een sterk argument in je rapport.</li>
        </ul>
        <p>Een veelgebruikte truc: zoek op een kenmerk in plaats van een IP-adres, zoals de naam in het TLS-certificaat of
        een unieke paginatitel. Zo vind je ook servers van de klant die ergens anders gehost worden. Een wildcardcertificaat
        (<code>CN=*.tulpveld.nm.lab</code>) vertelt je wel dat een server van Tulpveld is, maar niet welke hostnaam erbij
        hoort. Die koppeling maak je met DNS.</p>

        <p>In het lab staan vijf fragmenten die je collega al heeft verzameld. Combineer ze.</p>
      `,
      lab: {
        type: 'osintpuzzle',
        scenario: 'Vijf fragmenten uit RDAP en uit een zoekmachine voor apparaten, verzameld op 16 december 2026. Wat is van Tulpveld, wat niet, en wat valt op?',
        records: [
          { title: 'RDAP · domein tulpveld.nm.lab', icon: '📄', lines: ['registrar: Registrar Voorbeeld B.V.', 'registration: 2009-03-12', 'registrant: REDACTED FOR PRIVACY', 'nameservers: ns1.tulpveld.nm.lab, ns2.tulpveld.nm.lab', 'status: client transfer prohibited'] },
          { title: 'RDAP · IP 203.0.113.14', icon: '🌐', lines: ['inetnum: 203.0.113.0 - 203.0.113.63', 'netname: TULPVELD-NET', 'descr: Tulpveld Logistiek B.V.', 'country: NL', 'parent: POLDERLINK-PA (203.0.113.0/24)', 'origin: AS64500 (Polderlink Internet)'] },
          { title: 'RDAP · IP 198.51.100.24', icon: '🌐', lines: ['inetnum: 198.51.100.0 - 198.51.100.127', 'netname: CDN-BUREAU-EU', 'descr: CDN Bureau Ltd, gedeelde hosting', 'origin: AS64511'] },
          { title: 'Hostkaart 203.0.113.14 (last seen 2026-12-02)', icon: '🔎', lines: ['22/tcp  OpenSSH 8.9p1 Ubuntu-3ubuntu0.10', '8443/tcp  HTTP 200  title: "Dashboard [Jenkins]"', '  header: X-Jenkins: 2.401.1', '  TLS: subject CN=*.tulpveld.nm.lab, verloopt 2027-02-28'] },
          { title: 'Hostkaart 203.0.113.37 (last seen 2026-12-14)', icon: '🔎', lines: ['443/tcp  nginx  title: "Klantportaal - ACCEPTATIE"', '  TLS: SAN acc-portaal.tulpveld.nm.lab', '3306/tcp  MySQL 8.0.36 (bereikbaar vanaf internet)'] },
        ],
        ask: [
          { q: 'Welk netblok (in CIDR-notatie) staat op naam van Tulpveld?', answer: ['203.0.113.0/26'], hint: '203.0.113.0 tot en met .63 zijn 64 adressen.' },
          { q: 'Welk AS-nummer kondigt die reeks aan?', answer: ['AS64500', '64500'], hint: 'Kijk bij origin.' },
        ],
      },
      questions: [
        { q: 'Welke databasedienst staat volgens de hostkaarten open naar internet op de acceptatieserver? Geef het poortnummer.', answer: ['3306', '3306/tcp'],
          hints: ['Kijk naar de hostkaart van 203.0.113.37.'],
          wrong: { '443': 'Dat is de webserver. Gevraagd is de database.', '8443': 'Dat is de Jenkins op een andere server.' },
          why: 'Een database die vanaf internet bereikbaar is, is een aanvalsoppervlak dat er niet hoort te zijn, wat de versie ook is.',
          explain: 'MySQL op 3306/tcp, bereikbaar vanaf internet. Advies: alleen bereikbaar vanaf de applicatieserver of via VPN.' },
        { q: 'Waarom bevestig je wat Shodan of Censys laat zien later met een eigen scan, binnen de scope?', options: ['Omdat de gegevens van een eerder moment zijn en de situatie veranderd kan zijn', 'Omdat Shodan alleen fictieve gegevens toont', 'Omdat een eigen scan altijd passief is', 'Omdat je Shodan-resultaten niet in een rapport mag noemen'], answer: 0,
          wrong: { 1: 'Shodan toont echte scanresultaten, alleen niet per se actuele.', 2: 'Een eigen scan is juist actief.', 3: 'Je mag ze noemen, met bron en datum.' },
          why: 'Een bevinding op basis van oude gegevens kan onterecht zijn. Een eigen bevestiging maakt je rapport onaantastbaar.',
          explain: 'Kijk naar "last seen". Een poort die op 2 december open stond, kan nu dicht zijn, of juist andersom.' },
        { q: 'Het registrantveld van tulpveld.nm.lab toont "REDACTED FOR PRIVACY". Wat is de juiste conclusie?', options: ['Normaal sinds de AVG: persoonsgegevens van registranten worden afgeschermd', 'Het domein is gestolen', 'Het domein is niet van Tulpveld en valt buiten scope', 'De registrar is kwetsbaar'], answer: 0,
          wrong: { 1: 'Afscherming zegt niets over diefstal.', 2: 'Eigendom blijkt uit de opdracht en de nameservers; de afscherming is standaard.', 3: 'Dit is een privacymaatregel, geen fout.' },
          explain: 'Na de AVG schermen registries en registrars persoonsgegevens standaard af. Registrar, datum en nameservers blijven zichtbaar.' },
      ],
    },

    {
      title: 'Taak 4 — Archieven, documenten en het e-mailformaat',
      tryFirst: true,
      intro: `
        <p>In <code>~/buit</code> staan twee pdf's en een vacaturetekst die je via een zoekmachine op de site van Tulpveld
        vond. Lees de metadata, bekijk wat het Internet Archive van de site bewaarde en leid het e-mailformaat af. De
        opdrachten staan in de uitleg.</p>
      `,
      content: `
        <h3>Het Internet Archive</h3>
        <p>De <strong>Wayback Machine</strong> bewaart oude versies van websites. Via de CDX-interface vraag je een lijst op
        van alle URL's die het archief ooit van een domein zag. Daar zitten paden tussen die niet meer gelinkt zijn: een
        oude beheerpagina, een API-documentatie, een back-upbestand. Of ze nog bestaan, toets je later, binnen scope, met
        één nette aanvraag.</p>
        <pre><code>curl -s "http://web.archive.org/cdx/search/cdx?url=tulpveld.nm.lab/*&amp;output=txt&amp;fl=timestamp,original,statuscode&amp;collapse=urlkey"
curl -s "http://web.archive.org/web/2023/https://www.tulpveld.nm.lab/team.html"</code></pre>

        <h3>Metadata in documenten</h3>
        <p>Een pdf of Word-bestand bevat meer dan de tekst. In de <strong>metadata</strong> staan vaak de auteur (soms als
        gebruikersnaam), het programma en de versie waarmee het gemaakt is, en bij Office-documenten het pad naar het
        sjabloon. Dat pad verraadt soms een interne bestandsserver. Het hulpmiddel <code>exiftool</code> leest het uit.</p>
        <pre><code>cd ~/buit
exiftool offerte-tarieven-2025.pdf
exiftool jaarverslag-2024.pdf
cat vacature-it-beheerder.txt</code></pre>

        <h3>Medewerkers en e-mailformaat</h3>
        <p>Voor een pentest wil je weten welk formaat e-mailadressen hebben (bijvoorbeeld <code>voorletter.achternaam</code>),
        en welke rollen er zijn. Dat helpt bij het beoordelen van het risico van phishing en wachtwoordaanvallen, ook als je
        die zelf niet uitvoert. Eén voorbeeldadres in een vacature of document is genoeg om het formaat af te leiden. Een
        vacature vertelt daarnaast vaak welke technologie men gebruikt.</p>
        <div class="callout warn">
          <strong>Grens:</strong> je noteert namen en functies alleen voor zover ze bij hun werk horen en nodig zijn voor de
          opdracht. Je maakt geen lijst van privéaccounts, adressen of familieleden, en je benadert niemand. Een lijst met
          e-mailadressen in een rapport is zelf gevoelig: zet er alleen het formaat en het aantal in, niet de volledige lijst.
        </div>
      `,
      lab: {
        type: 'terminal',
        user: 'tester',
        host: 'nm-recon',
        home: '/home/tester',
        cwd: '/home/tester/buit',
        motd: 'NineMinds testmachine (oefenomgeving). De bestanden in ~/buit zijn openbaar gevonden documenten van Tulpveld (fictief).',
        fs: {
          '/home/tester/buit/offerte-tarieven-2025.pdf': '%PDF-1.7\n[Offerte tarieven 2025 - Tulpveld Logistiek, fictief]\n',
          '/home/tester/buit/jaarverslag-2024.pdf': '%PDF-1.6\n[Jaarverslag 2024 - Tulpveld Logistiek, fictief]\n',
          '/home/tester/buit/vacature-it-beheerder.txt': 'Vacature: IT-beheerder (32-40 uur), Tulpveld Logistiek, Venlo-Oost (fictief)\n\nJe beheert samen met Ahmed onze Windows Server 2019-omgeving met Active Directory,\nhet warehousemanagementsysteem en onze build-straat in Jenkins. Back-ups maken we met Veeam.\nRemote werken gaat via onze SSL-VPN.\n\nVragen? Mail Petra van Dijk (HR) via p.vandijk@tulpveld.nm.lab\n',
        },
        commands: {
          'exiftool offerte-tarieven-2025.pdf': 'ExifTool Version Number         : 12.76\nFile Name                       : offerte-tarieven-2025.pdf\nFile Size                       : 184 kB\nFile Type                       : PDF\nPDF Version                     : 1.7\nPage Count                      : 3\nLanguage                        : nl-NL\nTitle                           : Offerte tarieven 2025\nAuthor                          : s.deboer\nCreator                         : Microsoft Word 2016\nProducer                        : Microsoft Word 2016\nCreate Date                     : 2025:01:08 09:41:22+01:00\nModify Date                     : 2025:01:08 09:43:05+01:00\nTemplate                        : \\\\fs01.intern.tulpveld.nm.lab\\sjablonen$\\Offerte-2024.dotx\nCompany                         : Tulpveld Logistiek B.V.',
          'exiftool jaarverslag-2024.pdf': 'ExifTool Version Number         : 12.76\nFile Name                       : jaarverslag-2024.pdf\nFile Size                       : 2.1 MB\nFile Type                       : PDF\nPDF Version                     : 1.6\nPage Count                      : 28\nTitle                           : Jaarverslag 2024\nAuthor                          : Tulpveld Communicatie\nCreator                         : Adobe InDesign 19.0 (Windows)\nProducer                        : Adobe PDF Library 17.0\nCreate Date                     : 2025:04:02 14:10:51+02:00',
          'curl -s "http://web.archive.org/cdx/search/cdx?url=tulpveld.nm.lab/*&output=txt&fl=timestamp,original,statuscode&collapse=urlkey"': '20140611083012 http://www.tulpveld.nm.lab/ 200\n20160302121544 http://www.tulpveld.nm.lab/beheer/login.php 200\n20190917101022 https://www.tulpveld.nm.lab/backup/klantportaal-2019.zip 200\n20210514090133 https://klantportaal.tulpveld.nm.lab/api/v1/docs 200\n20230120150812 https://www.tulpveld.nm.lab/team.html 200\n20240812093044 https://www.tulpveld.nm.lab/vacatures/it-beheerder 200\n20251103112231 https://www.tulpveld.nm.lab/contact 200',
          'curl -s "http://web.archive.org/web/2023/https://www.tulpveld.nm.lab/team.html"': '<html><head><title>Ons team - Tulpveld Logistiek</title></head><body>\n<h1>Ons team</h1>\n<ul>\n  <li>Jeroen Tulp - directeur</li>\n  <li>Petra van Dijk - HR</li>\n  <li>Ahmed El Idrissi - IT-beheer</li>\n  <li>Sanne de Boer - planning en offertes</li>\n</ul>\n<!-- archiefkopie 2023-01-20 -->\n</body></html>',
        },
      },
      questions: [
        { q: 'Welke interne bestandsserver (volledige hostnaam) verraadt de metadata van de offerte?', answer: ['fs01.intern.tulpveld.nm.lab', 'fs01'],
          hints: ['Draai exiftool op de offerte.', 'Kijk naar het veld Template: een UNC-pad begint met twee backslashes.'],
          wrong: { '/dc01/i': 'Die naam zag je in de zone transfer, niet in de metadata.' },
          why: 'Interne servernamen en share-namen helpen een aanvaller na een eerste inbraak. Metadata opschonen voor publicatie kost niets.',
          explain: 'Template: \\\\fs01.intern.tulpveld.nm.lab\\sjablonen$\\Offerte-2024.dotx. Ook de auteur (s.deboer) is een gebruikersnaam.' },
        { q: 'Welk e-mailadres zou Ahmed El Idrissi volgens het formaat van Tulpveld hebben?', answer: ['a.elidrissi@tulpveld.nm.lab'],
          hints: ['Zoek in de vacature een voorbeeldadres, en in de archiefkopie van team.html de volledige namen.', 'Petra van Dijk wordt p.vandijk: voorletter, punt, achternaam zonder spaties.'],
          wrong: { '/el\\.idrissi|el-idrissi|el_idrissi/i': 'Bij van Dijk verdwijnt de spatie zonder vervangend teken. Doe hetzelfde bij El Idrissi.', '/ahmed/i': 'Het formaat gebruikt alleen de voorletter.' },
          why: 'Met het formaat en een paar namen kan een aanvaller gericht phishen of wachtwoorden sprayen. Dat hoort als risico in je rapport, met het advies om MFA en DMARC op orde te hebben.',
          explain: 'Formaat: voorletter.achternaam, kleine letters, zonder spaties. Dat geeft a.elidrissi@tulpveld.nm.lab. Bevestigen doe je niet door te mailen; het blijft een afgeleide.' },
        { q: 'Het archief toont /backup/klantportaal-2019.zip met status 200 in 2019. Wat is binnen deze opdracht de nette volgende stap?', options: ['Vastleggen, en in fase 2 met één verzoek (zonder te downloaden) nagaan of het bestand nog bestaat; bestaat het, dan direct melden', 'Het zip-bestand uit het archief downloaden en uitpakken om te zien wat erin zit', 'Niets doen: het is van 2019 dus niet meer relevant', 'Het bestand delen met je collega\'s via de chat'], answer: 0,
          wrong: { 1: 'Een back-up van een klantportaal bevat waarschijnlijk persoonsgegevens. Downloaden is meer dan nodig is voor het bewijs.', 2: 'Oude bestanden blijven vaak jaren staan. Juist dat is de bevinding.', 3: 'Delen buiten het dossier is een datalek in wording.' },
          why: 'Bewijs leveren met zo min mogelijk data: dat bestaan genoeg is voor de bevinding, beschermt de klant en jezelf.',
          explain: 'Noteer het pad met bron en datum. Toets het bestaan met een HEAD-verzoek als dat binnen de afspraken valt, en meld het direct.' },
      ],
    },

    {
      title: 'Taak 5 — Gelekte wachtwoorden en secrets in openbare code',
      content: `
        <p>Twee bronnen leveren bij bijna elke verkenning iets op: oude datalekken waarin adressen van medewerkers staan, en
        openbare code waarin per ongeluk sleutels zijn gezet. Bij beide is de regel hetzelfde: <strong>je stelt vast dat het
        bestaat, je gebruikt het niet.</strong></p>

        <h3>Have I Been Pwned</h3>
        <p><strong>Have I Been Pwned</strong> (HIBP) houdt bij welke e-mailadressen in bekende datalekken voorkomen. Met de
        <em>domeinzoekopdracht</em> ziet de eigenaar van een domein welke adressen in welke lekken staan. Dat vereist dat
        het domein geverifieerd is; laat de klant dat doen of de uitkomst met je delen. HIBP toont geen wachtwoorden, alleen
        de naam van het lek en welke soorten gegevens erin zaten. Daarnaast is er <em>Pwned Passwords</em>: een dienst die
        zegt of een wachtwoord in lekken voorkomt, via k-anonimiteit (je stuurt alleen de eerste vijf tekens van de SHA-1-hash).
        Applicaties kunnen dat gebruiken om bekende wachtwoorden te weigeren.</p>
        <p>Wat je <strong>niet</strong> doet: combolijsten of databasedumps downloaden of kopen om de echte wachtwoorden te
        zien, en ze al helemaal niet proberen. Dat is heling van gegevens (art. 139g Sr) en inloggen is computervredebreuk.
        Het advies aan de klant volgt al uit het bestaan: MFA, wachtwoordreset voor de getroffen accounts, en controle op
        gelekte wachtwoorden bij het instellen.</p>

        <h3>GitHub-dorking op secrets</h3>
        <p>Ontwikkelaars zetten soms een API-sleutel, wachtwoord of <code>.env</code>-bestand in een openbare repository. Ook
        als ze het later verwijderen, blijft het in de <strong>git-geschiedenis</strong> staan. Je zoekt met de zoekfunctie
        van GitHub op de domeinnaam en op typische namen, bijvoorbeeld:</p>
        <pre><code>"tulpveld.nm.lab" password
"tulpveld.nm.lab" filename:.env
org:tulpveld-dev "api_key"</code></pre>
        <p>Tools als <strong>gitleaks</strong> en <strong>TruffleHog</strong> doorzoeken een hele repository inclusief
        geschiedenis op patronen van sleutels. Een treffer betekent nog niet dat de sleutel werkt. Of hij werkt, test je
        <em>niet</em> zelf; dat laat je de klant controleren.</p>

        <h3>Wat te doen bij een treffer</h3>
        <ol>
          <li>Leg vast: repository, bestand, commit, datum. Maskeer de sleutel zelf in je notities (alleen begin en eind).</li>
          <li>Meld het <strong>direct</strong> aan de contactpersoon uit de opdracht. Een geldige cloudsleutel wacht niet tot
          het rapport.</li>
          <li>Advies: de sleutel <strong>intrekken en vervangen</strong> (roteren). Alleen het bestand verwijderen of de
          geschiedenis herschrijven is niet genoeg: kopieën en forks bestaan al. Daarna: secret scanning en push protection
          aanzetten, en secrets in een kluis bewaren in plaats van in code.</li>
        </ol>

        <p>In het lab staat het overzicht dat je collega gisteren maakte: de HIBP-uitkomst die Tulpveld deelde en een
        gitleaks-scan van een openbare repository van een ontwikkelaar van Tulpveld.</p>
      `,
      lab: {
        type: 'logs',
        title: 'recon/lekken-overzicht.txt',
        lines: `== Have I Been Pwned · domeinzoekopdracht tulpveld.nm.lab (gedeeld door Tulpveld, domein geverifieerd 2026-12-10) ==
j.tulp@tulpveld.nm.lab          Breaches: Zakenforum-NL (2017)
p.vandijk@tulpveld.nm.lab       Breaches: Fietsforum (2019), Receptenapp (2021)
s.deboer@tulpveld.nm.lab        Breaches: Receptenapp (2021)
a.elidrissi@tulpveld.nm.lab     Breaches: Gamewinkel (2020), Zakenforum-NL (2017)
planning@tulpveld.nm.lab        Breaches: Planbord-SaaS (2024)
info@tulpveld.nm.lab            Breaches: Zakenforum-NL (2017)
m.verbeek@tulpveld.nm.lab       Breaches: Fietsforum (2019)
-- 7 adressen in 6 lekken. Gegevenstypen o.a.: e-mailadressen, wachtwoorden (gehasht), namen, IP-adressen.
-- Let op: Planbord-SaaS (2024) bevatte wachtwoorden in platte tekst.

== GitHub-zoekopdracht "tulpveld.nm.lab" (16-12-2026) ==
github.com/tulpveld-dev/planner-tools   README.md              "Deploy naar build.tulpveld.nm.lab via Jenkins"
github.com/tulpveld-dev/planner-tools   config/settings.example.py   "SMTP_HOST = 'smtp-relay.tulpveld.nm.lab'"
github.com/aelidrissi/dotfiles          .ssh/config            "Host wms HostName wms.intern.tulpveld.nm.lab User beheer"

== gitleaks detect --source planner-tools --log-opts="--all" (v8.18.2) ==
Finding:     AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
Secret:      AKIA****************MPLE
RuleID:      aws-access-token
Entropy:     3.684184
File:        deploy/.env
Line:        4
Commit:      9c41e7a2d0b5f3e8a1c6b7d4e2f90a1b3c5d7e9f
Author:      Ahmed El Idrissi
Date:        2025-03-04T16:22:10Z

Finding:     JENKINS_API_TOKEN=11d3************************a9e0
Secret:      11d3************************a9e0
RuleID:      generic-api-key
Entropy:     4.012773
File:        deploy/.env
Line:        7
Commit:      9c41e7a2d0b5f3e8a1c6b7d4e2f90a1b3c5d7e9f
Author:      Ahmed El Idrissi
Date:        2025-03-04T16:22:10Z

1:22PM INF 214 commits scanned.
1:22PM INF scan completed in 1.84s
1:22PM WRN leaks found: 2

== git log --oneline -- deploy/.env ==
b7e2c90 verwijder .env uit repo (oeps)
9c41e7a deploy-script voor build-server`,
      },
      questions: [
        { q: 'In welk bestand van de repository planner-tools vond gitleaks de sleutels?', answer: ['deploy/.env', '.env'],
          hints: ['Kijk bij het veld File van de findings.'],
          wrong: { '/settings\\.example/i': 'Daar staat alleen een hostnaam, geen secret.' },
          explain: 'Beide treffers staan in deploy/.env, toegevoegd in commit 9c41e7a.' },
        { q: 'Het bestand is in commit b7e2c90 verwijderd. Waarom is de sleutel daarmee niet veilig?', options: ['Hij staat nog in de git-geschiedenis en kan al gekopieerd zijn; alleen intrekken en vervangen helpt', 'Omdat GitHub verwijderde bestanden automatisch terugzet', 'Hij is wel veilig: verwijderd is verwijderd', 'Omdat gitleaks de sleutel nu openbaar heeft gemaakt'], answer: 0,
          wrong: { 1: 'GitHub zet niets terug, maar de oude commit bestaat gewoon nog.', 2: 'Iedereen die de repository kloont, heeft commit 9c41e7a en dus de sleutel.', 3: 'gitleaks leest alleen wat al openbaar is.' },
          why: 'Rotatie is de enige echte fix voor een gelekt secret. Geautomatiseerde scanners van aanvallers vinden sleutels op GitHub vaak binnen minuten.',
          explain: 'Git bewaart elke versie. De sleutel moet worden ingetrokken en vervangen; daarna secret scanning en push protection aanzetten.' },
        { q: 'Welk lek uit het HIBP-overzicht is het zorgwekkendst voor Tulpveld zelf, omdat er wachtwoorden in platte tekst in zaten?', answer: ['Planbord-SaaS', 'planbord-saas (2024)', 'planbord'],
          hints: ['Lees de regels die met -- beginnen onder het HIBP-overzicht.'],
          why: 'Een gedeeld adres als planning@ gebruikt vaak één wachtwoord voor meerdere diensten. Als dat wachtwoord ook op een eigen systeem werkt, is het een open deur.',
          explain: 'Planbord-SaaS (2024) bevatte platte wachtwoorden en raakt het gedeelde adres planning@. Advies: wachtwoord van dat account wijzigen, MFA, en controleren of het hergebruikt is.' },
        { q: 'Je collega stelt voor de AWS-sleutel "even te proberen" om te zien of hij nog werkt. Wat is het juiste antwoord?', options: ['Nee: dat is inloggen met andermans gegevens. Direct melden; de klant controleert en roteert zelf', 'Ja, met de AWS-cli, maar alleen lezen', 'Ja, want de repository is openbaar', 'Alleen als het buiten kantoortijd is, zodat niemand last heeft'], answer: 0,
          wrong: { 1: 'Ook alleen lezen is toegang tot een systeem zonder toestemming, en het cloudaccount valt niet eens in je scope.', 2: 'Openbaar vinden is iets anders dan toestemming om te gebruiken.', 3: 'Het tijdstip verandert niets aan de rechtmatigheid.' },
          why: 'Een tester die een gevonden sleutel gebruikt, wordt zelf het incident, en verpest het bewijs in de logs van de klant.',
          explain: 'Vastleggen, maskeren, direct melden. De klant (of de cloudbeheerder) kan in de eigen logs zien of de sleutel geldig is en of iemand anders hem al gebruikte.' },
      ],
    },

    {
      title: 'Taak 6 — Het verkenningsrapport',
      content: `
        <p>Een verkenning zonder rapport is een stapel notities. Het verkenningsrapport is het eerste product voor de klant
        en het plan voor fase 2. Het beantwoordt drie vragen: wat is er van ons te zien, wat is daarvan het risico, en wat
        moeten we eraan doen?</p>

        <h3>De opbouw</h3>
        <ol>
          <li><strong>Samenvatting</strong> in drie tot vijf zinnen, voor de directie: de belangrijkste vondsten en de urgentie.</li>
          <li><strong>Scope en werkwijze</strong>: welke bronnen, welke periode, wat passief en wat actief was.</li>
          <li><strong>Aanvalsoppervlak</strong>: de tabel met hostnamen, IP-adressen, bron, eigenaar en binnen of buiten scope.</li>
          <li><strong>Bevindingen</strong> met ernst, bewijs (bron en datum) en advies. Zet een vondst die direct gevaar
          oplevert (een geldige sleutel) bovenaan en noem dat je hem al gemeld hebt.</li>
          <li><strong>Prioriteiten voor fase 2</strong>: welke systemen test je eerst, en waarom.</li>
          <li><strong>Bijlage</strong> met de ruwe gegevens, persoonsgegevens geminimaliseerd.</li>
        </ol>

        <h3>Prioriteren</h3>
        <p>Je kunt niet alles tegelijk testen. Een goede volgorde begint bij systemen die <strong>vanaf internet
        bereikbaar</strong> zijn, <strong>veel macht</strong> hebben (een buildserver kan code naar productie zetten, een
        VPN geeft toegang tot het interne net) en waar <strong>meerdere bronnen</strong> naar wijzen. Als een hostnaam uit de
        certificaatlogs, een adres uit DNS, een hostkaart met een beheerinterface en een readme in openbare code allemaal naar
        hetzelfde systeem wijzen, staat dat bovenaan.</p>

        <h3>Wat de verdediger had kunnen zien en doen</h3>
        <table>
          <thead><tr><th>Vondst</th><th>Wat het had voorkomen</th></tr></thead>
          <tbody>
            <tr><td>Interne namen in de publieke zone, open AXFR</td><td>Zone transfers beperken tot de secundaire nameservers (TSIG), split-horizon DNS voor interne namen.</td></tr>
            <tr><td>Vergeten acceptatie- en testnamen in CT</td><td>Eigen CT-monitoring (meldingen bij elk nieuw certificaat), een inventaris van alle omgevingen met eigenaar.</td></tr>
            <tr><td>Database en beheerinterface aan internet</td><td>Beheer alleen via VPN, firewallregels per dienst, periodieke externe scan van het eigen bereik (attack surface management).</td></tr>
            <tr><td>Metadata in documenten</td><td>Metadata verwijderen bij publicatie (bijvoorbeeld via een exportprofiel).</td></tr>
            <tr><td>Sleutel in openbare code</td><td>Secret scanning en push protection, secrets in een kluis, en een beleid voor privérepositories van medewerkers.</td></tr>
            <tr><td>Adressen in datalekken, DMARC p=none</td><td>MFA overal, controle op gelekte wachtwoorden, HIBP-meldingen voor het domein, DMARC naar p=reject.</td></tr>
          </tbody>
        </table>
        <p>Een verdediger ziet van passieve verkenning niets in de eigen logs. Wat hij wel ziet: de zone transfer
        (AXFR-verzoeken in de logs van de nameserver) en later de eerste actieve stappen. Juist daarom loont het om zelf
        regelmatig te kijken wat er over je te vinden is.</p>

        <p>Werk in het lab zes keuzes af die je bij het schrijven van het rapport tegenkomt.</p>
      `,
      lab: {
        type: 'scenario',
        title: 'Het verkenningsrapport voor Tulpveld',
        scenario: 'Je schrijft het verkenningsrapport voor Tulpveld Logistiek (fictief). Je collega leest mee. Zes keer moet je kiezen hoe je iets opschrijft of aanpakt.',
        pass: 5,
        flag: 'NM{verkenning_netjes_gerapporteerd}',
        steps: [
          { situation: 'Het is woensdagmiddag. De gitleaks-scan vond een AWS-sleutel van een ontwikkelaar van Tulpveld. Het rapport is pas vrijdag klaar.', choices: [
            { label: 'Nu bellen of mailen naar het contactadres uit de opdracht, met repository, commit en datum, en de sleutel gemaskeerd', good: true, feedback: 'Goed. Een mogelijk geldige cloudsleutel is een kritieke vondst. Melden kan niet wachten op het rapport.' },
            { label: 'In het rapport zetten; vrijdag is snel genoeg', good: false, feedback: 'Fout. Twee dagen is lang voor een sleutel die ook door scanners van aanvallers gevonden wordt.' },
            { label: 'De ontwikkelaar via zijn privé-GitHub een bericht sturen', good: false, feedback: 'Fout. Je meldt via het afgesproken kanaal bij de opdrachtgever, niet buiten de opdracht om bij een persoon.' },
          ] },
          { situation: 'In de bijlage wil je de HIBP-uitkomst opnemen.', choices: [
            { label: 'Het aantal adressen, de lekken en de soorten gegevens noemen; de volledige adreslijst alleen als de klant daarom vraagt, via een beveiligd kanaal', good: true, feedback: 'Goed. Dataminimalisatie: het rapport gaat door veel handen.' },
            { label: 'De gelekte wachtwoorden opzoeken en als bijlage meesturen, zodat de klant weet welke te wijzigen', good: false, feedback: 'Fout. Daarvoor moet je gestolen gegevens ophalen (art. 139g Sr), en de klant heeft ze niet nodig: alle getroffen accounts krijgen een reset.' },
            { label: 'Ook de privé-e-mailadressen van de medewerkers erbij zoeken', good: false, feedback: 'Fout. Privéaccounts vallen buiten de opdracht en de AVG staat dat niet toe.' },
          ] },
          { situation: 'De hostkaart van Shodan toont op 203.0.113.37 een MySQL-poort, gezien op 14 december. Je hebt nog niet zelf gescand.', choices: [
            { label: 'Opnemen als waarneming met bron en datum, en in fase 2 laten bevestigen met een eigen scan', good: true, feedback: 'Goed. Eerlijk over de bron, en een plan om het te bevestigen.' },
            { label: 'Opnemen als bevestigde kritieke kwetsbaarheid', good: false, feedback: 'Fout. Een open poort in een externe database is een aanwijzing, nog geen bevestigde bevinding.' },
            { label: 'Weglaten, want je hebt het niet zelf gezien', good: false, feedback: 'Fout. Wat iedereen in Shodan kan zien, is juist relevant. Noem het, met de juiste status.' },
          ] },
          { situation: 'De zone transfer op ns1 lukte en gaf interne namen als dc01 en wms. Hoe beschrijf je de ernst?', choices: [
            { label: 'Middel: geen directe toegang, maar het lekt de interne structuur en hoort snel dicht', good: true, feedback: 'Goed. Een open AXFR is een informatielek dat de volgende stappen van een aanvaller makkelijker maakt.' },
            { label: 'Kritiek: hiermee kan iedereen binnenkomen', good: false, feedback: 'Fout. Een zonelijst geeft geen toegang. Overdrijven maakt je rapport ongeloofwaardig.' },
            { label: 'Geen bevinding: DNS is toch openbaar', good: false, feedback: 'Fout. Publieke records zijn openbaar, de volledige zone met interne namen hoort dat niet te zijn.' },
          ] },
          { situation: 'De opdrachtgever vraagt of je in fase 2 "ook even een paar medewerkers kunt bellen om te testen of ze hun wachtwoord geven".', choices: [
            { label: 'Uitleggen dat dat social engineering is en buiten de huidige opdracht valt; voorstellen het als aparte, schriftelijk vastgelegde opdracht te doen, met afspraken over wie het weet en hoe medewerkers beschermd worden', good: true, feedback: 'Goed. Social engineering vraagt eigen afspraken, ook met HR en de ondernemingsraad.' },
            { label: 'Doen: de opdrachtgever vraagt het zelf', good: false, feedback: 'Fout. Een mondelinge vraag is geen getekende scope. Leg het eerst vast.' },
            { label: 'Doen, maar alleen bij de IT-afdeling', good: false, feedback: 'Fout. Ook dat is social engineering buiten de opdracht.' },
          ] },
          { situation: 'Je bepaalt de volgorde voor fase 2. Welk systeem zet je bovenaan?', choices: [
            { label: 'Het systeem waar meerdere bronnen naar wijzen en dat veel macht heeft: de server met de vanaf internet bereikbare buildomgeving', good: true, feedback: 'Goed. Een buildserver kan code naar productie zetten, staat aan internet en wordt genoemd in DNS, een hostkaart en openbare code.' },
            { label: 'De publieke website, want die ziet iedereen', good: false, feedback: 'Fout. Die staat buiten scope; hij draait bij het webbureau.' },
            { label: 'planning-test, want testomgevingen zijn altijd zwak', good: false, feedback: 'Fout. Die naam staat in de certificaatlogs, maar bestaat niet meer in DNS.' },
          ] },
        ],
      },
      questions: [
        { q: 'Welke vlag krijg je als je het rapportscenario met minstens vijf goede keuzes afrondt?', answer: ['NM{verkenning_netjes_gerapporteerd}'],
          hints: ['Werk alle zes de beslismomenten in het lab af.', 'Kies steeds de optie die proportioneel is en binnen de opdracht blijft.'],
          explain: 'Melden via het afgesproken kanaal, minimaliseren, eerlijk over bron en status, ernst niet overdrijven, scope bewaken en slim prioriteren.' },
        { q: 'Een verdediger wil weten of iemand zijn domein aan het verkennen is. Wat kan hij van deze verkenning in zijn eigen logs terugzien?', options: ['De AXFR-verzoeken op de nameserver; de zoekopdrachten in crt.sh, Shodan en het archief niet', 'Alles: elke zoekopdracht op crt.sh komt in zijn logs', 'Niets, ook de zone transfer niet', 'Alleen de zoekopdrachten in HIBP'], answer: 0,
          wrong: { 1: 'crt.sh is een derde partij. Het doel ziet die zoekopdrachten niet.', 2: 'De zone transfer is een verzoek aan zijn eigen server en staat in de logs van de nameserver.', 3: 'Ook HIBP is een derde partij.' },
          why: 'Passieve verkenning kun je niet detecteren, alleen voorkomen door minder te lekken. Daarom is zelf kijken (attack surface management) zo nuttig.',
          explain: 'Alleen wat bij de eigen systemen aankomt, staat in eigen logs: hier de AXFR-verzoeken.' },
        { q: 'Boss: welke volledige hostnaam hoort bij de server die volgens de hostkaarten een Jenkins-dashboard aan internet toont? Dat systeem zet je bovenaan voor fase 2.', boss: true, answer: ['build.tulpveld.nm.lab'],
          hints: ['De hostkaart in taak 3 noemt een IP-adres en een wildcardcertificaat, maar geen hostnaam.', 'Zoek dat IP-adres op in de DNS-uitvoer van taak 2: welke naam wijst ernaar?', 'In de zone transfer staat een A-record met 203.0.113.14.'],
          wrong: { '203.0.113.14': 'Dat is het IP-adres. Gevraagd is de hostnaam die ernaar wijst.', '*.tulpveld.nm.lab': 'Dat is het wildcardcertificaat; dat zegt niet welke naam erbij hoort.', '/acc-portaal/i': 'Dat is de acceptatieserver met de open database, op een ander IP-adres.' },
          why: 'Elke bron alleen is een aanwijzing. Samen vormen ze een sterk verhaal: een buildserver aan internet, met een versienummer zichtbaar, die in openbare code wordt genoemd.',
          explain: 'De hostkaart toont Jenkins op 203.0.113.14 met een wildcardcertificaat. DNS (de zone transfer, of dig +short build.tulpveld.nm.lab) koppelt dat adres aan build.tulpveld.nm.lab. De readme in planner-tools bevestigt dat er via Jenkins naar wordt gedeployed.' },
      ],
    },
  ],
  check: [
    { q: 'Wat is het verschil tussen passieve en actieve verkenning?', options: ['Bij passieve verkenning raak je de systemen van het doel niet aan; actieve verkenning staat in de logs van het doel', 'Passief is legaal en actief altijd illegaal', 'Passief gebeurt met tools, actief met de hand', 'Er is geen verschil'], answer: 0, explain: 'Passief vraagt derden wat ze al weten. Actief raakt het doel aan en valt dus altijd onder de scope.' },
    { q: 'Wat vertelt een DMARC-record met p=reject?', options: ['Ontvangers moeten mail weigeren die namens het domein lijkt te komen maar SPF en DKIM niet haalt', 'Het domein ontvangt geen mail', 'Alle mail gaat naar spam', 'Het domein heeft geen SPF'], answer: 0, explain: 'p=reject is de sterkste instelling; p=none rapporteert alleen.' },
    { q: 'Je vindt een API-sleutel in een openbare repository van de klant. Wat is het advies?', options: ['De sleutel intrekken en vervangen, en secret scanning aanzetten', 'Het bestand verwijderen', 'De repository privé maken', 'Niets, zolang niemand hem gebruikt'], answer: 0, explain: 'Alleen roteren maakt een gelekte sleutel waardeloos. Verwijderen of verbergen laat de oude versie bestaan.' },
    { q: 'Wat laat Certificate Transparency zien?', options: ['Hostnamen waarvoor ooit een publiek vertrouwd certificaat is uitgegeven', 'Welke poorten open staan', 'De wachtwoorden van een domein', 'Wie de eigenaar van een IP-adres is'], answer: 0, explain: 'CT-logs bevatten alle publiek vertrouwde certificaten, en daarmee hostnamen, ook vergeten.' },
  ],
  terms: [
    { term: 'OSINT', def: 'Open source intelligence: informatie verzamelen uit openbare bronnen, zoals DNS, certificaatlogs, archieven, documenten en openbare code.' },
    { term: 'Passieve verkenning', def: 'Informatie verzamelen zonder de systemen van het doel aan te raken, bijvoorbeeld via derden als crt.sh of Shodan.' },
    { term: 'Certificate Transparency (CT)', def: 'Openbare, alleen-aanvulbare logs van alle publiek vertrouwde TLS-certificaten; doorzoekbaar via onder meer crt.sh.' },
    { term: 'Zone transfer (AXFR)', def: 'Verzoek om de volledige DNS-zone te kopiëren. Bedoeld voor secundaire nameservers; open voor iedereen is het een informatielek.' },
    { term: 'SPF', def: 'TXT-record dat aangeeft welke servers namens een domein mogen mailen; eindigt op -all (weigeren) of ~all (softfail).' },
    { term: 'DMARC', def: 'TXT-record op _dmarc dat ontvangers vertelt wat ze doen met mail die SPF en DKIM niet haalt: p=none, quarantine of reject.' },
    { term: 'RDAP', def: 'Registration Data Access Protocol: de gestructureerde opvolger van WHOIS voor registratiegegevens van domeinen en IP-adressen.' },
    { term: 'ASN', def: 'Autonomous System Number: nummer van een netwerk dat via BGP bekendmaakt welke IP-reeksen het routeert.' },
    { term: 'Metadata', def: 'Gegevens over een bestand, zoals auteur, software, datum en sjabloonpad; vaak een bron van gebruikersnamen en interne servernamen.' },
    { term: 'Secret scanning', def: 'Automatisch zoeken naar sleutels en wachtwoorden in code en git-geschiedenis, bijvoorbeeld met gitleaks of TruffleHog.' },
    { term: 'Dataminimalisatie', def: 'AVG-beginsel: niet meer persoonsgegevens verzamelen en bewaren dan nodig is voor het doel.' },
  ],
  resources: [
    { title: 'OWASP WSTG: Information Gathering', url: 'https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/01-Information_Gathering/' },
    { title: 'MITRE ATT&CK: Reconnaissance (TA0043)', url: 'https://attack.mitre.org/tactics/TA0043/' },
    { title: 'crt.sh: Certificate Transparency zoeken', url: 'https://crt.sh/' },
    { title: 'Have I Been Pwned', url: 'https://haveibeenpwned.com/' },
  ],
});
