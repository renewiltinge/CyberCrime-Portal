/* Game room: Supply chain en secrets in git (offensief, gesimuleerd) */
CS.registerRoom({
  id: 'range-dev-supply-chain',
  path: 'gamerooms',
  order: 15,
  title: 'Supply chain: een sleutel in de git-geschiedenis',
  difficulty: 'Moeilijk',
  level: 'Gevorderd',
  checked: '2026-12-17',
  minutes: 45,
  summary: 'Op een interne Git-server vind je een repo waarin ooit een sleutel is gecommit en later "verwijderd" — maar in de geschiedenis staat hij er nog. Die sleutel opent de interne pakketregistry, en daar brengt een slordige sudo-regel je naar root. Thema: secrets in git en de software-toeleveringsketen. Drie vlaggen.',
  objectives: [
    'Een secret terugvinden dat uit een repo is "verwijderd" maar nog in de git-geschiedenis staat',
    'Met dat secret de interne pakket-/artefactregistry bereiken',
    'Op de registry via een te ruime sudo-regel root worden',
    'Begrijpen waarom een verwijderde commit een secret niet onbruikbaar maakt, en wat dat tegenhoudt',
  ],
  tasks: [
    {
      title: 'Taak 1 — De opdracht',
      content: `
        <p>Dit is een <strong>oefenrange</strong> op een nagebootste ontwikkelomgeving. Je test de <strong>software-toeleveringsketen</strong>
        (supply chain) van een fictief bedrijf: de interne Git-server waar code op staat, en de pakketregistry waar de gebouwde
        pakketten (artefacten) vandaan komen. Wie die keten kan vergiftigen, raakt alles wat erachter draait.</p>
        <p>De fout die je gaat uitbuiten komt in het echt veel voor: een ontwikkelaar commit per ongeluk een <strong>secret</strong>
        (een wachtwoord, API-token of sleutel) in een repo, merkt het, en haalt het bestand in een volgende commit weg. Daarmee is
        het secret <em>uit de laatste versie</em> verdwenen, maar <strong>niet uit de geschiedenis</strong>: elke oude commit bewaart
        de inhoud nog. Wie door de historie bladert, leest het alsnog.</p>
        <ul>
          <li>Een secret "verwijderen" met een nieuwe commit wist alleen de huidige versie. De oude blob blijft in de geschiedenis
          staan en is terug te halen (<code>git log</code>, <code>git show</code>, of hier via de webpagina's van de Git-server).</li>
          <li>Een gelekt secret is pas echt weg als het is <strong>ingetrokken en vervangen</strong> (gerouleerd). Het bestand weghalen
          is niet genoeg.</li>
        </ul>
        <p>Je gebruikt <code>web &lt;host&gt; &lt;pad&gt;</code> om door de Git-server te bladeren en <code>ssh &lt;gebruiker&gt;@&lt;host&gt;</code>
        om in te loggen met een wachtwoord dat je hebt gevonden. Er wordt niets echt aangevallen; het is een puzzel.</p>
        <div class="callout warn"><strong>Let op:</strong> dit mag alleen in dit lab of met schriftelijke toestemming. Ongeautoriseerd
        binnendringen is computervredebreuk (art. 138ab Sr).</div>
      `,
      questions: [
        { q: 'Een ontwikkelaar commit een API-sleutel, merkt de fout, en verwijdert het bestand met een nieuwe commit. Is de sleutel nu veilig?',
          options: ['Ja, het bestand is weg uit de repo', 'Nee, de sleutel staat nog in de git-geschiedenis en moet worden ingetrokken en vervangen', 'Ja, maar alleen als de repo privé is', 'Nee, maar alleen als de repo op GitHub staat'],
          answer: 1,
          wrong: { 0: 'De nieuwe commit haalt het bestand uit de laatste versie, maar elke oude commit bewaart de inhoud nog.', 2: 'Ook in een privérepo kan iedereen met toegang de historie lezen; en toegang lekt.', 3: 'Dit geldt voor elke git-repo, waar hij ook staat.' },
          why: 'Git bewaart de volledige geschiedenis. Een gelekt secret is pas weg als het bij de bron is ingetrokken (gerouleerd), niet als het bestand is verwijderd.',
          explain: 'De sleutel staat nog in de historie en blijft bruikbaar tot hij wordt ingetrokken en vervangen. Verwijderen van het bestand is schijnveiligheid.' },
      ],
    },
    {
      title: 'Taak 2 — De range',
      content: `
        <p>Lees de rules of engagement, start de oefening en typ <code>help</code>. Begin met <code>scan corp</code> om de machines te
        vinden: een interne Git-server en een pakketregistry. Blader op de Git-server naar de repo en zijn <em>commits</em>; een recente
        commit heet iets als "secrets verwijderd". Kijk dan naar het bestand <em>zoals het in die oude commit stond</em>. Het secret dat
        je daar vindt, opent de registry. Elke leerling krijgt een eigen variant; de walkthrough komt vrij na je eerste poging.</p>
      `,
      lab: {
        type: 'range',
        title: 'Deltastroom Software · Git-server en pakketregistry',
        role: 'Pentester met een getekende opdracht om de interne ontwikkelketen van Deltastroom Software BV (fictief) te testen vanaf het kantoornetwerk: de Git-server en de pakketregistry.',
        story: 'De klant wil weten of een aanvaller die één werkplek haalt, de software-toeleveringsketen kan raken. Je begint op het kantoornetwerk en zoekt de weg naar de pakketregistry.',
        mandate: [
          'Alles in deze oefening is gesimuleerd. Doe dit nooit op echte systemen zonder schriftelijke toestemming.',
          'Je scope is het kantoornetwerk corp: de Git-server en de pakketregistry. Blijf erbinnen.',
          'Werk gericht en stil: een breed scan en blind wachtwoorden proberen vallen op.',
          'Leg elk secret vast dat je vindt, zodat de klant het kan intrekken en vervangen.',
        ],
        vars: {
          tok: ['Ci-Deploy#2021!', 'Pipeline-7h2kQ', 'RegistryPush@2022', 'Nexus-Build19!'],
          tool: ['tar', 'awk', 'find'],
          ghash: ['a1f9c3d', 'e7b204a', '9c3f1be', 'd40aa21'],
          pgw: ['Delta-Roode8', 'Stroom#Geel4', 'Kade-Blauw2', 'Sluis@Groen6'],
        },
        startNet: 'corp',
        startScan: 'corp',
        maxNoise: 100,
        quietUnder: 50,
        nets: { corp: { cidr: '10.30.0.0/24', label: 'kantoornetwerk' } },
        motd: 'Oefenrange Deltastroom. Typ help. Begin met scan corp. Aanmelden: ssh <gebruiker>@<host>.',
        hosts: [
          {
            name: 'git-01', ip: '10.30.0.12', net: 'corp', role: 'Interne Git-server (Gitea-achtig)',
            ports: [{ n: 22, svc: 'ssh', ver: 'OpenSSH 9.2' }, { n: 3000, svc: 'http', ver: 'Gitea 1.21', note: 'webinterface' }],
            pages: {
              '/': 'Deltastroom Git - interne broncode\nOrganisatie: dev\nUitgelichte repo: dev/ci-pipeline (/dev/ci-pipeline)\nAlle repos: /explore',
              '/explore': "Repos in organisatie dev:\n  dev/ci-pipeline     - CI/CD-pijplijn en deployscripts (actief)\n  dev/infra-oud       - oude infra-scripts (gearchiveerd, 2019)\n  dev/website         - publieke site",
              '/dev/infra-oud': "dev/infra-oud (gearchiveerd)\nREADME: 'Oude scripts. Wachtwoorden hierin zijn in 2020 gewijzigd en werken niet meer.'\noud-deploy wachtwoord: Zomer2019  (INGETROKKEN - niet meer geldig)",
              '/dev/ci-pipeline': "dev/ci-pipeline\nREADME:\n  CI/CD-pijplijn die pakketten bouwt en naar de registry (pkg-01) pusht.\n  Let op: in een eerdere commit stonden per ongeluk deploy-secrets in de repo.\n  Die zijn verwijderd - zie de commitgeschiedenis (/dev/ci-pipeline/commits).\nBestanden: deploy/, .gitea/, Makefile",
              '/dev/ci-pipeline/commits': "Commits op dev/ci-pipeline (nieuw naar oud):\n  f20b7a1  Jasper  'verwijder deploy/secrets.env uit de repo'   <- secret HIER weggehaald\n  {{ghash}}  Jasper  'voeg CI-secrets toe voor registry-push (per ongeluk)'\n  3b7e9c0  Jasper  'eerste opzet pijplijn'\nTip: de inhoud van een bestand in een oude commit lees je via\n  /dev/ci-pipeline/raw/<commit>/<pad>",
              '/dev/ci-pipeline/raw/{{ghash}}/deploy/secrets.env': "# deploy/secrets.env zoals het stond in commit {{ghash}}\n# (in commit f20b7a1 uit de repo verwijderd, maar nog in de geschiedenis)\nREGISTRY_URL=http://pkg-01:8081\nREGISTRY_USER=cideploy\nREGISTRY_DEPLOY_PASS={{tok}}\n# cideploy is ook het Linux-account waarmee de pijplijn naar pkg-01 pusht",
            },
            secrets: [
              { loc: 'web:/dev/ci-pipeline/raw/{{ghash}}/deploy/secrets.env', cred: { user: 'cideploy', pass: '{{tok}}', target: 'pkg-01', note: 'deploy-wachtwoord uit een oude commit van ci-pipeline' }, text: 'Dit secret is uit de repo verwijderd maar nog in de geschiedenis. Het is nooit ingetrokken: het werkt nog.' },
            ],
            flags: [
              { id: 'secret', value: 'NM{nog_in_de_geschiedenis}', path: 'web:/dev/ci-pipeline/raw/{{ghash}}/deploy/secrets.env', root: false, points: 10 },
            ],
          },
          {
            name: 'pkg-01', ip: '10.30.0.21', net: 'corp', role: 'Interne pakket-/artefactregistry (Nexus-achtig, Linux)',
            ports: [{ n: 22, svc: 'ssh', ver: 'OpenSSH 9.2' }, { n: 8081, svc: 'http', ver: 'Sonatype Nexus 3', note: 'artefactregistry' }],
            pages: {
              '/': 'Deltastroom pakketregistry (Nexus 3)\nRepositories: npm-intern, apt-intern, docker-intern\nUploaden mag alleen met een deploy-account.',
            },
            accounts: { cideploy: '{{tok}}' },
            files: {
              '/home/cideploy/user.txt': 'NM{deploy_account_binnen}',
              '/home/cideploy/notities.txt': 'De pijplijn pusht hiermee pakketten. Het deploy-wachtwoord staat (helaas) ook in oude CI-secrets.',
              '/opt/registry/README': 'Beheer draait met sudo. De deploy-gebruiker mag een archiefopdracht als root draaien voor de back-up van de repositories.',
              '/root/root.txt': 'NM{registry_als_root}',
              '/root/signing-key.note': 'De pakket-ondertekensleutel ligt op deze host. Wie hier root is, kan pakketten tekenen die elke client vertrouwt: dat is de kern van een supply-chain-aanval.',
            },
            escalation: { via: 'sudo', token: '{{tool}}', show: '(ALL) NOPASSWD: /usr/bin/{{tool}}', note: 'cideploy mag /usr/bin/{{tool}} als root draaien zonder wachtwoord; zo\'n programma kan een shell of willekeurige opdracht starten en levert daarmee root op (zie GTFOBins)' },
            onRoot: [
              { text: 'Loot: nu je root bent op de registry, kun je de pakket-ondertekensleutel lezen en pakketten tekenen. In het echt is dit het punt waarop een aanvaller de hele toeleveringsketen vergiftigt.' },
            ],
            flags: [
              { id: 'user', value: 'NM{deploy_account_binnen}', path: '/home/cideploy/user.txt', root: false, points: 10 },
              { id: 'root', value: 'NM{registry_als_root}', path: '/root/root.txt', root: true, points: 20 },
            ],
          },
        ],
        objectives: [
          { text: 'Het verwijderde secret uit de git-geschiedenis teruggevonden', flags: ['secret'], points: 10 },
          { text: 'De pakketregistry geopend met het gelekte deploy-account', found: ['shell:pkg-01'], points: 10 },
          { text: 'Root geworden op de registry', flags: ['root'], points: 20 },
        ],
        flag: 'NM{registry_als_root}',
        solution: ['scan corp', 'scan git-01', 'web git-01 /', 'web git-01 /dev/ci-pipeline', 'web git-01 /dev/ci-pipeline/commits', 'web git-01 /dev/ci-pipeline/raw/{{ghash}}/deploy/secrets.env', 'ssh cideploy@pkg-01', 'cat /home/cideploy/user.txt', 'sudo -l', 'escalate {{tool}}', 'cat /root/root.txt', 'done'],
        solutionNotes: [
          'Vind de machines op het kantoornetwerk.',
          'Kijk naar de open poorten van de Git-server: SSH en de Gitea-webinterface.',
          'De voorpagina wijst naar de repo dev/ci-pipeline.',
          'De README zegt dat secrets in een eerdere commit stonden en "verwijderd" zijn.',
          'De commitgeschiedenis toont precies de commit waarin het secret werd toegevoegd.',
          'Lees het bestand zoals het in die oude commit stond: het deploy-wachtwoord staat er nog.',
          'Meld je met dat account aan op de pakketregistry.',
          'De eerste vlag staat in de thuismap.',
          'sudo -l toont dat je een programma als root mag draaien zonder wachtwoord.',
          'Via dat programma word je root.',
          'De rootvlag staat in /root.',
          'Rond af.',
        ],
        debrief: `
          <h4>De keten die je liep</h4>
          <ol>
            <li>Verkenning van de interne ontwikkelomgeving (ATT&CK T1595).</li>
            <li>Een secret dat uit de repo was "verwijderd" maar nog in de git-geschiedenis stond (T1552.001: inloggegevens in bestanden; T1213.003: data uit code-repositories).</li>
            <li>Inloggen op de pakketregistry met dat gelekte, nooit ingetrokken deploy-account (T1078: valid accounts).</li>
            <li>Rechtenverhoging via een te ruime sudo-regel (NOPASSWD op een programma dat opdrachten kan uitvoeren) naar root (T1548.003: Sudo and Sudo Caching).</li>
            <li>Op de registry de ondertekensleutel binnen bereik: het punt waarop een aanvaller de toeleveringsketen zou vergiftigen (T1195: Supply Chain Compromise).</li>
          </ol>
          <h4>Wat de beheerder had kunnen zien</h4>
          <ul>
            <li>Een reeks HTTP-verzoeken naar oude commits en <code>raw</code>-paden op de Git-server, kort voor een aanmelding op de registry.</li>
            <li>Een SSH-aanmelding van het deploy-account vanaf een werkplek in plaats van vanaf de build-server (T1078).</li>
            <li>Een sudo-aanroep van het deploy-account, en meteen daarna rootprocessen die niet bij een normale back-up horen (T1548.003).</li>
            <li>Secret-scanning (bijvoorbeeld in de CI) had bij de commit zelf al een alarm gegeven, maanden eerder.</li>
          </ul>
          <h4>Wat elke stap had gestopt</h4>
          <ul>
            <li>Een gelekt secret <strong>intrekken en vervangen</strong> (rouleren), niet alleen het bestand verwijderen. Het secret uit de historie poetsen helpt pas als het ook bij de bron ongeldig is.</li>
            <li>Secrets nooit in een repo zetten: gebruik een secrets-kluis (vault) en pre-commit- en server-side secret-scanning die commits met sleutels tegenhoudt.</li>
            <li>Het deploy-account alleen laten aanmelden vanaf de build-server, met een kortlevende sleutel en de minste rechten die de push nodig heeft.</li>
            <li>Geen brede sudo-NOPASSWD op programma's die willekeurige opdrachten kunnen uitvoeren; beperk sudo tot één vaste opdracht of neem het weg.</li>
            <li>De ondertekensleutel in een hardware- of kluismodule, zodat root op de registry nog geen pakketten kan tekenen.</li>
          </ul>
          <p>Verder leren: <a href="#/room/veilig-ontwikkelen-codereview">Veilig ontwikkelen en codereview</a>,
          <a href="#/room/range-rechten-verhogen">Rechten verhogen</a>,
          <a href="#/room/linux-container-hardening">Linux- en containerhardening</a>.</p>
        `,
        ask: [
          { q: 'Welk account gebruikte je om op de registry in te loggen?', answer: ['cideploy'] },
          { q: 'Via welke zwakte werd je root op pkg-01? (sudo, suid of cron)', answer: ['sudo'] },
        ],
      },
      questions: [
        { q: 'Neem de registry volledig over. Welke rootvlag krijg je in de nabespreking?', answer: ['NM{registry_als_root}'], encoded: true,
          hints: ['Het secret dat je nodig hebt, staat niet in de laatste versie van de repo maar in een oude commit.', 'Lees op de Git-server de commitgeschiedenis van dev/ci-pipeline en open het secret-bestand zoals het in die oude commit stond.', 'Met dat deploy-account log je in op pkg-01; sudo -l toont daar de weg naar root.'],
          explain: 'De rootvlag verschijnt zodra je root bent op pkg-01 en /root/root.txt leest. Elke variant heeft een eigen vlagwoord; probeer een andere variant zonder walkthrough.' },
        { q: 'Je vond het deploy-wachtwoord in een commit die daarna "verwijderd" was. Waarom werkte het nog?',
          options: ['Omdat de repo publiek was', 'Omdat het bestand weghalen het secret niet intrekt: het staat nog in de geschiedenis en was nooit vervangen', 'Omdat Gitea geen wachtwoorden ondersteunt', 'Omdat het account geen MFA had'],
          answer: 1,
          wrong: { 0: 'Of de repo publiek is of niet, verandert niets aan het probleem: het secret was nooit ongeldig gemaakt.', 2: 'De Git-server speelt hier geen rol; het secret stond gewoon in de historie.', 3: 'MFA op het account was niet het punt; het wachtwoord was simpelweg nog geldig.' },
          why: 'Een verwijderde commit is schijnveiligheid. Zolang het secret bij de bron geldig blijft, is iedere kopie ervan bruikbaar.',
          explain: 'Het bestand verdween uit de laatste versie, maar de oude commit bewaarde het, en het wachtwoord was nooit ingetrokken of vervangen.' },
      ],
    },
    {
      title: 'Taak 3 — De nabespreking',
      content: `
        <p>Lees de nabespreking onder de console. De kracht van deze zaak zit niet in een exploit, maar in twee alledaagse fouten:
        een secret dat in git terechtkwam en nooit werd ingetrokken, en een sudo-regel die veel te ruim stond. Samen leiden ze naar
        het gevaarlijkste punt in een ontwikkelketen: de plek waar pakketten worden getekend.</p>
        <p>In een echt rapport benoem je per bevinding het risico, het bewijs en het advies. Zie
        <a href="#/room/pentest-methodiek-rapportage">Pentest-methodiek en rapportage</a> en
        <a href="#/room/veilig-ontwikkelen-codereview">Veilig ontwikkelen en codereview</a>.</p>
      `,
      questions: [
        { q: 'Wat is de juiste reactie op een secret dat per ongeluk in git is gecommit?',
          options: ['Alleen het bestand in een nieuwe commit verwijderen', 'Het secret intrekken en vervangen (rouleren), en pas daarna de historie opschonen', 'De repo op privé zetten', 'Niets; na een paar commits is het weg'],
          answer: 1,
          wrong: { 0: 'Het bestand verwijderen laat het secret in de historie staan en laat het geldig; dat is schijnveiligheid.', 2: 'Privé maken beperkt de toegang iets, maar het secret blijft geldig en lekt via kopieën en toegang.', 3: 'Git bewaart alles; het verdwijnt nooit vanzelf.' },
          why: 'De enige maatregel die echt helpt, maakt het gelekte secret waardeloos: intrekken en vervangen. Opschonen van de historie is aanvullend.',
          explain: 'Eerst het secret bij de bron ongeldig maken (rouleren), dan de historie opschonen. Alleen het bestand verwijderen lost niets op.' },
        { q: 'Welke ATT&CK-techniek beschrijft het compromitteren van software via de toeleveringsketen? (ID)', answer: ['T1195', 't1195'],
          hints: ['Het heet Supply Chain Compromise.', 'Het is een techniek uit de tactiek Initial Access.', 'Het nummer begint met T1195.'],
          wrong: { 't1552': 'Dat is Unsecured Credentials (het gelekte secret), niet de toeleveringsketen zelf.', 't1078': 'Dat is Valid Accounts: het gebruiken van het account, niet de supply-chain-aanval.' },
          explain: 'T1195 Supply Chain Compromise: software vergiftigen via de keten, bijvoorbeeld door op de registry pakketten te tekenen die clients vertrouwen.' },
      ],
    },
  ],
  terms: [
    { term: 'Supply chain (toeleveringsketen)', def: 'De keten van broncode, build en pakketten waarlangs software bij de gebruiker komt. Wie de keten vergiftigt, raakt alle afnemers.' },
    { term: 'Secret', def: 'Een wachtwoord, API-token of sleutel waarmee een systeem toegang geeft. Hoort nooit in broncode of in een git-repo.' },
    { term: 'Git-geschiedenis', def: 'Git bewaart elke versie van elk bestand. Een secret dat je in een nieuwe commit verwijdert, blijft in de oude commits staan.' },
    { term: 'Rouleren (roteren)', def: 'Een secret intrekken en vervangen door een nieuw. De enige echte oplossing na een lek; het bestand weghalen is niet genoeg.' },
    { term: 'Pakketregistry (artefactregistry)', def: 'Een server waar gebouwde pakketten en artefacten worden opgeslagen en vandaan gehaald, zoals Nexus of Artifactory.' },
    { term: 'Secret-scanning', def: 'Automatisch zoeken naar sleutels en wachtwoorden in code en commits, zodat een lek al bij het committen wordt tegengehouden.' },
    { term: 'sudo NOPASSWD', def: 'Een sudo-regel die een gebruiker een opdracht als root laat draaien zonder wachtwoord. Te ruim ingesteld is het een directe weg naar root.' },
  ],
  resources: [
    { title: 'MITRE ATT&CK: Supply Chain Compromise (T1195)', url: 'https://attack.mitre.org/techniques/T1195/' },
    { title: 'MITRE ATT&CK: Unsecured Credentials in Files (T1552.001)', url: 'https://attack.mitre.org/techniques/T1552/001/' },
    { title: 'OWASP: Secrets Management Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html' },
    { title: 'GitHub Docs: een gevoelig gegeven uit de git-geschiedenis verwijderen', url: 'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository' },
  ],
});
