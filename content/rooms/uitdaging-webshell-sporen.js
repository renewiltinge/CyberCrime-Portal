/* Uitdaging ★★★: Het cv dat geen cv was (zonder handleiding) */

// Alles FICTIEF: Vlietstra Personeelsdiensten BV, de sollicitanten, de hostingpartij, de hashes en de adressen zijn verzonnen.
// De inhoud van het geplaatste bestand staat bewust NERGENS in deze room: alleen naam, grootte, hash en de sporen in de logs.
// De opdrachten in de querystrings zijn onschuldige verkenningsopdrachten (id, whoami, pwd ...), zoals in echte incidentrapporten.
CS.registerRoom({
  id: 'uitdaging-webshell-sporen',
  path: 'uitdagingen',
  order: 25,
  title: '★★★ Het cv dat geen cv was',
  icon: '📄',
  difficulty: 'Moeilijk',
  level: 'Gevorderd',
  checked: '2026-12-17',
  minutes: 60,
  summary: 'De hostingpartij meldt "alleen een directoryscan, geen actie nodig". Maar op de vacaturesite van een uitzendbureau staat sinds die avond een bestand in de map met cv\'s dat opdrachten uitvoert. Uit de toegangslog, de applicatielog en een bestandsoverzicht vind je wat er geplaatst is, door wie, wat ermee gedaan is en wat je nu moet vervangen. Geen stappenplan.',
  objectives: [
    'Een webshell herkennen aan zijn sporen: een scriptbestand in een uploadmap, verzoeken met een opdracht in de querystring, kleine antwoorden',
    'Toegangslog, applicatielog en bestandsoverzicht op tijd en IP-adres aan elkaar koppelen om naam, pad, tijdstip en hash vast te stellen',
    'URL-gecodeerde opdrachten decoderen en relatieve paden herleiden tot het bestand dat werkelijk is gelezen',
    'Uitleggen waarom een lijst met verboden extensies een uploadfunctie niet beveiligt, en wat wel werkt',
    'Een herstelplan opstellen: deur dicht, bewijs veilig, geheimen vervangen, persistentie zoeken, functie herbouwen',
  ],
  terms: [
    { term: 'Webshell', def: 'Een script dat een aanvaller op een webserver zet, zodat hij via gewone webverzoeken opdrachten op die server kan laten uitvoeren. ATT&CK T1505.003.' },
    { term: 'Onbeperkte bestandsupload', def: 'Een uploadfunctie die niet goed controleert wat er binnenkomt en waar het terechtkomt, zodat een aanvaller een script kan plaatsen dat de server uitvoert. OWASP: Unrestricted File Upload.' },
    { term: 'Denylist en allowlist', def: 'Een denylist somt op wat niet mag (bijvoorbeeld .php) en mist altijd iets. Een allowlist somt op wat wel mag (bijvoorbeeld alleen .pdf en .docx) en laat de rest weg.' },
    { term: 'URL-codering (percent-encoding)', def: 'Tekens die niet zomaar in een URL mogen, worden geschreven als % met twee hexcijfers. %20 is een spatie, %2F een schuine streep.' },
    { term: 'Querystring', def: 'Het deel van een URL na het vraagteken, met parameters als naam=waarde. Een webserver logt het in de toegangslog, ook als er opdrachten in staan.' },
    { term: 'PHP-FPM-pool', def: 'Een groep PHP-processen die onder een eigen Linux-gebruiker draait. Wat een script doet, doet het met de rechten van die gebruiker, niet die van de webserver.' },
    { term: 'Persistentie', def: 'Een manier om terug te komen nadat de eerste ingang dicht is, zoals een tweede verstopt script, een cronjob of een extra account.' },
    { term: 'Combined log format', def: 'Het standaardformaat van een Apache- of nginx-toegangslog: IP, tijd, verzoek, status, grootte van het antwoord, referer en user-agent.' },
  ],
  resources: [
    { title: 'OWASP: Unrestricted File Upload', url: 'https://owasp.org/www-community/vulnerabilities/Unrestricted_File_Upload' },
    { title: 'OWASP Cheat Sheet Series: File Upload Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html' },
    { title: 'MITRE ATT&CK: T1505.003 Server Software Component: Web Shell', url: 'https://attack.mitre.org/techniques/T1505/003/' },
    { title: 'NSA/ASD: Detect and Prevent Web Shell Malware (CSI)', url: 'https://media.defense.gov/2020/Jun/09/2002313081/-1/-1/0/CSI-DETECT-AND-PREVENT-WEB-SHELL-MALWARE-20200422.PDF' },
  ],
  tasks: [
    {
      title: 'Bewijs 1: logs en bestanden van de webserver',
      content: `
        <p>Vlietstra Personeelsdiensten BV (fictief) heeft een vacaturesite waar sollicitanten een cv kunnen uploaden. De site
        draait bij een hostingpartij op één Linux-server met Apache en PHP. Een freelance ontwikkelaar onderhoudt hem.</p>
        <p>Vrijdag 11 december 2026, 09:40. In het weekoverzicht van de hostingpartij staat: "Woensdagavond een directoryscan
        vanaf één adres. Geen actie nodig." De ontwikkelaar vertrouwt dat niet en vraagt de hostingpartij om een kopie van de
        logs, de configuratie en een overzicht van de bestanden. Jij zoekt uit of het bij een scan bleef. Er is geen
        stappenplan; begin bij <code>LEESMIJ.txt</code>.</p>
        <p>Handig: <code>grep</code> (ook <code>-v</code>, <code>-c</code>), <code>cut -d " " -f 1</code>, <code>sort</code>,
        <code>uniq -c</code>, <code>head</code>, <code>tail</code> en pipes.</p>
        <div class="callout warn"><strong>Scope:</strong> je werkt met kopieën die de eigenaar je gaf. Het geplaatste bestand
        zelf aanroepen op de live site, ook "om te zien of het er nog staat", voert opnieuw opdrachten uit op een server en
        verandert de sporen. Dat doe je niet, ook niet met toestemming, zolang het bewijs niet veilig is. Het adres van de
        aanvaller scannen valt buiten je opdracht (art. 138ab Sr).</div>
      `,
      lab: {
        type: 'terminal',
        user: 'analist', host: 'ir-werkplek',
        home: '/zaak', cwd: '/zaak',
        motd: 'Zaak 2026-228 Vlietstra Personeelsdiensten. Kopieën van web-vl-02, 11-12-2026 09:20. Alleen-lezen. Typ help.',
        fs: (function () {
          var FF = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0';
          var CH = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
          var IP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
          var AN = 'Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
          var BOT = 'Mozilla/5.0 (compatible; Zoekbot/2.1; +https://zoekmachine.example/bot)';
          var HS = 'HostScan/3.2 (+https://hosting-noord.example/scan)';
          var GB = 'gobuster/3.6';
          var S = 'https://werken.vlietstra.nm.lab';
          var W = '/uploads/cv/2026/12/cv_s_visser.phtml';
          var L = [];
          function r(ip, t, req, st, sz, ref, ua) { L.push(ip + ' - - [' + t + ' +0100] "' + req + ' HTTP/1.1" ' + st + ' ' + sz + ' "' + (ref || '-') + '" "' + ua + '"'); }
          r('192.0.2.141', '07/Dec/2026:08:12:30', 'GET /vacatures/', 200, 18220, 'https://zoekmachine.example/', AN);
          r('192.0.2.141', '07/Dec/2026:08:12:58', 'GET /vacatures/heftruckchauffeur-tilburg', 200, 9410, S + '/vacatures/', AN);
          r('192.0.2.141', '07/Dec/2026:08:15:40', 'POST /vacatures/solliciteer', 302, 0, S + '/vacatures/heftruckchauffeur-tilburg', AN);
          r('192.0.2.141', '07/Dec/2026:08:15:41', 'GET /vacatures/bedankt', 200, 4210, S + '/vacatures/heftruckchauffeur-tilburg', AN);
          r('198.51.100.200', '07/Dec/2026:11:02:17', 'GET /robots.txt', 200, 96, '', BOT);
          r('198.51.100.200', '07/Dec/2026:11:02:19', 'GET /vacatures/', 200, 18220, '', BOT);
          r('203.0.113.88', '07/Dec/2026:14:02:11', 'GET /vacatures/', 200, 18220, '', FF);
          r('203.0.113.88', '07/Dec/2026:14:02:40', 'GET /vacatures/magazijnmedewerker-breda', 200, 9388, S + '/vacatures/', FF);
          r('203.0.113.88', '07/Dec/2026:14:03:05', 'POST /vacatures/solliciteer', 302, 0, S + '/vacatures/magazijnmedewerker-breda', FF);
          r('203.0.113.88', '07/Dec/2026:14:03:06', 'GET /vacatures/bedankt', 200, 4210, S + '/vacatures/magazijnmedewerker-breda', FF);
          r('203.0.113.88', '07/Dec/2026:14:04:30', 'GET /uploads/cv/2026/12/test.pdf', 200, 51820, '', FF);
          r('192.0.2.77', '07/Dec/2026:19:40:02', 'GET /vacatures/?zoek=chauffeur%20CE%20tilburg', 200, 7710, S + '/vacatures/', CH);
          r('192.0.2.77', '07/Dec/2026:19:41:15', 'GET /vacatures/chauffeur-ce-tilburg', 200, 9502, S + '/vacatures/?zoek=chauffeur%20CE%20tilburg', CH);
          r('192.0.2.77', '07/Dec/2026:19:46:51', 'POST /vacatures/solliciteer', 302, 0, S + '/vacatures/chauffeur-ce-tilburg', CH);
          r('192.0.2.77', '07/Dec/2026:19:46:52', 'GET /vacatures/bedankt', 200, 4210, S + '/vacatures/chauffeur-ce-tilburg', CH);
          r('192.0.2.50', '08/Dec/2026:03:00:04', 'GET /wp-login.php', 404, 196, '', HS);
          r('192.0.2.50', '08/Dec/2026:03:00:04', 'GET /.git/config', 404, 196, '', HS);
          r('192.0.2.50', '08/Dec/2026:03:00:05', 'GET /.env', 403, 199, '', HS);
          r('192.0.2.50', '08/Dec/2026:03:00:05', 'GET /phpinfo.php', 404, 196, '', HS);
          r('192.0.2.50', '08/Dec/2026:03:00:06', 'GET /server-status', 403, 199, '', HS);
          r('192.0.2.163', '08/Dec/2026:10:21:33', 'GET /vacatures/?zoek=schoonmaak%20%26%20onderhoud', 200, 6950, S + '/vacatures/', IP);
          r('192.0.2.163', '08/Dec/2026:10:23:02', 'POST /vacatures/solliciteer', 302, 0, S + '/vacatures/schoonmaker-avond-eindhoven', IP);
          r('192.0.2.163', '08/Dec/2026:10:23:03', 'GET /vacatures/bedankt', 200, 4210, S + '/vacatures/schoonmaker-avond-eindhoven', IP);
          r('10.8.0.12', '08/Dec/2026:13:05:44', 'GET /beheer/sollicitaties', 200, 22140, '', CH);
          r('10.8.0.12', '08/Dec/2026:13:06:10', 'GET /uploads/cv/2026/12/cv_r.dekker.pdf', 200, 188402, S + '/beheer/sollicitaties', CH);
          r('192.0.2.88', '09/Dec/2026:09:12:05', 'GET /vacatures/', 200, 18220, '', CH);
          r('192.0.2.88', '09/Dec/2026:09:14:40', 'POST /vacatures/solliciteer', 302, 0, S + '/vacatures/orderpicker-oosterhout', CH);
          r('192.0.2.88', '09/Dec/2026:09:14:41', 'GET /vacatures/bedankt', 200, 4210, S + '/vacatures/orderpicker-oosterhout', CH);
          ['admin', 'backup', 'beheer', 'config', 'uploads', 'uploads/cv', 'api', 'test', 'old', 'login', 'phpmyadmin', 'vendor', 'storage', '.env'].forEach(function (p, i) {
            var st = { beheer: 302, uploads: 301, 'uploads/cv': 403, '.env': 403 }[p] || 404;
            var sz = { 302: 0, 301: 254, 403: 199, 404: 196 }[st];
            var sec = i * 3 + 1;
            r('203.0.113.88', '09/Dec/2026:21:47:' + (sec < 10 ? '0' : '') + sec, 'GET /' + p, st, sz, '', GB);
          });
          r('203.0.113.88', '09/Dec/2026:22:29:50', 'POST /vacatures/solliciteer', 200, 5120, S + '/vacatures/magazijnmedewerker-breda', FF);
          r('203.0.113.88', '09/Dec/2026:22:31:07', 'POST /vacatures/solliciteer', 302, 0, S + '/vacatures/magazijnmedewerker-breda', FF);
          r('203.0.113.88', '09/Dec/2026:22:31:08', 'GET /vacatures/bedankt', 200, 4210, S + '/vacatures/magazijnmedewerker-breda', FF);
          r('203.0.113.88', '09/Dec/2026:22:33:40', 'GET ' + W, 200, 0, '', FF);
          r('203.0.113.88', '09/Dec/2026:22:33:52', 'GET ' + W + '?c=id', 200, 54, '', FF);
          r('203.0.113.88', '09/Dec/2026:22:34:05', 'GET ' + W + '?c=whoami', 200, 7, '', FF);
          r('203.0.113.88', '09/Dec/2026:22:34:31', 'GET ' + W + '?c=uname%20-a', 200, 110, '', FF);
          r('203.0.113.88', '09/Dec/2026:22:35:02', 'GET ' + W + '?c=pwd', 200, 42, '', FF);
          r('203.0.113.88', '09/Dec/2026:22:35:40', 'GET ' + W + '?c=ls%20-la%20..%2F..%2F..%2F..%2F..%2F', 200, 1310, '', FF);
          r('203.0.113.88', '09/Dec/2026:22:36:15', 'GET ' + W + '?c=cat%20..%2F..%2F..%2F..%2F..%2F.env', 200, 912, '', FF);
          r('203.0.113.88', '09/Dec/2026:22:37:02', 'GET ' + W + '?c=cat%20%2Fetc%2Fos-release', 200, 386, '', FF);
          r('203.0.113.88', '09/Dec/2026:22:38:20', 'GET ' + W + '?c=ls%20-la%20%2Ftmp', 200, 220, '', FF);
          r('203.0.113.88', '09/Dec/2026:22:41:55', 'GET ' + W + '?c=hostname', 200, 10, '', FF);
          r('192.0.2.29', '10/Dec/2026:07:55:12', 'GET /vacatures/', 200, 18220, '', AN);
          r('192.0.2.29', '10/Dec/2026:07:58:30', 'POST /vacatures/solliciteer', 302, 0, S + '/vacatures/heftruckchauffeur-tilburg', AN);
          r('192.0.2.29', '10/Dec/2026:07:58:31', 'GET /vacatures/bedankt', 200, 4210, S + '/vacatures/heftruckchauffeur-tilburg', AN);
          r('10.8.0.12', '10/Dec/2026:11:30:02', 'GET /beheer/sollicitaties', 200, 23090, '', CH);
          r('10.8.0.12', '10/Dec/2026:11:30:41', 'GET ' + W, 200, 0, S + '/beheer/sollicitaties', CH);
          r('192.0.2.205', '10/Dec/2026:16:41:10', 'POST /vacatures/solliciteer', 302, 0, S + '/vacatures/productiemedewerker-waalwijk', IP);
          r('192.0.2.205', '10/Dec/2026:16:41:12', 'GET /vacatures/bedankt', 200, 4210, S + '/vacatures/productiemedewerker-waalwijk', IP);
          r('203.0.113.88', '10/Dec/2026:21:12:30', 'GET ' + W + '?c=whoami', 200, 7, '', FF);
          r('198.51.100.200', '11/Dec/2026:04:10:51', 'GET /vacatures/', 200, 18402, '', BOT);
          r('203.0.113.88', '11/Dec/2026:08:55:03', 'GET ' + W + '?c=id', 200, 54, '', FF);
          var access = L.join('\n') + '\n';
          return {
            '/zaak/LEESMIJ.txt': [
              'Zaak 2026-228 Vlietstra Personeelsdiensten BV, server web-vl-02 (werken.vlietstra.nm.lab)',
              '',
              'melding-hosting.txt        weekoverzicht van de hostingpartij',
              'logs/access.log            Apache-toegangslog 07-12 t/m 11-12 09:00 (selectie, servertijd +0100)',
              'logs/error.log             Apache/PHP-foutlog, zelfde periode',
              'logs/app.log               log van de vacature-applicatie',
              'config/                    kopieën van configuratie (geheimen geredigeerd door de hostingpartij)',
              'triage/                    uitvoer van opdrachten die de hostingpartij op ons verzoek draaide',
              '',
              'Eigen adressen: 10.8.0.12 (VPN van de recruiters), 192.0.2.50 (scanner van de hostingpartij).',
              'Webroot: /var/www/werken/public   Applicatie: /var/www/werken',
            ].join('\n'),
            '/zaak/melding-hosting.txt': [
              'Hosting Noord - weekoverzicht klant Vlietstra (web-vl-02), week 50',
              '',
              '- Updates: 0 openstaand. Back-up: elke nacht 01:00, laatste geslaagd 11-12 01:00.',
              '- 09-12 21:47: directoryscan (gobuster) op werken.vlietstra.nm.lab vanaf één adres, ca. 15 verzoeken,',
              '  vrijwel allemaal 403/404. Geen actie nodig.',
              '- 08-12 03:00: eigen kwetsbaarheidsscan, geen bevindingen.',
            ].join('\n'),
            '/zaak/logs/access.log': access,
            '/zaak/logs/error.log': [
              '[Tue Dec 08 03:00:05.412231 2026] [authz_core:error] [pid 8812] [client 192.0.2.50:51544] AH01630: client denied by server configuration: /var/www/werken/public/.env',
              '[Wed Dec 09 21:47:40.118022 2026] [authz_core:error] [pid 9120] [client 203.0.113.88:40112] AH01630: client denied by server configuration: /var/www/werken/public/.env',
              '[Wed Dec 09 22:33:40.502877 2026] [proxy_fcgi:error] [pid 9133] [client 203.0.113.88:40388] AH01071: Got error \'PHP message: PHP Warning:  Undefined array key "c" in /var/www/werken/public/uploads/cv/2026/12/cv_s_visser.phtml on line 1\'',
              '[Thu Dec 10 11:30:41.771904 2026] [proxy_fcgi:error] [pid 9790] [client 10.8.0.12:61022] AH01071: Got error \'PHP message: PHP Warning:  Undefined array key "c" in /var/www/werken/public/uploads/cv/2026/12/cv_s_visser.phtml on line 1\', referer: https://werken.vlietstra.nm.lab/beheer/sollicitaties',
            ].join('\n') + '\n',
            '/zaak/logs/app.log': [
              '2026-12-07 08:15:40 INFO  sollicitatie 26-1180 vacature heftruckchauffeur-tilburg   upload opgeslagen: cv_j.smulders.pdf (application/pdf, 212480 bytes)',
              '2026-12-07 14:03:05 INFO  sollicitatie 26-1181 vacature magazijnmedewerker-breda    upload opgeslagen: test.pdf (application/pdf, 51820 bytes)',
              '2026-12-07 19:46:51 INFO  sollicitatie 26-1182 vacature chauffeur-ce-tilburg        upload opgeslagen: cv_r.dekker.pdf (application/pdf, 188402 bytes)',
              '2026-12-08 10:23:02 INFO  sollicitatie 26-1183 vacature schoonmaker-avond-eindhoven upload opgeslagen: CV Fatma Kaya.docx -> CV_Fatma_Kaya.docx (application/vnd.openxmlformats-officedocument.wordprocessingml.document, 30911 bytes)',
              '2026-12-09 09:14:40 INFO  sollicitatie 26-1184 vacature orderpicker-oosterhout     upload opgeslagen: cv (1).pdf.pdf -> cv_(1).pdf.pdf (application/pdf, 97004 bytes)',
              '2026-12-09 22:29:50 WARN  sollicitatie -       vacature magazijnmedewerker-breda    upload geweigerd: extensie .php staat op de lijst met verboden extensies',
              '2026-12-09 22:31:07 INFO  sollicitatie 26-1185 vacature magazijnmedewerker-breda    upload opgeslagen: cv_s_visser.phtml (application/pdf, 187 bytes)',
              '2026-12-10 07:58:30 INFO  sollicitatie 26-1186 vacature heftruckchauffeur-tilburg   upload opgeslagen: cv_a.yildiz.php.pdf (application/pdf, 143229 bytes)',
              '2026-12-10 16:41:10 INFO  sollicitatie 26-1187 vacature productiemedewerker-waalwijk upload opgeslagen: Mijn_CV_2026.pdf (application/pdf, 166510 bytes)',
            ].join('\n') + '\n',
            '/zaak/config/upload.yml': [
              '# Uploadinstellingen vacature-applicatie (versie 2.3, 2023)',
              'upload:',
              '  doelmap: public/uploads/cv/{jaar}/{maand}/      # binnen de webroot, direct op te vragen',
              '  bestandsnaam: origineel                          # spaties worden _',
              '  max_grootte: 5MB',
              '  verboden_extensies: [php, exe, js, sh, bat]',
              '  typecontrole: content-type-header               # het type dat de browser opgeeft',
            ].join('\n'),
            '/zaak/config/apache-php-fpm.conf': [
              '# /etc/apache2/conf-enabled/php8.1-fpm.conf (standaard van het pakket)',
              '<FilesMatch ".+\\.ph(?:ar|p|tml)$">',
              '    SetHandler "proxy:unix:/run/php/php8.1-fpm-werken.sock|fcgi://localhost"',
              '</FilesMatch>',
              '',
              '# /etc/apache2/envvars',
              'export APACHE_RUN_USER=www-data',
              'export APACHE_RUN_GROUP=www-data',
            ].join('\n'),
            '/zaak/config/php-fpm-pool-werken.conf': [
              '; /etc/php/8.1/fpm/pool.d/werken.conf',
              '[werken]',
              'user = werken',
              'group = werken',
              'listen = /run/php/php8.1-fpm-werken.sock',
              'listen.owner = www-data',
              'listen.group = www-data',
              'pm = ondemand',
              'pm.max_children = 10',
              '; disable_functions =        (leeg: geen functies uitgeschakeld)',
            ].join('\n'),
            '/zaak/config/werken.env': [
              '# kopie van /var/www/werken/.env  (geheimen geredigeerd door Hosting Noord)',
              'APP_ENV=production',
              'APP_KEY=[geredigeerd]',
              'DB_HOST=127.0.0.1',
              'DB_DATABASE=werken_prod',
              'DB_USERNAME=werken_app',
              'DB_PASSWORD=[geredigeerd]',
              'MAIL_HOST=smtp.mailrelay.example',
              'MAIL_USERNAME=werken@vlietstra.nm.lab',
              'MAIL_PASSWORD=[geredigeerd]',
              'JOBBOARD_API_KEY=[geredigeerd]',
            ].join('\n'),
            '/zaak/config/public.env': [
              '# kopie van /var/www/werken/public/.env  (geheimen geredigeerd door Hosting Noord)',
              '# laatst gewijzigd 2023-02-14; niet meer in gebruik volgens de ontwikkelaar',
              'APP_ENV=staging',
              'DB_HOST=127.0.0.1',
              'DB_DATABASE=werken_test',
              'DB_USERNAME=werken_test_2023',
              'DB_PASSWORD=[geredigeerd]',
            ].join('\n'),
            '/zaak/triage/ls-uploads-2026-12.txt': [
              '$ ls -la --time-style=long-iso /var/www/werken/public/uploads/cv/2026/12/',
              'total 1132',
              'drwxr-xr-x 2 werken werken   4096 2026-12-10 16:41 .',
              'drwxr-xr-x 4 werken werken   4096 2026-12-01 00:00 ..',
              '-rw-r--r-- 1 werken werken  30911 2026-12-08 10:23 CV_Fatma_Kaya.docx',
              '-rw-r--r-- 1 werken werken 166510 2026-12-10 16:41 Mijn_CV_2026.pdf',
              '-rw-r--r-- 1 werken werken  97004 2026-12-09 09:14 cv_(1).pdf.pdf',
              '-rw-r--r-- 1 werken werken 143229 2026-12-10 07:58 cv_a.yildiz.php.pdf',
              '-rw-r--r-- 1 werken werken 212480 2026-12-07 08:15 cv_j.smulders.pdf',
              '-rw-r--r-- 1 werken werken 188402 2026-12-07 19:46 cv_r.dekker.pdf',
              '-rw-r--r-- 1 werken werken    187 2026-12-09 22:31 cv_s_visser.phtml',
              '-rw-r--r-- 1 werken werken  51820 2026-12-07 14:03 test.pdf',
              '',
              '$ ls -la --time-style=long-iso /var/www/werken/public/uploads/',
              'drwxr-xr-x 3 werken werken   4096 2024-03-18 10:02 .',
              'drwxr-xr-x 3 werken werken   4096 2024-03-18 10:02 cv',
              '-rw-r--r-- 1 root   root       58 2024-03-18 10:02 index.php',
            ].join('\n'),
            '/zaak/triage/file-en-hashes.txt': [
              '$ file /var/www/werken/public/uploads/cv/2026/12/* /var/www/werken/public/uploads/index.php',
              '.../12/CV_Fatma_Kaya.docx:   Microsoft Word 2007+',
              '.../12/Mijn_CV_2026.pdf:     PDF document, version 1.7',
              '.../12/cv_(1).pdf.pdf:       PDF document, version 1.4',
              '.../12/cv_a.yildiz.php.pdf:  PDF document, version 1.7',
              '.../12/cv_j.smulders.pdf:    PDF document, version 1.6',
              '.../12/cv_r.dekker.pdf:      PDF document, version 1.5',
              '.../12/cv_s_visser.phtml:    PHP script, ASCII text',
              '.../12/test.pdf:             PDF document, version 1.4',
              '.../uploads/index.php:       PHP script, ASCII text',
              '',
              '$ sha256sum (selectie)',
              '6fae7d596fbe646cd73ad7dc0e3182ce8d677bacdc13fdcc656be27475fa1d36  .../12/cv_a.yildiz.php.pdf',
              'e25324cd7cfe75556c12d4a81bf1dc9a93afa78412ede7ef9ca610d99b6132d2  .../12/cv_s_visser.phtml',
              '2b7c7008ef39ee71f2ed2a9202b8ab198c7a49219922b59d2cc636b8c87213be  .../12/test.pdf',
              '69102403ef8c2fe8cc8cd240d506e70b22f96938b8e01f5af61a8d6d4305744a  .../uploads/index.php',
              '',
              '(De inhoud van de PHP-bestanden is op verzoek van de klant niet meegestuurd; het bestand staat veilig bij Hosting Noord.)',
            ].join('\n'),
            '/zaak/triage/cms-manifest.txt': [
              '# Uit het releasemanifest van de vacature-applicatie v2.3 (2024-03-18), bestanden buiten app/',
              '69102403ef8c2fe8cc8cd240d506e70b22f96938b8e01f5af61a8d6d4305744a  public/uploads/index.php   (voorkomt een mapoverzicht)',
              '9a1e0c55d7b3f2e4a8c6b0d9e1f3a5c7b9d1e3f5a7c9b1d3e5f7a9c1b3d5e7f9  public/index.php',
            ].join('\n'),
            '/zaak/triage/find-nieuw.txt': [
              '$ find /var/www/werken -type f -newermt "2026-12-07" ! -path "*/storage/logs/*"',
              '/var/www/werken/public/uploads/cv/2026/12/cv_j.smulders.pdf',
              '/var/www/werken/public/uploads/cv/2026/12/test.pdf',
              '/var/www/werken/public/uploads/cv/2026/12/cv_r.dekker.pdf',
              '/var/www/werken/public/uploads/cv/2026/12/CV_Fatma_Kaya.docx',
              '/var/www/werken/public/uploads/cv/2026/12/cv_(1).pdf.pdf',
              '/var/www/werken/public/uploads/cv/2026/12/cv_s_visser.phtml',
              '/var/www/werken/public/uploads/cv/2026/12/cv_a.yildiz.php.pdf',
              '/var/www/werken/public/uploads/cv/2026/12/Mijn_CV_2026.pdf',
              '/var/www/werken/storage/framework/cache/data/3f/a1/3fa1c0d2e9b4',
              '',
              '$ crontab -l -u werken',
              'no crontab for werken',
            ].join('\n'),
          };
        })(),
      },
      questions: [
        { q: 'Vanaf welk IP-adres kwam de aanval?',
          answer: ['203.0.113.88'],
          hints: ['Begin bij wat de hostingpartij wél zag, en kijk wat datzelfde adres daarna nog deed.',
                  'Filter de toegangslog op het adres van de directoryscan en lees alles wat er na de scan van dat adres komt.'],
          wrong: { '192.0.2.50': 'Dat is de eigen kwetsbaarheidsscanner van de hostingpartij, nacht van 8 december.',
                   '198.51.100.200': 'Dat is een zoekmachine-crawler: robots.txt en de vacaturepagina, verder niets.',
                   '10.8.0.12': 'Dat is de VPN van de recruiters. Een recruiter klikte op 10 december op het "cv" en kreeg een witte pagina.' },
          explain: '203.0.113.88 deed de gobuster-scan, maar ook veel meer: twee uploads op 9 december en daarna een reeks verzoeken met een opdracht in de querystring. Het weekoverzicht zag alleen de 403- en 404-antwoorden van de scan.',
          why: 'Een melding die "geen actie nodig" zegt, gaat over wat de melder zag. Volg een verdacht adres altijd door de hele log, ook de verzoeken met status 200.' },
        { q: 'Hoe heet het bestand dat de aanvaller plaatste? (bestandsnaam)',
          answer: ['cv_s_visser.phtml'],
          hints: ['Zoek in de toegangslog welke bestanden in de uploadmap dat adres opvroeg, en met welke parameters.',
                  'Vergelijk met het bestandsoverzicht en de uitvoer van file: welk "cv" is geen document?',
                  'De extensie lijkt op die van PHP, maar is een andere.'],
          wrong: { 'index.php': 'Dat bestand staat er sinds 2024, is van root, en de hash staat in het releasemanifest van de applicatie: het voorkomt een mapoverzicht.',
                   'cv_a.yildiz.php.pdf': 'Vreemde naam, maar file zegt PDF document, en de extensie aan het eind is .pdf: de server voert het niet uit. Een sollicitant met een onhandig programma.',
                   'test.pdf': 'Dat uploadde dezelfde aanvaller op 7 december, maar het is een echte pdf. Daarmee testte hij waar uploads terechtkomen en of ze op te vragen zijn.',
                   '/cv_s_visser\\.php$/': 'Die werd om 22:29:50 geweigerd: .php staat op de lijst met verboden extensies.' },
          explain: 'cv_s_visser.phtml, 187 bytes, volgens file een PHP-script. In de toegangslog volgen er verzoeken met ?c=... op, en de foutlog bevestigt dat PHP het bestand uitvoerde ("Undefined array key "c" in ... cv_s_visser.phtml").',
          why: 'Een cv van 187 bytes bestaat niet. Grootte en type van uploads zijn eenvoudige signalen om op te bewaken.' },
        { q: 'Wat zijn de eerste twaalf tekens van de SHA-256-hash van dat bestand?',
          answer: ['e25324cd7cfe', 'e25324cd7cfe75556c12d4a81bf1dc9a93afa78412ede7ef9ca610d99b6132d2'],
          hints: ['De hostingpartij draaide sha256sum op een paar bestanden.',
                  'Let op welke regel bij welk bestand hoort: er staan vier hashes.'],
          wrong: { '/^69102403/': 'Dat is index.php uit het releasemanifest.',
                   '/^6fae7d59/': 'Dat is de pdf van een sollicitant met een vreemde naam.',
                   '/^2b7c7008/': 'Dat is test.pdf, de proefupload van 7 december.' },
          explain: 'e25324cd7cfe…, de hash van cv_s_visser.phtml. Met die hash kun je het bewijs later aantonen (hetzelfde bestand), en zoeken of het ook op andere servers staat.',
          why: 'Leg bij elk bewijsstuk de hash vast op het moment dat je het veiligstelt. Zo kan niemand later twijfelen of het bestand onderweg veranderd is.' },
        { q: 'Hoe laat (servertijd) kwam het bestand op de server? (UU:MM)',
          answer: ['22:31', '22:31:07', '22.31'],
          hints: ['Er zijn drie tijdstippen dicht bij elkaar: een geweigerde upload, een geslaagde upload en het eerste verzoek aan het bestand.',
                  'De applicatielog, de toegangslog en het bestandsoverzicht moeten hetzelfde tijdstip geven.'],
          wrong: { '/^22[:.]29/': 'Om 22:29:50 werd de upload geweigerd (.php). De tweede poging slaagde.',
                   '/^22[:.]33/': 'Dan riep de aanvaller het bestand voor het eerst aan. Het stond er al.',
                   '/^21[:.]47/': 'Dat is de directoryscan.' },
          explain: 'Woensdag 9 december 22:31:07 +0100: POST /vacatures/solliciteer met 302 in de toegangslog, "upload opgeslagen: cv_s_visser.phtml" in de applicatielog, en 22:31 in het bestandsoverzicht. Drie bronnen, één tijdstip.',
          why: 'Een tijdstip uit één bron is een bewering; uit drie bronnen die overeenkomen is het een vaststelling.' },
        { q: 'Op welke datum had de aanvaller voor het eerst contact met de site? (JJJJ-MM-DD)',
          answer: ['2026-12-07', '07-12-2026', '7-12-2026', '7 december', '7 december 2026', '07-12'],
          hints: ['De scan is niet het begin.',
                  'Zoek het eerste verzoek van het aanvallende adres in de toegangslog, ongeacht de user-agent.'],
          wrong: { '/2026-12-09|0?9[- ]?(12|dec)/i': 'Op 9 december scande en uploadde hij, maar hij was er al eerder.' },
          explain: 'Op maandag 7 december om 14:02 bekeek 203.0.113.88 met een gewone browser de vacatures, uploadde een echte test.pdf en vroeg die anderhalve minuut later op via /uploads/cv/2026/12/test.pdf. Zo wist hij: uploads komen in de webroot, met de originele naam, en zijn direct op te vragen. Twee dagen later kwam hij terug.',
          why: 'De verkenning gebeurt vaak dagen eerder, met gewoon ogend verkeer. Het begin van je onderzoeksvenster ligt bij het eerste contact, niet bij de eerste alarmbel.' },
      ],
    },
    {
      title: 'Bewijs 2: wat er via het bestand is gedaan',
      content: `
        <p>Een webshell zelf laat weinig zien. Maar elke opdracht die de aanvaller gaf, staat als parameter in de toegangslog,
        URL-gecodeerd. Decodeer ze in het lab hieronder (plak een querystring en kies URL-decoderen) en lees ze als een
        verhaal: wat wilde hij weten, en wat heeft hij nu in handen?</p>
        <p>Let bij een opdracht met een relatief pad goed op vanuit welke map hij draaide. Gebruik ook de configuratie uit
        <code>config/</code> in het lab van de vorige taak.</p>
        <div class="callout info"><strong>Let op:</strong> je ziet alleen de opdrachten, niet de antwoorden. De grootte van
        het antwoord (het getal na de statuscode) vertelt wel of er iets terugkwam.</div>
      `,
      lab: { type: 'cyberchef', input: 'c=cat%20%2Fetc%2Fos-release' },
      questions: [
        { q: 'Onder welke Linux-gebruiker draaiden de opdrachten?',
          answer: ['werken'],
          hints: ['De webserver en PHP draaien niet per se als dezelfde gebruiker. Kijk in de configuratie welke gebruiker PHP uitvoert.',
                  'Controleer het met de eigenaar van het geüploade bestand in het bestandsoverzicht: wie schreef het weg?'],
          wrong: { 'www-data': 'Apache draait als www-data, maar PHP-bestanden gaan naar een eigen PHP-FPM-pool. Kijk wie die pool draait.',
                   'root': 'Niets wijst op root. De pool draait als een gewone gebruiker, en de aanvaller deed geen poging om rechten te verhogen.' },
          explain: 'De pool [werken] draait als user = werken, en het bestand zelf is van werken:werken: PHP schreef het weg en voerde het uit. De uitvoer van id (54 bytes) past bij uid=1002(werken) gid=1002(werken) groups=1002(werken).',
          why: 'Een eigen, beperkte gebruiker per site is goed: de aanvaller kan niet zomaar bij andere sites. Maar alles waar die gebruiker bij kan, zoals het .env-bestand van de applicatie, kan de aanvaller ook.' },
        { q: 'Welke opdracht gaf de aanvaller op 9 december als laatste?',
          answer: ['hostname'],
          hints: ['Filter de toegangslog op het bestand en op de datum.',
                  'De laatste van die avond is kort en hoeft niet gedecodeerd te worden.'],
          wrong: { 'whoami': 'Die gaf hij twee keer: op 9 december vroeg op de avond, en de avond erna nog eens.',
                   'id': 'Die was de eerste, en op 11 december kwam hij nog een keer terug met id.',
                   '/ls -la \\/tmp/i': 'Dat was de voorlaatste.' },
          explain: 'De reeks op 9 december: id, whoami, uname -a, pwd, ls -la ../../../../../, cat ../../../../../.env, cat /etc/os-release, ls -la /tmp, hostname. Allemaal verkenning: wie ben ik, wat voor systeem is dit, waar sta ik, wat ligt er, en welke geheimen kan ik lezen.',
          why: 'Deze volgorde is typisch voor de eerste minuten na binnenkomst (ATT&CK Discovery: T1033, T1082, T1083). Een alarm op whoami of id uitgevoerd door een webserverproces is een van de beste detecties op webshells.' },
        { q: 'Welke database-gebruiker moet Vlietstra als eerste een nieuw wachtwoord geven? (de gebruikersnaam)',
          answer: ['werken_app'],
          boss: true,
          hints: ['Eén opdracht las een bestand met instellingen. Decodeer hem helemaal.',
                  'Het pad is relatief. Herleid het vanuit de map waar het geplaatste bestand staat: elke ../ is één map omhoog. Er liggen twee bestanden met dezelfde naam op verschillende plekken.',
                  'Vijf keer omhoog vanuit .../public/uploads/cv/2026/12 kom je uit in /var/www/werken.'],
          wrong: { 'werken_test_2023': 'Dat staat in public/.env, het oude bestand. Tel de ../ nog eens: vier keer omhoog kom je in public, vijf keer in /var/www/werken.',
                   'werken': 'Dat is de Linux-gebruiker. Gevraagd is de gebruiker van de database.',
                   'root': 'Er staat geen root-account in het bestand dat gelezen is.' },
          explain: 'c=cat%20..%2F..%2F..%2F..%2F..%2F.env wordt cat ../../../../../.env. Vanuit /var/www/werken/public/uploads/cv/2026/12 is dat vijf mappen omhoog: /var/www/werken/.env, met DB_USERNAME=werken_app. Het antwoord was 912 bytes: het bestand is gelezen. Behalve het databasewachtwoord zijn ook APP_KEY, het SMTP-wachtwoord en de API-sleutel van het jobboard gelekt; die gaan allemaal mee in de rotatie.',
          why: 'Een webshell is vaak maar de eerste stap: de geheimen in de configuratie zijn de buit. Wie alleen het bestand verwijdert, laat de aanvaller met geldige sleutels achter.' },
        { q: 'Waarom kwam het bestand door de controle van de uploadfunctie?',
          options: [
            'De aanvaller wist het beheerderswachtwoord',
            'De functie weigert alleen een vaste lijst extensies en vertrouwt het type dat de browser opgeeft; .phtml stond niet op de lijst, en de webserver voert .phtml wel uit als PHP',
            'Het bestand was te klein om gecontroleerd te worden',
            'De hostingpartij had de uploadcontrole uitgezet voor de scan',
          ],
          answer: 1,
          wrong: { 0: 'Er is geen enkele aanmelding in de log. De uploadfunctie is open voor iedereen, dat is ook de bedoeling.',
                   2: 'Er is een maximum, geen minimum. Klein is juist een signaal.',
                   3: 'De scan van de hostingpartij was een dag eerder en raakte de uploadfunctie niet.' },
          explain: 'upload.yml weigert php, exe, js, sh en bat, en neemt het type uit de Content-Type-header (dat de afzender zelf invult). De standaardconfiguratie van PHP-FPM in Apache stuurt .php, .phar én .phtml naar PHP. En de uploads komen met de originele naam in de webroot. Drie zwaktes samen.',
          why: 'Een denylist mist altijd een variant. Een allowlist (alleen .pdf en .docx), een eigen willekeurige bestandsnaam, opslag buiten de webroot en geen scriptuitvoering in de uploadmap maken elk afzonderlijk deze aanval onmogelijk.' },
      ],
    },
    {
      title: 'Bewijs 3: herstellen',
      content: `
        <p>Het is vrijdag 11:00. Je weet genoeg om in te grijpen. De ontwikkelaar, de hostingpartij en de directeur zitten in
        één overleg en willen van jou horen wat er nu gebeurt. Bij elke stap kies je wat je doet.</p>
      `,
      lab: {
        type: 'scenario',
        title: 'Herstel na een webshell op de vacaturesite',
        scenario: 'Vlietstra Personeelsdiensten (fictief). Het geplaatste bestand staat nog op de server en de aanvaller kwam vanochtend nog terug. Vijf keuzes.',
        pass: 5,
        flag: 'NM{deur_dicht_sleutels_nieuw}',
        steps: [
          { situation: 'Wat doe je als eerste?', choices: [
            { label: 'De uploadfunctie uitzetten en scriptuitvoering in de uploadmap blokkeren; de rest van de site laten draaien', good: true, feedback: 'Goed. Zo kan het bestand niets meer uitvoeren en kan niemand een nieuw plaatsen, terwijl het bewijs blijft staan en sollicitanten de vacatures nog zien.' },
            { label: 'De server meteen opnieuw installeren vanuit de back-up van vannacht', good: false, feedback: 'Fout. De back-up van 11 december bevat het bestand ook (het staat er sinds 9 december), het lek in de uploadfunctie blijft, en je wist het bewijs op de server.' },
            { label: 'Het IP-adres van de aanvaller blokkeren in de firewall en verder afwachten', good: false, feedback: 'Fout. Een ander adres is zo gevonden. Het bestand blijft bruikbaar en de uploadfunctie staat nog open.' },
          ] },
          { situation: 'De deur is dicht. Wat nu?', choices: [
            { label: 'Een snapshot van de server laten maken, en de logs en het bestand met hash apart bewaren, vóór er iets wordt opgeruimd', good: true, feedback: 'Goed. Eerst vastleggen, dan opruimen. Zo kun je later aantonen wat er gebeurde, ook richting de AP of de politie.' },
            { label: 'Het bestand openen in een browser om te zien wat het precies kan', good: false, feedback: 'Fout. Daarmee voer je het uit op een productieserver en voeg je eigen sporen toe. Een analist bekijkt de inhoud als tekst, op een kopie, buiten de server.' },
            { label: 'De logs inpakken en naar je eigen mailadres sturen', good: false, feedback: 'Fout. Persoonsgegevens van sollicitanten via mail, zonder vastgelegde hash of overdracht. Bewaar ze op een beveiligde plek met een vastgelegde keten.' },
          ] },
          { situation: 'Welke geheimen vervang je?', choices: [
            { label: 'Alles uit het .env-bestand dat gelezen is: databasewachtwoord, APP_KEY, SMTP-wachtwoord en de API-sleutel van het jobboard', good: true, feedback: 'Goed. Alles wat de aanvaller las, is gelekt. Het SMTP-wachtwoord en de API-sleutel werken ook van buitenaf.' },
            { label: 'Niets: de database luistert alleen op 127.0.0.1', good: false, feedback: 'Fout. De aanvaller kon opdrachten op de server zelf uitvoeren, dus ook verbinden met 127.0.0.1. En het SMTP-wachtwoord en de API-sleutel zijn van buitenaf bruikbaar.' },
            { label: 'Alleen de wachtwoorden van de recruiters', good: false, feedback: 'Fout. Die staan niet in het gelezen bestand. Begin bij wat aantoonbaar is gelekt.' },
          ] },
          { situation: 'Is dit bestand de enige ingang?', choices: [
            { label: 'Zoeken naar andere scriptbestanden in de webroot en uploadmappen, bestanden gewijzigd sinds 7 december, cronjobs en SSH-sleutels van de gebruiker, en de databaselogs nakijken', good: true, feedback: 'Goed. De find- en crontab-uitvoer zijn een begin, maar de aanvaller kon schrijven waar de gebruiker werken bij kan. Zoek ook in de database (nieuwe beheerders, gewijzigde instellingen).' },
            { label: 'Ja: er staat maar één .phtml in de uploadmap', good: false, feedback: 'Fout. Je weet wat er in de log staat. Een tweede bestand dat de aanvaller via de webshell schreef, zie je niet als upload.' },
            { label: 'Dat zoekt de hostingpartij wel uit', good: false, feedback: 'Fout. Zij zagen de aanval niet eens. Maak er een concrete opdracht van, met wat ze moeten zoeken.' },
          ] },
          { situation: 'De ontwikkelaar wil de uploadfunctie maandag weer aanzetten. Onder welke voorwaarden?', choices: [
            { label: 'Allowlist van extensies, controle van de inhoud aan de serverkant, een eigen willekeurige bestandsnaam, opslag buiten de webroot en downloaden via de applicatie met autorisatie', good: true, feedback: 'Goed. Elk van deze maatregelen breekt de keten op een andere plek. Samen maken ze een upload weer saai.' },
            { label: '.phtml toevoegen aan de lijst met verboden extensies', good: false, feedback: 'Fout. Dan is het de volgende variant. Een denylist blijft achter de feiten aanlopen.' },
            { label: 'Een WAF-regel die verzoeken met whoami of id in de URL blokkeert', good: false, feedback: 'Fout. Dat stopt alleen deze ene aanvaller met deze ene stijl. Het lek blijft.' },
          ] },
        ],
      },
      questions: [
        { q: 'Wat is de vlag die je krijgt als je alle vijf keuzes goed maakt?', answer: ['NM{deur_dicht_sleutels_nieuw}'],
          hints: ['Eerst de deur dicht zonder het bewijs te wissen.', 'Alles wat gelezen is, is gelekt.'],
          explain: 'Deur dicht, bewijs veilig, geheimen nieuw, zoeken naar een tweede ingang, en de functie pas terug als hij veilig is ontworpen.' },
        { q: 'Moet Vlietstra dit als datalek beoordelen?',
          options: [
            'Nee: er zijn alleen verkenningsopdrachten gegeven',
            'Ja: de aanvaller kon als de gebruiker van de applicatie alle cv\'s in de uploadmap lezen en had het databasewachtwoord. Beoordeel of er risico is voor sollicitanten en meld binnen 72 uur bij de AP als dat zo is',
            'Alleen als de aanvaller aantoonbaar cv\'s heeft gedownload',
          ],
          answer: 1,
          wrong: { 0: 'De opdrachten waren verkenning, maar met een gelezen databasewachtwoord en leesrechten op alle cv\'s was toegang tot persoonsgegevens mogelijk. Een datalek gaat ook over onbevoegde toegang die je niet kunt uitsluiten.',
                   2: 'Je ziet de opdrachten in de log, maar de databaseverbindingen van de server zelf niet. Dat je geen download ziet, sluit toegang niet uit.' },
          explain: 'Een cv bevat naam, adres, geboortedatum en werkverleden. De aanvaller had van 9 tot 11 december toegang als de gebruiker die bij al die bestanden en bij de database kan. Dat is een inbreuk; of hij gemeld moet worden, hangt af van het risico, en dat beoordeel je met wat je wel en niet kunt uitsluiten.',
          why: 'Wat de verdediger had kunnen zien: een bestand van 187 bytes met een scriptextensie in de uploadmap, een PHP-waarschuwing uit die map in de foutlog, en verzoeken met ?c= en een opdracht erin. Elk daarvan is een eenvoudige alarmregel, en de hostingpartij had ze alle drie in handen.' },
      ],
    },
  ],
});
