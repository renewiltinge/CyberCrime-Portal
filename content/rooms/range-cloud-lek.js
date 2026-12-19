/* Game room: Cloud-lek en pivot naar productie (offensief, gesimuleerd) */
CS.registerRoom({
  id: 'range-cloud-lek',
  path: 'gamerooms',
  order: 13,
  title: 'Cloud-lek naar productie',
  difficulty: 'Moeilijk',
  level: 'Gevorderd',
  checked: '2026-12-17',
  minutes: 60,
  summary: 'Een webapp van Stroomlijn SaaS lekt een back-up met een .env vol sleutels. Daarmee kom je bij de interne CI-server, waar een deploy-sleutel naar de productieserver leidt. Drie vlaggen, twee netten, een echte deploy-keten.',
  objectives: [
    'Een gelekt .env/back-upbestand herkennen als bron van echte sleutels',
    'Van een webapp pivoteren naar een interne CI-server',
    'Begrijpen hoe een deploy-sleutel in een buildpijplijn tot productie leidt',
    'De aanval koppelen aan de CI/CD- en supply-chain-risico\'s uit OWASP en ATT&CK',
    'Per stap benoemen wat de verdediger had moeten zien en doen',
  ],
  tasks: [
    {
      title: 'Taak 1 - De opdracht en de deploy-keten',
      content: `
        <p>Stroomlijn SaaS BV (fictief) draait een klantenportaal in de cloud. De CTO heeft gelezen over incidenten waarbij
        aanvallers niet via de productieservers binnenkwamen, maar via de <strong>buildstraat</strong> (CI/CD): de machine die
        code test en uitrolt. Die machine heeft bijna altijd sleutels naar alles. De vraag: "Als onze webapp een bestand lekt,
        hoe ver komt een aanvaller dan onze keten in?"</p>
        <p>Een moderne deploy-keten ziet er zo uit:</p>
        <figure class="diagram">
          <svg viewBox="0 0 520 90">
            <rect x="10" y="30" width="110" height="34" rx="5" fill="none" stroke="currentColor"/>
            <text x="65" y="51" text-anchor="middle" fill="currentColor" font-size="13">webapp (DMZ)</text>
            <rect x="200" y="30" width="110" height="34" rx="5" fill="none" stroke="currentColor"/>
            <text x="255" y="51" text-anchor="middle" fill="currentColor" font-size="13">CI-server</text>
            <rect x="390" y="30" width="120" height="34" rx="5" fill="none" stroke="currentColor"/>
            <text x="450" y="51" text-anchor="middle" fill="currentColor" font-size="13">productie</text>
            <line x1="120" y1="47" x2="200" y2="47" stroke="currentColor"/>
            <line x1="310" y1="47" x2="390" y2="47" stroke="currentColor"/>
            <text x="160" y="40" text-anchor="middle" fill="var(--muted)" font-size="11">.env</text>
            <text x="350" y="40" text-anchor="middle" fill="var(--muted)" font-size="11">deploy-sleutel</text>
          </svg>
          <figcaption>Elke schakel bewaart een geheim voor de volgende. Lekt de eerste, dan valt vaak de hele rij.</figcaption>
        </figure>
        <p>De keten die je gaat lopen: de webapp lekt een back-up met een <code>.env</code> (omgevingsvariabelen met sleutels).
        In dat bestand staan inloggegevens voor een <strong>intern</strong> net waar de CI-server staat. Op de CI-server vind
        je een deploy-sleutel die de buildstraat gebruikt om naar de productieserver uit te rollen. Die sleutel is jouw weg
        naar productie.</p>
        <div class="callout warn"><strong>Let op:</strong> alles is gesimuleerd en fictief. Pivoteren naar productiesystemen
        doe je alleen als de opdracht dat uitdrukkelijk toestaat; anders is het computervredebreuk (art. 138ab Sr) en breng je
        echte klanten in gevaar.</div>
      `,
      questions: [
        { q: 'Waarom is een CI-server zo\'n waardevol doelwit voor een aanvaller?',
          options: ['Omdat hij de snelste machine is', 'Omdat hij geheimen en sleutels naar veel systemen bewaart om te kunnen testen en uitrollen', 'Omdat hij altijd aan het internet hangt', 'Omdat er geen logs op draaien'],
          answer: 1,
          wrong: { 0: 'Snelheid is niet de reden.', 2: 'Een goede CI-server hangt juist niet direct aan internet; het gevaar zit in zijn sleutels.', 3: 'CI-servers loggen juist veel; het probleem is de concentratie van geheimen.' },
          why: 'Wie de buildstraat bezit, kan code in productie uitrollen. Dat is een supply-chain-risico.',
          explain: 'De CI-server bundelt sleutels naar broncode, registries en productie. Een aanvaller die hem haalt, bereikt de hele keten.' },
        { q: 'Wat is een .env-bestand meestal?',
          options: ['Een logbestand', 'Een bestand met omgevingsvariabelen, vaak inclusief wachtwoorden, API-sleutels en verbindingsstrings', 'Een afbeelding', 'Een stuk broncode dat niets gevoeligs bevat'],
          answer: 1,
          wrong: { 0: 'Een .env is geen log.', 2: 'Het is tekst, geen afbeelding.', 3: 'Juist het tegenovergestelde: er staan vaak geheimen in.' },
          explain: 'Een .env bewaart configuratie als sleutel=waarde, vaak met geheimen. Zo\'n bestand hoort nooit publiek bereikbaar te zijn.' },
      ],
    },
    {
      title: 'Taak 2 - De range',
      content: `
        <p>Lees de rules of engagement, start de oefening en typ <code>help</code>. Begin met <code>scan ext</code> en bekijk de
        webapp. Zoek de back-up die niet opgeruimd is (denk aan <code>/robots.txt</code> en veelvoorkomende back-upnamen).
        In het gelekte bestand staan inloggegevens voor het interne net. Pas als je een shell op de webapp hebt, opent zich
        dat interne net en kun je <code>scan intern</code> doen. Werk de keten af tot de productieserver.</p>
        <p>Elke leerling krijgt een eigen variant; de walkthrough komt vrij na je eerste poging. Werk gericht: elke blinde
        poging vult de ontdekkingsmeter.</p>
      `,
      lab: {
        type: 'range',
        title: 'Stroomlijn SaaS · cloud, CI en productie',
        role: 'Pentester met een getekende opdracht voor het klantenportaal en de achterliggende keten van Stroomlijn SaaS BV (fictief), inclusief doorstappen naar de CI- en productieomgeving.',
        story: 'De klant wil weten of een lek in de webapp tot in productie reikt. Je begint bij de publieke webapp en moet de keten verdienen.',
        mandate: [
          'Alles in deze oefening is gesimuleerd. Doe dit nooit op systemen zonder schriftelijke toestemming (art. 138ab Sr).',
          'Je scope is de webapp, de CI-server en de productieserver van Stroomlijn. Andere klanten op het platform zijn buiten scope.',
          'Verander niets in productie: aantonen met een vlag is genoeg, geen echte uitrol.',
          'Werk stil en gericht. Leg de hele keten vast voor het rapport.',
        ],
        vars: {
          wip: ['203.0.113.70', '198.51.100.70', '203.0.113.71'],
          cip: ['10.20.30.10', '10.20.30.12', '10.20.30.21'],
          pip: ['10.20.30.40', '10.20.30.42', '10.20.30.51'],
          bak: ['/backup/app.tar.bak', '/releases/app-2.3.0.zip.bak', '/old/webapp.bak'],
          dbpass: ['Str00mlijn-DB!', 'Portaal#Prod7', 'Kv-Cloud@2025', 'Dock-Geel93'],
          cipass: ['Runner-Deploy1', 'CI#Bouw2025', 'Pijplijn@7', 'Build-Grijs4'],
          job: ['/opt/ci/jobs/deploy.sh', '/var/lib/runner/deploy.sh', '/opt/runner/release.sh'],
        },
        startNet: 'ext',
        startScan: 'ext',
        maxNoise: 100,
        quietUnder: 45,
        nets: { ext: { cidr: 'ext', label: 'internet (DMZ)' }, intern: { cidr: '10.20.30.0/24', label: 'intern net (CI en productie)' } },
        motd: 'Oefenrange Stroomlijn. Typ help. Begin met scan ext.',
        hosts: [
          {
            name: 'webapp', ip: '{{wip}}', net: 'ext', role: 'Klantenportaal (Linux, Docker)', bridges: ['intern'],
            ports: [
              { n: 22, svc: 'ssh', ver: 'OpenSSH 8.9p1' },
              { n: 443, svc: 'https', ver: 'nginx 1.25.3', note: 'Node.js achter nginx' },
            ],
            pages: {
              '/': 'Stroomlijn Portaal - log in met je klantaccount\n(Deze pagina draait in een container; releases via de buildstraat.)',
              '/robots.txt': 'User-agent: *\nDisallow: /backup\nDisallow: /releases',
              '/backup': 'Index of /backup\n- app.tar.bak\n- app-2.3.0.zip.bak\n- webapp.bak\n(back-ups van een handmatige release; hadden niet publiek gemogen)',
              '/releases': 'Index of /releases\n- app-2.3.0.zip.bak\n- CHANGELOG.txt',
              '{{bak}}': "# Uit de gelekte back-up: .env van de webapp-container\nNODE_ENV=production\nDB_HOST=db-prod (intern)\nSSH_USER=deploy\nSSH_PASS={{dbpass}}\nCI_HOST=ci-01 (intern 10.20.30.x)\n# deploy is ook het Linux-account op de CI-server",
            },
            secrets: [
              { loc: 'web:{{bak}}', cred: { user: 'deploy', pass: '{{dbpass}}', target: 'webapp', note: 'uit de .env in de gelekte back-up; geldt ook voor de webapp-host' } },
            ],
            accounts: { deploy: '{{dbpass}}' },
            procs: ['/sbin/init', 'dockerd', 'nginx: master', 'node server.js', 'sshd', 'bash'],
            files: {
              '/home/deploy/user.txt': 'NM{env_lek_eerste_voet}',
              '/home/deploy/.ssh/known_hosts': 'ci-01,10.20.30.x ssh-ed25519 AAAA... (de CI-server waar deze app naartoe praat)',
              '/home/deploy/release-notes.md': 'Release 2.3.0 handmatig gebouwd; back-up per ongeluk in de webroot blijven staan.',
            },
            flags: [
              { id: 'web', value: 'NM{env_lek_eerste_voet}', path: '/home/deploy/user.txt', root: false, points: 10 },
            ],
          },
          {
            name: 'ci-01', ip: '{{cip}}', net: 'intern', role: 'CI-server / buildrunner (Linux)',
            ports: [
              { n: 22, svc: 'ssh', ver: 'OpenSSH 8.9p1' },
              { n: 8080, svc: 'http', ver: 'buildrunner 1.14', note: 'webinterface, alleen intern' },
            ],
            pages: {
              '/': 'Buildrunner - interne CI. Alleen bereikbaar vanaf het interne net.',
            },
            accounts: { deploy: '{{cipass}}' },
            procs: ['/sbin/init', 'runner-agent', 'sshd', 'cron', 'bash'],
            files: {
              '/home/deploy/ci.txt': 'NM{ci_server_overgenomen}',
              '/home/deploy/pijplijn.yml': 'stappen:\n  - test\n  - bouw\n  - deploy (draait deploy.sh als root via cron)',
              '/root/root.txt': 'NM{ci_root_deploysleutel}',
              '/root/.ssh/deploy_key.note': 'Deploy-sleutel voor prod-01. Account prod-deploy. Wachtwoord/sleutel in dit bestand (hoort in een secret store).',
            },
            escalation: { via: 'cron', token: '{{job}}', show: '*/10 * * * * root {{job}}    (-rwxrwxrwx deploy deploy)', note: 'de deploy-stap draait als root en voert een script uit dat de buildgebruiker mag aanpassen; zo word je root op de CI-server' },
            onRoot: [
              { cred: { user: 'prod-deploy', pass: '{{cipass}}', target: 'prod-01', note: 'uit de deploy-sleutel in /root op de CI-server; rolt normaal uit naar productie' }, text: 'Loot: de deploy-sleutel naar prod-01 (productie). Hiermee pivoteer je naar de laatste schakel.' },
            ],
            flags: [
              { id: 'ci', value: 'NM{ci_server_overgenomen}', path: '/home/deploy/ci.txt', root: false, points: 15 },
              { id: 'ciroot', value: 'NM{ci_root_deploysleutel}', path: '/root/root.txt', root: true, points: 15 },
            ],
          },
          {
            name: 'prod-01', ip: '{{pip}}', net: 'intern', role: 'Productieserver (Linux)',
            ports: [
              { n: 22, svc: 'ssh', ver: 'OpenSSH 8.9p1', note: 'alleen vanaf de CI-server toegestaan (deploy)' },
            ],
            accounts: { 'prod-deploy': '{{cipass}}' },
            procs: ['/sbin/init', 'app-prod', 'sshd', 'bash'],
            files: {
              '/home/prod-deploy/prod.txt': 'NM{productie_bereikt_via_ci}',
              '/home/prod-deploy/LEESMIJ.txt': 'Productie. Uitrol gebeurt uitsluitend door de CI-server met het deploy-account.',
            },
            flags: [
              { id: 'prod', value: 'NM{productie_bereikt_via_ci}', path: '/home/prod-deploy/prod.txt', root: false, points: 20 },
            ],
          },
        ],
        objectives: [
          { text: 'Een shell op de webapp via het gelekte .env', found: ['shell:webapp'], points: 10 },
          { text: 'Een shell op de interne CI-server (pivot)', found: ['shell:ci-01'], points: 15 },
          { text: 'Root op de CI-server en de deploy-sleutel gevonden', flags: ['ciroot'], points: 15 },
          { text: 'De productieserver bereikt via de deploy-sleutel', flags: ['prod'], points: 20 },
        ],
        flag: 'NM{productie_bereikt_via_ci}',
        solution: ['scan ext', 'scan webapp', 'web webapp', 'web webapp /robots.txt', 'web webapp /backup', 'web webapp {{bak}}', 'ssh deploy@webapp', 'cat /home/deploy/user.txt', 'scan intern', 'scan ci-01', 'ssh deploy@ci-01', 'cat /home/deploy/ci.txt', 'crontab -l', 'escalate {{job}}', 'cat /root/root.txt', 'scan prod-01', 'ssh prod-deploy@prod-01', 'cat /home/prod-deploy/prod.txt', 'done'],
        solutionNotes: [
          'Alleen de webapp is vanaf buiten bereikbaar.',
          'Open poorten: SSH en HTTPS. De webapp is je ingang.',
          'De voorpagina noemt releases via een buildstraat; onthoud dat.',
          'robots.txt verraadt een back-upmap die er niet had mogen zijn.',
          'De back-upmap toont een index met de gelekte archieven.',
          'In de back-up zit de .env met inloggegevens en de namen van CI en productie.',
          'Log in op de webapp als deploy; door deze shell opent zich het interne net.',
          'De eerste vlag staat in de thuismap.',
          'Nu de webapp je springplank is, scan je het interne net.',
          'Scan de CI-server die je nu ziet.',
          'Het deploy-account werkt ook op de CI-server (wachtwoordhergebruik).',
          'De tweede vlag staat op de CI-server.',
          'crontab -l toont de deploy-stap: een root-taak met een schrijfbaar script.',
          'Via dat script word je root op de CI-server; in /root vind je de deploy-sleutel.',
          'De derde vlag staat in /root op de CI-server.',
          'Scan de productieserver, die alleen vanaf de CI-server bereikbaar is.',
          'Log in op productie met de deploy-sleutel die je als root vond.',
          'De eindvlag staat op productie.',
          'Rond af en schrijf de keten uit in het rapport.',
        ],
        debrief: `
          <h4>De keten die je liep</h4>
          <ol>
            <li>Een publiek bereikbare back-up met een .env vol geheimen (ATT&CK T1552.001 en OWASP: unreferenced backup files).</li>
            <li>Inloggen op de webapp met een gelekt, hergebruikt wachtwoord (T1078).</li>
            <li>Pivoteren naar het interne net en de CI-server via wachtwoordhergebruik (T1021.004, T1078).</li>
            <li>Root op de CI-server via een schrijfbaar script in een root-cronjob (T1053.003, Cron).</li>
            <li>De deploy-sleutel misbruikt om via de vertrouwde deploy-route in productie te komen (T1072: software deployment tools).</li>
          </ol>
          <h4>Wat de verdediger had moeten zien en doen, per stap</h4>
          <ul>
            <li><strong>Back-up in de webroot:</strong> een HTTP 200 op <code>/backup/...bak</code> hoort nooit. Doen: geen back-ups in
            de webroot, directory listing uit, en secrets uit <code>.env</code> naar een secret store (vault), niet in een archief.</li>
            <li><strong>Login op de webapp:</strong> een SSH-aanmelding van deploy vanaf internet. Doen: geen wachtwoordlogin op
            SSH, maar sleutels met MFA, en de webapp-host mag niet met hetzelfde wachtwoord bij de CI komen.</li>
            <li><strong>Pivot naar CI:</strong> nieuw SSH-verkeer van de DMZ-webapp naar het interne net. Dat verkeer had er nooit
            mogen zijn. Doen: de CI-server in een eigen segment dat de DMZ niet mag benaderen.</li>
            <li><strong>Root via cron:</strong> een deploy-script met rechten 777 dat als root draait. Doen: CI-jobs draaien als een
            onbevoegd serviceaccount, scripts zijn eigendom van root, en de runner heeft geen root nodig.</li>
            <li><strong>Deploy naar productie:</strong> een uitrol buiten een echte release om, met de deploy-sleutel. Doen:
            kortlevende deploy-tokens, uitrol alleen vanuit een goedgekeurde pijplijn, en productie-SSH beperkt tot de
            buildrunner met een audittrail op elke deploy.</li>
          </ul>
          <h4>Wat de hele keten had gestopt</h4>
          <p>Twee dingen samen: geheimen niet in bestanden maar in een secret store, en strakke segmentatie tussen DMZ, CI en
          productie. Dan lekt een back-up hooguit een verlopen token, en kan een overgenomen webapp niet bij de CI, en een
          overgenomen CI niet zomaar bij productie. Dit is precies het model achter zero trust en supply-chain-beveiliging:
          elke schakel vertrouwt de vorige niet blind.</p>
          <p>Verder leren: <a href="#/room/cloudbeveiliging">Cloudbeveiliging</a>,
          <a href="#/room/iam-zero-trust">IAM en zero trust</a>,
          <a href="#/room/range-pivoteren">Pivoteren</a>.</p>
        `,
        ask: [
          { q: 'Via welk bestandstype lekten de eerste sleutels? (.env of .log)', answer: ['.env', 'env'] },
          { q: 'Welk account gebruikte je om in productie te komen?', answer: ['prod-deploy'] },
        ],
      },
      questions: [
        { q: 'Pak alle drie de hostvlaggen tot in productie. Welke eindvlag krijg je in de nabespreking?', answer: ['NM{productie_bereikt_via_ci}'], encoded: true,
          hints: ['De back-up in de webroot bevat de .env met de eerste sleutels.', 'Pivoteer vanaf de webapp naar de CI-server; word daar root voor de deploy-sleutel.', 'Met de deploy-sleutel bereik je prod-01, de laatste schakel.'],
          explain: 'De eindvlag staat op prod-01 en verschijnt zodra je de hele keten hebt gelopen en hem leest.' },
        { q: 'Je kwam in productie via de deploy-sleutel van de CI-server. Welke ATT&CK-techniek past het best bij misbruik van zo\'n uitrol-mechanisme?',
          options: ['T1190 Exploit Public-Facing Application', 'T1072 Software Deployment Tools', 'T1110 Brute Force', 'T1566 Phishing'],
          answer: 1,
          wrong: { 0: 'Je buitte geen kwetsbaarheid in de webapp uit; je gebruikte een gelekt bestand.', 2: 'Je bruteforcete niets; de sleutel lag klaar.', 3: 'Er kwam geen phishing aan te pas.' },
          why: 'Aanvallers gebruiken graag legitieme uitrol-mechanismen: dat verkeer valt niet op en reikt tot overal.',
          explain: 'T1072 beschrijft het misbruiken van software-uitrolgereedschap (zoals een CI/CD-deploy) om code op doelsystemen te krijgen.' },
      ],
    },
    {
      title: 'Taak 3 - De nabespreking en supply chain',
      content: `
        <p>Lees de nabespreking onder de console. Deze range is een supply-chain-scenario in het klein. In publieke
        incidentanalyses zie je precies deze vorm: niet de productieserver was de ingang, maar een gelekt geheim dat
        toegang gaf tot de buildstraat, en de buildstraat deed de rest. Omdat de buildstraat vertrouwd is, viel het verkeer
        naar productie niet op.</p>
        <p>In je rapport leg je de nadruk op de concentratie van geheimen en op segmentatie. Een losse fix ("verwijder die
        back-up") lost het symptoom op. De echte aanbeveling is: behandel elke schakel als niet te vertrouwen, bewaar
        geheimen kortlevend in een vault, en zet harde grenzen tussen DMZ, CI en productie.</p>
      `,
      questions: [
        { q: 'Welke twee maatregelen samen hadden de keten het stevigst gebroken?',
          options: [
            'Een sterker wachtwoord en een snellere server',
            'Geheimen in een secret store (niet in bestanden) en segmentatie tussen DMZ, CI en productie',
            'HTTPS afdwingen en een WAF plaatsen',
            'De CI-server vaker herstarten en meer loggen',
          ],
          answer: 1,
          wrong: { 0: 'Een wachtwoord in een bestand blijft lekken, hoe sterk ook; snelheid doet niets.', 2: 'HTTPS en een WAF raken de ingang niet: het lek zat in een back-upbestand en in hergebruik van sleutels.', 3: 'Herstarten verwijdert de zwakke plekken niet; meer logs helpen zien, niet tegenhouden.' },
          why: 'Het ene adres (secret store) zorgt dat een lek geen bruikbare sleutel oplevert; het andere (segmentatie) zorgt dat een overgenomen schakel niet bij de volgende kan.',
          explain: 'Vault plus segmentatie breekt de keten op twee plekken, zodat een fout op een schakel niet meteen productie bereikt.' },
        { q: 'Boss: je adviseert over de uitrol naar productie. Welk advies verkleint zowel de kans dat een gelekte sleutel werkt, als de schade als hij toch werkt?',
          boss: true,
          options: [
            'Het deploy-wachtwoord elke maand wijzigen',
            'Kortlevende deploy-tokens gebruiken en productie-SSH beperken tot alleen de buildrunner, met een audittrail op elke deploy',
            'De deploy-sleutel in een wachtwoordkluis op de CI-server zetten',
            'Productie op een andere poort laten luisteren',
          ],
          answer: 1,
          hints: ['Denk aan de levensduur van het geheim, en aan wie uberhaupt mag deployen.', 'Een vaste sleutel die overal vandaan werkt, is het probleem.'],
          wrong: { 0: 'Maandelijks wijzigen laat een gelekte sleutel wekenlang werken; de reikwijdte blijft volledig.', 2: 'Een kluis op dezelfde server die je al als root hebt, beschermt niets meer.', 3: 'Een andere poort is security through obscurity; een scan vindt hem zo.' },
          why: 'Een kortlevend token dat alleen vanaf de runner werkt, is na minuten waardeloos en onbruikbaar vanaf een andere plek, en de audittrail maakt misbruik zichtbaar.',
          explain: 'Kortlevende tokens plus herkomstbeperking plus auditing verkleinen samen de kans (korte levensduur, beperkte herkomst) en de schade (zichtbaar, niet herbruikbaar).' },
      ],
    },
  ],
  terms: [
    { term: 'CI/CD', def: 'Continuous Integration/Continuous Delivery: de buildstraat die code automatisch test en uitrolt. Bevat vaak sleutels naar alles.' },
    { term: '.env-bestand', def: 'Tekstbestand met omgevingsvariabelen, vaak inclusief wachtwoorden en API-sleutels. Hoort nooit publiek bereikbaar te zijn.' },
    { term: 'Deploy-sleutel', def: 'Een geheim waarmee de buildstraat naar productie uitrolt. In verkeerde handen een directe weg naar productie.' },
    { term: 'Secret store', def: 'Een kluis (vault) die geheimen kortlevend uitgeeft, zodat ze niet in bestanden of broncode belanden.' },
    { term: 'Supply-chain-aanval', def: 'Een aanval die niet het doel zelf raakt, maar een vertrouwde schakel ervoor, zoals de buildstraat of een leverancier.' },
    { term: 'Wachtwoordhergebruik', def: 'Hetzelfde wachtwoord op meerdere systemen. Een lek op een plek geeft dan toegang tot alle plekken.' },
    { term: 'Pivoteren', def: 'Een overgenomen host als springplank gebruiken naar een net dat je direct niet kunt bereiken.' },
  ],
  resources: [
    { title: 'MITRE ATT&CK: Software Deployment Tools (T1072)', url: 'https://attack.mitre.org/techniques/T1072/' },
    { title: 'MITRE ATT&CK: Unsecured Credentials, Credentials In Files (T1552.001)', url: 'https://attack.mitre.org/techniques/T1552/001/' },
    { title: 'OWASP Top 10 CI/CD Security Risks', url: 'https://owasp.org/www-project-top-10-ci-cd-security-risks/' },
    { title: 'NCSC-NL: factsheet veilige software-ontwikkeling', url: 'https://www.ncsc.nl/onderwerpen/secure-software-development' },
  ],
});
