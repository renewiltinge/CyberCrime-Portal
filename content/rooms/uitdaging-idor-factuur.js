/* Uitdaging ★★: De factuur van een ander (zonder handleiding) */

// Alles FICTIEF: Trapper Fietsabonnement BV, de klanten, accounts, facturen en adressen zijn verzonnen.
// Het toegangslog wordt hieronder in een functie opgebouwd, zodat het lang en realistisch is zonder dat het bestand groot wordt.
CS.registerRoom({
  id: 'uitdaging-idor-factuur',
  path: 'uitdagingen',
  order: 19,
  title: '★★ De factuur van een ander',
  icon: '🧾',
  difficulty: 'Gemiddeld',
  level: 'Praktijk',
  checked: '2026-12-17',
  minutes: 50,
  summary: 'Een klant van een fietsabonnement meldt dat hij de factuur van een ander kon openen door een nummer in de adresbalk te veranderen. Was hij de enige? Uit het toegangslog en de API bepaal je wie wat ophaalde, sinds wanneer, en of dit bij de Autoriteit Persoonsgegevens gemeld moet worden. Geen stappenplan.',
  objectives: [
    'Een IDOR-lek (Broken Object Level Authorization) herkennen in een toegangslog: oplopende id\'s vanaf één account',
    'Met grep, cut, sort en uniq tellen wie hoeveel objecten ophaalde, en zo de omvang van een datalek bepalen',
    'Het begin van ongeoorloofde toegang vaststellen in UTC, ook als de aanvaller van adres wisselt',
    'Onderbouwen of een melder een onderzoeker of een misbruiker is, en of een incident een meldplichtig datalek is (AVG art. 33)',
  ],
  terms: [
    { term: 'IDOR', def: 'Insecure Direct Object Reference: de server geeft een object (factuur, bestand, order) terug op basis van een id uit het verzoek, zonder te controleren of het object van de vrager is.' },
    { term: 'BOLA', def: 'Broken Object Level Authorization, nummer één in de OWASP API Security Top 10 (2023). Dezelfde fout als IDOR, in API-taal.' },
    { term: 'Authenticatie en autorisatie', def: 'Authenticatie stelt vast wie je bent (ingelogd). Autorisatie bepaalt wat je mag zien of doen. Bij een IDOR is de eerste in orde en ontbreekt de tweede.' },
    { term: 'Enumeratie', def: 'Systematisch alle waarden in een reeks proberen, zoals oplopende factuurnummers, om te zien welke iets opleveren.' },
    { term: 'Datalek (AVG)', def: 'Een inbreuk op de beveiliging waardoor persoonsgegevens per ongeluk of onrechtmatig worden vernietigd, gewijzigd, verstrekt of ingezien. Ook alleen inzien door een onbevoegde telt.' },
    { term: 'Meldplicht (art. 33 AVG)', def: 'De verwerkingsverantwoordelijke meldt een datalek binnen 72 uur na ontdekking bij de Autoriteit Persoonsgegevens, tenzij het waarschijnlijk geen risico oplevert voor de betrokkenen.' },
    { term: 'Coordinated Vulnerability Disclosure', def: 'Afspraak waarbij een melder een kwetsbaarheid zo min mogelijk aanraakt, alleen aan de eigenaar meldt en tijd geeft om te herstellen.' },
  ],
  resources: [
    { title: 'OWASP API Security Top 10 (2023): API1 Broken Object Level Authorization', url: 'https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/' },
    { title: 'PortSwigger Web Security Academy: Insecure direct object references', url: 'https://portswigger.net/web-security/access-control/idor' },
    { title: 'Autoriteit Persoonsgegevens: Datalek melden', url: 'https://www.autoriteitpersoonsgegevens.nl/themas/beveiliging/datalekken/datalek-melden' },
    { title: 'NCSC: Coordinated Vulnerability Disclosure', url: 'https://www.ncsc.nl/contact/kwetsbaarheid-melden' },
  ],
  tasks: [
    {
      title: 'Bewijs 1: de melding en het toegangslog',
      content: `
        <p>Trapper Fietsabonnement BV (fictief) verhuurt e-bikes per maand. Klanten zien hun facturen in het portaal
        <code>mijn.trapper.nm.lab</code>. Op dinsdagavond 8 december 2026 komt er een supportticket binnen van een klant: hij
        veranderde één cijfer in de adresbalk en kreeg de factuur van een onbekende te zien, met naam en adres.</p>
        <p>Je krijgt van Trapper een kopie van het toegangslog van de API-server, de melding en een voorbeeld van een factuur.
        De directie wil vandaag weten of de melder de enige was. Er is geen stappenplan; begin bij <code>LEESMIJ.txt</code>.</p>
        <div class="callout warn"><strong>Scope:</strong> je werkt met kopieën die de eigenaar je gaf, in opdracht van
        Trapper. Zelf nummers in de adresbalk van andermans portaal ophogen, ook "om te kijken", kan computervredebreuk
        zijn (art. 138ab Sr). Zonder schriftelijke toestemming blijf je eraf.</div>
      `,
      lab: {
        type: 'terminal',
        user: 'analist', host: 'ir-werkplek',
        home: '/zaak', cwd: '/zaak',
        motd: 'Zaak 2026-212 Trapper Fietsabonnement BV. Alleen-lezen kopie. Typ help voor de commando\'s.',
        fs: (function () {
          var MND = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          function p2(n) { return (n < 10 ? '0' : '') + n; }
          // UTC-tijd in, nginx-tijd in Europe/Amsterdam (december: +0100) uit.
          function nginxTijd(ms) {
            var d = new Date(ms + 3600000);
            return p2(d.getUTCDate()) + '/' + MND[d.getUTCMonth()] + '/' + d.getUTCFullYear() + ':' + p2(d.getUTCHours()) + ':' +
              p2(d.getUTCMinutes()) + ':' + p2(d.getUTCSeconds()) + ' +0100';
          }
          var FF = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0';
          var SAF = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
          var EDGE = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
          var PY = 'python-requests/2.31.0';
          var ev = [];
          function add(iso, ip, uid, req, status, bytes, ua) { ev.push({ t: Date.parse(iso), ip: ip, uid: uid, req: req, status: status, bytes: bytes, ua: ua }); }
          function pdf(id) { return 'GET /api/v2/facturen/' + id + '/pdf'; }
          function grootte(id) { return 38000 + (id * 7919) % 9000; }
          // Gewoon verkeer van klanten (UTC).
          add('2026-11-30T07:12:03Z', '192.0.2.31', '41877', 'GET /mijn/facturen', 200, 6120, SAF);
          add('2026-11-30T07:12:09Z', '192.0.2.31', '41877', pdf(730604), 200, grootte(730604), SAF);
          add('2026-11-30T09:40:51Z', '198.51.100.140', '-', 'GET /wp-login.php', 404, 153, 'Mozilla/5.0 zgrab/0.x');
          add('2026-11-30T09:40:52Z', '198.51.100.140', '-', 'GET /.env', 404, 153, 'Mozilla/5.0 zgrab/0.x');
          add('2026-11-30T18:22:40Z', '198.51.100.61', '52210', 'POST /api/login', 200, 412, EDGE);
          add('2026-11-30T18:22:47Z', '198.51.100.61', '52210', 'GET /mijn/facturen', 200, 6120, EDGE);
          add('2026-11-30T18:22:55Z', '198.51.100.61', '52210', pdf(730711), 200, grootte(730711), EDGE);
          add('2026-12-01T02:00:01Z', '10.20.0.40', 'svc-boekhouding', 'GET /intern/facturen/export?maand=2026-11', 200, 18442107, 'trapper-boekhoudsync/1.4');
          add('2026-12-01T11:05:12Z', '192.0.2.88', '47002', 'POST /api/login', 200, 412, FF);
          add('2026-12-01T11:05:30Z', '192.0.2.88', '47002', pdf(730455), 200, grootte(730455), FF);
          add('2026-12-01T16:31:14Z', '192.0.2.150', '-', pdf(730620), 302, 0, 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)');
          add('2026-12-02T08:14:44Z', '198.51.100.19', '55871', 'GET /mijn/facturen', 200, 6120, SAF);
          add('2026-12-02T08:14:52Z', '198.51.100.19', '55871', pdf(730802), 200, grootte(730802), SAF);
          // Account 60077 wordt aangemaakt (thuisadres van de aanvaller).
          add('2026-12-02T21:41:10Z', '198.51.100.77', '-', 'POST /api/registreer', 201, 233, FF);
          add('2026-12-02T21:41:55Z', '198.51.100.77', '60077', 'POST /api/login', 200, 412, FF);
          add('2026-12-02T21:43:20Z', '198.51.100.77', '60077', 'POST /api/abonnement/proefmaand', 201, 377, FF);
          add('2026-12-02T21:44:02Z', '198.51.100.77', '60077', 'GET /mijn/facturen', 200, 2210, FF);
          add('2026-12-02T21:44:09Z', '198.51.100.77', '60077', pdf(731001), 200, 31877, FF);
          add('2026-12-02T22:07:41Z', '198.51.100.77', '60077', pdf(731000), 200, grootte(731000), FF);
          add('2026-12-02T22:07:58Z', '198.51.100.77', '60077', pdf(730999), 200, grootte(730999), FF);
          add('2026-12-02T22:08:30Z', '198.51.100.77', '60077', pdf(1), 404, 153, FF);
          add('2026-12-02T22:09:12Z', '198.51.100.77', '60077', pdf(700000), 200, grootte(700000), FF);
          add('2026-12-02T22:11:03Z', '198.51.100.77', '60077', 'GET /api/v2/facturen/731000', 200, 1874, FF);
          // Run 1 vanaf een VPS: 730998 omlaag tot en met 730701, om de 3 seconden.
          var t0 = Date.parse('2026-12-03T02:14:07Z'), id, i;
          for (id = 730998, i = 0; id >= 730701; id--, i++) {
            var nf = id % 19 === 0;
            ev.push({ t: t0 + i * 3000, ip: '203.0.113.88', uid: '60077', req: pdf(id), status: nf ? 404 : 200, bytes: nf ? 153 : grootte(id), ua: PY });
          }
          add('2026-12-03T07:55:21Z', '192.0.2.31', '41877', 'GET /mijn/profiel', 200, 3301, SAF);
          add('2026-12-03T12:47:09Z', '198.51.100.61', '52210', 'GET /mijn/facturen', 200, 6120, EDGE);
          add('2026-12-04T02:00:01Z', '10.20.0.40', 'svc-boekhouding', 'GET /intern/facturen/export?maand=2026-12&concept=1', 200, 2210551, 'trapper-boekhoudsync/1.4');
          add('2026-12-04T19:03:33Z', '192.0.2.88', '47002', 'GET /mijn/facturen', 200, 6120, FF);
          // Run 2: 730700 omlaag tot en met 730401.
          var t1 = Date.parse('2026-12-05T01:30:00Z');
          for (id = 730700, i = 0; id >= 730401; id--, i++) {
            var nf2 = id % 19 === 0;
            ev.push({ t: t1 + i * 3000, ip: '203.0.113.88', uid: '60077', req: pdf(id), status: nf2 ? 404 : 200, bytes: nf2 ? 153 : grootte(id), ua: PY });
          }
          add('2026-12-05T10:20:40Z', '198.51.100.19', '55871', 'POST /api/login', 401, 98, SAF);
          add('2026-12-05T10:20:58Z', '198.51.100.19', '55871', 'POST /api/login', 200, 412, SAF);
          add('2026-12-06T14:02:17Z', '198.51.100.140', '-', 'GET /api/v2/facturen/730800/pdf', 401, 98, 'Mozilla/5.0 zgrab/0.x');
          add('2026-12-07T09:30:05Z', '192.0.2.31', '41877', 'GET /mijn/facturen', 200, 6120, SAF);
          // De melder, 8 december.
          add('2026-12-08T18:41:02Z', '198.51.100.24', '58213', 'POST /api/login', 200, 412, EDGE);
          add('2026-12-08T18:41:09Z', '198.51.100.24', '58213', 'GET /mijn/facturen', 200, 6120, EDGE);
          add('2026-12-08T18:41:15Z', '198.51.100.24', '58213', pdf(731044), 200, grootte(731044), EDGE);
          add('2026-12-08T18:43:40Z', '198.51.100.24', '58213', pdf(731045), 200, grootte(731045), EDGE);
          add('2026-12-08T18:44:02Z', '198.51.100.24', '58213', pdf(731043), 200, grootte(731043), EDGE);
          add('2026-12-08T18:52:31Z', '198.51.100.24', '58213', 'POST /api/support/ticket', 201, 188, EDGE);
          ev.sort(function (a, b) { return a.t - b.t; });
          var log = ev.map(function (e) {
            return e.ip + ' - ' + e.uid + ' [' + nginxTijd(e.t) + '] "' + e.req + ' HTTP/1.1" ' + e.status + ' ' + e.bytes + ' "-" "' + e.ua + '"';
          }).join('\n') + '\n';
          return {
            '/zaak/LEESMIJ.txt': 'Zaak 2026-212 Trapper Fietsabonnement BV\n\n' +
              'logs/access.log    toegangslog van api01 (nginx), 30 november t/m 8 december 2026\n' +
              'melding/            het supportticket van de klant\n' +
              'voorbeeld/          een factuur zoals de API hem teruggeeft (pdftotext-uitvoer en JSON)\n' +
              'accounts/           uittreksel uit de klantendatabase voor de accounts die in het log opvallen\n\n' +
              'Logformaat (aangepast nginx-formaat):\n' +
              '  bron-ip - uid [lokale tijd] "verzoek" status bytes "referer" "user-agent"\n' +
              '  Het tweede veld is het klantnummer (uid) uit de sessie; "-" betekent niet ingelogd.\n' +
              '  De tijd is servertijd Europe/Amsterdam. Het incidentrapport gebruikt UTC.\n\n' +
              'Tip van de beheerder: cut -d \' \' -f 1 geeft het eerste veld van elke regel.\n',
            '/zaak/logs/access.log': log,
            '/zaak/melding/ticket-88412.txt': 'Ticket 88412  ·  ontvangen 08-12-2026 19:52  ·  kanaal: contactformulier\n' +
              'Klantnummer: 58213\nOnderwerp: Ik zie de factuur van iemand anders\n\n' +
              'Hallo,\n\nIk wilde mijn factuur van december downloaden (nummer 731044). In de adresbalk stond het\n' +
              'factuurnummer. Ik heb uit nieuwsgierigheid één nummer hoger en één nummer lager geprobeerd en kreeg\n' +
              'facturen te zien van mensen die ik niet ken, met naam en adres. Ik heb verder niets gedaan en de\n' +
              'bestanden verwijderd. Dit lijkt me niet de bedoeling. Kunnen jullie dit oplossen?\n\nMet vriendelijke groet,\nR. Okafor\n',
            '/zaak/melding/reactie-cto.txt': 'Van: CTO Trapper\nAan: security-team\nDatum: 09-12-2026 10:12\n\n' +
              'Vervelend, maar volgens mij valt het mee. Je moet ingelogd zijn om een factuur te zien, dus het\n' +
              'kan alleen een klant zijn. Op de pdf staat de IBAN gemaskeerd, dus er is geen gevoelige info\n' +
              'gelekt. Ik stel voor dat we het nummer van de factuur vervangen door een UUID en het daarbij laten.\n' +
              'Melden bij de AP lijkt me overdreven.\n',
            '/zaak/voorbeeld/factuur-730777.txt': 'TRAPPER FIETSABONNEMENT BV  ·  Factuur 730777\n' +
              'Factuurdatum: 01-12-2026          Klantnummer: 50318\n\n' +
              'Aan:  mevrouw S. Verhoeven\n      Lindelaan 14\n      1234 AB  Voorbeeldstad\n      s.verhoeven@mail.example\n      06-12 34 56 78\n\n' +
              'Abonnement: Trapper E-Bike Plus, framenummer TRP-EB-20417\n' +
              'Periode 01-12-2026 t/m 31-12-2026          € 59,00\n\n' +
              'Het bedrag wordt op of rond 28-12-2026 afgeschreven van NL** NMBK **** **** 7381.\n' +
              'Machtigingskenmerk: TRP-50318-SEPA   Incassant-ID: NL00ZZZ000000000000\n',
            '/zaak/voorbeeld/api-factuur-730777.json': '{\n  "factuur": 730777,\n  "klant": 50318,\n  "naam": "S. Verhoeven",\n' +
              '  "adres": "Lindelaan 14, 1234 AB Voorbeeldstad",\n  "email": "s.verhoeven@mail.example",\n  "telefoon": "06-12345678",\n' +
              '  "abonnement": "E-Bike Plus",\n  "bedrag": 59.00,\n  "iban_eind": "7381",\n  "pdf": "/api/v2/facturen/730777/pdf"\n}\n',
            '/zaak/accounts/uittreksel.txt': 'uid    aangemaakt (UTC)     e-mail                          abonnement       facturen\n' +
              '41877  2023-04-11 09:02     m.dijkstra@mail.example         E-Bike Basis     730604 e.a.\n' +
              '47002  2024-01-30 17:45     t.groen@mail.example            E-Bike Plus      730455 e.a.\n' +
              '52210  2024-09-02 12:10     h.yilmaz@mail.example           Stadsfiets       730711 e.a.\n' +
              '55871  2025-03-14 08:20     a.bakker@mail.example           E-Bike Plus      730802 e.a.\n' +
              '58213  2025-11-20 19:33     r.okafor@mail.example           Stadsfiets       731044 e.a.\n' +
              '60077  2026-12-02 21:41     tt.x91k@wegwerp.example         Proefmaand (€0)  731001\n' +
              '        naam: "Test Test"  adres: "Teststraat 1"  telefoon: leeg  proefmaand opgezegd 2026-12-05 03:01\n' +
              'svc-boekhouding  serviceaccount van de boekhoudkoppeling (alleen /intern/, alleen vanaf 10.20.0.40)\n',
          };
        })(),
      },
      questions: [
        { q: 'Via welk API-pad (zonder het factuurnummer) werden de facturen van anderen opgehaald?',
          answer: ['/api/v2/facturen/{id}/pdf', '/api/v2/facturen/id/pdf', '/api/v2/facturen/<id>/pdf', '/api/v2/facturen/*/pdf', '/api/v2/facturen/:id/pdf', 'api/v2/facturen/{id}/pdf', '/api/v2/facturen/', '/api/v2/facturen', '/api/v2/facturen/{nummer}/pdf'],
          hints: ['De melder vertelt wat hij in de adresbalk veranderde. Zoek dat verzoek terug in het log.',
                  'Filter het log op het klantnummer van de melder en vergelijk het nummer in het pad met zijn eigen factuur.',
                  'Het pad begint met /api/v2/ en eindigt op /pdf.'],
          wrong: { '/^\/?mijn\/facturen$/i': 'Dat is de lijst met je eigen facturen. Die geeft alleen jouw facturen terug; het lek zit in het pad dat één factuur op nummer ophaalt.',
                   '/^\/?intern\/facturen/i': 'Dat is de nachtelijke export van de boekhoudkoppeling, vanaf een intern adres met een serviceaccount. Die mag dat.' },
          explain: 'GET /api/v2/facturen/{nummer}/pdf controleert alleen of je bent ingelogd, niet of de factuur bij jouw klantnummer hoort. Klant 58213 haalde 731044 (eigen), 731045 en 731043 op en kreeg twee keer 200.',
          why: 'Dit is de meest gevonden API-fout in bugbountyprogramma\'s. Elke route die een id uit het verzoek gebruikt, moet zelf controleren of het object van de vrager is.' },
        { q: 'Vanaf welk IP-adres zijn de meeste facturen van anderen opgehaald?',
          answer: ['203.0.113.88'],
          hints: ['Tel per bronadres hoeveel verzoeken er zijn.',
                  'Het eerste veld van elke regel is het bronadres. Knip dat eruit, sorteer, en tel met uniq -c.',
                  'Het adres met een python-client in de user-agent.'],
          wrong: { '10.20.0.40': 'Dat interne adres haalt veel bytes op, maar in één verzoek per nacht: de boekhoudexport met het serviceaccount. Geen factuur van de klant-API.',
                   '198.51.100.24': 'Dat is de melder: drie verzoeken, waarvan twee facturen van anderen.',
                   '198.51.100.77': 'Daar begon het wel, maar vanaf dit adres kwamen maar een paar handmatige verzoeken.' },
          explain: 'cut -d \' \' -f 1 logs/access.log | sort | uniq -c laat 203.0.113.88 met honderden verzoeken zien, allemaal met user-agent python-requests en allemaal op naam van uid 60077.' },
        { q: 'Hoeveel facturen kreeg dat adres daadwerkelijk binnen (status 200)?',
          answer: ['567'],
          hints: ['Niet elk verzoek leverde een factuur op.',
                  'Filter eerst op het adres, en tel dan alleen de regels met status 200. grep -c telt voor je.',
                  'Er waren 598 verzoeken. Trek de 404\'s eraf.'],
          wrong: { '598': 'Dat zijn alle verzoeken. Een deel kreeg 404: die factuurnummers bestaan niet (geannuleerde concepten).',
                   '31': 'Dat is het aantal 404\'s. Gevraagd is het aantal facturen dat wel binnenkwam.',
                   '298': 'Dat is alleen de eerste nacht. Er was een tweede run, twee dagen later.',
                   '300': 'Dat is alleen de tweede nacht, en inclusief de 404\'s.' },
          explain: 'grep 203.0.113.88 logs/access.log | grep -c \'" 200 \' geeft 567. Twee runs (3 en 5 december, midden in de nacht) liepen de nummers 730998 tot en met 730401 af: 598 verzoeken, 31 keer 404, 567 facturen met naam, adres, e-mail en telefoonnummer.',
          why: 'De omvang bepaalt de ernst, de melding bij de AP en hoeveel klanten je moet informeren. Tel daarom precies, en tel per status.' },
        { q: 'Sinds wanneer heeft een onbevoegde facturen van anderen in handen? Geef het moment in UTC als JJJJ-MM-DD UU:MM.',
          answer: ['2026-12-02 22:07', '2026-12-02 22:07:41', '2026-12-02t22:07', '2026-12-02t22:07:41z', '02-12-2026 22:07', '2026-12-02 22:07 utc'],
          boss: true,
          hints: ['Het script was niet het begin. Volg het account, niet het adres.',
                  'Alle verzoeken van het script hebben hetzelfde klantnummer. Zoek alle regels met dat klantnummer en zoek de eerste factuur die niet van dat account zelf is (zie accounts/).',
                  'Het eerste vreemde nummer werd met Firefox opgehaald, vlak onder de eigen proefmaandfactuur. De logtijd is +0100.'],
          wrong: { '/^2026-12-02 23:07/': 'Dat is de servertijd (+0100). UTC is een uur eerder.',
                   '/^2026-12-03 0[23]:14/': 'Toen begon het script vanaf 203.0.113.88. Maar hetzelfde account had de avond ervoor al handmatig facturen van anderen geopend, vanaf een ander adres.',
                   '/^2026-12-02 2[12]:4[134]/': 'Toen werd het account aangemaakt, ingelogd of de eigen proefmaandfactuur opgehaald. Gevraagd is de eerste factuur van iemand anders.',
                   '/^2026-12-08/': 'Dat is de melder. Het account 60077 was hem bijna een week voor.' },
          explain: 'Account 60077 haalde om 23:07:41 servertijd (22:07:41 UTC) op 2 december factuur 731000 op, één nummer onder de eigen proefmaandfactuur 731001, vanaf 198.51.100.77 met Firefox. Daarna een paar handmatige proeven, en vanaf 3 december het script vanaf een VPS. Wie alleen op het IP-adres van het script filtert, mist het begin en de eerste slachtoffers.',
          why: 'Het begin van de blootstelling bepaalt welke klanten je informeert en welke periode je onderzoekt. Koppel adressen aan accounts en kijk wat dat account eerder deed.' },
      ],
    },
    {
      title: 'Bewijs 2: de acceptatieomgeving',
      content: `
        <p>De CTO wil het oplossen door factuurnummers te vervangen door UUID's. Een ontwikkelaar heeft dat al gebouwd als
        <code>/api/v3/</code> op de acceptatieomgeving <code>acc.trapper.nm.lab</code>. Je hebt een sessie van testklant 90001
        (eigen factuur 900101, in v3 <code>3f9c1e52-7a0b-4c1d-9e8a-51b2d0c4a611</code>). Testklant 90002 bestaat ook.
        De eigenaar heeft je schriftelijk toestemming gegeven om de acceptatieomgeving te testen.</p>
        <p>Beoordeel of v2 en v3 doen wat ze moeten doen. Er is geen stappenplan.</p>
      `,
      lab: {
        type: 'http',
        host: 'acc.trapper.nm.lab',
        start: { method: 'GET', path: '/api/v2/facturen/900101', headers: { 'Cookie': 'trp_sessie=acc-90001-7c1e' }, body: '' },
        routes: [
          { method: 'GET', path: '/api/v2/facturen/900101', when: [{ header: 'Cookie', contains: 'trp_sessie=acc-90001' }], status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{"factuur":900101,"klant":90001,"naam":"Testklant A","adres":"Proefweg 1, 9999 ZZ Teststad","bedrag":59.00,"v3":"3f9c1e52-7a0b-4c1d-9e8a-51b2d0c4a611"}' },
          { method: 'GET', path: '/api/v2/facturen/900102', when: [{ header: 'Cookie', contains: 'trp_sessie=acc-90001' }], status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{"factuur":900102,"klant":90002,"naam":"Testklant B","adres":"Proefweg 2, 9999 ZZ Teststad","bedrag":39.00,"v3":"a71d0b9e-2c44-4f0e-8d13-9be6f2a0c7d5"}' },
          { method: 'GET', path: '/api/v2/facturen/900101', status: 401, headers: { 'Content-Type': 'application/json' }, body: '{"fout":"niet ingelogd"}' },
          { method: 'GET', path: '/api/v2/facturen/900102', status: 401, headers: { 'Content-Type': 'application/json' }, body: '{"fout":"niet ingelogd"}' },
          { method: 'GET', path: '/api/v3/facturen/3f9c1e52-7a0b-4c1d-9e8a-51b2d0c4a611', when: [{ header: 'Cookie', contains: 'trp_sessie=acc-90001' }], status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{"id":"3f9c1e52-7a0b-4c1d-9e8a-51b2d0c4a611","klant":90001,"naam":"Testklant A","bedrag":59.00}' },
          { method: 'GET', path: '/api/v3/facturen/a71d0b9e-2c44-4f0e-8d13-9be6f2a0c7d5', when: [{ header: 'Cookie', contains: 'trp_sessie=acc-90001' }], status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{"id":"a71d0b9e-2c44-4f0e-8d13-9be6f2a0c7d5","klant":90002,"naam":"Testklant B","adres":"Proefweg 2, 9999 ZZ Teststad","bedrag":39.00}' },
          { method: 'GET', path: '/api/v3/facturen', when: [{ header: 'Cookie', contains: 'trp_sessie=acc-90001' }], status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{"klant":90001,"facturen":[{"id":"3f9c1e52-7a0b-4c1d-9e8a-51b2d0c4a611","datum":"2026-12-01"}],"tip":"filter met ?klantnr=<nummer>"}' },
          { method: 'GET', path: '/api/v3/facturen?klantnr=90002', when: [{ header: 'Cookie', contains: 'trp_sessie=acc-90001' }], status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{"klant":90002,"facturen":[{"id":"a71d0b9e-2c44-4f0e-8d13-9be6f2a0c7d5","datum":"2026-12-01"},{"id":"0be4f7c2-91d3-4a6e-b5f0-2d8c7e19a344","datum":"2026-11-01"}]}' },
          { method: 'GET', path: '/api/v3/facturen?klantnr=90001', when: [{ header: 'Cookie', contains: 'trp_sessie=acc-90001' }], status: 200, headers: { 'Content-Type': 'application/json' },
            body: '{"klant":90001,"facturen":[{"id":"3f9c1e52-7a0b-4c1d-9e8a-51b2d0c4a611","datum":"2026-12-01"}]}' },
          { method: 'GET', path: '/api/v3/facturen', status: 401, headers: { 'Content-Type': 'application/json' }, body: '{"fout":"niet ingelogd"}' },
        ],
      },
      questions: [
        { q: 'Met welke queryparameter geeft v3 de UUID\'s van facturen van een andere klant prijs?',
          answer: ['klantnr', '?klantnr=', 'klantnr='],
          hints: ['Een UUID is alleen geheim zolang niemand hem je geeft. Kijk wat de lijst met facturen teruggeeft.',
                  'Vraag GET /api/v3/facturen op en lees het antwoord helemaal.',
                  'Het antwoord noemt zelf een filter. Vul daar het nummer van de andere testklant in.'],
          wrong: { 'id': 'Met de id haal je één factuur op. Gevraagd is hoe je aan de id van een ander komt.' },
          explain: 'GET /api/v3/facturen?klantnr=90002 geeft met de sessie van 90001 de UUID\'s van klant 90002 terug, en GET /api/v3/facturen/<die UUID> geeft daarna de factuur zelf. De UUID maakt raden moeilijker, maar de eigenaarscontrole ontbreekt nog steeds, nu op twee plekken.',
          why: 'Onraadbare id\'s zijn een extra laag, geen autorisatie. Id\'s lekken via lijsten, e-mails, logs, referers en gedeelde links.' },
        { q: 'Welke oplossing dicht het lek echt?',
          options: [
            'Factuurnummers vervangen door UUID\'s, zoals in v3',
            'Bij elk verzoek op de server controleren dat de factuur bij het klantnummer uit de sessie hoort, en anders 404 teruggeven',
            'Een rate limit van 60 verzoeken per minuut per IP-adres',
            'De facturen-route alleen toegankelijk maken voor ingelogde klanten',
          ],
          answer: 1,
          wrong: { 0: 'Dat heb je net getest: v3 lekt de UUID\'s via ?klantnr= en controleert de eigenaar nog steeds niet.',
                   2: 'Een rate limit had het script vertraagd (één verzoek per 3 seconden valt er ruim onder, maar een limiet per account op verschillende facturen niet), maar de melder en de handmatige proeven van 2 december kwamen er gewoon door. Nuttig als extra laag, geen oplossing.',
                   3: 'Dat is al zo: zonder sessie krijg je 401. Het probleem is juist dat elke ingelogde klant elke factuur krijgt.' },
          explain: 'Autorisatie op objectniveau: de server haalt de factuur op met de combinatie (factuurnummer, klantnummer uit de sessie), nooit alleen op het nummer uit het verzoek. Een 404 in plaats van 403 verraadt niet welke nummers bestaan. Daarbij: een test die met twee accounts elkaars objecten probeert op te vragen, en een alarm op veel verschillende objecten per account per uur.',
          why: 'Had Trapper per account gemeten hoeveel verschillende facturen het opvroeg, dan was 60077 op 3 december om 03:15 opgevallen, vijf dagen voor de melding.' },
      ],
    },
    {
      title: 'Bewijs 3: het oordeel',
      content: `
        <p>De directie vraagt twee dingen: was dit een onderzoeker die netjes meldt of iemand die misbruik maakte, en moet
        Trapper dit melden bij de Autoriteit Persoonsgegevens? Lees de reactie van de CTO in <code>melding/</code> nog eens
        en leg die naast wat je in het log en de accountgegevens vond.</p>
      `,
      questions: [
        { q: 'Hoe beoordeel je account 60077?',
          options: [
            'Een onderzoeker: hij testte eerst handmatig, zoals een pentester doet',
            'Misbruik: een wegwerpaccount met nepgegevens, een script dat \'s nachts honderden facturen binnenhaalt, geen melding, en de proefmaand daarna opgezegd',
            'Niet te zeggen: de boekhoudkoppeling haalde ook veel facturen op',
          ],
          answer: 1,
          wrong: { 0: 'Een onderzoeker die meldt (zoals klant 58213) raakt zo weinig mogelijk aan en meldt meteen. Dit account haalde 570 facturen van anderen binnen en meldde niets.',
                   2: 'De boekhoudkoppeling is een serviceaccount op een intern adres op /intern/. Dat zegt niets over 60077.' },
          explain: 'Alles wijst op misbruik: wegwerp-e-mail, "Test Test" als naam, eerst handmatig het patroon vaststellen, dan een script op een VPS buiten kantoortijd, de proefmaand opgezegd na de tweede run, en geen melding. De melder 58213 laat zien hoe het wel hoort: twee facturen, gestopt, gemeld binnen tien minuten.' },
        { q: 'Moet Trapper dit melden bij de Autoriteit Persoonsgegevens?',
          options: [
            'Nee: de IBAN staat gemaskeerd op de factuur, dus er is geen gevoelige informatie gelekt',
            'Nee: alleen ingelogde klanten konden erbij, dus het is geen datalek',
            'Ja: een onbevoegde heeft naam, adres, e-mail en telefoonnummer van honderden klanten binnengehaald. Dat is een risico voor hen (gerichte phishing, oplichting), dus melden bij de AP',
            'Alleen als blijkt dat de gegevens online worden verkocht',
          ],
          answer: 2,
          wrong: { 0: 'De IBAN is gemaskeerd, maar naam, adres, e-mail, telefoon, framenummer en abonnement staan er volledig op. Dat zijn persoonsgegevens, en precies wat je nodig hebt voor overtuigende phishing ("uw incasso is mislukt").',
                   1: 'Ingelogd zijn betekent niet dat je bevoegd bent. Iedereen kan een account aanmaken; dat bewees 60077.',
                   3: 'Je meldt op basis van het risico, niet pas als de schade zichtbaar is. Die 72 uur gaan nu al lopen.' },
          explain: 'Onbevoegde toegang tot persoonsgegevens is een datalek (art. 4 lid 12 AVG). Gezien de omvang, de kwade opzet en het phishingrisico is een risico voor betrokkenen niet uit te sluiten: melden bij de AP (art. 33). Omdat het risico hoog is, informeer je de getroffen klanten ook zelf (art. 34) en waarschuw je voor nepmails over hun abonnement. Leg in het datalekregister vast wat je wist, wanneer.' },
        { q: 'Binnen hoeveel uur na ontdekking moet die melding bij de AP binnen zijn?',
          answer: ['72', '72 uur'],
          hints: ['Het staat in artikel 33 van de AVG.', 'Drie dagen.'],
          wrong: { '24': 'Dat is de termijn voor de eerste waarschuwing bij een significant incident onder NIS2 (Cyberbeveiligingswet), niet voor de AVG.', '48': 'Net niet. De AVG noemt drie dagen.' },
          explain: 'Zonder onredelijke vertraging en waar mogelijk binnen 72 uur nadat Trapper van het lek op de hoogte is. Weet je nog niet alles, dan meld je eerst wat je weet en vul je later aan.' },
      ],
    },
  ],
});
