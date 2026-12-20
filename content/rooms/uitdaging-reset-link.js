/* Uitdaging ★★★: De vergiftigde resetlink (zonder handleiding) */

// Alles FICTIEF: Kwartel Reizen BV, de klanten, tokens, mailservers, domeinen en adressen zijn verzonnen.
// De tokens zijn willekeurige teksten om te vergelijken; ze horen bij geen enkele echte dienst.
CS.registerRoom({
  id: 'uitdaging-reset-link',
  path: 'uitdagingen',
  order: 22,
  title: '★★★ De vergiftigde resetlink',
  icon: '🔑',
  difficulty: 'Moeilijk',
  level: 'Gevorderd',
  checked: '2026-12-17',
  minutes: 60,
  summary: 'Bij een reisorganisatie zijn in één nacht klantaccounts overgenomen, telkens vlak na een wachtwoordreset die de klant niet aanvroeg. De tokens zijn sinds vorig jaar onvoorspelbaar. Hoe kwam de aanvaller er dan aan, wie is geraakt, en welk lek staat nog open? Geen stappenplan.',
  objectives: [
    'In een applicatielog een afwijkende Host-header herkennen en koppelen aan een wachtwoordresetflow',
    'Uitleggen hoe Host-header-injectie een resetlink naar een domein van de aanvaller laat wijzen, en waarom het slachtoffer niet eens hoeft te klikken',
    'Resettokens uit een database, een maillog en verzonden mails aan elkaar koppelen om de getroffen accounts vast te stellen',
    'Een herstelplan maken dat de oorzaak dicht, open tokens intrekt en de schade bij klanten terugdraait',
  ],
  terms: [
    { term: 'Host-header', def: 'De HTTP-header waarin de browser zegt voor welke website het verzoek is. Hij komt van de client en is dus door een aanvaller vrij in te vullen.' },
    { term: 'Host-header-injectie', def: 'De server gebruikt de meegestuurde Host-header om iets op te bouwen, zoals een absolute link in een e-mail. Met een eigen domein in die header laat de aanvaller die link naar zijn server wijzen.' },
    { term: 'Password reset poisoning', def: 'Host-header-injectie in een wachtwoordresetflow: het slachtoffer krijgt een echte mail van de echte site, maar de link met het geheime token wijst naar de aanvaller.' },
    { term: 'Resettoken', def: 'Een eenmalige, geheime waarde in een resetlink. Wie het token heeft, kan een nieuw wachtwoord instellen; het is zo goed als het wachtwoord zelf.' },
    { term: 'Linkscanner', def: 'Een beveiligingsdienst van een mailprovider die links in binnenkomende mail automatisch opent om ze op phishing te controleren. Daarmee wordt een vergiftigde link ook zonder klik bezocht.' },
    { term: 'Default virtual host', def: 'De website die een webserver toont als de Host-header bij geen enkele geconfigureerde site past. Accepteert die elke waarde, dan komt een vervalste Host-header gewoon bij de applicatie.' },
    { term: 'Account takeover (ATO)', def: 'Het overnemen van een account van een ander, vaak gevolgd door het wijzigen van het e-mailadres zodat de echte eigenaar er niet meer bij kan.' },
  ],
  resources: [
    { title: 'PortSwigger Web Security Academy: Password reset poisoning', url: 'https://portswigger.net/web-security/host-header/exploiting/password-reset-poisoning' },
    { title: 'OWASP Cheat Sheet: Forgot Password', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html' },
    { title: 'OWASP WSTG: Testing for Host Header Injection', url: 'https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/07-Input_Validation_Testing/17-Testing_for_Host_Header_Injection' },
    { title: 'MITRE ATT&CK: T1098 Account Manipulation', url: 'https://attack.mitre.org/techniques/T1098/' },
  ],
  tasks: [
    {
      title: 'Bewijs 1: het applicatielog',
      content: `
        <p>Kwartel Reizen BV (fictief) verkoopt vliegvakanties. Klanten sparen punten die ze kunnen inwisselen voor
        tegoedbonnen. Op 11 december 2026 bellen er 's ochtends klanten naar de servicedesk: ze kunnen niet meer inloggen, hun e-mailadres in het account
        is veranderd en hun spaarpunten zijn weg. Ze kregen allemaal de avond ervoor een mail "Wachtwoord herstellen" van
        Kwartel zelf, die ze niet hadden aangevraagd.</p>
        <p>De ontwikkelaars zeggen: "Voorspelbare tokens kan het niet zijn, dat is vorig jaar na de pentest opgelost." Je
        hebt het applicatielog van de webserver. Zoek uit hoe de aanvaller aan de tokens kwam. Er is geen stappenplan.
        Het log is in UTC.</p>
        <div class="callout warn"><strong>Scope:</strong> je werkt met de logs van Kwartel, in hun opdracht. Bij een ander
        bedrijf "even testen" of de resetflow dezelfde fout heeft, door zelf een reset aan te vragen voor andermans account,
        is zonder schriftelijke toestemming computervredebreuk (art. 138ab Sr) en raakt een echte klant.</div>
      `,
      lab: {
        type: 'logs',
        title: 'app01 · kwartel-web.log · 9 t/m 11 december 2026 (UTC) · tijd bron-ip methode pad status host= extra',
        lines: [
          '2026-12-09T15:02:11Z 192.0.2.71 POST /wachtwoord-vergeten 200 host=www.kwartelreizen.nm.lab email=m.dewit@mail.example',
          '2026-12-09T19:44:02Z 192.0.2.18 POST /inloggen 200 host=www.kwartelreizen.nm.lab user=h.vos@mail.example',
          '2026-12-10T01:12:40Z 198.51.100.141 POST /inloggen 401 host=www.kwartelreizen.nm.lab user=info@mail.example',
          '2026-12-10T01:12:41Z 198.51.100.152 POST /inloggen 401 host=www.kwartelreizen.nm.lab user=jan.jansen@mail.example',
          '2026-12-10T01:12:43Z 198.51.100.163 POST /inloggen 401 host=www.kwartelreizen.nm.lab user=e.vandam@mail.example',
          '2026-12-10T01:12:44Z 198.51.100.174 POST /inloggen 401 host=www.kwartelreizen.nm.lab user=s.dekker@post.example',
          '2026-12-10T01:12:46Z 198.51.100.141 POST /inloggen 401 host=www.kwartelreizen.nm.lab user=p.mulder@mail.example',
          '2026-12-10T01:12:47Z 198.51.100.185 POST /inloggen 401 host=www.kwartelreizen.nm.lab user=admin@kwartelreizen.nm.lab',
          '2026-12-10T01:12:49Z 198.51.100.152 POST /inloggen 401 host=www.kwartelreizen.nm.lab user=r.ahmadi@post.example',
          '2026-12-10T01:12:50Z 198.51.100.196 POST /inloggen 429 host=www.kwartelreizen.nm.lab user=k.smit@mail.example reden=rate_limit',
          '2026-12-10T08:02:40Z 192.0.2.44 POST /wachtwoord-vergeten 200 host=www.kwartelreizen.nm.lab email=j.bos@post.example',
          '2026-12-10T08:05:20Z 192.0.2.44 GET /herstel?token=87iwiRMC216nZnUU9iqupo7a7trxkmRkVKa7_gWW1Ec 200 host=www.kwartelreizen.nm.lab',
          '2026-12-10T08:05:31Z 192.0.2.44 POST /herstel 302 host=www.kwartelreizen.nm.lab user=j.bos@post.example nieuw_wachtwoord=ja',
          '2026-12-10T12:30:15Z 192.0.2.18 GET /reizen/griekenland 200 host=www.kwartelreizen.nm.lab',
          '2026-12-10T21:08:51Z 203.0.113.61 GET / 200 host=www.kwartelreizen.nm.lab',
          '2026-12-10T21:10:22Z 203.0.113.61 GET / 200 host=kwartel-herstel.example.org',
          '2026-12-10T21:11:05Z 203.0.113.61 POST /wachtwoord-vergeten 200 host=kwartel-herstel.example.org email=tt-kw91@wegwerp.example',
          '2026-12-10T21:12:40Z 203.0.113.61 GET /herstel?token=S1oT9zv61qax1wUGpyBNUtbtiIqhrAI3OmNQTuw5iTY 200 host=www.kwartelreizen.nm.lab',
          '2026-12-10T21:12:52Z 203.0.113.61 POST /herstel 302 host=www.kwartelreizen.nm.lab user=tt-kw91@wegwerp.example nieuw_wachtwoord=ja',
          '2026-12-10T21:14:03Z 203.0.113.61 POST /wachtwoord-vergeten 200 host=kwartel-herstel.example.org email=e.vandam@mail.example',
          '2026-12-10T21:14:40Z 203.0.113.61 POST /wachtwoord-vergeten 200 host=kwartel-herstel.example.org email=p.mulder@mail.example',
          '2026-12-10T21:15:12Z 203.0.113.61 POST /wachtwoord-vergeten 200 host=kwartel-herstel.example.org email=k.smit@mail.example',
          '2026-12-10T21:15:50Z 203.0.113.61 POST /wachtwoord-vergeten 200 host=kwartel-herstel.example.org email=r.ahmadi@post.example',
          '2026-12-10T21:16:37Z 203.0.113.61 GET /herstel?token=f91viJF1FfRpN651wu4cCQ3YEr7ygygSknZS5fo-Gek 200 host=www.kwartelreizen.nm.lab',
          '2026-12-10T21:16:44Z 203.0.113.61 POST /herstel 302 host=www.kwartelreizen.nm.lab user=e.vandam@mail.example nieuw_wachtwoord=ja',
          '2026-12-10T21:17:02Z 203.0.113.61 POST /inloggen 200 host=www.kwartelreizen.nm.lab user=e.vandam@mail.example',
          '2026-12-10T21:18:30Z 203.0.113.61 POST /account/email 200 host=www.kwartelreizen.nm.lab user=e.vandam@mail.example nieuw=reis.vd91@wegwerp.example',
          '2026-12-10T21:19:11Z 203.0.113.61 POST /spaarpunten/inwisselen 200 host=www.kwartelreizen.nm.lab user=reis.vd91@wegwerp.example punten=42000 bon=KW-TB-88213',
          '2026-12-10T21:19:50Z 203.0.113.61 GET /herstel?token=bsAA8_oJZYe98Iroau7-WP_6aKQFkcYpQG5pTQsakzk 200 host=www.kwartelreizen.nm.lab',
          '2026-12-10T21:19:58Z 203.0.113.61 POST /herstel 302 host=www.kwartelreizen.nm.lab user=p.mulder@mail.example nieuw_wachtwoord=ja',
          '2026-12-10T21:20:15Z 203.0.113.61 POST /inloggen 200 host=www.kwartelreizen.nm.lab user=p.mulder@mail.example',
          '2026-12-10T21:21:02Z 203.0.113.61 POST /account/email 200 host=www.kwartelreizen.nm.lab user=p.mulder@mail.example nieuw=reis.pm44@wegwerp.example',
          '2026-12-10T21:21:40Z 203.0.113.61 POST /spaarpunten/inwisselen 200 host=www.kwartelreizen.nm.lab user=reis.pm44@wegwerp.example punten=18500 bon=KW-TB-88214',
          '2026-12-10T22:47:19Z 192.0.2.18 GET /mijn/boekingen 200 host=www.kwartelreizen.nm.lab user=h.vos@mail.example',
          '2026-12-11T06:58:03Z 192.0.2.90 POST /inloggen 200 host=www.kwartelreizen.nm.lab user=s.dekker@post.example',
          '2026-12-11T07:44:12Z 203.0.113.61 GET /herstel?token=Fti-m5g9IaIT5y08le9vLEY7CclLX5HqZU54SMFgc9I 200 host=www.kwartelreizen.nm.lab',
          '2026-12-11T07:44:20Z 203.0.113.61 POST /herstel 302 host=www.kwartelreizen.nm.lab user=r.ahmadi@post.example nieuw_wachtwoord=ja',
          '2026-12-11T07:44:41Z 203.0.113.61 POST /inloggen 200 host=www.kwartelreizen.nm.lab user=r.ahmadi@post.example',
          '2026-12-11T07:45:30Z 203.0.113.61 POST /account/email 200 host=www.kwartelreizen.nm.lab user=r.ahmadi@post.example nieuw=reis.ra07@wegwerp.example',
          '2026-12-11T07:46:02Z 203.0.113.61 POST /spaarpunten/inwisselen 200 host=www.kwartelreizen.nm.lab user=reis.ra07@wegwerp.example punten=9000 bon=KW-TB-88215',
          '2026-12-11T08:15:44Z 198.51.100.24 POST /inloggen 401 host=www.kwartelreizen.nm.lab user=e.vandam@mail.example',
          '2026-12-11T08:16:02Z 198.51.100.24 POST /inloggen 401 host=www.kwartelreizen.nm.lab user=e.vandam@mail.example',
          '2026-12-11T09:58:02Z 192.0.2.120 POST /wachtwoord-vergeten 200 host=www.kwartelreizen.nm.lab email=l.peters@mail.example',
          '2026-12-11T10:21:37Z 192.0.2.18 GET /reizen/kreta 200 host=www.kwartelreizen.nm.lab',
        ].join('\n'),
      },
      questions: [
        { q: 'Welke waarde zette de aanvaller in de Host-header van zijn resetverzoeken?',
          answer: ['kwartel-herstel.example.org'],
          hints: ['Bijna alle verzoeken gaan naar dezelfde site. Zoek de uitzondering.',
                  'Filter op /wachtwoord-vergeten en vergelijk het veld host= per regel.',
                  'Het is een domein dat niet van Kwartel is, onder example.org.'],
          wrong: { 'www.kwartelreizen.nm.lab': 'Dat is de echte site. De aanvaller gebruikte die pas om de tokens in te wisselen.',
                   '203.0.113.61': 'Dat is het bronadres. Gevraagd is de waarde in de Host-header.' },
          explain: 'Vanaf 21:10 UTC stuurt 203.0.113.61 verzoeken met host=kwartel-herstel.example.org, en de server antwoordt gewoon met 200. Eerst een test op een eigen wegwerpaccount, dan vier resets voor echte klanten.',
          why: 'Een server die elke Host-header accepteert, laat een aanvaller bepalen voor welk domein de applicatie denkt te werken. Een webserver hoort onbekende namen te weigeren.' },
        { q: 'Hoeveel accounts van echte klanten kregen van de aanvaller een nieuw wachtwoord?',
          answer: ['3', 'drie'],
          hints: ['Een reset aanvragen is nog geen overname. Kijk wat er daarna met elk token gebeurde.',
                  'Tel de POST /herstel met 302 vanaf het adres van de aanvaller. Zijn er accounts bij die niet van een klant zijn?',
                  'Eén aanvraag is nooit gevolgd door een herstel, en één account is van de aanvaller zelf.'],
          wrong: { '4': 'Er zijn vier resets voor klanten aangevraagd, maar één token is (nog) niet gebruikt. Welke?',
                   '5': 'Dan tel je ook het wegwerpaccount van de aanvaller mee. Dat was zijn test.',
                   '0': 'De inlogpogingen van 01:12 mislukten inderdaad allemaal, maar dat was een ander spoor. Kijk naar /herstel.' },
          explain: 'e.vandam (21:16:44), p.mulder (21:19:58) en r.ahmadi (07:44:20 de volgende ochtend). Bij alle drie volgt direct een nieuw e-mailadres en het inwisselen van alle spaarpunten. Het token van k.smit is niet gebruikt; tt-kw91@wegwerp.example is het testaccount van de aanvaller.',
          why: 'Het e-mailadres wijzigen zonder bevestiging via het oude adres is wat van een overname een buitensluiting maakt. Een melding naar het oude adres had de klant nog dezelfde avond gewaarschuwd.' },
        { q: 'De inlogpogingen van 10 december rond 01:12 vanaf veel adressen in 198.51.100.0/24: wat zijn die?',
          options: [
            'Het begin van dezelfde aanval: zo kwam de aanvaller aan de e-mailadressen',
            'Een losstaande credential-stuffingronde die niets opleverde: alle pogingen kregen 401 of 429',
            'De linkscanner van de mailprovider',
          ],
          answer: 1,
          wrong: { 0: 'Er komen wel dezelfde e-mailadressen in voor, maar ook veel andere, van andere adressen, op een ander moment, en zonder één geslaagde poging. Klantadressen staan in elke gelekte lijst. Niets verbindt dit met 203.0.113.61.',
                   2: 'Een linkscanner bezoekt links uit mails. Hij logt niet in.' },
          explain: 'Credential stuffing: geprobeerde combinaties uit gelekte lijsten, verspreid over veel adressen, elke poging mislukt of wordt afgeremd. Ruis die je moet uitsluiten, niet de oorzaak. Interessant is dat de rate limit werkte (429): op /wachtwoord-vergeten bestond die niet.' },
      ],
    },
    {
      title: 'Bewijs 2: mail, code en tokens',
      content: `
        <p>De ontwikkelaars sturen je de code van de resetflow, de tabel met resettokens, het maillog van de uitgaande
        mailserver en het archief van verzonden mails. Ook liggen er verklaringen van de klanten. Het is nu 11 december,
        10:30 UTC. Bepaal hoe de tokens bij de aanvaller kwamen en wat er nu nog openstaat.</p>
      `,
      lab: {
        type: 'terminal',
        user: 'analist', host: 'ir-werkplek',
        home: '/zaak', cwd: '/zaak',
        motd: 'Zaak 2026-224 Kwartel Reizen BV. Alleen-lezen kopie. Typ help.',
        fs: {
          '/zaak/LEESMIJ.txt': 'Zaak 2026-224 Kwartel Reizen BV\n\n' +
            'code/wachtwoord.py         de resetflow (productie, release 2026.11)\n' +
            'db/password_resets.csv     export van de tabel met resettokens (alleen de eerste 8 tekens worden getoond)\n' +
            'mail/maillog               postfix-log van mail01 (servertijd Europe/Amsterdam, december = UTC+1)\n' +
            'mail/verzonden/            archief van verzonden transactiemails\n' +
            'klanten/verklaringen.txt   wat de klanten aan de servicedesk vertelden\n' +
            'pentest/PT-2025.txt        bevinding uit de pentest van 2025\n',
          '/zaak/code/wachtwoord.py': '# resetflow, release 2026.11\n' +
            'def wachtwoord_vergeten(request):\n' +
            '    gebruiker = Gebruiker.zoek(request.form["email"])\n' +
            '    if gebruiker:\n' +
            '        token = secrets.token_urlsafe(32)   # sinds 2025.4, zie PT-2025-07\n' +
            '        ResetToken.opslaan(gebruiker, token, geldig=timedelta(hours=24))\n' +
            '        link = f"https://{request.host}/herstel?token={token}"\n' +
            '        mail.verstuur(gebruiker.email, "Wachtwoord herstellen", sjabloon("reset", link=link))\n' +
            '    return render("controleer-je-mail.html")   # zelfde antwoord, of het adres nu bestaat of niet\n\n' +
            'def herstel(request):\n' +
            '    rt = ResetToken.zoek(request.args["token"])\n' +
            '    if not rt or rt.verlopen() or rt.gebruikt:\n' +
            '        return render("link-ongeldig.html"), 400\n' +
            '    ...\n',
          '/zaak/pentest/PT-2025.txt': 'PT-2025-07  Voorspelbare resettokens  (ernst: hoog)\n' +
            'Bevinding: het token was md5(e-mailadres + unix-tijd). Wie het adres en ongeveer het tijdstip kent,\n' +
            'kan het token uitrekenen zonder de mail te zien.\n' +
            'Advies: cryptografisch willekeurig token van minimaal 128 bits, eenmalig, kort geldig.\n' +
            'Status: opgelost in release 2025.4 (secrets.token_urlsafe(32)). Hertest 14-05-2025: akkoord.\n',
          '/zaak/db/password_resets.csv': 'id,email,token_begin,aangemaakt_utc,verloopt_utc,gebruikt_utc,gebruikt_ip\n' +
            '101,m.dewit@mail.example,Q1r6S7AM,2026-12-09 15:02:11,2026-12-10 15:02:11,,\n' +
            '102,j.bos@post.example,87iwiRMC,2026-12-10 08:02:40,2026-12-11 08:02:40,2026-12-10 08:05:31,192.0.2.44\n' +
            '103,tt-kw91@wegwerp.example,S1oT9zv6,2026-12-10 21:11:05,2026-12-11 21:11:05,2026-12-10 21:12:52,203.0.113.61\n' +
            '104,e.vandam@mail.example,f91viJF1,2026-12-10 21:14:03,2026-12-11 21:14:03,2026-12-10 21:16:44,203.0.113.61\n' +
            '105,p.mulder@mail.example,bsAA8_oJ,2026-12-10 21:14:40,2026-12-11 21:14:40,2026-12-10 21:19:58,203.0.113.61\n' +
            '106,k.smit@mail.example,1Xkb5Fp8,2026-12-10 21:15:12,2026-12-11 21:15:12,,\n' +
            '107,r.ahmadi@post.example,Fti-m5g9,2026-12-10 21:15:50,2026-12-11 21:15:50,2026-12-11 07:44:20,203.0.113.61\n' +
            '108,l.peters@mail.example,nKlKX2g-,2026-12-11 09:58:02,2026-12-12 09:58:02,,\n',
          '/zaak/mail/maillog': [
            'Dec  9 16:02:12 mail01 postfix/cleanup[1822]: 3B71A2C011: info: header Subject: Wachtwoord herstellen from app01[10.60.0.11]; from=<noreply@kwartelreizen.nm.lab> to=<m.dewit@mail.example>',
            'Dec  9 16:02:13 mail01 postfix/smtp[1830]: 3B71A2C011: to=<m.dewit@mail.example>, relay=mx1.mail.example[198.51.100.25]:25, delay=1.2, dsn=2.0.0, status=sent (250 2.0.0 Ok: queued)',
            'Dec 10 09:02:41 mail01 postfix/cleanup[2214]: 8E02F2C0A4: info: header Subject: Wachtwoord herstellen from app01[10.60.0.11]; from=<noreply@kwartelreizen.nm.lab> to=<j.bos@post.example>',
            'Dec 10 09:02:42 mail01 postfix/smtp[2220]: 8E02F2C0A4: to=<j.bos@post.example>, relay=mx.post.example[192.0.2.200]:25, delay=0.9, dsn=2.0.0, status=sent (250 Message accepted)',
            'Dec 10 22:11:06 mail01 postfix/cleanup[3017]: C41D02C1F2: info: header Subject: Wachtwoord herstellen from app01[10.60.0.11]; from=<noreply@kwartelreizen.nm.lab> to=<tt-kw91@wegwerp.example>',
            'Dec 10 22:11:07 mail01 postfix/smtp[3021]: C41D02C1F2: to=<tt-kw91@wegwerp.example>, relay=mx.wegwerp.example[203.0.113.9]:25, delay=1.0, dsn=2.0.0, status=sent (250 OK)',
            'Dec 10 22:14:04 mail01 postfix/cleanup[3030]: 0A9E12C201: info: header Subject: Wachtwoord herstellen from app01[10.60.0.11]; from=<noreply@kwartelreizen.nm.lab> to=<e.vandam@mail.example>',
            'Dec 10 22:14:05 mail01 postfix/smtp[3034]: 0A9E12C201: to=<e.vandam@mail.example>, relay=mx1.mail.example[198.51.100.25]:25, delay=1.1, dsn=2.0.0, status=sent (250 2.0.0 Ok: queued)',
            'Dec 10 22:14:41 mail01 postfix/cleanup[3030]: 51F7C2C209: info: header Subject: Wachtwoord herstellen from app01[10.60.0.11]; from=<noreply@kwartelreizen.nm.lab> to=<p.mulder@mail.example>',
            'Dec 10 22:14:42 mail01 postfix/smtp[3034]: 51F7C2C209: to=<p.mulder@mail.example>, relay=mx1.mail.example[198.51.100.25]:25, delay=0.8, dsn=2.0.0, status=sent (250 2.0.0 Ok: queued)',
            'Dec 10 22:15:13 mail01 postfix/cleanup[3030]: 77D0A2C20E: info: header Subject: Wachtwoord herstellen from app01[10.60.0.11]; from=<noreply@kwartelreizen.nm.lab> to=<k.smit@mail.example>',
            'Dec 10 22:15:14 mail01 postfix/smtp[3034]: 77D0A2C20E: to=<k.smit@mail.example>, relay=mx1.mail.example[198.51.100.25]:25, delay=1.0, dsn=4.2.2, status=deferred (452 4.2.2 Mailbox full)',
            'Dec 10 22:15:51 mail01 postfix/cleanup[3030]: 9C3B52C213: info: header Subject: Wachtwoord herstellen from app01[10.60.0.11]; from=<noreply@kwartelreizen.nm.lab> to=<r.ahmadi@post.example>',
            'Dec 10 22:15:52 mail01 postfix/smtp[3034]: 9C3B52C213: to=<r.ahmadi@post.example>, relay=mx.post.example[192.0.2.200]:25, delay=0.9, dsn=2.0.0, status=sent (250 Message accepted)',
            'Dec 11 00:15:14 mail01 postfix/smtp[3412]: 77D0A2C20E: to=<k.smit@mail.example>, relay=mx1.mail.example[198.51.100.25]:25, delay=7201, dsn=4.2.2, status=deferred (452 4.2.2 Mailbox full)',
            'Dec 11 04:15:14 mail01 postfix/smtp[3988]: 77D0A2C20E: to=<k.smit@mail.example>, relay=mx1.mail.example[198.51.100.25]:25, delay=21601, dsn=4.2.2, status=deferred (452 4.2.2 Mailbox full)',
            'Dec 11 10:58:03 mail01 postfix/cleanup[4410]: E2A6F2C3B0: info: header Subject: Wachtwoord herstellen from app01[10.60.0.11]; from=<noreply@kwartelreizen.nm.lab> to=<l.peters@mail.example>',
            'Dec 11 10:58:04 mail01 postfix/smtp[4415]: E2A6F2C3B0: to=<l.peters@mail.example>, relay=mx1.mail.example[198.51.100.25]:25, delay=1.0, dsn=2.0.0, status=sent (250 2.0.0 Ok: queued)',
          ].join('\n') + '\n',
          '/zaak/mail/verzonden/3B71A2C011.eml': 'To: m.dewit@mail.example\nSubject: Wachtwoord herstellen\nDate: Wed, 9 Dec 2026 16:02:12 +0100\n\nBeste reiziger,\n\nKlik binnen 24 uur op de link om een nieuw wachtwoord te kiezen:\nhttps://www.kwartelreizen.nm.lab/herstel?token=Q1r6S7AMIxAJY5zFsWOjOh6LhmuAGxU22yAFumr0H0s\n\nHeb je dit niet aangevraagd? Dan kun je deze mail negeren.\nKwartel Reizen\n',
          '/zaak/mail/verzonden/8E02F2C0A4.eml': 'To: j.bos@post.example\nSubject: Wachtwoord herstellen\nDate: Thu, 10 Dec 2026 09:02:41 +0100\n\nBeste reiziger,\n\nKlik binnen 24 uur op de link om een nieuw wachtwoord te kiezen:\nhttps://www.kwartelreizen.nm.lab/herstel?token=87iwiRMC216nZnUU9iqupo7a7trxkmRkVKa7_gWW1Ec\n\nHeb je dit niet aangevraagd? Dan kun je deze mail negeren.\nKwartel Reizen\n',
          '/zaak/mail/verzonden/C41D02C1F2.eml': 'To: tt-kw91@wegwerp.example\nSubject: Wachtwoord herstellen\nDate: Thu, 10 Dec 2026 22:11:06 +0100\n\nBeste reiziger,\n\nKlik binnen 24 uur op de link om een nieuw wachtwoord te kiezen:\nhttps://kwartel-herstel.example.org/herstel?token=S1oT9zv61qax1wUGpyBNUtbtiIqhrAI3OmNQTuw5iTY\n\nHeb je dit niet aangevraagd? Dan kun je deze mail negeren.\nKwartel Reizen\n',
          '/zaak/mail/verzonden/0A9E12C201.eml': 'To: e.vandam@mail.example\nSubject: Wachtwoord herstellen\nDate: Thu, 10 Dec 2026 22:14:04 +0100\n\nBeste reiziger,\n\nKlik binnen 24 uur op de link om een nieuw wachtwoord te kiezen:\nhttps://kwartel-herstel.example.org/herstel?token=f91viJF1FfRpN651wu4cCQ3YEr7ygygSknZS5fo-Gek\n\nHeb je dit niet aangevraagd? Dan kun je deze mail negeren.\nKwartel Reizen\n',
          '/zaak/mail/verzonden/51F7C2C209.eml': 'To: p.mulder@mail.example\nSubject: Wachtwoord herstellen\nDate: Thu, 10 Dec 2026 22:14:41 +0100\n\nBeste reiziger,\n\nKlik binnen 24 uur op de link om een nieuw wachtwoord te kiezen:\nhttps://kwartel-herstel.example.org/herstel?token=bsAA8_oJZYe98Iroau7-WP_6aKQFkcYpQG5pTQsakzk\n\nHeb je dit niet aangevraagd? Dan kun je deze mail negeren.\nKwartel Reizen\n',
          '/zaak/mail/verzonden/77D0A2C20E.eml': 'To: k.smit@mail.example\nSubject: Wachtwoord herstellen\nDate: Thu, 10 Dec 2026 22:15:13 +0100\n\nBeste reiziger,\n\nKlik binnen 24 uur op de link om een nieuw wachtwoord te kiezen:\nhttps://kwartel-herstel.example.org/herstel?token=1Xkb5Fp8_wS-R3VU6qwnHNpsxTNa6GzSehCCbKjsgic\n\nHeb je dit niet aangevraagd? Dan kun je deze mail negeren.\nKwartel Reizen\n',
          '/zaak/mail/verzonden/9C3B52C213.eml': 'To: r.ahmadi@post.example\nSubject: Wachtwoord herstellen\nDate: Thu, 10 Dec 2026 22:15:51 +0100\n\nBeste reiziger,\n\nKlik binnen 24 uur op de link om een nieuw wachtwoord te kiezen:\nhttps://kwartel-herstel.example.org/herstel?token=Fti-m5g9IaIT5y08le9vLEY7CclLX5HqZU54SMFgc9I\n\nHeb je dit niet aangevraagd? Dan kun je deze mail negeren.\nKwartel Reizen\n',
          '/zaak/mail/verzonden/E2A6F2C3B0.eml': 'To: l.peters@mail.example\nSubject: Wachtwoord herstellen\nDate: Fri, 11 Dec 2026 10:58:03 +0100\n\nBeste reiziger,\n\nKlik binnen 24 uur op de link om een nieuw wachtwoord te kiezen:\nhttps://www.kwartelreizen.nm.lab/herstel?token=nKlKX2g-W58WClETlceQTD3NbJPMXoc-5nZGDohekuw\n\nHeb je dit niet aangevraagd? Dan kun je deze mail negeren.\nKwartel Reizen\n',
          '/zaak/klanten/verklaringen.txt': 'Servicedesk, 11-12-2026\n\n' +
            'E. van Dam (08:20): "Ik heb gisteravond niets aangevraagd en lag om tien uur al in bed. De mail zag ik vanochtend pas.\n' +
            '  Ik heb er niet op geklikt. Mijn mail loopt via mail.example, met die gratis linkbeveiliging erbij."\n' +
            'P. Mulder (08:41): "Mail gezien, niet aangeklikt, ik vond hem verdacht. Toch kan ik niet meer inloggen."\n' +
            'R. Ahmadi (09:05): "Ik dacht dat ik het zelf had aangevraagd en klikte vanochtend rond twintig voor negen op de link.\n' +
            '  Ik kreeg een lege pagina. Daarna werkte mijn wachtwoord niet meer."\n' +
            'K. Smit: niet bereikt (telefoon), mail onbestelbaar: mailbox vol.\n',
        },
      },
      questions: [
        { q: 'Uit welk onderdeel van het HTTP-verzoek bouwt de code het domein van de resetlink?',
          answer: ['Host', 'host-header', 'host header', 'request.host', 'de host-header', 'de host header'],
          hints: ['Lees de regel waarin de link wordt samengesteld.',
                  'Het domein in de link komt niet uit de configuratie, maar uit het verzoek van de client.',
                  'In het log van bewijs 1 staat dit veld bij elke regel als host=.'],
          wrong: { '/token/i': 'Het token wordt goed gemaakt: 32 willekeurige bytes. Het probleem is waar de link heen wijst.',
                   '/email|form/i': 'Uit het formulier komt alleen het e-mailadres, en de mail gaat naar het adres uit de database. Gevraagd is waar het domein van de link vandaan komt.' },
          explain: 'link = f"https://{request.host}/herstel?token={token}". De server neemt de Host-header uit het verzoek over. Stuurt de aanvaller host=kwartel-herstel.example.org mee, dan krijgt de klant een echte mail van Kwartel met een link naar de server van de aanvaller, met het echte token erin.',
          why: 'Alles wat de client meestuurt, is invoer van de aanvaller. Een absolute link hoort uit vaste configuratie te komen.' },
        { q: 'Hoe kwamen de tokens van E. van Dam en P. Mulder bij de aanvaller, terwijl zij niet klikten?',
          options: [
            'De tokens zijn voorspelbaar: de aanvaller rekende ze uit',
            'De aanvaller las hun mailboxen mee',
            'De linkscanner van hun mailprovider opende de link automatisch, op de server van de aanvaller, en gaf zo het token af',
            'Via de credential-stuffingronde van 01:12',
          ],
          answer: 2,
          wrong: { 0: 'Sinds 2025.4 zijn de tokens 32 willekeurige bytes, en de code bevestigt dat. Bovendien gebruikte de aanvaller precies de tokens die in de mails staan, en alleen die in mails met zijn domein.',
                   1: 'Daar is geen enkele aanwijzing voor. En dan had hij de echte mails van j.bos of l.peters ook kunnen gebruiken.',
                   3: 'Die pogingen mislukten allemaal, en een token komt niet via inloggen.' },
          explain: 'Beide zitten bij mail.example met linkbeveiliging. De mail werd om 22:14 lokale tijd (21:14 UTC) bezorgd; binnen drie minuten gebruikte de aanvaller het token op de echte site. De scanner bezocht kwartel-herstel.example.org/herstel?token=… en de server van de aanvaller schreef het token op. Bij R. Ahmadi (post.example, geen scanner) wachtte de aanvaller tot ze zelf klikte, en zij zag "een lege pagina".',
          why: 'Password reset poisoning werkt dus zonder slachtoffer dat klikt. "Klik niet op vreemde links" beschermt hier niet; alleen de server kan het oplossen.' },
        { q: 'Welk token is via een vergiftigde mail verstuurd, nog geldig en nog niet gebruikt? Geef de eerste acht tekens.',
          answer: ['1Xkb5Fp8'],
          boss: true,
          hints: ['Niet elk ongebruikt token komt van de aanvaller, en niet elk ongebruikt token is nog geldig.',
                  'Leg de tabel naast de verzonden mails: welke link wijst naar het domein van de aanvaller? Vergelijk verloopt_utc met het huidige moment.',
                  'De mail is nog niet bezorgd, maar de mailserver blijft het proberen.'],
          wrong: { '/^q1r6s7am$/i': 'Dat token is ongebruikt, maar ging naar de echte site en is sinds 10 december 15:02 verlopen.',
                   '/^nklkx2g-$/i': 'Dat token is geldig en ongebruikt, maar het is een gewone aanvraag van l.peters, met een link naar de echte site.',
                   '/^(f91vijf1|bsaa8_oj|fti-m5g9|s1ot9zv6)$/i': 'Dat token is al gebruikt door de aanvaller. Zijn account is al overgenomen; dat los je anders op.' },
          explain: 'Token 106 voor k.smit (1Xkb5Fp8…) is aangevraagd door 203.0.113.61 met de vergiftigde link, verloopt pas op 11 december 21:15 UTC en is niet gebruikt: de mailbox was vol. Postfix probeert de mail opnieuw te bezorgen. Lukt dat, dan opent de linkscanner van mail.example hem en heeft de aanvaller het token alsnog. Intrekken en de mail uit de wachtrij halen, nu.',
          why: 'Herstel gaat over wat nog openstaat, niet alleen over wat al misging. Een uitgestelde mail in de wachtrij is een tijdbom.' },
      ],
    },
    {
      title: 'Bewijs 3: het herstel',
      content: `
        <p>De directeur wil vandaag een plan. Het ontwikkelteam stelt voor: "We blokkeren 203.0.113.61 en zetten de
        geldigheid van tokens op een uur." Beoordeel dat en kies het plan dat het lek dicht en de klanten herstelt.</p>
      `,
      questions: [
        { q: 'Welk plan kies je?',
          options: [
            'Het IP-adres blokkeren en tokens nog maar een uur geldig maken',
            'De link bouwen uit een vaste basis-URL in de configuratie, onbekende namen weigeren op de webserver, alle openstaande tokens intrekken, de drie accounts herstellen (oud e-mailadres terug, sessies beëindigen, punten terugboeken, bonnen blokkeren) en de klanten informeren',
            'Alle klanten verplichten hun wachtwoord te wijzigen',
            'Terug naar de oude tokens van vóór de pentest, want daar was dit niet gebeurd',
          ],
          answer: 1,
          wrong: { 0: 'Een ander IP-adres kost de aanvaller één minuut. En een uur is ruim genoeg: de linkscanner opende de links binnen drie minuten.',
                   2: 'De wachtwoorden waren nooit het probleem. Een verplichte reset via dezelfde kapotte flow maakt het zelfs erger.',
                   3: 'Die tokens waren voorspelbaar: dan heeft de aanvaller niet eens een mail nodig.' },
          explain: 'Oorzaak dichten: de link uit configuratie (bijvoorbeeld BASIS_URL = https://www.kwartelreizen.nm.lab), en de webserver en de applicatie laten alleen bekende namen toe (een allowlist, ook voor X-Forwarded-Host). Openstaand risico: token 106 en de mail in de wachtrij. Schade: e-mailadressen terugzetten, sessies en wachtwoorden van de drie accounts resetten via het oude adres, punten terugboeken en de bonnen KW-TB-88213 t/m 88215 blokkeren. Een e-mailwijziging laten bevestigen via het oude adres.',
          why: 'Wat de verdediger had kunnen zien: verzoeken met een onbekende host= in het eigen log, en resets die binnen minuten worden gebruikt vanaf een ander adres dan waar de aanvraag vandaan kwam. Een alarm op die twee had na de eerste overname al gegaan.' },
        { q: 'Met welke Host-headers zou je na de fix in een test (met toestemming, op de acceptatieomgeving) aantonen dat het lek dicht is?',
          options: [
            'Alleen met de echte naam van de site',
            'Met de echte naam, een vreemde naam in de Host-header, en dezelfde vreemde naam in X-Forwarded-Host; in de mail moet steeds de echte naam staan of het verzoek moet worden geweigerd',
            'Testen is niet nodig: de code is aangepast',
          ],
          answer: 1,
          wrong: { 0: 'Dan test je alleen het geval dat al goed ging.',
                   2: 'Een fix zonder hertest is een aanname. De pentest van 2025 werd ook hertest.' },
          explain: 'Een hertest probeert de oorspronkelijke aanval en de bekende varianten. Veel frameworks lezen achter een proxy X-Forwarded-Host in plaats van Host; een fix die alleen naar Host kijkt, kan via die tweede header alsnog falen.' },
      ],
    },
  ],
});
