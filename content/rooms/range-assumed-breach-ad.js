/* Game room: Assumed breach in een Windows-domein (offensief, gesimuleerd) */
CS.registerRoom({
  id: 'range-assumed-breach-ad',
  path: 'gamerooms',
  order: 16,
  title: 'Assumed breach: van medewerker naar domeinbeheer',
  difficulty: 'Moeilijk',
  level: 'Expert',
  checked: '2026-12-17',
  minutes: 50,
  summary: 'Je begint zoals een aanvaller na een geslaagde phishingmail: met het account van een gewone medewerker op een werkplek in een Windows-domein (gesimuleerd). Via wachtwoorden in een loginscript en een netwerkshare bereik je een serviceaccount, dan een server, en uiteindelijk een beheeraccount op de domeincontroller. Vier vlaggen.',
  objectives: [
    'Uitleggen wat een assumed-breach-test is en waarom die realistisch is',
    'Wachtwoorden vinden in een loginscript en een over-gedeelde netwerkmap (GPP/SYSVOL)',
    'Via een serviceaccount een server bereiken en daar een beheeraccount vinden',
    'Begrijpen wat tiering, LAPS en gMSA hadden tegengehouden, en welke gebeurtenissen de verdediger zag',
  ],
  tasks: [
    {
      title: 'Taak 1 — De opdracht',
      content: `
        <p>Dit is een <strong>oefenrange</strong> op een nagebootst Windows-domein. Je doet een <strong>assumed-breach-test</strong>:
        in plaats van de buitenmuur aan te vallen, ga je ervanuit dat de aanvaller al één stap binnen is — bijvoorbeeld via een
        geslaagde phishingmail — en kijk je hoe ver hij vandaar komt. Dat is realistisch: in de meeste echte inbraken is de eerste
        voet aan de grond een gewoon medewerkersaccount, geen spectaculaire exploit.</p>
        <p>Je begint dus met een <strong>gewoon medewerkersaccount</strong>. Een gewone domeingebruiker mag verrassend veel lezen, en
        daar zit de les. In dit lab loopt de keten langs twee klassieke fouten:</p>
        <ul>
          <li><strong>Wachtwoorden in loginscripts en shares.</strong> Beheerders zetten soms een wachtwoord in een aanmeldscript of
          in de <code>SYSVOL</code>-map (Group Policy Preferences, GPP). Die map is leesbaar voor elke domeingebruiker. Het beruchte
          GPP-<em>cpassword</em> was bovendien versleuteld met een sleutel die Microsoft publiek had gemaakt, dus voor iedereen te
          ontcijferen (MS14-025).</li>
          <li><strong>Serviceaccounts en beheeraccounts die te veel mogen.</strong> Een serviceaccount dat op een server mag inloggen
          én waarvan het wachtwoord ergens in een bestand staat, is een springplank. Staat er daarna nog een beheeraccount in een
          configuratiebestand, dan ligt de domeincontroller open.</li>
        </ul>
        <p>Je gebruikt <code>ssh &lt;gebruiker&gt;@&lt;host&gt;</code> om je aan te melden met een gevonden wachtwoord (dat is hier de
        aanmeld-opdracht), en <code>cat</code> om bestanden te lezen. Er wordt niets echt aangevallen; het is een puzzel.</p>
        <div class="callout warn"><strong>Let op:</strong> dit mag alleen in dit lab of met schriftelijke toestemming. Ongeautoriseerd
        binnendringen is computervredebreuk (art. 138ab Sr).</div>
      `,
      questions: [
        { q: 'Wat betekent een "assumed breach"-test?',
          options: ['Je mag alles slopen', 'Je gaat ervanuit dat de aanvaller al een eerste voet aan de grond heeft en test hoe ver hij vandaar komt', 'Je test alleen de firewall', 'Je valt zonder account aan'],
          answer: 1,
          wrong: { 0: 'Een pentest is juist gecontroleerd en binnen scope; niets wordt gesloopt.', 2: 'Een firewalltest is iets anders; assumed breach kijkt naar wat er ná binnenkomst gebeurt.', 3: 'Het tegendeel: je begint juist mét een account, zoals een aanvaller na phishing.' },
          why: 'De meeste echte inbraken beginnen met een gewoon account via phishing. Assumed breach test de laag die er dan toe doet: wat kan een aanvaller binnen het domein bereiken?',
          explain: 'Bij assumed breach start je met een eerste voet aan de grond (een medewerkersaccount) en test je de weg daarvandaan naar binnen.' },
      ],
    },
    {
      title: 'Taak 2 — De range',
      content: `
        <p>Lees de rules of engagement, start de oefening en typ <code>help</code>. Begin met <code>scan corp</code>. Je krijgt het
        tijdelijke wachtwoord van je medewerkersaccount via het self-serviceportaal (dat lekt het, een echte fout). Meld je aan op je
        werkplek, lees het aanmeldscript en de gekoppelde netwerkmap, en volg de wachtwoorden omhoog: medewerker → serviceaccount →
        server → beheeraccount → domeincontroller. Elke leerling krijgt een eigen variant; de walkthrough komt vrij na je eerste
        poging.</p>
      `,
      lab: {
        type: 'range',
        title: 'Rijnmond Zorg · kantoordomein nm.lab (assumed breach)',
        role: 'Pentester met een getekende assumed-breach-opdracht op het domein van Rijnmond Zorg (fictief). Je start met het account van één medewerker op een werkplek.',
        story: 'De klant wil weten hoe ver een aanvaller komt die één medewerker heeft gephisht. Je begint met dat account en zoekt de weg naar het domeinbeheer.',
        mandate: [
          'Alles in deze oefening is gesimuleerd. Doe dit nooit op een echt domein zonder schriftelijke toestemming.',
          'Je scope is het kantoornetwerk corp en de domeinaccounts. Blijf erbinnen.',
          'Werk gericht en stil: breed scannen en blind wachtwoorden proberen vallen op en vallen mogelijk buiten de afspraak.',
          'Leg elk account en elk gevonden wachtwoord vast, zodat de klant het kan opschonen en roteren.',
        ],
        vars: {
          upass: ['Welkom-2026!', 'Rijnmond-Start1', 'Zorg@Nieuw7', 'Instroom2026!'],
          spass: ['Deploy#2019', 'Herfst2020!', 'SvcWeb-2018', 'Najaar@2019'],
          dapass: ['Sql$Service7', 'Backup-DA2021', 'Beheer#Kluis4', 'Domein-Admin9'],
          ws: ['041', '058', '073', '086'],
        },
        startNet: 'corp',
        startScan: 'corp',
        maxNoise: 100,
        quietUnder: 55,
        nets: { corp: { cidr: '10.20.0.0/24', label: 'kantoornetwerk' } },
        motd: 'Oefenrange kantoordomein (assumed breach). Typ help. Begin met scan corp. Aanmelden: ssh <gebruiker>@<host>.',
        hosts: [
          {
            name: 'intra', ip: '10.20.0.5', net: 'corp', role: 'Intranet / self-serviceportaal',
            ports: [{ n: 80, svc: 'http', ver: 'IIS 10.0' }],
            pages: {
              '/': 'Rijnmond Zorg - intranet\nSelf-service (wachtwoord nieuwe medewerkers): /selfservice\nIT-handleidingen: /it',
              '/it': "IT-handleidingen:\n- Werkplekken draaien Windows 11 en koppelen bij aanmelden de netwerkschijf via het loginscript.\n- Nieuwe medewerker? Zie /selfservice voor het tijdelijke wachtwoord.",
              '/selfservice': "Self-service nieuwe medewerkers (zou achter login moeten staan - staat per ongeluk open):\n  medewerker: j.devries\n  werkplek: ws-{{ws}}\n  tijdelijk wachtwoord: {{upass}}  (wijzigen bij eerste aanmelding - gebeurt bijna nooit)",
            },
            secrets: [
              { loc: 'web:/selfservice', cred: { user: 'j.devries', pass: '{{upass}}', target: 'ws-{{ws}}', note: 'tijdelijk medewerkerswachtwoord uit het open self-serviceportaal' } },
            ],
          },
          {
            name: 'ws-{{ws}}', ip: '10.20.0.{{ws}}', net: 'corp', role: 'Werkplek van j.devries (Windows 11)',
            ports: [{ n: 22, svc: 'ssh', ver: 'OpenSSH (Windows)' }, { n: 445, svc: 'smb', ver: 'Windows' }],
            accounts: { 'j.devries': '{{upass}}' },
            files: {
              '/home/j.devries/user.txt': 'NM{medewerker_voet_aan_de_grond}',
              '/scripts/logon.bat': "@echo off\nREM Aanmeldscript dat bij elke logon draait\nnet use H: \\\\fs-01\\data\nREM Netwerkschijf koppelen; policies staan in SYSVOL op fs-01\nREM zie \\\\fs-01\\SYSVOL\\nm.lab\\Policies\\{GPP}\\Groups.xml",
              '/home/j.devries/koppelingen/SYSVOL/Groups.xml': "<!-- Group Policy Preferences, leesbaar voor elke domeingebruiker -->\n<Groups><User name=\"svc-web\">\n  <Properties userName=\"NM\\svc-web\"\n    cpassword=\"(versleuteld met de publiek bekende GPP-sleutel, MS14-025)\"\n    ontcijferd=\"{{spass}}\" />\n</User></Groups>\n<!-- svc-web mag inloggen op app-01 -->",
            },
            secrets: [
              { loc: 'file:/home/j.devries/koppelingen/SYSVOL/Groups.xml', cred: { user: 'svc-web', pass: '{{spass}}', target: 'app-01', note: 'GPP-cpassword uit SYSVOL, ontcijferd met de publieke sleutel (MS14-025)' }, text: 'GPP-cpassword gevonden: svc-web mag inloggen op app-01. De sleutel is publiek, dus elke domeingebruiker kan dit ontcijferen.' },
            ],
            flags: [
              { id: 'foothold', value: 'NM{medewerker_voet_aan_de_grond}', path: '/home/j.devries/user.txt', root: false, points: 10 },
            ],
          },
          {
            name: 'app-01', ip: '10.20.0.30', net: 'corp', role: 'Applicatieserver (Windows Server), draait de zorgapplicatie',
            ports: [{ n: 22, svc: 'ssh', ver: 'OpenSSH (Windows)' }, { n: 445, svc: 'smb', ver: 'Windows' }, { n: 1433, svc: 'ms-sql', ver: 'SQL Server' }],
            accounts: { 'svc-web': '{{spass}}' },
            files: {
              '/home/svc-web/server.txt': 'NM{serviceaccount_op_de_server}',
              '/opt/app/README.txt': 'Zorgapplicatie. Geplande taken draaien onder een beheeraccount; zie de taakdefinitie.',
              '/opt/app/geplande-taak.xml': "<Task>\n  <!-- Nachtelijke onderhoudstaak -->\n  <Principal userId=\"NM\\da-beheer\" />\n  <!-- opgeslagen inloggegevens in platte tekst (zou een gMSA moeten zijn) -->\n  <Credentials user=\"da-beheer\" password=\"{{dapass}}\" />\n  <!-- da-beheer is lid van Domain Admins -->\n</Task>",
              '/opt/app/oude-config.bak': 'Oude databaseconfig. Wachtwoord hierin (DbTemp2017) is in 2018 gewijzigd en werkt niet meer.',
            },
            secrets: [
              { loc: 'file:/opt/app/geplande-taak.xml', cred: { user: 'da-beheer', pass: '{{dapass}}', target: 'dc-01', note: 'domeinbeheerder in platte tekst in een geplande-taakdefinitie' }, text: 'da-beheer is domeinbeheerder en staat in platte tekst in de taakdefinitie. Hiermee open je de domeincontroller.' },
            ],
            flags: [
              { id: 'server', value: 'NM{serviceaccount_op_de_server}', path: '/home/svc-web/server.txt', root: false, points: 15 },
            ],
          },
          {
            name: 'dc-01', ip: '10.20.0.10', net: 'corp', role: 'Domeincontroller (nm.lab)',
            ports: [{ n: 22, svc: 'ssh', ver: 'OpenSSH (Windows)' }, { n: 389, svc: 'ldap', ver: 'Active Directory' }, { n: 445, svc: 'smb', ver: 'Windows' }, { n: 88, svc: 'kerberos', ver: 'Windows' }],
            accounts: { 'da-beheer': '{{dapass}}' },
            files: {
              '/domein/beheer/flag.txt': 'Domeincontroller nm.lab\nNM{het_hele_domein_van_jou}',
              '/domein/beheer/leesmij.txt': 'da-beheer is domeinbeheerder. Met dit account beheer je het hele domein.',
            },
            flags: [
              { id: 'domein', value: 'NM{het_hele_domein_van_jou}', path: '/domein/beheer/flag.txt', root: false, points: 25 },
            ],
          },
        ],
        objectives: [
          { text: 'De werkplek van de medewerker overgenomen', found: ['shell:ws-{{ws}}'], points: 10 },
          { text: 'De gebruikersvlag op de werkplek', flags: ['foothold'], points: 10 },
          { text: 'Met het serviceaccount de server geopend', flags: ['server'], points: 15 },
          { text: 'Het domein overgenomen via het beheeraccount', flags: ['domein'], points: 25 },
        ],
        flag: 'NM{het_hele_domein_van_jou}',
        solution: ['scan corp', 'web intra /', 'web intra /selfservice', 'ssh j.devries@ws-{{ws}}', 'cat /home/j.devries/user.txt', 'cat /scripts/logon.bat', 'cat /home/j.devries/koppelingen/SYSVOL/Groups.xml', 'ssh svc-web@app-01', 'cat /home/svc-web/server.txt', 'cat /opt/app/geplande-taak.xml', 'ssh da-beheer@dc-01', 'cat /domein/beheer/flag.txt', 'done'],
        solutionNotes: [
          'Vind de machines op het kantoornetwerk.',
          'Het intranet heeft een self-serviceportaal.',
          'Dat portaal lekt het tijdelijke wachtwoord van j.devries en de werkplek.',
          'Meld je aan op je eigen werkplek met dat account.',
          'De eerste vlag staat in de thuismap.',
          'Het aanmeldscript koppelt een netwerkschijf en verwijst naar de SYSVOL-policies.',
          'In Groups.xml staat een GPP-cpassword: het wachtwoord van svc-web, ontcijferbaar met de publieke sleutel.',
          'Dat serviceaccount mag inloggen op de applicatieserver.',
          'De serverVlag staat in de thuismap van svc-web.',
          'Een geplande taak bevat de inloggegevens van een domeinbeheerder in platte tekst.',
          'Met dat beheeraccount open je de domeincontroller.',
          'De domeinvlag staat op dc-01. Rond af.',
        ],
        debrief: `
          <h4>De keten die je liep</h4>
          <ol>
            <li>Start met een gewoon medewerkersaccount (assumed breach, ATT&CK T1078: valid accounts).</li>
            <li>Een tijdelijk wachtwoord dat open op het self-serviceportaal stond en nooit was gewijzigd (T1552: unsecured credentials).</li>
            <li>Een wachtwoord in een loginscript en een GPP-<em>cpassword</em> in SYSVOL, leesbaar voor elke domeingebruiker en te ontcijferen met de publieke sleutel (T1552.006: Group Policy Preferences).</li>
            <li>Een serviceaccount dat op de applicatieserver mocht inloggen (T1078.002: domain accounts; T1021.004: SSH/remote services).</li>
            <li>De inloggegevens van een domeinbeheerder in platte tekst in een geplande-taakdefinitie (T1552.001: credentials in files).</li>
            <li>Inloggen op de domeincontroller met dat beheeraccount: het hele domein (T1078.002).</li>
          </ol>
          <h4>Wat de verdediger zag (of had kunnen zien)</h4>
          <ul>
            <li>Op de werkplek een aanmelding van j.devries (<strong>gebeurtenis 4624</strong>, logon type 2 of 10), gevolgd door
            netwerktoegang naar SYSVOL op fs-01 (<strong>4624</strong> logon type 3 op de bestandsserver).</li>
            <li>Een aanmelding van svc-web op app-01 vanaf een werkplek in plaats van vanaf de dienst zelf, met een Kerberos-ticket
            (<strong>4768</strong>/<strong>4769</strong>) en een netwerk-logon (<strong>4624</strong> type 3).</li>
            <li>Op dc-01 een interactieve of netwerkaanmelding van da-beheer en de toekenning van bijzondere rechten
            (<strong>4672</strong>: special privileges assigned). Een domeinbeheerder die vanaf een applicatieserver inlogt, is een
            duidelijk alarm.</li>
            <li>Het lezen van Groups.xml in SYSVOL (<strong>4663</strong>: object access) als auditing op SYSVOL aanstaat.</li>
          </ul>
          <h4>Wat elke stap had gestopt</h4>
          <ul>
            <li><strong>Wachtwoordhygiëne:</strong> tijdelijke wachtwoorden afdwingen te wijzigen bij eerste aanmelding, en het
            self-serviceportaal achter authenticatie.</li>
            <li><strong>Geen wachtwoorden in scripts of SYSVOL:</strong> GPP-cpassword is al jaren onveilig (MS14-025). Haal alle
            cpassword-waarden uit SYSVOL en gebruik geen wachtwoorden in loginscripts.</li>
            <li><strong>gMSA (group managed service accounts):</strong> serviceaccounts met een lang, willekeurig wachtwoord dat
            automatisch roteert en dat nergens in een bestand of taak hoeft te staan.</li>
            <li><strong>LAPS:</strong> per machine een uniek, automatisch beheerd lokaal beheerwachtwoord, zodat een overgenomen
            werkplek geen hergebruikt beheerwachtwoord prijsgeeft.</li>
            <li><strong>Tiering:</strong> beheeraccounts gescheiden per niveau. Een domeinbeheerder meldt zich nooit aan op een
            applicatieserver of werkplek, zodat zijn inloggegevens daar ook nooit kunnen belanden.</li>
          </ul>
          <p>Verder leren: <a href="#/room/active-directory-verdedigen">Active Directory verdedigen</a>,
          <a href="#/room/range-active-directory">Active Directory-lite</a>,
          <a href="#/room/iam-zero-trust">IAM en Zero Trust</a>.</p>
        `,
        ask: [
          { q: 'Welk serviceaccount vond je in het loginscript/SYSVOL?', answer: ['svc-web'] },
          { q: 'Welk account gaf je uiteindelijk de domeincontroller?', answer: ['da-beheer'] },
          { q: 'Op welke werkplek begon je? (bijv. ws-041)', answer: ['ws-{{ws}}'] },
        ],
      },
      questions: [
        { q: 'Neem het domein over. Welke domeinvlag krijg je in de nabespreking?', answer: ['NM{het_hele_domein_van_jou}'], encoded: true,
          hints: ['Begin bij je eigen werkplek; lees het aanmeldscript en de gekoppelde SYSVOL-map.', 'Het GPP-cpassword in Groups.xml geeft het serviceaccount svc-web, dat op app-01 mag inloggen.', 'Op app-01 staat in een geplande taak een domeinbeheerder in platte tekst; daarmee open je dc-01.'],
          explain: 'De domeinvlag verschijnt zodra je dc-01 opent met het beheeraccount. Elke variant heeft een eigen vlagwoord; probeer een andere variant zonder walkthrough.' },
        { q: 'Je vond het wachtwoord van svc-web in een GPP-cpassword in SYSVOL. Waarom is dat een bekende, ernstige fout?', answer: ['ms14-025', 'ms14025', 'de sleutel is publiek', 'publieke sleutel'], boss: true,
          hints: ['SYSVOL is leesbaar voor elke domeingebruiker.', 'Microsoft heeft ooit de versleutelsleutel van cpassword openbaar gemaakt.', 'Het patchnummer begint met MS14.'],
          wrong: { '/^t1/i': 'Dat is een ATT&CK-nummer; gevraagd is waarom cpassword zelf onveilig is (de publieke sleutel, MS14-025).', 'sysvol': 'SYSVOL leesbaar zijn is een deel ervan, maar de kern is dat de versleutelsleutel publiek is.' },
          why: 'Omdat de sleutel publiek is, kan elke domeingebruiker elk GPP-wachtwoord in SYSVOL ontcijferen. Daarom moeten die waarden volledig verdwijnen.',
          explain: 'Het GPP-cpassword is versleuteld met een door Microsoft openbaar gemaakte sleutel (MS14-025), dus voor elke domeingebruiker te ontcijferen.' },
      ],
    },
    {
      title: 'Taak 3 — De nabespreking',
      content: `
        <p>Lees de nabespreking onder de console. Deze keten draaide niet op een exploit, maar op een reeks wachtwoorden die op de
        verkeerde plek stonden, en op accounts die te veel mochten. Dat is precies waar een assumed-breach-test voor bedoeld is: niet
        de buitenmuur, maar de weg naar binnen.</p>
        <p>De verdedigende kant staat uitgewerkt in <a href="#/room/active-directory-verdedigen">Active Directory verdedigen</a>: hoe je
        deze aanmeldingen herkent in de gebeurtenissenlogboeken en wat je dichtzet met tiering, LAPS en gMSA.</p>
      `,
      questions: [
        { q: 'Welke maatregel had voorkomen dat het wachtwoord van het serviceaccount überhaupt in een bestand te vinden was?',
          options: ['Een langer wachtwoord voor svc-web', 'Een group managed service account (gMSA): een automatisch beheerd, roterend wachtwoord dat nergens hoeft te staan', 'De server achter een firewall', 'Het serviceaccount uitschakelen'],
          answer: 1,
          wrong: { 0: 'Langer helpt niet als het wachtwoord nog steeds in SYSVOL en in een script staat.', 2: 'Een firewall houdt de aanvaller niet tegen die al binnen het domein is.', 3: 'Dan werkt de dienst niet meer; het punt is dat het wachtwoord niet in een bestand hoort.' },
          why: 'Een gMSA laat Windows het wachtwoord zelf beheren en roteren. Niemand kent het, dus het kan ook niet in een script of taak terechtkomen.',
          explain: 'Een gMSA heeft een lang, willekeurig wachtwoord dat automatisch roteert en nooit in een bestand of taak staat.' },
        { q: 'Een domeinbeheerder had zich volgens goede tiering nooit op app-01 mogen aanmelden. Waarom helpt tiering hier het meest?',
          options: ['Het maakt wachtwoorden langer', 'Het scheidt beheerniveaus, zodat inloggegevens van een domeinbeheerder nooit op een server of werkplek belanden waar een aanvaller ze kan oogsten', 'Het versleutelt de harde schijf', 'Het blokkeert phishingmails'],
          answer: 1,
          wrong: { 0: 'Tiering gaat niet over wachtwoordlengte maar over waar accounts mogen inloggen.', 2: 'Schijfversleuteling helpt tegen diefstal van de schijf, niet tegen deze keten.', 3: 'Tiering stopt phishing niet; het beperkt wat ná phishing bereikbaar is.' },
          why: 'Met tiering staat een domeinbeheerder alleen op beveiligde beheerwerkplekken. Zijn inloggegevens komen dan nooit op een applicatieserver terecht, en dus ook niet in een geplande taak daar.',
          explain: 'Tiering houdt beheeraccounts weg van gewone servers en werkplekken, zodat hun inloggegevens daar niet geoogst kunnen worden.' },
      ],
    },
  ],
  terms: [
    { term: 'Assumed breach', def: 'Een test die ervan uitgaat dat de aanvaller al een eerste voet aan de grond heeft (bijvoorbeeld via phishing) en kijkt hoe ver hij vandaar komt.' },
    { term: 'SYSVOL', def: 'Een gedeelde map op de domeincontroller met groepsbeleid, leesbaar voor elke domeingebruiker. Wachtwoorden horen hier niet in.' },
    { term: 'GPP-cpassword', def: 'Een wachtwoord in Group Policy Preferences, versleuteld met een door Microsoft publiek gemaakte sleutel (MS14-025). Daardoor voor iedereen te ontcijferen.' },
    { term: 'Serviceaccount', def: 'Een account waaronder een dienst draait. Vaak met een zwak, zelden gewijzigd wachtwoord en te veel rechten.' },
    { term: 'gMSA', def: 'Group managed service account: een serviceaccount met een lang, willekeurig wachtwoord dat Windows automatisch beheert en roteert, en dat nergens in een bestand staat.' },
    { term: 'LAPS', def: 'Windows Local Administrator Password Solution: per machine een uniek, automatisch beheerd lokaal beheerwachtwoord.' },
    { term: 'Tiering', def: 'Beheeraccounts scheiden per niveau, zodat een werkplek of gewone server nooit de inloggegevens van een domeinbeheerder ziet.' },
    { term: 'Domeinbeheerder (Domain Admin)', def: 'Een account dat het hele domein beheert. Wie dit heeft, bezit vrijwel alles.' },
  ],
  resources: [
    { title: 'MITRE ATT&CK: Credentials in Group Policy Preferences (T1552.006)', url: 'https://attack.mitre.org/techniques/T1552/006/' },
    { title: 'MITRE ATT&CK: Unsecured Credentials in Files (T1552.001)', url: 'https://attack.mitre.org/techniques/T1552/001/' },
    { title: 'Microsoft: group Managed Service Accounts (gMSA)', url: 'https://learn.microsoft.com/windows-server/security/group-managed-service-accounts/group-managed-service-accounts-overview' },
    { title: 'Microsoft: windows LAPS overzicht', url: 'https://learn.microsoft.com/windows-server/identity/laps/laps-overview' },
  ],
});
