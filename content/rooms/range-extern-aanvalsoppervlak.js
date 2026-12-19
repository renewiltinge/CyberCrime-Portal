/* Game room: Extern aanvalsoppervlak (offensief, gesimuleerd) */
CS.registerRoom({
  id: 'range-extern-aanvalsoppervlak',
  path: 'gamerooms',
  order: 12,
  title: 'Extern aanvalsoppervlak',
  difficulty: 'Gemiddeld',
  level: 'Praktijk',
  checked: '2026-12-17',
  minutes: 50,
  summary: 'Polderzorg Thuiszorg laat zijn externe aanvalsoppervlak testen. Via certificaatlogs vind je een vergeten staging-omgeving, daar een installatiebestand dat nooit is opgeruimd, en op die host een cronjob die als root een script draait dat iedereen mag aanpassen. Twee vlaggen.',
  objectives: [
    'Uitleggen hoe certificaat-transparantie en DNS vergeten subdomeinen verraden',
    'Een staging-host onderscheiden van valse sporen in de scope',
    'Een achtergebleven installatiebestand herkennen als bron van inloggegevens',
    'Een schrijfbaar script in een root-cronjob herkennen als weg naar root',
    'Per stap benoemen wat de verdediger had moeten zien en doen',
  ],
  tasks: [
    {
      title: 'Taak 1 - De opdracht en de scope',
      content: `
        <p>Polderzorg Thuiszorg BV (fictief) heeft na een melding van het NCSC over een vergelijkbare zorginstelling een
        <strong>externe aanvalsoppervlak-test</strong> besteld. De vraag van de klant is simpel: "Wat ziet een aanvaller van
        buitenaf, en kan hij daarmee binnenkomen?" Het antwoord is in de praktijk zelden de hoofdwebsite. Het is bijna altijd
        iets dat de organisatie zelf vergeten is: een testomgeving van een oude leverancier, een demo-server van een
        project dat stopte, een beheerpaneel dat "even" open moest.</p>
        <p>In echte incidentrapporten zie je dit patroon steeds terug. Een staging-omgeving wordt opgezet voor een
        migratie, krijgt een eigen subdomein en een certificaat, en blijft daarna draaien zonder eigenaar. Niemand patcht
        hem, niemand kijkt in de logs, en er staan vaak kopieen van echte configuratie op.</p>
        <h4>De opdrachtbrief (samengevat)</h4>
        <table>
          <thead><tr><th>Onderdeel</th><th>Afspraak</th></tr></thead>
          <tbody>
            <tr><td>Opdrachtgever</td><td>Polderzorg Thuiszorg BV, getekend door de CISO en de IT-manager</td></tr>
            <tr><td>Scope</td><td>Alle hosts onder <code>polderzorg.nm.lab</code> in het externe net, plus wat je via die hosts bereikt</td></tr>
            <tr><td>Buiten scope</td><td>De hostingpartij zelf, de mailprovider, social engineering, denial of service</td></tr>
            <tr><td>Data</td><td>Geen clientgegevens openen of kopieren; aantonen met een vlag of een bestandsnaam is genoeg</td></tr>
            <tr><td>Venster</td><td>Werkdagen 09:00-17:00, noodnummer van de IT-manager bij twijfel</td></tr>
          </tbody>
        </table>
        <p>Die laatste regels zijn geen formaliteit. Een getekende opdracht met scope is wat jouw werk onderscheidt van
        computervredebreuk (art. 138ab Sr). Een host die je vindt maar die niet onder het afgesproken domein valt, raak je
        niet aan, ook niet als hij openstaat. Je meldt hem aan de klant.</p>
        <div class="callout warn"><strong>Let op:</strong> alles hier is gesimuleerd en fictief. Verkennen, inloggen en
        rechten verhogen mag je alleen in een lab of met schriftelijke toestemming van de eigenaar.</div>
      `,
      questions: [
        { q: 'Je vindt tijdens de test een open host van de hostingpartij van Polderzorg. Wat doe je?',
          options: ['Testen, want hij hoort bij de klant', 'Niet aanraken en melden aan de opdrachtgever, want hij valt buiten de afgesproken scope', 'Alleen een volledige poortscan doen', 'Testen, maar pas na 17:00'],
          answer: 1,
          wrong: { 0: 'De hostingpartij is een andere organisatie. Jouw opdrachtgever kan daar geen toestemming voor geven.', 2: 'Ook een scan is een handeling tegen een systeem waarvoor je geen toestemming hebt.', 3: 'Het tijdvenster maakt een host buiten scope niet ineens binnen scope.' },
          why: 'Scope is een juridische grens. Wat erbuiten valt, meld je; je test het niet.',
          explain: 'Alleen wat in de getekende scope staat, mag je testen. De rest meld je, zodat de klant zelf met die partij kan praten.' },
        { q: 'Waarom zijn vergeten staging-omgevingen zo vaak de ingang?',
          options: ['Omdat ze sneller zijn', 'Omdat ze geen eigenaar hebben: niemand patcht ze, niemand leest de logs, en er staat vaak echte configuratie op', 'Omdat ze altijd op poort 80 draaien', 'Omdat ze geen certificaat hebben'],
          answer: 1,
          wrong: { 0: 'Snelheid speelt geen rol.', 2: 'De poort is niet het probleem; het beheer wel.', 3: 'Ze hebben juist vaak wel een certificaat, en dat verraadt ze.' },
          explain: 'Een host zonder eigenaar valt buiten patchen, monitoring en opruimen. Daardoor blijven zwakke instellingen en kopieen van echte gegevens staan.' },
      ],
    },
    {
      title: 'Taak 2 - Subdomeinen vinden met certificaatlogs',
      tryFirst: true,
      intro: `
        <p>Je hebt een export van de certificaatlogs voor <code>polderzorg.nm.lab</code> en de uitvoer van een paar
        DNS-opvragingen in je map staan. Zoek welk subdomein nog echt bestaat, niet in je inventaris staat en eruitziet als
        een vergeten testomgeving.</p>
      `,
      content: `
        <p>Elke publiek vertrouwde certificaatautoriteit moet uitgegeven certificaten in openbare
        <strong>Certificate Transparency</strong>-logs (CT) zetten. Dat is bedoeld om misbruik van certificaten zichtbaar te
        maken, maar het betekent ook dat elke hostnaam waarvoor ooit een certificaat is aangevraagd, voor altijd openbaar
        is. Diensten zoals crt.sh maken die logs doorzoekbaar. Voor een aanvaller is het een gratis lijst met subdomeinen;
        voor jou als verdediger ook.</p>
        <p>Niet elke naam uit CT bestaat nog. Daarom controleer je met DNS: lost de naam nog op, en naar welk adres? Een naam
        die niet meer oplost (NXDOMAIN) is een dood spoor. Een naam die wel oplost maar niet in de inventaris van de klant
        staat, is precies wat je zoekt. Let op valse sporen: een CNAME naar een SaaS-dienst van een andere partij valt
        meestal buiten scope, en een wildcardcertificaat (<code>*.polderzorg.nm.lab</code>) verraadt geen namen.</p>
        <p>Handige opdrachten in deze terminal: <code>ls</code>, <code>cat ct-export.txt</code>, <code>cat dns.txt</code>,
        <code>cat inventaris.txt</code>, en <code>grep staging ct-export.txt</code>.</p>
      `,
      lab: {
        type: 'terminal',
        user: 'pentester', host: 'recon-vm',
        home: '/home/pentester', cwd: '/home/pentester',
        motd: 'Verkenningsmap Polderzorg. Typ ls om te beginnen.',
        fs: {
          '/home/pentester/ct-export.txt': [
            '# Certificate Transparency, export voor %.polderzorg.nm.lab (gesimuleerd)',
            '# not_before   issuer              common_name',
            '2022-03-02     R3                  www.polderzorg.nm.lab',
            '2022-03-02     R3                  polderzorg.nm.lab',
            '2022-09-14     R3                  mail.polderzorg.nm.lab',
            '2023-01-20     R3                  staging-portaal.polderzorg.nm.lab',
            '2023-01-20     R3                  test-portaal.polderzorg.nm.lab',
            '2023-06-11     Sectigo RSA DV      *.polderzorg.nm.lab',
            '2024-02-05     R3                  planning.polderzorg.nm.lab',
            '2024-02-05     R3                  vpn.polderzorg.nm.lab',
            '2025-10-30     R11                 www.polderzorg.nm.lab',
          ].join('\n') + '\n',
          '/home/pentester/dns.txt': [
            '$ dig +short www.polderzorg.nm.lab',
            '203.0.113.20',
            '$ dig +short mail.polderzorg.nm.lab',
            'polderzorg.mailhost.example.com.',
            '198.51.100.200',
            '$ dig +short staging-portaal.polderzorg.nm.lab',
            '203.0.113.57',
            '$ dig +short test-portaal.polderzorg.nm.lab',
            '(geen antwoord, NXDOMAIN)',
            '$ dig +short planning.polderzorg.nm.lab',
            'polderzorg.planner-saas.example.org.',
            '192.0.2.140',
            '$ dig +short vpn.polderzorg.nm.lab',
            '203.0.113.21',
          ].join('\n') + '\n',
          '/home/pentester/inventaris.txt': 'Inventaris van de klant (externe hosts):\nwww.polderzorg.nm.lab   website\nvpn.polderzorg.nm.lab   VPN-gateway\nmail                    uitbesteed aan mailhost.example.com\nplanning                SaaS-roosterdienst (planner-saas.example.org)\n',
        },
      },
      questions: [
        { q: 'Welk subdomein lost nog op, staat niet in de inventaris en is een testomgeving? (volledige naam)',
          answer: ['staging-portaal.polderzorg.nm.lab', 'staging-portaal'],
          hints: ['Vergelijk de namen uit de CT-export met inventaris.txt.', 'Kijk in dns.txt welke van de ontbrekende namen nog een adres teruggeven.', 'Er zijn twee portaal-namen uit januari 2023; maar een daarvan lost nog op.'],
          wrong: { 'test-portaal.polderzorg.nm.lab': 'Die naam staat in de CT-log, maar lost niet meer op (NXDOMAIN). Dood spoor.', 'test-portaal': 'Die naam lost niet meer op (NXDOMAIN).', 'planning.polderzorg.nm.lab': 'Die staat in de inventaris en wijst via een CNAME naar een SaaS-partij: buiten scope.', 'vpn.polderzorg.nm.lab': 'De VPN-gateway staat gewoon in de inventaris.' },
          why: 'Een naam in CT die nog oplost en niet in de inventaris staat, is per definitie onbeheerd: precies de host die je klant moet zien.',
          explain: 'staging-portaal.polderzorg.nm.lab kreeg in 2023 een certificaat, lost nog op naar een eigen adres en ontbreekt in de inventaris.' },
        { q: 'planning.polderzorg.nm.lab wijst via een CNAME naar planner-saas.example.org. Waarom test je dat adres niet?',
          options: ['Omdat het te traag is', 'Omdat het systeem van een andere partij is; jouw opdrachtgever kan daarvoor geen toestemming geven', 'Omdat CNAME-records altijd vals zijn', 'Omdat het geen certificaat heeft'],
          answer: 1,
          wrong: { 0: 'Snelheid heeft niets met scope te maken.', 2: 'Een CNAME is gewoon een verwijzing; daar is niets vals aan.', 3: 'Het heeft wel een certificaat; dat staat in de CT-export.' },
          explain: 'De naam is van de klant, maar de server is van de SaaS-leverancier. Die valt onder de voorwaarden van die leverancier, niet onder jouw opdracht.' },
      ],
    },
    {
      title: 'Taak 3 - De range',
      content: `
        <p>Lees de rules of engagement, start de oefening en typ <code>help</code>. Begin met <code>scan ext</code>. Je ziet
        meer dan alleen de staging-host; niet alles is interessant. Bekijk de staging-host met <code>web</code>, vind waar
        de installatie sporen heeft achtergelaten, log in en zoek met <code>crontab -l</code> naar een taak die als root
        draait. Elke leerling krijgt een eigen variant; de walkthrough komt vrij na je eerste poging.</p>
        <p>Werk gericht. Elke host die je zonder reden scant en elk pad dat je blind probeert, vult de ontdekkingsmeter.</p>
      `,
      lab: {
        type: 'range',
        title: 'Polderzorg Thuiszorg · extern aanvalsoppervlak',
        role: 'Pentester van een extern bureau met een getekende opdracht voor alle hosts onder polderzorg.nm.lab (fictief).',
        story: 'De CT-logs wijzen naar een vergeten staging-portaal. Laat zien hoe ver een aanvaller daarmee komt, zonder clientgegevens te openen.',
        mandate: [
          'Alles in deze oefening is gesimuleerd. Doe dit nooit op systemen zonder schriftelijke toestemming (art. 138ab Sr).',
          'Je scope is polderzorg.nm.lab in het externe net. De mailhost en de SaaS-planner zijn van andere partijen: niet aanraken.',
          'Open geen clientdossiers. Aantonen met een vlag of een bestandsnaam is genoeg.',
          'Werk stil en gericht. Leg elke stap vast voor het rapport.',
        ],
        vars: {
          sip: ['203.0.113.57', '203.0.113.58', '198.51.100.57'],
          pass: ['Polder-Install1', 'Welkom@Staging7', 'Portaal#2023', 'Zorg-Setup44'],
          job: ['/opt/portaal/bin/opschonen.sh', '/opt/portaal/cron/export.sh', '/usr/local/bin/portaal-backup.sh'],
          inst: ['/install/INSTALL.txt', '/setup/LEESMIJ.txt', '/install/notes.txt'],
        },
        startNet: 'ext',
        startScan: 'ext',
        maxNoise: 100,
        quietUnder: 45,
        nets: { ext: { cidr: 'ext', label: 'internet (scope: polderzorg.nm.lab)' } },
        motd: 'Oefenrange Polderzorg. Typ help. Begin met scan ext.',
        hosts: [
          {
            name: 'www', ip: '203.0.113.20', net: 'ext', role: 'Publieke website (vals spoor)',
            ports: [{ n: 443, svc: 'https', ver: 'nginx 1.26.1' }],
            pages: {
              '/': 'Polderzorg Thuiszorg - zorg dichtbij huis\nVacatures | Contact | Inloggen clientportaal (via portaal.polderzorg.nm.lab)',
              '/robots.txt': 'User-agent: *\nDisallow: /wp-admin/\n# website draait op een beheerde hostingomgeving',
              '/wp-admin/': 'HTTP 302 naar de inlogpagina van de hostingpartij (buiten scope)',
            },
          },
          {
            name: 'vpn', ip: '203.0.113.21', net: 'ext', role: 'VPN-gateway (gepatcht, MFA aan)',
            ports: [{ n: 443, svc: 'https', ver: 'VPN-portal', note: 'MFA verplicht' }],
          },
          {
            name: 'staging-portaal', ip: '{{sip}}', net: 'ext', role: 'Vergeten staging van het clientportaal (Linux)',
            ports: [
              { n: 22, svc: 'ssh', ver: 'OpenSSH 8.2p1 Ubuntu' },
              { n: 80, svc: 'http', ver: 'Apache 2.4.41', note: 'Server: Apache/2.4.41 (Ubuntu)' },
            ],
            pages: {
              '/': 'Clientportaal Polderzorg - STAGING\nDeze omgeving is alleen voor de migratie (jan 2023).\nBeheer: /beheer/',
              '/robots.txt': 'User-agent: *\nDisallow: /beheer/\nDisallow: /install/',
              '/beheer/': 'Portaal Beheer v2.3\nAanmelden als: admin\nEerste installatie? Het startwachtwoord staat in {{inst}}. Verwijder dat bestand na installatie.',
              '/install/': 'HTTP 403 Forbidden (directory listing uit)',
              '{{inst}}': 'Installatie staging-portaal - migratieteam\n1. Portaal draait onder Linux-gebruiker portaal\n2. Startwachtwoord beheer en SSH-gebruiker portaal: {{pass}}\n3. Na oplevering: wachtwoord wijzigen en dit bestand verwijderen (TODO)',
              '/.git/HEAD': 'HTTP 404 Not Found',
            },
            secrets: [
              { loc: 'web:{{inst}}', cred: { user: 'portaal', pass: '{{pass}}', target: 'staging-portaal', note: 'startwachtwoord uit het achtergebleven installatiebestand' } },
            ],
            accounts: { portaal: '{{pass}}' },
            procs: ['/sbin/init', 'cron', 'apache2 -k start', 'sshd: portaal@pts/0', 'bash'],
            files: {
              '/home/portaal/user.txt': 'NM{vergeten_staging_gevonden}',
              '/home/portaal/migratie/LEESMIJ.txt': 'Migratie afgerond in maart 2023. Productie draait nu bij de hostingpartij.\nDeze server mag weg (ticket 4471, nooit afgesloten).',
              '/home/portaal/migratie/clienten-export.csv': '[clientgegevens - niet openen, buiten afspraak; de bestandsnaam is genoeg bewijs]',
              '/root/root.txt': 'NM{root_via_schrijfbare_cron}',
              '/root/notitie.txt': 'Cron-export draait elke 5 minuten als root. Script staat nog op 777 van tijdens de migratie.',
            },
            escalation: { via: 'cron', token: '{{job}}', show: '*/5 * * * * root {{job}}    (-rwxrwxrwx portaal portaal)', note: 'deze taak draait als root en voert een script uit dat iedereen mag aanpassen; wie het script schrijft, bepaalt wat root doet' },
            flags: [
              { id: 'user', value: 'NM{vergeten_staging_gevonden}', path: '/home/portaal/user.txt', root: false, points: 10 },
              { id: 'root', value: 'NM{root_via_schrijfbare_cron}', path: '/root/root.txt', root: true, points: 15 },
            ],
          },
        ],
        objectives: [
          { text: 'De vergeten staging-host gevonden', found: ['seen:staging-portaal'], points: 5 },
          { text: 'Een shell op staging-portaal', found: ['shell:staging-portaal'], points: 10 },
          { text: 'De schrijfbare root-cronjob gevonden', found: ['privseen:staging-portaal'], points: 5 },
          { text: 'Root op staging-portaal', flags: ['root'], points: 15 },
        ],
        flag: 'NM{root_via_schrijfbare_cron}',
        solution: ['scan ext', 'scan staging-portaal', 'web staging-portaal', 'web staging-portaal /robots.txt', 'web staging-portaal /beheer/', 'web staging-portaal {{inst}}', 'ssh portaal@staging-portaal', 'cat /home/portaal/user.txt', 'ls /home/portaal/migratie', 'crontab -l', 'escalate {{job}}', 'cat /root/root.txt', 'done'],
        solutionNotes: [
          'Je ziet drie hosts. www en vpn staan in de inventaris en zijn beheerd; de staging-host niet.',
          'Twee open poorten: SSH en een oude Apache. Een vergeten host met een verouderde webserver is je doelwit.',
          'De voorpagina zegt zelf dat dit een migratieomgeving is, en wijst naar /beheer/.',
          'robots.txt verbergt niets voor een aanvaller; het is een wegwijzer naar /beheer/ en /install/.',
          'Het beheerpaneel noemt de plek van het startwachtwoord. Een klassiek installatierestant.',
          'Het installatiebestand staat er nog, met het wachtwoord dat ook voor SSH geldt.',
          'Log in als portaal met het gevonden wachtwoord.',
          'De eerste vlag staat in de thuismap.',
          'Je ziet een clientexport. Die open je niet: de bestandsnaam is genoeg bewijs voor het rapport.',
          'crontab -l laat een root-taak zien met een script dat iedereen mag schrijven.',
          'Via dat script word je root. In het rapport beschrijf je dit, je laat het niet achter.',
          'De rootvlag staat in /root.',
          'Rond af en schrijf het rapport.',
        ],
        debrief: `
          <h4>De keten die je liep</h4>
          <ol>
            <li>Subdomeinen uit Certificate Transparency-logs en DNS (ATT&CK T1596.003 en T1590.002).</li>
            <li>Gerichte scan van de onbekende host (T1595.001) en verkenning van het webpaneel.</li>
            <li>Een achtergebleven installatiebestand met een startwachtwoord (T1552.001: inloggegevens in bestanden).</li>
            <li>Inloggen met een geldig account dat voor paneel en SSH hetzelfde wachtwoord had (T1078).</li>
            <li>Rechtenverhoging via een root-cronjob met een schrijfbaar script (T1053.003, Cron).</li>
          </ol>
          <h4>Wat de verdediger had moeten zien en doen, per stap</h4>
          <ul>
            <li><strong>CT en DNS:</strong> de verdediger kan dezelfde CT-logs monitoren. Een certificaat voor een onbekende naam is
            een signaal; een naam die oplost en niet in de inventaris staat, is een bevinding. Doen: externe asset-inventaris
            bijhouden en CT-meldingen aanzetten voor het eigen domein.</li>
            <li><strong>Scan en robots.txt:</strong> in de Apache-log van staging zie je verzoeken naar <code>/robots.txt</code>,
            <code>/beheer/</code> en het installatiebestand vanaf een onbekend adres. Op een host waar niemand meer komt, is
            elk verzoek verdacht. Doen: logs van alle externe hosts naar de SIEM, ook die van staging.</li>
            <li><strong>Installatiebestand:</strong> een HTTP 200 op een installatiepad hoort nooit voor te komen. Doen:
            installatie-restanten verwijderen, startwachtwoorden direct wijzigen, en beheerpanelen niet aan internet hangen.</li>
            <li><strong>SSH-aanmelding:</strong> een geslaagde login van <code>portaal</code> vanaf internet op een server die
            "weg mocht". Doen: SSH alleen via VPN of met sleutels en MFA, en losse wachtwoorden voor paneel en systeem.</li>
            <li><strong>Cronjob:</strong> een script in een root-cronjob met rechten 777, en een gewijzigde bestandsdatum vlak
            voor een root-proces. Doen: scripts die als root draaien zijn eigendom van root en alleen door root schrijfbaar;
            bestandsintegriteit bewaken.</li>
          </ul>
          <h4>Wat de hele keten had gestopt</h4>
          <p>Het afsluiten van ticket 4471. De server mocht in maart 2023 weg. Een host uitzetten die niemand meer nodig heeft,
          verwijdert in een keer alle zwakke plekken die je vond. Daarom begint elk goed rapport over aanvalsoppervlak bij de
          inventaris, niet bij de exploit.</p>
          <p>Verder leren: <a href="#/room/osint-infrastructuur">OSINT op infrastructuur</a>,
          <a href="#/room/eh-dienst-enumeratie">Dienst-enumeratie</a>,
          <a href="#/room/range-rechten-verhogen">Rechten verhogen</a>.</p>
        `,
        ask: [
          { q: 'Welk Linux-account gebruikte je op de staging-host?', answer: ['portaal'] },
          { q: 'Via welk soort geplande taak werd je root? (cron, sudo of suid)', answer: ['cron'] },
        ],
      },
      questions: [
        { q: 'Pak beide vlaggen. Welke rootvlag krijg je in de nabespreking?', answer: ['NM{root_via_schrijfbare_cron}'], encoded: true,
          hints: ['Alleen de staging-host is interessant; www en vpn zijn beheerd.', 'Het beheerpaneel noemt waar het startwachtwoord staat.', 'Na het inloggen: crontab -l, en dan escalate met het pad van het script.'],
          explain: 'De rootvlag staat in /root op staging-portaal en verschijnt zodra je root bent en hem leest.' },
        { q: 'In de thuismap van portaal staat een clientexport. Wat doe je ermee?',
          options: ['Openen om te bewijzen dat er echte gegevens in staan', 'Niet openen; de bestandsnaam en de plek noteren en de klant direct waarschuwen', 'Kopieren naar je eigen laptop voor het rapport', 'Verwijderen, zodat niemand anders erbij kan'],
          answer: 1,
          wrong: { 0: 'Dat is meer dan nodig en tegen de afspraak in de scope.', 2: 'Persoonsgegevens kopieren is een datalek dat jij veroorzaakt.', 3: 'Je verandert niets op het systeem van de klant zonder overleg; bovendien vernietig je zo bewijs.' },
          why: 'Zorggegevens zijn bijzondere persoonsgegevens. Een pentester toont het risico aan met zo min mogelijk inzage.',
          explain: 'Je noteert dat het bestand bestaat en waar, en waarschuwt de klant meteen: een openbaar bereikbare host met clientgegevens is een bevinding die niet tot het eindrapport kan wachten.' },
      ],
    },
    {
      title: 'Taak 4 - De nabespreking en het rapport',
      content: `
        <p>Lees de nabespreking onder de console. Kijk vooral naar het laatste blok: de hele keten hing aan een server die
        al jaren weg had moeten zijn. In rapporten van het NCSC en in publieke incidentanalyses komt dit patroon telkens
        terug: de ingang is een systeem waarvan de organisatie niet meer wist dat het bestond.</p>
        <p>Een bevinding in je rapport schrijf je zo op: <strong>titel</strong> (Onbeheerde staging-server met clientgegevens
        bereikbaar vanaf internet), <strong>risico</strong> (hoog: volledige overname en inzage in zorggegevens),
        <strong>bewijs</strong> (de stappen en tijdstippen, zonder de gegevens zelf), en <strong>advies</strong> (direct
        uitzetten; daarna inventaris, CT-monitoring en een uitfaseerproces). Je meldt de clientexport niet pas in het
        eindrapport maar meteen bij de contactpersoon, want daar kan de organisatie een meldplicht bij de Autoriteit
        Persoonsgegevens aan hebben.</p>
      `,
      questions: [
        { q: 'Welke ene maatregel had de hele keten in een keer gestopt?',
          options: ['Een nieuwere Apache-versie', 'De staging-server uitzetten toen de migratie klaar was', 'Een langer wachtwoord voor portaal', 'robots.txt leegmaken'],
          answer: 1,
          wrong: { 0: 'De Apache-versie werd in deze keten niet eens misbruikt.', 2: 'Dat had het inloggen moeilijker gemaakt, maar het wachtwoord stond gewoon in een bestand.', 3: 'robots.txt was een wegwijzer, niet de zwakte. De bestanden stonden er ook zonder.' },
          explain: 'Een host die niet bestaat, heeft geen zwakke plekken. Uitfaseren is de sterkste maatregel tegen een vergeten aanvalsoppervlak.' },
        { q: 'Boss: je schrijft het advies voor de verdediger. Welke combinatie pakt zowel het vinden als het misbruiken van deze host aan?',
          boss: true,
          options: [
            'Een WAF voor www en een sterker VPN-wachtwoord',
            'Certificaatlogs monitoren tegen een actuele externe inventaris, en scripts in root-cronjobs alleen door root schrijfbaar maken',
            'robots.txt verwijderen en SSH naar een andere poort verplaatsen',
            'Alle certificaten intrekken en DNS uitzetten',
          ],
          answer: 1,
          hints: ['Er zijn twee kanten: hoe de aanvaller de host vond, en hoe hij root werd.', 'De ene kant zit in taak 2, de andere in de laatste stap van de range.'],
          wrong: { 0: 'www en de VPN waren niet de ingang; ze waren beheerd en dus valse sporen.', 2: 'Verstoppen is geen beveiliging. Een scan vindt een andere poort binnen seconden.', 3: 'Dan valt ook de echte dienstverlening weg; dat is geen advies.' },
          why: 'Een goed advies sluit de ingang (onbekende hosts zien) en breekt de keten verderop (geen weg naar root), zodat een fout op een plek niet meteen tot volledige overname leidt.',
          explain: 'CT-monitoring tegen de inventaris laat de verdediger de host eerder vinden dan de aanvaller; strakke rechten op cron-scripts sluiten de rechtenverhoging af.' },
      ],
    },
  ],
  terms: [
    { term: 'Aanvalsoppervlak', def: 'Alles wat een aanvaller van buitenaf kan bereiken: hosts, diensten, subdomeinen, panelen en gelekte gegevens.' },
    { term: 'Certificate Transparency', def: 'Openbare, alleen-aanvullen logs waarin certificaatautoriteiten elk uitgegeven certificaat zetten. Ze verraden hostnamen.' },
    { term: 'Staging-omgeving', def: 'Een testkopie van een productiesysteem, gebruikt voor migraties of releases. Blijft vaak zonder eigenaar achter.' },
    { term: 'NXDOMAIN', def: 'DNS-antwoord dat een naam niet (meer) bestaat. Een naam uit CT met NXDOMAIN is een dood spoor.' },
    { term: 'CNAME', def: 'DNS-record dat een naam naar een andere naam laat wijzen, vaak naar een dienst van een externe partij.' },
    { term: 'Installatierestant', def: 'Een bestand of pagina die alleen voor de installatie bedoeld was en daarna had moeten verdwijnen, zoals een startwachtwoord.' },
    { term: 'Cronjob', def: 'Een geplande taak op Linux. Draait hij als root en kan een gewone gebruiker het script aanpassen, dan is dat een weg naar root.' },
    { term: 'Asset-inventaris', def: 'De lijst van alle systemen van een organisatie met eigenaar. Zonder die lijst weet je niet wat je moet beschermen.' },
  ],
  resources: [
    { title: 'MITRE ATT&CK: Search Open Technical Databases, Digital Certificates (T1596.003)', url: 'https://attack.mitre.org/techniques/T1596/003/' },
    { title: 'MITRE ATT&CK: Scheduled Task/Job, Cron (T1053.003)', url: 'https://attack.mitre.org/techniques/T1053/003/' },
    { title: 'Certificate Transparency: hoe het werkt', url: 'https://certificate.transparency.dev/howctworks/' },
    { title: 'OWASP Web Security Testing Guide: Review Old Backup and Unreferenced Files', url: 'https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/02-Configuration_and_Deployment_Management_Testing/04-Review_Old_Backup_and_Unreferenced_Files_for_Sensitive_Information' },
  ],
});
