/* Room: Diensten enumereren — van open poort naar ingang (leerpad Ethical hacker) */
CS.registerRoom({
  id: 'eh-dienst-enumeratie',
  path: 'ethical-hacker',
  order: 3,
  title: 'Diensten enumereren: van open poort naar ingang',
  icon: '🔎',
  difficulty: 'Gemiddeld',
  minutes: 100,
  level: 'Praktijk',
  checked: '2026-12-17',
  summary: 'Een open poort is pas het begin. Leer per dienst (FTP, SSH, SMB, HTTP, DNS, SNMP, SMTP, LDAP, RDP/WinRM en databases) welke vragen je stelt, waar het misgaat en wat de beheerder ertegen doet, en enumereer zelf een fictieve server poort voor poort.',
  objectives: [
    'Uitleggen wat enumeratie is en waarom het meer oplevert dan een poortscan alleen',
    'Per veelvoorkomende dienst benoemen welke informatie je opvraagt en welke fout je zoekt (anonieme toegang, null session, zone transfer, standaard community string, VRFY, geen authenticatie)',
    'Met banner grabbing en versiedetectie een dienst identificeren en de versie zorgvuldig vertalen naar bekende kwetsbaarheden (CVE, NVD, searchsploit)',
    'Een fictieve server systematisch enumereren en bevindingen uit verschillende diensten combineren',
    'Per bevinding de maatregel benoemen die de beheerder neemt',
  ],
  tasks: [
    {
      title: 'Taak 1 — Enumeratie als vak',
      content: `
        <p>In de room <em>Verkenning en scannen</em> (leerpad Offensief) leerde je met <code>nmap</code> open poorten en
        versies vinden. Daar houdt het voor beginners vaak op: "poort 445 staat open, klaar". Voor een pentester begint het
        werk daar pas. <strong>Enumeratie</strong> (opsommen) is het stelselmatig uitvragen van elke dienst die je vond:
        welke gebruikers, shares, mappen, records, versies en instellingen geeft hij prijs, en aan wie?</p>

        <p>Vergelijk het met een inspecteur die een bedrijfspand keurt. De poortscan vertelt welke deuren er zijn. De
        enumeratie loopt elke deur langs: zit hij op slot, wie heeft er een sleutel, staat er een naambordje met de
        openingstijden, en ligt er een reservesleutel onder de mat?</p>

        <h3>Drie vragen per dienst</h3>
        <ol>
          <li><strong>Wat is het precies?</strong> Product en versie. Dat haal je uit de <em>banner</em>: de tekst die een
          dienst uit zichzelf stuurt als je verbinding maakt (<em>banner grabbing</em>), of uit <code>nmap -sV</code>.</li>
          <li><strong>Wat vertelt hij zonder in te loggen?</strong> Veel diensten geven anoniem al informatie: een
          bestandslijst, gebruikersnamen, een netwerkkaart.</li>
          <li><strong>Welke bekende fout of zwakte past erbij?</strong> Een verkeerde instelling (anoniem toegestaan) of een
          kwetsbare versie (een CVE).</li>
        </ol>

        <h3>Gereedschap in het kort</h3>
        <ul>
          <li><code>nmap -sV -sC -p- &lt;doel&gt;</code>: alle 65.535 TCP-poorten, versiedetectie (<code>-sV</code>) en de
          standaardscripts (<code>-sC</code>), die per dienst al een eerste enumeratie doen.</li>
          <li><code>nmap -sU --top-ports 20 &lt;doel&gt;</code>: UDP. Vergeet dit niet: SNMP (161) en DNS (53) lopen vaak
          over UDP en zijn rijke bronnen. UDP-scans zijn traag, dus begin met de belangrijkste poorten.</li>
          <li><code>nc -nv &lt;doel&gt; &lt;poort&gt;</code>: met netcat een kale verbinding maken en lezen wat de dienst
          zegt.</li>
        </ul>

        <h3>Werk netjes</h3>
        <p>Houd per host een notitie bij met per poort: dienst, versie, wat je probeerde, wat het opleverde en de exacte
        tijd. Dat lijkt administratie, maar het is je bewijs, je rapport en je bescherming. Als de klant vraagt waarom er om
        10:42 een melding afging, kun je dat aanwijzen. En je voorkomt dat je een dienst vergeet: de ingang zit vaak in de
        poort waar je niet nog eens naar keek.</p>

        <div class="callout danger">
          <strong>Alleen binnen scope:</strong> enumeratie is actief: je stuurt verzoeken naar systemen van een ander. Doe
          het alleen op je eigen lab of met een getekende opdracht waarin dit doel en deze technieken staan. Buiten scope is
          het computervredebreuk (art. 138ab Sr). Alle doelen in deze room zijn fictief.
        </div>

        <p>In het lab hieronder bouw je een <code>nmap</code>-commando voor het fictieve doel van deze room,
        <code>10.10.30.15</code>. Kijk wat elke optie doet en welke combinatie je als eerste scan zou kiezen.</p>
      `,
      lab: { type: 'nmapbuilder', target: '10.10.30.15' },
      questions: [
        { q: 'Welke nmap-optie scant alle 65.535 TCP-poorten in plaats van alleen de 1000 meest gebruikte?', answer: ['-p-', '-p 1-65535', '-p1-65535'],
          hints: ['Het is een variant van de optie waarmee je poorten kiest.', 'De optie is -p met daarachter één teken.'],
          wrong: { '-sv': 'Met -sV vraag je versies op, maar je scant nog steeds alleen de standaardpoorten.', '-sc': '-sC draait de standaardscripts op de poorten die al gevonden zijn.', '-a': '-A combineert versies, scripts, OS-detectie en traceroute, maar niet alle poorten.' },
          why: 'Beheerders zetten diensten graag op een "verstopte" hoge poort. Wie alleen de standaardpoorten scant, mist ze.',
          explain: '-p- is kort voor -p 1-65535.' },
        { q: 'Je hebt alleen een TCP-scan gedaan. Welke dienst uit de lijst mis je dan waarschijnlijk?', options: ['SNMP op poort 161', 'SSH op poort 22', 'SMB op poort 445', 'HTTP op poort 80'], answer: 0,
          wrong: { 1: 'SSH loopt over TCP en zie je met een gewone scan.', 2: 'SMB loopt over TCP 445.', 3: 'HTTP loopt over TCP.' },
          explain: 'SNMP gebruikt UDP 161. Je vindt het alleen met een UDP-scan (-sU).' },
        { q: 'Hoe heet het lezen van de tekst die een dienst uit zichzelf stuurt als je verbinding maakt?', answer: ['banner grabbing', 'bannergrabbing', 'banner-grabbing'],
          hints: ['Die welkomsttekst heet een banner.', 'Je "grijpt" de banner.'],
          explain: 'Banner grabbing: verbinden en lezen wat de dienst over zichzelf vertelt, bijvoorbeeld met nc of nmap -sV.' },
      ],
    },

    {
      title: 'Taak 2 — FTP, SSH en SMB: bestanden en beheer',
      content: `
        <h3>FTP (TCP 21)</h3>
        <p>FTP is oud en praat onversleuteld: wachtwoorden gaan leesbaar over de lijn. De eerste vraag is altijd:
        <strong>mag ik anoniem inloggen?</strong> Met gebruikersnaam <code>anonymous</code> en een willekeurig
        wachtwoord krijg je bij een verkeerd ingestelde server een bestandslijst. <code>nmap -sC</code> test dit met het
        script <code>ftp-anon</code>. Daarna kijk je of je mag schrijven: een anonieme upload naar een map die de webserver
        ook serveert, is een klassieke ingang. Ophalen kan met een FTP-client of met <code>curl ftp://&lt;doel&gt;/pad/</code>
        (curl logt standaard anoniem in).</p>

        <h3>SSH (TCP 22)</h3>
        <p>SSH is meestal goed beveiligd, dus je verwacht hier zelden de ingang. Je noteert wel:</p>
        <ul>
          <li>De <strong>versie</strong> uit de banner, bijvoorbeeld <code>SSH-2.0-OpenSSH_9.6p1 Ubuntu-3ubuntu13.5</code>.
          Het deel na de streep is het pakket van de distributie. Daarover meer in taak 6.</li>
          <li>De <strong>authenticatiemethodes</strong>: alleen <code>publickey</code>, of ook <code>password</code>? Met
          wachtwoorden aan is wachtwoordhergebruik of raden een optie, binnen wat de opdracht toestaat. Het nmap-script
          <code>ssh-auth-methods</code> laat het zien.</li>
          <li>Gelekte sleutels: een <code>id_rsa</code> die je elders vindt (een share, een back-up) is vaak meer waard dan
          welke SSH-zwakte ook.</li>
        </ul>

        <h3>SMB (TCP 445, oud: 139)</h3>
        <p>SMB is de Windows-bestandsdeling; op Linux heet de implementatie Samba. Hier gaat in de praktijk veel mis.</p>
        <ul>
          <li><strong>Null session</strong>: verbinden zonder gebruikersnaam en wachtwoord. Een goed ingestelde server staat
          dan bijna niets toe; een slecht ingestelde toont shares, gebruikers en groepen.</li>
          <li><strong>Shares</strong>: welke gedeelde mappen zijn er, en welke kun je lezen of schrijven? Shares die op
          <code>$</code> eindigen zijn "verborgen" in de Verkenner, maar niet beveiligd. Verborgen is geen slot.</li>
          <li><strong>SMB signing</strong>: staat ondertekenen op "enabled but not required", dan is relaying van
          aanmeldingen mogelijk. Dat behandel je in Active Directory-rooms.</li>
        </ul>
        <p>Het gereedschap, als begrip:</p>
        <table>
          <thead><tr><th>Tool</th><th>Waarvoor</th></tr></thead>
          <tbody>
            <tr><td><code>smbclient -N -L //&lt;doel&gt;</code></td><td>Shares opsommen zonder wachtwoord (<code>-N</code>).</td></tr>
            <tr><td><code>smbclient -N //&lt;doel&gt;/share -c 'ls'</code></td><td>Eén share bekijken.</td></tr>
            <tr><td><code>enum4linux-ng -A &lt;doel&gt;</code></td><td>Alles tegelijk: shares, gebruikers, groepen, wachtwoordbeleid.</td></tr>
            <tr><td><code>netexec smb &lt;doel&gt; -u '' -p '' --shares</code></td><td>De opvolger van CrackMapExec: shares met leesrechten per account, ook over een heel subnet.</td></tr>
          </tbody>
        </table>

        <div class="callout tip">
          <strong>Wat de beheerder doet:</strong> anonieme FTP uit (of FTP helemaal vervangen door SFTP), SSH alleen met
          sleutels en zonder root-login, SMB zonder gasttoegang en null sessions, signing verplicht, en SMBv1 uit.
          Gedeelde mappen krijgen rechten per groep, niet "Iedereen: lezen".
        </div>

        <p>Het lab hieronder is een naslag voor poorten en diensten. Zoek SMB (445) op en kijk welke poorten er nog meer bij
        Windows-bestandsdeling horen.</p>
      `,
      lab: { type: 'portref', focus: '445' },
      questions: [
        { q: 'Met welke gebruikersnaam probeer je anoniem in te loggen op een FTP-server?', answer: ['anonymous'],
          hints: ['Het is het Engelse woord voor anoniem.'],
          wrong: { 'guest': 'Gast is bij SMB een bekend account. Bij FTP heet het anders.', 'ftp': 'Sommige servers accepteren dit ook, maar de standaardnaam is een ander woord.' },
          explain: 'anonymous, met een willekeurig wachtwoord. nmap test dit met het script ftp-anon.' },
        { q: 'Een share heet backup$. Wat betekent het dollarteken?', options: ['De share is verborgen in de bestandsverkenner, maar niet beveiligd', 'De share is versleuteld', 'Alleen beheerders kunnen de share zien of openen', 'De share is alleen-lezen'], answer: 0,
          wrong: { 1: 'Het teken zegt niets over versleuteling.', 2: 'De rechten op de share bepalen wie erin mag; het dollarteken verbergt hem alleen uit de lijst.', 3: 'Lees- en schrijfrechten staan los van de naam.' },
          why: 'Wie op "verborgen" vertrouwt als beveiliging, zet gevoelige back-ups soms open voor iedereen die de naam kent of opsomt.',
          explain: 'Het dollarteken verbergt de share alleen uit de standaardweergave. Tools als smbclient en netexec tonen hem gewoon.' },
        { q: 'Welke optie van smbclient zorgt dat er niet om een wachtwoord wordt gevraagd (null session)?', answer: ['-N', '-n', '--no-pass'],
          hints: ['Kijk in de tabel met tools.', 'Het is een hoofdletter.'],
          explain: '-N (no pass): verbinden zonder wachtwoord. Zo test je of een null session werkt.' },
      ],
    },

    {
      title: 'Taak 3 — Web, DNS en mail: kaarten en namen',
      content: `
        <h3>HTTP en HTTPS (80, 443, 8080, 8443)</h3>
        <p>Een webserver heeft vaak meer dan één website. Met <strong>virtual hosts</strong> (vhosts) draaien meerdere sites
        op hetzelfde IP-adres; de server kiest de site aan de hand van de <code>Host</code>-header in je verzoek. Vraag je
        alleen het IP op, dan zie je de standaardsite. Vraag je dezelfde server met <code>Host: intranet.voorbeeld.nm.lab</code>,
        dan kan er iets heel anders verschijnen. Daarom zoek je naar hostnamen.</p>
        <p>Waar vind je die?</p>
        <ul>
          <li>In de bron van de pagina: commentaar, links, JavaScript-bestanden.</li>
          <li>In het TLS-certificaat (het veld <em>Subject Alternative Name</em>).</li>
          <li>In DNS (zie hieronder) en in openbare certificaatlogs.</li>
          <li>Door te raden met een woordenlijst: <code>ffuf -u http://&lt;ip&gt;/ -H 'Host: FUZZ.voorbeeld.nm.lab' -w lijst.txt -fs &lt;grootte&gt;</code>.
          Met <code>-fs</code> filter je de antwoorden met de grootte van de standaardsite weg, zodat alleen afwijkende
          vhosts overblijven.</li>
        </ul>
        <p>Daarnaast zoek je verborgen mappen en bestanden. <strong>Directory brute-forcing</strong> probeert duizenden
        namen uit een woordenlijst: <code>gobuster dir -u http://&lt;ip&gt; -w common.txt</code> of
        <code>ffuf -u http://&lt;ip&gt;/FUZZ -w common.txt</code>. Let op statuscodes: 200 (bestaat), 301 (map, wordt
        doorgestuurd), 403 (bestaat, maar je mag er niet in) en 401 (inloggen nodig). Een 403 is dus ook een vondst.
        Bekende vondsten: <code>/robots.txt</code> (paden die zoekmachines moeten overslaan, en die je dus wilt zien),
        <code>/.git/</code> (een uitgelekte broncode-repository), back-upbestanden als <code>config.php.bak</code>, en
        beheerpanelen.</p>

        <h3>DNS (TCP/UDP 53)</h3>
        <p>Draait het doel zelf een naamserver, probeer dan een <strong>zone transfer</strong> (AXFR). Die is bedoeld om
        een secundaire naamserver een kopie van de hele zone te geven. Staat hij voor iedereen open, dan krijg jij de
        complete lijst met hostnamen: een kaart van het netwerk, inclusief testomgevingen die nergens gelinkt staan.</p>
        <pre><code>dig axfr voorbeeld.nm.lab @&lt;ip-van-de-naamserver&gt;</code></pre>
        <p>Bij een goed ingestelde server krijg je <code>Transfer failed</code>.</p>

        <h3>SMTP (TCP 25)</h3>
        <p>Een mailserver kan verraden welke gebruikers bestaan. Het commando <strong>VRFY</strong> vraagt of een
        mailbox bestaat; <strong>EXPN</strong> klapt een mailinglijst uit naar de leden. Met
        <code>RCPT TO</code> kun je hetzelfde vaak ook afleiden uit het antwoord (250 tegenover 550). Het script
        <code>smtp-commands</code> van nmap toont welke commando's de server aanbiedt; de tool
        <code>smtp-user-enum</code> probeert een lijst namen af. Een lijst met bestaande accounts maakt elke
        wachtwoordaanval gerichter.</p>

        <div class="callout tip">
          <strong>Wat de beheerder doet:</strong> standaardsite op het IP-adres leeg laten, test- en oude vhosts echt
          verwijderen (niet alleen uit de links halen), geen <code>.git</code> of back-ups in de webmap, zone transfers
          alleen toestaan naar de eigen secundaire naamservers (<code>allow-transfer</code> in BIND) en VRFY en EXPN
          uitzetten (in Postfix: <code>disable_vrfy_command = yes</code>).
        </div>

        <p>De spiekbrief hieronder heeft de webcommando's bij elkaar. Zoek de varianten van gobuster en ffuf op.</p>
      `,
      lab: { type: 'cheatsheet', category: 'web' },
      questions: [
        { q: 'Op basis van welke HTTP-header kiest een webserver welke virtual host hij toont?', answer: ['Host', 'Host-header', 'Host header'],
          hints: ['Het is een verplichte header in HTTP/1.1.', 'Hij bevat de domeinnaam die je in de adresbalk typte.'],
          wrong: { 'referer': 'Referer vertelt waar je vandaan kwam, niet welke site je wilt.', 'user-agent': 'User-Agent beschrijft je browser.' },
          explain: 'De Host-header. Daarom geeft hetzelfde IP-adres met een andere Host-header soms een heel andere site.' },
        { q: 'Hoe heet de DNS-aanvraag waarmee je de hele zone in één keer opvraagt?', answer: ['AXFR', 'zone transfer', 'zonetransfer', 'dig axfr'],
          hints: ['Het is een type DNS-query van vier letters.', 'Het begint met AX.'],
          explain: 'AXFR, de volledige zone transfer. Bedoeld voor secundaire naamservers; open voor iedereen is het een lek.' },
        { q: 'Directory brute-forcing geeft voor /beheer de status 403. Wat betekent dat?', options: ['Het pad bestaat, maar je hebt er geen toegang toe', 'Het pad bestaat niet', 'Je moet eerst inloggen met een gebruikersnaam en wachtwoord', 'De server is overbelast'], answer: 0,
          wrong: { 1: 'Dan krijg je 404.', 2: 'Dat is 401 Unauthorized.', 3: 'Dat is 503.' },
          why: 'Een 403 is een vondst: het pad bestaat. Misschien kom je er via een andere vhost, methode of route wel in.',
          explain: '403 Forbidden: het bestaat, maar de server weigert.' },
        { q: 'Welk SMTP-commando klapt een mailinglijst uit naar de afzonderlijke leden?', answer: ['EXPN'],
          hints: ['Het is de afkorting van "expand".'],
          wrong: { 'vrfy': 'VRFY controleert of één adres bestaat. Het andere commando klapt een lijst uit.' },
          explain: 'EXPN (expand). VRFY controleert één adres.' },
      ],
    },

    {
      title: 'Taak 4 — SNMP, LDAP, RDP/WinRM en databases',
      content: `
        <h3>SNMP (UDP 161)</h3>
        <p>SNMP is bedoeld om apparaten te beheren en te monitoren: switches, printers, servers. Versie 1 en 2c beveiligen
        alleen met een <strong>community string</strong>, een soort gedeeld wachtwoord dat onversleuteld meegaat. De
        standaardwaarden zijn <code>public</code> (lezen) en <code>private</code> (schrijven), en die staan nog verrassend
        vaak aan. Met leesrechten haal je met <code>snmpwalk -v2c -c public &lt;doel&gt;</code> enorm veel op:
        systeemnaam, contactpersoon, netwerkkaarten, geïnstalleerde software, en de lijst met draaiende processen
        <em>inclusief hun opdrachtregel</em>. Staat er een script met <code>--pass</code> in die lijst, dan lees je dat
        wachtwoord gewoon mee. De tool <code>onesixtyone</code> raadt community strings snel met een woordenlijst.</p>
        <p>SNMPv3 heeft echte gebruikers, authenticatie en versleuteling. Dat is wat je adviseert.</p>

        <h3>LDAP (TCP 389, LDAPS 636)</h3>
        <p>LDAP is de adresboekdienst, en in een Windows-domein de taal van Active Directory. Probeer een
        <strong>anonieme bind</strong>: <code>ldapsearch -x -H ldap://&lt;doel&gt; -s base namingcontexts</code> geeft
        de basis van de directory. Is anoniem zoeken toegestaan, dan haal je gebruikers, groepen en soms het
        <code>description</code>-veld op, waar beheerders nog altijd tijdelijke wachtwoorden in zetten.</p>

        <h3>RDP (TCP 3389) en WinRM (TCP 5985/5986)</h3>
        <p>Dit zijn de beheerdeuren van Windows: RDP voor het bureaublad, WinRM voor PowerShell op afstand (5985 is HTTP,
        5986 HTTPS). Zonder inloggegevens doe je er weinig mee, maar ze vertellen wel iets: het nmap-script
        <code>rdp-ntlm-info</code> geeft computernaam, domeinnaam en Windows-versie. Met gevonden inloggegevens controleer je
        of een account hier mag aanmelden (bijvoorbeeld met <code>netexec winrm</code>), want dat is precies de route die
        een aanvaller zou nemen. Een open RDP-poort naar internet is zelf al een bevinding: het is een van de meest
        misbruikte ingangen bij ransomware.</p>

        <h3>Databases</h3>
        <table>
          <thead><tr><th>Dienst</th><th>Poort</th><th>Waar het misgaat</th></tr></thead>
          <tbody>
            <tr><td>MySQL/MariaDB</td><td>3306</td><td>Bereikbaar vanaf het netwerk, <code>root</code> zonder wachtwoord of met een zwak wachtwoord.</td></tr>
            <tr><td>MSSQL</td><td>1433</td><td>Het account <code>sa</code> met een zwak wachtwoord; <code>xp_cmdshell</code> aan.</td></tr>
            <tr><td>PostgreSQL</td><td>5432</td><td>Standaardwachtwoorden, te ruime <code>pg_hba.conf</code>.</td></tr>
            <tr><td>Redis</td><td>6379</td><td>Geen authenticatie: <code>redis-cli -h &lt;doel&gt; ping</code> geeft <code>PONG</code> en je kunt alle sleutels lezen en schrijven.</td></tr>
            <tr><td>MongoDB</td><td>27017</td><td>Geen authenticatie, database direct leesbaar.</td></tr>
          </tbody>
        </table>
        <p>Redis en MongoDB waren jarenlang standaard zonder wachtwoord bereikbaar zodra ze op een netwerkadres luisterden.
        Nieuwere versies hebben veiliger standaarden (Redis kent sinds versie 3.2 een <em>protected mode</em>), maar oude
        of handmatig "opengezette" installaties kom je nog steeds tegen.</p>

        <div class="callout tip">
          <strong>Wat de beheerder doet:</strong> SNMP v1/v2c uit of op zijn minst een lange, unieke community string en
          een ACL op het beheernetwerk; liever SNMPv3. LDAP zonder anonieme bind. RDP en WinRM nooit direct op internet,
          alleen via VPN of een jump host met MFA. Databases luisteren op <code>127.0.0.1</code> of alleen op het
          applicatienetwerk en hebben altijd authenticatie.
        </div>
      `,
      lab: { type: 'cheatsheet', category: 'recon' },
      questions: [
        { q: 'Wat is de standaard community string voor alleen-lezen bij SNMP v1/v2c?', answer: ['public'],
          hints: ['Het tegenovergestelde van de schrijfstring "private".'],
          wrong: { 'private': 'Dat is de standaardwaarde voor schrijven.', 'admin': 'Geen standaardwaarde voor SNMP.' },
          explain: 'public. Wie die niet verandert, deelt systeeminformatie met iedereen op het netwerk.' },
        { q: 'Welke SNMP-versie adviseer je, omdat die echte gebruikers, authenticatie en versleuteling heeft?', answer: ['SNMPv3', 'v3', '3', 'snmp v3', 'versie 3'],
          hints: ['Het is de nieuwste versie.'],
          explain: 'SNMPv3. Versies 1 en 2c sturen de community string onversleuteld mee.' },
        { q: 'Je ziet poort 5985 open op een Windows-server. Welke dienst is dat?', options: ['WinRM over HTTP', 'RDP', 'SMB', 'WinRM over HTTPS'], answer: 0,
          wrong: { 1: 'RDP gebruikt 3389.', 2: 'SMB gebruikt 445.', 3: 'Dat is 5986.' },
          explain: '5985 is WinRM over HTTP, 5986 over HTTPS. Met geldige gegevens geeft het PowerShell op afstand.' },
        { q: 'Je stuurt redis-cli -h 10.10.30.15 ping en krijgt PONG terug. Wat weet je nu?', options: ['De Redis-server accepteert opdrachten zonder authenticatie', 'De server staat aan, maar je moet nog inloggen', 'Redis is uitgezet', 'Je hebt beheerrechten op het besturingssysteem'], answer: 0,
          wrong: { 1: 'Met verplichte authenticatie had je een NOAUTH-foutmelding gekregen.', 2: 'Dan was er geen antwoord gekomen.', 3: 'Je hebt toegang tot Redis zelf, niet tot het besturingssysteem. Dat is al ernstig genoeg.' },
          explain: 'PONG zonder wachtwoord betekent dat iedereen die de poort bereikt de data kan lezen en wijzigen.' },
      ],
    },

    {
      title: 'Taak 5 — Poort voor poort: srv-ops01',
      tryFirst: true,
      intro: `
        <p>Polderlicht BV (fictief) heeft je ingehuurd voor een interne test. Je doel is <code>10.10.30.15</code>.
        Lees eerst <code>cat scope.txt</code>. Scan daarna met <code>nmap -sV -sC -p- 10.10.30.15</code> en
        <code>nmap -sU --top-ports 20 10.10.30.15</code>, en enumereer elke dienst die je vindt. Typ
        <code>cat hulp.txt</code> voor de commando's die dit lab kent.</p>
      `,
      content: `
        <p>Een route die werkt, dienst voor dienst. De commando's staan ook in <code>hulp.txt</code>.</p>
        <ol>
          <li><strong>FTP</strong>: het script <code>ftp-anon</code> meldt anonieme toegang en een map <code>pub</code>.
          Bekijk die met <code>curl ftp://10.10.30.15/pub/</code> en lees de bestanden met
          <code>curl ftp://10.10.30.15/pub/LEESMIJ.txt</code>.</li>
          <li><strong>SSH</strong>: <code>nc -nv 10.10.30.15 22</code> voor de banner en
          <code>nmap -p22 --script ssh-auth-methods 10.10.30.15</code> voor de inlogmethodes.</li>
          <li><strong>SMB</strong>: <code>smbclient -N -L //10.10.30.15</code> toont de shares. Kijk in
          <code>docs</code> met <code>smbclient -N //10.10.30.15/docs -c 'ls'</code> en lees een bestand met
          <code>smbclient -N //10.10.30.15/docs -c 'get notulen-overleg.txt /dev/stdout'</code>. Probeer ook
          <code>backup$</code>.</li>
          <li><strong>HTTP</strong>: <code>curl -s http://10.10.30.15/</code> en lees de bron goed. Probeer
          <code>/robots.txt</code>, draai <code>gobuster dir -u http://10.10.30.15 -w /usr/share/wordlists/dirb/common.txt</code>
          en vraag een andere vhost op met <code>curl -s -H 'Host: NAAM' http://10.10.30.15/</code>, waarbij je NAAM
          vervangt door de volledige hostnaam.</li>
          <li><strong>DNS</strong>: <code>dig axfr polderlicht.nm.lab @10.10.30.15</code>.</li>
          <li><strong>SNMP</strong>: <code>snmpwalk -v2c -c public 10.10.30.15 system</code> en de procesparameters met
          <code>snmpwalk -v2c -c public 10.10.30.15 hrSWRunParameters</code>.</li>
          <li><strong>SMTP</strong>: <code>nc -nv 10.10.30.15 25</code> en
          <code>smtp-user-enum -M VRFY -U gebruikers.txt -t 10.10.30.15</code>.</li>
          <li><strong>LDAP</strong>: <code>ldapsearch -x -H ldap://10.10.30.15 -s base namingcontexts</code>.</li>
          <li><strong>Databases</strong>: <code>mysql -h 10.10.30.15 -u root</code>, <code>redis-cli -h 10.10.30.15 ping</code>,
          <code>redis-cli -h 10.10.30.15 keys '*'</code> en <code>redis-cli -h 10.10.30.15 get notitie</code>.</li>
        </ol>
        <div class="callout info">
          <strong>Let op de versie van LDAP:</strong> nmap noemt "OpenLDAP 2.2.X - 2.3.X". Dat is een bekende onnauwkeurige
          gok van de versiedetectie; moderne OpenLDAP-servers krijgen vaak dit label. Een versie uit <code>-sV</code> is een
          aanwijzing, geen bewijs.
        </div>
        <p>Schrijf bij elke vondst op hoe je hem vond. Een vondst bij de ene dienst is vaak de sleutel voor de volgende:
        een naam uit de notulen, een hostnaam uit DNS, een account uit SNMP.</p>
      `,
      lab: {
        type: 'terminal',
        shell: 'bash',
        user: 'student', host: 'kali-nm',
        home: '/home/student', cwd: '/home/student',
        motd: 'Interne test Polderlicht BV (fictief). Doel: 10.10.30.15. Begin met: cat scope.txt  en  cat hulp.txt',
        fs: {
          '/home/student/scope.txt': 'OPDRACHT NM-2026-311 (FICTIEF)\nOpdrachtgever: Polderlicht BV, afdeling ICT\nGetekend door: hoofd ICT, 2 december 2026\nScope: 10.10.30.15 (srv-ops01) en de diensten daarop\nToegestaan: scannen, enumereren, anoniem/standaard inloggen testen\nNIET toegestaan: wachtwoorden raden, data wijzigen of verwijderen, denial of service\nContact bij problemen: e.vermeer@polderlicht.nm.lab\n',
          '/home/student/hulp.txt': 'Commando\'s die dit lab kent (exact zo typen):\n\nnmap -sV -sC -p- 10.10.30.15\nnmap -sU --top-ports 20 10.10.30.15\nnmap -p22 --script ssh-auth-methods 10.10.30.15\ncurl ftp://10.10.30.15/pub/\ncurl ftp://10.10.30.15/pub/LEESMIJ.txt\nnc -nv 10.10.30.15 22\nnc -nv 10.10.30.15 25\nsmbclient -N -L //10.10.30.15\nsmbclient -N //10.10.30.15/docs -c \'ls\'\nsmbclient -N //10.10.30.15/docs -c \'get notulen-overleg.txt /dev/stdout\'\nsmbclient -N //10.10.30.15/backup$ -c \'ls\'\nnetexec smb 10.10.30.15 -u \'\' -p \'\' --shares\ncurl -s http://10.10.30.15/\ncurl -s http://10.10.30.15/robots.txt\ncurl -s http://10.10.30.15/oud-beheer/\ncurl -s http://10.10.30.15/.git/HEAD\ngobuster dir -u http://10.10.30.15 -w /usr/share/wordlists/dirb/common.txt\nffuf -u http://10.10.30.15/ -H \'Host: FUZZ.polderlicht.nm.lab\' -w subdomeinen.txt -fs 1832\ncurl -s -H \'Host: NAAM\' http://10.10.30.15/   (vul de hostnaam in)\ndig axfr polderlicht.nm.lab @10.10.30.15\nsnmpwalk -v2c -c public 10.10.30.15 system\nsnmpwalk -v2c -c public 10.10.30.15 hrSWRunParameters\nsnmpwalk -v2c -c private 10.10.30.15 system\nsmtp-user-enum -M VRFY -U gebruikers.txt -t 10.10.30.15\nldapsearch -x -H ldap://10.10.30.15 -s base namingcontexts\nmysql -h 10.10.30.15 -u root\nredis-cli -h 10.10.30.15 ping\nredis-cli -h 10.10.30.15 info server\nredis-cli -h 10.10.30.15 keys \'*\'\nredis-cli -h 10.10.30.15 get notitie\nsearchsploit proftpd 1.3.5\n\nGewone shell-commando\'s (ls, cat, grep, ...) werken ook.\n',
          '/home/student/gebruikers.txt': 'admin\nroot\ne.vermeer\nj.devries\nsvc_sync\nbackup\nplanning\n',
          '/home/student/subdomeinen.txt': 'www\nmail\nintranet\ndev\ntest\nvpn\nportal\nadmin\napi\nstaging\n',
          '/home/student/notities.md': '# srv-ops01 (10.10.30.15)\n\n| poort | dienst | versie | bevinding |\n|-------|--------|--------|-----------|\n|       |        |        |           |\n',
        },
        commands: {
          'nmap -sV -sC -p- 10.10.30.15': 'Starting Nmap 7.95 ( https://nmap.org ) at 2026-12-17 10:02 CET\nNmap scan report for srv-ops01.polderlicht.nm.lab (10.10.30.15)\nHost is up (0.0041s latency).\nNot shown: 65525 closed tcp ports (reset)\nPORT     STATE SERVICE     VERSION\n21/tcp   open  ftp         ProFTPD 1.3.5\n| ftp-anon: Anonymous FTP login allowed (FTP code 230)\n|_drwxr-xr-x   2 ftp      ftp          4096 Nov 26 09:14 pub\n22/tcp   open  ssh         OpenSSH 9.6p1 Ubuntu 3ubuntu13.5 (Ubuntu Linux; protocol 2.0)\n| ssh-hostkey:\n|   256 3c:91:6e:0a:58:d2:7b:41:aa:10:c4:5e:2f:8b:90:13 (ECDSA)\n|_  256 a7:02:fe:31:8d:6c:bb:59:14:e2:0f:73:c8:4a:d1:66 (ED25519)\n25/tcp   open  smtp        Postfix smtpd\n|_smtp-commands: srv-ops01.polderlicht.nm.lab, PIPELINING, SIZE 10240000, VRFY, ETRN, STARTTLS, ENHANCEDSTATUSCODES, 8BITMIME, DSN, SMTPUTF8, CHUNKING\n53/tcp   open  domain      ISC BIND 9.18.28 (Ubuntu Linux)\n80/tcp   open  http        nginx 1.24.0 (Ubuntu)\n|_http-title: Polderlicht BV - Storingen en planning\n| http-robots.txt: 1 disallowed entry\n|_/oud-beheer/\n|_http-server-header: nginx/1.24.0 (Ubuntu)\n139/tcp  open  netbios-ssn Samba smbd 4\n389/tcp  open  ldap        OpenLDAP 2.2.X - 2.3.X\n445/tcp  open  netbios-ssn Samba smbd 4\n3306/tcp open  mysql       MySQL 8.0.40-0ubuntu0.24.04.1\n6379/tcp open  redis       Redis key-value store 7.0.15\nService Info: Host: srv-ops01.polderlicht.nm.lab; OS: Linux; CPE: cpe:/o:linux:linux_kernel\n\nHost script results:\n| smb2-security-mode:\n|   3:1:1:\n|_    Message signing enabled but not required\n\nService detection performed. Please report any incorrect results at https://nmap.org/submit/ .\nNmap done: 1 IP address (1 host up) scanned in 94.31 seconds',
          'nmap -sU --top-ports 20 10.10.30.15': 'Starting Nmap 7.95 ( https://nmap.org ) at 2026-12-17 10:05 CET\nNmap scan report for srv-ops01.polderlicht.nm.lab (10.10.30.15)\nHost is up (0.0039s latency).\n\nPORT      STATE         SERVICE\n53/udp    open          domain\n67/udp    closed        dhcps\n68/udp    open|filtered dhcpc\n69/udp    closed        tftp\n123/udp   open          ntp\n135/udp   closed        msrpc\n137/udp   open          netbios-ns\n138/udp   open|filtered netbios-dgm\n139/udp   closed        netbios-ssn\n161/udp   open          snmp\n162/udp   closed        snmptrap\n445/udp   closed        microsoft-ds\n500/udp   closed        isakmp\n514/udp   closed        syslog\n520/udp   closed        route\n631/udp   closed        ipp\n1434/udp  closed        ms-sql-m\n1900/udp  closed        upnp\n4500/udp  closed        nat-t-ike\n49152/udp closed        unknown\n\nNmap done: 1 IP address (1 host up) scanned in 21.88 seconds',
          'nmap -p22 --script ssh-auth-methods 10.10.30.15': 'Starting Nmap 7.95 ( https://nmap.org ) at 2026-12-17 10:09 CET\nNmap scan report for srv-ops01.polderlicht.nm.lab (10.10.30.15)\nHost is up (0.0040s latency).\n\nPORT   STATE SERVICE\n22/tcp open  ssh\n| ssh-auth-methods:\n|   Supported authentication methods:\n|     publickey\n|_    password\n\nNmap done: 1 IP address (1 host up) scanned in 0.61 seconds',
          'curl ftp://10.10.30.15/pub/': '-rw-r--r--   1 ftp      ftp           356 Nov 26 09:14 LEESMIJ.txt\n-rw-r--r--   1 ftp      ftp          1204 Nov 26 09:12 storingsrooster-dec.csv',
          'curl ftp://10.10.30.15/pub/LEESMIJ.txt': 'Map voor leveranciers van Polderlicht BV.\nHier staan de storingsroosters zodat leveranciers weten wie dienst heeft.\nUploaden is sinds de migratie uitgeschakeld.\nVragen? Mail e.vermeer@polderlicht.nm.lab\n\nNM{anonieme_ftp_deelt_alles}',
          'curl ftp://10.10.30.15/pub/storingsrooster-dec.csv': 'week;dienst;naam;telefoon\n49;storing;J. de Vries;06-00000049\n50;storing;E. Vermeer;06-00000050\n51;storing;S. Bakker;06-00000051',
          'nc -nv 10.10.30.15 22': '(UNKNOWN) [10.10.30.15] 22 (ssh) open\nSSH-2.0-OpenSSH_9.6p1 Ubuntu-3ubuntu13.5',
          'nc -nv 10.10.30.15 25': '(UNKNOWN) [10.10.30.15] 25 (smtp) open\n220 srv-ops01.polderlicht.nm.lab ESMTP Postfix (Ubuntu)',
          'smbclient -N -L //10.10.30.15': 'Anonymous login successful\n\n\tSharename       Type      Comment\n\t---------       ----      -------\n\tprint$          Disk      Printer Drivers\n\tdocs            Disk      Afdeling planning\n\tbackup$         Disk      Back-ups (alleen beheer)\n\tIPC$            IPC       IPC Service (srv-ops01 server (Samba, Ubuntu))\nSMB1 disabled -- no workgroup available',
          "smbclient -N //10.10.30.15/docs -c 'ls'": 'Anonymous login successful\n  .                                   D        0  Thu Nov 26 09:20:11 2026\n  ..                                  D        0  Thu Nov 26 09:01:42 2026\n  notulen-overleg.txt                 N      468  Thu Nov 26 09:20:11 2026\n  planning-q1.xlsx                    N    18311  Thu Nov 26 09:18:03 2026\n\n\t\t20511312 blocks of size 1024. 14200118 blocks available',
          "smbclient -N //10.10.30.15/docs -c 'get notulen-overleg.txt /dev/stdout'": 'Anonymous login successful\nNotulen overleg ICT - 26 november 2026\nAanwezig: Erik Vermeer, Jasper de Vries\n\n1. Migratie naar het nieuwe intranet is klaar. Het oude intranet draait nog op srv-ops01, Erik zet het uit.\n2. Het sync-script draait nog met het wachtwoord op de opdrachtregel. Jasper zet het in de kluis.\n3. SNMP-monitoring: community string later aanpassen.\n\nNM{null_session_opent_share}\ngetting file \\notulen-overleg.txt of size 468 as /dev/stdout (457.0 KiloBytes/sec) (average 457.0 KiloBytes/sec)',
          "smbclient -N //10.10.30.15/backup$ -c 'ls'": 'Anonymous login successful\ntree connect failed: NT_STATUS_ACCESS_DENIED',
          "netexec smb 10.10.30.15 -u '' -p '' --shares": "SMB         10.10.30.15     445    SRV-OPS01        [*] Unix - Samba (name:SRV-OPS01) (domain:polderlicht.nm.lab) (signing:False) (SMBv1:False)\nSMB         10.10.30.15     445    SRV-OPS01        [+] polderlicht.nm.lab\\:\nSMB         10.10.30.15     445    SRV-OPS01        [*] Enumerated shares\nSMB         10.10.30.15     445    SRV-OPS01        Share           Permissions     Remark\nSMB         10.10.30.15     445    SRV-OPS01        -----           -----------     ------\nSMB         10.10.30.15     445    SRV-OPS01        print$                          Printer Drivers\nSMB         10.10.30.15     445    SRV-OPS01        docs            READ            Afdeling planning\nSMB         10.10.30.15     445    SRV-OPS01        backup$                         Back-ups (alleen beheer)\nSMB         10.10.30.15     445    SRV-OPS01        IPC$                            IPC Service (srv-ops01 server (Samba, Ubuntu))",
          'curl -s http://10.10.30.15/': '<!DOCTYPE html>\n<html lang="nl">\n<head><title>Polderlicht BV - Storingen en planning</title></head>\n<body>\n  <h1>Storingen en planning</h1>\n  <p>Meld storingen bij de dienstdoende monteur.</p>\n  <!-- oud intranet: intranet.polderlicht.nm.lab, nog uitzetten (Erik) -->\n  <script src="/js/rooster.js"></script>\n</body>\n</html>',
          'curl -s http://10.10.30.15/robots.txt': 'User-agent: *\nDisallow: /oud-beheer/',
          'curl -s http://10.10.30.15/oud-beheer/': '<html>\n<head><title>403 Forbidden</title></head>\n<body>\n<center><h1>403 Forbidden</h1></center>\n<hr><center>nginx/1.24.0 (Ubuntu)</center>\n</body>\n</html>',
          'curl -s http://10.10.30.15/.git/HEAD': 'ref: refs/heads/main',
          'gobuster dir -u http://10.10.30.15 -w /usr/share/wordlists/dirb/common.txt': '===============================================================\nGobuster v3.6\n===============================================================\n[+] Url:                     http://10.10.30.15\n[+] Method:                  GET\n[+] Threads:                 10\n[+] Wordlist:                /usr/share/wordlists/dirb/common.txt\n[+] Negative Status codes:   404\n===============================================================\nStarting gobuster in directory enumeration mode\n===============================================================\n/.git/HEAD            (Status: 200) [Size: 21]\n/index.html           (Status: 200) [Size: 1832]\n/js                   (Status: 301) [Size: 178] [--> http://10.10.30.15/js/]\n/oud-beheer           (Status: 301) [Size: 178] [--> http://10.10.30.15/oud-beheer/]\n/robots.txt           (Status: 200) [Size: 34]\n/uploads              (Status: 403) [Size: 162]\nProgress: 4614 / 4615 (99.98%)\n===============================================================\nFinished\n===============================================================',
          "ffuf -u http://10.10.30.15/ -H 'Host: FUZZ.polderlicht.nm.lab' -w subdomeinen.txt -fs 1832": "        /'___\\  /'___\\           /'___\\\n       /\\ \\__/ /\\ \\__/  __  __  /\\ \\__/\n        :: ffuf v2.1.0 ::\n________________________________________________\n :: Method           : GET\n :: URL              : http://10.10.30.15/\n :: Wordlist         : FUZZ: /home/student/subdomeinen.txt\n :: Header           : Host: FUZZ.polderlicht.nm.lab\n :: Filter           : Response size: 1832\n________________________________________________\n\nintranet                [Status: 200, Size: 604, Words: 71, Lines: 14, Duration: 6ms]\ndev                     [Status: 401, Size: 188, Words: 6, Lines: 8, Duration: 5ms]\n:: Progress: [10/10] :: Job [1/1] :: 0 req/sec :: Duration: [0:00:00] :: Errors: 0 ::",
          "curl -s -H 'Host: intranet.polderlicht.nm.lab' http://10.10.30.15/": 'Polderlicht intranet (OUDE OMGEVING - alleen-lezen)\n\nNieuws\n- 12-11: nieuwe planningsmodule live, zie het nieuwe intranet\n- 03-10: wachtwoorden voortaan in de kluis, niet in scripts\n\nBeheer: zie /beheer (uitgeschakeld)\n\nNM{vhost_achter_hetzelfde_ip}',
          'curl -s -H "Host: intranet.polderlicht.nm.lab" http://10.10.30.15/': 'Polderlicht intranet (OUDE OMGEVING - alleen-lezen)\n\nNieuws\n- 12-11: nieuwe planningsmodule live, zie het nieuwe intranet\n- 03-10: wachtwoorden voortaan in de kluis, niet in scripts\n\nBeheer: zie /beheer (uitgeschakeld)\n\nNM{vhost_achter_hetzelfde_ip}',
          "curl -s -H 'Host: dev.polderlicht.nm.lab' http://10.10.30.15/": '<html>\n<head><title>401 Authorization Required</title></head>\n<body>\n<center><h1>401 Authorization Required</h1></center>\n<hr><center>nginx/1.24.0 (Ubuntu)</center>\n</body>\n</html>',
          'curl -s -H "Host: dev.polderlicht.nm.lab" http://10.10.30.15/': '<html>\n<head><title>401 Authorization Required</title></head>\n<body>\n<center><h1>401 Authorization Required</h1></center>\n<hr><center>nginx/1.24.0 (Ubuntu)</center>\n</body>\n</html>',
          "curl -s -H 'Host: kassa-test-2019.polderlicht.nm.lab' http://10.10.30.15/": 'Kassasysteem - TESTOMGEVING 2019\nNiet voor productie. Testdata van echte klanten uit export juni 2019.\nBeheer: /admin (standaardaccount nooit gewijzigd)\n\nNM{vergeten_vhost_uit_de_zone}',
          'curl -s -H "Host: kassa-test-2019.polderlicht.nm.lab" http://10.10.30.15/': 'Kassasysteem - TESTOMGEVING 2019\nNiet voor productie. Testdata van echte klanten uit export juni 2019.\nBeheer: /admin (standaardaccount nooit gewijzigd)\n\nNM{vergeten_vhost_uit_de_zone}',
          'dig axfr polderlicht.nm.lab @10.10.30.15': '; <<>> DiG 9.18.28 <<>> axfr polderlicht.nm.lab @10.10.30.15\n;; global options: +cmd\npolderlicht.nm.lab.\t3600\tIN\tSOA\tns1.polderlicht.nm.lab. hostmaster.polderlicht.nm.lab. 2026112601 3600 900 1209600 3600\npolderlicht.nm.lab.\t3600\tIN\tNS\tns1.polderlicht.nm.lab.\npolderlicht.nm.lab.\t3600\tIN\tMX\t10 srv-ops01.polderlicht.nm.lab.\npolderlicht.nm.lab.\t3600\tIN\tTXT\t"v=spf1 mx -all"\n_notitie.polderlicht.nm.lab. 3600 IN\tTXT\t"NM{zone_transfer_lekt_kaart}"\ndev.polderlicht.nm.lab.\t3600\tIN\tA\t10.10.30.15\nintranet.polderlicht.nm.lab. 3600 IN\tA\t10.10.30.15\nkassa-test-2019.polderlicht.nm.lab. 3600 IN A\t10.10.30.15\nns1.polderlicht.nm.lab.\t3600\tIN\tA\t10.10.30.15\nsrv-ops01.polderlicht.nm.lab. 3600 IN\tA\t10.10.30.15\nvpn.polderlicht.nm.lab.\t3600\tIN\tA\t203.0.113.40\nwww.polderlicht.nm.lab.\t3600\tIN\tCNAME\tsrv-ops01.polderlicht.nm.lab.\npolderlicht.nm.lab.\t3600\tIN\tSOA\tns1.polderlicht.nm.lab. hostmaster.polderlicht.nm.lab. 2026112601 3600 900 1209600 3600\n;; Query time: 3 msec\n;; SERVER: 10.10.30.15#53(10.10.30.15) (TCP)\n;; WHEN: Thu Dec 17 10:14:02 CET 2026\n;; XFR size: 13 records (messages 1, bytes 571)',
          'dig axfr @10.10.30.15 polderlicht.nm.lab': '; <<>> DiG 9.18.28 <<>> axfr @10.10.30.15 polderlicht.nm.lab\n;; global options: +cmd\npolderlicht.nm.lab.\t3600\tIN\tSOA\tns1.polderlicht.nm.lab. hostmaster.polderlicht.nm.lab. 2026112601 3600 900 1209600 3600\npolderlicht.nm.lab.\t3600\tIN\tNS\tns1.polderlicht.nm.lab.\npolderlicht.nm.lab.\t3600\tIN\tMX\t10 srv-ops01.polderlicht.nm.lab.\npolderlicht.nm.lab.\t3600\tIN\tTXT\t"v=spf1 mx -all"\n_notitie.polderlicht.nm.lab. 3600 IN\tTXT\t"NM{zone_transfer_lekt_kaart}"\ndev.polderlicht.nm.lab.\t3600\tIN\tA\t10.10.30.15\nintranet.polderlicht.nm.lab. 3600 IN\tA\t10.10.30.15\nkassa-test-2019.polderlicht.nm.lab. 3600 IN A\t10.10.30.15\nns1.polderlicht.nm.lab.\t3600\tIN\tA\t10.10.30.15\nsrv-ops01.polderlicht.nm.lab. 3600 IN\tA\t10.10.30.15\nvpn.polderlicht.nm.lab.\t3600\tIN\tA\t203.0.113.40\nwww.polderlicht.nm.lab.\t3600\tIN\tCNAME\tsrv-ops01.polderlicht.nm.lab.\npolderlicht.nm.lab.\t3600\tIN\tSOA\tns1.polderlicht.nm.lab. hostmaster.polderlicht.nm.lab. 2026112601 3600 900 1209600 3600\n;; Query time: 3 msec\n;; SERVER: 10.10.30.15#53(10.10.30.15) (TCP)\n;; WHEN: Thu Dec 17 10:14:02 CET 2026\n;; XFR size: 13 records (messages 1, bytes 571)',
          'snmpwalk -v2c -c public 10.10.30.15 system': 'SNMPv2-MIB::sysDescr.0 = STRING: Linux srv-ops01 6.8.0-49-generic #49-Ubuntu SMP PREEMPT_DYNAMIC x86_64\nSNMPv2-MIB::sysObjectID.0 = OID: NET-SNMP-MIB::netSnmpAgentOIDs.10\nDISMAN-EVENT-MIB::sysUpTimeInstance = Timeticks: (90412311) 10 days, 11:08:43.11\nSNMPv2-MIB::sysContact.0 = STRING: Erik Vermeer <e.vermeer@polderlicht.nm.lab>\nSNMPv2-MIB::sysName.0 = STRING: srv-ops01\nSNMPv2-MIB::sysLocation.0 = STRING: Serverruimte Lelystad, rek 2\nSNMPv2-MIB::sysServices.0 = INTEGER: 72',
          'snmpwalk -v2c -c public 10.10.30.15 hrSWRunParameters': 'HOST-RESOURCES-MIB::hrSWRunParameters.1 = STRING: "splash"\nHOST-RESOURCES-MIB::hrSWRunParameters.644 = STRING: "-f"\nHOST-RESOURCES-MIB::hrSWRunParameters.702 = STRING: "-u bind"\nHOST-RESOURCES-MIB::hrSWRunParameters.811 = STRING: "-LOw -u Debian-snmp -g Debian-snmp -I -smux mteTrigger mteTriggerConf -f"\nHOST-RESOURCES-MIB::hrSWRunParameters.1290 = STRING: "/opt/sync/sync.sh --user svc_sync --pass Dijkgraaf-2026 --doel planning"\nHOST-RESOURCES-MIB::hrSWRunParameters.1377 = STRING: "--daemonize no --protected-mode no"\nHOST-RESOURCES-MIB::hrSWRunParameters.1502 = STRING: "-D /etc/ssh/sshd_config"',
          'snmpwalk -v2c -c private 10.10.30.15 system': 'Timeout: No Response from 10.10.30.15',
          'smtp-user-enum -M VRFY -U gebruikers.txt -t 10.10.30.15': 'Starting smtp-user-enum v1.2 ( http://pentestmonkey.net/tools/smtp-user-enum )\n\n ----------------------------------------------------------\n|                   Scan Information                       |\n ----------------------------------------------------------\n\nMode ..................... VRFY\nWorker Processes ......... 5\nUsernames file ........... gebruikers.txt\nTarget count ............. 1\nUsername count ........... 7\nTarget TCP port .......... 25\nQuery timeout ............ 5 secs\n\n######## Scan started at Thu Dec 17 10:21:40 2026 #########\n10.10.30.15: root exists\n10.10.30.15: e.vermeer exists\n10.10.30.15: svc_sync exists\n10.10.30.15: backup exists\n######## Scan completed at Thu Dec 17 10:21:41 2026 #########\n4 results.\n\n7 queries in 1 seconds (7.0 queries / sec)',
          'ldapsearch -x -H ldap://10.10.30.15 -s base namingcontexts': '# extended LDIF\n#\n# LDAPv3\n# base <> (default) with scope baseObject\n# filter: (objectclass=*)\n# requesting: namingcontexts\n#\n\n#\ndn:\nnamingContexts: dc=polderlicht,dc=nm,dc=lab\n\n# search result\nsearch: 2\nresult: 0 Success\n\n# numResponses: 2\n# numEntries: 1',
          'mysql -h 10.10.30.15 -u root': "ERROR 1045 (28000): Access denied for user 'root'@'10.10.30.5' (using password: NO)",
          'redis-cli -h 10.10.30.15 ping': 'PONG',
          'redis-cli -h 10.10.30.15 info server': '# Server\nredis_version:7.0.15\nredis_git_sha1:00000000\nredis_mode:standalone\nos:Linux 6.8.0-49-generic x86_64\narch_bits:64\ntcp_port:6379\nuptime_in_days:10\nconfig_file:/etc/redis/redis.conf',
          "redis-cli -h 10.10.30.15 keys '*'": '1) "sessie:8812"\n2) "sessie:8817"\n3) "notitie"\n4) "planning:cache"',
          'redis-cli -h 10.10.30.15 keys "*"': '1) "sessie:8812"\n2) "sessie:8817"\n3) "notitie"\n4) "planning:cache"',
          'redis-cli -h 10.10.30.15 get notitie': '"Cache van de planningsmodule. NM{redis_zonder_wachtwoord}"',
          'redis-cli -h 10.10.30.15 get sessie:8812': '"{\\"gebruiker\\":\\"j.devries\\",\\"rol\\":\\"planner\\",\\"verloopt\\":\\"2026-12-17T18:00:00Z\\"}"',
          'searchsploit proftpd 1.3.5': '---------------------------------------------------------------- ---------------------------------\n Exploit Title                                                  |  Path\n---------------------------------------------------------------- ---------------------------------\nProFTPd 1.3.5 - \'mod_copy\' Command Execution (Metasploit)       | linux/remote/37262.rb\nProFTPd 1.3.5 - \'mod_copy\' Remote Command Execution             | linux/remote/36803.py\nProFTPd 1.3.5 - \'mod_copy\' Remote Command Execution (2)         | linux/remote/49908.py\nProFTPd 1.3.5 - File Copy                                       | linux/remote/36742.txt\n---------------------------------------------------------------- ---------------------------------\nShellcodes: No Results\n\n(In dit lab lees je alleen de titels. Je voert niets uit: het doel is de versie aan een bekend probleem koppelen.)',
        },
      },
      questions: [
        { q: 'Welke vlag staat in het LEESMIJ-bestand op de anonieme FTP-server?', answer: ['NM{anonieme_ftp_deelt_alles}'],
          hints: ['nmap meldt "Anonymous FTP login allowed" en een map pub.', 'Gebruik curl ftp://10.10.30.15/pub/ en daarna de bestandsnaam erachter.'],
          explain: 'Anonieme FTP met een leesbare map. De vlag is onschuldig, maar het rooster met namen en telefoonnummers is in een echte test al een bevinding.' },
        { q: 'Welke vlag staat in de notulen op de SMB-share docs?', answer: ['NM{null_session_opent_share}'],
          hints: ['Som eerst de shares op met smbclient -N -L //10.10.30.15.', 'Gebruik smbclient -N //10.10.30.15/docs -c \'ls\' en daarna het get-commando uit hulp.txt.'],
          wrong: { '/^NM\\{anonieme/i': 'Dat is de FTP-vlag. Deze staat op de SMB-share.' },
          explain: 'De share docs is zonder wachtwoord leesbaar. De notulen verraden bovendien twee nieuwe sporen: het oude intranet en een wachtwoord op een opdrachtregel.' },
        { q: 'De notulen noemen een script met een wachtwoord op de opdrachtregel. Welk account gebruikt dat script volgens de SNMP-proceslijst?', answer: ['svc_sync'],
          hints: ['SNMP met community string public geeft de opdrachtregels van processen.', 'Vraag hrSWRunParameters op met snmpwalk.', 'Zoek de regel met /opt/sync/sync.sh en kijk achter --user.'],
          wrong: { 'e.vermeer': 'Erik staat als contactpersoon in SNMP, maar het script draait met een serviceaccount.', 'Dijkgraaf-2026': 'Dat is het wachtwoord. Gevraagd is het account.', 'root': 'Het script geeft zelf een gebruiker mee aan --user.' },
          why: 'Dit is enumeratie in de praktijk: drie diensten (SMB, SNMP en SMTP) vertellen samen een verhaal dat geen van ze alleen vertelt. De opdracht verbiedt wachtwoorden raden, maar een gevonden wachtwoord meld je direct aan je contactpersoon.',
          explain: 'svc_sync. VRFY bevestigt bovendien dat het account bestaat. In het rapport staan beide fouten: SNMP met public, en een wachtwoord op de opdrachtregel.' },
        { q: 'Welke vlag geeft de zone transfer prijs?', answer: ['NM{zone_transfer_lekt_kaart}'],
          hints: ['Gebruik dig axfr met de domeinnaam en het IP-adres van de naamserver.', 'Het commando staat in de uitleg en in hulp.txt.', 'Kijk naar de TXT-records.'],
          explain: 'De naamserver geeft de hele zone aan iedereen. Behalve de vlag staan er hostnamen in die je nergens anders vindt.' },
        { q: 'Welke vlag staat op het oude intranet?', answer: ['NM{vhost_achter_hetzelfde_ip}'],
          hints: ['De hostnaam staat in commentaar in de bron van de hoofdpagina.', 'Stuur een verzoek naar hetzelfde IP-adres met een andere Host-header.', 'curl -s -H \'Host: intranet.polderlicht.nm.lab\' http://10.10.30.15/'],
          explain: 'Dezelfde server, een andere Host-header, een andere site. Het oude intranet had uit moeten staan.' },
        { q: 'Welke vlag staat in Redis?', answer: ['NM{redis_zonder_wachtwoord}'],
          hints: ['redis-cli -h 10.10.30.15 ping geeft PONG: geen wachtwoord nodig.', 'Som de sleutels op met keys en lees de sleutel notitie.'],
          explain: 'Redis zonder authenticatie, bereikbaar vanaf het netwerk. De procesregel in SNMP liet al zien waarom: --protected-mode no.' },
      ],
    },

    {
      title: 'Taak 6 — Van versie naar CVE, en wat de beheerder doet',
      content: `
        <h3>Versie opzoeken</h3>
        <p>Je hebt een lijst met producten en versies. De volgende stap is per versie nagaan of er bekende kwetsbaarheden
        zijn. Een bekende kwetsbaarheid krijgt een <strong>CVE-nummer</strong> (Common Vulnerabilities and Exposures),
        bijvoorbeeld <code>CVE-2024-6387</code>.</p>
        <ul>
          <li><strong>NVD</strong> (National Vulnerability Database, nvd.nist.gov) beschrijft elke CVE, met de getroffen
          versies en een CVSS-score.</li>
          <li><strong>searchsploit</strong> doorzoekt offline een kopie van Exploit-DB: <code>searchsploit &lt;product&gt; &lt;versie&gt;</code>.
          Je krijgt titels en paden van publieke proof-of-concepts. In een opdracht lees je die eerst helemaal door en
          gebruik je ze alleen als de scope het toestaat; je draait nooit blind code van internet tegen een klant.</li>
          <li>De adviezen van de leverancier en van de distributie (Ubuntu Security Notices, Debian Security Tracker).</li>
        </ul>

        <h3>De valkuil: backports</h3>
        <p>Neem de banner <code>OpenSSH_9.6p1 Ubuntu-3ubuntu13.5</code>. Upstream is OpenSSH 9.6p1 kwetsbaar voor
        <em>regreSSHion</em> (CVE-2024-6387, versies 8.5p1 tot en met 9.7p1). Toch is deze server niet kwetsbaar. Ubuntu
        repareert lekken door de fix terug te zetten in de eigen pakketversie (een <strong>backport</strong>), zonder het
        versienummer van OpenSSH te verhogen. Voor Ubuntu 24.04 zit de fix vanaf pakket <code>9.6p1-3ubuntu13.3</code>.
        Het achtervoegsel <code>3ubuntu13.5</code> is nieuwer. Wie alleen naar "9.6p1" kijkt, rapporteert een
        vals-positief, en dat kost je geloofwaardigheid bij de klant.</p>
        <p>Omgekeerd geldt het ook: ProFTPD 1.3.5 is een oude upstream-versie zonder distributie-achtervoegsel. Daarvoor
        bestaat een bekend probleem in de module <code>mod_copy</code> (CVE-2015-3306): de opdrachten <code>SITE CPFR</code>
        en <code>SITE CPTO</code> konden zonder inloggen bestanden kopiëren. Je controleert in de opdracht of de module
        geladen is voordat je het rapporteert, en je beschrijft het risico zonder de server te beschadigen.</p>

        <h3>Wat de beheerder ertegen doet</h3>
        <table>
          <thead><tr><th>Bevinding</th><th>Maatregel</th></tr></thead>
          <tbody>
            <tr><td>Anonieme FTP met interne gegevens</td><td>Anoniem uit, FTP vervangen door SFTP, oude software bijwerken.</td></tr>
            <tr><td>SMB-share leesbaar zonder wachtwoord</td><td>Gasttoegang en null sessions uit, rechten per groep, signing verplicht.</td></tr>
            <tr><td>Open zone transfer</td><td><code>allow-transfer</code> beperken tot de secundaire naamservers.</td></tr>
            <tr><td>Oude vhost en testomgeving actief</td><td>Echt verwijderen, ook uit DNS. Testdata hoort niet uit productie te komen.</td></tr>
            <tr><td>SNMP met <code>public</code></td><td>SNMPv3, of een sterke string met ACL; geen wachtwoorden op opdrachtregels.</td></tr>
            <tr><td>VRFY aan</td><td>VRFY en EXPN uitzetten.</td></tr>
            <tr><td>Redis zonder wachtwoord</td><td>Alleen op localhost luisteren, <code>protected-mode yes</code>, authenticatie of ACL's aan.</td></tr>
          </tbody>
        </table>
        <p>De rode draad: <strong>attack surface reduction</strong>. Elke dienst die er niet hoeft te zijn, is een deur
        minder. Een beheerder die zelf eens per kwartaal een poortscan en deze enumeratie op de eigen servers draait, vindt
        de meeste van deze fouten voordat een ander dat doet.</p>
      `,
      questions: [
        { q: 'Volgens searchsploit (in het lab van taak 5): in welke module van ProFTPD 1.3.5 zit het bekende probleem?', answer: ['mod_copy'],
          hints: ['Draai searchsploit proftpd 1.3.5 in het lab van taak 5.', 'De naam staat tussen aanhalingstekens in de titels.'],
          explain: 'mod_copy (CVE-2015-3306). Je rapporteert het als je bevestigt dat de module geladen is, zonder de server te beschadigen.' },
        { q: 'Een scanner meldt dat OpenSSH 9.6p1 Ubuntu-3ubuntu13.5 kwetsbaar is voor CVE-2024-6387. Wat doe je?', options: ['De distributieversie nakijken: Ubuntu heeft de fix in 3ubuntu13.3 teruggezet, dus dit is een vals-positief', 'Direct als kritiek rapporteren, want 9.6p1 valt in het kwetsbare bereik', 'De SSH-dienst uitzetten', 'Een exploit van internet draaien om het zeker te weten'], answer: 0,
          wrong: { 1: 'Het upstream-versienummer zegt niets over teruggezette fixes. Zo rapporteer je een vals-positief.', 2: 'Dat is niet aan jou als tester, en het is ook niet nodig.', 3: 'Onbekende code tegen een klant draaien is onverantwoord en meestal buiten scope.' },
          why: 'Vals-positieven ondermijnen het vertrouwen in je hele rapport. Een goede tester controleert de distributieversie.',
          explain: 'Backport: de fix zit in het Ubuntu-pakket zonder dat het OpenSSH-versienummer verandert.' },
        { q: 'Boss: welke vlag staat op de testomgeving die je alleen vindt als je twee diensten van srv-ops01 combineert?', boss: true, answer: ['NM{vergeten_vhost_uit_de_zone}'],
          hints: ['De vhost-fuzzer van taak 5 vond intranet en dev, maar niet alles. Welke dienst gaf een volledige lijst met hostnamen?', 'De zone transfer noemt een hostnaam die niet in subdomeinen.txt staat en naar 10.10.30.15 wijst.', 'Vraag kassa-test-2019.polderlicht.nm.lab op via de Host-header.'],
          wrong: { '/^NM\\{zone_transfer/i': 'Dat is de vlag uit het TXT-record. Gebruik de hostnamen uit de zone voor de volgende stap.', '/^NM\\{vhost_achter/i': 'Dat is het oude intranet, dat je via het HTML-commentaar vond. Er is nog een vhost.' },
          why: 'Woordenlijsten vinden alleen namen die erin staan. Vergeten testomgevingen met echte klantdata hebben juist ongebruikelijke namen; DNS, certificaten en documenten vinden ze wel.',
          explain: 'De zone transfer noemt kassa-test-2019.polderlicht.nm.lab. Met die naam in de Host-header geeft de webserver een testomgeving met klantdata uit 2019 en een nooit gewijzigd standaardaccount.' },
      ],
    },

    {
      title: 'Taak 7 — Zo komt dit voor op een examen',
      kind: 'examen', optional: true,
      content: `
        <p>Praktijkexamens als eJPT, PNPT en OSCP geven je een netwerk en een tijdslimiet. Wie systematisch enumereert,
        vindt de ingang; wie direct gaat "exploiten", raakt vast. Theorievragen toetsen of je bij een bevinding de juiste
        volgende stap en de juiste dienst kent. De afleiders zijn vaak diensten die op elkaar lijken of stappen in de
        verkeerde volgorde.</p>
      `,
      questions: [
        { q: 'Een nmap-scan toont alleen 22/tcp (OpenSSH) en 80/tcp (Apache). De website is een statische pagina. Wat is de beste volgende stap?', options: ['Directory brute-forcing en zoeken naar vhosts op poort 80', 'Wachtwoorden raden op SSH met een grote woordenlijst', 'Een exploit voor de Apache-versie zoeken en direct draaien', 'Stoppen: er is niets te vinden'], answer: 0,
          wrong: { 1: 'Luidruchtig, traag en vaak buiten de regels. Eerst de webkant uitputten.', 2: 'Eerst enumereren, dan pas zoeken en lezen. Blind draaien is geen methode.', 3: 'Een statische voorpagina zegt niets over de rest van de server.' },
          explain: 'Bij weinig poorten zit de ingang meestal in de webapplicatie: verborgen mappen, vhosts, back-ups.' },
        { q: 'Welke combinatie van poort en dienst is juist?', options: ['161/udp SNMP, 389/tcp LDAP, 5985/tcp WinRM', '161/tcp SMB, 389/udp DNS, 5985/tcp RDP', '161/udp LDAP, 389/tcp SNMP, 5985/tcp SSH', '161/udp SNMP, 389/tcp RDP, 5985/tcp SMB'], answer: 0,
          wrong: { 1: 'SMB is 445/tcp, DNS 53 en RDP 3389.', 2: 'LDAP en SNMP zijn verwisseld, en SSH is 22.', 3: 'RDP is 3389 en SMB 445.' },
          explain: 'SNMP 161/udp, LDAP 389/tcp, WinRM 5985/tcp (HTTP).' },
        { q: 'smbclient -N -L geeft "NT_STATUS_ACCESS_DENIED", maar netexec smb laat met een leeg wachtwoord het domein en de hostnaam zien. Wat concludeer je?', options: ['Null sessions mogen geen shares opsommen, maar SMB geeft wel basisinformatie prijs', 'De server draait geen SMB', 'De share is versleuteld', 'Je hebt beheerrechten'], answer: 0,
          wrong: { 1: 'Dan had je geen antwoord gekregen.', 2: 'Een weigering zegt iets over rechten, niet over versleuteling.', 3: 'Een geweigerde opsomming wijst juist op beperkte rechten.' },
          explain: 'De onderhandeling geeft altijd wat informatie (naam, domein, signing). De shares opsommen is hier goed afgeschermd.' },
      ],
    },
  ],
  check: [
    { q: 'Wat is het verschil tussen een poortscan en enumeratie?', options: ['De poortscan vindt open deuren; enumeratie vraagt elke dienst uit naar gebruikers, bestanden, namen en instellingen', 'Er is geen verschil', 'Enumeratie is passief, een poortscan actief', 'Enumeratie is alleen voor webapplicaties'], answer: 0, explain: 'Enumeratie gaat per dienst de diepte in, en daar zit meestal de ingang.' },
    { q: 'Wat levert een open zone transfer op?', options: ['De volledige lijst met hostnamen en records van het domein', 'Het wachtwoord van de naamserver', 'Toegang tot de mailserver', 'Een kopie van de website'], answer: 0, explain: 'AXFR geeft de hele zone, inclusief vergeten test- en beheerhosts.' },
    { q: 'Waarom vertrouw je een versienummer uit een banner niet blind?', options: ['Distributies zetten fixes terug zonder het upstream-versienummer te verhogen, en nmap gokt soms', 'Banners zijn altijd vals', 'Versienummers zeggen niets over kwetsbaarheden', 'Omdat CVE-nummers elk jaar veranderen'], answer: 0, explain: 'Backports en onnauwkeurige versiedetectie leiden tot vals-positieven. Controleer de pakketversie.' },
    { q: 'Welke maatregel neemt een open Redis-server het best weg?', options: ['Alleen op localhost of het applicatienetwerk laten luisteren, met authenticatie aan', 'De poort veranderen naar 16379', 'De sleutels een moeilijke naam geven', 'Een banner toevoegen dat toegang verboden is'], answer: 0, explain: 'Een andere poort of naam is verstoppen. Bereikbaarheid beperken en authenticatie aanzetten lost het op.' },
  ],
  terms: [
    { term: 'Enumeratie', def: 'Stelselmatig uitvragen van een dienst: gebruikers, shares, mappen, records, versies en instellingen.' },
    { term: 'Banner grabbing', def: 'Verbinding maken met een dienst en lezen wat hij uit zichzelf over product en versie vertelt.' },
    { term: 'Null session', def: 'Een SMB-verbinding zonder gebruikersnaam en wachtwoord; bij een slecht ingestelde server geeft die shares en gebruikers prijs.' },
    { term: 'Virtual host (vhost)', def: 'Meerdere websites op één IP-adres; de server kiest de site aan de hand van de Host-header.' },
    { term: 'Directory brute-forcing', def: 'Met een woordenlijst duizenden paden proberen om verborgen mappen en bestanden te vinden (gobuster, ffuf).' },
    { term: 'Zone transfer (AXFR)', def: 'DNS-aanvraag die een volledige zone kopieert; bedoeld voor secundaire naamservers, een lek als iedereen hem mag doen.' },
    { term: 'Community string', def: 'Het gedeelde "wachtwoord" van SNMP v1/v2c; de standaardwaarden zijn public en private.' },
    { term: 'VRFY en EXPN', def: 'SMTP-commando\'s die controleren of een mailbox bestaat of een lijst uitklappen; bruikbaar om gebruikers op te sommen.' },
    { term: 'CVE', def: 'Common Vulnerabilities and Exposures: een uniek nummer voor een publiek bekende kwetsbaarheid, beschreven in onder meer de NVD.' },
    { term: 'Backport', def: 'Een beveiligingsfix die een distributie in haar eigen pakket terugzet zonder het upstream-versienummer te verhogen.' },
    { term: 'Attack surface', def: 'Het geheel aan diensten, poorten en ingangen dat een aanvaller kan bereiken. Elke overbodige dienst vergroot het.' },
  ],
  resources: [
    { title: 'Nmap Reference Guide (officieel)', url: 'https://nmap.org/book/man.html' },
    { title: 'NVD — National Vulnerability Database', url: 'https://nvd.nist.gov/' },
    { title: 'Exploit-DB en searchsploit', url: 'https://www.exploit-db.com/searchsploit' },
    { title: 'SecLists (woordenlijsten voor enumeratie)', url: 'https://github.com/danielmiessler/SecLists' },
  ],
});
