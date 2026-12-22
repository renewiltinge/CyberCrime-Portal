/* ======================================================================
   NineMinds Cyber Dojo — Hacker HQ: het Arsenaal
   Een naslag van echte tools van het vak: waarvoor, installeren, de
   belangrijkste commando's met uitleg, valkuilen, wat de verdediger ziet,
   waar je oefent in de dojo en de verwante browsertool in HQ.
   Plus werkwijzen (stappenplannen) en "Mijn kit".

   Ethische grens (ADR-0004): commando's alleen voor verkenning, analyse,
   forensie, reverse engineering van je eigen/oefenmateriaal, hashes kraken in
   je eigen lab en verdediging. Tools waarmee je actief aanvalt of rechten
   misbruikt staan hier alleen als naslag (wat het is, waarom je het kent, wat
   de verdediger ziet, hoe je je beschermt) — zonder commando's of aanvalsflags.
   Alles wat een doelwit raakt: alleen met schriftelijke toestemming en binnen
   scope (art. 138ab Sr). Demo-doelen: 10.10.20.0/24, *.nm.lab, example.com.
   ====================================================================== */
(function () {
  'use strict';
  const CS = window.CS;
  const { el, $ } = CS.util;
  const A = () => CS.api;

  // ---- Opslag ----------------------------------------------------------
  const hq = () => { const s = A().store(); s.hq = s.hq || {}; return s.hq; };
  const getKit = () => { const h = hq(); if (!Array.isArray(h.kit)) h.kit = []; return h.kit; };
  const KIT_MAX = 60;
  const getVars = () => {
    const h = hq(); const v = h.kitVars && typeof h.kitVars === 'object' ? h.kitVars : {};
    return { doel: (v.doel || '10.10.20.5').toString().slice(0, 60), bestand: (v.bestand || 'bewijs.jpg').toString().slice(0, 80) };
  };
  const setVars = (doel, bestand) => { const h = hq(); h.kitVars = { doel: doel.slice(0, 60), bestand: bestand.slice(0, 80) }; A().save(); };

  const fill = (s) => { const v = getVars(); return s.replace(/\{doel\}/g, v.doel).replace(/\{bestand\}/g, v.bestand); };

  // ---- Categorieën (volgorde van een opdracht) -------------------------
  // fase: label voor het fasefilter.
  const CATS = [
    ['verkenning', 'Verkenning en OSINT', 'Verkenning'],
    ['web', 'Web en API', 'Toegang'],
    ['forensie', 'Bestanden, metadata en forensie', 'Analyse'],
    ['netwerk', 'Netwerkverkeer', 'Analyse'],
    ['reverse', 'Reverse engineering', 'Analyse'],
    ['wachtwoorden', 'Wachtwoorden en hashes', 'Toegang'],
    ['ad', 'Active Directory en Windows', 'Toegang'],
    ['linux', 'Linux-enumeratie', 'Toegang'],
    ['cloud', 'Cloud', 'Toegang'],
    ['data', 'Data en codering', 'Analyse'],
    ['mobiel', 'Mobiel', 'Analyse'],
    ['rapport', 'Rapport en notities', 'Rapport'],
    ['lab', 'Je lab', 'Lab'],
  ];
  const CAT_NAME = Object.fromEntries(CATS.map((c) => [c[0], c[1]]));
  const CAT_FASE = Object.fromEntries(CATS.map((c) => [c[0], c[2]]));
  const FASES = Array.from(new Set(CATS.map((c) => c[2])));

  // Vaste zin voor elke tool die een doel raakt.
  const ROE = 'Alleen met schriftelijke toestemming en binnen scope. Toegang zonder toestemming is computervredebreuk (art. 138ab Sr).';

  // c = [commando, uitleg van één regel]
  const T = (o) => o;

  // ====================================================================
  //  De catalogus
  // ====================================================================
  const TOOLS = [
    // ---------------- Verkenning en OSINT ----------------
    T({ id: 'nmap', name: 'Nmap', cat: 'verkenning', target: true,
      what: 'De standaard voor host- en poortscans. Je ontdekt welke hosts leven, welke poorten open zijn en welke dienst en versie erachter zit.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install nmap', brew: 'brew install nmap', win: 'winget install Insecure.Nmap' },
      cmds: [
        ['nmap -sn 10.10.20.0/24', 'Host discovery: welke hosts in dit net leven, zonder poortscan.'],
        ['nmap -p- --min-rate 1000 {doel}', 'Alle 65535 TCP-poorten, met een hoger tempo zodat het niet uren duurt.'],
        ['nmap -sV -sC -p 22,80,443 {doel}', 'Versiedetectie en de standaardscripts op de poorten die je al vond.'],
        ['nmap -sU --top-ports 20 {doel}', 'De 20 meest gebruikte UDP-poorten (DNS, SNMP, NTP).'],
        ['nmap -A {doel} -oA scan-{doel}', 'Alles aan (versie, scripts, OS-gok) en in drie formaten opslaan voor je rapport.'],
        ['nmap --script vuln {doel}', 'Veelgebruikte kwetsbaarheidsscripts; lees de output kritisch, er zitten valse meldingen bij.'],
      ],
      pitfalls: ['`-A` en `--script vuln` zijn luidruchtig en kunnen brakke diensten laten vastlopen.', 'Een scan zonder `-p-` mist poorten boven 1000; standaard scant Nmap maar de top 1000.', 'UDP is traag en onbetrouwbaar: controleer open|filtered altijd handmatig.'],
      defender: 'Veel SYN-pakketten naar oplopende poorten in korte tijd. IDS (Suricata/Zeek) en firewalllogs zien dit meteen als een poortscan.',
      rooms: ['verkenning-scannen', 'eh-dienst-enumeratie'], hqtool: 'nmapbuilder',
      doc: 'https://nmap.org/book/man.html',
      keywords: ['poortscan', 'portscan', 'host discovery', 'versiedetectie', 'service scan'] }),
    T({ id: 'masscan', name: 'masscan', cat: 'verkenning', target: true,
      what: 'Een internetbrede poortscanner die heel snel is. Je gebruikt hem om op een groot bereik snel open poorten te vinden en daarna Nmap gericht in te zetten.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install masscan', brew: 'brew install masscan', win: 'Bouwen uit de bron (github.com/robertdavidgraham/masscan)' },
      cmds: [
        ['masscan 10.10.20.0/24 -p80,443 --rate 1000', 'Scan een heel net op twee poorten met een begrensd tempo.'],
        ['masscan 10.10.20.0/24 -p1-65535 --rate 1000 -oL open.txt', 'Alle poorten, resultaat naar een bestand dat je in Nmap voedt.'],
        ['masscan --top-ports 100 10.10.20.0/24 --rate 500', 'De top 100 poorten op een rustiger tempo.'],
      ],
      pitfalls: ['Zet `--rate` laag (bijv. 1000). Te hoog legt netwerk of doel plat; dat is geen test meer maar een storing.', 'masscan heeft zijn eigen TCP-stack: laat het resultaat altijd door Nmap bevestigen.'],
      defender: 'Een plotselinge golf SYN-pakketten over veel hosts tegelijk. Valt extreem op in netflow en IDS.',
      rooms: ['verkenning-scannen'], hqtool: null,
      doc: 'https://github.com/robertdavidgraham/masscan',
      keywords: ['snelle scanner', 'poortscan', 'rate'] }),
    T({ id: 'amass', name: 'OWASP Amass', cat: 'verkenning', target: true,
      what: 'Brengt het aanvalsoppervlak van een domein in kaart: subdomeinen, IP-bereiken en samenhang, uit vele passieve bronnen.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install amass', brew: 'brew install amass', win: 'winget install owasp.amass' },
      cmds: [
        ['amass enum -passive -d example.com', 'Alleen passieve bronnen: geen verkeer naar het doel, geen sporen bij de klant.'],
        ['amass enum -d example.com -o subs.txt', 'Actieve en passieve enumeratie, resultaat naar een bestand.'],
        ['amass intel -d example.com -whois', 'Verwante domeinen zoeken via WHOIS-gegevens.'],
      ],
      pitfalls: ['Actieve enumeratie stuurt DNS-verzoeken naar het doel; voor stil werk gebruik je `-passive`.', 'Zonder API-sleutels in de config mis je veel bronnen.'],
      defender: 'Passief werk ziet de klant niet. Actieve brute-force op subdomeinen geeft veel mislukte DNS-zoekopdrachten.',
      rooms: ['eh-osint-recon'], hqtool: 'ctrecon',
      doc: 'https://github.com/owasp-amass/amass',
      keywords: ['subdomeinen', 'aanvalsoppervlak', 'dns', 'osint'] }),
    T({ id: 'subfinder', name: 'subfinder', cat: 'verkenning', target: true,
      what: 'Vindt snel en passief subdomeinen van een domein via tientallen online bronnen. Een lichte eerste stap voor je aanvalsoppervlak.',
      license: 'Open source (gratis)',
      install: { apt: 'go install github.com/projectdiscovery/subfinder/v2/cmd/subfinder@latest', brew: 'brew install subfinder', win: 'Download van github.com/projectdiscovery/subfinder/releases' },
      cmds: [
        ['subfinder -d example.com', 'Alle subdomeinen uit de passieve bronnen.'],
        ['subfinder -d example.com -silent -o subs.txt', 'Zonder banner, kaal naar een bestand voor de volgende stap.'],
        ['subfinder -d example.com -all -silent | httpx -silent', 'Keten: subdomeinen zoeken en meteen checken welke een website draaien.'],
      ],
      pitfalls: ['Passief betekent ook: mogelijk verouderd. Controleer welke subdomeinen nog leven met httpx.', 'Meer bronnen met API-sleutels in de config.'],
      defender: 'Passieve bronnen raken het doel niet, dus de klant ziet hier niets van.',
      rooms: ['eh-osint-recon'], hqtool: 'ctrecon',
      doc: 'https://github.com/projectdiscovery/subfinder',
      keywords: ['subdomeinen', 'osint', 'passief'] }),
    T({ id: 'httpx', name: 'httpx', cat: 'verkenning', target: true,
      what: 'Probeert een lijst hosts en zegt welke een webserver draaien, met statuscode, titel en technologie. Zo weet je waar je verder kijkt.',
      license: 'Open source (gratis)',
      install: { apt: 'go install github.com/projectdiscovery/httpx/cmd/httpx@latest', brew: 'brew install httpx', win: 'Download van github.com/projectdiscovery/httpx/releases' },
      cmds: [
        ['httpx -l subs.txt -title -status-code -tech-detect', 'Per host: leeft er een website, met titel, status en techniek.'],
        ['cat subs.txt | httpx -silent -o live.txt', 'Houd alleen de levende webhosts over voor de volgende stap.'],
        ['httpx -l subs.txt -sc -cl -location', 'Statuscode, lengte en redirect-locatie om interessante hosts te herkennen.'],
      ],
      pitfalls: ['httpx (ProjectDiscovery) is iets anders dan de Python-bibliotheek httpx; let op welke je installeert.', 'Elke host wordt benaderd: dit is actief verkeer naar het doel.'],
      defender: 'Een reeks HTTP-verzoeken naar veel hostnamen vanaf één bron-IP, zichtbaar in de webserverlogs.',
      rooms: ['eh-osint-recon', 'eh-dienst-enumeratie'], hqtool: 'headers',
      doc: 'https://github.com/projectdiscovery/httpx',
      keywords: ['webhosts', 'probe', 'statuscode', 'techniek'] }),
    T({ id: 'whatweb', name: 'WhatWeb', cat: 'verkenning', target: true,
      what: 'Herkent welke technologie een website gebruikt: CMS, framework, server, plugins en versies. Een snelle vingerafdruk voor je begint.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install whatweb', brew: 'brew install whatweb', win: 'Via WSL of Ruby' },
      cmds: [
        ['whatweb https://example.com', 'Een snelle vingerafdruk: server, CMS, frameworks.'],
        ['whatweb -a 3 https://example.com', 'Agressiever: meer verzoeken, meer details, maar meer sporen.'],
        ['whatweb -i live.txt --log-brief=web.txt', 'Een hele lijst hosts afgaan en kort loggen.'],
      ],
      pitfalls: ['Niveau 3+ stuurt veel extra verzoeken; op niveau 1 blijf je stil.', 'Versienummers die het raadt kunnen misleidend zijn (een WAF kan ze verbergen).'],
      defender: 'Herkenbare User-Agent en verzoeken naar typische paden (/wp-login.php, /administrator). Zichtbaar in de webserverlogs.',
      rooms: ['eh-dienst-enumeratie', 'hoe-het-web-werkt'], hqtool: 'headers',
      doc: 'https://github.com/urbanadventurer/WhatWeb',
      keywords: ['fingerprint', 'cms', 'techniek', 'web'] }),
    T({ id: 'theharvester', name: 'theHarvester', cat: 'verkenning', target: false,
      what: 'Verzamelt passief e-mailadressen, namen, subdomeinen en hosts van een organisatie uit openbare bronnen. Nuttig voor een OSINT-beeld.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install theharvester', brew: 'brew install theharvester', win: 'pip install theHarvester' },
      cmds: [
        ['theHarvester -d example.com -b bing', 'E-mails en hosts via een zoekmachine, zonder het doel te raken.'],
        ['theHarvester -d example.com -b crtsh', 'Subdomeinen uit certificaatlogboeken (passief).'],
        ['theHarvester -d example.com -b all -f rapport.html', 'Alle bronnen, resultaat als rapport opslaan.'],
      ],
      pitfalls: ['Resultaten zijn zo goed als de bronnen; valideer e-mails voor je conclusies trekt.', 'Sommige bronnen vragen een API-sleutel.'],
      defender: 'Vrijwel niets: het werk gebeurt bij zoekmachines en openbare registers, niet bij de klant.',
      rooms: ['eh-osint-recon', 'osint-opsporing'], hqtool: 'mailauth',
      doc: 'https://github.com/laramies/theHarvester',
      keywords: ['osint', 'e-mails', 'subdomeinen', 'passief'] }),
    T({ id: 'spiderfoot', name: 'SpiderFoot', cat: 'verkenning', target: false,
      what: 'Een OSINT-automaat met een webinterface: geef een domein, naam of IP, en het verzamelt via honderden modules wat er openbaar bekend is.',
      license: 'Open source (gratis); SpiderFoot HX is betaald',
      install: { apt: 'pip install spiderfoot', brew: 'pip install spiderfoot', win: 'pip install spiderfoot' },
      cmds: [
        ['sf.py -l 127.0.0.1:5001', 'Start de webinterface lokaal; je werkt verder in de browser.'],
        ['sf.py -s example.com -t EMAILADDR,DOMAIN_NAME', 'Een scan vanaf de opdrachtregel, beperkt tot bepaalde gegevenstypen.'],
      ],
      pitfalls: ['Zet modules die het doel actief benaderen uit als je passief wilt blijven.', 'Een volledige scan levert veel ruis; filter op wat je nodig hebt.'],
      defender: 'Hangt van de modules af: passieve modules raken het doel niet, actieve modules geven verkeer naar het doel.',
      rooms: ['osint-opsporing', 'eh-osint-recon'], hqtool: null,
      doc: 'https://github.com/smicallef/spiderfoot',
      keywords: ['osint', 'automatisering', 'recon'] }),
    T({ id: 'shodan', name: 'Shodan (CLI)', cat: 'verkenning', target: false,
      what: 'Een zoekmachine voor apparaten aan het internet. Je zoekt zonder het doel zelf te raken welke diensten, banners en kwetsbaarheden al openbaar bekend zijn.',
      license: 'Freemium (gratis account met beperkingen, betaald voor meer)',
      install: { apt: 'pip install shodan', brew: 'pip install shodan', win: 'pip install shodan' },
      cmds: [
        ['shodan init <API-sleutel>', 'Eenmalig je sleutel instellen.'],
        ['shodan host 1.1.1.1', 'Alles wat Shodan over een IP weet, zonder dat IP te benaderen.'],
        ['shodan search "org:\\"Example BV\\" port:3389"', 'Zoek open RDP bij een organisatie — passief, uit de database.'],
        ['shodan domain example.com', 'Subdomeinen en bekende diensten van een domein.'],
      ],
      pitfalls: ['De data kan oud zijn; Shodan scant op intervallen.', 'Zoeken kost query-credits bij een gratis account.'],
      defender: 'Niets bij de klant: je bevraagt Shodans database, niet het doel. Wel een reden voor de klant om zijn eigen Shodan-voetafdruk te kennen.',
      rooms: ['eh-osint-recon'], hqtool: 'ctrecon',
      doc: 'https://cli.shodan.io/',
      keywords: ['osint', 'internet', 'banners', 'passief'] }),
    T({ id: 'dig', name: 'dig / whois', cat: 'verkenning', target: false,
      what: 'De basis van DNS- en registratieonderzoek. Met dig vraag je records op, met whois wie een domein of IP-bereik beheert.',
      license: 'Open source (gratis), meestal al aanwezig',
      install: { apt: 'sudo apt install dnsutils whois', brew: 'brew install bind whois', win: 'nslookup is ingebouwd; dig via BIND-tools' },
      cmds: [
        ['dig example.com ANY +noall +answer', 'De bekende records van een domein in één keer.'],
        ['dig +short MX example.com', 'Alleen de mailservers, kaal.'],
        ['dig axfr @ns1.example.com example.com', 'Zone transfer proberen; lukt dat, dan lekt de hele DNS-kaart (een misconfiguratie).'],
        ['whois example.com', 'Wie het domein registreerde en bij welke partij.'],
        ['dig -x 10.10.20.5 +short', 'Omgekeerd: van IP naar hostnaam.'],
      ],
      pitfalls: ['AXFR werkt alleen bij een verkeerd ingestelde naamserver; forceer niets.', 'WHOIS-gegevens zijn vaak afgeschermd door privacy.'],
      defender: 'Gewone DNS-queries vallen nauwelijks op. Een AXFR-poging is zichtbaar en hoort geweigerd te worden.',
      rooms: ['dns-datastromen', 'netwerken-basis'], hqtool: null,
      doc: 'https://linux.die.net/man/1/dig',
      keywords: ['dns', 'whois', 'records', 'zone transfer'] }),

    // ---------------- Web en API ----------------
    T({ id: 'burp', name: 'Burp Suite Community', cat: 'web', target: true,
      what: 'De centrale werkbank voor webtests: een onderscheppende proxy waarmee je elk verzoek ziet, aanpast en herhaalt. De gratis editie heeft Proxy, Repeater en Decoder.',
      license: 'Freemium (Community gratis; Professional betaald, met de actieve scanner)',
      install: { apt: 'sudo apt install burpsuite', brew: 'brew install --cask burp-suite', win: 'Download van portswigger.net' },
      cmds: [
        ['Proxy → Intercept', 'Vang je browserverkeer op en bekijk elk verzoek voor het verstuurd wordt.'],
        ['Rechtermuis → Send to Repeater', 'Stuur een verzoek naar Repeater om het met de hand te variëren.'],
        ['Repeater (Ctrl+R, dan Ctrl+Space)', 'Herhaal en verander een verzoek en vergelijk de antwoorden.'],
        ['Decoder', 'URL-, base64- en HTML-codering heen en terug zonder externe tool.'],
        ['Target → Site map', 'De boom van alles wat je browser al raakte, als overzicht van het aanvalsoppervlak.'],
      ],
      pitfalls: ['De Community-editie heeft geen actieve scanner en knijpt Intruder af; dat is bewust.', 'Vergeet na afloop je browser-proxy en het Burp-CA-certificaat weer uit te zetten.', 'Alles loopt via Burp: alleen gebruiken op doelen binnen scope.'],
      defender: 'Veel bewerkte en herhaalde verzoeken vanaf één bron, vaak met afwijkende volgorde of waarden. Zichtbaar in de applicatielogs en voor een WAF.',
      rooms: ['eh-webapp-pentest', 'owasp-top-10', 'webhacking-sqli'], hqtool: 'httpraw',
      doc: 'https://portswigger.net/burp/documentation',
      keywords: ['proxy', 'repeater', 'web', 'intercept', 'api'] }),
    T({ id: 'zap', name: 'OWASP ZAP', cat: 'web', target: true,
      what: 'Het open-source alternatief voor Burp: een onderscheppende proxy met een actieve en passieve scanner. Gratis en geschikt voor automatisering in CI.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install zaproxy', brew: 'brew install --cask zap', win: 'Download van zaproxy.org' },
      cmds: [
        ['Automated Scan (op je eigen app)', 'Spider en scan een app die je zelf mag testen; begin passief.'],
        ['Manual Explore → HUD', 'Browse door de app met de proxy aan; ZAP leert de structuur mee.'],
        ['zap.sh -cmd -quickurl https://app.nm.lab -quickout rap.html', 'Een scan vanaf de opdrachtregel, voor in een pijplijn.'],
      ],
      pitfalls: ['De Active Scan verstuurt echte aanvalsverzoeken; alleen op doelen binnen scope.', 'Stel de context en scope goed in, anders scant ZAP buiten je doel.'],
      defender: 'Net als Burp: veel afwijkende verzoeken. De actieve scanner valt sterk op in de logs en bij een WAF.',
      rooms: ['eh-webapp-pentest', 'owasp-top-10'], hqtool: 'headers',
      doc: 'https://www.zaproxy.org/docs/',
      keywords: ['proxy', 'scanner', 'web', 'ci'] }),
    T({ id: 'ffuf', name: 'ffuf', cat: 'web', target: true,
      what: 'Een snelle web-fuzzer: je zet FUZZ op de plek die je wil variëren (map, parameter, subdomein) en gaat een woordenlijst af.',
      license: 'Open source (gratis)',
      install: { apt: 'go install github.com/ffuf/ffuf/v2@latest', brew: 'brew install ffuf', win: 'Download van github.com/ffuf/ffuf/releases' },
      cmds: [
        ['ffuf -u https://app.nm.lab/FUZZ -w lijst.txt', 'Zoek bestaande mappen en bestanden met een woordenlijst.'],
        ['ffuf -u https://app.nm.lab/FUZZ -w lijst.txt -mc 200,301 -fc 404', 'Toon alleen 200/301 en verberg 404 zodat je de treffers ziet.'],
        ['ffuf -u https://FUZZ.nm.lab -w subs.txt', 'Subdomeinen zoeken door de hostnaam te fuzzen.'],
        ['ffuf -u https://app.nm.lab/api?id=FUZZ -w nums.txt -fs 0', 'Een parameter aftasten en antwoorden van lengte 0 verbergen.'],
      ],
      pitfalls: ['Filter op statuscode en responslengte (`-mc`, `-fs`), anders verzuip je in ruis.', 'Zet `-rate` of `-p` als de server traag is; te snel is een mini-DoS.'],
      defender: 'Honderden tot duizenden 404\'s in korte tijd vanaf één IP: het klassieke patroon van directory brute-forcing.',
      rooms: ['eh-webapp-pentest', 'hoe-het-web-werkt'], hqtool: 'wordlist',
      doc: 'https://github.com/ffuf/ffuf',
      keywords: ['fuzzer', 'directory', 'brute-force', 'web', 'subdomeinen'] }),
    T({ id: 'gobuster', name: 'gobuster', cat: 'web', target: true,
      what: 'Brute-forcet mappen, DNS-subdomeinen en virtuele hosts met een woordenlijst. Simpel en snel; een klassieker naast ffuf.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install gobuster', brew: 'brew install gobuster', win: 'Download van github.com/OJ/gobuster/releases' },
      cmds: [
        ['gobuster dir -u https://app.nm.lab -w lijst.txt', 'Mappen en bestanden zoeken.'],
        ['gobuster dir -u https://app.nm.lab -w lijst.txt -x php,txt', 'Dezelfde zoektocht, maar met extensies erbij.'],
        ['gobuster dns -d example.com -w subs.txt', 'Subdomeinen via DNS brute-forcen.'],
        ['gobuster vhost -u https://10.10.20.5 -w vhosts.txt', 'Virtuele hosts achter één IP zoeken.'],
      ],
      pitfalls: ['Kies een woordenlijst die bij het doel past; te groot kost tijd en geeft ruis.', 'Volg redirects (`-r`) bewust, niet standaard.'],
      defender: 'Zelfde patroon als ffuf: een stortvloed aan verzoeken naar niet-bestaande paden.',
      rooms: ['eh-webapp-pentest'], hqtool: 'wordlist',
      doc: 'https://github.com/OJ/gobuster',
      keywords: ['directory', 'dns', 'vhost', 'brute-force'] }),
    T({ id: 'feroxbuster', name: 'feroxbuster', cat: 'web', target: true,
      what: 'Een recursieve content-scanner: vindt een map een nieuwe map, dan duikt hij er vanzelf in. Snel en overzichtelijk.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install feroxbuster', brew: 'brew install feroxbuster', win: 'Download van github.com/epi052/feroxbuster/releases' },
      cmds: [
        ['feroxbuster -u https://app.nm.lab -w lijst.txt', 'Recursief mappen en bestanden zoeken.'],
        ['feroxbuster -u https://app.nm.lab -x php,bak -d 2', 'Met extensies en begrensde recursiediepte.'],
        ['feroxbuster -u https://app.nm.lab -s 200,301,403', 'Alleen de interessante statuscodes tonen.'],
      ],
      pitfalls: ['Recursie kan ontsporen; begrens de diepte met `-d`.', 'Begrens het tempo (`--rate-limit`) op kwetsbare servers.'],
      defender: 'Nog meer verzoeken dan een platte scan, want elke gevonden map wordt opnieuw doorzocht.',
      rooms: ['eh-webapp-pentest'], hqtool: 'wordlist',
      doc: 'https://github.com/epi052/feroxbuster',
      keywords: ['directory', 'recursief', 'content', 'web'] }),
    T({ id: 'nikto', name: 'Nikto', cat: 'web', target: true,
      what: 'Een oude maar nuttige webscanner die snel bekende fouten aftikt: verouderde serverversies, gevaarlijke bestanden en standaardpaden.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install nikto', brew: 'brew install nikto', win: 'Via Perl of WSL' },
      cmds: [
        ['nikto -h https://app.nm.lab', 'Een brede, snelle scan op bekende webproblemen.'],
        ['nikto -h https://app.nm.lab -o nikto.html', 'Hetzelfde, als rapport opgeslagen.'],
        ['nikto -h https://app.nm.lab -Tuning 1234', 'Beperk tot bepaalde testcategorieën om ruis te verminderen.'],
      ],
      pitfalls: ['Erg luidruchtig en met valse meldingen; controleer elke bevinding met de hand.', 'Geen moderne apps; voor SPA\'s en API\'s heb je beter gereedschap.'],
      defender: 'Zeer herkenbaar: een vaste reeks verzoeken naar bekende kwetsbare paden en een vaste User-Agent.',
      rooms: ['eh-webapp-pentest'], hqtool: 'headers',
      doc: 'https://github.com/sullo/nikto',
      keywords: ['webscanner', 'bekende fouten', 'web'] }),
    T({ id: 'nuclei', name: 'nuclei', cat: 'web', target: true,
      what: 'Een sjabloon-gedreven scanner: duizenden door de gemeenschap geschreven checks voor bekende kwetsbaarheden en misconfiguraties, in YAML.',
      license: 'Open source (gratis)',
      install: { apt: 'go install github.com/projectdiscovery/nuclei/v3/cmd/nuclei@latest', brew: 'brew install nuclei', win: 'Download van github.com/projectdiscovery/nuclei/releases' },
      cmds: [
        ['nuclei -u https://app.nm.lab', 'Draai de standaard sjablonen tegen één doel.'],
        ['nuclei -l live.txt -severity high,critical', 'Een lijst hosts, alleen de zware bevindingen.'],
        ['nuclei -update-templates', 'Haal de nieuwste sjablonen binnen voor je scant.'],
        ['nuclei -u https://app.nm.lab -t http/exposures/', 'Alleen één categorie sjablonen, bijvoorbeeld lekken van gegevens.'],
      ],
      pitfalls: ['Sommige sjablonen zijn intrusief; lees wat een categorie doet voor je hem loslaat.', 'Houd de sjablonen up-to-date, anders mis je het nieuwste.'],
      defender: 'Veel uiteenlopende verzoeken met herkenbare payloads; een WAF met nuclei-regels pikt ze eruit.',
      rooms: ['eh-webapp-pentest', 'eh-api-security'], hqtool: 'headers',
      doc: 'https://docs.projectdiscovery.io/tools/nuclei',
      keywords: ['sjablonen', 'scanner', 'cve', 'web'] }),
    T({ id: 'curl', name: 'curl / Postman', cat: 'web', target: true,
      what: 'curl stuurt elk HTTP-verzoek precies zoals jij het wil; Postman doet hetzelfde met een interface. Onmisbaar om API\'s met de hand te testen.',
      license: 'Open source / freemium (curl gratis; Postman gratis met betaalde opties)',
      install: { apt: 'sudo apt install curl', brew: 'brew install curl', win: 'curl is ingebouwd; Postman via winget install Postman.Postman' },
      cmds: [
        ['curl -i https://app.nm.lab/api/health', 'Toon de antwoordheaders en -body van een endpoint.'],
        ['curl -X POST https://app.nm.lab/api/login -d \'{"u":"a"}\' -H \'Content-Type: application/json\'', 'Een POST met een JSON-body versturen.'],
        ['curl -H \'Authorization: Bearer <token>\' https://app.nm.lab/api/me', 'Een verzoek met je eigen token om toegangscontrole te testen.'],
        ['curl -sk https://app.nm.lab -o /dev/null -w "%{http_code}\\n"', 'Alleen de statuscode, handig in een script.'],
      ],
      pitfalls: ['`-k` negeert certificaatfouten; gebruik het alleen bewust in een lab.', 'Zet geheime tokens niet in je shell-historie; gebruik een variabele of bestand.'],
      defender: 'Losse verzoeken vallen minder op dan een scanner, maar afwijkende headers en volgorde zijn wel zichtbaar.',
      rooms: ['eh-api-security', 'hoe-het-web-werkt'], hqtool: 'httpraw',
      doc: 'https://curl.se/docs/manual.html',
      keywords: ['http', 'api', 'verzoek', 'postman'] }),
    T({ id: 'jwt_tool', name: 'jwt_tool', cat: 'web', target: false,
      what: 'Ontleedt en test JSON Web Tokens: leest de claims, controleert de handtekening en wijst op zwakke instellingen. Gebruik het op je eigen tokens om de werking te snappen.',
      license: 'Open source (gratis)',
      install: { apt: 'pip install pyjwt && git clone https://github.com/ticarpi/jwt_tool', brew: 'pip install pyjwt', win: 'pip install pyjwt' },
      cmds: [
        ['python3 jwt_tool.py <token>', 'Lees de header en claims van een token dat je zelf hebt.'],
        ['python3 jwt_tool.py <token> -V -pk public.pem', 'Controleer of de handtekening klopt met een publieke sleutel.'],
      ],
      pitfalls: ['Manipuleren van andermans tokens om in te loggen is een aanval; blijf bij analyse van je eigen tokens.', 'Een `none`-algoritme of zwakke sleutel is een bevinding om te melden, niet om te misbruiken buiten scope.'],
      defender: 'De server hoort elk token te verifiëren en `alg:none` en zwakke sleutels te weigeren; afgewezen tokens horen in de logs.',
      rooms: ['eh-api-security'], hqtool: 'jwt',
      doc: 'https://github.com/ticarpi/jwt_tool',
      keywords: ['jwt', 'token', 'api', 'handtekening'] }),

    // ---------------- Bestanden, metadata en forensie ----------------
    T({ id: 'exiftool', name: 'ExifTool', cat: 'forensie', target: false, deep: true,
      what: 'Dé tool voor metadata. Leest en schrijft de verborgen gegevens in foto\'s, documenten, pdf\'s en video: camera, GPS, tijden, software, auteur en thumbnails. Voor OSINT lees je ermee; voor je eigen publicatie wis je ermee.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install libimage-exiftool-perl', brew: 'brew install exiftool', win: 'winget install OliverBetz.ExifTool' },
      cmds: [
        ['exiftool {bestand}', 'Alle metadata in leesbare vorm.'],
        ['exiftool -a -G1 -s {bestand}', 'Alles, met dubbele tags, per groep (-G1) en met de echte tagnamen (-s). Zo zie je precies waar een waarde vandaan komt.'],
        ['exiftool -gps:all -n {bestand}', 'Alleen de GPS-gegevens, als kale getallen (-n) die je in een kaart plakt.'],
        ['exiftool -time:all -a -G1 -s {bestand}', 'Alle tijdstempels naast elkaar: gemaakt, gewijzigd, GPS-tijd. Verschillen verraden bewerking.'],
        ['exiftool -b -ThumbnailImage {bestand} > thumb.jpg', 'Haal de ingebedde thumbnail eruit; die toont soms een niet-bijgesneden origineel.'],
        ['cp {bestand} kopie.jpg && exiftool -all= kopie.jpg', 'Wis alle metadata — maar altijd op een kópie, want wissen is onomkeerbaar.'],
        ['exiftool -gps:all= kopie.jpg', 'Alleen de locatie wissen en de rest laten staan.'],
        ['exiftool -diff a.jpg b.jpg', 'Twee bestanden vergelijken: wat is er aan de metadata veranderd?'],
      ],
      pitfalls: ['Werk altijd op een kopie: `-all=` en `-overwrite_original` zijn definitief.', 'Platforms als WhatsApp, Instagram en veel websites strippen metadata bij uploaden; een "schone" foto daarvandaan bewijst niets over het origineel.', 'ExifTool maakt standaard een `_original`-back-up; `-overwrite_original` zet die uit — weet wat je doet.', 'GPS staat in graden/minuten; met `-n` krijg je decimale graden voor een kaart.'],
      defender: 'Niets op afstand: je werkt met een bestand dat je al hebt. Voor een organisatie is de les andersom — strip metadata vóór publicatie, anders lek je interne namen, software en locaties.',
      rooms: ['uitdaging-foto-van-gisteravond', 'osint-opsporing', 'intro-forensie'], hqtool: 'exifview',
      doc: 'https://exiftool.org/',
      keywords: ['metadata', 'exif', 'gps', 'foto', 'thumbnail', 'wissen', 'osint'] }),
    T({ id: 'file', name: 'file', cat: 'forensie', target: false,
      what: 'Zegt wat een bestand werkelijk is, op basis van de inhoud (de "magic bytes"), niet de extensie. De eerste stap bij elk onbekend bestand.',
      license: 'Open source (gratis), meestal al aanwezig',
      install: { apt: 'sudo apt install file', brew: 'brew install file', win: 'Via Git Bash of WSL' },
      cmds: [
        ['file {bestand}', 'Welk type is dit werkelijk, ongeacht de extensie?'],
        ['file -i {bestand}', 'Het MIME-type, handig voor scripts.'],
        ['file *', 'Het type van alles in de map in één keer.'],
      ],
      pitfalls: ['`file` kan zich vergissen bij samengestelde of versleutelde bestanden; bevestig met strings of een hex-editor.', 'Een kloppende extensie zegt niets; vertrouw op de inhoud.'],
      defender: 'Niet van toepassing: puur lokale analyse.',
      rooms: ['intro-forensie', 'malware-analyse-basis'], hqtool: 'hexedit',
      doc: 'https://man7.org/linux/man-pages/man1/file.1.html',
      keywords: ['bestandstype', 'magic bytes', 'mime'] }),
    T({ id: 'strings', name: 'strings', cat: 'forensie', target: false,
      what: 'Haalt de leesbare tekst uit een binair bestand: URL\'s, foutmeldingen, paden, wachtwoorden die erin zijn blijven staan. Snel en verhelderend.',
      license: 'Open source (gratis), onderdeel van binutils',
      install: { apt: 'sudo apt install binutils', brew: 'brew install binutils', win: 'Via Sysinternals strings of WSL' },
      cmds: [
        ['strings {bestand}', 'Alle tekenreeksen van minstens 4 tekens.'],
        ['strings -n 8 {bestand}', 'Alleen langere reeksen; minder ruis.'],
        ['strings -e l {bestand}', 'Reeksen in 16-bits codering (vaak in Windows-binaries).'],
        ['strings {bestand} | grep -iE "http|pass|key|flag"', 'Meteen filteren op interessante termen.'],
      ],
      pitfalls: ['Je mist versleutelde of gecomprimeerde tekst; pak die eerst uit (binwalk).', 'Veel treffers zijn ruis; combineer met grep.'],
      defender: 'Niet van toepassing: lokale analyse.',
      rooms: ['malware-analyse-basis', 'reverse-engineering'], hqtool: 'hexedit',
      doc: 'https://man7.org/linux/man-pages/man1/strings.1.html',
      keywords: ['tekenreeksen', 'binary', 'analyse'] }),
    T({ id: 'xxd', name: 'xxd', cat: 'forensie', target: false, deep: true,
      what: 'Maakt een hex-dump van een bestand en — belangrijk — kan die weer terug naar binair. Zo bekijk je de ruwe bytes en herstel je een bestand uit een bewerkte dump.',
      license: 'Open source (gratis), komt met Vim',
      install: { apt: 'sudo apt install xxd', brew: 'brew install vim', win: 'Via Git Bash of WSL' },
      cmds: [
        ['xxd {bestand} | head', 'De eerste bytes als hex naast tekst; zo lees je de magic bytes (bijv. FF D8 FF = JPEG, 50 4B = ZIP).'],
        ['xxd {bestand} > dump.hex', 'De hele dump naar een tekstbestand dat je kunt bewerken.'],
        ['xxd -r dump.hex hersteld.bin', 'De dump weer terug naar binair — de "heen en terug" van xxd.'],
        ['xxd -s 0x100 -l 64 {bestand}', 'Precies 64 bytes vanaf offset 0x100 bekijken.'],
        ['xxd -b {bestand} | head', 'Hetzelfde maar in bits in plaats van hex.'],
      ],
      pitfalls: ['Bij `xxd -r` moeten de offsets in de linkerkolom kloppen; rommel daar en het herstel loopt mis.', 'Voor grote bestanden is een echte hex-editor (hexedit, ImHex) prettiger dan een dump.'],
      defender: 'Niet van toepassing: lokale analyse.',
      rooms: ['intro-forensie', 'reverse-engineering'], hqtool: 'hexedit',
      doc: 'https://linux.die.net/man/1/xxd',
      keywords: ['hex', 'dump', 'bytes', 'magic bytes', 'xxd -r'] }),
    T({ id: 'hexedit', name: 'hexedit', cat: 'forensie', target: false, deep: true,
      what: 'Een kale hex-editor in de terminal om bytes rechtstreeks te bekijken en te veranderen. Ideaal om een magic byte te repareren of een header met de hand te lezen.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install hexedit', brew: 'brew install hexedit', win: 'Via WSL (of gebruik HxD/ImHex)' },
      cmds: [
        ['hexedit {bestand}', 'Open het bestand; links hex, rechts tekst.'],
        ['Tab', 'Wissel tussen de hex- en de tekstkant.'],
        ['Ctrl+G', 'Spring naar een offset (bijv. 0x100).'],
        ['/', 'Zoek naar een hex- of tekstpatroon in het bestand.'],
        ['Ctrl+X', 'Opslaan en afsluiten (Ctrl+C sluit zonder opslaan).'],
      ],
      pitfalls: ['hexedit overschrijft rechtstreeks: werk op een kopie van bewijsmateriaal.', 'Het verandert de lengte van het bestand niet; je kunt bytes vervangen, niet zomaar invoegen.', 'Noteer de hashes voor en na als je iets wijzigt, voor de bewijsketen.'],
      defender: 'Niet van toepassing: lokale analyse.',
      rooms: ['reverse-engineering', 'intro-forensie'], hqtool: 'hexedit',
      doc: 'https://linux.die.net/man/1/hexedit',
      keywords: ['hex', 'editor', 'bytes', 'magic bytes', 'sneltoetsen'] }),
    T({ id: 'imhex', name: 'ImHex', cat: 'forensie', target: false, deep: true,
      what: 'Een moderne grafische hex-editor voor reverse engineers. Het sterke punt is de pattern-taal: je beschrijft een bestandsformaat en ImHex kleurt en ontleedt de bytes voor je.',
      license: 'Open source (gratis)',
      install: { apt: 'Download AppImage van github.com/WerWolv/ImHex/releases', brew: 'brew install --cask imhex', win: 'winget install WerWolv.ImHex' },
      cmds: [
        ['Bestand openen', 'De bytes met een hex- en een tekstkolom, plus een data-inspecteur.'],
        ['Data Inspector', 'Selecteer bytes en zie ze meteen als int, float, tijd of tekst.'],
        ['Pattern Editor (.hexpat)', 'Beschrijf de structuur van een formaat; ImHex kleurt de velden in het bestand.'],
        ['File → Import → Analyze (magic)', 'Laat ImHex raden welk formaat het is en welk pattern past.'],
        ['Bookmarks', 'Markeer interessante gebieden (header, footer) met een notitie.'],
      ],
      pitfalls: ['De pattern-taal kost even leren; begin met een kant-en-klaar pattern uit de ImHex-bibliotheek.', 'Voor snelle blikken op de terminal zijn xxd of hexedit sneller.'],
      defender: 'Niet van toepassing: lokale analyse.',
      rooms: ['reverse-engineering', 'malware-analyse-basis'], hqtool: 'hexedit',
      doc: 'https://docs.werwolv.net/imhex',
      keywords: ['hex', 'editor', 'patterns', 'reverse engineering'] }),
    T({ id: 'hxd', name: 'HxD', cat: 'forensie', target: false,
      what: 'Een populaire, gratis hex-editor voor Windows. Snel, stabiel en geschikt voor grote bestanden en zelfs schijven. De Windows-tegenhanger van hexedit.',
      license: 'Gratis (freeware, Windows)',
      install: { apt: 'Niet beschikbaar (gebruik hexedit of ImHex)', brew: 'Niet beschikbaar (gebruik ImHex)', win: 'Download van mh-nexus.de/en/hxd' },
      cmds: [
        ['Bestand openen', 'Hex en tekst naast elkaar, met offsets.'],
        ['Search → Find (Ctrl+F)', 'Zoek op tekst of hexwaarde.'],
        ['Analysis → Checksums', 'Bereken hashes van (een deel van) het bestand.'],
        ['Tools → Open disk', 'Een schijf of image rechtstreeks bekijken (voorzichtig, lees-modus).'],
      ],
      pitfalls: ['Alleen Windows; op Linux/macOS pak je ImHex of hexedit.', 'Bij schijftoegang: open alleen-lezen om bewijs niet te wijzigen.'],
      defender: 'Niet van toepassing: lokale analyse.',
      rooms: ['intro-forensie'], hqtool: 'hexedit',
      doc: 'https://mh-nexus.de/en/hxd/',
      keywords: ['hex', 'editor', 'windows'] }),
    T({ id: 'binwalk', name: 'binwalk', cat: 'forensie', target: false,
      what: 'Doorzoekt een bestand op ingebedde bestanden en bekende signaturen. Onmisbaar bij firmware, afbeeldingen met iets erin, en CTF-bestanden.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install binwalk', brew: 'brew install binwalk', win: 'pip install binwalk' },
      cmds: [
        ['binwalk {bestand}', 'Toon welke bekende formaten erin verstopt zitten en op welke offset.'],
        ['binwalk -e {bestand}', 'Pak de gevonden ingebedde bestanden uit (in een aparte map).'],
        ['binwalk --dd=".*" {bestand}', 'Alles eruit halen wat het herkent.'],
        ['binwalk -E {bestand}', 'Entropie-grafiek: hoge, vlakke entropie wijst op versleuteling of compressie.'],
      ],
      pitfalls: ['Uitgepakte bestanden zijn onvertrouwd: open ze in een aparte map en voer ze niet zomaar uit.', 'Oudere binwalk met `-e` had een extractiekwetsbaarheid; houd hem up-to-date.'],
      defender: 'Niet van toepassing: lokale analyse.',
      rooms: ['reverse-engineering', 'malware-analyse-basis'], hqtool: 'hexedit',
      doc: 'https://github.com/ReFirmLabs/binwalk',
      keywords: ['firmware', 'ingebed', 'uitpakken', 'entropie'] }),
    T({ id: 'foremost', name: 'foremost / scalpel', cat: 'forensie', target: false,
      what: 'File carving: haalt bestanden terug uit een schijf-image of ruwe data op basis van hun kop- en staartsignaturen, ook zonder bestandssysteem.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install foremost', brew: 'brew install foremost', win: 'Via WSL' },
      cmds: [
        ['foremost -i image.dd -o uitvoer/', 'Herstel bestanden uit een image naar een uitvoermap.'],
        ['foremost -t jpg,pdf,doc -i image.dd -o uitvoer/', 'Alleen bepaalde bestandstypen terughalen.'],
        ['foremost -v -i image.dd -o uitvoer/', 'Uitgebreide uitvoer, zodat je ziet wat het vindt.'],
      ],
      pitfalls: ['Werk op een kopie van het image, nooit op het origineel.', 'Carving levert ook brokstukken en valse treffers; controleer de resultaten.'],
      defender: 'Niet van toepassing: forensische analyse van een image.',
      rooms: ['bewijs-veiligstellen', 'intro-forensie'], hqtool: null,
      doc: 'https://foremost.sourceforge.net/',
      keywords: ['carving', 'herstel', 'image', 'forensie'] }),
    T({ id: 'sleuthkit', name: 'Sleuth Kit / Autopsy', cat: 'forensie', target: false,
      what: 'Een forensische suite om schijf-images te onderzoeken: bestandssystemen, verwijderde bestanden, tijdlijnen. Autopsy is de grafische schil eromheen.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install sleuthkit autopsy', brew: 'brew install sleuthkit', win: 'Download Autopsy van autopsy.com' },
      cmds: [
        ['mmls image.dd', 'De partitietabel van een image lezen.'],
        ['fls -r -o 2048 image.dd', 'Alle bestanden (ook verwijderde) van een partitie opsommen.'],
        ['icat -o 2048 image.dd 12345 > bestand', 'Een bestand op basis van zijn inode-nummer eruit halen.'],
        ['mactime -b body.txt > tijdlijn.csv', 'Een tijdlijn van bestandsactiviteit bouwen.'],
      ],
      pitfalls: ['Werk op een write-blocked kopie en noteer hashes voor de bewijsketen.', 'De commandoregel is krachtig maar steil; Autopsy is overzichtelijker voor een zaak.'],
      defender: 'Niet van toepassing: forensische analyse.',
      rooms: ['bewijs-veiligstellen', 'intro-forensie'], hqtool: null,
      doc: 'https://www.sleuthkit.org/',
      keywords: ['forensie', 'image', 'bestandssysteem', 'tijdlijn', 'autopsy'] }),
    T({ id: 'volatility', name: 'Volatility 3', cat: 'forensie', target: false,
      what: 'Analyseert geheugendumps (RAM). Je vindt lopende processen, netwerkverbindingen, ingeladen code en sporen van malware die alleen in het geheugen leeft.',
      license: 'Open source (gratis)',
      install: { apt: 'pip install volatility3', brew: 'pip install volatility3', win: 'pip install volatility3' },
      cmds: [
        ['vol -f geheugen.raw windows.info', 'Basisgegevens van de dump: welk systeem, welke versie.'],
        ['vol -f geheugen.raw windows.pslist', 'De lopende processen op het moment van de dump.'],
        ['vol -f geheugen.raw windows.netscan', 'Netwerkverbindingen en luisterende poorten uit het geheugen.'],
        ['vol -f geheugen.raw windows.malfind', 'Zoek ingespoten code in processen — een klassiek malware-spoor.'],
        ['vol -f geheugen.raw windows.dumpfiles --pid 1234', 'Bestanden van een proces uit het geheugen terughalen.'],
      ],
      pitfalls: ['Volatility 3 kiest zelf het profiel; bij een onbekend OS kan het alsnog misgaan.', 'Een dump is een momentopname; wat er niet in staat, was er op dat moment niet.'],
      defender: 'Niet van toepassing: analyse van een dump. Wel de reden dat EDR geheugen bewaakt.',
      rooms: ['memory-forensie', 'malware-analyse-basis'], hqtool: null,
      doc: 'https://volatility3.readthedocs.io/',
      keywords: ['geheugen', 'ram', 'dump', 'forensie', 'malware'] }),
    T({ id: 'yara', name: 'YARA', cat: 'forensie', target: false,
      what: 'Beschrijf een patroon van bytes en tekst in een regel, en YARA zoekt het terug in bestanden, geheugen of processen. De standaard om malwarefamilies te herkennen.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install yara', brew: 'brew install yara', win: 'Download van github.com/VirusTotal/yara/releases' },
      cmds: [
        ['yara regels.yar {bestand}', 'Test een bestand tegen je regelset.'],
        ['yara -r regels.yar /pad/', 'Doorzoek een hele map recursief.'],
        ['yara -s regels.yar {bestand}', 'Toon welke string in de regel precies matchte, en waar.'],
        ['yara -p 4 regels.yar grote-map/', 'Sneller met meerdere threads op grote verzamelingen.'],
      ],
      pitfalls: ['Te brede regels geven veel valse treffers; maak strings specifiek.', 'YARA herkent wat je beschrijft; nieuwe varianten glippen erlangs.'],
      defender: 'YARA is juist een verdedigingstool: EDR en scanners gebruiken regels om bekende dreigingen te vinden.',
      rooms: ['malware-analyse-basis', 'detectie-engineering'], hqtool: 'yara',
      doc: 'https://yara.readthedocs.io/',
      keywords: ['detectie', 'malware', 'regels', 'patronen'] }),

    // ---------------- Netwerkverkeer ----------------
    T({ id: 'wireshark', name: 'Wireshark', cat: 'netwerk', target: false,
      what: 'De bekendste netwerkanalyzer: toont elk pakket tot op het bit. Je gebruikt het om verkeer te begrijpen, protocollen te leren en in een pcap te zoeken wat er gebeurde.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install wireshark', brew: 'brew install --cask wireshark', win: 'winget install WiresharkFoundation.Wireshark' },
      cmds: [
        ['Open een .pcap', 'Bekijk opgeslagen verkeer pakket voor pakket.'],
        ['Display filter: http.request', 'Toon alleen HTTP-verzoeken.'],
        ['Display filter: ip.addr == 10.10.20.5', 'Alleen verkeer van of naar één host.'],
        ['Rechtermuis → Follow → TCP Stream', 'De hele conversatie van een verbinding als één leesbaar geheel.'],
        ['Statistics → Conversations', 'Wie praat met wie, en hoeveel.'],
      ],
      pitfalls: ['Live meeluisteren op een netwerk dat niet van jou is, is afluisteren; blijf bij je eigen lab of een pcap.', 'Op een geschakeld netwerk zie je zonder poortspiegeling alleen je eigen verkeer.'],
      defender: 'Passief meeluisteren is op afstand niet te zien. Op een beheerd netwerk valt een interface in promiscuous-modus wel op.',
      rooms: ['netwerkstromen-analyse', 'netwerk-forensie'], hqtool: null,
      doc: 'https://www.wireshark.org/docs/',
      keywords: ['pcap', 'pakketten', 'netwerk', 'analyse', 'protocol'] }),
    T({ id: 'tcpdump', name: 'tcpdump', cat: 'netwerk', target: false,
      what: 'De opname-tool voor de terminal: legt verkeer vast en schrijft het naar een pcap. Licht, overal aanwezig, perfect op een server zonder grafische omgeving.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install tcpdump', brew: 'brew install tcpdump', win: 'Via WSL (of gebruik Wireshark)' },
      cmds: [
        ['sudo tcpdump -i eth0 -w opname.pcap', 'Leg al het verkeer op een interface vast in een bestand.'],
        ['sudo tcpdump -i eth0 host 10.10.20.5 and port 80', 'Alleen HTTP-verkeer van of naar één host.'],
        ['sudo tcpdump -r opname.pcap -n -A', 'Een bestaande opname teruglezen, zonder naamomzetting, met payload als tekst.'],
        ['sudo tcpdump -i eth0 -c 100 -w sample.pcap', 'Stop na 100 pakketten; handig voor een snel monster.'],
      ],
      pitfalls: ['Zonder filter en `-c` loopt je schijf vol; begrens de opname.', 'Je hebt rechten nodig (sudo) om mee te luisteren.'],
      defender: 'Lokaal meeluisteren is niet op afstand te zien; het staat wel op de host zelf.',
      rooms: ['netwerkstromen-analyse', 'netwerk-forensie'], hqtool: null,
      doc: 'https://www.tcpdump.org/manpages/tcpdump.1.html',
      keywords: ['capture', 'pcap', 'netwerk', 'terminal'] }),
    T({ id: 'tshark', name: 'tshark', cat: 'netwerk', target: false,
      what: 'Wireshark voor de opdrachtregel. Dezelfde filters en ontleders, maar in scripts: ideaal om uit een grote pcap precies de velden te trekken die je nodig hebt.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install tshark', brew: 'brew install wireshark', win: 'Komt mee met Wireshark' },
      cmds: [
        ['tshark -r opname.pcap -Y "http.request" -T fields -e http.host -e http.request.uri', 'Haal per HTTP-verzoek de host en de URL eruit.'],
        ['tshark -r opname.pcap -q -z conv,tcp', 'Een overzicht van de TCP-conversaties.'],
        ['tshark -r opname.pcap -Y "dns" -T fields -e dns.qry.name', 'Alle opgevraagde DNS-namen op een rij.'],
      ],
      pitfalls: ['Display-filters (`-Y`) zijn iets anders dan capture-filters (`-f`); verwar ze niet.', 'Grote pcaps zijn traag; filter vroeg.'],
      defender: 'Niet van toepassing: analyse van een opname.',
      rooms: ['netwerk-forensie', 'netwerkstromen-analyse'], hqtool: null,
      doc: 'https://www.wireshark.org/docs/man-pages/tshark.html',
      keywords: ['pcap', 'velden', 'script', 'netwerk'] }),
    T({ id: 'networkminer', name: 'NetworkMiner', cat: 'netwerk', target: false,
      what: 'Een forensische pcap-analyzer die niet pakketten maar objecten toont: hosts, bestanden, afbeeldingen, inloggegevens en sessies die uit het verkeer te halen zijn.',
      license: 'Freemium (gratis editie; Professional betaald)',
      install: { apt: 'Via Mono (zie de site)', brew: 'Via Mono', win: 'Download van netresec.com' },
      cmds: [
        ['Open een .pcap', 'NetworkMiner reconstrueert hosts en bestanden automatisch.'],
        ['Tabblad Files', 'Alle bestanden die het uit het verkeer kon halen.'],
        ['Tabblad Credentials', 'Inloggegevens die onversleuteld over de lijn gingen.'],
        ['Tabblad Hosts', 'Per host de besturingssysteemgok, poorten en sessies.'],
      ],
      pitfalls: ['Versleuteld verkeer (TLS) levert geen bestanden of wachtwoorden op.', 'Een handige aanvulling op, geen vervanging van Wireshark.'],
      defender: 'Niet van toepassing: analyse van een opname. Wel een duidelijk argument om alles te versleutelen.',
      rooms: ['netwerk-forensie'], hqtool: null,
      doc: 'https://www.netresec.com/?page=NetworkMiner',
      keywords: ['pcap', 'forensie', 'bestanden', 'netwerk'] }),
    T({ id: 'zeek', name: 'Zeek', cat: 'netwerk', target: false,
      what: 'Maakt van ruw netwerkverkeer rijke logs per protocol (verbindingen, DNS, HTTP, TLS, bestanden). De basis van veel netwerkmonitoring en threat hunting.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install zeek', brew: 'brew install zeek', win: 'Via Docker of Linux' },
      cmds: [
        ['zeek -r opname.pcap', 'Verwerk een pcap tot een reeks logbestanden (conn.log, dns.log, ...).'],
        ['cat conn.log | zeek-cut id.orig_h id.resp_h service', 'Haal uit het verbindingslog wie met wie en welke dienst.'],
        ['cat dns.log | zeek-cut query | sort | uniq -c | sort -rn', 'De meest opgevraagde DNS-namen tellen.'],
      ],
      pitfalls: ['Zeek is geen pakketviewer; voor één pakket pak je Wireshark.', 'De logs worden snel groot; stuur ze naar een SIEM.'],
      defender: 'Zeek is zelf een verdedigingstool: het voedt detectie en threat hunting met netwerk-logs.',
      rooms: ['netwerkstromen-analyse', 'detectie-engineering'], hqtool: null,
      doc: 'https://docs.zeek.org/',
      keywords: ['netwerk', 'logs', 'monitoring', 'detectie'] }),

    // ---------------- Reverse engineering ----------------
    T({ id: 'ghidra', name: 'Ghidra', cat: 'reverse', target: false,
      what: 'De gratis reverse-engineering suite van de NSA, met een krachtige decompiler. Je zet machinecode om naar leesbare C-achtige pseudocode om te begrijpen wat een binary doet.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install ghidra', brew: 'brew install --cask ghidra', win: 'Download van ghidra-sre.org' },
      cmds: [
        ['Nieuw project → Import File', 'Laad de binary; Ghidra analyseert hem automatisch.'],
        ['Dubbelklik op een functie', 'Zie de decompiler-weergave in leesbare pseudocode.'],
        ['Symbol Tree → Functions', 'Navigeer door alle functies, begin bij main of entry.'],
        ['L (rename) / ; (comment)', 'Hernoem variabelen en zet notities terwijl je begrijpt wat het doet.'],
      ],
      pitfalls: ['Reverse-engineer alleen software die je mag analyseren (je eigen, oefenmateriaal, of waar de licentie het toestaat).', 'De decompiler gokt; controleer kritieke stukken tegen de disassembly.'],
      defender: 'Niet van toepassing: offline analyse van een bestand.',
      rooms: ['reverse-engineering', 'malware-analyse-basis'], hqtool: null,
      doc: 'https://ghidra-sre.org/',
      keywords: ['reverse engineering', 'decompiler', 'binary', 'disassembly'] }),
    T({ id: 'radare2', name: 'radare2 / rizin + Cutter', cat: 'reverse', target: false,
      what: 'Een krachtig raamwerk voor reverse engineering op de commandoregel; rizin is de vriendelijkere fork en Cutter de grafische schil. Disassembleren, debuggen, patchen, alles in één.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install radare2', brew: 'brew install radare2', win: 'Download Cutter van cutter.re' },
      cmds: [
        ['r2 -A {bestand}', 'Open de binary en voer meteen de analyse uit.'],
        ['aaa', 'Diepere analyse: functies, strings, verwijzingen.'],
        ['afl', 'Lijst alle gevonden functies.'],
        ['pdf @ main', 'Disassembleer de functie main.'],
        ['iz', 'Alle strings in de datasectie.'],
      ],
      pitfalls: ['De syntax is steil; Cutter is een zachtere start.', 'Analyseer alleen wat je mag analyseren.'],
      defender: 'Niet van toepassing: offline analyse.',
      rooms: ['reverse-engineering'], hqtool: null,
      doc: 'https://book.rizin.re/',
      keywords: ['reverse engineering', 'disassembly', 'debugger', 'cutter'] }),
    T({ id: 'gdb', name: 'gdb + pwndbg/GEF', cat: 'reverse', target: false,
      what: 'De GNU-debugger, met pwndbg of GEF als plug-in voor exploit-ontwikkeling en analyse. Je draait een binary stap voor stap en bekijkt registers, geheugen en de stack.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install gdb && (pwndbg of GEF installeren)', brew: 'brew install gdb', win: 'Via WSL' },
      cmds: [
        ['gdb ./programma', 'Start de debugger met je eigen of oefenbinary.'],
        ['break main / run', 'Zet een breakpoint en start het programma.'],
        ['info registers', 'Bekijk de processorregisters op dit punt.'],
        ['x/16xw $rsp', 'Bekijk 16 woorden geheugen vanaf de stackpointer.'],
        ['disassemble', 'De machinecode van de huidige functie.'],
      ],
      pitfalls: ['Debug alleen software die je mag analyseren, bij voorkeur in een lab of VM.', 'pwndbg en GEF bijten elkaar; installeer er één.'],
      defender: 'Niet van toepassing: lokale analyse.',
      rooms: ['reverse-engineering'], hqtool: null,
      doc: 'https://sourceware.org/gdb/documentation/',
      keywords: ['debugger', 'reverse engineering', 'pwndbg', 'gef'] }),
    T({ id: 'x64dbg', name: 'x64dbg', cat: 'reverse', target: false,
      what: 'Een open-source debugger voor Windows-binaries met een prettige interface. De standaard om Windows-malware en programma\'s dynamisch te onderzoeken.',
      license: 'Open source (gratis, Windows)',
      install: { apt: 'Niet beschikbaar (gebruik gdb)', brew: 'Niet beschikbaar', win: 'Download van x64dbg.com' },
      cmds: [
        ['File → Open', 'Laad de binary in de debugger.'],
        ['F9 (run) / F8 (step over) / F7 (step into)', 'Draai en stap door de code.'],
        ['Breakpoints-venster', 'Zet en beheer onderbrekingspunten.'],
        ['Rechtermuis → Follow in Dump', 'Bekijk het geheugen waar een waarde naar wijst.'],
      ],
      pitfalls: ['Draai verdachte binaries alleen in een geïsoleerde VM zonder netwerk.', 'Alleen Windows; voor Linux pak je gdb.'],
      defender: 'Niet van toepassing: analyse in een lab.',
      rooms: ['reverse-engineering', 'malware-analyse-basis'], hqtool: null,
      doc: 'https://x64dbg.com/',
      keywords: ['debugger', 'windows', 'malware', 'reverse'] }),
    T({ id: 'dnspy', name: 'dnSpyEx / ILSpy', cat: 'reverse', target: false,
      what: 'Decompilers voor .NET: ze zetten een C#- of VB-binary terug naar leesbare broncode. dnSpyEx kan ook debuggen. Perfect om een .NET-programma te begrijpen.',
      license: 'Open source (gratis)',
      install: { apt: 'ILSpy via avaloniailspy', brew: 'brew install --cask ilspy', win: 'Download dnSpyEx van github.com/dnSpyEx/dnSpy' },
      cmds: [
        ['Open een .exe of .dll', 'Zie de gedecompileerde C#-broncode.'],
        ['Analyze (rechtermuis)', 'Waar wordt deze methode gebruikt en wat roept zij aan.'],
        ['Zoeken (Ctrl+Shift+K)', 'Zoek door alle types en methoden.'],
      ],
      pitfalls: ['Decompileer alleen software die je mag analyseren.', 'Obfuscatie maakt de code onleesbaar; soms helpt een de-obfuscator.'],
      defender: 'Niet van toepassing: offline analyse.',
      rooms: ['reverse-engineering'], hqtool: null,
      doc: 'https://github.com/dnSpyEx/dnSpy',
      keywords: ['.net', 'decompiler', 'c#', 'reverse'] }),
    T({ id: 'jadx', name: 'jadx', cat: 'reverse', target: false,
      what: 'Decompileert Android-apps (APK/DEX) terug naar leesbare Java. De eerste stap om te zien wat een app doet, welke endpoints hij aanroept en wat erin hardcoded staat.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install jadx', brew: 'brew install jadx', win: 'Download van github.com/skylot/jadx/releases' },
      cmds: [
        ['jadx-gui app.apk', 'Open de app in de grafische weergave met de Java-broncode.'],
        ['jadx -d uitvoer/ app.apk', 'Decompileer naar een map met bronbestanden.'],
        ['Zoeken op "http" of "api"', 'Vind endpoints en URL\'s die in de app staan.'],
      ],
      pitfalls: ['Analyseer alleen apps die je mag onderzoeken (je eigen, of met toestemming).', 'Geobfusceerde apps geven rommelige namen; combineer met dynamische analyse.'],
      defender: 'Niet van toepassing: offline analyse van een APK.',
      rooms: ['reverse-engineering'], hqtool: null,
      doc: 'https://github.com/skylot/jadx',
      keywords: ['android', 'apk', 'decompiler', 'mobiel'] }),
    T({ id: 'apktool', name: 'apktool', cat: 'reverse', target: false,
      what: 'Pakt een Android-app uit tot zijn bronnen en smali-code en bouwt hem weer op. Nuttig om resources, manifest en permissies te bekijken.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install apktool', brew: 'brew install apktool', win: 'Download van apktool.org' },
      cmds: [
        ['apktool d app.apk', 'Pak de app uit naar smali-code en resources.'],
        ['cat uitvoer/AndroidManifest.xml', 'Lees de permissies en componenten van de app.'],
        ['apktool b uitvoer/ -o nieuw.apk', 'Bouw de app weer op na aanpassingen (op je eigen app).'],
      ],
      pitfalls: ['Alleen op apps die je mag analyseren.', 'Smali is geen Java; voor leesbare code gebruik je jadx ernaast.'],
      defender: 'Niet van toepassing: offline analyse.',
      rooms: ['reverse-engineering'], hqtool: null,
      doc: 'https://apktool.org/',
      keywords: ['android', 'apk', 'smali', 'manifest'] }),

    // ---------------- Wachtwoorden en hashes ----------------
    T({ id: 'hashcat', name: 'hashcat', cat: 'wachtwoorden', target: false,
      what: 'De snelste wachtwoordkraker, met je GPU. Je gebruikt het in je eigen lab om te laten zien hoe snel zwakke wachtwoorden vallen en waarom beleid ertoe doet.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install hashcat', brew: 'brew install hashcat', win: 'Download van hashcat.net' },
      cmds: [
        ['hashcat -m 0 -a 0 hashes.txt rockyou.txt', 'MD5-hashes kraken met een woordenlijst (modus 0, aanval 0).'],
        ['hashcat -m 1000 -a 0 ntlm.txt rockyou.txt -r best64.rule', 'NTLM met een woordenlijst plus mutatieregels.'],
        ['hashcat -m 22000 wifi.hc22000 rockyou.txt', 'Een WPA-handshake uit je eigen lab kraken.'],
        ['hashcat --identify hashes.txt', 'Laat hashcat het hashtype raden.'],
        ['hashcat -m 0 hashes.txt -a 3 ?l?l?l?l?l?l', 'Brute-force met een masker van zes kleine letters.'],
      ],
      pitfalls: ['Kraak alleen hashes uit je eigen systemen, een oefenplatform of een opdracht met scope.', 'Het juiste `-m` (hashtype) kiezen is cruciaal; fout type, geen resultaat.', 'Een gratis `rockyou.txt` staat in Kali onder /usr/share/wordlists.'],
      defender: 'Kraken gebeurt offline op jouw machine; de verdediger ziet dat niet. De les: lange wachtwoorden, trage hashes (bcrypt/argon2) en MFA maken kraken onbetaalbaar.',
      rooms: ['wachtwoorden-kraken', 'crack-the-hash'], hqtool: 'hashcrack',
      doc: 'https://hashcat.net/wiki/',
      keywords: ['hash', 'kraken', 'wachtwoord', 'gpu', 'woordenlijst'] }),
    T({ id: 'john', name: 'John the Ripper', cat: 'wachtwoorden', target: false,
      what: 'De veelzijdige wachtwoordkraker die honderden formaten kent en handige hulpprogramma\'s meebrengt om hashes uit bestanden te halen. Sterk op de CPU en voor exotische formaten.',
      license: 'Open source (gratis; Jumbo-editie heeft de meeste formaten)',
      install: { apt: 'sudo apt install john', brew: 'brew install john-jumbo', win: 'Download van openwall.com/john' },
      cmds: [
        ['john --wordlist=rockyou.txt hashes.txt', 'Kraak met een woordenlijst.'],
        ['john --format=raw-md5 hashes.txt', 'Dwing het juiste hashformaat af.'],
        ['zip2john archief.zip > hash.txt', 'Haal de hash uit een met wachtwoord beveiligd zip-bestand (van jou).'],
        ['john --show hashes.txt', 'Toon de al gekraakte wachtwoorden.'],
      ],
      pitfalls: ['Zelfde regel: alleen op materiaal dat van jou is of binnen scope valt.', 'De `*2john`-hulpjes (zip2john, ssh2john) zijn vaak de helft van het werk.'],
      defender: 'Offline, dus onzichtbaar voor de verdediger. De les ligt bij het wachtwoordbeleid.',
      rooms: ['wachtwoorden-kraken', 'crack-the-hash'], hqtool: 'hashcrack',
      doc: 'https://www.openwall.com/john/doc/',
      keywords: ['hash', 'kraken', 'wachtwoord', 'cpu', 'zip2john'] }),
    T({ id: 'hashid', name: 'hashid / name-that-hash', cat: 'wachtwoorden', target: false,
      what: 'Raadt om welk hashtype het gaat op basis van de vorm. Een kleine maar handige eerste stap voor je hashcat of John instelt.',
      license: 'Open source (gratis)',
      install: { apt: 'pip install hashid name-that-hash', brew: 'pip install hashid', win: 'pip install hashid' },
      cmds: [
        ['hashid \'<hash>\'', 'Toon de mogelijke hashtypen van één hash.'],
        ['hashid -m \'<hash>\'', 'Met het bijbehorende hashcat-modusnummer erbij.'],
        ['nth --text \'<hash>\'', 'name-that-hash met een nettere, gesorteerde uitslag.'],
      ],
      pitfalls: ['Veel hashes van gelijke lengte zien er hetzelfde uit; het blijft een gok.', 'Context (waar kwam de hash vandaan) zegt vaak meer dan de vorm.'],
      defender: 'Niet van toepassing: puur lokaal.',
      rooms: ['crack-the-hash', 'wachtwoorden-kraken'], hqtool: 'hashid',
      doc: 'https://github.com/HashPals/Name-That-Hash',
      keywords: ['hash', 'herkennen', 'type'] }),
    T({ id: 'cewl', name: 'CeWL', cat: 'wachtwoorden', target: true,
      what: 'Bouwt een woordenlijst op maat door een website van het doel te spideren en de woorden eruit te halen. Zulke lijsten kraken bedrijfswachtwoorden vaak beter dan standaardlijsten.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install cewl', brew: 'Via Ruby', win: 'Via WSL of Ruby' },
      cmds: [
        ['cewl https://www.example.com -w woorden.txt', 'Spider de site en schrijf de gevonden woorden weg.'],
        ['cewl https://www.example.com -d 2 -m 6', 'Twee niveaus diep, alleen woorden van minstens 6 tekens.'],
        ['cewl https://www.example.com --with-numbers', 'Ook woorden met cijfers meenemen.'],
      ],
      pitfalls: ['Spideren raakt het doel; alleen binnen scope.', 'Begrens de diepte, anders loop je de hele site af.'],
      defender: 'Een reeks paginabezoeken vanaf één bron, zichtbaar in de webserverlogs.',
      rooms: ['wachtwoorden-kraken'], hqtool: 'wordlist',
      doc: 'https://github.com/digininja/CeWL',
      keywords: ['woordenlijst', 'spider', 'wachtwoord'] }),

    // ---------------- Active Directory en Windows ----------------
    T({ id: 'bloodhound', name: 'BloodHound CE', cat: 'ad', target: true,
      what: 'Tekent Active Directory als een graaf: wie heeft rechten op wie. Zo zie je in één oogopslag welke ketens van een gewoon account naar domeinbeheer leiden — om ze te dichten.',
      license: 'Open source (gratis; Community Edition)',
      install: { apt: 'Via Docker Compose (zie de docs)', brew: 'Via Docker', win: 'Via Docker Desktop' },
      cmds: [
        ['Importeer de verzamelde gegevens', 'Laad de data van een collector in; BloodHound bouwt de graaf.'],
        ['Zoekpad: "Shortest paths to Domain Admins"', 'Toon de kortste ketens naar domeinbeheer.'],
        ['Markeer een account als "Owned"', 'Reken vanaf een account dat je al hebt.'],
        ['Analyse-tabblad', 'Kant-en-klare vragen over gevaarlijke rechten en configuraties.'],
      ],
      pitfalls: ['De verzameling van de gegevens raakt het domein; dat deel is actief en hoort binnen scope.', 'De grafische analyse zelf is passief: je werkt met al verzamelde data.', 'Voor de verdediger is BloodHound juist nuttig om dezelfde paden te vinden en te dichten.'],
      defender: 'De collector doet veel LDAP- en SMB-bevragingen in korte tijd; dat valt op bij AD-monitoring en tools als de Microsoft Defender for Identity.',
      rooms: ['eh-windows-ad-aanval', 'range-active-directory', 'active-directory-verdedigen'], hqtool: 'attackpath',
      doc: 'https://bloodhound.readthedocs.io/',
      keywords: ['active directory', 'graaf', 'aanvalspad', 'rechten'] }),
    T({ id: 'pingcastle', name: 'PingCastle', cat: 'ad', target: true,
      what: 'Scoort de gezondheid en veiligheid van een Active Directory en levert een helder rapport met risico\'s en verbeterpunten. Veel gebruikt door verdedigers en bij audits.',
      license: 'Freemium (gratis basisversie; betaald voor organisaties)',
      install: { apt: 'Niet beschikbaar (Windows)', brew: 'Niet beschikbaar', win: 'Download van pingcastle.com' },
      cmds: [
        ['PingCastle --healthcheck', 'Voer de gezondheidscheck uit op het domein waarvoor je bevoegd bent.'],
        ['Open het HTML-rapport', 'Lees de score en de aanbevelingen per risicocategorie.'],
        ['PingCastle --scanner', 'Gerichte scans (bijv. op bepaalde zwakke configuraties).'],
      ],
      pitfalls: ['Draai het alleen op een domein dat je mag auditen.', 'Het is een momentopname; herhaal na verbeteringen.'],
      defender: 'PingCastle is grotendeels een verdedigingstool: gebruik het zelf om je AD te beoordelen en te verbeteren.',
      rooms: ['active-directory-verdedigen', 'eh-windows-ad-aanval'], hqtool: null,
      doc: 'https://www.pingcastle.com/documentation/',
      keywords: ['active directory', 'audit', 'rapport', 'score'] }),
    T({ id: 'sysinternals', name: 'Sysinternals Suite', cat: 'ad', target: false,
      what: 'Een verzameling diepgaande Windows-hulpmiddelen van Microsoft: processen, autostarts, handles en netwerkverbindingen bekijken. Onmisbaar voor analyse en incident response op Windows.',
      license: 'Gratis (Microsoft)',
      install: { apt: 'Niet beschikbaar', brew: 'Niet beschikbaar', win: 'winget install Microsoft.Sysinternals of download van de site' },
      cmds: [
        ['procexp', 'Process Explorer: een veel rijkere taakbeheerder met de boom van processen.'],
        ['autoruns', 'Alles wat automatisch start — waar malware zich graag nestelt.'],
        ['tcpview', 'Welke processen hebben welke netwerkverbindingen.'],
        ['procmon', 'Process Monitor: elke bestand-, register- en netwerkactie live volgen.'],
        ['sigcheck -a bestand.exe', 'Handtekening en details van een bestand controleren.'],
      ],
      pitfalls: ['Procmon geeft enorm veel data; filter meteen op proces of pad.', 'Draai verdachte binaries alleen in een VM.'],
      defender: 'Dit zijn verdedigings- en analysetools; je gebruikt ze om juist aanvallers te vinden.',
      rooms: ['windows-artefacten', 'incident-response'], hqtool: null,
      doc: 'https://learn.microsoft.com/sysinternals/',
      keywords: ['windows', 'processen', 'autoruns', 'analyse'] }),
    T({ id: 'netexec', name: 'NetExec (nxc)', cat: 'ad', target: true, ref: true,
      what: 'De opvolger van CrackMapExec: een zwitsers zakmes om op grote schaal met Windows- en AD-diensten (SMB, WinRM, LDAP) te praten. Een krachtig aanvals- en post-exploitatiehulpmiddel.',
      license: 'Open source (gratis)',
      why: 'Pentesters kennen het omdat het in één commando een heel netwerk aan Windows-hosts kan bevragen op geldige inloggegevens, shares en configuraties. Juist daarom nemen we hier geen commando\'s of aanvalsflags op: dit is actief misbruik van toegang en valt buiten de leerdoelen van deze naslag.',
      defender: 'Veel inlogpogingen (geslaagd en mislukt) over SMB/WinRM naar veel hosts in korte tijd. Zichtbaar als event 4625/4624-pieken en in EDR. Verdediging: sterke, unieke wachtwoorden, SMB-signing, netwerksegmentatie, LAPS, en monitoring op lateraal verkeer.',
      rooms: ['active-directory-verdedigen', 'eh-windows-ad-aanval'], hqtool: null,
      doc: 'https://www.netexec.wiki/',
      keywords: ['active directory', 'smb', 'lateraal', 'naslag'] }),
    T({ id: 'impacket', name: 'Impacket', cat: 'ad', target: true, ref: true,
      what: 'Een verzameling Python-scripts en -bibliotheken die Windows-netwerkprotocollen (SMB, Kerberos, MS-RPC) nabouwen. De bouwstenen onder veel AD-aanvalstooling.',
      license: 'Open source (gratis)',
      why: 'Pentesters kennen Impacket omdat de scripts (voor bijvoorbeeld Kerberoasting, pass-the-hash en remote uitvoering) de standaard zijn voor AD-werk. We tonen hier geen commando\'s: de meeste scripts voeren actief rechtenmisbruik uit en horen alleen thuis in een opdracht met scope, op een oefenrange of in je eigen lab.',
      defender: 'Afwijkend Kerberos-verkeer (RC4-tickets, veel service-tickets ineens), remote uitvoering via services/WMI, en pass-the-hash-patronen. Verdediging: AES afdwingen, gMSA voor serviceaccounts, Defender for Identity, en loggen op 4769/4648.',
      rooms: ['eh-windows-ad-aanval', 'range-active-directory', 'active-directory-verdedigen'], hqtool: null,
      doc: 'https://github.com/fortra/impacket',
      keywords: ['active directory', 'kerberos', 'smb', 'naslag'] }),

    // ---------------- Linux-enumeratie ----------------
    T({ id: 'linpeas', name: 'LinPEAS / WinPEAS', cat: 'linux', target: false,
      what: 'Een script dat een systeem waarop je al toegang hebt afzoekt op mogelijkheden om rechten te verhogen: zwakke rechten, SUID-bestanden, gevoelige bestanden, geplande taken. LinPEAS voor Linux, WinPEAS voor Windows.',
      license: 'Open source (gratis)',
      install: { apt: 'git clone https://github.com/peass-ng/PEASS-ng', brew: 'git clone https://github.com/peass-ng/PEASS-ng', win: 'Download winpeas van de releases' },
      cmds: [
        ['./linpeas.sh', 'Draai de volledige enumeratie op een machine waarop je bevoegd bent (je lab, een oefenrange).'],
        ['./linpeas.sh -a | tee linpeas.txt', 'Alles, en bewaar de uitvoer om rustig te lezen.'],
        ['./linpeas.sh -o SysI,Devs', 'Alleen bepaalde categorieën om de ruis te beperken.'],
      ],
      pitfalls: ['Draai het alleen op systemen die van jou zijn of binnen scope vallen.', 'De uitvoer is lang; de rode/gele markeringen wijzen de interessante punten aan.'],
      defender: 'Veel lees- en uitvoeropdrachten in korte tijd (het leest honderden bestanden en draait tientallen commando\'s). EDR op Linux kan dit patroon herkennen.',
      rooms: ['eh-linux-privesc'], hqtool: null,
      doc: 'https://github.com/peass-ng/PEASS-ng',
      keywords: ['privesc', 'enumeratie', 'linux', 'windows', 'suid'] }),
    T({ id: 'pspy', name: 'pspy', cat: 'linux', target: false,
      what: 'Laat lopende processen en geplande taken zien zonder root-rechten. Zo betrap je een cronjob of script dat af en toe draait — vaak de sleutel tot rechtenverhoging.',
      license: 'Open source (gratis)',
      install: { apt: 'Download pspy van github.com/DominicBreuker/pspy/releases', brew: 'Download van de releases', win: 'Niet van toepassing (Linux)' },
      cmds: [
        ['./pspy64', 'Volg live alle processen en commando\'s die starten.'],
        ['./pspy64 -pf -i 1000', 'Ook bestandsgebeurtenissen, elke seconde ververst.'],
      ],
      pitfalls: ['Alleen op systemen binnen scope of in je lab.', 'Je moet even wachten tot een periodieke taak langskomt.'],
      defender: 'pspy luistert passief mee; het valt nauwelijks op. De les: draai geen geheimen in cronjobs die iedereen kan lezen.',
      rooms: ['eh-linux-privesc'], hqtool: null,
      doc: 'https://github.com/DominicBreuker/pspy',
      keywords: ['processen', 'cron', 'privesc', 'linux'] }),
    T({ id: 'gtfobins', name: 'GTFOBins / LOLBAS', cat: 'linux', target: false,
      what: 'Naslagwerken (websites) die laten zien hoe gewone programma\'s misbruikt kunnen worden om rechten te verhogen of te ontsnappen. GTFOBins voor Unix, LOLBAS voor Windows. Je gebruikt ze om te begrijpen én te verdedigen.',
      license: 'Open source (gratis, naslag op het web)',
      install: { apt: 'In de browser: gtfobins.github.io', brew: 'In de browser', win: 'In de browser: lolbas-project.github.io' },
      cmds: [
        ['Zoek een binary op, bijv. "vim"', 'Zie of en hoe een programma misbruikt kan worden (shell, SUID, read).'],
        ['Filter op "SUID" of "Sudo"', 'Vind binaries die in jouw situatie een weg omhoog geven.'],
        ['LOLBAS: zoek "certutil"', 'Hetzelfde voor ingebouwde Windows-programma\'s.'],
      ],
      pitfalls: ['Het is een naslag, geen tool die je draait; pas het alleen toe op systemen binnen scope.', 'Voor de verdediger: dezelfde lijst zegt welke binaries je moet beperken of monitoren.'],
      defender: 'Misbruik van een bekende "living off the land"-binary valt op als die binary iets ongewoons doet (een shell openen, netwerkverkeer maken). Daar bouw je detectie op.',
      rooms: ['eh-linux-privesc', 'eh-windows-ad-aanval'], hqtool: null,
      doc: 'https://gtfobins.github.io/',
      keywords: ['privesc', 'suid', 'lolbas', 'naslag'] }),

    // ---------------- Cloud ----------------
    T({ id: 'scoutsuite', name: 'ScoutSuite', cat: 'cloud', target: true,
      what: 'Beoordeelt de beveiliging van een cloudomgeving (AWS, Azure, GCP) en maakt een overzichtelijk HTML-rapport met risico\'s. Gebruik het op een omgeving waarvoor je bevoegd bent.',
      license: 'Open source (gratis)',
      install: { apt: 'pip install scoutsuite', brew: 'pip install scoutsuite', win: 'pip install scoutsuite' },
      cmds: [
        ['scout aws', 'Beoordeel een AWS-account met je eigen leesrechten.'],
        ['scout azure --cli', 'Azure beoordelen via je ingelogde Azure CLI.'],
        ['scout gcp --user-account', 'GCP beoordelen met je gebruikersaccount.'],
      ],
      pitfalls: ['Gebruik een read-only rol; je hoeft niets te wijzigen om te beoordelen.', 'Alleen op omgevingen waarvoor je toestemming hebt.'],
      defender: 'Veel API-aanroepen om de configuratie uit te lezen; zichtbaar in de cloud-auditlogs (CloudTrail, Azure Activity Log).',
      rooms: ['eh-cloud-pentest', 'range-cloud-lek', 'cloudbeveiliging'], hqtool: null,
      doc: 'https://github.com/nccgroup/ScoutSuite',
      keywords: ['cloud', 'aws', 'azure', 'gcp', 'audit'] }),
    T({ id: 'prowler', name: 'Prowler', cat: 'cloud', target: true,
      what: 'Toetst een cloudomgeving tegen honderden controles en bekende benchmarks (zoals CIS). Sterk voor compliance en om aan een klant te laten zien waar het goed en fout staat.',
      license: 'Open source (gratis)',
      install: { apt: 'pip install prowler', brew: 'brew install prowler', win: 'pip install prowler' },
      cmds: [
        ['prowler aws', 'Draai alle AWS-controles met je leesrechten.'],
        ['prowler aws --compliance cis_2.0_aws', 'Toets specifiek tegen de CIS-benchmark.'],
        ['prowler azure --output-formats html', 'Azure beoordelen en een HTML-rapport maken.'],
      ],
      pitfalls: ['Een read-only rol volstaat.', 'De eerste keer zijn er veel bevindingen; sorteer op ernst.'],
      defender: 'Net als ScoutSuite: veel leesaanroepen in de auditlogs. Op zich onschuldig, maar wel een piek.',
      rooms: ['eh-cloud-pentest', 'cloudbeveiliging'], hqtool: null,
      doc: 'https://docs.prowler.com/',
      keywords: ['cloud', 'compliance', 'cis', 'benchmark'] }),
    T({ id: 'steampipe', name: 'Steampipe', cat: 'cloud', target: true,
      what: 'Bevraag je cloud, SaaS en meer alsof het een database is, met gewone SQL. Ideaal om snel een eigen vraag te stellen ("welke buckets staan publiek?") zonder los script.',
      license: 'Open source (gratis)',
      install: { apt: 'Zie steampipe.io/downloads', brew: 'brew install turbot/tap/steampipe', win: 'Download van steampipe.io' },
      cmds: [
        ['steampipe query "select name from aws_s3_bucket"', 'Een directe SQL-vraag aan je AWS-account.'],
        ['select name, bucket_policy_is_public from aws_s3_bucket where bucket_policy_is_public', 'Welke buckets publiek staan.'],
        ['steampipe check all', 'Draai de kant-en-klare controles (mods) tegen je omgeving.'],
      ],
      pitfalls: ['Gebruik leesrechten; je stelt vragen, je verandert niets.', 'Installeer de juiste plugin (aws, azure, gcp) voor je omgeving.'],
      defender: 'Leesaanroepen naar de cloud-API, zichtbaar in de auditlogs.',
      rooms: ['cloudbeveiliging', 'eh-cloud-pentest'], hqtool: null,
      doc: 'https://steampipe.io/docs',
      keywords: ['cloud', 'sql', 'query', 'audit'] }),

    // ---------------- Data en codering ----------------
    T({ id: 'cyberchef', name: 'CyberChef', cat: 'data', target: false,
      what: '"Het zwitserse zakmes voor data": een webtool waarin je bewerkingen aan elkaar rijgt om te coderen, decoderen, versleutelen, ontleden en analyseren. Draait volledig in je browser.',
      license: 'Open source (gratis)',
      install: { apt: 'Online op gchq.github.io/CyberChef, of download de release voor offline gebruik', brew: 'Online of download', win: 'Online of download' },
      cmds: [
        ['From Base64', 'Decodeer een base64-string door de operatie naar het recept te slepen.'],
        ['Magic', 'Laat CyberChef raden welke codering of versleuteling is gebruikt.'],
        ['From Hex → Gunzip', 'Rijg bewerkingen aaneen: eerst hex naar bytes, dan uitpakken.'],
        ['URL Decode', 'Een ge-encodeerde URL weer leesbaar maken.'],
      ],
      pitfalls: ['Gebruik de offline versie voor gevoelige data; plak geen echte geheimen in een online tool.', 'De operatie "Magic" is een hulp, geen bewijs; controleer het resultaat.'],
      defender: 'Niet van toepassing: lokale dataverwerking.',
      rooms: ['hoe-het-web-werkt', 'cryptografie'], hqtool: 'cyberchef',
      doc: 'https://github.com/gchq/CyberChef',
      keywords: ['codering', 'base64', 'hex', 'data', 'decoderen'] }),
    T({ id: 'jq', name: 'jq', cat: 'data', target: false,
      what: 'Een filter voor JSON op de commandoregel. Onmisbaar om de output van API\'s en tools (die vaak JSON is) te doorzoeken, te filteren en netjes te tonen.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install jq', brew: 'brew install jq', win: 'winget install jqlang.jq' },
      cmds: [
        ['cat data.json | jq .', 'Toon JSON netjes ingesprongen en gekleurd.'],
        ['jq ".users[].email" data.json', 'Haal één veld uit elk element van een lijst.'],
        ['jq \'.[] | select(.active==true)\' data.json', 'Filter op een voorwaarde.'],
        ['curl -s https://app.nm.lab/api | jq ".data | length"', 'Combineer met curl en tel de resultaten.'],
      ],
      pitfalls: ['Quoting in de shell is lastig; zet het filter tussen enkele aanhalingstekens.', 'Grote bestanden streamen kan met `--stream`.'],
      defender: 'Niet van toepassing: lokale verwerking.',
      rooms: ['eh-api-security', 'hoe-het-web-werkt'], hqtool: 'cyberchef',
      doc: 'https://jqlang.github.io/jq/manual/',
      keywords: ['json', 'filter', 'api', 'data'] }),

    // ---------------- Mobiel ----------------
    T({ id: 'mobsf', name: 'MobSF', cat: 'mobiel', target: false,
      what: 'Een alles-in-één raamwerk voor mobiele-app-beveiliging: het analyseert een APK of IPA statisch (en dynamisch) en levert een rapport over permissies, geheimen en zwakke punten.',
      license: 'Open source (gratis)',
      install: { apt: 'Via Docker: docker run -p 8000:8000 opensecurity/mobile-security-framework-mobsf', brew: 'Via Docker', win: 'Via Docker Desktop' },
      cmds: [
        ['Upload een APK of IPA', 'MobSF voert de statische analyse uit en toont een rapport.'],
        ['Bekijk "Security Score"', 'Een samenvatting met de belangrijkste bevindingen.'],
        ['Tabblad Secrets', 'Hardcoded sleutels en tokens die in de app zitten.'],
      ],
      pitfalls: ['Analyseer alleen apps die je mag onderzoeken.', 'Dynamische analyse vraagt een emulator of toestel; de statische kant werkt meteen.'],
      defender: 'Niet van toepassing: analyse van een app-bestand.',
      rooms: ['reverse-engineering'], hqtool: null,
      doc: 'https://mobsf.github.io/docs/',
      keywords: ['mobiel', 'apk', 'ipa', 'analyse'] }),
    T({ id: 'frida', name: 'Frida', cat: 'mobiel', target: false, ref: true,
      what: 'Een instrumentatie-raamwerk waarmee je in een draaiende app functies kunt onderscheppen en aanpassen. Veel gebruikt bij mobiele en desktop-app-tests.',
      license: 'Open source (gratis)',
      why: 'Pentesters kennen Frida omdat het live in een app kan haken (bijvoorbeeld om certificaat-pinning of een rootdetectie te omzeilen tijdens een test). We nemen hier geen scripts op: het grijpt actief in een draaiend programma in en hoort thuis in een gerichte test op een app die je mag onderzoeken, in een lab of met toestemming.',
      defender: 'Op een goed beveiligd toestel vallen app-instrumentatie en een draaiende Frida-server op door integriteits- en rootdetectie. Verdediging: certificaat-pinning, rootdetectie en server-side controles die niet op de app vertrouwen.',
      rooms: ['reverse-engineering'], hqtool: null,
      doc: 'https://frida.re/docs/home/',
      keywords: ['mobiel', 'instrumentatie', 'hooking', 'naslag'] }),

    // ---------------- Rapport en notities ----------------
    T({ id: 'obsidian', name: 'Obsidian', cat: 'rapport', target: false,
      what: 'Een notitie-app op basis van gewone Markdown-bestanden, met links tussen notities. Veel pentesters houden er hun methodiek, bevindingen en lab-notities in bij.',
      license: 'Gratis voor persoonlijk gebruik',
      install: { apt: 'Download van obsidian.md', brew: 'brew install --cask obsidian', win: 'winget install Obsidian.Obsidian' },
      cmds: [
        ['Maak een "vault"', 'Een map met je notities; alles blijft lokaal in Markdown.'],
        ['[[Notitie]]', 'Link naar een andere notitie; zo bouw je een kennisnet.'],
        ['Sjablonen', 'Maak een vast sjabloon per host of per bevinding.'],
        ['Graph view', 'Zie hoe je notities samenhangen.'],
      ],
      pitfalls: ['Zet geen klantgegevens in een cloud-sync die niet is afgesproken.', 'Versleutel of bescherm notities met gevoelige bevindingen.'],
      defender: 'Niet van toepassing: je eigen notities.',
      rooms: ['pentest-methodiek-rapportage'], hqtool: null,
      doc: 'https://help.obsidian.md/',
      keywords: ['notities', 'markdown', 'methodiek', 'rapport'] }),
    T({ id: 'cherrytree', name: 'CherryTree', cat: 'rapport', target: false,
      what: 'Een hiërarchische notitie-app waarin je per host of onderwerp een boom met rijke tekst, code en screenshots bijhoudt. Populair tijdens examens als OSCP.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install cherrytree', brew: 'Via de site', win: 'Download van giuspen.com/cherrytree' },
      cmds: [
        ['Maak een knoop per host', 'Structureer je werk per doel in de boom.'],
        ['Codeknoop', 'Plak commando\'s en uitvoer met opmaak.'],
        ['Afbeelding plakken', 'Zet screenshots van bewijs direct in de notitie.'],
      ],
      pitfalls: ['Bewaar het bestand veilig; het bevat je volledige werk.', 'Maak back-ups tijdens een lange sessie.'],
      defender: 'Niet van toepassing: je eigen notities.',
      rooms: ['pentest-methodiek-rapportage'], hqtool: null,
      doc: 'https://www.giuspen.net/cherrytree/',
      keywords: ['notities', 'boom', 'oscp', 'rapport'] }),
    T({ id: 'sysreptor', name: 'SysReptor', cat: 'rapport', target: false,
      what: 'Een platform om pentestrapporten te schrijven: je legt bevindingen vast en genereert er een strak, consistent pdf-rapport uit met je eigen sjabloon.',
      license: 'Open source (gratis zelf te hosten; cloud betaald)',
      install: { apt: 'Via Docker (zie de docs)', brew: 'Via Docker', win: 'Via Docker Desktop' },
      cmds: [
        ['Nieuw project op basis van een sjabloon', 'Begin met een vast rapportontwerp.'],
        ['Voeg findings toe', 'Leg per bevinding de ernst, het bewijs en het advies vast.'],
        ['Render naar pdf', 'Een nette, consistente rapportage uit dezelfde data.'],
      ],
      pitfalls: ['Zelf hosten vraagt wat opzet met Docker.', 'Houd sjablonen en findings-bibliotheek netjes, dan schrijf je sneller.'],
      defender: 'Niet van toepassing: rapportage.',
      rooms: ['pentest-methodiek-rapportage'], hqtool: 'findingwriter',
      doc: 'https://docs.sysreptor.com/',
      keywords: ['rapport', 'pentest', 'findings', 'pdf'] }),
    T({ id: 'dradis', name: 'Dradis', cat: 'rapport', target: false,
      what: 'Een samenwerkingsplatform om de resultaten van een test te verzamelen (ook uit tools als Nmap en Burp) en er gezamenlijk een rapport van te maken.',
      license: 'Open source (Community gratis; Pro betaald)',
      install: { apt: 'Via de installer of Docker', brew: 'Via Docker', win: 'Via Docker' },
      cmds: [
        ['Importeer tooloutput', 'Laad bijvoorbeeld een Nmap- of Burp-export in.'],
        ['Werk findings bij', 'Bundel en bewerk de bevindingen op één plek.'],
        ['Exporteer het rapport', 'Genereer een rapport uit de verzamelde data.'],
      ],
      pitfalls: ['Vooral sterk in teamverband; voor solo is iets lichters vaak genoeg.', 'Houd de import-plugins up-to-date.'],
      defender: 'Niet van toepassing: rapportage.',
      rooms: ['pentest-methodiek-rapportage'], hqtool: 'findingwriter',
      doc: 'https://dradisframework.com/',
      keywords: ['rapport', 'samenwerken', 'findings'] }),
    T({ id: 'flameshot', name: 'Flameshot', cat: 'rapport', target: false,
      what: 'Een screenshot-tool waarmee je direct pijlen, kaders en tekst op een opname zet. Perfect om bewijs voor een rapport helder te markeren.',
      license: 'Open source (gratis)',
      install: { apt: 'sudo apt install flameshot', brew: 'brew install --cask flameshot', win: 'winget install Flameshot.Flameshot' },
      cmds: [
        ['flameshot gui', 'Maak een opname en teken er meteen op.'],
        ['Kader en pijl', 'Markeer precies waar de bevinding zit.'],
        ['Kopieer naar klembord', 'Plak het bewijs direct in je rapport of notitie.'],
      ],
      pitfalls: ['Blur gevoelige gegevens (tokens, namen) voor je een screenshot deelt.', 'Let op wat er nog meer op je scherm staat.'],
      defender: 'Niet van toepassing: je eigen werk.',
      rooms: ['pentest-methodiek-rapportage'], hqtool: null,
      doc: 'https://flameshot.org/',
      keywords: ['screenshot', 'bewijs', 'rapport', 'markeren'] }),

    // ---------------- Je lab ----------------
    T({ id: 'kali', name: 'Kali / Parrot OS', cat: 'lab', target: false,
      what: 'Linux-distributies waarin de meeste van deze tools al klaarstaan. Je draait ze in een virtuele machine als je werkbank, apart van je gewone systeem.',
      license: 'Open source (gratis)',
      install: { apt: 'Download het ISO/VM-image van kali.org of parrotsec.org', brew: 'Download het image', win: 'Download het image, of Kali via WSL' },
      cmds: [
        ['Importeer de kant-en-klare VM', 'De snelste start: een vooraf gebouwde VM openen in VirtualBox of VMware.'],
        ['sudo apt update && sudo apt full-upgrade', 'Houd je lab up-to-date.'],
        ['kali-tweaks', 'Kies metapakketten en instellingen (Kali).'],
        ['Maak een snapshot', 'Een terugzetpunt voor je iets uitprobeert.'],
      ],
      pitfalls: ['Draai het als VM, niet als je dagelijkse systeem.', 'Zet het netwerk op host-only als je met kwetsbare doelen oefent.'],
      defender: 'Niet van toepassing: je eigen werkbank.',
      rooms: ['eh-hacklab-methodiek', 'linux-basis'], hqtool: null,
      doc: 'https://www.kali.org/docs/',
      keywords: ['lab', 'distributie', 'vm', 'kali', 'parrot'] }),
    T({ id: 'virtualbox', name: 'VirtualBox / VMware', cat: 'lab', target: false,
      what: 'Virtualisatiesoftware om je aanvalsmachine en je oefendoelen als aparte, geïsoleerde VM\'s te draaien. De basis van een veilig thuislab.',
      license: 'VirtualBox open source (gratis); VMware Workstation gratis voor persoonlijk gebruik',
      install: { apt: 'sudo apt install virtualbox', brew: 'brew install --cask virtualbox', win: 'winget install Oracle.VirtualBox' },
      cmds: [
        ['Nieuw → maak een VM', 'Geef een VM geheugen, schijf en een image.'],
        ['Netwerk: Host-only of Internal', 'Houd kwetsbare doelen weg van je echte netwerk.'],
        ['Snapshot maken', 'Een terugzetpunt voor en na een experiment.'],
        ['Gedeelde map (bewust)', 'Wissel bestanden uit, maar niet met een besmet doel.'],
      ],
      pitfalls: ['Isoleer het labnetwerk; laat malware niet naar je thuisnetwerk.', 'Snapshots groeien; ruim ze op.'],
      defender: 'Niet van toepassing: je eigen lab.',
      rooms: ['eh-hacklab-methodiek'], hqtool: null,
      doc: 'https://www.virtualbox.org/wiki/Documentation',
      keywords: ['lab', 'vm', 'virtualisatie', 'isolatie'] }),
    T({ id: 'docker', name: 'Docker', cat: 'lab', target: false,
      what: 'Draait tools en kwetsbare oefen-apps in lichte, geïsoleerde containers. Sneller dan een hele VM om bijvoorbeeld een kwetsbare webapp of een tool even op te zetten.',
      license: 'Open source / freemium (Docker Engine gratis; Desktop gratis voor klein gebruik)',
      install: { apt: 'sudo apt install docker.io', brew: 'brew install --cask docker', win: 'winget install Docker.DockerDesktop' },
      cmds: [
        ['docker run -d -p 80:80 vulnerables/web-dvwa', 'Zet een kwetsbare oefen-webapp lokaal op om op te oefenen.'],
        ['docker ps', 'Welke containers draaien er nu.'],
        ['docker exec -it <naam> bash', 'Open een shell in een draaiende container.'],
        ['docker rm -f <naam>', 'Ruim een container op als je klaar bent.'],
      ],
      pitfalls: ['Een kwetsbare container is kwetsbaar: bind hem aan localhost, niet aan je hele netwerk.', 'Containers delen de kernel; het is minder isolatie dan een VM.'],
      defender: 'Niet van toepassing: je eigen lab.',
      rooms: ['linux-container-hardening', 'eh-hacklab-methodiek'], hqtool: null,
      doc: 'https://docs.docker.com/',
      keywords: ['lab', 'container', 'oefen-app', 'isolatie'] }),
    T({ id: 'exegol', name: 'Exegol', cat: 'lab', target: false, ref: true,
      what: 'Een kant-en-klare pentestomgeving in Docker: een goed ingerichte container met tooling, als modern alternatief voor een zware Kali-VM.',
      license: 'Open source (gratis)',
      why: 'Pentesters kennen Exegol omdat het een nette, herhaalbare werkomgeving geeft zonder je host te vervuilen. Het bundelt veel offensieve tooling; gebruik die tooling alleen binnen scope en in je lab. We nemen hier geen aanvalscommando\'s op — Exegol is de werkbank, niet de aanval.',
      defender: 'Niet van toepassing: het is je werkomgeving. Wat je ermee doet tegen een doel is wel zichtbaar; zie de betreffende tools.',
      rooms: ['eh-hacklab-methodiek'], hqtool: null,
      doc: 'https://exegol.readthedocs.io/',
      keywords: ['lab', 'docker', 'pentestomgeving', 'naslag'] }),
  ];

  // Tools waarmee je actief aanvalt — alleen naslag, extra toegevoegd buiten de categorieën hierboven.
  TOOLS.push(
    T({ id: 'responder', name: 'Responder', cat: 'ad', target: true, ref: true,
      what: 'Luistert op een netwerk naar bepaalde naamomzettingsverzoeken en beantwoordt ze, om zo inloggegevens op te vangen. Een klassiek hulpmiddel bij interne tests.',
      license: 'Open source (gratis)',
      why: 'Pentesters kennen Responder omdat verouderde protocollen (LLMNR, NBT-NS) op veel netwerken nog aanstaan en zo hashes lekken. We tonen geen commando\'s: het onderschept actief verkeer van anderen en hoort alleen in een opdracht met scope.',
      defender: 'Een host die plotseling naamomzettingsverzoeken beantwoordt, en een piek in NTLM-authenticatiepogingen. Verdediging: LLMNR en NBT-NS uitzetten, SMB-signing afdwingen, en monitoren op onverwachte antwoorden.',
      rooms: ['active-directory-verdedigen', 'eh-windows-ad-aanval'], hqtool: null,
      doc: 'https://github.com/lgandx/Responder',
      keywords: ['llmnr', 'ntlm', 'netwerk', 'naslag'] }),
    T({ id: 'rubeus', name: 'Rubeus', cat: 'ad', target: true, ref: true,
      what: 'Een toolset voor het misbruiken van Kerberos in Active Directory (tickets aanvragen, Kerberoasting, AS-REP). Veel gebruikt in AD-aanvalsketens.',
      license: 'Open source (gratis)',
      why: 'Pentesters kennen Rubeus omdat Kerberos de kern van AD-authenticatie is en zwakke serviceaccounts er kwetsbaar voor zijn. We nemen geen commando\'s op: het voert actief ticketmisbruik uit, alleen passend binnen scope op een range of in je lab.',
      defender: 'Ongebruikelijke Kerberos-ticketaanvragen, veel service-tickets ineens, en RC4 waar AES hoort. Verdediging: sterke wachtwoorden of gMSA voor serviceaccounts, AES afdwingen, en loggen op 4769/4768.',
      rooms: ['eh-windows-ad-aanval', 'range-active-directory', 'active-directory-verdedigen'], hqtool: null,
      doc: 'https://github.com/GhostPack/Rubeus',
      keywords: ['kerberos', 'active directory', 'tickets', 'naslag'] }),
    T({ id: 'mimikatz', name: 'mimikatz', cat: 'ad', target: true, ref: true,
      what: 'De bekendste tool om inloggegevens uit een Windows-systeem te halen (uit het geheugen, tickets, hashes). Het symbool van post-exploitatie op Windows.',
      license: 'Open source (gratis)',
      why: 'Pentesters kennen mimikatz omdat het laat zien waarom wachtwoorden en tickets in het geheugen een risico zijn. We tonen geen commando\'s: het leest actief geheugen van processen uit en hoort alleen in een opdracht met scope of je eigen lab.',
      defender: 'Toegang tot het LSASS-proces en bekende mimikatz-signaturen; EDR en Credential Guard blokkeren of signaleren dit. Verdediging: Credential Guard, LSASS-beveiliging, geen domeinbeheerders die overal inloggen, en EDR.',
      rooms: ['eh-windows-ad-aanval', 'active-directory-verdedigen'], hqtool: null,
      doc: 'https://github.com/gentilkiwi/mimikatz/wiki',
      keywords: ['credentials', 'lsass', 'windows', 'naslag'] }),
    T({ id: 'metasploit', name: 'Metasploit Framework', cat: 'web', target: true, ref: true,
      what: 'Het bekendste exploitatieraamwerk: een grote verzameling exploits, payloads en post-exploitatiemodules in één console.',
      license: 'Open source (gratis; Pro betaald)',
      why: 'Pentesters kennen Metasploit omdat het de standaard is om een bevestigde kwetsbaarheid te demonstreren en post-exploitatie te doen. We nemen geen commando\'s of modules op: het voert echte exploitcode uit tegen een doel en hoort uitsluitend binnen scope, op een range of in je lab. Hoe de aanvalsketen logisch verloopt, oefen je in de dojo-ranges.',
      defender: 'Veel exploitmodules hebben herkenbare payloads en netwerkpatronen; IDS/IPS en EDR pikken standaard-Meterpreter eruit. Verdediging: patchen, segmentatie, EDR, en loggen op verdachte processen en verbindingen.',
      rooms: ['eh-webapp-pentest', 'range-eerste-inbraak'], hqtool: null,
      doc: 'https://docs.metasploit.com/',
      keywords: ['exploit', 'framework', 'payload', 'naslag'] }),
    T({ id: 'sqlmap', name: 'sqlmap', cat: 'web', target: true, ref: true,
      what: 'Automatiseert het vinden en uitbuiten van SQL-injectie: het detecteert het lek en kan de database uitlezen. Krachtig en volledig geautomatiseerd.',
      license: 'Open source (gratis)',
      why: 'Pentesters kennen sqlmap omdat SQL-injectie nog steeds voorkomt en de tool het hele traject automatiseert. We tonen geen commando\'s: het voert actief injectie-aanvallen uit en kan data wijzigen; het hoort alleen binnen scope. Hoe SQL-injectie werkt leer je met de hand in de dojo.',
      defender: 'Veel afwijkende parameterwaarden met SQL-tekens en tijdsvertragingen; een WAF en query-logging pikken dit op. Verdediging: geparametriseerde queries, invoervalidatie, minimale databaserechten, en een WAF.',
      rooms: ['webhacking-sqli', 'owasp-top-10'], hqtool: null,
      doc: 'https://github.com/sqlmapproject/sqlmap/wiki',
      keywords: ['sql-injectie', 'database', 'web', 'naslag'] }),
    T({ id: 'hydra', name: 'Hydra', cat: 'wachtwoorden', target: true, ref: true,
      what: 'Een online wachtwoordkraker die inlogpogingen doet tegen diensten (SSH, FTP, HTTP-formulieren). Anders dan hashcat/John werkt het live tegen een dienst.',
      license: 'Open source (gratis)',
      why: 'Pentesters kennen Hydra omdat zwakke of standaardwachtwoorden op diensten een veelvoorkomende ingang zijn. We nemen geen commando\'s op: het stuurt actief inlogpogingen naar een doel (online brute-force) en hoort alleen binnen scope. Het kan accounts op slot zetten en diensten belasten.',
      defender: 'Veel mislukte inlogpogingen in korte tijd op één dienst — het duidelijkste brute-force-patroon in de logs. Verdediging: accountvergrendeling of vertraging, MFA, fail2ban, en monitoring op mislukte logins.',
      rooms: ['wachtwoorden-kraken', 'eh-dienst-enumeratie'], hqtool: null,
      doc: 'https://github.com/vanhauser-thc/thc-hydra',
      keywords: ['brute-force', 'online', 'wachtwoord', 'naslag'] }),
  );

  // ====================================================================
  //  Werkwijzen (stappenplannen)
  // ====================================================================
  const WORKFLOWS = [
    { id: 'onbekend-bestand', name: 'Een onbekend bestand onderzoeken', fase: 'Analyse',
      intro: 'Je kreeg een bestand en weet niet wat het is. Werk van buiten naar binnen, en voer niets uit tot je weet wat het doet.',
      steps: [
        ['file {bestand}', 'Bepaal eerst wat het werkelijk is, ongeacht de extensie.', 'file'],
        ['exiftool -a -G1 -s {bestand}', 'Lees de metadata: maker, software, tijden, verborgen gegevens.', 'exiftool'],
        ['strings -n 8 {bestand} | less', 'Zoek leesbare tekst: URL\'s, paden, foutmeldingen, sleutels.', 'strings'],
        ['binwalk {bestand}', 'Zit er iets in verstopt? Pak ingebedde bestanden uit (in een aparte map).', 'binwalk'],
        ['xxd {bestand} | head', 'Bekijk de ruwe bytes en de magic bytes als iets niet klopt.', 'xxd'],
        ['yara regels.yar {bestand}', 'Toets tegen bekende patronen als je malware vermoedt.', 'yara'],
      ],
      note: 'Open alles in een aparte map en voer verdachte bestanden alleen uit in een geïsoleerde VM.' },
    { id: 'foto-osint', name: 'Een foto onderzoeken voor OSINT', fase: 'Verkenning',
      intro: 'Een foto kan meer prijsgeven dan je denkt: waar en wanneer hij is gemaakt, met welk toestel, en soms een niet-bijgesneden origineel.',
      steps: [
        ['exiftool -time:all -gps:all -a -G1 -s {bestand}', 'Lees GPS en alle tijdstempels; die plaatsen de foto in tijd en ruimte.', 'exiftool'],
        ['exiftool -b -ThumbnailImage {bestand} > thumb.jpg', 'Haal de ingebedde thumbnail eruit: soms toont die het beeld vóór het bijsnijden.', 'exiftool'],
        ['Reverse image search', 'Zoek de afbeelding terug op het web om bron en context te vinden (buiten de dojo).', null],
        ['exiftool -Software -Make -Model {bestand}', 'Toestel en software kunnen een persoon of werkplek verraden.', 'exiftool'],
      ],
      note: 'Valkuil: WhatsApp, Instagram en de meeste sociale platforms strippen de metadata bij uploaden. Een "schone" foto daarvandaan bewijst niets over het origineel.' },
    { id: 'documenten-opschonen', name: 'Je eigen documenten opschonen vóór publicatie', fase: 'Analyse',
      intro: 'Voor je een foto of document publiceert, haal je de metadata eruit. Zo lek je geen locaties, interne namen of software. Werk altijd op een kopie.',
      steps: [
        ['exiftool -a -G1 -s {bestand}', 'Kijk eerst wat erin staat voor je iets wist.', 'exiftool'],
        ['cp {bestand} publiek.jpg', 'Maak een kopie; het origineel laat je ongemoeid.', null],
        ['exiftool -all= publiek.jpg', 'Wis alle metadata op de kopie.', 'exiftool'],
        ['exiftool -a -G1 -s publiek.jpg', 'Controleer dat de kopie nu schoon is.', 'exiftool'],
      ],
      note: 'Vergeet pdf\'s en Office-documenten niet: ook die bevatten auteur, software en soms wijzigingsgeschiedenis.' },
    { id: 'webapp-verkennen', name: 'Een webapp verkennen binnen scope', fase: 'Toegang',
      intro: 'Een eerste, gestructureerde verkenning van een webapplicatie die binnen je opdracht valt. ' + ROE,
      steps: [
        ['whatweb https://app.nm.lab', 'Herken de technologie: server, CMS, frameworks.', 'whatweb'],
        ['httpx -u https://app.nm.lab -title -tech-detect', 'Bevestig dat de app leeft en zie status en techniek.', 'httpx'],
        ['Burp: Proxy + Site map', 'Browse door de app met Burp ertussen en bouw een kaart van het aanvalsoppervlak.', 'burp'],
        ['ffuf -u https://app.nm.lab/FUZZ -w lijst.txt -mc 200,301', 'Zoek verborgen mappen en bestanden.', 'ffuf'],
        ['nuclei -u https://app.nm.lab -severity high,critical', 'Tik bekende kwetsbaarheden af; valideer elke treffer met de hand.', 'nuclei'],
      ],
      note: 'Blijf binnen scope, begrens je tempo, en bewaar van elke bevinding een screenshot met tijdstempel voor je rapport.' },
    { id: 'pcap-analyse', name: 'Een pcap analyseren', fase: 'Analyse',
      intro: 'Je hebt een opname van netwerkverkeer en wil weten wat er gebeurde: wie praatte met wie, en ging er iets de deur uit?',
      steps: [
        ['zeek -r opname.pcap', 'Maak overzichtelijke logs per protocol (conn, dns, http, tls).', 'zeek'],
        ['tshark -r opname.pcap -q -z conv,tcp', 'Zie de TCP-conversaties: wie praat met wie, en hoeveel.', 'tshark'],
        ['Wireshark: Follow TCP Stream', 'Lees een verdachte verbinding als één geheel uit.', 'wireshark'],
        ['NetworkMiner: tabblad Files', 'Haal bestanden en eventuele inloggegevens uit het verkeer.', 'networkminer'],
      ],
      note: 'Versleuteld verkeer (TLS) geeft geen inhoud prijs; dan kijk je naar metadata: wie, wanneer, hoeveel, welke certificaten.' },
    { id: 'binary-bekijken', name: 'Een binary eerst bekijken voor je hem draait', fase: 'Analyse',
      intro: 'Nooit een onbekende binary zomaar uitvoeren. Kijk er eerst statisch naar en draai pas later, in een VM.',
      steps: [
        ['file ./programma', 'Welk type binary, voor welk platform?', 'file'],
        ['strings -n 8 ./programma', 'Leesbare tekst: URL\'s, commando\'s, foutmeldingen.', 'strings'],
        ['xxd ./programma | head', 'Bekijk de header en magic bytes.', 'xxd'],
        ['Ghidra: importeer en decompileer', 'Zet de code om naar leesbare pseudocode en begrijp de functies.', 'ghidra'],
        ['gdb ./programma (in een VM)', 'Pas als je weet wat het doet: dynamisch volgen, geïsoleerd.', 'gdb'],
      ],
      note: 'Draai dynamische analyse alleen in een VM zonder netwerk naar je echte systemen.' },
    { id: 'hash-herkennen', name: 'Een hash herkennen en in je lab kraken', fase: 'Toegang',
      intro: 'Je vond een hash (uit je eigen systeem of een oefenplatform) en wil laten zien hoe snel een zwak wachtwoord valt. Alleen op materiaal dat van jou is of binnen scope valt.',
      steps: [
        ['hashid -m \'<hash>\'', 'Raad het hashtype en krijg het hashcat-modusnummer.', 'hashid'],
        ['hashcat --identify hashes.txt', 'Laat ook hashcat het type bevestigen.', 'hashcat'],
        ['hashcat -m <modus> -a 0 hashes.txt rockyou.txt', 'Kraak met een woordenlijst in je eigen lab.', 'hashcat'],
        ['john --wordlist=rockyou.txt hashes.txt', 'Of met John, sterk voor exotische formaten.', 'john'],
      ],
      note: 'Kraken gebeurt offline; de les is defensief: lange wachtwoorden en trage hashes (bcrypt, argon2) maken dit onbetaalbaar.' },
    { id: 'lab-opzetten', name: 'Je lab opzetten', fase: 'Lab',
      intro: 'Een veilig thuislab is de plek waar je alles mag proberen. Houd het gescheiden van je echte netwerk.',
      steps: [
        ['VirtualBox installeren', 'De virtualisatielaag voor je machines.', 'virtualbox'],
        ['Kali of Parrot als VM', 'Je werkbank met de tooling al klaar.', 'kali'],
        ['Netwerk op Host-only of Internal', 'Houd kwetsbare doelen weg van internet en je thuisnetwerk.', 'virtualbox'],
        ['Docker voor kwetsbare oefen-apps', 'Zet snel een kwetsbare webapp lokaal op om op te oefenen.', 'docker'],
        ['Snapshots maken', 'Terugzetpunten voor en na elk experiment.', 'virtualbox'],
      ],
      note: 'Oefen aanvalstechnieken alleen op je eigen lab of een legaal oefenplatform (Hack The Box, TryHackMe, Proving Grounds).' },
  ];

  // ====================================================================
  //  Helpers voor rendering
  // ====================================================================
  const byId = (id) => TOOLS.find((t) => t.id === id);
  const roomExists = (id) => { try { return A().rooms().some((r) => r.id === id); } catch (e) { return false; } };
  const toolExists = (type) => { try { return !!(CS.labs && CS.labs[type]); } catch (e) { return false; } };

  // `code` in een tekst als <code> tonen, de rest als gewone tekst (nooit als HTML).
  const codeSpans = (str) => String(str).split('`').map((part, i) => (i % 2 ? el('code', { class: 'hq-ars-inline', text: part }) : document.createTextNode(part)));
  function copyBtn(text, label) {
    const b = el('button', { class: 'btn small hq-ars-copy', type: 'button', text: label || 'Kopieer' });
    b.addEventListener('click', () => { CS.copyText(fill(text), b); });
    return b;
  }

  function toolHaystack(t) {
    return [t.name, t.id, CAT_NAME[t.cat], t.what, (t.keywords || []).join(' '),
      (t.cmds || []).map((c) => c[0] + ' ' + c[1]).join(' '), t.why || '', t.defender || ''].join(' ').toLowerCase();
  }

  // ====================================================================
  //  Overzicht
  // ====================================================================
  function renderOverview(wrap) {
    wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ', '#/hq'], ['Arsenaal']]));
    wrap.append(A().pageHead('tools', 'Het Arsenaal', TOOLS.length + ' echte tools van het vak, met hoe je ze het beste gebruikt: waarvoor, installeren, de belangrijkste commando\'s, valkuilen, wat de verdediger ziet, en waar je ermee oefent. Plus ' + WORKFLOWS.length + ' werkwijzen en je eigen kit.'));

    // Ethiek-callout
    wrap.append(el('div', { class: 'callout warn hq-ars-ethics' }, [el('p', {}, [
      el('strong', { text: 'De grens. ' }),
      el('span', { text: 'De commando\'s hier zijn voor verkenning, analyse, forensie, reverse engineering van je eigen of oefenmateriaal, hashes kraken in je eigen lab, en verdediging. Tools waarmee je actief aanvalt staan als naslag, zonder commando\'s. Alles wat een doelwit raakt: alleen met schriftelijke toestemming en binnen scope (art. 138ab Sr). De demo-doelen (10.10.20.0/24, *.nm.lab, example.com) zijn fictief.' })])]));

    // Besturing: zoek, doel/bestand, filters, kit-script
    const v = getVars();
    const search = el('input', { type: 'text', class: 'hq-ars-search', id: 'arsSearch', placeholder: 'Zoek op naam, categorie, trefwoord of commando…', 'aria-label': 'Zoek in het arsenaal', autocomplete: 'off' });
    const doelIn = el('input', { type: 'text', class: 'hq-ars-var', value: v.doel, 'aria-label': 'Doel', placeholder: 'doel' });
    const bestIn = el('input', { type: 'text', class: 'hq-ars-var', value: v.bestand, 'aria-label': 'Bestand', placeholder: 'bestand' });
    const onVar = () => { setVars(doelIn.value || '10.10.20.5', bestIn.value || 'bewijs.jpg'); apply(); };
    doelIn.addEventListener('input', onVar); bestIn.addEventListener('input', onVar);

    const ctrl = el('div', { class: 'hq-ars-ctrl' }, [
      el('div', { class: 'hq-ars-searchwrap' }, [CS.icon('search', 16), search]),
      el('label', { class: 'hq-ars-field' }, [el('span', { text: 'Doel ' }), doelIn]),
      el('label', { class: 'hq-ars-field' }, [el('span', { text: 'Bestand ' }), bestIn]),
    ]);
    wrap.append(ctrl);

    // Filterchips: categorie + fase + mijn kit
    let activeCat = 'alles', activeFase = 'alles', onlyKit = false;
    const catRow = el('div', { class: 'chip-row hq-ars-filters' });
    const faseRow = el('div', { class: 'chip-row hq-ars-filters' });
    const mkChip = (label, on, onClick) => { const c = el('button', { class: 'chip' + (on ? ' on' : ''), type: 'button', text: label }); c.addEventListener('click', onClick); return c; };

    const kitChip = el('button', { class: 'chip hq-ars-kitchip', type: 'button' }, [CS.icon('flag', 14), el('span', { text: 'Alleen mijn kit' })]);
    kitChip.addEventListener('click', () => { onlyKit = !onlyKit; kitChip.classList.toggle('on', onlyKit); apply(); });

    function buildFilters() {
      catRow.innerHTML = ''; faseRow.innerHTML = '';
      catRow.append(el('span', { class: 'hq-ars-flabel', text: 'Categorie' }));
      catRow.append(mkChip('Alles', activeCat === 'alles', () => { activeCat = 'alles'; apply(); buildFilters(); }));
      CATS.forEach(([id, name]) => { if (TOOLS.some((t) => t.cat === id)) catRow.append(mkChip(name, activeCat === id, () => { activeCat = id; apply(); buildFilters(); })); });
      faseRow.append(el('span', { class: 'hq-ars-flabel', text: 'Fase' }));
      faseRow.append(mkChip('Alles', activeFase === 'alles', () => { activeFase = 'alles'; apply(); buildFilters(); }));
      FASES.forEach((f) => faseRow.append(mkChip(f, activeFase === f, () => { activeFase = f; apply(); buildFilters(); })));
      faseRow.append(kitChip);
    }
    buildFilters();
    wrap.append(catRow, faseRow);

    // Werkwijzen-blok
    const wfSec = el('section', { class: 'hq-ars-wfsec' }, [
      el('h2', { class: 'hq-ars-h2', text: 'Werkwijzen' }),
      el('p', { class: 'found-note', text: 'Stappenplannen die tools combineren. Elke stap zegt waarom.' }),
      el('div', { class: 'practice-grid hq-ars-wfgrid' }, WORKFLOWS.map((w) => el('a', { class: 'tile hq-ars-wftile', href: '#/hq/arsenaal/werkwijze/' + w.id }, [
        CS.icon('paths', 20), el('div', {}, [el('h3', { text: w.name }), el('p', { text: w.intro.length > 90 ? w.intro.slice(0, 88) + '…' : w.intro })]),
      ]))),
    ]);
    wrap.append(wfSec);

    // Tools-container
    const results = el('div', { class: 'hq-ars-results' });
    const countLine = el('p', { class: 'found-note hq-ars-count' });
    wrap.append(el('h2', { class: 'hq-ars-h2', text: 'Tools' }), countLine, results);

    function card(t) {
      const inKit = getKit().includes(t.id);
      const star = el('button', { class: 'hq-ars-star' + (inKit ? ' on' : ''), type: 'button', 'aria-pressed': inKit ? 'true' : 'false', title: inKit ? 'In je kit' : 'Toevoegen aan je kit', 'aria-label': (inKit ? 'Haal ' : 'Voeg ') + t.name + (inKit ? ' uit je kit' : ' toe aan je kit') }, [CS.icon('flag', 16)]);
      star.addEventListener('click', (e) => { e.preventDefault(); toggleKit(t.id); const now = getKit().includes(t.id); star.classList.toggle('on', now); star.setAttribute('aria-pressed', now ? 'true' : 'false'); if (onlyKit) apply(); });
      const tags = [el('span', { class: 'hq-ars-tag', text: CAT_NAME[t.cat] })];
      if (t.ref) tags.push(el('span', { class: 'hq-ars-tag ref', text: 'Naslag' }));
      if (t.deep) tags.push(el('span', { class: 'hq-ars-tag deep', text: 'Uitgelicht' }));
      return el('a', { class: 'hq-ars-tcard', href: '#/hq/arsenaal/' + t.id }, [
        el('div', { class: 'hq-ars-tcard-head' }, [el('h3', { text: t.name }), star]),
        el('div', { class: 'hq-ars-tags' }, tags),
        el('p', { text: t.what.length > 150 ? t.what.slice(0, 148) + '…' : t.what }),
        el('span', { class: 'hq-ars-tcard-go', text: t.ref ? 'Naslag bekijken →' : 'Bekijk en kopieer →' }),
      ]);
    }

    function apply() {
      const q = (search.value || '').trim().toLowerCase();
      results.innerHTML = '';
      let n = 0; const kit = getKit();
      CATS.forEach(([cid, cname]) => {
        if (activeCat !== 'alles' && activeCat !== cid) return;
        const inCat = TOOLS.filter((t) => t.cat === cid).filter((t) => {
          if (activeFase !== 'alles' && CAT_FASE[t.cat] !== activeFase) return false;
          if (onlyKit && !kit.includes(t.id)) return false;
          if (q && !toolHaystack(t).includes(q)) return false;
          return true;
        });
        if (!inCat.length) return;
        results.append(el('h3', { class: 'hq-h3 hq-ars-catname', text: cname }));
        const grid = el('div', { class: 'hq-ars-grid' });
        inCat.forEach((t) => { grid.append(card(t)); n++; });
        results.append(grid);
      });
      if (!n) results.append(el('p', { class: 'callout info', text: 'Geen tools gevonden. Pas je zoekterm of filters aan.' }));
      countLine.textContent = n + (n === 1 ? ' tool' : ' tools') + (onlyKit ? ' in je kit' : '') + (q ? ' voor "' + q + '"' : '');
      renderKitBar();
    }

    // Kit-balk met installatiescript
    const kitBar = el('div', { class: 'hq-ars-kitbar' });
    wrap.append(kitBar);
    function renderKitBar() {
      kitBar.innerHTML = '';
      const kit = getKit();
      const tools = kit.map(byId).filter(Boolean);
      kitBar.append(el('div', { class: 'hq-ars-kithead' }, [
        el('div', {}, [el('div', { class: 'stamp', text: 'Mijn kit' }), el('strong', { text: tools.length ? tools.length + (tools.length === 1 ? ' tool gekozen' : ' tools gekozen') : 'Nog geen tools gekozen' })]),
      ]));
      if (tools.length) {
        const chips = el('div', { class: 'chip-row' });
        tools.forEach((t) => { const c = el('span', { class: 'chip on hq-ars-kitpill' }, [el('span', { text: t.name }), el('button', { class: 'hq-ars-kitx', type: 'button', title: 'Verwijderen', 'aria-label': t.name + ' uit je kit', text: '×' })]); c.querySelector('button').addEventListener('click', () => { toggleKit(t.id); apply(); }); chips.append(c); });
        kitBar.append(chips);
        // Installatiescript
        const aptTools = tools.filter((t) => t.install && t.install.apt && !/niet beschikbaar/i.test(t.install.apt));
        const lines = ['#!/usr/bin/env bash', '# Installatiescript voor je kit (Kali/Debian). Lees het na voor je het draait.', 'set -e', ''];
        aptTools.forEach((t) => { lines.push('# ' + t.name); lines.push(t.install.apt); });
        const refTools = tools.filter((t) => t.ref);
        const script = lines.join('\n');
        const pre = el('pre', { class: 'hq-code hq-ars-script', text: script });
        const scriptBox = el('div', { class: 'hq-ars-scriptbox', hidden: true }, [
          el('div', { class: 'hq-ars-scripthead' }, [el('span', { class: 'stamp', text: 'Installatiescript (alleen tonen en kopiëren)' }), copyBtn(script, 'Script kopiëren')]),
          el('div', { class: 'hq-scroll' }, pre),
          refTools.length ? el('p', { class: 'found-note', text: 'Let op: ' + refTools.map((t) => t.name).join(', ') + ' ' + (refTools.length === 1 ? 'staat' : 'staan') + ' als naslag in je kit en ' + (refTools.length === 1 ? 'zit' : 'zitten') + ' niet in het script.' }) : null,
        ]);
        const toggle = el('button', { class: 'btn small', type: 'button', text: 'Installatiescript voor mijn kit' });
        toggle.addEventListener('click', () => { scriptBox.hidden = !scriptBox.hidden; toggle.textContent = scriptBox.hidden ? 'Installatiescript voor mijn kit' : 'Verberg het script'; });
        kitBar.append(toggle, scriptBox);
      } else {
        kitBar.append(el('p', { class: 'found-note', text: 'Zet een ster bij een tool om hem in je kit te zetten. Daarna kun je een installatiescript voor je hele kit maken.' }));
      }
    }

    function toggleKit(id) {
      const h = hq(); const kit = getKit(); const i = kit.indexOf(id);
      if (i >= 0) kit.splice(i, 1); else if (kit.length < KIT_MAX) kit.push(id);
      h.kit = kit; A().save();
      // Werk de sterren in de kaarten bij
      wrap.querySelectorAll('.hq-ars-star').forEach((s) => {});
    }

    let searchT = null;
    search.addEventListener('input', () => { clearTimeout(searchT); searchT = setTimeout(apply, 80); });

    apply();

    // Sneltoets f: focus het zoekveld (botst niet met de globale "/").
    const keyHandler = (e) => {
      if (e.key !== 'f' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!/^#\/hq\/arsenaal\/?$/.test(location.hash || '')) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      e.preventDefault(); search.focus();
    };
    document.addEventListener('keydown', keyHandler);
  }

  // ====================================================================
  //  Detail van één tool
  // ====================================================================
  function renderTool(wrap, t) {
    wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ', '#/hq'], ['Arsenaal', '#/hq/arsenaal'], [t.name]]));
    const head = el('header', { class: 'page-head hq-ars-dhead' }, [
      el('h1', {}, [CS.icon('tools', 22), el('span', { text: t.name })]),
      el('p', { text: t.what }),
    ]);
    wrap.append(head);

    // Metagegevens + ster
    const inKit = getKit().includes(t.id);
    const star = el('button', { class: 'btn small hq-ars-dstar' + (inKit ? ' primary' : ''), type: 'button' }, [CS.icon('flag', 15), el('span', { text: inKit ? 'In je kit' : 'In je kit zetten' })]);
    star.addEventListener('click', () => { const h = hq(); const kit = getKit(); const i = kit.indexOf(t.id); if (i >= 0) kit.splice(i, 1); else if (kit.length < KIT_MAX) kit.push(t.id); h.kit = kit; A().save(); const now = kit.includes(t.id); star.classList.toggle('primary', now); star.querySelector('span').textContent = now ? 'In je kit' : 'In je kit zetten'; });

    const meta = el('div', { class: 'hq-ars-meta' }, [
      el('div', {}, [el('span', { class: 'stamp', text: 'Categorie' }), el('span', { text: CAT_NAME[t.cat] })]),
      el('div', {}, [el('span', { class: 'stamp', text: 'Fase' }), el('span', { text: CAT_FASE[t.cat] })]),
      el('div', {}, [el('span', { class: 'stamp', text: 'Licentie' }), el('span', { text: t.license })]),
      el('div', { class: 'hq-ars-meta-act' }, [star]),
    ]);
    wrap.append(meta);

    if (t.ref) wrap.append(el('div', { class: 'callout warn hq-ars-refnote' }, [el('p', {}, [el('strong', { text: 'Naslag, geen commando\'s. ' }), el('span', { text: 'Met deze tool val je actief aan of misbruik je rechten. Daarom lees je hier alleen wat het is, waarom pentesters het kennen, wat de verdediger ziet en hoe je je ertegen beschermt. ' + ROE })])]));
    else if (t.target) wrap.append(el('div', { class: 'callout warn', text: ROE }));

    // Installatie
    if (t.install) {
      const instTable = el('table', { class: 'hq-table hq-ars-install' });
      instTable.append(el('tbody', {}, [
        ['Kali / Debian', t.install.apt], ['macOS', t.install.brew], ['Windows', t.install.win],
      ].map(([os, cmd]) => {
        const row = el('tr', {}, [el('td', { class: 'hq-ars-os', text: os }), el('td', {}, [el('code', { class: 'hq-ars-inline', text: cmd })])]);
        if (!/niet beschikbaar/i.test(cmd) && /^(sudo|brew|winget|pip|go|git|docker)/.test(cmd)) row.lastChild.append(copyBtn(cmd, 'Kopieer'));
        return row;
      })));
      wrap.append(el('section', { class: 'hq-ars-sec' }, [el('h2', { class: 'hq-ars-h2', text: 'Installeren' }), el('div', { class: 'hq-scroll' }, instTable)]));
    }

    // Commando's of (bij naslag) waarom
    if (t.ref) {
      wrap.append(el('section', { class: 'hq-ars-sec' }, [el('h2', { class: 'hq-ars-h2', text: 'Waarom pentesters het kennen' }), el('p', { class: 'hq-ars-why', text: t.why })]));
    } else if (t.cmds && t.cmds.length) {
      const list = el('div', { class: 'hq-ars-cmds' });
      t.cmds.forEach(([cmd, uitleg]) => {
        const code = el('code', { class: 'hq-ars-cmd', text: fill(cmd) });
        list.append(el('div', { class: 'hq-ars-cmdrow' }, [
          el('div', { class: 'hq-ars-cmdline' }, [el('div', { class: 'hq-scroll hq-ars-cmdscroll' }, code), copyBtn(cmd, 'Kopieer')]),
          el('p', { class: 'hq-ars-cmduitleg', text: uitleg }),
        ]));
      });
      wrap.append(el('section', { class: 'hq-ars-sec' }, [
        el('h2', { class: 'hq-ars-h2', text: t.cat === 'forensie' || t.cat === 'rapport' || t.cat === 'reverse' ? 'De belangrijkste handelingen' : 'De belangrijkste commando\'s' }),
        el('p', { class: 'found-note', text: 'De waarden "doel" (' + getVars().doel + ') en "bestand" (' + getVars().bestand + ') komen uit je kit-instellingen op het overzicht.' }),
        list,
      ]));
    }

    // Valkuilen
    if (t.pitfalls && t.pitfalls.length) wrap.append(el('section', { class: 'hq-ars-sec' }, [el('h2', { class: 'hq-ars-h2', text: 'Valkuilen' }), el('ul', { class: 'hq-ars-list' }, t.pitfalls.map((p) => el('li', {}, codeSpans(p))))]));

    // Wat de verdediger ziet
    if (t.defender) wrap.append(el('section', { class: 'hq-ars-sec' }, [el('h2', { class: 'hq-ars-h2', text: 'Wat de verdediger ziet' }), el('div', { class: 'callout info' }, el('p', {}, codeSpans(t.defender)))]));

    // Oefenen in de dojo + verwante HQ-tool
    const roomLinks = (t.rooms || []).filter(roomExists);
    const links = el('div', { class: 'hq-ars-links' });
    if (roomLinks.length) {
      links.append(el('div', { class: 'hq-ars-linkcol' }, [el('span', { class: 'stamp', text: 'Oefen in de dojo' }),
        el('div', { class: 'chip-row' }, roomLinks.map((id) => { const r = A().rooms().find((x) => x.id === id); return el('a', { class: 'chip', href: '#/room/' + id, text: r ? r.title : id }); }))]));
    }
    if (t.hqtool && toolExists(t.hqtool)) {
      links.append(el('div', { class: 'hq-ars-linkcol' }, [el('span', { class: 'stamp', text: 'Verwante browsertool in HQ' }),
        el('div', { class: 'chip-row' }, [el('a', { class: 'chip', href: '#/hq/tool/' + t.hqtool }, [CS.icon('tools', 14), el('span', { text: 'Open in je browser' })])])]));
    }
    links.append(el('div', { class: 'hq-ars-linkcol' }, [el('span', { class: 'stamp', text: 'Officiële documentatie' }),
      el('div', {}, el('a', { class: 'btn small', href: t.doc, target: '_blank', rel: 'noopener noreferrer' }, [el('span', { text: 'Documentatie' }), CS.icon('arrowRight', 14)]))]));
    wrap.append(el('section', { class: 'hq-ars-sec' }, [el('h2', { class: 'hq-ars-h2', text: 'Oefenen en verder lezen' }), links]));

    // Navigatie
    wrap.append(el('div', { class: 'hq-links' }, [
      el('a', { class: 'btn', href: '#/hq/arsenaal' }, [CS.icon('arrowLeft', 16), el('span', { text: 'Terug naar het arsenaal' })]),
      el('a', { class: 'btn', href: '#/hq' }, [CS.icon('hq', 16), el('span', { text: 'Hacker HQ' })]),
    ]));
  }

  // ====================================================================
  //  Detail van een werkwijze
  // ====================================================================
  function renderWorkflow(wrap, w) {
    wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ', '#/hq'], ['Arsenaal', '#/hq/arsenaal'], [w.name]]));
    wrap.append(A().pageHead('paths', w.name, w.intro));
    const ol = el('ol', { class: 'hq-ars-steps' });
    w.steps.forEach(([cmd, waarom, toolId], i) => {
      const tool = toolId ? byId(toolId) : null;
      const cmdNode = el('div', { class: 'hq-ars-cmdline' }, [el('div', { class: 'hq-scroll hq-ars-cmdscroll' }, el('code', { class: 'hq-ars-cmd', text: fill(cmd) })), copyBtn(cmd, 'Kopieer')]);
      ol.append(el('li', {}, [
        el('span', { class: 'hq-ars-stepno', text: String(i + 1).padStart(2, '0') }),
        el('div', { class: 'hq-ars-stepbody' }, [
          cmdNode,
          el('p', { class: 'hq-ars-cmduitleg', text: waarom }),
          tool ? el('a', { class: 'lnk hq-ars-steptool', href: '#/hq/arsenaal/' + tool.id, text: 'Meer over ' + tool.name + ' →' }) : null,
        ]),
      ]));
    });
    wrap.append(ol);
    if (w.note) wrap.append(el('div', { class: 'callout info', text: w.note }));
    wrap.append(el('div', { class: 'hq-links' }, [
      el('a', { class: 'btn', href: '#/hq/arsenaal' }, [CS.icon('arrowLeft', 16), el('span', { text: 'Terug naar het arsenaal' })]),
      el('a', { class: 'btn', href: '#/hq' }, [CS.icon('hq', 16), el('span', { text: 'Hacker HQ' })]),
    ]));
  }

  // ====================================================================
  //  Router-ingang
  // ====================================================================
  function render(arg) {
    const root = $('#app'); root.innerHTML = '';
    const wrap = el('section', { class: 'roomview wrap hq hq-ars' });
    arg = (arg || '').trim();
    if (!arg) {
      renderOverview(wrap);
    } else if (arg.indexOf('werkwijze/') === 0) {
      const w = WORKFLOWS.find((x) => x.id === arg.slice('werkwijze/'.length));
      if (w) renderWorkflow(wrap, w);
      else { wrap.append(A().pageHead('question', 'Werkwijze niet gevonden', 'Deze werkwijze bestaat niet.')); wrap.append(el('a', { class: 'btn', href: '#/hq/arsenaal', text: 'Naar het arsenaal' })); }
    } else {
      const t = byId(arg);
      if (t) renderTool(wrap, t);
      else { wrap.append(A().pageHead('question', 'Tool niet gevonden', 'Deze tool staat niet in het arsenaal.')); wrap.append(el('a', { class: 'btn', href: '#/hq/arsenaal', text: 'Naar het arsenaal' })); }
    }
    root.append(wrap);
    A().renderFooter(root);
    window.scrollTo(0, 0);
    if (CS.hqPro && CS.hqPro.fx && CS.hqPro.fx.reveal) try { CS.hqPro.fx.reveal(wrap); } catch (e) { /* niet erg */ }
  }

  CS.hqArsenaal = { render, count: () => TOOLS.length, TOOLS, WORKFLOWS };
})();
