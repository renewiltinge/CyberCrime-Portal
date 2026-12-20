/* Room: Windows en Active Directory door de ogen van een aanvaller (leerpad Ethical hacker) */
CS.registerRoom({
  id: 'eh-windows-ad-aanval',
  path: 'ethical-hacker',
  order: 7,
  title: 'Windows en Active Directory door de ogen van een aanvaller',
  difficulty: 'Moeilijk',
  level: 'Gevorderd',
  checked: '2026-12-17',
  minutes: 110,
  summary: 'Hoe denkt een aanvaller op een Windows-netwerk? Je enumereert een werkstation, herkent service- en token-misconfiguraties, en begrijpt de klassieke AD-aanvallen (Kerberoasting, AS-REP roasting, pass-the-hash, ACL-misbruik) als principe. Bij elke techniek de MITRE ATT&CK-ID, de detectie en de verdediging.',
  objectives: [
    'Een Windows-werkstation lokaal enumereren: identiteit en privileges, systeeminfo, services en geplande taken',
    'Drie service-misconfiguraties herkennen (unquoted service path, zwakke servicerechten, AlwaysInstallElevated) en weten waarom ze rechten verhogen',
    'De AD-aanvallen Kerberoasting, AS-REP roasting, pass-the-hash en ACL-misbruik uitleggen als principe, met de onderliggende zwakte',
    'Bij elke techniek de MITRE ATT&CK-ID en de detectie (relevante Windows event-ID\'s) benoemen',
    'De verdediging plaatsen: tiering, LAPS, gMSA, Protected Users en sterke serviceaccountwachtwoorden',
  ],
  tasks: [
    {
      title: 'Taak 1 — Lokale enumeratie op Windows',
      tryFirst: true,
      intro: `<p>Je hebt via een getekende opdracht een shell als de gewone domeingebruiker <code>m.dekker</code> op het
        werkstation <strong>WS-0421</strong> van Hoeksema Techniek (fictief). Voor je iets anders doet, wil je weten: wie
        ben ik, wat mag ik, en wat draait hier? Werk in de PowerShell-terminal de enumeratie af. De opdrachten staan in de
        uitleg; probeer eerst zelf te bedenken wat je wilt weten.</p>`,
      content: `
        <p>Op Windows begin je net als op Linux met de vraag <strong>wie ben ik en wat mag ik</strong>. De eerste
        opdracht is <code>whoami /priv</code>: die toont je <em>privileges</em>, de fijnmazige rechten die losstaan van
        je groepslidmaatschap. De meeste staan op <code>Disabled</code>, maar een paar zijn goud waard voor een
        aanvaller. <code>SeImpersonatePrivilege</code> bijvoorbeeld (daarover meer in taak 3). Met
        <code>whoami /groups</code> zie je je groepen, en met <code>whoami /all</code> alles samen.</p>

        <h3>Het systeem en zijn plekken</h3>
        <ul>
          <li><code>systeminfo</code>: versie, build, domein en, nuttig, welke patches (hotfixes) geïnstalleerd zijn. Een
          build zonder recente updates kan een bekende lokale kwetsbaarheid hebben.</li>
          <li><code>Get-Service</code> en <code>Get-CimInstance Win32_Service</code>: welke diensten draaien, als welk
          account, en vanaf welk pad. Hier zit vaak de weg omhoog (taak 2).</li>
          <li><code>Get-ScheduledTask</code> / <code>schtasks /query</code>: geplande taken, net als cron op Linux.</li>
          <li>Opgeslagen inloggegevens: <code>cmdkey /list</code> (bewaarde wachtwoorden), het register
          (<code>HKLM</code>-sleutels zoals <em>winlogon</em> AutoAdminLogon), en <em>unattend</em>- of
          <em>sysprep</em>-bestanden van een onbeheerde installatie.</li>
        </ul>

        <h3>Denken in lagen</h3>
        <p>Op een domein zijn er twee soorten rechten door elkaar: <strong>lokaal</strong> (op deze computer) en in het
        <strong>domein</strong> (Active Directory). Je kunt lokaal administrator worden zonder iets in het domein te
        kunnen, en andersom. Een aanvaller wil uiteindelijk vaak naar het domein, maar begint lokaal: een lokale admin
        kan wachtwoorden en tokens uit het geheugen halen die wél domeinrechten geven.</p>

        <div class="callout warn"><strong>Let op:</strong> deze technieken oefen je uitsluitend in dit lab of op
        systemen met schriftelijke toestemming. Zonder toestemming binnendringen is computervredebreuk (art. 138ab Sr).</div>
        <p>Typ in de terminal hieronder: <code>whoami /priv</code>, <code>whoami /groups</code>, <code>systeminfo</code>,
        <code>Get-CimInstance Win32_Service | Select Name, StartName, PathName</code>, <code>cmdkey /list</code>.</p>
      `,
      lab: {
        type: 'terminal',
        shell: 'powershell',
        user: 'm.dekker',
        host: 'WS-0421',
        motd: 'Hoeksema Techniek · WS-0421 (fictief, oefenomgeving). PS-sessie als HOEKSEMA\\m.dekker. De opdrachten uit de taak zijn vooraf ingesteld; typ ze precies over.',
        commands: {
          'whoami': 'hoeksema\\m.dekker',
          'whoami /priv': `PRIVILEGES INFORMATION
----------------------

Privilege Name                Description                          State
============================= ==================================== ========
SeImpersonatePrivilege        Impersonate a client after auth      Enabled
SeChangeNotifyPrivilege       Bypass traverse checking             Enabled
SeIncreaseWorkingSetPrivilege Increase a process working set       Disabled
SeTimeZonePrivilege           Change the time zone                 Disabled`,
          'whoami /groups': `GROUP INFORMATION
-----------------

Group Name                             Type             Attributes
====================================== ================ ==================================================
Everyone                               Well-known group Mandatory group, Enabled by default, Enabled group
BUILTIN\\Users                          Alias            Mandatory group, Enabled by default, Enabled group
HOEKSEMA\\Domain Users                  Group            Mandatory group, Enabled by default, Enabled group
HOEKSEMA\\Servicedesk                   Group            Mandatory group, Enabled by default, Enabled group
NT AUTHORITY\\Authenticated Users       Well-known group Mandatory group, Enabled by default, Enabled group`,
          'whoami /all': `USER INFORMATION
----------------
User Name         SID
================= ==============================================
hoeksema\\m.dekker S-1-5-21-1912...-1104

(gebruik whoami /priv en whoami /groups voor de details)`,
          'systeminfo': `Host Name:                 WS-0421
OS Name:                   Microsoft Windows 11 Pro
OS Version:                10.0.22631 N/A Build 22631
OS Manufacturer:           Microsoft Corporation
System Type:               x64-based PC
Domain:                    hoeksema.nm.lab
Logon Server:              \\\\DC01
Hotfix(s):                 3 Hotfix(s) Installed.
                           [01]: KB5048667
                           [02]: KB5048685
                           [03]: KB5046633`,
          'get-service': `Status   Name               DisplayName
------   ----               -----------
Running  BackupHelper       Hoeksema Backup Helper
Running  Spooler            Print Spooler
Running  W32Time            Windows Time
Stopped  WSearch            Windows Search`,
          'get-ciminstance win32_service | select name, startname, pathname': `Name          StartName            PathName
----          ---------            --------
BackupHelper  LocalSystem         C:\\Program Files\\Hoeksema Backup\\backup helper.exe
Spooler       LocalSystem         C:\\Windows\\System32\\spoolsv.exe
W32Time       LocalService        C:\\Windows\\System32\\svchost.exe -k LocalService
UpdaterSvc    LocalSystem         "C:\\Program Files\\Hoeksema\\Updater\\updater.exe"`,
          'cmdkey /list': `Currently stored credentials:

    Target: Domain:interactive=HOEKSEMA\\svc-backup
    Type: Domain Password
    User: HOEKSEMA\\svc-backup`,
          'reg query "hklm\\software\\policies\\microsoft\\windows\\installer"': `HKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\Microsoft\\Windows\\Installer
    AlwaysInstallElevated    REG_DWORD    0x1`,
          'reg query "hkcu\\software\\policies\\microsoft\\windows\\installer"': `HKEY_CURRENT_USER\\SOFTWARE\\Policies\\Microsoft\\Windows\\Installer
    AlwaysInstallElevated    REG_DWORD    0x1`,
          'icacls "c:\\program files\\hoeksema backup\\backup helper.exe"': `C:\\Program Files\\Hoeksema Backup\\backup helper.exe BUILTIN\\Users:(F)
                                                     HOEKSEMA\\Servicedesk:(M)
                                                     NT AUTHORITY\\SYSTEM:(F)
                                                     BUILTIN\\Administrators:(F)

Successfully processed 1 files; Failed processing 0 files`,
        },
      },
      questions: [
        { q: 'Welk privilege in de uitvoer van whoami /priv is voor een aanvaller het meest interessant?', answer: ['SeImpersonatePrivilege', 'SeImpersonate'],
          hints: ['Twee staan op Enabled.', 'SeChangeNotify heeft bijna iedereen; het andere Enabled-privilege is zeldzamer en gaat over het nadoen van een andere gebruiker.'],
          wrong: { 'SeChangeNotifyPrivilege': 'Dat heeft vrijwel elke gebruiker; het is niet bijzonder.', 'SeTimeZonePrivilege': 'Die staat Disabled en levert geen rechten op.' },
          explain: 'SeImpersonatePrivilege laat een proces de identiteit van een andere (vaak hogere) gebruiker aannemen. Serviceaccounts hebben het vaak; voor een aanvaller is het een bekende weg naar SYSTEM.' },
        { q: 'Welk serviceaccount staat opgeslagen in de Windows-wachtwoordkluis volgens cmdkey /list?', answer: ['svc-backup', 'HOEKSEMA\\svc-backup', 'hoeksema\\svc-backup'],
          hints: ['Kijk bij Target of User.', 'De naam begint met svc-.'],
          explain: 'cmdkey /list toont bewaarde inloggegevens; hier HOEKSEMA\\svc-backup. Zulke opgeslagen credentials zijn een geliefd doelwit (ATT&CK T1555).' },
        { q: 'Je ziet dat de domeinnaam hoeksema.nm.lab is en de logon server DC01. Wat is DC01?', options: [
            'Het werkstation waarop je zit',
            'De domeincontroller: de server die Active Directory en de aanmeldingen beheert',
            'Een printer',
            'Een back-upschijf'],
          answer: 1,
          wrong: { 0: 'Dat is WS-0421; DC01 is een aparte server.', 2: 'Een logon server is geen printer.', 3: 'De logon server verwerkt aanmeldingen, niet back-ups.' },
          explain: 'De Logon Server is de domeincontroller. Die beheert AD en is het uiteindelijke doelwit van de meeste domeinaanvallen.' },
      ],
    },
    {
      title: 'Taak 2 — Service-misconfiguraties',
      content: `
        <p>Een Windows-dienst (service) draait meestal onder een machtig account: <code>LocalSystem</code>,
        <code>NetworkService</code> of een serviceaccount. Als een gewone gebruiker kan beïnvloeden <em>wat</em> zo'n
        dienst uitvoert, draait zijn code met die machtige rechten. Drie klassieke misconfiguraties.</p>

        <h3>1. Unquoted service path</h3>
        <p>Een dienst start vanaf een pad als <code>C:\\Program Files\\Hoeksema Backup\\backup helper.exe</code>. Staat dat
        pad in het register <strong>zonder aanhalingstekens</strong>, dan raakt Windows in de war door de spaties. Het
        probeert achtereenvolgens <code>C:\\Program.exe</code>, <code>C:\\Program Files\\Hoeksema.exe</code>, enzovoort,
        vóór het juiste bestand. Kan een gebruiker in zo'n tussenmap schrijven, dan wordt zijn bestand als de dienst
        gestart. Je herkent het doordat het <code>PathName</code> met spaties <em>niet</em> tussen aanhalingstekens staat
        (vergelijk in taak 1 <code>UpdaterSvc</code>, mét quotes, en <code>BackupHelper</code>, zónder).</p>
        <ul>
          <li><strong>ATT&amp;CK:</strong> T1574.009 (Path Interception by Unquoted Path).</li>
          <li><strong>Detectie:</strong> een nieuw .exe in een ongebruikelijke map, event 4688 (procescreatie) waarbij een
          dienst een onverwacht pad start, en event 7045/7036 rond services.</li>
          <li><strong>Fix:</strong> zet servicepaden tussen aanhalingstekens; beperk schrijfrechten op <code>Program
          Files</code>-mappen.</li>
        </ul>

        <h3>2. Zwakke servicerechten</h3>
        <p>Zelfs met een net pad kan het misgaan als de <strong>rechten op de dienst of op het uitvoerbare bestand</strong>
        te ruim zijn. In taak 1 gaf <code>icacls</code> op <code>backup helper.exe</code> aan dat
        <code>BUILTIN\\Users</code> volledige rechten (F) heeft. Wie het bestand mag vervangen, of de dienst mag
        herconfigureren om een ander programma te starten, bepaalt wat er als <code>LocalSystem</code> draait.</p>
        <ul>
          <li><strong>ATT&amp;CK:</strong> T1574.010 (Services File Permissions Weakness) en T1574.011 (Services Registry
          Permissions Weakness).</li>
          <li><strong>Detectie:</strong> wijziging van een servicebinary of serviceconfiguratie (event 7045/4697 bij
          installatie, file-integrity-monitoring op de binary).</li>
          <li><strong>Fix:</strong> strakke NTFS-rechten op servicebinaries (alleen beheerders schrijven) en op de
          serviceconfiguratie.</li>
        </ul>

        <h3>3. AlwaysInstallElevated</h3>
        <p>Deze instelling (een groepsbeleid) laat MSI-installatiepakketten met <strong>SYSTEM-rechten</strong> draaien,
        ook als een gewone gebruiker ze start. Het is alleen gevaarlijk als hij op <em>twee</em> plekken aan staat:
        <code>HKLM</code> én <code>HKCU</code>. In taak 1 gaf <code>reg query</code> op beide
        <code>AlwaysInstallElevated = 0x1</code>. Een aanvaller maakt dan een eigen MSI dat bij installatie als SYSTEM
        draait. Je hoeft dat hier niet te doen; het punt is de instelling herkennen en de voorwaarde (beide sleutels)
        begrijpen.</p>
        <ul>
          <li><strong>ATT&amp;CK:</strong> T1548 (Abuse Elevation Control Mechanism).</li>
          <li><strong>Detectie:</strong> installatie van een onbekend MSI, msiexec dat als SYSTEM een child-proces start
          (event 4688).</li>
          <li><strong>Fix:</strong> zet AlwaysInstallElevated nergens aan; het heeft bijna nooit een legitieme reden.</li>
        </ul>

        <div class="callout info"><strong>De rode draad:</strong> steeds geldt dezelfde vraag als bij Linux-cron:
        <em>kan een laagbevoorrechte gebruiker beïnvloeden wat een hoogbevoorrecht proces uitvoert?</em> Pad, rechten en
        beleid zijn de drie plekken waar dat misgaat.</div>
      `,
      questions: [
        { q: 'Welke dienst uit taak 1 is kwetsbaar voor een unquoted service path?', options: [
            'UpdaterSvc, want het pad staat tussen aanhalingstekens',
            'BackupHelper, want het pad bevat spaties en staat niet tussen aanhalingstekens',
            'W32Time, want het draait als LocalService',
            'Spooler, want die staat altijd aan'],
          answer: 1,
          wrong: { 0: 'Juist omdat UpdaterSvc quotes heeft, is dat pad veilig.', 2: 'Het account is niet het probleem; het ontbreken van quotes bij spaties is het.', 3: 'De Spooler heeft een pad zonder spaties in System32; geen unquoted-pathprobleem hier.' },
          why: 'Dit onderscheid (wel of geen quotes bij een pad met spaties) is in de praktijk in één oogopslag te zien en een veelgemaakte fout.',
          explain: 'BackupHelper: C:\\Program Files\\Hoeksema Backup\\backup helper.exe zonder aanhalingstekens. Windows probeert dan tussenpaden als C:\\Program Files\\Hoeksema.exe.' },
        { q: 'Welke ATT&CK-techniek hoort bij een unquoted service path? (ID)', answer: ['T1574.009', 't1574.009'],
          hints: ['Het valt onder Hijack Execution Flow, T1574.', 'De subtechniek heet Path Interception by Unquoted Path.'],
          wrong: { 't1574.010': 'Dat is Services File Permissions Weakness (zwakke rechten), niet het unquoted pad.', 't1574': 'Dat is de hoofdtechniek; gevraagd is de subtechniek.' },
          explain: 'T1574.009 Path Interception by Unquoted Path.' },
        { q: 'Onder welke voorwaarde is AlwaysInstallElevated misbruikbaar?', options: [
            'Als de sleutel alleen in HKCU staat',
            'Als de sleutel op 0x1 staat in zowel HKLM als HKCU',
            'Als er geen antivirus draait',
            'Als de gebruiker lokaal administrator is'],
          answer: 1,
          wrong: { 0: 'Eén van de twee is niet genoeg; Windows eist beide sleutels.', 2: 'Antivirus staat er los van; de instelling zelf is het probleem.', 3: 'Dan heb je de instelling niet nodig; de truc is juist voor niet-admins.' },
          explain: 'AlwaysInstallElevated werkt alleen als beide registersleutels (HKLM en HKCU) op 0x1 staan. Dan draait een MSI als SYSTEM.' },
      ],
    },
    {
      title: 'Taak 3 — Token-privileges en opgeslagen wachtwoorden',
      content: `
        <p>Windows regelt "wie ben je" met <strong>tokens</strong>: elk proces draagt een token met je identiteit en je
        privileges. Sommige privileges laten een proces het token van een <em>ander</em> nabootsen.</p>

        <h3>SeImpersonate als begrip</h3>
        <p><code>SeImpersonatePrivilege</code> laat een proces de identiteit aannemen van een client die er verbinding mee
        maakt. Dat is nuttig: een webserver die namens een ingelogde gebruiker een bestand opent, gebruikt het. Maar een
        serviceaccount met dit privilege kan, als het een proces met een hoger token (zoals SYSTEM) kan laten verbinden,
        dat token overnemen. Deze familie technieken staat bekend onder bijnamen als de "potato"-aanvallen. Je hoeft het
        hier niet uit te voeren; onthoud het principe: <strong>een serviceaccount met SeImpersonate is één stap van
        SYSTEM af</strong>. Daarom draaien webservers en databases waar het kan onder accounts met zo min mogelijk
        privileges.</p>
        <ul>
          <li><strong>ATT&amp;CK:</strong> T1134 (Access Token Manipulation), subtechniek T1134.001 (Token
          Impersonation/Theft).</li>
          <li><strong>Detectie:</strong> event 4672 (bijzondere privileges toegekend bij aanmelding) voor onverwachte
          accounts, en een serviceaccount dat plots een proces als SYSTEM start (event 4688).</li>
          <li><strong>Fix:</strong> geef serviceaccounts alleen de privileges die ze nodig hebben; gebruik gMSA (taak 6)
          en Virtual/Managed Service Accounts die dit netjes afbakenen.</li>
        </ul>

        <h3>Waar wachtwoorden op Windows liggen</h3>
        <p>Net als op Linux slingeren er geheimen rond, alleen op andere plekken:</p>
        <ul>
          <li><strong>Credential Manager</strong> (<code>cmdkey /list</code>): bewaarde wachtwoorden en RDP-logins.</li>
          <li><strong>Register</strong>: AutoAdminLogon (winlogon), opgeslagen VNC/putty-wachtwoorden.</li>
          <li><strong>Onbeheerde installatiebestanden</strong>: <code>unattend.xml</code>, <code>sysprep.xml</code>,
          <code>Autounattend.xml</code> met een lokaal-adminwachtwoord.</li>
          <li><strong>Groepsbeleidsvoorkeuren (GPP)</strong>: de oude <code>Groups.xml</code> op SYSVOL bevatte een
          versleuteld wachtwoord waarvan de sleutel openbaar is (MS14-025). Historisch, maar je komt het nog tegen.</li>
          <li><strong>LSASS-geheugen</strong>: op een machine waar je lokaal admin bent, staan in het
          <code>lsass</code>-proces hashes en soms wachtwoorden van ingelogde gebruikers. Dit uitlezen is
          <strong>T1003.001 (LSASS Memory)</strong> en de meest bewaakte handeling op een goed verdedigd netwerk.</li>
        </ul>
        <p>Een gevonden hash of wachtwoord is zelden het eindpunt; het is de brandstof voor de domeinaanvallen in taak 4.</p>
      `,
      questions: [
        { q: 'Waarom is een serviceaccount met SeImpersonatePrivilege een risico?', options: [
            'Omdat het account daardoor trager werkt',
            'Omdat het de identiteit van een verbindend proces kan nabootsen en zo een hoger token (zoals SYSTEM) kan overnemen',
            'Omdat het account geen wachtwoord meer nodig heeft',
            'Omdat het privilege de firewall uitschakelt'],
          answer: 1,
          wrong: { 0: 'Snelheid speelt geen rol.', 2: 'Het account houdt gewoon een wachtwoord; het privilege gaat over tokens.', 3: 'Met de firewall heeft het niets te maken.' },
          why: 'Veel webservers en databases draaien standaard onder accounts met SeImpersonate. Dat is precies waarom die accounts het meest misbruikt worden.',
          explain: 'Met SeImpersonate kan een proces een hoger token nabootsen; daarmee is SYSTEM vaak maar één stap weg.' },
        { q: 'Welk Windows-proces bevat op een machine met lokale adminrechten hashes en soms wachtwoorden van ingelogde gebruikers?', answer: ['lsass', 'lsass.exe'],
          hints: ['Het is de Local Security Authority Subsystem Service.', 'De procesnaam is vijf letters, eindigt op .exe.'],
          wrong: { 'winlogon': 'winlogon start de aanmelding, maar de credentials in het geheugen zitten in een ander proces.', 'svchost': 'svchost host veel diensten, maar is niet dé plek voor de credentials.' },
          explain: 'LSASS beheert aanmeldingen en houdt credentials in het geheugen. Het uitlezen is ATT&CK T1003.001.' },
        { q: 'Welk event-ID wijst op het toekennen van bijzondere privileges bij een aanmelding en helpt token-misbruik te detecteren?', answer: ['4672'],
          hints: ['Het ligt vlak bij 4624 (geslaagde aanmelding).', 'Het is 46 zeventig-iets.'],
          wrong: { '4624': 'Dat is een geslaagde aanmelding in het algemeen; 4672 gaat specifiek over bijzondere privileges.', '4688': 'Dat is procescreatie, nuttig maar niet het privilege-event.' },
          explain: 'Event 4672 (Special privileges assigned to new logon) markeert aanmeldingen met machtige privileges, zoals SeImpersonate of SeDebug.' },
      ],
    },
    {
      title: 'Taak 4 — Active Directory door de ogen van een aanvaller',
      content: `
        <p>Active Directory is de sleutelbos van bijna elk Windows-netwerk. Een aanvaller die lokaal binnen is, wil de
        structuur van het domein begrijpen en zoeken naar een <strong>pad</strong> van zijn lage account naar iets
        machtigs. Dit is denkwerk, geen knoppenwerk.</p>

        <h3>Domeinenumeratie en BloodHound-denken</h3>
        <p>Met gewone domeinrechten kun je al veel opvragen: gebruikers (<code>net user /domain</code>), groepen
        (<code>net group /domain</code>), computers en, belangrijk, <em>wie waar beheerder op is</em>. Het hulpmiddel
        <strong>BloodHound</strong> verzamelt die relaties en tekent ze als een grafiek. De kern is het idee van een
        <strong>aanvalspad</strong>: niet "ben ik domain admin?", maar "welke keten van lidmaatschappen, sessies en
        rechten brengt me daar?". Bijvoorbeeld: m.dekker zit in Servicedesk, Servicedesk mag het wachtwoord van
        svc-backup resetten, svc-backup is lokaal admin op de back-upserver, waar een domain admin is ingelogd. Elke
        schakel is onschuldig; de keten niet. ATT&amp;CK: T1087.002 (Domain Account Discovery), T1069.002 (Domain Groups).</p>

        <h3>Kerberoasting (principe)</h3>
        <p>In een domein krijg je bij het benaderen van een dienst een <em>service ticket</em> (Kerberos). Dat ticket is
        versleuteld met de wachtwoordhash van het <strong>serviceaccount</strong> achter die dienst. Elke
        geauthenticeerde gebruiker mag zulke tickets opvragen. Een aanvaller vraagt de tickets op van accounts met een
        <em>SPN</em> (serviceaccounts) en probeert offline het wachtwoord te raden door te testen welk wachtwoord het
        ticket correct ontsleutelt. De zwakte is dus niet Kerberos zelf, maar een <strong>zwak, zelden gewijzigd
        serviceaccountwachtwoord</strong>. Vraag je tickets met het oude, zwakke <code>RC4</code>-type (encryptietype
        <code>0x17</code>), dan gaat het kraken sneller.</p>
        <ul>
          <li><strong>ATT&amp;CK:</strong> T1558.003 (Kerberoasting).</li>
          <li><strong>Detectie:</strong> event <strong>4769</strong> (service ticket aangevraagd), vooral veel
          verschillende diensten vanaf één account kort na elkaar, en tickets met <code>Ticket Encryption Type 0x17</code>
          (RC4) waar je AES (0x12) verwacht. Een honeypot-serviceaccount dat niemand gebruikt, is een sterk signaal:
          elke 4769 ervoor is verdacht.</li>
          <li><strong>Fix:</strong> lange, willekeurige serviceaccountwachtwoorden (25+ tekens) of gMSA, en AES
          afdwingen. Zie <a href="#/room/active-directory-verdedigen">Active Directory verdedigen</a> voor de detectie
          in detail.</li>
        </ul>

        <h3>AS-REP roasting (principe)</h3>
        <p>Normaal moet je bij het begin van Kerberos (de <em>pre-authenticatie</em>) bewijzen dat je het wachtwoord
        kent. Staat voor een account <strong>"Kerberos pre-authentication niet vereist"</strong> aan, dan geeft de
        domeincontroller zonder bewijs een antwoord terug dat met de wachtwoordhash van dat account is versleuteld. Dat
        antwoord is, net als bij Kerberoasting, offline te kraken. De zwakte is de uitgezette pre-auth plus een zwak
        wachtwoord.</p>
        <ul>
          <li><strong>ATT&amp;CK:</strong> T1558.004 (AS-REP Roasting).</li>
          <li><strong>Detectie:</strong> event <strong>4768</strong> (TGT aangevraagd) met pre-authenticatietype 0 en
          RC4; accounts met de vlag "Do not require Kerberos preauthentication".</li>
          <li><strong>Fix:</strong> pre-authenticatie overal aan laten; sterke wachtwoorden.</li>
        </ul>

        <h3>Pass-the-hash en ACL-misbruik (principe)</h3>
        <p>Bij <strong>pass-the-hash</strong> gebruik je een gestolen NTLM-hash om mee te authenticeren zónder hem te
        kraken: voor NTLM is de hash het wachtwoord. Daarom helpt "een langer wachtwoord" hier niet; je moet voorkomen dat
        de hash gestolen wordt (LSASS beschermen, Protected Users, Credential Guard) en herbruik tegengaan (LAPS).
        ATT&amp;CK: T1550.002 (Pass the Hash). <strong>ACL-misbruik</strong> gaat over te ruime rechten in AD zelf: als
        jouw groep het recht heeft om het wachtwoord van een ander account te resetten, of lid te worden van een
        bevoorrechte groep, dan is dat een schakel in een aanvalspad, ook zonder enige exploit. ATT&amp;CK: T1484.001
        (Group Policy Modification) en misbruik van AD-rechten in het algemeen.</p>

        <p>Koppel in het lab elke waarneming aan de juiste ATT&amp;CK-techniek.</p>
      `,
      lab: {
        type: 'attackmap',
        bank: [
          { code: 'T1087.002', name: 'Account Discovery: Domain Account', tactic: 'Discovery' },
          { code: 'T1069.002', name: 'Permission Groups Discovery: Domain Groups', tactic: 'Discovery' },
          { code: 'T1558.003', name: 'Steal or Forge Kerberos Tickets: Kerberoasting', tactic: 'Credential Access' },
          { code: 'T1558.004', name: 'Steal or Forge Kerberos Tickets: AS-REP Roasting', tactic: 'Credential Access' },
          { code: 'T1550.002', name: 'Use Alternate Authentication Material: Pass the Hash', tactic: 'Lateral Movement' },
          { code: 'T1003.001', name: 'OS Credential Dumping: LSASS Memory', tactic: 'Credential Access' },
          { code: 'T1134.001', name: 'Access Token Manipulation: Token Impersonation/Theft', tactic: 'Privilege Escalation' },
          { code: 'T1574.009', name: 'Hijack Execution Flow: Path Interception by Unquoted Path', tactic: 'Privilege Escalation' },
          { code: 'T1574.010', name: 'Hijack Execution Flow: Services File Permissions Weakness', tactic: 'Privilege Escalation' },
          { code: 'T1548', name: 'Abuse Elevation Control Mechanism', tactic: 'Privilege Escalation' },
          { code: 'T1484.001', name: 'Domain Policy Modification: Group Policy Modification', tactic: 'Privilege Escalation' },
          { code: 'T1555', name: 'Credentials from Password Stores', tactic: 'Credential Access' },
        ],
        items: [
          { desc: 'Een gewoon domeinaccount vraagt binnen één minuut service tickets voor twaalf verschillende serviceaccounts op, met RC4-encryptie.', code: 'T1558.003', explain: 'Veel 4769-aanvragen voor SPN-accounts met 0x17 (RC4): Kerberoasting.' },
          { desc: 'Voor een account staat "Kerberos pre-authentication niet vereist"; iemand vraagt er een AS-REP voor op om het offline te kraken.', code: 'T1558.004', explain: 'Uitgezette pre-auth maakt AS-REP roasting mogelijk (event 4768, pre-auth type 0).' },
          { desc: 'Een aanvaller logt in op een tweede server met de NTLM-hash van een beheerder, zonder dat wachtwoord te kraken.', code: 'T1550.002', explain: 'Authenticeren met de hash zelf: pass-the-hash.' },
          { desc: 'Een proces leest het geheugen van lsass.exe uit om hashes van ingelogde gebruikers te verzamelen.', code: 'T1003.001', explain: 'LSASS-geheugen dumpen voor credentials.' },
          { desc: 'Met gewone domeinrechten wordt de volledige lijst van domeingebruikers en hun groepslidmaatschappen opgevraagd om een aanvalspad te tekenen.', code: 'T1087.002', explain: 'Domeinaccounts in kaart brengen, de basis van BloodHound-denken.' },
          { desc: 'Een serviceaccount met SeImpersonate neemt het token van een SYSTEM-proces over om zijn rechten te verhogen.', code: 'T1134.001', explain: 'Token impersonation/theft.' },
        ],
      },
      questions: [
        { q: 'Wat is de onderliggende zwakte die Kerberoasting mogelijk maakt?', options: [
            'Een fout in het Kerberos-protocol zelf',
            'Een zwak, zelden gewijzigd wachtwoord van een serviceaccount, terwijl elke gebruiker service tickets mag opvragen',
            'Dat de domeincontroller offline is',
            'Dat gebruikers geen MFA hebben'],
          answer: 1,
          wrong: { 0: 'Kerberos werkt zoals bedoeld; het probleem is het zwakke serviceaccountwachtwoord.', 2: 'De DC is juist online om tickets uit te geven.', 3: 'MFA speelt bij het opvragen van service tickets geen rol.' },
          why: 'Wie dit begrijpt, weet ook de fix: lange willekeurige wachtwoorden of gMSA maken het kraken onhaalbaar, zonder iets aan Kerberos te veranderen.',
          explain: 'Elke geauthenticeerde gebruiker mag service tickets opvragen; die zijn versleuteld met de hash van het serviceaccount. Een zwak wachtwoord is dan offline te kraken.' },
        { q: 'Welk event-ID is het belangrijkst voor het detecteren van Kerberoasting?', answer: ['4769'],
          hints: ['Het gaat om het aanvragen van een service ticket.', 'AS-REP roasting zie je in 4768; Kerberoasting in het ticket-event ernaast.'],
          wrong: { '4768': 'Dat is het TGT-event, relevant voor AS-REP roasting, niet voor Kerberoasting.', '4624': 'Dat is een gewone aanmelding.' },
          explain: 'Event 4769 (A Kerberos service ticket was requested) is het moment waarop Kerberoasting zichtbaar wordt, zeker met RC4 (0x17).' },
        { q: 'Waarom helpt een langer wachtwoord niet tegen pass-the-hash?', options: [
            'Omdat hashes niet bestaan',
            'Omdat je bij NTLM met de hash authenticeert; de hash ís het bewijs, dus kraken is niet nodig',
            'Omdat pass-the-hash alleen op Linux werkt',
            'Omdat langere wachtwoorden sneller te kraken zijn'],
          answer: 1,
          wrong: { 0: 'Hashes bestaan juist; daar draait het om.', 2: 'Pass-the-hash is een Windows/NTLM-techniek.', 3: 'Langere wachtwoorden zijn juist moeilijker te kraken; dat is hier alleen niet het punt.' },
          explain: 'NTLM-authenticatie gebruikt de hash rechtstreeks. Een gestolen hash is zo goed als het wachtwoord; je moet de diefstal en het hergebruik voorkomen.' },
        { q: 'Boss: je vindt een gewoon serviceaccount met een SPN én de vlag "pre-authenticatie niet vereist", en het wachtwoord is kort. Welke twee aanvallen kun je erop combineren, en wat is in beide gevallen de echte fix? (noem de twee technieken)', boss: true,
          answer: ['kerberoasting en as-rep roasting', 'kerberoasting en asrep roasting', 'as-rep roasting en kerberoasting', 'kerberoasting, as-rep roasting'],
          hints: ['Een SPN maakt één aanval mogelijk, de uitgezette pre-auth een andere.', 'Beide leveren iets op dat je offline kraakt.', 'De ene heet Kerberoasting (T1558.003), de andere AS-REP roasting (T1558.004).'],
          wrong: { 'pass-the-hash': 'Dat vraagt een gestolen hash uit geheugen, niet een SPN of uitgezette pre-auth.', 'kerberoasting': 'Dat is er één; het account heeft ook uitgezette pre-auth, wat een tweede aanval toelaat.' },
          why: 'Eén zwak serviceaccount met twee misconfiguraties is twee keer kwetsbaar, maar beide keren is de kern dezelfde: het wachtwoord. Dat laat zien waarom de fix structureel is, niet per aanval.',
          explain: 'Door de SPN is het Kerberoastbaar (T1558.003); door de uitgezette pre-auth is het AS-REP-roastbaar (T1558.004). In beide gevallen is de echte fix een lang, willekeurig wachtwoord (of gMSA), plus pre-auth weer aanzetten en AES afdwingen.' },
      ],
    },
    {
      title: 'Taak 5 — Reconstrueer het aanvalspad',
      content: `
        <p>Een domeinaanval is een <strong>keten</strong>: elke stap maakt de volgende mogelijk. In het lab staan de
        stappen van een realistische (fictieve) aanval op Hoeksema door elkaar. Zet ze in de juiste volgorde, van de
        eerste voet aan de grond tot de volledige overname van het domein. Denk aan de logica: je kunt geen tickets van
        een serviceaccount opvragen voor je domeintoegang hebt, en je wordt geen domain admin voor je het pad hebt
        gevonden.</p>
        <p>Dit is dezelfde manier van denken als BloodHound: niet één sprong, maar een reeks kleine, op zichzelf
        onschuldige schakels.</p>
      `,
      lab: {
        type: 'ordering',
        title: 'Aanvalspad op Hoeksema (fictief)',
        prompt: 'Zet de stappen op volgorde, van binnenkomst tot domeinovername.',
        items: [
          { id: 'a', label: 'Phishingmail levert uitvoering als m.dekker op werkstation WS-0421 (voet aan de grond)' },
          { id: 'b', label: 'Lokale enumeratie: whoami /priv, services en cmdkey; svc-backup-credential gevonden' },
          { id: 'c', label: 'Domeinenumeratie: gebruikers, groepen en rechten in kaart gebracht (BloodHound-denken)' },
          { id: 'd', label: 'Kerberoasting: service tickets opgevraagd en een zwak serviceaccountwachtwoord offline gekraakt' },
          { id: 'e', label: 'Met het serviceaccount lateraal bewogen naar de back-upserver (pass-the-hash / geldige login)' },
          { id: 'f', label: 'Op de back-upserver LSASS uitgelezen; token van een ingelogde domain admin bemachtigd' },
          { id: 'g', label: 'Als domain admin de domeincontroller overgenomen' },
        ],
        correct: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
        flag: 'NM{keten_van_schakels}',
        explain: 'De aanval is een pad: binnenkomst, lokaal enumereren, domein in kaart brengen, credentials bemachtigen (Kerberoasting), lateraal bewegen, een hogere identiteit stelen en ten slotte de DC. Elke schakel apart is klein; samen geven ze het hele domein.',
      },
      questions: [
        { q: 'Welke vlag verschijnt als je het aanvalspad in de juiste volgorde zet?', answer: ['NM{keten_van_schakels}'], encoded: true,
          hints: ['Begin bij binnenkomst (phishing) en eindig bij de domeincontroller.', 'Lokaal enumereren komt vóór domeinenumeratie; Kerberoasting vóór lateraal bewegen.', 'De volgorde is a, b, c, d, e, f, g.'],
          explain: 'De juiste keten levert NM{keten_van_schakels}: elke stap maakt de volgende mogelijk.' },
        { q: 'Waarom is het nuttig om een aanval als een pad (keten) te zien in plaats van als losse trucs?', options: [
            'Omdat het er indrukwekkender uitziet',
            'Omdat je dan ziet dat één schakel wegnemen (bijv. een sterk serviceaccountwachtwoord of tiering) de hele keten breekt',
            'Omdat losse trucs niet bestaan',
            'Omdat het pad altijd zeven stappen heeft'],
          answer: 1,
          wrong: { 0: 'Het gaat om inzicht, niet om indruk.', 2: 'Losse technieken bestaan wel; het punt is hun samenhang.', 3: 'Een pad kan korter of langer zijn; zeven is hier toevallig.' },
          why: 'Verdedigers hebben zelden budget om alles te fixen. Weten welke schakel de goedkoopste breuk geeft, is de kern van prioriteren.',
          explain: 'Een aanvalspad laat zien waar je met één maatregel de meeste aanvallen tegelijk stopt: dat is de kracht van het BloodHound-denken, ook voor de verdediging.' },
      ],
    },
    {
      title: 'Taak 6 — De verdediging: tiering, LAPS, gMSA en Protected Users',
      content: `
        <p>De aanvaller leren kennen heeft maar één doel: beter verdedigen. Vier maatregelen breken de meeste paden uit
        taak 5.</p>

        <h3>Tiering (het laagjesmodel)</h3>
        <p>Deel beheer op in lagen: <strong>Tier 0</strong> (domeincontrollers, AD, identiteitssystemen), <strong>Tier
        1</strong> (servers) en <strong>Tier 2</strong> (werkstations). De regel: een account van een hoge tier logt
        <em>nooit</em> in op een lagere tier. Een domain admin die op een gewoon werkstation inlogt, laat zijn
        credentials achter in het geheugen van dat werkstation, precies wat stap f in taak 5 misbruikte. Tiering haalt die
        hogere identiteiten weg van de plekken waar ze gestolen worden.</p>

        <h3>LAPS</h3>
        <p><strong>Windows LAPS</strong> geeft elke computer een <em>uniek</em>, automatisch roulerend lokaal-adminwachtwoord,
        bewaard in AD. Zo helpt een gestolen lokale hash niet meer op de volgende machine: hergebruik, de brandstof van
        lateraal bewegen, is weg. Tegen pass-the-hash binnen één machine helpt het niet, maar het breekt de verspreiding.</p>

        <h3>gMSA en sterke serviceaccountwachtwoorden</h3>
        <p>Een <strong>group Managed Service Account (gMSA)</strong> heeft een wachtwoord van 240 tekens dat Windows zelf
        elke 30 dagen roteert; niemand kent het. Dat maakt Kerberoasting zinloos: offline kraken van zo'n wachtwoord is
        onhaalbaar. Waar gMSA niet kan, geldt: minimaal 25 tekens willekeurig, en AES in plaats van RC4.</p>

        <h3>Protected Users en Credential Guard</h3>
        <p>De groep <strong>Protected Users</strong> dwingt voor haar leden sterkere beveiliging af: geen NTLM, geen RC4,
        geen caching van credentials. <strong>Credential Guard</strong> zet LSASS-geheimen in een door virtualisatie
        afgeschermde ruimte, zodat ze veel moeilijker uit te lezen zijn. Samen maken ze het stelen van bruikbare
        credentials (stap f) een stuk lastiger.</p>

        <table>
          <thead><tr><th>Maatregel</th><th>Breekt welke stap</th><th>Detectie-aanvulling</th></tr></thead>
          <tbody>
            <tr><td>Tiering</td><td>Domain admin op laag werkstation (f)</td><td>4624 type 2/10 van Tier 0-accounts op Tier 2</td></tr>
            <tr><td>LAPS</td><td>Hergebruik lokale hash bij lateraal bewegen (e)</td><td>Ongebruikelijke lokale aanmeldingen</td></tr>
            <tr><td>gMSA / sterk wachtwoord</td><td>Kerberoasting (d)</td><td>4769 met RC4 op SPN-accounts</td></tr>
            <tr><td>Protected Users / Credential Guard</td><td>LSASS-diefstal, PtH (e,f)</td><td>Toegang tot lsass (Sysmon 10)</td></tr>
          </tbody>
        </table>

        <p>Bereken in het lab de CVSS-score voor een Kerberoastbaar serviceaccount dat domeinbeheer geeft, zodat je de
        bevinding kunt wegen in je rapport. Gegeven: op afstand uit te voeren door elke geauthenticeerde gebruiker, lage
        complexiteit, lage rechten vooraf, geen interactie, scope ongewijzigd, en volledige impact op vertrouwelijkheid
        en integriteit (het account geeft beheer), beschikbaarheid geen.</p>
      `,
      lab: { type: 'cvss', vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N' },
      questions: [
        { q: 'Welke maatregel maakt Kerberoasting in de praktijk zinloos door een onkraakbaar, automatisch roulerend serviceaccountwachtwoord?', answer: ['gMSA', 'group managed service account'],
          hints: ['Het is een speciaal serviceaccount dat Windows zelf beheert.', 'De afkorting begint met een kleine g.'],
          wrong: { 'LAPS': 'LAPS beheert lokale admin-wachtwoorden van computers, niet serviceaccounts.', 'laps': 'LAPS gaat over lokale computeraccounts; voor serviceaccounts gebruik je gMSA.' },
          explain: 'Een gMSA heeft een 240-tekens wachtwoord dat elke 30 dagen roteert en dat niemand kent; offline kraken is onhaalbaar.' },
        { q: 'Wat is het idee achter tiering?', options: [
            'Alle beheerders in één groep stoppen voor het overzicht',
            'Accounts van een hoge beheerlaag nooit laten inloggen op systemen van een lagere laag, zodat hun credentials daar niet achterblijven',
            'Werkstations sneller maken',
            'Elke gebruiker een eigen domeincontroller geven'],
          answer: 1,
          wrong: { 0: 'Juist het tegenovergestelde: je scheidt lagen in plaats van alles samen te voegen.', 2: 'Tiering gaat over beveiliging, niet snelheid.', 3: 'Dat is onzinnig en onbetaalbaar.' },
          explain: 'Tiering houdt hoge identiteiten (Tier 0) weg van laag-vertrouwde machines (Tier 2), waar ze gestolen zouden worden.' },
        { q: 'Welke CVSS-basisscore (v3.1) hoort bij de vector AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N?', answer: ['8.1'],
          hints: ['Vul de vector in de CVSS-calculator in.', 'Het valt in de categorie High.'],
          wrong: { '9.8': 'Dat zou gelden bij PR:N en volledige impact op alle drie; hier is PR:L en A:N.', '10.0': 'Dat vereist Scope Changed en maximale impact.' },
          explain: 'De calculator geeft 8.1 (High): hoge impact op vertrouwelijkheid en integriteit, maar PR:L en A:N drukken de score onder de 9.' },
      ],
    },
    {
      title: 'Taak 7 — Zo komt dit voor op een examen',
      kind: 'examen',
      optional: true,
      content: `
        <p>AD is het hart van examens als PNPT, CRTP en de AD-sets van OSCP. De patronen keren terug: binnenkomen op een
        werkstation, lokaal enumereren, een serviceaccount Kerberoasten, lateraal bewegen, en via een misconfiguratie of
        een ingelogde admin naar de DC. Wie de principes kent, herkent het pad sneller dan wie losse commando's uit zijn
        hoofd leert.</p>
        <p>Let op twee valkuilen die kandidaten punten kosten:</p>
        <ul>
          <li><strong>Niet enumereren.</strong> De helft van de AD-paden begint met een rechtenoverzicht dat je met gewone
          domeinrechten al kunt opvragen. Sla dat niet over om "sneller" te zijn.</li>
          <li><strong>Vals vertrouwen in één techniek.</strong> Werkt Kerberoasting niet (sterke wachtwoorden), zoek dan
          AS-REP roasting, een misconfiguratie, een ACL-pad of opgeslagen credentials. Het is een checklist, geen gok.</li>
        </ul>
      `,
      questions: [
        { q: 'Je kerberoast een domein en geen enkel serviceaccountwachtwoord valt. Wat is de juiste volgende stap?', options: [
            'Opgeven; als Kerberoasting niet werkt, is het domein veilig',
            'Doorgaan met de checklist: AS-REP roasting, ACL-paden, misconfiguraties en opgeslagen credentials',
            'Alle domeincontrollers herstarten',
            'Een kernel-exploit op de DC proberen'],
          answer: 1,
          wrong: { 0: 'Eén mislukte techniek zegt niets over de rest van het aanvalsoppervlak.', 2: 'Herstarten van een DC is schade en niet aan jou.', 3: 'Dat is riskant en meestal niet de bedoelde route.' },
          explain: 'AD-aanvallen zijn een checklist. Sterke serviceaccountwachtwoorden sluiten Kerberoasting, niet de rest.' },
        { q: 'Welke ATT&CK-techniek hoort bij AS-REP roasting? (ID)', answer: ['T1558.004', 't1558.004'],
          hints: ['Het valt onder Steal or Forge Kerberos Tickets, T1558.', 'Kerberoasting is .003; AS-REP roasting is de volgende.'],
          wrong: { 't1558.003': 'Dat is Kerberoasting.', 't1558': 'Dat is de hoofdtechniek; gevraagd is de subtechniek.' },
          explain: 'T1558.004 AS-REP Roasting.' },
      ],
    },
  ],
  terms: [
    { term: 'whoami /priv', def: 'Windows-opdracht die je token-privileges toont, zoals SeImpersonatePrivilege. Losstaand van je groepslidmaatschap.' },
    { term: 'Unquoted service path', def: 'Een servicepad met spaties zonder aanhalingstekens, waardoor Windows eerst tussenpaden probeert; in een schrijfbare tussenmap kun je code als de dienst laten draaien.' },
    { term: 'AlwaysInstallElevated', def: 'Groepsbeleid dat MSI-pakketten als SYSTEM laat draaien; alleen misbruikbaar als het in HKLM én HKCU aanstaat.' },
    { term: 'SeImpersonatePrivilege', def: 'Privilege waarmee een proces de identiteit van een verbindende client kan aannemen; op een serviceaccount vaak een stap naar SYSTEM.' },
    { term: 'SPN (Service Principal Name)', def: 'De naam waaronder een dienst in AD bekendstaat; accounts met een SPN zijn kerberoastbaar.' },
    { term: 'Kerberoasting', def: 'Service tickets van serviceaccounts opvragen en het ticket offline kraken; de zwakte is een zwak serviceaccountwachtwoord. ATT&CK T1558.003.' },
    { term: 'AS-REP roasting', def: 'Bij accounts zonder vereiste pre-authenticatie een met de wachtwoordhash versleuteld antwoord opvragen en offline kraken. ATT&CK T1558.004.' },
    { term: 'Pass-the-hash', def: 'Met een gestolen NTLM-hash authenticeren zonder hem te kraken; de hash is het wachtwoord. ATT&CK T1550.002.' },
    { term: 'BloodHound', def: 'Hulpmiddel dat AD-relaties als grafiek tekent, om aanvalspaden van een laag account naar domeinbeheer te vinden.' },
    { term: 'Tiering', def: 'Beheer in lagen (Tier 0/1/2) waarbij hoge accounts nooit op lagere systemen inloggen, zodat hun credentials daar niet achterblijven.' },
    { term: 'LAPS', def: 'Windows Local Administrator Password Solution: uniek, roulerend lokaal-adminwachtwoord per computer in AD, tegen hergebruik.' },
    { term: 'gMSA', def: 'Group Managed Service Account: serviceaccount met een lang, automatisch roulerend wachtwoord dat niemand kent; maakt Kerberoasting zinloos.' },
    { term: 'Protected Users', def: 'AD-groep die voor haar leden NTLM, RC4 en credential-caching uitschakelt, tegen pass-the-hash en credential-diefstal.' },
  ],
  resources: [
    { title: 'MITRE ATT&CK: Steal or Forge Kerberos Tickets (T1558)', url: 'https://attack.mitre.org/techniques/T1558/' },
    { title: 'HackTricks: Windows Local Privilege Escalation', url: 'https://book.hacktricks.wiki/en/windows-hardening/windows-local-privilege-escalation/index.html' },
    { title: 'Microsoft Learn: Windows LAPS overzicht', url: 'https://learn.microsoft.com/en-us/windows-server/identity/laps/laps-overview' },
    { title: 'Microsoft Learn: Protected Users-beveiligingsgroep', url: 'https://learn.microsoft.com/en-us/windows-server/security/credentials-protection-and-management/protected-users-security-group' },
  ],
  check: [
    { q: 'Je ziet een service met pad C:\\Program Files\\Acme Tool\\run.exe zonder aanhalingstekens. Welk risico?', options: ['Unquoted service path', 'Kerberoasting', 'Pass-the-hash', 'Geen enkel'], answer: 0, explain: 'Spaties zonder quotes laten Windows tussenpaden proberen; in een schrijfbare map draait jouw bestand als de dienst.' },
    { q: 'Welk event-ID detecteert Kerberoasting het best?', options: ['4624', '4769', '4688', '7045'], answer: 1, explain: '4769 is de aanvraag van een service ticket; veel aanvragen met RC4 duiden op Kerberoasting.' },
    { q: 'Welke maatregel maakt Kerberoasting zinloos?', options: ['LAPS', 'gMSA of een zeer lang willekeurig serviceaccountwachtwoord', 'Een snellere CPU', 'Antivirus'], answer: 1, explain: 'Een onkraakbaar, roulerend wachtwoord haalt de hele aanval onderuit.' },
    { q: 'Waarom logt een domain admin volgens tiering nooit in op een gewoon werkstation?', options: ['Omdat dat traag is', 'Omdat zijn credentials in het geheugen van dat werkstation achterblijven en daar gestolen kunnen worden', 'Omdat het verboden is bij wet', 'Omdat werkstations geen AD kennen'], answer: 1, explain: 'Hoge identiteiten horen weg van laag-vertrouwde machines waar hun credentials buit worden.' },
  ],
});
