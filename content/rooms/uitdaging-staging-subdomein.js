/* Uitdaging ★★: Het vergeten subdomein (zonder handleiding) */

// Alles FICTIEF: Duinroos Hotels BV, de domeinen, certificaten, platforms en adressen zijn verzonnen.
// De dig- en curl-uitvoer wordt hieronder per host opgebouwd, zodat elke gangbare schrijfwijze van het commando werkt.
CS.registerRoom({
  id: 'uitdaging-staging-subdomein',
  path: 'uitdagingen',
  order: 21,
  title: '★★ Het vergeten subdomein',
  icon: '🗺️',
  difficulty: 'Gemiddeld',
  level: 'Praktijk',
  checked: '2026-12-17',
  minutes: 50,
  summary: 'Een hotelketen vraagt je, met getekende opdracht, het aanvalsoppervlak van haar domein in kaart te brengen. Uit certificaatlogs, DNS en een paar HTTP-antwoorden vind je een vergeten server, een subdomein dat iedereen kan overnemen en een dienst die zijn oude versie rondbazuint. Wat los je eerst op? Geen stappenplan.',
  objectives: [
    'Met Certificate Transparency-logs subdomeinen van een organisatie vinden zonder één pakket naar het doel te sturen',
    'Met dig en curl per subdomein vaststellen of het bestaat, waar het heen wijst en wat erop draait',
    'Een dangling CNAME herkennen en uitleggen waarom een subdomain takeover ook cookies van andere subdomeinen raakt',
    'Bevindingen prioriteren op wat nu al misbruikt kan worden, met hoeveel moeite en met welke schade',
  ],
  terms: [
    { term: 'Certificate Transparency (CT)', def: 'Openbare, alleen-aanvullen logboeken waarin elke publiek vertrouwde CA elk uitgegeven certificaat zet. Via crt.sh kun je zo alle namen op certificaten van een domein opzoeken.' },
    { term: 'Aanvalsoppervlak', def: 'Alles van een organisatie wat een aanvaller van buiten kan bereiken: domeinen, servers, diensten, inlogpagina\'s, API\'s.' },
    { term: 'CNAME', def: 'Een DNS-record dat zegt: deze naam is een alias van die andere naam. Wie de doelnaam beheert, bepaalt wat er op de alias verschijnt.' },
    { term: 'Dangling CNAME', def: 'Een CNAME die nog wijst naar een externe dienst (cloudopslag, hostingplatform) die je hebt opgezegd. Claimt een ander die naam bij het platform, dan publiceert hij op jouw subdomein.' },
    { term: 'Subdomain takeover', def: 'Het overnemen van een subdomein via een dangling CNAME. Klassiek bij opslagbuckets, PaaS-apps en pagina-hosting.' },
    { term: 'Cookie-domein', def: 'Een cookie met Domain=.voorbeeld.nm.lab gaat mee naar álle subdomeinen, ook naar een overgenomen subdomein.' },
    { term: 'Banner grabbing', def: 'Uit headers als Server en X-Powered-By aflezen welke software en versie een dienst draait.' },
  ],
  resources: [
    { title: 'crt.sh: Certificate Transparency-zoekmachine', url: 'https://crt.sh/' },
    { title: 'OWASP WSTG: Test for Subdomain Takeover', url: 'https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/02-Configuration_and_Deployment_Management_Testing/10-Test_for_Subdomain_Takeover' },
    { title: 'MITRE ATT&CK: T1596.003 Search Open Technical Databases: Digital Certificates', url: 'https://attack.mitre.org/techniques/T1596/003/' },
    { title: 'PHP: Unsupported Branches (einde ondersteuning per versie)', url: 'https://www.php.net/eol.php' },
  ],
  tasks: [
    {
      title: 'Bewijs 1: certificaten, DNS en headers',
      content: `
        <p>Duinroos Hotels BV (fictief) heeft acht hotels aan de kust. De nieuwe IT-manager weet niet precies wat er allemaal
        online staat: in tien jaar hebben drie webbureaus aan de site gewerkt. Je hebt een getekende opdracht voor een
        externe verkenning van <code>duinroos.nm.lab</code> en alles daaronder, zonder aanvallen.</p>
        <p>Je begint met een export uit de CT-logs. Daarna kun je per naam <code>dig</code> (ook <code>+short</code> of met
        recordtype), <code>host</code> en <code>curl</code> (met <code>-s</code>, <code>-I</code>, <code>-sI</code> of
        <code>-k</code>, over http of https) gebruiken. Er is geen stappenplan.</p>
        <div class="callout warn"><strong>Scope:</strong> alleen wat in de opdracht staat. Een platform dat bij een andere
        partij hoort (een boekingsdienst, een blogplatform) valt erbuiten, ook al wijst een naam van Duinroos ernaar. En een
        overneembaar subdomein meld je; je claimt het niet zelf. Wie buiten zijn opdracht gaat, riskeert
        computervredebreuk (art. 138ab Sr).</div>
      `,
      lab: {
        type: 'terminal',
        user: 'pentester', host: 'kali-opdracht-0412',
        home: '/opdracht', cwd: '/opdracht',
        motd: 'Opdracht 0412 Duinroos Hotels BV · externe verkenning · scope: *.duinroos.nm.lab (eigen systemen). Typ help.',
        fs: { '/opdracht/LEESMIJ.txt': 'Opdracht 0412  ·  getekend door de directie van Duinroos Hotels BV op 10-12-2026\n' +
              'Scope: duinroos.nm.lab en subdomeinen die Duinroos zelf beheert. Geen aanvallen, geen inlogpogingen,\n' +
              'geen gegevens downloaden. Bevindingen met een direct risico meteen telefonisch melden.\n\n' +
              'ct/crt-export.csv   CT-export van 17-12-2026 (bron: crt.sh, query %.duinroos.nm.lab)\n' +
              'notities.txt        wat de IT-manager zelf weet\n',
          '/opdracht/notities.txt': 'Van de IT-manager:\n' +
            '- www en boeken zijn de site. boeken draait bij de boekingsdienst (SaaS), wij hebben daar een account.\n' +
            '- blog draait sinds 2025 op een blogplatform, status op een statuspagina-dienst. Allebei actief in gebruik.\n' +
            '- Zomeractie 2025 (promo) is in september 2025 gestopt. Het bureau zou alles opruimen.\n' +
            '- Het oude intranet is in 2022 uitgezet.\n' +
            '- Van een testomgeving weet ik niets. Het vorige bureau (2023-2024) deed ontwikkeling en hosting zelf.\n',
          '/opdracht/ct/crt-export.csv': 'crtsh_id,logged_at,not_before,not_after,common_name,name_value,issuer\n' +
            '11870431,2022-01-14,2022-01-14,2022-04-14,oud-intranet.duinroos.nm.lab,oud-intranet.duinroos.nm.lab,"Example Trust R3"\n' +
            '13310877,2023-05-02,2023-05-02,2023-07-31,staging-boeken.duinroos.nm.lab,staging-boeken.duinroos.nm.lab,"Example Trust R3"\n' +
            '13998012,2023-11-28,2023-11-28,2024-02-26,staging-boeken.duinroos.nm.lab,staging-boeken.duinroos.nm.lab,"Example Trust R3"\n' +
            '14244190,2024-03-01,2024-03-01,2024-05-30,staging-boeken.duinroos.nm.lab,staging-boeken.duinroos.nm.lab,"Example Trust R3"\n' +
            '15502318,2025-06-01,2025-06-01,2025-08-30,promo.duinroos.nm.lab,promo.duinroos.nm.lab,"ObjStore CDN CA 01"\n' +
            '16120455,2026-08-19,2026-08-19,2026-11-17,vpn.duinroos.nm.lab,vpn.duinroos.nm.lab,"Example Trust R11"\n' +
            '16290213,2026-09-22,2026-09-22,2026-12-21,webmail.duinroos.nm.lab,webmail.duinroos.nm.lab,"Example Trust R11"\n' +
            '16301877,2026-09-25,2026-09-25,2026-12-24,api.duinroos.nm.lab,api.duinroos.nm.lab,"Example Trust R11"\n' +
            '16355102,2026-10-02,2026-10-02,2026-12-31,duinroos.nm.lab,"duinroos.nm.lab www.duinroos.nm.lab","Example Trust R11"\n' +
            '16359920,2026-10-03,2026-10-03,2027-01-01,status.duinroos.nm.lab,status.duinroos.nm.lab,"Statuspagina TLS CA"\n' +
            '16488731,2026-11-04,2026-11-04,2027-02-02,blog.duinroos.nm.lab,blog.duinroos.nm.lab,"Blogplatform Issuing CA"\n' +
            '16512006,2026-11-09,2026-11-09,2027-02-07,boeken.duinroos.nm.lab,boeken.duinroos.nm.lab,"Example Trust R11"\n' +
            '16533419,2026-11-17,2026-11-17,2027-02-15,vpn.duinroos.nm.lab,vpn.duinroos.nm.lab,"Example Trust R11"\n' },
        commands: (function () {
          var D = '.duinroos.nm.lab';
          var H = {
            'www': { a: ['192.0.2.10'],
              head: 'HTTP/2 200\nserver: nginx\ncontent-type: text/html; charset=utf-8\nstrict-transport-security: max-age=31536000\nx-frame-options: SAMEORIGIN',
              body: '<!doctype html><title>Duinroos Hotels | Slapen aan zee</title> ... <a href="https://boeken.duinroos.nm.lab/">Boek nu</a>' },
            'duinroos.nm.lab': { full: true, a: ['192.0.2.10'], head: 'HTTP/2 301\nserver: nginx\nlocation: https://www.duinroos.nm.lab/', body: '' },
            'boeken': { cname: ['duinroos.boekingsplatform.example.'], a: ['198.51.100.80'],
              head: 'HTTP/2 200\nserver: boekingsplatform\ncontent-type: text/html; charset=utf-8\nset-cookie: dr_sessie=6f1c0e9a42b7d3e58a11; Domain=.duinroos.nm.lab; Path=/; Secure; HttpOnly; SameSite=Lax\nstrict-transport-security: max-age=31536000',
              body: '<!doctype html><title>Boek je kamer | Duinroos Hotels</title> ... <form action="/inloggen" method="post"> ...' },
            'api': { a: ['192.0.2.20'],
              head: 'HTTP/2 401\nserver: nginx\ncontent-type: application/json\nx-api-version: 3.4.1\nwww-authenticate: Bearer realm="duinroos-api"',
              body: '{"fout":"token vereist"}' },
            'webmail': { a: ['192.0.2.25'],
              head: 'HTTP/1.1 200 OK\nDate: Thu, 17 Dec 2026 09:14:02 GMT\nServer: Apache/2.4.29 (Ubuntu)\nX-Powered-By: PHP/7.2.24-0ubuntu0.18.04.17\nSet-Cookie: wm_sessid=c41d7e0b; path=/; secure; HttpOnly\nContent-Type: text/html; charset=UTF-8',
              body: '<!doctype html><title>Duinroos Webmail - Inloggen</title> ... <input name="_user"> <input name="_pass" type="password"> ...' },
            'staging-boeken': { a: ['203.0.113.140'], expired: true,
              head: 'HTTP/1.1 200 OK\nServer: nginx\nContent-Type: text/html; charset=UTF-8\nX-Robots-Tag: noindex',
              body: '<!doctype html><title>Duinroos Boekingen [STAGING]</title>\n<h1>Duinroos Boekingen - testomgeving</h1>\n<p>Database: kopie productie van 12-02-2024 (Bureau Zeewind)</p>\n<p>Beheer: <a href="/beheer/">/beheer/</a> (geen login op staging)</p>\n<p>Exports: <a href="/export/">/export/</a></p>',
              extra: {
                'curl -s http://staging-boeken.duinroos.nm.lab/export/': '<html><head><title>Index of /export/</title></head><body>\n<h1>Index of /export/</h1><hr><pre><a href="../">../</a>\n<a href="gasten-2024-02-12.csv">gasten-2024-02-12.csv</a>                12-Feb-2024 09:41    18M\n<a href="boekingen-2023.csv">boekingen-2023.csv</a>                   12-Feb-2024 09:43    41M\n</pre><hr></body></html>',
                'curl -sI http://staging-boeken.duinroos.nm.lab/export/gasten-2024-02-12.csv': 'HTTP/1.1 200 OK\nServer: nginx\nContent-Type: text/csv\nContent-Length: 18874302\nLast-Modified: Mon, 12 Feb 2024 08:41:10 GMT',
                'curl -sI http://staging-boeken.duinroos.nm.lab/beheer/': 'HTTP/1.1 200 OK\nServer: nginx\nContent-Type: text/html; charset=UTF-8',
              } },
            'promo': { cname: ['duinroos-zomeractie.objstore-eu.example.', 'website.objstore-eu.example.'], a: ['198.51.100.200'],
              head: 'HTTP/1.1 404 Not Found\nServer: ObjStore\nx-objstore-error-code: NoSuchBucket\nContent-Type: text/html; charset=utf-8',
              body: '<html><head><title>404 Not Found</title></head><body>\n<h1>404 Not Found</h1>\n<ul>\n<li>Code: NoSuchBucket</li>\n<li>Message: The specified bucket does not exist</li>\n<li>BucketName: duinroos-zomeractie</li>\n</ul>\n<p>Wil je deze bucket aanmaken? Log in op objstore-eu.example.</p>\n</body></html>' },
            'blog': { cname: ['duinroos.blogplatform.example.'], a: ['198.51.100.90'],
              head: 'HTTP/2 200\nserver: blogplatform\ncontent-type: text/html; charset=utf-8\nx-blog-owner: duinroos-hotels',
              body: '<!doctype html><title>Duinroos Blog | Wandelen langs de kust</title> ... geplaatst 12 december 2026 ...' },
            'status': { cname: ['duinroos.statuspagina.example.'], a: ['198.51.100.95'],
              head: 'HTTP/2 200\nserver: statuspagina\ncontent-type: text/html; charset=utf-8',
              body: '<!doctype html><title>Duinroos Hotels - Status</title> ... Alle systemen operationeel ...' },
            'vpn': { a: ['192.0.2.30'],
              head: 'HTTP/2 200\ncontent-type: text/html; charset=utf-8\nx-frame-options: DENY\nstrict-transport-security: max-age=31536000',
              body: '<!doctype html><title>Duinroos externe toegang</title> ... Inloggen met je account en de code uit de app ...' },
            'oud-intranet': { nx: true },
          };
          var C = {};
          function zet(cmds, uit) { cmds.forEach(function (c) { C[c] = uit; }); }
          Object.keys(H).forEach(function (k) {
            var h = H[k], n = h.full ? k : k + D, kort = [], lang = [], i;
            if (h.nx) {
              zet(['dig ' + n, 'dig ' + n + ' A', 'dig ' + n + ' CNAME', 'dig ' + n + ' ANY'],
                '; <<>> DiG 9.18.28 <<>> ' + n + '\n;; ->>HEADER<<- opcode: QUERY, status: NXDOMAIN, id: 40211\n;; AUTHORITY SECTION:\nduinroos.nm.lab.\t3600\tIN\tSOA\tns1.duinroos.nm.lab. hostmaster.duinroos.nm.lab. 2026120301 7200 3600 1209600 3600');
              zet(['dig +short ' + n, 'dig +short ' + n + ' A', 'dig +short ' + n + ' CNAME'], '');
              zet(['host ' + n, 'nslookup ' + n], 'Host ' + n + ' not found: 3(NXDOMAIN)');
              ['curl', 'curl -s', 'curl -I', 'curl -sI', 'curl -k', 'curl -sk', 'curl -kI', 'curl -skI', 'curl -Is'].forEach(function (c) {
                zet([c + ' http://' + n, c + ' https://' + n, c + ' ' + n], 'curl: (6) Could not resolve host: ' + n);
              });
              return;
            }
            var vorige = n + '.';
            (h.cname || []).forEach(function (c) { lang.push(vorige + '\t300\tIN\tCNAME\t' + c); kort.push(c); vorige = c; });
            h.a.forEach(function (a) { lang.push(vorige + '\t300\tIN\tA\t' + a); kort.push(a); });
            var digLang = '; <<>> DiG 9.18.28 <<>> ' + n + '\n;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 5' + (n.length * 731 % 10000) + '\n;; ANSWER SECTION:\n' + lang.join('\n');
            zet(['dig ' + n, 'dig ' + n + ' A', 'dig ' + n + ' ANY'], digLang);
            zet(['dig +short ' + n, 'dig +short ' + n + ' A'], kort.join('\n'));
            zet(['dig ' + n + ' CNAME'], h.cname ? '; <<>> DiG 9.18.28 <<>> ' + n + ' CNAME\n;; ->>HEADER<<- opcode: QUERY, status: NOERROR\n;; ANSWER SECTION:\n' + n + '.\t300\tIN\tCNAME\t' + h.cname[0] : '; <<>> DiG 9.18.28 <<>> ' + n + ' CNAME\n;; ->>HEADER<<- opcode: QUERY, status: NOERROR\n;; ANSWER: 0 (geen CNAME; ' + n + ' heeft een A-record)');
            zet(['dig +short ' + n + ' CNAME'], h.cname ? h.cname[0] : '');
            var hostUit = []; vorige = n;
            (h.cname || []).forEach(function (c) { hostUit.push(vorige + ' is an alias for ' + c.replace(/\.$/, '') + '.'); vorige = c.replace(/\.$/, ''); });
            h.a.forEach(function (a) { hostUit.push(vorige + ' has address ' + a); });
            zet(['host ' + n, 'nslookup ' + n], hostUit.join('\n'));
            var verlopen = 'curl: (60) SSL certificate problem: certificate has expired\nMore details here: https://curl.se/docs/sslcerts.html\n\ncurl failed to verify the legitimacy of the server and therefore could not\nestablish a secure connection to it.';
            for (i = 0; i < 2; i++) {
              var schema = i ? 'https://' : 'http://';
              var magHttps = !(i && h.expired);
              var head = (i === 0 && !h.expired && !/^HTTP\/1\.1 404/.test(h.head) && k !== 'webmail') ? 'HTTP/1.1 301 Moved Permanently\nServer: ' + (/server: ([^\n]+)/i.exec(h.head) || ['', 'nginx'])[1] + '\nLocation: https://' + n + '/' : h.head;
              var body = (i === 0 && head !== h.head) ? '' : h.body;
              zet(['curl -I ' + schema + n, 'curl -sI ' + schema + n, 'curl -Is ' + schema + n, 'curl -I ' + schema + n + '/', 'curl -sI ' + schema + n + '/'], magHttps ? head : verlopen);
              zet(['curl ' + schema + n, 'curl -s ' + schema + n, 'curl ' + schema + n + '/', 'curl -s ' + schema + n + '/'], magHttps ? (body || '') : verlopen);
              zet(['curl -kI ' + schema + n, 'curl -skI ' + schema + n, 'curl -Ik ' + schema + n, 'curl -k -I ' + schema + n, 'curl -s -k -I ' + schema + n], head);
              zet(['curl -k ' + schema + n, 'curl -sk ' + schema + n, 'curl -ks ' + schema + n], body || '');
            }
            if (h.expired) {
              zet(['curl -vkI https://' + n, 'curl -kv https://' + n],
                '*   Trying 203.0.113.140:443...\n* SSL certificate verify result: certificate has expired (10), continuing anyway.\n* Server certificate:\n*  subject: CN=' + n + '\n*  start date: Mar  1 00:00:00 2024 GMT\n*  expire date: May 30 23:59:59 2024 GMT\n*  issuer: CN=Example Trust R3\n' + h.head);
            }
            Object.keys(h.extra || {}).forEach(function (c) { C[c] = h.extra[c]; });
          });
          zet(['dig duinroos-zomeractie.objstore-eu.example', 'dig +short duinroos-zomeractie.objstore-eu.example', 'host duinroos-zomeractie.objstore-eu.example'],
            'duinroos-zomeractie.objstore-eu.example is an alias for website.objstore-eu.example.\nwebsite.objstore-eu.example has address 198.51.100.200\n(ObjStore beantwoordt elke bucketnaam onder objstore-eu.example; of de bucket bestaat, zie je pas in HTTP.)');
          zet(['dig duinroos.nm.lab MX', 'dig +short duinroos.nm.lab MX'], '10 mx1.mailfilter.example.\n20 mx2.mailfilter.example.');
          zet(['dig duinroos.nm.lab NS', 'dig +short duinroos.nm.lab NS'], 'ns1.duinroos.nm.lab.\nns2.duinroos.nm.lab.');
          zet(['dig axfr duinroos.nm.lab', 'dig axfr @ns1.duinroos.nm.lab duinroos.nm.lab', 'dig @ns1.duinroos.nm.lab duinroos.nm.lab axfr'], '; <<>> DiG 9.18.28 <<>> axfr duinroos.nm.lab\n; Transfer failed.');
          return C;
        })(),
      },
      questions: [
        { q: 'Welk subdomein is vergeten, maar staat nog online? (de volledige naam)',
          answer: ['staging-boeken.duinroos.nm.lab', 'staging-boeken'],
          hints: ['Zoek in de CT-export een naam waarvan de certificaten op een gegeven moment ophouden.',
                  'Controleer per naam met dig of hij nog bestaat en met curl wat erop draait. Een verlopen certificaat zegt iets; http zonder s zegt meer.',
                  'De IT-manager weet van geen testomgeving.'],
          wrong: { '/oud-intranet/i': 'Die naam staat in de CT-logs, maar dig geeft NXDOMAIN: het record is weg. Niets meer te bereiken.',
                   '/^promo/i': 'Promo is wel een probleem, maar een ander soort: daar draait geen server meer, alleen de DNS-verwijzing is blijven staan.',
                   '/^vpn/i': 'Het certificaat van vpn verliep op 17 november, maar dezelfde dag is er een nieuw uitgegeven. Gewoon onderhouden.' },
          explain: 'staging-boeken kreeg certificaten van 2023 tot maart 2024 en daarna niet meer: het vorige bureau stopte. Toch resolvet de naam nog naar 203.0.113.140, https geeft een verlopen certificaat, en over http staat een testomgeving met een kopie van de productiedatabase, een beheerpagina zonder login en een open map /export/ met gasten-2024-02-12.csv (18 MB).',
          why: 'Wat je vergeet, patch je niet, monitor je niet en neem je niet mee in een pentest. Een aanvaller vindt het in dezelfde openbare CT-logs als jij.' },
        { q: 'Welke bucketnaam bij de opslagdienst is niet meer van Duinroos, terwijl een subdomein er nog naar wijst?',
          answer: ['duinroos-zomeractie'],
          hints: ['Zoek een CNAME naar een externe dienst die met een foutmelding antwoordt in plaats van met een site.',
                  'Vergelijk de antwoorden van de subdomeinen die een CNAME hebben. Drie werken gewoon.',
                  'De foutcode heet NoSuchBucket en noemt de naam die vrij is.'],
          wrong: { '/blogplatform/i': 'Het blog antwoordt met de blog van Duinroos, en x-blog-owner zegt van wie hij is. Geclaimd en in gebruik.',
                   '/statuspagina/i': 'De statuspagina werkt en hoort bij Duinroos.',
                   '/^promo/i': 'Dat is het subdomein. Gevraagd is de naam bij de opslagdienst die vrij is.' },
          explain: 'promo.duinroos.nm.lab heeft een CNAME naar duinroos-zomeractie.objstore-eu.example. Die bucket is na de zomeractie verwijderd: NoSuchBucket. Iedereen met een account bij die dienst kan een bucket met die naam aanmaken en dan op promo.duinroos.nm.lab publiceren wat hij wil, met een geldig certificaat erbij.',
          why: 'Bij het opzeggen van een externe dienst hoort altijd ook het weghalen van de DNS-verwijzing. Eerst de CNAME weg, dan de dienst opzeggen.' },
        { q: 'Welk subdomein lekt in een header een softwareversie die niet meer wordt ondersteund?',
          answer: ['webmail.duinroos.nm.lab', 'webmail'],
          hints: ['Kijk naar de headers Server en X-Powered-By.',
                  'Een versienummer van een eigen API is iets anders dan de versie van de onderliggende software.',
                  'PHP 7.2 en Ubuntu 18.04 zijn allebei al jaren uit de reguliere ondersteuning.'],
          wrong: { '/^api/i': 'x-api-version: 3.4.1 is de versie van de eigen API van Duinroos, geen software met bekende kwetsbaarheden. Wel netter om weg te laten.',
                   '/^staging/i': 'Die server lekt gegevens, maar geen versie: de Server-header zegt alleen nginx.' },
          explain: 'webmail antwoordt met Server: Apache/2.4.29 (Ubuntu) en X-Powered-By: PHP/7.2.24-0ubuntu0.18.04.17. PHP 7.2 krijgt sinds november 2020 geen beveiligingsupdates meer van PHP zelf; een aanvaller kan gericht zoeken naar bekende kwetsbaarheden voor deze versies.',
          why: 'De header zelf is een klein lek; de oude software erachter is het echte probleem. Versieheaders uitzetten verbergt het risico alleen, bijwerken lost het op.' },
        { q: 'Op welk subdomein kan een aanvaller, na overname, de sessiecookie van de boekingssite van gasten uitlezen? (de volledige naam)',
          answer: ['promo.duinroos.nm.lab', 'promo'],
          boss: true,
          hints: ['Bekijk de headers van de boekingssite heel precies: voor welk domein geldt de cookie?',
                  'Een cookie met een domein dat met een punt begint, gaat mee naar elk subdomein. Welk subdomein kan een buitenstaander zelf vullen?',
                  'Combineer de cookie met je antwoord over de vrije bucket.'],
          wrong: { '/^blog/i': 'De cookie gaat ook naar blog mee, maar die naam is geclaimd door Duinroos zelf. Een buitenstaander kan daar niets neerzetten.',
                   '/^staging/i': 'Die server is vergeten, niet overneembaar: hij draait nog bij het oude bureau. En hij ontvangt de cookie alleen over http, maar de cookie is Secure.',
                   '/^boeken/i': 'Daar wordt de cookie gezet. Gevraagd is waar een aanvaller hem kan lezen.' },
          explain: 'boeken zet dr_sessie met Domain=.duinroos.nm.lab: de browser stuurt hem naar elk subdomein. Wie de bucket duinroos-zomeractie claimt, bepaalt wat promo.duinroos.nm.lab teruggeeft en ziet de cookie binnenkomen bij elke gast die daar terechtkomt (bijvoorbeeld via een link in een phishingmail met een echte Duinroos-URL). HttpOnly helpt niet: de server van de aanvaller ontvangt hem gewoon in het verzoek.',
          why: 'Een takeover is meer dan een lelijke pagina: het is een vertrouwde Duinroos-naam met een geldig certificaat. Cookies zonder Domain-attribuut (host-only) of met de __Host-prefix blijven op hun eigen subdomein.' },
      ],
    },
    {
      title: 'Bewijs 2: de prioriteiten',
      content: `
        <p>De IT-manager heeft morgen één dag met het nieuwe bureau. Ze wil weten wat eerst moet. Zet je bevindingen op
        volgorde: wat kan nú al misbruikt worden, hoeveel moeite kost dat een aanvaller, en hoe groot is de schade?</p>
      `,
      lab: {
        type: 'ordering',
        title: 'Bevindingen externe verkenning Duinroos',
        prompt: 'Zet de bevindingen van hoogste naar laagste prioriteit.',
        flag: 'NM{eerst_wat_al_openstaat}',
        explain: 'De testomgeving lekt nu al persoonsgegevens aan iedereen die de naam kent, zonder enige vaardigheid: eerst offline, en dan nagaan in de logs van die server of de export is opgehaald (een mogelijk meldplichtig datalek). De dangling CNAME is nog niet misbruikt, maar kost een aanvaller vijf minuten en raakt de sessies van gasten: direct daarna. De oude webmail vraagt een werkende aanval op een bekende kwetsbaarheid: snel bijwerken, maar na de twee open deuren. De oude intranetnaam bestaat niet meer; alleen noteren.',
        items: [
          { id: 's', label: 'Testomgeving van de boekingssite met kopie van de productiedatabase en open exportmap' },
          { id: 'p', label: 'Subdomein met CNAME naar een verwijderde bucket, terwijl de sessiecookie voor het hele domein geldt' },
          { id: 'w', label: 'Webmail op Apache 2.4.29 en PHP 7.2, versies zichtbaar in de headers' },
          { id: 'o', label: 'Oude intranetnaam uit 2022 in de CT-logs, zonder DNS-record' },
        ],
        correct: ['s', 'p', 'w', 'o'],
      },
      questions: [
        { q: 'Wat is de vlag die je krijgt bij de juiste volgorde?', answer: ['NM{eerst_wat_al_openstaat}'],
          hints: ['Wat lekt er op dit moment al, zonder dat een aanvaller iets hoeft te doen?', 'Wat niet meer bestaat, komt onderaan.'],
          explain: 'Eerst wat al openstaat, dan wat met één handeling open te zetten is, dan wat een echte aanval vraagt, dan wat alleen historie is.' },
        { q: 'Je ziet gasten-2024-02-12.csv in de open map staan. Wat doe je volgens je opdracht?',
          options: [
            'Het bestand downloaden, zodat je in het rapport kunt laten zien hoeveel gasten erin staan',
            'De eerste tien regels ophalen als bewijs',
            'Alleen vastleggen dat het bestand er staat (map-overzicht, grootte, datum), niets downloaden, en de IT-manager meteen bellen',
            'Niets doen; het is van het oude bureau en dus buiten scope',
          ],
          answer: 2,
          wrong: { 0: 'Je opdracht zegt: geen gegevens downloaden. En wie het bestand binnenhaalt, maakt zelf een kopie van persoonsgegevens die er niet hoort.',
                   1: 'Ook tien regels zijn persoonsgegevens van echte gasten. Het map-overzicht en een HEAD-verzoek bewijzen genoeg.',
                   3: 'De naam valt onder duinroos.nm.lab en de gegevens zijn van Duinroos-gasten. Dit is precies het soort bevinding dat je opdracht "meteen telefonisch melden" noemt.' },
          explain: 'Bewijs zo weinig mogelijk aanraken: het overzicht van /export/ en curl -sI op het bestand (Content-Length 18874302, Last-Modified 12-02-2024) tonen het lek aan zonder inhoud te lezen. Duinroos moet daarna in de toegangslogs van die server nagaan wie het bestand ophaalde, en beoordelen of het een meldplichtig datalek is.',
          why: 'Wat de verdediger had kunnen zien: een eigen bewaking van CT-logs op nieuwe én verdwijnende namen, een DNS-inventaris met eigenaar per record, en een vaste afsluitlijst bij het vertrek van een leverancier. Dan was geen van deze drie blijven staan.' },
      ],
    },
  ],
});
