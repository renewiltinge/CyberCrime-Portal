# Cyber Dojo

Een product van NineMinds.

De dojo draagt de NineMinds-huisstijl: de letters, kleuren en het teken komen uit
[`nineminds/`](nineminds/README.md), de toepassing op een leerportaal staat in
[`DESIGN.md`](DESIGN.md), en waarom in [ADR-0001](docs/adr/0001-de-dojo-draagt-de-nineminds-huisstijl.md).

Een **doelgericht, Nederlandstalig leerportaal voor cybersecurity** — in de stijl van TryHackMe, maar helemaal van jou. Korte uitleg, veel oefenen in **echte interactieve browser-labs**, en oefenvragen met **vlaggen** (flags) om te vinden. Van de absolute basis tot je eerste hacks én verdedigingen.

> **Geen installatie nodig.** Het is één statische website (HTML + CSS + JavaScript, zonder build-stap of server). Je opent `index.html` in je browser, of je zet het online via GitHub Pages.

---

## 🚀 Snel starten

**Optie A — lokaal openen**
Dubbelklik `index.html`. Klaar. Alles werkt direct, ook je voortgang (die wordt lokaal in je browser bewaard).

**Optie B — online via Cloudflare Pages (aanbevolen)**
Gratis, valt nooit in slaap, eigen domein met HTTPS, en ook zakelijk gebruik is toegestaan.
1. Log in op [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Kies deze repository en de branch **main**.
3. Bij *Build settings*: Framework preset **None**, Build command **leeg laten**, Build output directory **`/`**.
4. **Save and Deploy**. Je Dojo staat daarna op `https://<projectnaam>.pages.dev`; elke push naar main zet hem automatisch opnieuw online.
5. Eigen (sub)domein, bijvoorbeeld `dojo.nineminds.nl`: in het project → **Custom domains**.

Het bestand [`_headers`](_headers) geeft Cloudflare een paar veilige HTTP-headers mee; andere hosts negeren het. Het project draait als Cloudflare Worker met statische assets: [`wrangler.jsonc`](wrangler.jsonc) legt de naam en de map vast (nodig voor de builds van andere branches dan main), en [`.assetsignore`](.assetsignore) houdt `tools/`, `docs/` en de README's offline.

> **Kies één vast adres en blijf daarbij.** Je voortgang staat in de browser, per adres. `*.pages.dev`, je eigen domein en `index.html` lokaal openen zijn voor de browser drie aparte plekken. Wissel je toch? Maak eerst een back-up (zie hieronder).

GitHub Pages werkt ook (*Settings → Pages → Deploy from a branch*, map **/ (root)**), maar is niet bedoeld als hosting voor een zakelijk product.

**Optie C — lokale webserver** (handig tijdens het ontwikkelen)
```bash
python3 -m http.server 8000
# open daarna http://localhost:8000
```

**Optie D — één bestand** 
In [`dist/nineminds-cyber-dojo.html`](dist/nineminds-cyber-dojo.html) staat het hele portaal (alle lessen, labs en opmaak) in één bestand. Handig om te mailen, op een USB-stick te zetten of offline te openen. Opnieuw genereren na een wijziging: `node tools/build-artifact.js`.

---

## 🎓 Wat ga je leren?

Het portaal is opgebouwd uit **leerpaden**. Volg ze van boven naar beneden; elke room bouwt voort op de vorige.

### 🧱 Fundamenten
De basis die alles draagt.
1. **Welkom in cybersecurity** — CIA-triade, soorten aanvallers, ethiek en de wet (art. 138ab Sr).
2. **Netwerken: de basis** — IP/MAC, OSI-model, TCP/UDP, poorten.
3. **IP-adressen en subnetting** — subnetten rekenen, met een interactieve calculator.
4. **Hoe het web werkt** — DNS, HTTP(S), cookies.
5. **Linux: de basis** — de terminal, bestanden, rechten.
6. **Windows en Active Directory: de basis** — PowerShell, accounts, logs.

### 🔐 Security-kern
De bouwstenen van beveiliging.
1. **Cryptografie** — coderen vs. versleutelen vs. hashen (met CyberChef).
2. **Wachtwoorden en authenticatie** — sterke wachtwoorden, hashes kraken, MFA & passkeys.
3. **Social engineering & phishing** — de menselijke factor, met een phishing-inbox om te oefenen.
4. **Kwetsbaarheden & CVSS** — van CVE tot patch, met een interactieve CVSS-calculator, EPSS en de KEV-catalogus.
5. **Klassieke cijfers kraken** — Caesar, Vigenère en XOR ontcijferen met een cijfer-kraker.
6. **Rainbow tables & waarom salt wint** — precomputatie, salt, peper en trage hashes.
7. **Fraudevormen herkennen** — helpdesk-, marktplaats-, investerings- en CEO-/spoofingfraude herkennen, het crime script ontleden en de geldstroom volgen.
8. **CEO-fraude: de onderhandeling onder druk** — een BEC-simulatie: de spoofmail controleren, de druk en geheimhouding weerstaan en de betaalcontroles borgen.
9. **SIM-swap & accountovername** — hoe het nummer-kapen sms-2FA breekt, de aanvalsketen, een beslissimulatie en sterkere 2FA.
10. **Vishing & deepfake-stemmen** — voice-fraude en AI-stemkloning herkennen, de kanalen (phishing/vishing/smishing/quishing) en de juiste reacties.
11. **Phishing gevorderd** — spear phishing, thread-hijacking, quishing en clone phishing herkennen in een lastige inbox (inclusief een legitieme mail), en verifiëren.
12. **Identiteit, toegang en Zero Trust**: Wie ben je, wat mag je, en waarom nog steeds?
13. **Risicomanagement en frameworks: ISO 27001, NIST CSF en BIO**: Niet alles kan tegelijk.
14. **TLS en PKI in de praktijk**: Wat gebeurt er echt achter het slotje?

### ⚔️ Offensief (red team)
Denken als een aanvaller — altijd in een veilig lab.
1. **OWASP Top 10** — de tien grootste webrisico's (editie 2025).
2. **Verkenning & scannen** — reconnaissance en nmap.
3. **Webhacking: SQL-injectie** — kwetsbaarheden zelf uitbuiten.
4. **Wachtwoorden kraken** — woordenlijst, regels (mangling) en brute-force (maskers) op MD5/SHA/NTLM.
5. **Crack the Hash — de uitdaging** — een oplopende reeks hashes om zelf te herkennen en te kraken.
6. **Reverse engineering: crackmes kraken** — lees de controle en vind de sleutel (met een echte crackme-lab).
7. **Decoderen & multi-decode (CTF)** — gelaagde codering afpellen met de multi-decoder en CyberChef.
8. **Verkenning en scannen**: Leer hoe een pentester een doelwit in kaart brengt: passieve en actieve verkenning, OSINT, footprinting en poortscannen met nmap — en waarom dit alleen mag met schriftelijke toestemming.
9. **Veilig ontwikkelen en code-review**: Kwetsbaarheden vind je het goedkoopst voordat ze live staan.
10. **Pentest-methodiek & rapportage** — de fasen van een pentest (PTES), scope en rules of engagement, OWASP WSTG, bevindingen wegen en een goed rapport schrijven.

### 🛡️ Defensief (blue team)
Denken als een verdediger.
1. **Logs & detectie** — aanvallen terugvinden in logbestanden.
2. **Incident response** — reageren volgens het NIST-framework (CSF 2.0).
3. **Veilig thuis & op het werk** — updates, back-ups, hardening.
4. **Threat intelligence & MITRE ATT&CK** — IOC's, de Pyramid of Pain, TLP en het ATT&CK-model.
5. **Detectie-engineering** — detectieregels bouwen met regex, Sigma en YARA.
6. **Detectie bouwen: van IOC naar regel** — zelf een detectieregel samenstellen en live tunen op true/false positives.
7. **Ransomware: incident & onderhandeling** — een incidentsimulatie: isoleren, back-ups, omgaan met een afperser en de NIST-fasen op volgorde.
8. **Phishing-kit & -infrastructuur ontleden** — een phishing-kit van buitenaf analyseren (URL, IOCs, pivot) tot aan de takedown.
9. **OT/ICS & ransomware op kritieke infra** — waarom OT anders is dan IT, hoe ransomware van IT naar OT springt en hoe je het fysieke proces beschermt.
10. **Insider threat & datadiefstal** — soorten insider, de signalen, exfiltratie detecteren in netwerkverkeer en het zorgvuldige responsproces.
11. **Logs lezen en aanvallen detecteren**: Blue team-werk: begrijpen wat logs zijn, wat een SIEM, IDS/IPS en SOC doen, en in echte logregels een brute force, een poortscan en een verdachte webscan opsporen.
12. **Veilig thuis en op het werk**: Praktische digitale weerbaarheid die je vandaag nog kunt toepassen: updaten, back-ups (3-2-1), MFA en een wachtwoordmanager, veilig wifi, USB en publieke netwerken, privacy, en wat te doen als het tóch misgaat.
13. **Cloudbeveiliging: verantwoordelijkheid, rechten en sporen**: De cloud is iemand anders zijn computer, maar jouw configuratie.
14. **SIEM en threat hunting**: Leer hoe een SIEM logs verzamelt, normaliseert, correleert en alarmeert.
15. **Netwerkbeveiliging en zakelijke wifi**: Een netwerk ontwerp je zo dat een inbraak op één plek niet overal een inbraak wordt.
16. **Bedrijfscontinuïteit en herstel**: Wat moet het eerst weer draaien, hoeveel gegevens mag je kwijt, en lukt dat ook echt?
17. **Active Directory verdedigen**: Active Directory is de sleutelbos van bijna elk Windows-netwerk.
18. **Linux en containers harden**: Een server of container is zo veilig als zijn standaardinstellingen.

### 🕵️ Digitale forensie & opsporing
De weg naar digitaal rechercheur — sporen vinden, veiligstellen en duiden.
1. **Digitaal rechercheur worden** — wat forensie is, de rollen en de wet.
2. **Bewijs veiligstellen** — chain of custody, imaging en hashing.
3. **Schijf- en bestandssysteemforensie** — verwijderde bestanden, file carving.
4. **Geheugenforensie** — wat het RAM verraadt.
5. **Netwerkforensie** — het verhaal in het verkeer (met pcap-lab).
6. **Forensische Windows-artefacten** — prefetch, registry, event logs.
7. **Mobiele en cloud-forensie** — telefoons en clouddiensten.
8. **OSINT: opsporen met open bronnen** — veilig en gestructureerd zoeken.
9. **Malware-analyse: de basis** — statisch en dynamisch, altijd in een lab.
10. **Tijdlijnanalyse** — van tijdstempel tot super-timeline.
11. **Forensie-CTF: Zaak Zilverlab** — een volledig onderzoek als oefening.
12. **Verder leren** — boeken, tools en platforms.
13. **Opsporingsbevoegdheden in het digitale onderzoek**: Wat mag een digitaal rechercheur, en wie moet toestemming geven?
14. **Privacy en wetgeving in de praktijk**: De AVG breder dan de meldplicht, NIS2 en de Cyberbeveiligingswet, en de Wwft.

### 🧠 Cyber-intelligence & opsporing
Van fenomeen naar interventie: denken en werken als intelligence-analist.
1. **Het cybercrime-ecosysteem** — crime-as-a-service, RaaS, leksites en interventietypes (met casussen).
2. **Crime scripting** — delicten ontleden in fasen (Cornish) en de interventiematrix.
3. **Intelligencecyclus, CSAE & analyse** — bronbeoordeling (Admiralty), waarschijnlijkheidstaal, ACH en denkfouten.
4. **Threat intelligence-modellen** — Kill Chain, ATT&CK, Diamond Model en de Pyramid of Pain.
5. **Infrastructuur-OSINT & pivoting** — entiteiten, bronnen, fingerprinting en een pivot-sandbox (met juridische grenzen).
6. **Intelligenceproducten & interventieadvies** — strategisch/tactisch/operationeel, BLUF-schrijven en de STAR-methode.
7. **Praktijkcase: de complete workflow** — één casus van tijdlijn t/m BLUF-product.
8. **Werkblad** — alle technieken in één werkproces met een checklist.
9. **OSINT-infrastructuur: ontmantel het netwerk** — infra clusteren op gedeelde kenmerken (favicon, analytics, JARM), de zeldzaamheidstoets toepassen en pivoteren naar een tweede dossier.
10. **Dark-web vendor OSINT** — een vendor attribueren via OPSEC-fouten (alias, PGP, bitcoin, schrijfstijl), pivoteren naar een echte-identiteit-lead en bronnen wegen — strikt lawful.
11. **Carding & de fraude-economie** — de rollen, kaartdata en markten achter kaartfraude, het crime script en de waarde-erosie tot cash, plus de verdediging.
12. **Money-mule-ronseling: de geldezel** — hoe geldezels geronseld worden, hun rol in de geldstroom en de (strafrechtelijke) gevolgen.
13. **IoT-botnet & de DDoS-economie** — hoe botnets ontstaan, DDoS-typen, booter/stresser-diensten en de geldstroom, plus mitigatie.
14. **Infostealers & gestolen-datamarkten** — infostealers, stealer logs, combolists en credential stuffing, de geldstroom en je verdediging.

### 🎩 Ethical hacker: je carrière (tweede portaal: Hacker HQ)
Het pad naar je eerste baan als pentester of bug bounty hunter, met een eigen dashboard op `#/hq` (Hacker HQ in de topbalk). Zie [ADR-0005](docs/adr/0005-hacker-hq.md).
1. **De ethical hacker: rollen, route en de wet** — rollen, certificeringsladder (eJPT → PNPT → OSCP), portfolio, art. 138ab Sr en CVD.
2. **Je eigen hacklab en een werkmethode** — virtualisatie, legale oefenplekken, notities en de cyclus van verkennen tot rapport.
3. **Diensten enumereren** — van open poort naar ingang: FTP, SSH, SMB, HTTP, DNS, SNMP, SMTP, LDAP en databases.
4. **Webapplicaties testen** — proxy, toegangscontrole en IDOR, path traversal, XSS, CSRF, SSRF en uploads.
5. **API's en moderne apps testen** — REST, GraphQL en de OWASP API Security Top 10.
6. **Linux: rechten verhogen met een checklist** — sudo, SUID, capabilities, cron, PATH en de fix voor de beheerder.
7. **Windows en Active Directory door de ogen van een aanvaller** — services, tokens, Kerberoasting en detectie.
8. **Bug bounty en responsible disclosure** — scope lezen, een goed rapport en CVD in Nederland.
9. **OSINT en passieve verkenning** — scope, certificaattransparantie, DNS, RDAP en ASN, Wayback, metadata, gelekte gegevens en een verkenningsrapport.
10. **Cloud-pentest** — gedeelde verantwoordelijkheid, publieke opslag, gelekte sleutels, IAM-paden, IMDSv2 en wat de verdediger in CloudTrail en Entra ziet.
11. **Fysiek, wifi en social engineering** — het juridisch kader, de autorisatiebrief, rogue access points herkennen, een campagne onder contract en resultaten zonder schuld.
12. **Threat modeling** — dataflowdiagrammen, vertrouwensgrenzen, STRIDE per element, aanvalsbomen, PASTA en LINDDUN, en van dreiging naar testcase.
13. **Beveiliging van AI-toepassingen (LLM's)** — de OWASP Top 10 voor LLM-toepassingen, indirecte prompt injection als ontwerpprobleem, te veel rechten voor agents, RAG, testen binnen scope, MITRE ATLAS en NIST AI RMF.
14. **Solliciteren als pentester** — een portfolio dat werkt, je cv, de markt en screening in Nederland en België, het gesprek, salaris en je eerste 90 dagen.
15. **Proefpentest: Operatie Glazen Huis** — alle fasen in één opdracht, van scope tot rapport.

**Hacker HQ** bundelt: een dojo-rang en skill-radar, een certificeringsroute in vijf mijlpalen met doel en streefdatum, een **pentest-werkplek** (scope met live controle, hosts, bevindingen met CVSS, checklist per fase, rapport in Markdown), een **oefenlog** voor machines op Hack The Box, TryHackMe en andere platforms, een activiteitenkaart, en zestien tools, waaronder acht nieuwe: Nmap-commandobouwer, poort- en dienstenreferentie, scope-checker, security-header-check, entropie- en kraaktijdrekenaar, woordenlijst-generator, dork-bouwer en commandospiekbrief. Alles blijft in je browser en gaat mee in je back-up.

HQ is ook de werkplek van **NineMinds** ([ADR-0006](docs/adr/0006-hq-als-werkplek-van-nineminds.md)): een ops-console met een briefing van vandaag, een bedrijfsprofiel (`#/hq/bedrijf`), per opdracht een live netwerkkaart en risicoraster, een **rapport penetratietest** en een **opdrachtbevestiging met vrijwaring** in huisstijl (afdrukbaar als pdf), en vier extra tools: Nmap-uitvoer lezen (met import in de werkplek), aanvalspaden in AD (kortste pad en knelpunten), wachtwoordaudit-analyse en HTTP-verzoek omzetten (met geheimen weggelakt).

Negen geavanceerde tools voor verkenning, web en rapportage: **subdomeinen uit certificaatlogs** (crt.sh-export ordenen), **SPF-, DMARC- en DKIM-check** (hoe makkelijk is spoofen), **geheimen-scanner** (sleutels en tokens in code en logs, gemaskeerd), **CSP-evaluator**, **cookie-audit**, **antwoorden vergelijken** (verraadt een loginpagina of een gebruiker bestaat?) **kwetsbaarheden prioriteren** (CVSS, EPSS, KEV en blootstelling, met een spreidingsplot), een **ATT&CK-heatmap** (technieken per tactiek, gaten in de keten, export als Navigator-laag) en **bevinding schrijven** (CVSS 3.1, live kwaliteitscontrole, direct in je opdracht). Ze analyseren en verklaren; ze maken geen aanvalsstrings.

**Arsenaal** (`#/hq/arsenaal`): 77 echte tools van het vak (van nmap, Burp en ffuf via ExifTool, xxd, hexedit, ImHex en binwalk tot Wireshark, Ghidra, hashcat en BloodHound), elk met waarvoor je het pakt, installeren op Kali, macOS en Windows, de belangrijkste commando's met uitleg en kopieerknop, valkuilen, wat de verdediger ziet, waar je oefent en de verwante browsertool. Met zoeken, filters, je eigen kit met installatiescript, en acht werkwijzen die tools combineren (een onbekend bestand onderzoeken, een foto voor OSINT, documenten opschonen, een pcap analyseren). Tools waarmee je actief aanvalt staan er alleen als naslag in, zonder commando's. In de gereedschapskist komen er twee bij: **metadata lezen** in ExifTool-stijl (JPEG, PNG, pdf, Office; met privacy-samenvatting, tijdlijn en een schone kopie zonder metadata) en een **hex-editor** (bewerken, zoeken met jokertekens, magic bytes, entropie, strings, opslaan als kopie).

**Beveiligingsstatus per laag** (`#/hq/status/<opdracht>`, [ADR-0008](docs/adr/0008-beveiligingsstatus-per-laag.md)): toon een klant per laag van de verdediging (van governance en firewall tot data, identiteit en monitoring) welke van de 82 maatregelen getoetst zijn, met welk bewijs en op welke datum, met verwijzingen naar CIS Controls v8, ISO/IEC 27001:2022 en NIS2. Koppel de bevindingen en scanresultaten (CSV uit Nessus/Tenable of OpenVAS/Greenbone) aan de lagen, leg momentopnamen vast voor het verloop, en druk een klantversie in huisstijl af als pdf. Wat niet getoetst is telt nooit als goed, en de pagina noemt niets "veilig": alleen wat op welke datum is aangetoond.

**AI-mentor** (`#/hq/mentor`, [ADR-0007](docs/adr/0007-ai-mentor.md)): Claude als reviewer, docent en coach. Laat een bevinding beoordelen, de managementsamenvatting schrijven (over te nemen in het rapport), een hint geven bij een vraag in een room zonder het antwoord te verklappen, een writeup maken van je oefenlog, of spar over je loopbaan. De mentor loopt via je eigen Cloudflare Worker in [`mentor/`](mentor/README.md), zodat de API-sleutel nooit in de browser staat; installeren kost ongeveer tien minuten, gebruik meestal een paar cent per vraag.

### 🔎 Tactisch analist cybercrime
Een apart pad voor de functie tactisch analist bij een politieteam cybercrime, gebouwd op de vacature van het Team Cybercrime in Den Haag. De analyse van de vacature staat in [`docs/analyse-vacature-tactisch-analist.md`](docs/analyse-vacature-tactisch-analist.md); de leerroute met dezelfde naam combineert dit pad met de intelligence-rooms en sluit af met een proefexamen.
1. **De functie: tactisch analist cybercrime** — de vier rollen, DRIO en DRR, het landelijke netwerk, de eisen per room en de voorwaarden.
2. **Digitale entiteiten verzamelen en duiden** — IP-adressen, domeinen, personen en bedrijven duiden, entity resolution en bulletproof hosting herkennen.
3. **Criminele samenwerkingsverbanden in kaart brengen** — netwerkanalyse, brokers en rollen, en verdachtenkenmerken zonder vooroordeel.
4. **Grote datasets doorgronden: kwantitatief werken** — opschonen, tellen, koppelen (SQL, Python, terminal) en visualiseren.
5. **Kwalitatief onderzoek en dwarsverbanden tussen zaken** — coderen, triangulatie, case linkage en een vraagstuk uiteenrafelen.
6. **Interventiekansen en de integrale aanpak** — strafrecht, verstoren en voorkomen afwegen met publiek-private en internationale partners.
7. **Coachen, coördineren en het intelligence-netwerk** — analysewerk sturen, collega's coachen, vraag en aanbod verbinden.
8. **Solliciteren en het assessment voorbereiden** — de procedure, STAR, een oefen-assessment en je ontwikkelplan.
9. **Casus: Operatie Zwarte Rots** — drie incidenten, één bulletproof-hostingdienst: van dwarsverband tot BLUF-product.

### 💧 Datastromen volgen
Word expert in geld- en datastromen — de rode draad van bijna elke cybercrimezaak.
1. **Witwassen & structurering** — de drie witwasfasen, smurfing betrappen onder de Wwft-meldgrens, de geldstroom volgen tot de cash-out en met ACH wegen wie erachter zit.
2. **Netwerkstromen: beaconing & exfiltratie** — C2-beaconing (strak ritme) onderscheiden van data-exfiltratie (groot uitgaand volume), eerst via NetFlow en dan op pakketniveau.
3. **E-mail forensics** — de Received-keten van onder naar boven lezen, spoofing betrappen met SPF/DKIM/DMARC, IOCs extraheren en een phishinglink ontleden.
4. **DNS: de stille uitgang** — DNS-tunneling (data in lange subdomeinen, vaak TXT) en een DGA (veel NXDOMAIN) herkennen, detecteren en blokkeren.
5. **Crypto-witwassen: peel chains & chain-hopping** — waarom peelen de taint niet verwijdert, en hoe mixers, chain-hopping, stablecoins en NFT-wash-trading het spoor versluieren.
6. **Financiële recherche: reconstrueer de rekeningen** — bankafschrift en boekhouding reconciliëren om de onverklaarde post te vinden en het geld te volgen.
7. **Capstone: Operatie Spiegelstroom** — één zaak die alles samenbrengt: van BEC-phishing via exfiltratie tot witwassen, met een afsluitend BLUF-product.

### 🧩 Puzzels & uitdagingen
Leren door te doen — veel plezier met oplosbare cybercrime-puzzels.
1. **Follow the money: cryptostromen volgen** — volg de buit door mules, mixers en exchanges.
2. **Datastromen & exfiltratie herkennen** — beaconing, DNS-tunneling en een exfil-tijdlijn.
3. **OSINT-jacht: ontmasker de operator** — correleer sporen tot één identiteit.
4. **Cybercrime-arcade: gemengde puzzels** — verbanden, volgorde, regex-golf, cijfers en een crackme.
5. **Cybercrime-CTF: Operatie Spookgeld** — een grote capstone van hash tot BLUF (tien vlaggen).
6. **Casus: bankhelpdeskfraude** — vishing, money mules en de geldstroom naar de cash-out.
7. **Casus: botnet-takedown** — C2-verkeer, ATT&CK, pivoten en de stappen van een takedown.
8. **Casus: het cryptomixer-onderzoek** — taint volgen door een mixer met de blockchain-tracer.
9. **Casus: de digitale nalatenschap** — in opdracht van de executeur de herstelzin van opa's cryptowallet terugvinden in een gedicht (met head, tail en cut), het app-wachtwoord afleiden uit familiedocumenten en een herstelzwendel herkennen.
10. **Casus: de kluis zonder beheerder** — na het uitvallen van de enige beheerder de juiste BitLocker-herstelsleutel in Active Directory vinden, een geheim reconstrueren uit drie van de vijf Shamir-aandelen, het herstelbestand ontsleutelen en sleutelbeheer verbeteren.

### 🏔️ Meesterproeven (gevorderd)
Voor wie de puzzels te makkelijk vond: zwaardere opgaven met meer achtergrond.
1. **Cryptanalyse: Vigenère en de many-time pad kraken** — de sleutellengte vinden met Kasiski, de index of coincidence en Friedman, per kolom kraken met chi-kwadraat (inclusief een statistisch twijfelgeval), een hergebruikt one-time pad openbreken met crib dragging, en de moderne lessen (nonce-hergebruik, repeating-key XOR, Kerckhoffs).
2. **Forensie gevorderd: tegenstrijdige sporen en misleidend bewijs** — timestomping betrappen via $SI, $FN, het USN-journaal en Prefetch, tijdstempels uit vijf formaten en tijdzones omrekenen, data achter het einde van een PNG vinden, false flags herkennen met ACH en rapporteren met bronbeoordeling.
3. **Fraude in de cijfers: Benford, drempels en verzonnen bedragen** — de wet van Benford met MAD en chi-kwadraat, opgesplitste facturen onder een goedkeuringsgrens, verzonnen declaraties herkennen en een signaal uitwerken tot dossier.
4. **Redeneren met kansen: Bayes voor analisten** — basispercentages, likelihood ratios en de odds-vorm van Bayes, meerdere hypothesen en afhankelijk bewijs, kalibratie met de Brier-score en een Key Assumptions Check.
5. **Bewijs in de rechtszaal: digitaal bewijs wegen en rapporteren** — bron-, activiteits- en delictsniveau, de prosecutor's fallacy (Sally Clark, Lucia de Berk), de likelihood ratio met verbale schaal, het forensisch rapport en contextuele bias.

### 🗡️ Game rooms: aanvallen in een oefenrange
Een gesimuleerd doelwit in je browser: verken, vind een ingang, log in, verhoog je rechten en pivoteer. Een vaste opdrachtenset, geen echte verbindingen en geen werkende exploitcode; de aanval is een puzzel. Met een ontdekkingsmeter als inzet, rules of engagement vooraf en een verdedigende nabespreking (wat de blue team had gezien, wat het had gestopt).
1. **Eerste inbraak** (★) — een kwetsbare webserver: verken, vind inloggegevens in een vergeten bestand, log in en word root.
2. **Rechten verhogen** (★★★) — van gewone gebruiker naar root via een verkeerde instelling, met valse sporen die niets opleveren.
3. **Pivoteren** (★★★) — van de DMZ via een host met twee netwerkkaarten naar het interne net en de kroonjuwelen.
4. **Active Directory-lite** (★★★★) — hoe één gestolen serviceaccount met te veel rechten het hele domein opent.
5. **Rood tegen Blauw: Operatie Gelijkspel** (★★★★★) — eerst inbreken, daarna je eigen sporen terugvinden in de logs die je zojuist maakte.
6. **Extern aanvalsoppervlak** — via certificaatlogs en DNS naar een vergeten stagingserver, een achtergebleven startwachtwoord en een schrijfbare cronjob.
7. **Het cloudlek** — een gelekte back-up met sleutels, een pivot naar de CI-server en een deploy-sleutel naar productie.
8. **Bug bounty: de webshop** — een IDOR in facturen en een beheer-API zonder autorisatie aantonen met je eigen testrecords, en netjes melden.
9. **Supply chain** — een "verwijderd" geheim in de git-geschiedenis opent de pakketserver en de ondertekensleutel.
10. **Assumed breach in Active Directory** — van gewone medewerker via loginscripts en een serviceaccount naar domeinbeheer, met tiering, LAPS en gMSA in de nabespreking.

### 🛡️ Game rooms: verdedigen onder druk
Je staat in een incidentconsole terwijl de aanval doorgaat. De klok loopt mee met wat je doet, een verkeerde ingreep legt het bedrijf stil, en te laat ingrijpen kost schade. Elke leerling krijgt een eigen variant; na afloop volgt een nabespreking met ATT&CK-technieken en een walkthrough.
1. **De Nachtdienst** — een inbraak via de VPN om twee uur 's nachts: blokkeren, resetten, bewijs veiligstellen en isoleren vóór de wachtwoorden weg zijn, zonder de back-up te breken.
2. **Ochtendspits in de mailbox** — een phishingcampagne: de juiste mail weghalen, vinden wie zijn wachtwoord afgaf, en de echte loonstrook laten staan.
3. **Zes uur: de bestanden gaan op slot** — ransomware: patient zero vinden, het beheeraccount stilleggen, de back-up redden en in de goede volgorde terugzetten.
4. **De vergeten server** — hardening onder tijdsdruk: wat moet dicht, en welke stevige maatregel legt de webshop plat?
5. **De ochtend erna** — de sporen van een indringer lezen, eerst bewijs veiligstellen, en alle vier zijn wegen terug in één keer dichtzetten.

### 🎯 Uitdagingen (zonder handleiding)
Geen uitleg en geen stappenplan: alleen een opdracht en het bewijs. De antwoorden staan nergens in de tekst en de hints zijn bewust vaag; de validator controleert dat. Kies zelf je gereedschap.
1. **★ Het lege bureau** — een vertrokken medewerker en zijn thuismap: wat nam hij mee, waarheen, en wanneer?
2. **★★ De gelaagde boodschap** — een "factuur" die geen factuur is, een sleutel in de bestandsstructuur en een bericht in meerdere lagen.
3. **★★★ De onverklaarde geldstroom** — bank, boekhouding, geldstroom en open bronnen combineren; de reconciliatie alleen vertelt niet het hele verhaal.
4. **★★ De open .git-map**: Een webshop zette per ongeluk zijn .git-map online.
5. **★★ De kapotte back-up**: Een tandartspraktijk is zijn database kwijt.
6. **★★★ De zijwaartse stap**: Een accountantskantoor vindt op maandag een onbekende dienst op een server.
7. **★★★ Het lek in de DNS**: Een werkplek op de drukvloer stelt midden in de nacht vreemde DNS-vragen.
8. **★★★★ De foto van gisteravond**: Een afperser stuurt een foto "van gisteravond".
9. **★★★ De offerte die niet opende**: Een inkoper opent een offerte van een vaste leverancier en er gebeurt niets.
10. **★★★ De beheerder die er niet was**: Het klantportaal van een verhuurder heeft een complete huurderslijst geëxporteerd, zogenaamd door een beheerder die die avond niet werkte.
11. **★★★★ Twee keer dezelfde ruis**: Iemand heeft midden in de nacht het beheeraccount van een datacentrum overgenomen via een resetlink.
12. **★★★★ Een vertrouwd toestelnummer**: Eerst zit je zelf aan de telefoon van de servicedesk, met een beller die haast heeft.
13. **★★★★★ Drie sloten, één sleutel**: De eindbaas.
14. **★ De nachtelijke inlog**: Op zondagochtend staat er een vreemde regel op de homepage van een hockeyclub.
15. **★★ Het nieuwe rekeningnummer**: Een vaste leverancier belt: twee facturen zijn niet betaald.
16. **★★★ De wolk van de vertrekker**: Een ingenieursbureau ziet veel uploads vanaf één werkplek, kort nadat een projectleider zijn ontslag indiende.
17. **★★★ Het nachtelijke setpoint**: In een drinkwaterzuivering gaat midden in de nacht het chlooralarm af.
18. **★★★★ Stemmen uit het veen**: Voor een referendum over een windpark duiken tientallen boze inwoners op die nooit eerder iets zeiden.
19. **★★ De factuur van een ander**: Een klant kon de factuur van een ander zien. Wie heeft er nog meer opgehaald, sinds wanneer, en moet het gemeld worden?
20. **★★★ De lekkende buildlog**: Een openbare buildlog laat een registrytoken zien. Is het gebruikt, en naar welke image ga je terug?
21. **★★ Het vergeten subdomein**: Reconstrueer het aanvalsoppervlak uit certificaatlogs en DNS, en prioriteer wat je vindt.
22. **★★★ De vergiftigde resetlink**: Drie accounts overgenomen na een wachtwoordreset. Vind de oorzaak en het token dat nog open staat.
23. **★★ Ja, ja, goedkeuren**: Een nacht vol MFA-pushmeldingen tot iemand op goedkeuren drukt. Wie, wanneer, en wat deed de aanvaller daarna?
24. **★★★ Eén klik op Accepteren**: Een medewerker gaf een OAuth-app toegang tot de mailbox. Waarom hielp de wachtwoordreset niet?
25. **★★★ Het cv dat geen cv was**: Sporen van een webshell na misbruik van een uploadformulier, zonder de webshell zelf te zien.
26. **★★★ De rode pen**: Review het pentestrapport van een junior collega en vind zes fouten.

### 🏁 Eindopdracht
1. **Mini-CTF: Operatie KoffieKlap** — breng alles samen in een afsluitende Capture The Flag met zes vlaggen.
2. **Grote kraak-CTF: Operatie Sleutelbos** — een uitgebreide kraak-CTF langs hashes, cijfers, codering, een crackme, een JWT en NTLM (zeven vlaggen).
3. **De grote Datastromen-CTF: Operatie Spiegelglas** — het eindexamen van het Datastromen-pad: van phishingmail via exfiltratie, structurering en crypto-witwas tot een BLUF-product (zeven vlaggen).

---

## 🧪 De interactieve labs

Alle labs draaien **volledig in je browser** — veilig, offline, zonder dat er echt iets wordt aangevallen:

| Lab | Wat je ermee oefent |
|-----|---------------------|
| 🖥️ **Terminal** | Een nagebootste Linux-shell (en PowerShell) met een echt bestandssysteem, `ls/cat/grep/find/base64/...` en pipes. |
| 🧪 **CyberChef** | Coderen, decoderen en hashen (Base64, hex, ROT13, XOR, MD5/SHA-…), met een recept dat je zelf opbouwt. |
| 🔓 **Hash-kraker** | Hashes kraken met een woordenlijst, **regels (mangling)** of **brute-force (maskers)** — op MD5, SHA-1/256 en **NTLM**, met en zonder salt. Toont live snelheid. |
| 🧭 **Hash-herkenner** | Het hashtype herkennen (MD5, NTLM, SHA, bcrypt, sha512crypt, …) vóór je gaat kraken. |
| 🗝️ **Cijfer-kraker** | Klassieke versleuteling ontcijferen: Caesar/ROT (auto), single-byte XOR (brute-force), Vigenère en Atbash. |
| 🔑 **Wachtwoord-analyse** | Live de sterkte en kraaktijd van een wachtwoord zien. |
| 🎣 **Phishing-inbox** | Rode vlaggen zoeken in nep-e-mails. |
| 📊 **Logviewer** | Logbestanden filteren (tekst én regex) om een aanval te vinden. |
| 🌐 **HTTP-client** | Verzoeken sturen naar een nepserver en kwetsbaarheden vinden. |
| 💉 **SQL-injectie** | Een kwetsbaar loginformulier echt uitbuiten — en de fix zien werken. |
| 🧮 **Subnet-calculator** | Subnetten uitrekenen en oefenvragen genereren. |
| 🔢 **Hex-viewer** | Rauwe bytes lezen: magic bytes herkennen en verstopte strings vinden. |
| 📡 **Pakketanalyse** | Netwerkverkeer lezen (Wireshark-light) en een spoor volgen in de stream. |
| 🎫 **JWT-inspecteur** | JSON Web Tokens decoderen, de claims lezen en een HS256-handtekening controleren. |
| 🔤 **Regex-tester** | Reguliere expressies live testen met markering en capture-groepen. |
| 🩹 **CVSS-calculator** | De basisscore (v3.1) van een kwetsbaarheid uitrekenen uit de vector. |
| 🕰️ **Tijdstempel-omrekenaar** | Unix, FILETIME, WebKit en Cocoa-tijd omzetten naar een leesbare datum. |
| 🧾 **IOC-extractor** | Indicatoren (IP's, domeinen, hashes, CVE's) uit vrije tekst halen en defangen. |
| 🔗 **URL-ontleder** | Een link ontleden en phishing-rode-vlaggen zichtbaar maken. |
| 🧬 **YARA-lab** | Detectieregels schrijven en op voorbeeldbestanden testen. |
| ⏳ **Super-timeline** | Gebeurtenissen uit vele bronnen op één tijdlijn filteren en markeren. |
| 🔐 **chmod & getallen** | Linux-rechten en getalstelsels (hex/binair/octaal) omrekenen. |
| 🔃 **Crackme** | Reverse-engineering puzzel: lees de controlefunctie en vind de sleutel. |
| ✨ **Multi-decoder** | Herkent en pelt lagen codering af (Base64/32, hex, binair, Morse, ROT13, URL…) en zoekt automatisch de vlag. |
| 🌈 **Rainbow table** | Zie waarom ongezouten hashes direct op te zoeken zijn — en hoe salt dat breekt. |
| 🧮 **ACH-matrix** | Concurrerende hypothesen afwegen door bewijs te scoren (C/I/N) — de houdbaarste wint. |
| 🎬 **Crime script-builder** | Een delict ontleden in zes fasen met een interventie per fase. |
| 📊 **Bronbeoordeling** | Betrouwbaarheid (A–F) en geloofwaardigheid (1–6) apart beoordelen (Admiralty Code). |
| 📈 **Waarschijnlijkheidstaal** | Woorden als "waarschijnlijk" aan de juiste percentage-band koppelen. |
| 🗺️ **ATT&CK-mapping** | Een waarneming aan de juiste MITRE ATT&CK-techniek koppelen. |
| 📡 **Pivot-sandbox** | Door een fictieve entiteit/relatie-graaf pivoteren om het dwarsverband te vinden. |
| 📝 **BLUF-herschrijven** | Een chronologisch verhaal herschrijven naar "conclusie eerst" (met rubric-check). |
| 💸 **Stroom volgen** | Geld of data door mules, mixers en exchanges volgen naar de cash-out. |
| 🔢 **Volgorde-puzzel** | Een aanvals-tijdlijn of kill chain reconstrueren. |
| 🎯 **Regex-golf** | Eén patroon dat de kwaadaardige regels matcht en de goede mijdt. |
| 🔎 **OSINT-puzzel** | Fictieve fragmenten correleren en het verband ontmaskeren. |
| 🧩 **Verbanden** | 16 begrippen in 4 categorieën groeperen (Connections-stijl). |
| ⛓️ **Blockchain-tracer** | Vuil geld door transacties volgen: common-input-clustering en taint-analyse (haircut). |
| 📡 **NetFlow-analyse** | Beaconing (strak ritme) en exfiltratie (groot uitgaand volume) in netwerkstromen betrappen. |
| 💶 **Structurering-detector** | Smurfing herkennen: stortingen net onder de Wwft-meldgrens, met totaalbedrag en dagen. |
| ✉️ **E-mailheader-analyse** | De Received-keten traceren en spoofing betrappen met From/Return-Path en SPF/DKIM/DMARC. |
| 🌫️ **DNS-log-analyse** | DNS-tunneling (TXT + lange subdomeinen) en een DGA (veel NXDOMAIN) in een querylog herkennen. |
| 📒 **Reconciliatie** | Bankafschrift en boekhouding naast elkaar leggen en de onverklaarde (fraude)post vinden. |
| 🧰 **Detectieregel bouwen** | Zelf een detectieregel samenstellen en live testen op true/false positives tegen events. |
| 🛰️ **Infrastructuur-fingerprinting** | Hosts clusteren op gedeelde kenmerken (favicon, analytics, JARM) met de zeldzaamheidstoets. |
| 🗝️ **Vigenère-werkbank** | Vigenère kraken zonder sleutel: Kasiski-afstanden, IoC per sleutellengte en chi-kwadraat per kolom, met live ontsleutelen. |
| ⊕ **Many-time pad** | Twee berichten met dezelfde sleutelstroom: een crib langs C1 ⊕ C2 slepen en beide berichten reconstrueren. |
| 🔢 **RSA-werkbank** | RSA narekenen met grote getallen: factoriseren (proefdeling, Fermat, Pollard-rho, GCD), φ, d en ontsleutelen. |
| 📊 **Benford-analyse** | De eerste cijfers van bedragen vergelijken met de wet van Benford, met MAD, chi-kwadraat en het afwijkende cijfer. |
| 🎲 **Bayes-rekenaar** | Hypothesen bijwerken met bewijs: prior, likelihoods, likelihood ratio en posterior, stap voor stap. |
| 🦉 **Nachtwacht-VM** | Een mini-assembler: lees de code, stap erdoorheen met registers en trace, en vind de invoer die `ok` bereikt. |
| 🛡️ **Incidentconsole** | Een game room met toestand: logs lezen, isoleren, blokkeren, resetten, veiligstellen en herstellen terwijl de klok loopt, met gevolgen voor elke ingreep. |
| 🎲 **Beslissimulatie** | Beslissingen nemen onder druk (incident response/onderhandeling) en de gevolgen zien. |

Alle tools zijn ook los te gebruiken via de **Gereedschapskist** (Gereedschap in de topbalk, of `#/tools`) — handig voor je eigen, ethische oefeningen.

Je verdient **XP**, **badges** en een **rang**, en je voortgang wordt per vraag bewaard (lokaal, in `localStorage`).

### Oefenen en terugkomen

| Onderdeel | Wat het doet |
|---|---|
| **Dagpuzzel en weekopdracht** (`#/puzzel`) | Elke dag één kleine opgave om te kraken (Caesar, Base64, hex, binair, subnet, logregels, tijdstempel, poorten), elke week een vlag in drie lagen. Voor iedereen dezelfde, met een reeks. |
| **Herhalen** (`#/herhalen`) | Wat je fout had, komt na 1, 3 en 7 dagen terug. Drie keer goed en het is weg. |
| **Oefenarena** | Vrij oefenen, survival (tot je eerste fout) of een tijdsaanval van 90 seconden. |
| **Scorebord** | Je rang, je zwakke plekken per onderwerp met een knop "Oefen dit", je badges en records. |
| **Check jezelf** | Onderaan elke room: vijf vragen in een ander jasje, in drie minuten. |
| **Leerroutes** (`#/routes`) | Zes routes naar een rol (SOC-analist, digitaal rechercheur, intelligence-analist, tactisch analist cybercrime, financieel rechercheur, security-tester), elk met een proefexamen als eindtoets. |
| **Proefexamen** (`#/proefexamen`) | 40 tot 90 vragen met een tijdslimiet, markeren voor later, geen terugkoppeling tot het eind en daarna een analyse per domein. Oefening, geen erkend examen. |
| **Resultaatkaart** (`#/kaart`) | Een afdrukbare kaart per voltooid leerpad. Geen erkend certificaat; je naam blijft in je browser. |

Hints zijn gelaagd en kosten een deel van de XP van de vraag; een fout antwoord krijgt waar mogelijk een specifieke uitleg. Het waarom staat in [ADR-0002](docs/adr/0002-spelmechanieken-binnen-de-huisstijl.md).

**Back-up van je voortgang.** Klik rechtsboven op je XP → **Back-up downloaden**. Je krijgt een `.json`-bestand dat je via **Back-up terugzetten** weer inleest: na het wissen van je browser, in een andere browser of op een ander apparaat. Zet het bestand bijvoorbeeld in OneDrive of Google Drive.

---

## ⚖️ Ethiek — lees dit

Dit portaal leert aanvalstechnieken **uitsluitend** om je te leren verdedigen en om legaal, bevoegd beveiligingswerk te doen.

> **Oefen aanvalstechnieken alleen op je eigen systemen of met schriftelijke toestemming.** In Nederland is ongeautoriseerd binnendringen strafbaar (computervredebreuk, art. 138ab Sr). Vind je een kwetsbaarheid in andermans systeem? Meld het netjes (coordinated vulnerability disclosure), bijvoorbeeld via het [NCSC](https://www.ncsc.nl/).

Alle scenario's, bedrijven en IP-adressen in dit portaal zijn **fictief**.

---

## 🛠️ Zelf content toevoegen of aanpassen

Elke room is één bestand in [`content/rooms/`](content/rooms/). De volledige handleiding staat in **[`docs/CONTENT-SPEC.md`](docs/CONTENT-SPEC.md)**: hoe je een room schrijft, welke vraagtypes er zijn, en hoe je elk labtype configureert.

Werkwijze:
1. Maak `content/rooms/<mijn-room>.js` (kopieer een bestaande room als voorbeeld).
2. Controleer het: `node tools/validate.js content/rooms/<mijn-room>.js`
3. Werk de scriptlijst in `index.html` bij: `node tools/build.js` (schrijft ook `assets/js/house.js` opnieuw uit `nineminds/`)
4. (Optioneel) test in een echte browser: `node tools/smoke.js` en `node tools/labtest.js`

### Hulpscripts
| Script | Doel |
|--------|------|
| `node tools/validate.js [bestand…]` | Controleert rooms op structuur, vragen, vlaggen en labs. Rekent hashes na. |
| `node tools/build.js` | Zet alle rooms (gesorteerd op leerpad + volgorde) in `index.html`, en het NineMinds-teken uit `nineminds/` in `assets/js/house.js`. |
| `node tools/build-artifact.js` | Bouwt de losse versie `dist/nineminds-cyber-dojo.html` (alles in één bestand, ook de letters). |
| `node tools/smoke.js` | Laadt het portaal in een headless browser en controleert dat alles rendert: de leerpaden, elke room, het NineMinds-teken. |
| `node tools/labtest.js` + `labtest-extra.js` | Bedienen de labs echt en controleren de uitkomsten. |
| `node tools/labtest-spel.js [--shots map]` | Test de dagpuzzel, weekopdracht, rangen, zwakke plekken, arena-modi, "Check jezelf" en de resultaatkaart, ook op 390 px. |
| `node tools/labtest-examen.js` | Test de leerroutes en het proefexamen: geen terugkoppeling onderweg, markeren, analyse per domein. |
| `node tools/labtest-game.js [--shots map]` | Speelt elke game room in de browser met zijn oplossingsroute, en test misgrepen, verliezen en de telefoonweergave. |
| `node tools/labtest-leerlus.js` | Test de leerlus in een proefroom: gelaagde hints en hun XP-prijs, foutfeedback, herhaling en oude voortgang. |
| `node tools/audit.js [--md]` | Classificeert elke vraag (herinneren, toepassen, analyseren) en zet de rooms op volgorde van zwakste eerst. |
| `node tools/labtest-hq.js` | Test Hacker HQ: dashboard, alle HQ-tools, de werkplek (scope, bevinding, rapport), nmap-import, aanvalspad, weglakken, rapport en opdrachtbevestiging, en het oefenlog, ook op 390 px. |
| `node tools/labtest-mentor.js` | Test de AI-mentor met een nagebootste worker: instellen, toestemming, streaming en opmaak, samenvatting in het rapport, hint vanuit een room, writeup, coach, fouten, weigering en XSS, ook op 390 px. |
| `node tools/labtest-status.js` | Test de beveiligingsstatus per laag: voorbeeld laden, scores en visual, waarschuwing bij voldoet zonder bewijs, CSV-import met ontdubbelen, momentopnamen, klantversie zonder geheimen, XSS en herladen, ook op 390 px. |
| `node tools/labtest-arsenaal.js` | Test het Arsenaal: zoeken, detailpagina's met commando's, doel en bestand invullen, je kit bewaren, installatiescript, werkwijzen en dat elke verwijzing naar een room of tool bestaat, ook op 390 px. |
| `cd mentor && npm test` | Test de mentor-worker zelf (toegang, CORS, invoer, streaming, fouten) met een nagebootste Claude API. |
| `node tools/labtest-meester.js` | Test de labs van Meesterproeven (Vigenère, many-time pad, Benford, Bayes, RSA, VM), de sleutelcasussen en de antwoorden van die rooms. |

*(De testscripts gebruiken Node + Playwright; de validator en build werken met alleen Node.)*

Playwright staat niet in deze repository. `tools/_playwright.js` zoekt het: eerst
`PLAYWRIGHT_MODULE` (pad naar `playwright` of `playwright-core`), dan de vaste plek in de
cloud-omgeving, dan een gewone `require('playwright')`. Met `CHROMIUM_PATH` wijs je een eigen
Chromium aan, bijvoorbeeld een die Playwright eerder downloadde:

```bash
export PLAYWRIGHT_MODULE=/pad/naar/node_modules/playwright-core
export CHROMIUM_PATH="$LOCALAPPDATA/ms-playwright/chromium-1234/chrome-win64/chrome.exe"
node tools/smoke.js
```

### De huislaag van NineMinds bijwerken

```powershell
.\nineminds\sync.ps1 -Check   # loopt de kopie achter op ..\NineMinds?
.\nineminds\sync.ps1          # ophalen
node tools/build.js           # house.js opnieuw
```

---

## 📁 Structuur

```
index.html              # het portaal (start hier)
DESIGN.md               # hoe de NineMinds-huisstijl hier is toegepast
assets/
  css/style.css         # opmaak op de NineMinds-tokens (licht/donker volgt het systeem)
  js/house.js           # het NineMinds-teken, gegenereerd uit nineminds/ (niet bewerken)
  js/icons.js           # getekende iconen, één per leerpad en voor de bediening
  js/app.js             # engine: routering, leerpaden, voortgang, XP, badges, zoeken
  js/labs.js            # alle interactieve labs + crypto-helpers
  js/game.js            # de incidentconsole voor de game rooms (zie docs/adr/0003)
  js/hacker-labs.js     # gereedschap voor de ethical hacker (zie docs/adr/0005)
  js/hq.js, hq-pro.js   # Hacker HQ: dashboard, werkplek, rapport (zie docs/adr/0005 en 0006)
  js/hq-mentor.js       # de AI-mentor in HQ (zie docs/adr/0007)
content/
  rooms/*.js            # de lesinhoud (één bestand per room)
docs/CONTENT-SPEC.md    # handleiding om content te schrijven
docs/adr/               # beslissingen
docs/deploy-advies-prompt.md  # prompt om per project de beste gratis hosting te kiezen
_headers                # HTTP-headers voor Cloudflare Pages
nineminds/              # de NineMinds-huislaag: tokens, letters, teken (niet met de hand bewerken)
tools/                  # validate / build / smoke / labtest
mentor/                 # Cloudflare Worker voor de AI-mentor, met eigen deploy en tests
```

---

*Veel plezier, en blijf nieuwsgierig — op de goede manier. 🥷*
