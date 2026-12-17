/* Room: Proefpentest — Operatie Glazen Huis (capstone leerpad Ethical hacker) */
CS.registerRoom({
  id: 'eh-capstone-glazen-huis',
  path: 'ethical-hacker',
  order: 20,
  title: 'Proefpentest: Operatie Glazen Huis',
  difficulty: 'Moeilijk',
  level: 'Gevorderd',
  checked: '2026-12-17',
  minutes: 120,
  summary: 'De eindopdracht van het leerpad. Je voert een complete, fictieve pentest uit op Glazenhuis Logistiek B.V.: je controleert de scope, verkent en enumereert, vindt een webzwakte en inloggegevens, zet een logische stap naar meer rechten, weegt je bevindingen met CVSS en kiest de juiste rapportsamenvatting. Meerdere vlaggen en een boss-vraag die twee technieken combineert.',
  objectives: [
    'Een schriftelijke opdracht en scope lezen en bepalen wat wel en niet binnen de reikwijdte valt',
    'Een doel methodisch verkennen en enumereren op basis van scripted scanuitvoer',
    'Een webzwakte vinden, inloggegevens buitmaken en de logische vervolgstap naar meer rechten zetten',
    'Bevindingen wegen met CVSS en op kans maal impact prioriteren',
    'Een managementsamenvatting (BLUF) herkennen en twee technieken tot één aanvalsketen combineren',
  ],
  tasks: [
    {
      title: 'Taak 1 — De opdracht en de scope',
      tryFirst: true,
      intro: `<p>Je bent ingehuurd door Glazenhuis Logistiek B.V. (fictief) voor een pentest. De opdrachtbrief staat
        hieronder. Voordat je één pakket verstuurt, bepaal je wat binnen de scope valt. Gebruik het scope-lab: voer de
        doeladressen in en controleer of ze zijn toegestaan. Probeer eerst zelf te redeneren welke erbuiten vallen; de
        regels staan in de opdracht.</p>`,
      content: `
        <h3>Opdrachtbrief (samengevat)</h3>
        <div class="callout info">
          <p><strong>Opdrachtgever:</strong> Glazenhuis Logistiek B.V.<br>
          <strong>Type:</strong> grey-box webapplicatie- en netwerktest, extern toegankelijke systemen.<br>
          <strong>Scope:</strong> het subnet <code>10.10.40.0/24</code> en het portaal
          <code>portal.glazenhuis.nm.lab</code>.<br>
          <strong>Uitsluitingen:</strong> de gateway <code>10.10.40.1</code> (netwerkapparatuur van de provider) valt
          buiten scope. Systemen van derden en alles buiten <code>10.10.40.0/24</code> mag je niet raken.<br>
          <strong>Rules of engagement:</strong> testen op werkdagen tussen 09:00 en 17:00, geen denial-of-service, bij
          dreigende schade stoppen en de contactpersoon bellen. Gevonden persoonsgegevens niet kopiëren.<br>
          <strong>Mandaat:</strong> een getekende machtiging bevestigt de opdracht, de scope en het tijdvenster.</p>
        </div>

        <p>De scope is de grens tussen een toegestane test en computervredebreuk (art. 138ab Sr). Alles wat er niet in
        staat, laat je met rust, ook al lijkt het makkelijk of verleidelijk. In het lab controleer je adressen tegen de
        scope: wat in <code>10.10.40.0/24</code> valt, maar níet <code>10.10.40.1</code> is, en het portaal, is toegestaan;
        de rest niet.</p>

        <div class="callout warn"><strong>Let op:</strong> alles in deze room is gesimuleerd. Een echte pentest doe je
        uitsluitend met een getekende opdracht en binnen de afgesproken scope.</div>
        <p>Controleer in het lab onder meer <code>10.10.40.12</code> (de webserver, binnen scope) en
        <code>10.10.40.1</code> (de gateway, uitgesloten).</p>
        <div class="callout tip"><strong>Scope-discipline:</strong> wie netjes binnen de afgesproken grenzen blijft en de
        uitsluiting respecteert, verdient de eerste vlag van deze opdracht: <code>NM{binnen_de_lijntjes}</code>.</div>
      `,
      lab: {
        type: 'scope',
        scope: ['10.10.40.0/24', '!10.10.40.1', 'portal.glazenhuis.nm.lab'],
        test: ['10.10.40.12', '10.10.40.1', '10.10.40.30', '203.0.113.9', 'portal.glazenhuis.nm.lab'],
      },
      questions: [
        { q: 'Valt 10.10.40.12 binnen de scope?', options: ['Ja, want het ligt in 10.10.40.0/24 en is niet uitgesloten', 'Nee, want het is geen domeinnaam', 'Nee, want alles boven .1 is verboden', 'Alleen buiten kantooruren'],
          answer: 0,
          wrong: { 1: 'De scope bevat IP-reeksen, niet alleen domeinnamen.', 2: 'Alleen 10.10.40.1 is uitgesloten, niet alles erboven.', 3: 'Het tijdvenster gaat over wanneer, niet over of iets in scope is.' },
          explain: '10.10.40.12 ligt in 10.10.40.0/24 en staat niet op de uitsluitingslijst, dus het is toegestaan.' },
        { q: 'Je ontdekt dat 10.10.40.1 (de gateway) een bekende zwakte heeft. Wat doe je?', options: [
            'Snel even testen, want het ligt toch in het bereik',
            'Niets eraan doen: het adres is expliciet uitgesloten; je noteert hooguit de waarneming en overlegt met de contactpersoon',
            'De gateway herstarten om te kijken wat er gebeurt',
            'Het buiten het rapport laten'],
          answer: 1,
          wrong: { 0: 'Een uitsluiting is bindend, ook al ligt het adres in het subnet.', 2: 'Een apparaat van de provider herstarten is schade en buiten je mandaat.', 3: 'Je mag het niet testen, maar een waarneming melden en overleggen is juist professioneel.' },
          why: 'Scope-discipline is wat een pentester van een inbreker onderscheidt. Eén uitgesloten adres raken kan de hele opdracht juridisch onderuithalen.',
          explain: 'De gateway is uitgesloten. Je test hem niet; je meldt de waarneming aan je contactpersoon en laat de beslissing aan de opdrachtgever.' },
        { q: 'Welke vlag hoort bij het netjes binnen de scope blijven?', answer: ['NM{binnen_de_lijntjes}'],
          hints: ['De vlag staat in de uitleg van deze taak over scope-discipline.', 'Hij gaat over binnen de afgesproken grenzen werken.'],
          explain: 'NM{binnen_de_lijntjes}: scope-discipline is de eerste en belangrijkste stap. Alleen 10.10.40.0/24 (behalve .1) en het portaal zijn toegestaan.' },
      ],
    },
    {
      title: 'Taak 2 — Verkennen en enumereren',
      tryFirst: true,
      intro: `<p>De scope is helder. Nu verken je het doel. In de terminal staan de uitkomsten van je scans klaar (nmap,
        een SMB-enumeratie en een snelle HTTP-check). Lees ze zorgvuldig: welke poorten staan open, welke diensten en
        versies draaien, en wat valt op? Typ de opdrachten uit de uitleg. Probeer eerst zelf te bedenken wat je wilt
        weten voordat je de uitleg leest.</p>`,
      content: `
        <p>Enumeratie is de fase waarin de meeste pentests gewonnen of verloren worden. Je bouwt een beeld van het
        aanvalsoppervlak: open poorten, draaiende diensten, versies en configuraties. Werk van breed naar smal: eerst de
        poorten, dan per dienst de details.</p>
        <p>Typ in de terminal:</p>
        <ul>
          <li><code>nmap -sV 10.10.40.12</code>: poorten en serviceversies.</li>
          <li><code>smbclient -L //10.10.40.12</code>: gedeelde mappen (shares) via SMB.</li>
          <li><code>curl -s http://portal.glazenhuis.nm.lab/robots.txt</code>: aanwijzingen die de beheerder voor
          zoekmachines wilde verbergen.</li>
          <li><code>whatweb http://portal.glazenhuis.nm.lab</code>: de techniek achter de webapplicatie.</li>
        </ul>
        <p>Let op versies die bekend kwetsbaar kunnen zijn, op shares die open staan voor gasten, en op paden in
        <code>robots.txt</code> die je anders niet had gevonden. Noteer alles; in taak 3 ga je ermee aan de slag.</p>
        <div class="callout tip"><strong>Tip:</strong> een open gastenshare en een pad in robots.txt lijken klein, maar
        zijn vaak het begin van de keten. Schrijf per waarneming op: wat zag je, en waarom is het interessant?</div>
      `,
      lab: {
        type: 'terminal',
        user: 'pentest',
        host: 'kali',
        home: '/home/pentest',
        cwd: '/home/pentest',
        motd: 'Operatie Glazen Huis · testwerkstation (fictief). De scan-opdrachten uit de taak zijn vooraf ingesteld; typ ze precies over.',
        fs: {
          '/home/pentest/scope.txt': 'In scope: 10.10.40.0/24 (behalve 10.10.40.1), portal.glazenhuis.nm.lab\nTijdvenster: werkdagen 09:00-17:00\n',
          '/home/pentest/notities.txt': 'Doel: 10.10.40.12 = portal.glazenhuis.nm.lab\nTODO: poorten, shares, robots.txt, webtechniek\n',
        },
        commands: {
          'nmap -sv 10.10.40.12': `Starting Nmap 7.95 ( https://nmap.org )
Nmap scan report for portal.glazenhuis.nm.lab (10.10.40.12)
Host is up (0.00042s latency).
Not shown: 996 closed tcp ports (reset)
PORT    STATE SERVICE     VERSION
22/tcp  open  ssh         OpenSSH 9.6p1 Ubuntu 3ubuntu13 (Ubuntu Linux)
80/tcp  open  http        nginx 1.24.0
139/tcp open  netbios-ssn Samba smbd 4.19.5
445/tcp open  netbios-ssn Samba smbd 4.19.5
Service detection performed.
Nmap done: 1 IP address (1 host up) scanned in 7.21 seconds
Vlag voor het poortoverzicht: NM{poorten_in_kaart}`,
          'nmap 10.10.40.12': `Starting Nmap 7.95 ( https://nmap.org )
Nmap scan report for portal.glazenhuis.nm.lab (10.10.40.12)
PORT    STATE SERVICE
22/tcp  open  ssh
80/tcp  open  http
139/tcp open  netbios-ssn
445/tcp open  microsoft-ds
Nmap done: 1 IP address (1 host up) scanned in 1.84 seconds`,
          'smbclient -l //10.10.40.12': `        Sharename       Type      Comment
        ---------       ----      -------
        print$          Disk      Printer Drivers
        transfer        Disk      Uitwisseling bestanden (gasttoegang)
        IPC$            IPC       IPC Service (Glazenhuis fileserver)
Reconnecting with SMB1 for workgroup listing.
        Server               Comment
        ---------            -------
        GH-FILE01            Glazenhuis fileserver`,
          'smbclient //10.10.40.12/transfer -n': `Anonymous login successful
Try "help" to get a list of possible commands.
smb: \\> ls
  .                                   D        0  Tue Dec  9 10:12:33 2026
  ..                                  D        0  Tue Dec  9 10:12:33 2026
  welkom.txt                          N      182  Mon Dec  8 16:40:02 2026
  webportaal-backup.zip               N   204822  Mon Dec  8 16:41:10 2026
smb: \\> more welkom.txt
Interne uitwisselmap. Let op: hier staat per ongeluk een back-up van het webportaal.
De beheerder (b.koster) zou die weghalen. Zie webportaal-backup.zip.`,
          'curl -s http://portal.glazenhuis.nm.lab/robots.txt': `User-agent: *
Disallow: /beheer
Disallow: /backup
Disallow: /uploads`,
          'whatweb http://portal.glazenhuis.nm.lab': `http://portal.glazenhuis.nm.lab [200 OK] Country[RESERVED][ZZ], HTTPServer[nginx/1.24.0], nginx[1.24.0], PHP[8.3.2], X-Powered-By[PHP/8.3.2], Title[Glazenhuis Klantportaal], Cookies[PHPSESSID]`,
        },
      },
      questions: [
        { q: 'Welke vlag staat in het poortoverzicht van de nmap-scan?', answer: ['NM{poorten_in_kaart}'],
          hints: ['Draai nmap -sV 10.10.40.12 en lees de laatste regel.', 'De vlag staat onder de poortenlijst.'],
          explain: 'NM{poorten_in_kaart}: open staan 22 (SSH), 80 (HTTP) en 139/445 (SMB/Samba).' },
        { q: 'Welke SMB-share staat open voor anonieme (gast)toegang en bevat een vergeten back-up?', answer: ['transfer'],
          hints: ['Kijk bij smbclient -L naar de comment van de shares.', 'De comment noemt gasttoegang.'],
          wrong: { 'print$': 'print$ bevat printerdrivers, geen gasttoegang tot een back-up.', 'IPC$': 'IPC$ is de standaard IPC-dienst, geen bestandsshare.' },
          explain: 'De share "transfer" staat open voor gasten en bevat webportaal-backup.zip: een lek dat je in taak 3 gebruikt.' },
        { q: 'Welke drie paden verraadt robots.txt die je anders niet zomaar had gevonden?', answer: ['/beheer /backup /uploads', '/beheer, /backup, /uploads', 'beheer backup uploads'],
          hints: ['Draai de curl-opdracht naar robots.txt.', 'Elke Disallow-regel is een pad.'],
          explain: 'robots.txt noemt /beheer, /backup en /uploads. robots.txt verbergt niets; het wijst juist de weg.' },
      ],
    },
    {
      title: 'Taak 3 — De webzwakte en de inloggegevens',
      content: `
        <p>Je hebt twee sporen: een open gastenshare met <code>webportaal-backup.zip</code>, en de paden uit robots.txt.
        In de terminal pak je de back-up op en bekijk je de inhoud. Een back-up van broncode is goud: er staan vaak
        <strong>inloggegevens</strong>, databasewachtwoorden of API-sleutels in configuratiebestanden die niet online
        hadden mogen staan (ATT&amp;CK T1552.001, Credentials In Files).</p>
        <p>Typ in de terminal:</p>
        <ul>
          <li><code>get webportaal-backup.zip</code> (al voor je gedaan; het bestand staat in je map)</li>
          <li><code>unzip -l webportaal-backup.zip</code>: wat zit erin?</li>
          <li><code>cat portaal/config.php</code>: het configuratiebestand uit de back-up.</li>
          <li><code>cat portaal/README.md</code>: de ontwikkelaarsnotities.</li>
        </ul>
        <p>Vind je inloggegevens, denk dan aan <strong>hergebruik</strong>: een wachtwoord uit een webconfig blijkt vaak
        ook te werken voor SSH of een beheerdersaccount. In taak 4 gebruik je wat je hier vindt.</p>
        <div class="callout warn"><strong>Omgaan met gevoelige data:</strong> kom je echte persoonsgegevens tegen, dan
        kijk je niet verder dan nodig om de bevinding aan te tonen en je maakt geen kopie mee naar buiten (zie de rules of
        engagement).</div>
      `,
      lab: {
        type: 'terminal',
        user: 'pentest',
        host: 'kali',
        home: '/home/pentest',
        cwd: '/home/pentest/loot',
        motd: 'Operatie Glazen Huis · loot-map. De back-up uit de transfer-share is al opgehaald.',
        fs: {
          '/home/pentest/loot/webportaal-backup.zip': 'PK\u0003\u0004 (archief, gebruik unzip -l om de inhoud te zien)\n',
          '/home/pentest/loot/portaal/config.php': `<?php
// Glazenhuis Klantportaal - configuratie
// LET OP (b.koster): dit bestand hoort NIET in een publieke back-up
$DB_HOST = "127.0.0.1";
$DB_NAME = "portaal";
$DB_USER = "portaalweb";
$DB_PASS = "Gl@zenhuis-2026!";
// beheeraccount webportaal
$ADMIN_USER = "b.koster";
$ADMIN_PASS = "Gl@zenhuis-2026!";   // TODO: apart wachtwoord, nu hergebruikt voor de server-login
// controle-ID: NM{config_lekt}
`,
          '/home/pentest/loot/portaal/README.md': `# Glazenhuis Klantportaal

Interne notities:
- SSH naar de server gaat met hetzelfde account (b.koster) als het webbeheer.
- /beheer is afgeschermd met het ADMIN-account uit config.php.
- Uploads komen in /var/www/portaal/uploads (zie /uploads).
`,
          '/home/pentest/loot/portaal/index.php': '<?php require "config.php"; // klantportaal\n',
        },
        commands: {
          'unzip -l webportaal-backup.zip': `Archive:  webportaal-backup.zip
  Length      Date    Time    Name
---------  ---------- -----   ----
      412  2026-12-08 16:40   portaal/config.php
      318  2026-12-08 16:40   portaal/README.md
      142  2026-12-08 16:40   portaal/index.php
---------                     -------
      872                     3 files`,
          'unzip webportaal-backup.zip': `Archive:  webportaal-backup.zip
  inflating: portaal/config.php
  inflating: portaal/README.md
  inflating: portaal/index.php
(de bestanden staan nu in ./portaal/)`,
        },
      },
      questions: [
        { q: 'Welke vlag staat in het gelekte configuratiebestand uit de back-up?', answer: ['NM{config_lekt}'],
          hints: ['Pak de inhoud met unzip -l en lees config.php.', 'cat portaal/config.php'],
          explain: 'NM{config_lekt}: config.php stond in een publieke back-up en bevat databasegegevens én een beheerderswachtwoord.' },
        { q: 'Welk account en wachtwoord kun je hergebruiken voor de server-login (SSH)?', answer: ['b.koster / Gl@zenhuis-2026!', 'b.koster:Gl@zenhuis-2026!', 'b.koster Gl@zenhuis-2026!'],
          hints: ['Lees de README.md: welk account gebruikt dezelfde login voor SSH?', 'Het ADMIN_USER en ADMIN_PASS uit config.php; de README zegt dat SSH hetzelfde account gebruikt.'],
          explain: 'De README zegt dat SSH met hetzelfde account b.koster gaat, en config.php toont ADMIN_PASS = Gl@zenhuis-2026!, hergebruikt voor de server-login.' },
        { q: 'Welke ATT&CK-techniek hoort bij een wachtwoord dat in een configuratiebestand in een back-up staat? (ID)', answer: ['T1552.001', 't1552.001'],
          hints: ['Het valt onder Unsecured Credentials, T1552.', 'De subtechniek heet Credentials In Files.'],
          wrong: { 't1552': 'Dat is de hoofdtechniek; gevraagd is de subtechniek voor bestanden.', 't1078': 'Dat is Valid Accounts; dat gaat over het gebruiken van de login, niet het vinden in een bestand.' },
          explain: 'T1552.001 Credentials In Files: inloggegevens die onbeveiligd in een bestand staan.' },
      ],
    },
    {
      title: 'Taak 4 — De logische stap naar meer rechten',
      tryFirst: true,
      intro: `<p>Met het hergebruikte wachtwoord log je in als <code>b.koster</code> op de server. Je bent nu een gewone
        gebruiker. De vraag is dezelfde als in de room over Linux-privesc: hoe kom je hoger? Werk in de terminal de korte
        checklist af, vind de zwakke plek en leg vast waarom het een weg naar root is. Probeer het eerst zelf; de uitleg
        staat eronder.</p>`,
      content: `
        <p>Je hebt een shell als <code>b.koster</code>. Volg de checklist uit
        <a href="#/room/eh-linux-privesc">Linux: rechten verhogen</a>:</p>
        <ul>
          <li><code>id</code> en <code>sudo -l</code>: wie ben ik, wat mag ik via sudo?</li>
          <li><code>cat /etc/crontab</code>: wat draait er automatisch, en als wie?</li>
          <li><code>ls -l /opt/backup</code> en <code>cat /opt/backup/nightly.sh</code>: de rechten en inhoud van het
          geplande script.</li>
        </ul>
        <p>Je vindt een <strong>sudo-regel</strong> die je een back-upscript als root laat draaien, en dat script leest
        een pad dat jíj kunt beïnvloeden. Dat is de logische stap: niet een exploit, maar een misconfiguratie die een
        gewone gebruiker rootrechten geeft. In deze oefenomgeving hoef je niets echt uit te voeren; je herkent de zwakte
        en leest de rootvlag die achter die stap ligt. De fix voor de beheerder: geen sudo op een script dat invoer van de
        gebruiker vertrouwt, en het script en zijn invoerpaden alleen schrijfbaar voor root.</p>
        <div class="callout info"><strong>Eerlijk blijven:</strong> dit is een gesimuleerde stap (ADR-0004). De
        vaardigheid is de zwakte herkennen en uitleggen, niet een kant-en-klare escape plakken.</div>
      `,
      lab: {
        type: 'terminal',
        user: 'b.koster',
        host: 'gh-portal01',
        home: '/home/b.koster',
        cwd: '/home/b.koster',
        motd: 'gh-portal01 (fictief). Ingelogd als b.koster via SSH met het hergebruikte wachtwoord.',
        fs: {
          '/home/b.koster/welkom.txt': 'Welkom b.koster. Deze server draait het klantportaal.\n',
          '/opt/backup/nightly.sh': `#!/bin/bash
# Nachtelijke back-up van het portaal, draait als root via sudo
# De doelmap wordt uit een config gelezen die b.koster beheert:
SRC=$(cat /home/b.koster/.backup_target)
tar czf /var/backups/portaal-$(date +%F).tgz "$SRC"
# controle-ID (zichtbaar na de logische stap): NM{logische_laatste_stap}
`,
          '/home/b.koster/.backup_target': '/var/www/portaal\n',
          '/var/backups/leesmij.txt': 'Back-upmap. De nightly.sh draait als root.\n',
        },
        denied: ['/root'],
        modes: {
          '/opt/backup/nightly.sh': '-rwxr-xr-x',
          '/opt/backup': 'drwxr-xr-x',
          '/home/b.koster/.backup_target': '-rw-r--r--',
        },
        owners: {
          '/opt/backup/nightly.sh': 'root', '/opt/backup': 'root', '/var/backups': 'root',
        },
        commands: {
          'id': 'uid=1000(b.koster) gid=1000(b.koster) groups=1000(b.koster)',
          'sudo -l': `Matching Defaults entries for b.koster on gh-portal01:
    env_reset, mail_badpass

User b.koster may run the following commands on gh-portal01:
    (root) NOPASSWD: /opt/backup/nightly.sh`,
          'cat /etc/crontab': `# /etc/crontab
SHELL=/bin/sh
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin

# De nachtelijke back-up draait via sudo door de beheerder, niet via cron.
17 *    * * *   root    cd / && run-parts --report /etc/cron.hourly`,
          'ls -l /opt/backup': '-rwxr-xr-x 1 root root 284 dec  8 16:45 nightly.sh',
          'cat /opt/backup/nightly.sh': `#!/bin/bash
# Nachtelijke back-up van het portaal, draait als root via sudo
# De doelmap wordt uit een config gelezen die b.koster beheert:
SRC=$(cat /home/b.koster/.backup_target)
tar czf /var/backups/portaal-$(date +%F).tgz "$SRC"
# controle-ID (zichtbaar na de logische stap): NM{logische_laatste_stap}`,
          'ls -l /home/b.koster/.backup_target': '-rw-r--r-- 1 b.koster b.koster 15 dec  8 16:45 /home/b.koster/.backup_target',
        },
      },
      questions: [
        { q: 'Welke rootvlag ligt achter de logische escalatiestap?', answer: ['NM{logische_laatste_stap}'], encoded: true,
          hints: ['Draai sudo -l: welk script mag je als root draaien?', 'Lees /opt/backup/nightly.sh: welk bestand bepaalt wat er wordt ingepakt, en wie mag dat bestand aanpassen?', 'De vlag staat als controle-ID onderaan nightly.sh.'],
          explain: 'NM{logische_laatste_stap}: je mag nightly.sh als root draaien (sudo NOPASSWD), en dat script leest de doelmap uit .backup_target, een bestand dat jij bezit. Wie bepaalt wat root inpakt, bepaalt de uitkomst.' },
        { q: 'Waarom is de sudo-regel hier een weg naar root, terwijl het script zelf van root is en niet schrijfbaar?', options: [
            'Omdat het script te lang is',
            'Omdat het script als root een pad verwerkt dat uit een bestand komt dat b.koster bezit; de gebruiker beïnvloedt zo wat root doet',
            'Omdat sudo altijd root geeft',
            'Omdat tar niet veilig is'],
          answer: 1,
          wrong: { 0: 'De lengte doet niet ter zake.', 2: 'sudo geeft alleen de rechten die de regel toestaat; het gaat om wat die ene opdracht doet.', 3: 'tar is hier niet het probleem; de door de gebruiker beheerde invoer is het.' },
          why: 'Dit is dezelfde rode draad als bij cron en services: een hoogbevoorrecht proces dat invoer vertrouwt die een gewone gebruiker controleert.',
          explain: 'Het script draait als root en leest zijn doel uit .backup_target, dat b.koster bezit. De gebruiker stuurt zo wat root verwerkt. Fix: geen sudo op zo\'n script, of de invoer vastzetten en alleen door root laten beheren.' },
        { q: 'Wat is de beste fix voor de beheerder?', options: [
            'Het script hernoemen',
            'De sudo-regel weghalen of beperken, en het doelpad vastleggen in een bestand dat alleen root kan aanpassen',
            'b.koster een sterker wachtwoord geven',
            'De back-up uitschakelen'],
          answer: 1,
          wrong: { 0: 'Een andere naam verandert de zwakte niet.', 2: 'Een sterker wachtwoord lost de sudo-misconfiguratie niet op.', 3: 'De back-up afschaffen is geen oplossing voor het rechtenprobleem.' },
          explain: 'Haal de sudo-regel weg of beperk hem, en laat het script alleen invoer verwerken die root zelf beheert.' },
      ],
    },
    {
      title: 'Taak 5 — Bevindingen wegen met CVSS',
      content: `
        <p>Je hebt een keten: een open gastenshare → een gelekte back-up met een hergebruikt wachtwoord → inloggen als
        gebruiker → een sudo-misconfiguratie naar root. Nu weeg je de belangrijkste bevinding, zodat de opdrachtgever weet
        hoe dringend die is. Gebruik CVSS v3.1 (zie <a href="#/room/kwetsbaarheden-cvss">Kwetsbaarheden en CVSS</a>).</p>
        <p>Weeg de <strong>gelekte back-up met inloggegevens op de open SMB-share</strong>. Redeneer per metriek:</p>
        <ul>
          <li><strong>Attack Vector (AV):</strong> over het netwerk bereikbaar → Network.</li>
          <li><strong>Attack Complexity (AC):</strong> geen bijzondere voorwaarden → Low.</li>
          <li><strong>Privileges Required (PR):</strong> gasttoegang, geen account nodig → None.</li>
          <li><strong>User Interaction (UI):</strong> geen → None.</li>
          <li><strong>Scope (S):</strong> ongewijzigd → Unchanged.</li>
          <li><strong>Confidentiality (C):</strong> volledige inloggegevens en broncode lekken → High.</li>
          <li><strong>Integrity (I):</strong> op zichzelf wijzigt het lezen niets → None.</li>
          <li><strong>Availability (A):</strong> geen → None.</li>
        </ul>
        <p>Voer de vector in de calculator in en lees de score. Bedenk daarna: in de praktijk is deze bevinding nog
        ernstiger dan de losse score zegt, omdat het hergebruikte wachtwoord de hele keten tot root opent. Dat is de
        <em>context</em> die je in je rapport beschrijft naast de kale CVSS-score.</p>
      `,
      lab: { type: 'cvss', vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N' },
      questions: [
        { q: 'Welke CVSS-basisscore (v3.1) hoort bij AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N?', answer: ['7.5'],
          hints: ['Vul de vector in de calculator in.', 'Alleen vertrouwelijkheid is High; integriteit en beschikbaarheid zijn None.'],
          wrong: { '9.8': 'Dat zou gelden bij volledige impact op alle drie (C:H/I:H/A:H).', '10.0': 'Dat vereist Scope Changed en maximale impact.' },
          explain: 'Alleen C:H met PR:N en AV:N geeft 7.5 (High): een onbevoegde kan op afstand de gegevens lezen, maar wijzigt of verstoort niets.' },
        { q: 'Waarom beschrijf je naast de CVSS-score ook de context in je rapport?', options: [
            'Om het rapport langer te maken',
            'Omdat de kale score het kettingeffect mist: het gelekte, hergebruikte wachtwoord opent de hele weg tot root',
            'Omdat CVSS verplicht is bij wet',
            'Omdat de opdrachtgever geen cijfers begrijpt'],
          answer: 1,
          wrong: { 0: 'Lengte is geen doel; relevantie wel.', 2: 'CVSS is een standaard, geen wettelijke verplichting.', 3: 'De context is er juist om de cijfers te duiden, niet omdat cijfers onbegrijpelijk zijn.' },
          why: 'Twee bevindingen met dezelfde CVSS-score kunnen in de praktijk heel verschillend wegen. De keten en de bedrijfscontext maken het verschil.',
          explain: 'CVSS weegt één kwetsbaarheid los; de context laat zien dat deze bevinding de aanzet is tot volledige overname. Dat verhoogt de prioriteit.' },
      ],
    },
    {
      title: 'Taak 6 — Het rapport en de aanvalsketen',
      content: `
        <p>De test is klaar; nu het rapport. Het belangrijkste onderdeel voor de opdrachtgever is de
        <strong>managementsamenvatting</strong>: de conclusie bovenaan, in begrijpelijke taal, volgens BLUF (Bottom Line
        Up Front). De directie wil weten <em>wat</em> er aan de hand is en <em>hoe dringend</em>, niet welke tools je in
        welke volgorde draaide.</p>
        <p>Je bevindingen samengevat:</p>
        <table>
          <thead><tr><th>Bevinding</th><th>Ernst</th><th>Advies</th></tr></thead>
          <tbody>
            <tr><td>Open SMB-gastenshare met back-up van broncode</td><td>Hoog</td><td>Gasttoegang uit, back-up verwijderen</td></tr>
            <tr><td>Inloggegevens in config.php, wachtwoord hergebruikt</td><td>Kritiek</td><td>Wachtwoorden wijzigen, uniek per dienst, geheimen uit back-ups</td></tr>
            <tr><td>Sudo-misconfiguratie naar root</td><td>Hoog</td><td>Sudo-regel beperken, invoer vastzetten</td></tr>
          </tbody>
        </table>
        <p>Kies hieronder de managementsamenvatting die klopt, en combineer in de boss-vraag twee technieken tot de
        aanvalsketen. Denk terug aan taak 2 tot en met 4: welke twee losse zwaktes gaven samen volledige overname?</p>
        <p>Rond daarna af met <a href="#/room/pentest-methodiek-rapportage">Pentest-methodiek en rapportage</a> voor de
        volledige rapportopbouw.</p>
      `,
      questions: [
        { q: 'Welke managementsamenvatting is juist (BLUF, voor de directie)?', options: [
            'Glazenhuis Logistiek is op afstand volledig over te nemen: een onbeveiligde bestandsshare lekte inloggegevens die elders hergebruikt bleken, waarna beheerderstoegang tot de portaalserver mogelijk was. Herstel heeft hoge prioriteit; de drie hoofdbevindingen en adviezen staan hieronder.',
            'We draaiden nmap, daarna smbclient, toen unzip, en vervolgens sudo -l; alle uitvoer staat in de bijlage.',
            'Het netwerk is onveilig. Zie de 40 pagina\'s scanuitvoer.',
            'Alles is in orde, geen bijzonderheden gevonden.'],
          answer: 0,
          wrong: { 1: 'Dat is je werkvolgorde, niet de boodschap; de directie wil de conclusie.', 2: 'Ruwe uitvoer en een kreet zijn geen samenvatting.', 3: 'Dat is onjuist: er zijn kritieke bevindingen.' },
          explain: 'BLUF: conclusie en urgentie eerst, in begrijpelijke taal, met een verwijzing naar de onderbouwing. De techniek hoort bij de bevindingen zelf.' },
        { q: 'Je presenteert de bevinding "sudo-misconfiguratie naar root". Wat hoort in een goede bevinding?', options: [
            'Alleen de CVSS-score',
            'Risico, bewijs (wat je zag) en een concreet, uitvoerbaar advies',
            'Alleen de naam van de kwetsbaarheid',
            'Een verwijt aan de beheerder'],
          answer: 1,
          wrong: { 0: 'Een score zonder uitleg en advies is onbruikbaar.', 2: 'Alleen een naam helpt de beheerder niet verder.', 3: 'Een rapport is zakelijk en zonder schuldvraag.' },
          explain: 'Elke bevinding: wat is het risico, wat is het bewijs, en wat moet de beheerder precies doen.' },
        { q: 'Boss: welke twee zwaktes vormen samen de aanvalsketen van buitenstaander tot root, en wat is de gedeelde onderliggende oorzaak?', boss: true,
          answer: ['open share en hergebruikt wachtwoord', 'open smb-share en wachtwoordhergebruik', 'de gelekte back-up en het hergebruikte wachtwoord', 'open gastenshare met de gelekte back-up en het hergebruikte wachtwoord'],
          hints: ['Zonder welke eerste zwakte had je de inloggegevens nooit gezien? (taak 2 en 3)', 'Waarom werkte datzelfde wachtwoord ook voor de server-login? (taak 3)', 'De ene zwakte lekt het geheim, de andere laat het geheim op meerdere plekken werken.'],
          wrong: { 'sudo en cron': 'De sudo-misconfiguratie is de laatste stap, maar je kwam er pas door de gelekte share en het hergebruikte wachtwoord.', 'kerberoasting': 'Dat is een AD-techniek; die kwam in deze Linux-keten niet voor.' },
          why: 'Een aanvalsketen laat zien dat kleine, losse fouten samen catastrofaal zijn. De gedeelde oorzaak aanwijzen (hier: slecht geheimenbeheer) geeft de opdrachtgever één maatregel die meerdere schakels tegelijk breekt.',
          explain: 'De open SMB-gastenshare lekte de back-up met inloggegevens, en datzelfde wachtwoord was hergebruikt voor de server-login. Samen brengen ze een buitenstaander tot een shell; daarna deed een sudo-misconfiguratie de rest. De gedeelde oorzaak is slecht beheer van geheimen: wachtwoorden in back-ups én hergebruik tussen diensten.' },
      ],
    },
  ],
  terms: [
    { term: 'Scope', def: 'De vooraf vastgelegde grens van de opdracht: welke systemen, subnetten en domeinen je wel en niet mag raken.' },
    { term: 'Uitsluiting', def: 'Een adres of systeem dat expliciet buiten de scope valt, ook al ligt het in het toegestane bereik (hier 10.10.40.1).' },
    { term: 'Enumeratie', def: 'Methodisch het aanvalsoppervlak in kaart brengen: open poorten, diensten, versies, shares en configuraties.' },
    { term: 'SMB-share', def: 'Een gedeelde map over het SMB/Samba-protocol; een share met gasttoegang kan onbedoeld bestanden lekken.' },
    { term: 'robots.txt', def: 'Bestand dat zoekmachines paden ontraadt; voor een tester juist een lijst van interessante, soms verborgen paden.' },
    { term: 'Credentials In Files', def: 'Inloggegevens die onbeveiligd in een bestand staan, zoals een wachtwoord in config.php. ATT&CK T1552.001.' },
    { term: 'Wachtwoordhergebruik', def: 'Hetzelfde wachtwoord voor meerdere diensten of accounts; één lek opent dan meerdere deuren.' },
    { term: 'Sudo-misconfiguratie', def: 'Een sudo-regel die een gewone gebruiker een opdracht als root laat draaien die invoer van die gebruiker vertrouwt, en zo rechten verhoogt.' },
    { term: 'CVSS', def: 'Common Vulnerability Scoring System: standaard om de ernst van een kwetsbaarheid te scoren (0.0-10.0) via een vector van metrieken.' },
    { term: 'BLUF', def: 'Bottom Line Up Front: de conclusie en urgentie bovenaan het rapport, in begrijpelijke taal.' },
    { term: 'Aanvalsketen', def: 'De opeenvolging van losse zwaktes die samen tot volledige overname leiden; één schakel breken stopt de keten.' },
    { term: 'Rules of engagement', def: 'De spelregels van de uitvoering: tijdvenster, toegestane technieken, contactpersonen, omgaan met gevoelige data en de noodstop.' },
  ],
  resources: [
    { title: 'PTES — The Penetration Testing Execution Standard', url: 'https://www.pentest-standard.org/' },
    { title: 'MITRE ATT&CK: Unsecured Credentials — Credentials In Files (T1552.001)', url: 'https://attack.mitre.org/techniques/T1552/001/' },
    { title: 'FIRST: CVSS v3.1-specificatie', url: 'https://www.first.org/cvss/v3-1/specification-document' },
    { title: 'HackTricks: Pentesting Methodology', url: 'https://book.hacktricks.wiki/en/generic-methodologies-and-resources/pentesting-methodology.html' },
  ],
  check: [
    { q: 'Een adres ligt in het scope-subnet maar staat op de uitsluitingslijst. Mag je het testen?', options: ['Ja, want het ligt in het subnet', 'Nee, een uitsluiting is bindend; je meldt hooguit een waarneming en overlegt', 'Alleen \'s nachts', 'Alleen de homepage'], answer: 1, explain: 'Een uitsluiting gaat boven de subnetregel; buiten scope betekent niet aanraken.' },
    { q: 'Je vindt een open SMB-share met gasttoegang en een broncode-back-up. Wat is het grootste risico?', options: ['Trage downloads', 'Inloggegevens en configuratie die lekken en elders hergebruikt kunnen zijn', 'Niets, het is maar een back-up', 'De share is niet relevant'], answer: 1, explain: 'Broncode-back-ups bevatten vaak wachtwoorden; hergebruik maakt het een keten.' },
    { q: 'Waarom is wachtwoordhergebruik zo gevaarlijk in een aanvalsketen?', options: ['Omdat het trager is', 'Omdat één gelekt wachtwoord dan meerdere diensten en accounts tegelijk opent', 'Omdat het tegen de wet is', 'Omdat het alleen op Windows werkt'], answer: 1, explain: 'Eén lek plus hergebruik geeft toegang tot meerdere systemen; dat verbindt de schakels.' },
    { q: 'Wat hoort bovenaan een pentestrapport voor de directie?', options: ['De ruwe scanuitvoer', 'Een managementsamenvatting volgens BLUF: conclusie en urgentie eerst', 'De lijst gebruikte tools', 'De facturen'], answer: 1, explain: 'BLUF geeft beslissers meteen de boodschap; de techniek staat bij de bevindingen.' },
  ],
});
