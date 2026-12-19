/* Room: Je eigen hacklab en een werkmethode */
CS.registerRoom({
  id: 'eh-hacklab-methodiek',
  path: 'ethical-hacker',
  order: 2,
  title: 'Je eigen hacklab en een werkmethode',
  icon: '🧪',
  difficulty: 'Makkelijk',
  minutes: 80,
  level: 'Instap',
  checked: '2026-12-17',
  summary: 'Bouw een veilig oefenlab met virtuele machines, kies je netwerkmodus zo dat kwetsbare machines nergens anders bij kunnen, oefen op legale platforms, en leer een vaste werkcyclus met goede notities, enumeratie en timeboxing.',
  objectives: [
    'Een hypervisor kiezen (VirtualBox, VMware, Proxmox) en het verschil tussen type 1 en type 2 uitleggen',
    'De netwerkmodi NAT, NAT-netwerk, host-only, intern en bridged onderscheiden en kwetsbare VM\'s isoleren',
    'Een aanvals-VM met Kali of Parrot inrichten, met snapshots en een vaste mappenstructuur voor notities',
    'Legale oefenplekken kiezen die passen bij je niveau en doel',
    'De werkcyclus recon → enumeratie → toegang → rechten verhogen → post-exploitatie en opruimen → rapport toepassen, met timeboxing tegen rabbit holes',
  ],
  tasks: [
    {
      title: 'Taak 1 — Waarom een eigen lab, en welke hypervisor?',
      content: `
        <p>Een piloot leert vliegen in een simulator voordat hij passagiers vervoert. Een ethical hacker leert aanvallen
        in een eigen lab voordat hij aan een klantsysteem komt. In je lab mag alles: je kunt een machine slopen, opnieuw
        beginnen en net zo lang proberen tot je snapt wat er gebeurt. En het is legaal, want alles is van jou.</p>

        <h3>Virtualisatie in één alinea</h3>
        <p>Een <strong>hypervisor</strong> verdeelt de hardware van één computer over meerdere <strong>virtuele machines
        (VM's)</strong>. Elke VM denkt dat ze een eigen computer is, met een eigen besturingssysteem, schijf en
        netwerkkaart. Zo draai je op één laptop een aanvals-VM en een paar kwetsbare doel-VM's naast elkaar.</p>
        <ul>
          <li><strong>Type 2-hypervisor</strong> draait als programma op je gewone besturingssysteem. Voorbeelden:
          <strong>Oracle VirtualBox</strong> (gratis, open source, werkt op Windows, macOS en Linux) en
          <strong>VMware Workstation Pro</strong> of <strong>Fusion</strong> (sinds 2024 gratis te gebruiken). Ideaal om
          mee te beginnen.</li>
          <li><strong>Type 1-hypervisor</strong> draait direct op de hardware, zonder gewoon besturingssysteem eronder.
          Voorbeeld: <strong>Proxmox VE</strong> (gratis, open source) op een oude pc of een mini-pc. Je beheert hem via
          een webinterface. Handig als je lab groeit, bijvoorbeeld met een Active Directory-omgeving die altijd aan staat.</li>
        </ul>

        <h3>Wat heb je nodig?</h3>
        <table>
          <thead><tr><th>Onderdeel</th><th>Minimaal</th><th>Prettig</th></tr></thead>
          <tbody>
            <tr><td>Werkgeheugen (RAM)</td><td>8 GB (één aanvals-VM en één kleine doel-VM)</td><td>16 tot 32 GB (meerdere VM's, Windows-servers)</td></tr>
            <tr><td>Opslag</td><td>100 GB vrij op een SSD</td><td>250 GB of meer</td></tr>
            <tr><td>Processor</td><td>4 kernen met virtualisatie-ondersteuning (Intel VT-x of AMD-V) aan in het BIOS/UEFI</td><td>6 of meer kernen</td></tr>
          </tbody>
        </table>
        <p>Op een Mac met Apple-chip (ARM) werkt niet elke oefen-VM: veel kwetsbare VM's zijn voor x86 gebouwd. Kali
        heeft wel een ARM-versie, maar voor doel-VM's ben je dan vaak aangewezen op online platforms.</p>

        <h3>Snapshots: je terugspoelknop</h3>
        <p>Een <strong>snapshot</strong> legt de volledige toestand van een VM op één moment vast. Maak er een direct na de
        installatie ("schoon") en voor elke grote wijziging. Gaat er iets mis, of wil je een oefening opnieuw doen, dan
        ga je in een paar seconden terug. Voor doel-VM's is dat helemaal handig: na elke aanval terug naar schoon,
        zodat je de volgende keer echt opnieuw oefent. Let op: een snapshot is geen back-up. Staat hij op dezelfde schijf
        en gaat die kapot, dan ben je beide kwijt.</p>

        <div class="callout tip">
          <strong>Tip:</strong> geef snapshots een naam met datum en betekenis, zoals <code>2026-12-10_schoon-na-install</code>.
          Over drie maanden weet je anders niet meer wat "Snapshot 4" was.
        </div>
      `,
      questions: [
        { q: 'Welke soort hypervisor draait direct op de hardware, zoals Proxmox VE?', options: ['Type 1', 'Type 2', 'Een container', 'Een emulator'], answer: 0,
          wrong: { 1: 'Type 2 draait als programma op een gewoon besturingssysteem, zoals VirtualBox.', 2: 'Een container deelt de kernel van de host en is geen hypervisor.', 3: 'Een emulator bootst andere hardware na; dat is iets anders dan een hypervisor.' },
          explain: 'Een type 1-hypervisor (bare metal) draait direct op de hardware; Proxmox VE is daar een voorbeeld van.' },
        { q: 'Hoe heet de functie waarmee je een VM in een paar seconden terugzet naar een eerder vastgelegde toestand?', answer: ['snapshot', 'snapshots', 'een snapshot', 'momentopname'],
          hints: ['Het is je "terugspoelknop".', 'Het Engelse woord betekent letterlijk een momentopname.'],
          wrong: { '/back-?up/i': 'Een back-up is een kopie elders; de tekst legt uit dat dit juist geen back-up is.', '/clone|kloon/i': 'Een kloon is een aparte nieuwe VM, geen terugzetpunt van dezelfde VM.' },
          why: 'Met snapshots kun je een oefening eindeloos herhalen en herstel je een kapotte VM zonder opnieuw te installeren.',
          explain: 'Een snapshot legt de toestand van een VM vast, zodat je ernaar terug kunt.' },
        { q: 'Welke processorfunctie moet in het BIOS/UEFI aan staan om VM\'s goed te laten draaien? Noem de Intel-naam.', answer: ['VT-x', 'vtx', 'intel vt-x', 'vt x'],
          hints: ['Kijk in de rij "Processor" van de tabel.', 'Bij AMD heet het AMD-V; bij Intel heeft het twee letters met een streepje.'],
          wrong: { '/amd-?v/i': 'Dat is de AMD-naam; gevraagd is de Intel-naam.' },
          explain: 'Intel VT-x (of AMD-V bij AMD) moet aan staan voor hardwarevirtualisatie.' },
      ],
    },

    {
      title: 'Taak 2 — Netwerkmodi: houd het gevaar binnen',
      tryFirst: true,
      intro: '<p>In het lab staat de scope van je eigen thuislab. Controleer voor vier adressen of je ze in je oefening mag aanvallen. Lees daarna de uitleg: waarom hoort het adres van je eigen host er niet bij, en waarom zet je een kwetsbare VM nooit op "bridged"?</p>',
      content: `
        <p>Een kwetsbare oefen-VM is met opzet lek. Zet je hem zomaar op je thuisnetwerk, dan staat er een openstaande
        deur naast je eigen laptop, je tv en de telefoons van je huisgenoten. Wie anders ook maar op dat netwerk zit, kan
        erbij. De netwerkinstelling van je VM's is daarom de belangrijkste veiligheidskeuze in je lab.</p>

        <h3>De vijf netwerkmodi</h3>
        <table>
          <thead><tr><th>Modus</th><th>Wat de VM kan bereiken</th><th>Wie de VM kan bereiken</th><th>Gebruik</th></tr></thead>
          <tbody>
            <tr><td><strong>NAT</strong></td><td>Internet, via je host</td><td>Niemand van buiten (zonder port forwarding), ook andere VM's niet</td><td>Aanvals-VM updates laten downloaden</td></tr>
            <tr><td><strong>NAT-netwerk</strong></td><td>Internet en andere VM's in hetzelfde NAT-netwerk</td><td>Alleen VM's in dat netwerk</td><td>Meerdere VM's die samen online moeten</td></tr>
            <tr><td><strong>Host-only</strong></td><td>Je host en andere VM's op hetzelfde host-only-netwerk; geen internet</td><td>Alleen je host en die VM's</td><td>Je oefennetwerk met kwetsbare VM's</td></tr>
            <tr><td><strong>Intern netwerk</strong></td><td>Alleen VM's op hetzelfde interne netwerk, ook de host niet</td><td>Alleen die VM's</td><td>Maximaal geïsoleerd, bijvoorbeeld voor malware-analyse</td></tr>
            <tr><td><strong>Bridged</strong></td><td>Je hele thuis- of kantoornetwerk en internet, als een los apparaat</td><td>Iedereen op dat netwerk</td><td>Nooit voor kwetsbare VM's</td></tr>
          </tbody>
        </table>
        <p>(De namen verschillen iets per hypervisor; VMware noemt host-only bijvoorbeeld "Host-only" en NAT "NAT", en
        bij Proxmox maak je zelf een bridge zonder fysieke netwerkkaart om hetzelfde effect te krijgen.)</p>

        <h3>Een veelgebruikte opzet</h3>
        <ul>
          <li>De <strong>aanvals-VM</strong> (Kali) krijgt twee netwerkkaarten: één op NAT voor updates, één op host-only voor het oefennetwerk.</li>
          <li>De <strong>doel-VM's</strong> krijgen alleen host-only of een intern netwerk. Ze kunnen dus niet naar internet en niet naar je thuisnetwerk.</li>
          <li>Haal je een kwetsbare VM van internet binnen, controleer dan vóór de eerste start of zijn netwerkkaart niet standaard op bridged staat.</li>
        </ul>

        <h3>Ook in je eigen lab: een scope</h3>
        <p>Het klinkt overdreven, maar schrijf ook voor je lab een scope op. Dat traint een gewoonte die je bij een klant
        nodig hebt, en het voorkomt dat je per ongeluk je eigen host, je router of iets op internet raakt. In dit
        voorbeeld is het host-only-netwerk <code>10.10.56.0/24</code>. Het adres <code>10.10.56.1</code> is de netwerkkaart
        van je eigen host (je laptop zelf) en <code>10.10.56.2</code> de DHCP-dienst van de hypervisor; die sluit je uit.
        In de scope-checker schrijf je een uitsluiting met een <code>!</code> ervoor, en een uitsluiting gaat altijd voor.
        Alles wat niet in de lijst staat, zoals een adres op internet, valt erbuiten.</p>

        <div class="callout danger">
          <strong>Nooit doen:</strong> een kwetsbare VM op bridged in een gedeeld netwerk (studentenhuis, kantoor,
          openbare wifi). Je stelt dan anderen bloot aan je oefendoelwit, en een scan vanaf je aanvals-VM kan apparaten
          van anderen raken. Dat laatste is geen oefening meer.
        </div>
      `,
      lab: {
        type: 'scope',
        scope: ['10.10.56.0/24', '!10.10.56.1', '!10.10.56.2', 'dvwa.lab.nm.lab'],
        test: ['10.10.56.101', '10.10.56.1', '203.0.113.44', 'dvwa.lab.nm.lab'],
      },
      questions: [
        { q: 'Welk van de vier testadressen in het lab is de netwerkkaart van je eigen host en valt dus buiten scope?', answer: ['10.10.56.1'],
          hints: ['Kijk naar de regels met een uitroepteken.', 'Van de twee uitsluitingen staat er maar één in de testlijst.'],
          wrong: { '10.10.56.2': 'Dat is de DHCP-dienst; die staat niet in de testlijst. Gevraagd is de host.', '203.0.113.44': 'Dat adres valt ook buiten scope, maar het is een adres op internet, niet je host.' },
          why: 'Je eigen host aanvallen vanuit een VM kan je eigen systeem beschadigen; scope geldt ook in je eigen lab.',
          explain: '10.10.56.1 is uitgesloten met !10.10.56.1: het is de host-only-kaart van je laptop.' },
        { q: 'Je wilt een kwetsbare VM die je aanvals-VM wel kan bereiken, maar die zelf niet bij internet of je thuisnetwerk kan. Welke modus kies je, als de host er ook bij mag?', options: ['Host-only', 'Bridged', 'NAT', 'NAT-netwerk'], answer: 0,
          wrong: { 1: 'Bridged zet de VM op je thuisnetwerk; precies wat je wilt vermijden.', 2: 'Met NAT kan de VM naar internet, en je aanvals-VM bereikt hem niet zonder port forwarding.', 3: 'Een NAT-netwerk geeft de VM internettoegang.' },
          explain: 'Host-only verbindt host en VM\'s met elkaar zonder internet en zonder thuisnetwerk.' },
        { q: 'Boss — Je lab gebruikt de scope uit deze taak: het /24-netwerk min de twee uitsluitingen. Hoeveel IP-adressen in 10.10.56.0/24 mag je als doelwit scannen? Tel netwerk- en broadcastadres niet mee.', boss: true, answer: ['252'],
          hints: ['Een /24 heeft 256 adressen; twee daarvan zijn geen bruikbare hosts.', 'Trek daarna de uitgesloten adressen af.', '256 − 2 − 2.'],
          wrong: { '254': 'Dat is het aantal bruikbare hosts in een /24, maar je bent de twee uitsluitingen vergeten.', '256': 'Dat is het totaal aantal adressen, inclusief netwerk- en broadcastadres en de uitsluitingen.', '253': 'Er staan twee uitsluitingen in de scope, niet één.' },
          why: 'Een scope precies kunnen lezen, met subnetten én uitsluitingen, voorkomt dat je in een echte opdracht een systeem raakt waar je niet aan mag komen.',
          explain: 'Een /24 heeft 254 bruikbare hosts; min 10.10.56.1 en 10.10.56.2 blijven er 252 over.' },
      ],
    },

    {
      title: 'Taak 3 — Je aanvals-VM en notities inrichten',
      tryFirst: true,
      intro: '<p>Je zit op je verse Kali-VM in het lab. Zoek met <code>ip a</code> je adres op het host-only-netwerk, bekijk je notitiemappen met <code>ls</code> en <code>cat</code>, en vind de vlag in je checklist. Er staat ook een verborgen logbestand in je thuismap (<code>ls -a</code>).</p>',
      content: `
        <h3>Kali of Parrot?</h3>
        <p><strong>Kali Linux</strong> (van OffSec) is de bekendste distributie voor pentesten: honderden tools staan
        klaar en de meeste cursussen en writeups gaan ervan uit. Je downloadt bij voorkeur de kant-en-klare VM-image voor
        VirtualBox of VMware van de officiële site. Sinds 2020 log je in als gewone gebruiker <code>kali</code> (met
        wachtwoord <code>kali</code>) en niet als root; verander dat wachtwoord meteen. <strong>Parrot Security</strong>
        is een alternatief met vergelijkbare tools en een iets andere uitstraling. Het maakt weinig uit welke je kiest;
        wat telt is dat je hem kent.</p>

        <h3>Eerste stappen na installatie</h3>
        <ol>
          <li>Wachtwoord wijzigen met <code>passwd</code>.</li>
          <li>Bijwerken met <code>sudo apt update &amp;&amp; sudo apt full-upgrade</code> (via de NAT-kaart).</li>
          <li>Je netwerk controleren met <code>ip a</code>: zie je een adres op NAT én een op host-only?</li>
          <li>Snapshot maken: "schoon-na-install".</li>
          <li>Je notitiestructuur aanmaken.</li>
        </ol>

        <h3>Notities: als het niet is opgeschreven, is het niet gebeurd</h3>
        <p>De grootste fout van beginners is niet een gemiste kwetsbaarheid, maar slechte notities. Een week later weet
        je niet meer welk wachtwoord je waar vond, en voor een rapport (of een examen als OSCP) moet je elke stap kunnen
        laten zien. Populaire tools zijn <strong>Obsidian</strong> (markdown-bestanden met links ertussen) en
        <strong>CherryTree</strong> (een boom van notities in één bestand). Belangrijker dan de tool is de werkwijze:</p>
        <ul>
          <li><strong>Eén map per doel</strong>, met vaste submappen. Zo zoek je nooit.</li>
          <li><strong>Screenshots met tijdstempel</strong> in de bestandsnaam (<code>2026-12-10_1432_login-admin.png</code>),
          zodat je later kunt aantonen wat je wanneer deed. Bij een klant kan een tijdstempel nodig zijn om te laten zien
          dat jij het was en niet een echte aanvaller.</li>
          <li><strong>Ruwe uitvoer bewaren</strong>: scanresultaten als bestand opslaan, niet alleen op het scherm.</li>
          <li><strong>Een checklist</strong> die je bij elk nieuw doel kopieert, zodat je geen stap overslaat.</li>
        </ul>
        <p>Een voorbeeldstructuur, die je in het lab terugziet:</p>
        <pre><code>engagements/
└── _template/
    ├── 00-scope.md
    ├── 10-recon/
    ├── 20-enum/
    ├── 30-toegang/
    ├── 40-privesc/
    ├── 50-loot/
    ├── 90-rapport/
    └── screenshots/</code></pre>
        <p>De nummers zorgen dat de mappen in de volgorde van je werk staan. Voor een nieuw doel kopieer je
        <code>_template</code> naar een map met de naam van het doel.</p>

        <div class="callout warn">
          <strong>Let op met loot:</strong> wachtwoorden en hashes die je in een echte opdracht vindt, zijn gevoelige
          gegevens van je klant. Bewaar ze versleuteld en verwijder ze na de opdracht volgens de afspraken.
        </div>
      `,
      lab: {
        type: 'terminal',
        shell: 'bash',
        user: 'kali', host: 'kali',
        home: '/home/kali', cwd: '/home/kali',
        motd: 'Kali-VM in je eigen lab (gesimuleerd). Typ help voor de commando\'s. Begin met: ip a',
        fs: {
          '/home/kali/lab/checklist.md': '# Checklist nieuw lab\n\n[x] Wachtwoord van kali gewijzigd\n[x] apt update en full-upgrade gedaan\n[x] Twee netwerkkaarten: NAT (eth0) en host-only (eth1)\n[x] Doel-VM\'s alleen op host-only\n[x] Snapshot schoon-na-install gemaakt\n[x] engagements/_template aangemaakt\n\nAlles afgevinkt. Vlag: NM{lab_staat_klaar}\n',
          '/home/kali/lab/targets.txt': '10.10.56.101  metasploitable   (Linux, opzettelijk kwetsbaar)\n10.10.56.102  dvwa.lab.nm.lab  (webapp, opzettelijk kwetsbaar)\n',
          '/home/kali/engagements/_template/00-scope.md': '# Scope\n\nIn scope: 10.10.56.0/24, dvwa.lab.nm.lab\nUitgesloten: 10.10.56.1 (host), 10.10.56.2 (DHCP)\nTijdvenster: onbeperkt (eigen lab)\n',
          '/home/kali/engagements/_template/10-recon/': null,
          '/home/kali/engagements/_template/20-enum/': null,
          '/home/kali/engagements/_template/30-toegang/': null,
          '/home/kali/engagements/_template/40-privesc/': null,
          '/home/kali/engagements/_template/50-loot/': null,
          '/home/kali/engagements/_template/90-rapport/': null,
          '/home/kali/engagements/_template/screenshots/': null,
          '/home/kali/.snapshot-log': '2026-12-10 14:02  VM kali        snapshot "schoon-na-install"\n2026-12-10 14:30  VM dvwa       snapshot "schoon"\n2026-12-11 09:15  VM dvwa       teruggezet naar "schoon"\n# Vlag voor wie verder kijkt dan ls: NM{eerst_een_snapshot}\n',
        },
        commands: {
          'ip a': '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP\n    link/ether 08:00:27:3a:5c:11 brd ff:ff:ff:ff:ff:ff\n    inet 10.10.2.15/24 brd 10.10.2.255 scope global dynamic eth0   (NAT)\n3: eth1: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP\n    link/ether 08:00:27:9b:e4:72 brd ff:ff:ff:ff:ff:ff\n    inet 10.10.56.10/24 brd 10.10.56.255 scope global dynamic eth1   (host-only)',
          'ip -br a': 'lo               UNKNOWN        127.0.0.1/8\neth0             UP             10.10.2.15/24      (NAT)\neth1             UP             10.10.56.10/24     (host-only)',
        },
      },
      questions: [
        { q: 'Welk IP-adres heeft je Kali-VM op het host-only-netwerk?', answer: ['10.10.56.10', '10.10.56.10/24'],
          hints: ['Typ ip a en kijk naar de regels met inet.', 'Er zijn twee netwerkkaarten; de host-only-kaart is eth1.'],
          wrong: { '10.10.2.15': 'Dat is het adres op de NAT-kaart (eth0). Gevraagd is host-only.', '127.0.0.1': 'Dat is het loopbackadres van de VM zelf.' },
          explain: 'eth1 heeft 10.10.56.10/24 op het host-only-netwerk; eth0 is de NAT-kaart.' },
        { q: 'Welke vlag staat onderaan je checklist?', answer: ['NM{lab_staat_klaar}'],
          hints: ['De checklist staat in de map lab.', 'cat lab/checklist.md'],
          explain: 'cat lab/checklist.md toont NM{lab_staat_klaar}.' },
        { q: 'In je thuismap staat een verborgen logbestand van je snapshots. Welke vlag staat erin?', answer: ['NM{eerst_een_snapshot}'],
          hints: ['Verborgen bestanden beginnen met een punt.', 'ls -a toont ze; daarna cat .snapshot-log'],
          explain: 'ls -a toont .snapshot-log; cat .snapshot-log geeft NM{eerst_een_snapshot}.' },
        { q: 'In welke submap van het template bewaar je de wachtwoorden en hashes die je vindt? Geef de mapnaam.', answer: ['50-loot', '50-loot/', 'loot'],
          hints: ['Kijk in engagements/_template met ls.', 'Het Engelse woord voor buit.'],
          wrong: { '/privesc/i': 'Daar leg je vast hoe je rechten verhoogde; de vondsten zelf horen in een andere map.' },
          explain: 'Gevonden inloggegevens en hashes gaan in 50-loot.' },
      ],
    },

    {
      title: 'Taak 4 — Legale oefenplekken',
      content: `
        <p>Je eigen lab is ideaal om te knutselen, maar je hebt ook doelen nodig die iemand anders heeft gebouwd, met
        kwetsbaarheden die je nog niet kent. Daarvoor zijn er platforms waar aanvallen uitdrukkelijk is toegestaan,
        binnen hun regels. Oefen <strong>alleen</strong> op de doelen die het platform je geeft, en lees de regels: het
        aanvallen van de infrastructuur van het platform zelf of van andere deelnemers is ook daar verboden.</p>

        <table>
          <thead><tr><th>Platform</th><th>Wat het is</th><th>Past bij</th></tr></thead>
          <tbody>
            <tr><td><strong>TryHackMe</strong></td><td>Begeleide rooms met uitleg en vragen, plus leerpaden; veel werkt in de browser.</td><td>De eerste maanden: begrippen leren met hulp.</td></tr>
            <tr><td><strong>Hack The Box</strong> (Labs)</td><td>Losse machines en grotere netwerken ("Pro Labs") zonder uitleg; je verbindt met een VPN.</td><td>Zelfstandig leren hacken, voorbereiding op OSCP.</td></tr>
            <tr><td><strong>HTB Academy</strong></td><td>Lesmodules van Hack The Box met theorie en oefeningen, met eigen certificaten.</td><td>Gestructureerd leren met diepgang.</td></tr>
            <tr><td><strong>PortSwigger Web Security Academy</strong></td><td>Gratis lessen en labs over webkwetsbaarheden, van de makers van Burp Suite.</td><td>Alles wat met webapplicaties te maken heeft.</td></tr>
            <tr><td><strong>VulnHub</strong></td><td>Downloadbare kwetsbare VM's voor je eigen lab.</td><td>Offline oefenen in je host-only-netwerk; veel machines zijn wel ouder.</td></tr>
            <tr><td><strong>OverTheWire</strong></td><td>Wargames via SSH, zoals Bandit voor de Linux-commandoregel.</td><td>Linux-basis, de allereerste stap.</td></tr>
          </tbody>
        </table>

        <h3>Een volgorde die werkt</h3>
        <ol>
          <li>OverTheWire Bandit voor de commandoregel.</li>
          <li>TryHackMe-leerpaden voor de begrippen, naast de rooms in dit portaal.</li>
          <li>PortSwigger Academy voor web, parallel aan de rest.</li>
          <li>Hack The Box-machines van niveau "Easy", eerst met writeups van retired machines erbij, daarna zonder.</li>
          <li>Een groter netwerk (bijvoorbeeld een Pro Lab of de oefenomgeving van je certificaatcursus) voor de samenhang.</li>
        </ol>

        <h3>Wat níet legaal oefenen is</h3>
        <ul>
          <li>"Even testen" op de wifi van de buren, de website van je werkgever of de school.</li>
          <li>Een online "kwetsbare testsite" gebruiken waarvan niet duidelijk is dat de eigenaar het toestaat.</li>
          <li>Een machine op een platform aanvallen die niet aan jou is toegewezen, bijvoorbeeld het IP van een andere speler.</li>
        </ul>

        <div class="callout info">
          <strong>Over VulnHub:</strong> de VM's draai je zelf, dus ook hier geldt taak 2: alleen host-only of een intern
          netwerk. Een VM van internet kan bovendien zelf iets ongewensts bevatten. Draai hem dus nooit met toegang tot je
          thuisnetwerk.
        </div>
      `,
      questions: [
        { q: 'Welk platform biedt gratis lessen en labs over webkwetsbaarheden, gemaakt door de makers van Burp Suite?', answer: ['PortSwigger Web Security Academy', 'portswigger', 'web security academy', 'portswigger academy'],
          hints: ['Burp Suite is van het bedrijf PortSwigger.', 'Het heet de Web Security Academy.'],
          wrong: { '/tryhackme/i': 'TryHackMe heeft ook webrooms, maar is niet van de makers van Burp Suite.' },
          explain: 'De PortSwigger Web Security Academy is gratis en draait volledig om webkwetsbaarheden.' },
        { q: 'Je downloadt een VM van VulnHub. Welke netwerkinstelling past níet?', options: ['Bridged', 'Host-only', 'Intern netwerk'], answer: 0,
          wrong: { 1: 'Host-only is juist de aanbevolen instelling.', 2: 'Een intern netwerk is nog strenger geïsoleerd; dat mag prima.' },
          why: 'Een VM van internet kan zelf iets kwaadaardigs bevatten, en is in elk geval opzettelijk lek.',
          explain: 'Bridged zet de lekke VM op je thuisnetwerk; gebruik host-only of een intern netwerk.' },
        { q: 'Je wilt als allereerste stap de Linux-commandoregel leren via wargames over SSH. Welke wargame van OverTheWire noemt de tekst?', answer: ['Bandit'],
          hints: ['Kijk in de rij van OverTheWire in de tabel.'],
          explain: 'Bandit is de instapwargame van OverTheWire.' },
      ],
    },

    {
      title: 'Taak 5 — De werkcyclus: enumeratie is alles',
      tryFirst: true,
      intro: '<p>In het lab staan de zes fasen van de werkcyclus voor één doel door elkaar. Zet ze in de volgorde waarin je ze doorloopt. Daarna lees je waarom de tweede fase de belangrijkste is, en hoe je voorkomt dat je urenlang vastzit.</p>',
      content: `
        <p>Of je nu een machine op Hack The Box doet of een server bij een klant: de stappen zijn steeds dezelfde. Een
        vaste cyclus helpt je rustig te blijven, niets over te slaan en achteraf een rapport te schrijven.</p>

        <h3>De zes fasen</h3>
        <ol>
          <li><strong>Recon (verkenning):</strong> welke hosts zijn er, welke poorten staan open? Zie de room
          <code>verkenning-scannen</code>.</li>
          <li><strong>Enumeratie:</strong> elke dienst tot op de bodem uitzoeken. Welke versie? Welke gebruikers,
          shares, mappen, parameters? Wat staat er in de broncode van de webpagina?</li>
          <li><strong>Eerste toegang (foothold):</strong> een zwakte uit de enumeratie gebruiken om een eerste voet tussen
          de deur te krijgen, vaak als gewone gebruiker.</li>
          <li><strong>Rechten verhogen (privilege escalation):</strong> van gewone gebruiker naar beheerder of root, weer
          door eerst lokaal te enumereren.</li>
          <li><strong>Post-exploitatie en opruimen:</strong> wat kun je nu bereiken (andere netwerken, gegevens)? En in een
          echte opdracht: alles wat je hebt achtergelaten weer verwijderen (testaccounts, bestanden), of vastleggen wat de
          klant zelf moet opruimen.</li>
          <li><strong>Rapport:</strong> alles uitschrijven, met bewijs en advies.</li>
        </ol>
        <p>Het is een cyclus omdat je na elke nieuwe toegang weer opnieuw verkent en enumereert, nu van binnenuit.</p>

        <h3>"Enumeratie is alles"</h3>
        <p>Vraag ervaren pentesters waarom ze vastliepen, en het antwoord is bijna altijd: "ik had iets gemist bij het
        enumereren". Bij een slot zoek je niet eerst een koevoet; je kijkt of er een sleutel onder de mat ligt, of een raam
        openstaat. Concreet:</p>
        <ul>
          <li>Scan <em>alle</em> TCP-poorten, niet alleen de standaard top 1000, en vergeet UDP niet.</li>
          <li>Noteer elke versie en zoek op of er bekende kwetsbaarheden zijn.</li>
          <li>Lees alles wat je vindt: <code>robots.txt</code>, commentaar in HTML, back-upbestanden, configuratie.</li>
          <li>Probeer gevonden gebruikersnamen en wachtwoorden ook op de andere diensten die je zag.</li>
        </ul>

        <h3>Rabbit holes en timeboxing</h3>
        <p>Een <strong>rabbit hole</strong> is een spoor dat veelbelovend lijkt maar nergens heen leidt, zoals een
        interessant ogende dienst waar je uren op blijft proberen. Doelen op oefenplatforms bevatten ze soms met opzet.
        De remedie is <strong>timeboxing</strong>: spreek vooraf met jezelf af hoe lang je een spoor volgt, bijvoorbeeld 45
        minuten. Is de tijd om zonder vooruitgang, dan stap je terug naar je notities en enumereer je opnieuw: welke dienst
        heb je nog niet volledig uitgezocht? Vaak ligt het antwoord daar. Vraag jezelf ook: "zou een makkelijke machine echt
        zo moeilijk zijn?" Een te ingewikkelde route is meestal de verkeerde.</p>

        <div class="callout tip">
          <strong>Tip:</strong> houd in je notities een lijstje "nog te proberen" bij. Wie vastzit, pakt dat lijstje
          erbij in plaats van hetzelfde nog eens te doen.
        </div>
      `,
      lab: {
        type: 'ordering',
        prompt: 'Zet de fasen van de werkcyclus voor één doel op volgorde.',
        items: [
          { id: 'privesc', label: 'Rechten verhogen (privilege escalation)' },
          { id: 'rapport', label: 'Rapport met bewijs en advies' },
          { id: 'recon', label: 'Recon: hosts en open poorten vinden' },
          { id: 'post', label: 'Post-exploitatie en opruimen' },
          { id: 'toegang', label: 'Eerste toegang (foothold)' },
          { id: 'enum', label: 'Enumeratie: elke dienst tot op de bodem uitzoeken' },
        ],
        correct: ['recon', 'enum', 'toegang', 'privesc', 'post', 'rapport'],
        flag: 'NM{enumeratie_is_alles}',
        explain: 'Recon, enumeratie, eerste toegang, rechten verhogen, post-exploitatie en opruimen, rapport.',
      },
      questions: [
        { q: 'Welke vlag verschijnt als de cyclus klopt?', answer: ['NM{enumeratie_is_alles}'],
          hints: ['Je begint met hosts en poorten vinden.', 'Rechten verhogen kan pas als je al binnen bent.'],
          explain: 'De juiste volgorde levert NM{enumeratie_is_alles} op.' },
        { q: 'Hoe heet het vooraf afspreken hoe lang je een spoor volgt voordat je terugstapt?', answer: ['timeboxing', 'timebox', 'time boxing'],
          hints: ['Je zet een tijd in een "doos".', 'Het Engelse woord combineert time en box.'],
          wrong: { '/rabbit/i': 'Een rabbit hole is het probleem; gevraagd is de remedie.' },
          why: 'Op een examen als OSCP en in een opdracht met een vast aantal dagen is tijd je schaarste; timeboxing voorkomt dat één spoor je hele test opslokt.',
          explain: 'Timeboxing: een vaste tijd per spoor, daarna terug naar de notities en opnieuw enumereren.' },
        { q: 'Je zit al twee uur vast op een dienst. Wat is volgens de tekst de beste volgende stap?', options: [
            'Terug naar je notities en opnieuw enumereren: welke dienst heb je nog niet volledig uitgezocht?',
            'Dezelfde aanval nog sneller herhalen met meer threads',
            'Overstappen op een zwaardere aanval die de dienst kan laten crashen',
            'Meteen de writeup lezen zonder zelf iets te controleren'],
          answer: 0,
          wrong: { 1: 'Harder duwen op een dood spoor levert niets op en maakt meer lawaai.', 2: 'Een crash kost je het doelwit en in een echte opdracht de beschikbaarheid van de klant.', 3: 'Een writeup op een oefenplatform mag, maar eerst opnieuw enumereren leert je meer.' },
          explain: 'Bijna altijd zit het antwoord in iets wat je bij het enumereren hebt overgeslagen.' },
      ],
    },

    {
      title: 'Taak 6 — Verdieping: je lab laten groeien',
      kind: 'verdieping',
      optional: true,
      content: `
        <p>Na een paar maanden wil je meer dan één Linux-doel. Pentestwerk in Nederland draait voor een groot deel om
        Windows-netwerken met Active Directory (AD). Een eigen AD-lab is dan een logische volgende stap.</p>

        <h3>Een klein AD-lab</h3>
        <ul>
          <li><strong>Windows Server als domeincontroller:</strong> Microsoft biedt evaluatieversies van Windows Server
          die je een beperkte periode (meestal 180 dagen) gratis kunt gebruiken. Daarna installeer je opnieuw vanaf je
          snapshot of een nieuwe image.</li>
          <li><strong>Eén of twee Windows-clients</strong> die lid zijn van het domein, ook als evaluatieversie.</li>
          <li><strong>Een intern netwerk</strong> waar alleen deze VM's en je aanvals-VM op zitten.</li>
          <li>Wie niet alles zelf wil bouwen, kan kijken naar open-sourceprojecten die een opzettelijk kwetsbaar AD-lab
          automatisch opzetten. Lees de documentatie: ze vragen vaak veel geheugen.</li>
        </ul>

        <h3>Proxmox als labserver</h3>
        <p>Een AD-lab vraagt al snel 16 GB RAM of meer. Op een laptop wordt het krap. Een gebruikte mini-pc of
        desktop met Proxmox VE (type 1) kan dan als labserver dienen: alles staat altijd klaar en je laptop blijft
        vrij. Let wel op de netwerkscheiding: maak een aparte bridge zonder fysieke netwerkkaart voor je kwetsbare
        VM's, zodat ze je thuisnetwerk niet raken.</p>

        <h3>Je lab onderhouden</h3>
        <ul>
          <li>Houd je aanvals-VM bij met updates, maar maak eerst een snapshot. Een update die een tool breekt vlak voor
          een examen is vervelend.</li>
          <li>Ruim oude snapshots op; elke snapshot kost schijfruimte en een lange keten van snapshots maakt een VM trager.</li>
          <li>Bewaar je notities buiten de VM, bijvoorbeeld in een versleutelde map op je host of in een privérepository.
          Een VM is wegwerp, je notities niet.</li>
        </ul>

        <h3>Een spiekbrief als naslag</h3>
        <p>Het lab hieronder is een doorzoekbare spiekbrief met veelgebruikte commando's voor verkenning. Gebruik hem in
        je eigen lab of op een oefenplatform, en schrijf erbij in je notities wat elk commando deed. Een spiekbrief is een
        geheugensteun, geen vervanging voor begrip.</p>
      `,
      lab: { type: 'cheatsheet', category: 'recon' },
      questions: [
        { q: 'Hoe lang kun je een evaluatieversie van Windows Server volgens de tekst meestal gratis gebruiken? Geef het aantal dagen.', answer: ['180', '180 dagen'],
          hints: ['Kijk bij "Windows Server als domeincontroller".'],
          explain: 'Evaluatieversies van Windows Server zijn meestal 180 dagen bruikbaar.' },
        { q: 'Waarom bewaar je je notities buiten de VM?', options: [
            'Een VM is wegwerp: bij terugzetten of opnieuw installeren raak je anders je notities kwijt',
            'Omdat Kali geen tekstbestanden kan opslaan',
            'Omdat notities in een VM automatisch openbaar worden'],
          answer: 0,
          wrong: { 1: 'Kali kan prima tekstbestanden opslaan; het probleem is dat je de VM terugzet of weggooit.', 2: 'Er wordt niets automatisch openbaar; het gaat om het risico van kwijtraken.' },
          explain: 'Wie een snapshot terugzet, zet ook de bestanden in de VM terug. Je notities wil je juist houden.' },
      ],
    },
  ],
  check: [
    { q: 'Welke netwerkmodus gebruik je nooit voor een kwetsbare VM?', options: ['Bridged', 'Host-only', 'Intern netwerk'], answer: 0, explain: 'Bridged zet de VM als los apparaat op je thuis- of kantoornetwerk.' },
    { q: 'Wat is het verschil tussen een snapshot en een back-up?', options: ['Een snapshot is een terugzetpunt van dezelfde VM, vaak op dezelfde schijf; een back-up is een aparte kopie elders', 'Er is geen verschil', 'Een back-up is sneller terug te zetten'], answer: 0, explain: 'Gaat de schijf kapot, dan ben je VM en snapshot allebei kwijt; een back-up staat elders.' },
    { q: 'Welke fase komt direct na recon in de werkcyclus?', options: ['Enumeratie', 'Rechten verhogen', 'Rapport', 'Opruimen'], answer: 0, explain: 'Na het vinden van hosts en poorten zoek je elke dienst tot op de bodem uit.' },
    { q: 'Wat is een rabbit hole?', options: ['Een veelbelovend spoor dat nergens heen leidt en veel tijd kost', 'Een verborgen map op een webserver', 'Een soort netwerkmodus'], answer: 0, explain: 'Timeboxing helpt je op tijd uit een rabbit hole te stappen.' },
  ],
  terms: [
    { term: 'Hypervisor', def: 'Software die de hardware van één computer verdeelt over meerdere virtuele machines. Type 1 draait direct op hardware (Proxmox VE), type 2 als programma op een besturingssysteem (VirtualBox).' },
    { term: 'Virtuele machine (VM)', def: 'Een nagebootste computer met eigen besturingssysteem, schijf en netwerkkaart, die op een hypervisor draait.' },
    { term: 'Snapshot', def: 'Vastgelegde toestand van een VM op één moment, waar je naar terug kunt. Geen vervanging voor een back-up.' },
    { term: 'NAT', def: 'Netwerkmodus waarin de VM via de host naar internet kan, maar van buitenaf niet bereikbaar is.' },
    { term: 'Host-only', def: 'Netwerkmodus waarin host en VM\'s elkaar bereiken, zonder internet en zonder thuisnetwerk.' },
    { term: 'Bridged', def: 'Netwerkmodus waarin de VM als los apparaat op het fysieke netwerk staat. Nooit voor kwetsbare VM\'s.' },
    { term: 'Kali Linux', def: 'Linux-distributie van OffSec met honderden pentesttools; Parrot Security is een alternatief.' },
    { term: 'Enumeratie', def: 'Elke gevonden dienst grondig uitzoeken: versies, gebruikers, mappen, shares, parameters. De fase waar de meeste doorbraken vandaan komen.' },
    { term: 'Foothold', def: 'De eerste toegang tot een systeem, meestal als gewone gebruiker.' },
    { term: 'Privilege escalation', def: 'Van een gewone gebruiker naar beheerder of root komen, meestal na lokale enumeratie.' },
    { term: 'Rabbit hole', def: 'Een spoor dat veelbelovend lijkt maar nergens heen leidt en veel tijd kost.' },
    { term: 'Timeboxing', def: 'Vooraf een vaste tijd afspreken voor een spoor; daarna terugstappen en opnieuw enumereren.' },
  ],
  resources: [
    { title: 'Kali Linux — virtualisatie (officiële documentatie)', url: 'https://www.kali.org/docs/virtualization/' },
    { title: 'VirtualBox-handleiding: virtual networking', url: 'https://www.virtualbox.org/manual/' },
    { title: 'OverTheWire: Bandit', url: 'https://overthewire.org/wargames/bandit/' },
    { title: 'PortSwigger Web Security Academy', url: 'https://portswigger.net/web-security' },
  ],
});
