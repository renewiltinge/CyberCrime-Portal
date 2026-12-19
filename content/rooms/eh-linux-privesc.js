/* Room: Linux: rechten verhogen met een checklist (leerpad Ethical hacker) */
CS.registerRoom({
  id: 'eh-linux-privesc',
  path: 'ethical-hacker',
  order: 6,
  title: 'Linux: rechten verhogen met een checklist',
  difficulty: 'Gemiddeld',
  level: 'Praktijk',
  checked: '2026-12-17',
  minutes: 100,
  summary: 'Van gewone gebruiker naar root begint niet met een truc maar met een checklist. Leer per vector waar je kijkt (sudo, SUID, capabilities, cron, PATH, wachtwoorden, NFS, docker, bestandsrechten), waarom het een risico is en wat de beheerder moet doen. Daarna enumereer je zelf een slordige webserver.',
  objectives: [
    'Een vaste enumeratie-checklist voor Linux afwerken: identiteit, sudo-regels, kernel en distributie, SUID/SGID, capabilities, geplande taken, PATH, wachtwoorden, NFS, groepen en bestandsrechten',
    'Per vector uitleggen hoe je hem vindt, waarom hij gevaarlijk is en wat de herstelmaatregel voor de beheerder is',
    'Normale SUID-programma\'s en capabilities onderscheiden van afwijkende, en een vals spoor als vals spoor herkennen',
    'LinPEAS, pspy en GTFOBins plaatsen als hulpmiddel en naslag, en weten waarom je hun uitvoer zelf moet kunnen lezen',
    'Bevindingen uit een enumeratie vertalen naar een advies dat een beheerder direct kan uitvoeren',
  ],
  tasks: [
    {
      title: 'Taak 1 — Eerst kijken, dan pas proberen',
      content: `
        <p>Stel je voor dat je als nieuwe huismeester de sleutelbos van een kantoorpand krijgt. Je loopt niet meteen
        aan elke deur te rammelen. Je loopt eerst rond: welke deuren zijn er, welke staan op een kier, waar hangt een
        reservesleutel achter de balie? <strong>Rechten verhogen</strong> (privilege escalation) op Linux werkt net zo.
        Bijna nooit is het een slimme exploit. Meestal is het een <em>instelling</em> die een beheerder ooit
        "even snel" goed zette en daarna vergat.</p>
        <p>Daarom werken professionals met een <strong>checklist</strong>. Die zorgt dat je niets overslaat, dat je
        stil werkt (lezen valt minder op dan proberen) en dat je in je rapport kunt laten zien wat je wél en níet
        gevonden hebt. In de range <a href="#/room/range-rechten-verhogen">Rechten verhogen</a> oefende je met drie
        sporen; hier breiden we dat uit tot een volledige lijst.</p>

        <h3>De checklist in één oogopslag</h3>
        <table>
          <thead><tr><th>Stap</th><th>Vraag</th><th>Typische opdracht</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>Wie ben ik en in welke groepen zit ik?</td><td><code>id</code>, <code>whoami</code></td></tr>
            <tr><td>2</td><td>Wat mag ik via sudo?</td><td><code>sudo -l</code></td></tr>
            <tr><td>3</td><td>Welke kernel en distributie?</td><td><code>uname -a</code>, <code>cat /etc/os-release</code></td></tr>
            <tr><td>4</td><td>Welke programma's draaien als hun eigenaar?</td><td><code>find / -perm -4000 -type f 2&gt;/dev/null</code></td></tr>
            <tr><td>5</td><td>Welke programma's hebben extra capabilities?</td><td><code>getcap -r / 2&gt;/dev/null</code></td></tr>
            <tr><td>6</td><td>Wat draait er automatisch, en als wie?</td><td><code>cat /etc/crontab</code>, <code>systemctl list-timers</code></td></tr>
            <tr><td>7</td><td>Kan ik iets schrijven wat root uitvoert?</td><td><code>ls -l</code> op scripts en mappen in het PATH</td></tr>
            <tr><td>8</td><td>Liggen er wachtwoorden rond?</td><td><code>cat ~/.bash_history</code>, <code>find / -name "*.bak"</code>, <code>grep -ri pass /var/www</code></td></tr>
            <tr><td>9</td><td>Zijn er gedeelde mappen of groepen die root-gelijk zijn?</td><td><code>cat /etc/exports</code>, groepen <code>docker</code>/<code>lxd</code></td></tr>
            <tr><td>10</td><td>Staan gevoelige bestanden te open?</td><td><code>ls -l /etc/passwd</code>, <code>ls -l /etc/shadow</code></td></tr>
          </tbody>
        </table>

        <h3>Stap 1 tot en met 3: wie, wat en waarop</h3>
        <p><code>id</code> laat je gebruikersnummer (uid) en al je <strong>groepen</strong> zien. Lees die regel echt:
        sommige groepen zijn in de praktijk gelijk aan root (daarover meer in taak 4). <code>sudo -l</code> toont welke
        opdrachten je als een andere gebruiker mag draaien, vaak root, soms zonder wachtwoord (<code>NOPASSWD</code>).
        Een regel als "mag één dienst herstarten" is meestal onschuldig; een regel die een editor, een pager of een
        scripttaal als root start, is dat niet, omdat zulke programma's zelf weer andere opdrachten kunnen starten.</p>
        <p>Met <code>uname -a</code> en <code>/etc/os-release</code> zie je de kernelversie en distributie. Een
        ongepatchte kernel kan een bekende lokale kwetsbaarheid bevatten (denk aan Dirty Pipe, CVE-2022-0847, of
        PwnKit in pkexec, CVE-2021-4034). Kernel-exploits zijn wel de <em>laatste</em> optie: ze kunnen een server laten
        crashen, en een productieserver platleggen is schade, geen bevinding. Noteer de versie, vergelijk met bekende
        lekken en bespreek het met je opdrachtgever voordat je zoiets ooit zou proberen.</p>

        <h3>Hulpmiddelen: handig, maar je moet ze kunnen lezen</h3>
        <ul>
          <li><strong>LinPEAS</strong> (uit het PEASS-ng-project) loopt deze checklist automatisch af en kleurt
          opvallende resultaten. Handig, maar luidruchtig en met veel ruis: wie de uitvoer niet kan duiden, ziet door de
          rode regels het echte probleem niet.</li>
          <li><strong>pspy</strong> kijkt zonder rootrechten welke processen er starten. Zo zie je een cronjob van root
          die je in <code>/etc/crontab</code> niet kon lezen.</li>
          <li><strong>GTFOBins</strong> is een naslagwerk: per standaardprogramma staat erin wat het kan als het via
          sudo, SUID of een capability met te veel rechten draait. Je gebruikt het om een vondst te <em>beoordelen</em>
          ("is dit programma gevaarlijk met deze rechten?"), niet als knip-en-plakboek.</li>
        </ul>

        <div class="callout warn"><strong>Let op:</strong> deze checklist gebruik je alleen in je eigen lab of op
        systemen waarvoor je schriftelijke toestemming hebt. Zonder toestemming is binnendringen en rechten verhogen
        computervredebreuk (art. 138ab Sr).</div>
        <p>In het lab hiernaast staat een spiekbrief met Linux-opdrachten. Gebruik hem als je de rest van de room doet.</p>
      `,
      lab: { type: 'cheatsheet', category: 'linux' },
      questions: [
        { q: 'Welke opdracht laat zien welke opdrachten jij als root (of als andere gebruiker) mag draaien?', answer: ['sudo -l'],
          hints: ['Het is een optie van het programma waarmee je opdrachten als een ander uitvoert.', 'De optie is één letter en staat voor "list".'],
          wrong: { 'sudo': 'Dat is het programma zelf; gevraagd is de optie die je rechten opsomt.', 'id': 'id toont je uid en groepen, niet je sudo-regels.' },
          explain: 'sudo -l (list) toont de sudo-regels die voor jou gelden, inclusief NOPASSWD-regels.' },
        { q: 'Je ziet dat de kernel twee jaar niet is bijgewerkt. Wat is de professionele volgende stap?', options: [
            'Meteen een kernel-exploit van internet draaien om het te bewijzen',
            'De versie noteren, vergelijken met bekende lekken, eerst de rest van de checklist afmaken en een kernel-exploit alleen na overleg met de opdrachtgever overwegen',
            'De server herstarten zodat de nieuwe kernel laadt',
            'Niets: de kernelversie is nooit relevant'],
          answer: 1,
          wrong: { 0: 'Een kernel-exploit kan de server laten crashen; op productie is dat schade. Bovendien weet je niet wat code van internet precies doet.', 2: 'Herstarten van een systeem van de klant is niet aan jou en valt enorm op.', 3: 'Een verouderde kernel is wel degelijk een bevinding, alleen is misbruik ervan riskant.' },
          why: 'Een pentester die een productieserver laat crashen, heeft de klant meer schade gedaan dan een aanvaller zou hebben gedaan. Instellingsfouten vind je veiliger en vaker.',
          explain: 'Noteer en rapporteer de verouderde kernel; misbruik ervan is de laatste optie en vraagt overleg.' },
        { q: 'Welk hulpmiddel laat je zonder rootrechten zien welke processen er starten, zodat je een verborgen cronjob van root kunt ontdekken?', answer: ['pspy'],
          hints: ['Het is een "process spy".', 'De naam is vier letters, begint met ps.'],
          wrong: { 'linpeas': 'LinPEAS loopt de checklist af, maar kijkt niet live mee naar processen die later starten.', 'gtfobins': 'GTFOBins is een naslagwerk, geen programma dat processen bekijkt.' },
          explain: 'pspy volgt nieuwe processen zonder rootrechten en laat zo zien wat cron of systemd op de achtergrond start.' },
      ],
    },
    {
      title: 'Taak 2 — SUID, SGID en capabilities',
      content: `
        <p>Normaal draait een programma met de rechten van wie het start. De <strong>SUID-bit</strong> (set user ID)
        verandert dat: het programma draait dan als zijn <em>eigenaar</em>. Dat is soms nodig. <code>passwd</code> moet
        als root draaien om jouw wachtwoord in <code>/etc/shadow</code> te kunnen wijzigen. De <strong>SGID-bit</strong>
        doet hetzelfde voor de groep: <code>crontab</code> draait bijvoorbeeld met de groep <code>crontab</code>.</p>
        <p>In <code>ls -l</code> zie je de SUID-bit als een <code>s</code> op de plek van de x van de eigenaar:</p>
        <pre><code>-rwsr-xr-x 1 root root   68248 mrt 23  2023 /usr/bin/passwd
-rwxr-sr-x 1 root crontab 43568 feb 22  2023 /usr/bin/crontab</code></pre>
        <p>In octale notatie is SUID een 4 vóór de gewone rechten (<code>4755</code>), SGID een 2 (<code>2755</code>).
        Daarom zoek je ze met <code>find / -perm -4000 -type f 2&gt;/dev/null</code> en <code>-perm -2000</code>. Het
        stukje <code>2&gt;/dev/null</code> gooit de "Permission denied"-meldingen weg.</p>

        <h3>Normaal of afwijkend?</h3>
        <p>Op een standaard Debian of Ubuntu vind je altijd dezelfde rij: <code>passwd</code>, <code>su</code>,
        <code>sudo</code>, <code>mount</code>, <code>umount</code>, <code>chsh</code>, <code>chfn</code>,
        <code>newgrp</code>, <code>gpasswd</code> en een paar helpers onder <code>/usr/lib</code>. Die horen er. Wat je
        zoekt, is de <strong>afwijking</strong>: een SUID-bit op een programma dat andere opdrachten kan starten (een
        editor, een scripttaal, <code>find</code>), of op een zelfgebouwd programma in <code>/usr/local/bin</code> of
        <code>/opt</code>. Dat laatste is extra verdacht als het intern een ander programma aanroept <em>zonder volledig
        pad</em>: dan bepaalt de PATH-variabele van de aanroeper welk programma er werkelijk start, en die heb jij in de
        hand. Met <code>strings</code> zie je vaak al welke opdrachten zo'n programma gebruikt.</p>

        <h3>Capabilities: root in stukjes</h3>
        <p>Linux kan rootrechten opknippen in <strong>capabilities</strong>. <code>ping</code> heeft bijvoorbeeld alleen
        <code>cap_net_raw</code> nodig om ruwe netwerkpakketten te maken; dat is veiliger dan een volle SUID-bit. Je ziet
        ze met <code>getcap -r / 2&gt;/dev/null</code>, in de vorm <code>/usr/bin/ping cap_net_raw=ep</code>. Een paar
        capabilities zijn in de praktijk gelijk aan root:</p>
        <ul>
          <li><code>cap_setuid</code>: het programma mag zijn eigen uid veranderen, dus ook naar 0 (root). Op een
          scripttaal als Python of Perl is dat een open deur.</li>
          <li><code>cap_dac_read_search</code> en <code>cap_dac_override</code>: bestandsrechten negeren, dus bijvoorbeeld
          <code>/etc/shadow</code> lezen of schrijven.</li>
          <li><code>cap_sys_admin</code>: zo breed dat het bijna volledige root is.</li>
        </ul>

        <h3>Waarom het misgaat, en de fix</h3>
        <p>De oorzaak is bijna altijd gemak: een ontwikkelaar wilde dat een script als root kon draaien en zette een
        bit of capability "voor nu". Het advies aan de beheerder:</p>
        <ul>
          <li>Haal de bit of capability weg waar hij niet nodig is (<code>chmod u-s</code>, <code>setcap -r</code>).</li>
          <li>Geef nooit SUID of <code>cap_setuid</code> aan interpreters, editors of programma's die opdrachten kunnen starten.</li>
          <li>Laat eigen hulpprogramma's andere programma's met een <em>absoluut</em> pad aanroepen, en liever via een
          beperkte sudo-regel dan met SUID.</li>
          <li>Leg een basislijst vast van verwachte SUID-bestanden en capabilities en controleer periodiek op afwijkingen
          (bijvoorbeeld met AIDE of auditd).</li>
        </ul>
        <p>In ATT&amp;CK valt misbruik van de SUID- of SGID-bit onder <strong>T1548.001 Setuid and Setgid</strong>.</p>
        <p>Speel in het lab met de rechten: zet de SUID-bit aan en uit en kijk hoe het octale getal en de
        <code>rwx</code>-notatie meeveranderen.</p>
      `,
      lab: { type: 'chmod', mode: '4755' },
      questions: [
        { q: 'Welk octaal getal hoort bij -rwsr-xr-x?', answer: ['4755'],
          hints: ['De gewone rechten rwxr-xr-x zijn 755.', 'De s op de plek van de x van de eigenaar is SUID; die voegt vooraan een cijfer toe.', 'SUID is 4, dus 4 gevolgd door 755.'],
          wrong: { '755': 'Dat zijn alleen de gewone rechten; de SUID-bit komt er als extra cijfer vóór.', '2755': '2 is SGID; hier staat de s bij de eigenaar, dus SUID.' },
          explain: 'SUID = 4, plus rwxr-xr-x = 755, samen 4755.' },
        { q: 'Je vindt /usr/bin/passwd met de SUID-bit. Is dat een bevinding?', options: [
            'Ja, elke SUID-bit is een kritieke bevinding',
            'Nee, passwd hoort die bit te hebben om /etc/shadow te kunnen bijwerken; je zoekt naar afwijkingen van de standaardlijst',
            'Ja, want passwd kan wachtwoorden lezen',
            'Nee, want SUID werkt niet meer op moderne Linux'],
          answer: 1,
          wrong: { 0: 'Dan zou elk Linux-systeem kritiek zijn. Het gaat om bits die er niet horen.', 2: 'passwd wijzigt alleen jouw eigen wachtwoord; met de SUID-bit is niets mis.', 3: 'SUID werkt gewoon; daarom is een verkeerd gezette bit juist gevaarlijk.' },
          why: 'Wie elke SUID-bit als bevinding rapporteert, verliest het vertrouwen van de beheerder. Het onderscheid tussen normaal en afwijkend is de vaardigheid.',
          explain: 'passwd, su, sudo, mount en dergelijke horen SUID te zijn. Verdacht zijn interpreters, editors en zelfgebouwde programma\'s.' },
        { q: 'Welke capability op een Python-interpreter maakt die in de praktijk gelijk aan root, omdat het programma zijn uid mag veranderen?', answer: ['cap_setuid', 'cap_setuid=ep', 'cap_setuid+ep'],
          hints: ['Het gaat om het veranderen van de user ID.', 'De naam begint met cap_ en eindigt op het Engelse "set user ID".'],
          wrong: { 'cap_net_raw': 'Die mag alleen ruwe netwerkpakketten maken, zoals ping; geen weg naar root.', 'cap_net_bind_service': 'Die mag alleen poorten onder 1024 openen.' },
          explain: 'cap_setuid laat een proces zijn uid wijzigen, ook naar 0. Op een scripttaal is dat direct root.' },
      ],
    },
    {
      title: 'Taak 3 — Geplande taken, schrijfbare scripts en PATH',
      content: `
        <p>Een geplande taak is als een schoonmaker die elke nacht met de loper van het gebouw rondgaat en een lijstje
        afwerkt. Kun jij dat lijstje stiekem aanvullen, dan doet de schoonmaker met zijn loper wat jij opschreef. Dat is
        precies het risico van een <strong>cronjob of systemd-timer</strong> die als root draait.</p>

        <h3>Waar kijk je?</h3>
        <ul>
          <li><code>cat /etc/crontab</code> en de bestanden in <code>/etc/cron.d/</code>: de systeemtaken, met per regel
          de gebruiker waaronder ze draaien.</li>
          <li><code>crontab -l</code>: alleen <em>jouw eigen</em> taken. Leeg betekent niet dat er niets draait.</li>
          <li><code>systemctl list-timers</code>: de moderne opvolger van cron. Bij elke timer hoort een
          <code>.service</code>-bestand met de opdracht (<code>ExecStart</code>) en de gebruiker (<code>User=</code>).</li>
          <li><strong>pspy</strong>: voor taken die je niet kunt lezen maar wel ziet starten.</li>
        </ul>

        <h3>Wanneer wordt een taak een probleem?</h3>
        <p>Een taak die als root draait, is op zich normaal. Het wordt pas een probleem als <strong>jij invloed hebt op wat
        hij uitvoert</strong>. Er zijn drie klassieke vormen:</p>
        <ol>
          <li><strong>Het script zelf is schrijfbaar.</strong> <code>ls -l</code> toont dan bijvoorbeeld
          <code>-rwxrwxrwx root root</code>: iedereen mag het aanpassen, en root voert het uit.</li>
          <li><strong>De map is schrijfbaar.</strong> Ook als het script netjes van root is, kun je in een schrijfbare map
          het bestand vervangen of een bestand neerzetten dat het script inleest.</li>
          <li><strong>Het PATH wijst eerst naar een schrijfbare map.</strong> Roept een script <code>gzip</code> aan in
          plaats van <code>/usr/bin/gzip</code>, dan zoekt de shell <code>gzip</code> in de mappen van het PATH, van links
          naar rechts. Staat er vooraan een map waar iedereen in mag schrijven, dan wint het bestand dat daar het eerst
          staat. In <code>/etc/crontab</code> staat het PATH voor alle taken bovenaan het bestand.</li>
        </ol>
        <p>Er is nog een vierde, subtielere vorm: een script dat een <strong>jokerteken</strong> (<code>*</code>) doorgeeft
        aan een programma als <code>tar</code>. De shell vult het jokerteken aan met bestandsnamen, en een bestandsnaam die
        op een optie lijkt, wordt door het programma als optie gelezen. Het principe om te onthouden: invoer die jij
        controleert (hier bestandsnamen) mag nooit als instructie worden gelezen. GTFOBins en HackTricks beschrijven de
        details; voor de beheerder is de fix <code>--</code> vóór de bestandsnamen of een expliciete lijst.</p>

        <h3>Voorbeeld: lezen wat er staat</h3>
        <pre><code>SHELL=/bin/sh
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin

*/10 * * * *  root    /usr/local/bin/back-up.sh
0 2 * * *     www-data /var/www/app/opruimen.sh</code></pre>
        <p>De eerste taak draait elke tien minuten als root, de tweede om 02:00 als <code>www-data</code>. Je controleert
        dus van <code>back-up.sh</code> de rechten van het bestand <em>en</em> van de map, en je kijkt welke programma's
        het zonder pad aanroept. De tweede taak geeft hooguit www-data-rechten; dat is een kleinere bevinding.</p>

        <h3>De fix voor de beheerder</h3>
        <ul>
          <li>Scripts en hun mappen die root uitvoert: eigenaar root, rechten hooguit <code>755</code>, nooit schrijfbaar
          voor groep of iedereen.</li>
          <li>Absolute paden in scripts, en een PATH in <code>/etc/crontab</code> zonder mappen die anderen kunnen
          beschrijven.</li>
          <li>Laat een taak draaien als de minst bevoorrechte gebruiker die het werk kan doen, niet standaard als root.</li>
          <li>Bewaak wijzigingen aan cron- en timerbestanden (auditd of file-integrity-monitoring).</li>
        </ul>
        <p>ATT&amp;CK: <strong>T1053.003 Cron</strong> (en T1053.006 Systemd Timers) voor taken als aanvalsmiddel; een
        gekaapt programma via het zoekpad valt onder <strong>T1574.007 Path Interception by PATH Environment
        Variable</strong>.</p>
      `,
      questions: [
        { q: 'Je typt crontab -l en krijgt "no crontab for mvos". Wat concludeer je?', options: [
            'Er draaien geen geplande taken op dit systeem',
            'Alleen dat jij zelf geen taken hebt; systeemtaken staan in /etc/crontab, /etc/cron.d en de systemd-timers',
            'Dat cron uitgeschakeld is',
            'Dat je geen rechten hebt om taken te zien, dus je stopt met deze stap'],
          answer: 1,
          wrong: { 0: 'crontab -l toont alleen de taken van jouw gebruiker. Systeemtaken mis je zo.', 2: 'Cron kan prima draaien; jij hebt alleen geen eigen taken.', 3: '/etc/crontab is meestal gewoon leesbaar, en pspy toont de rest.' },
          explain: 'crontab -l is per gebruiker. Kijk ook in /etc/crontab, /etc/cron.d/ en systemctl list-timers.' },
        { q: 'Een root-cronscript roept gzip aan zonder pad. Het PATH in /etc/crontab begint met /opt/tools, en die map is drwxrwxrwx. Waarom is dat gevaarlijk?', options: [
            'Omdat gzip trager wordt',
            'Omdat de shell gzip eerst in /opt/tools zoekt; wie daar een eigen bestand met die naam neerzet, laat root dat uitvoeren',
            'Omdat het script daardoor niet meer draait',
            'Het is niet gevaarlijk zolang het script zelf van root is'],
          answer: 1,
          wrong: { 0: 'Snelheid speelt geen rol; het gaat om welk programma er gestart wordt.', 2: 'Het script draait gewoon, alleen mogelijk met het verkeerde programma.', 3: 'Juist niet: het script is wel van root, maar het zoekpad wijst naar een map die iedereen kan beschrijven.' },
          why: 'Deze fout zie je vaak bij ontwikkelaars die een eigen gereedschapsmap vooraan in het PATH zetten. Het script ziet er veilig uit, maar het zoekpad niet.',
          explain: 'Het PATH wordt van links naar rechts doorzocht. Een schrijfbare map vooraan laat iedereen bepalen wat "gzip" is.' },
        { q: 'Welke systemd-opdracht toont de geplande timers, de moderne tegenhanger van cron?', answer: ['systemctl list-timers', 'systemctl list-timers --all'],
          hints: ['Het is een systemctl-subopdracht.', 'list-... gevolgd door het Engelse woord voor timers.'],
          wrong: { 'crontab -l': 'Dat toont alleen jouw eigen cronjobs, geen systemd-timers.', 'systemctl list-units': 'Die toont alle units; voor geplande taken is er een aparte subopdracht.' },
          explain: 'systemctl list-timers toont wanneer elke timer de volgende keer afgaat en welke service hij start.' },
      ],
    },
    {
      title: 'Taak 4 — Wachtwoorden, NFS, groepen en bestandsrechten',
      content: `
        <p>De laatste vier vakjes van de checklist gaan niet over programma's die te veel mogen, maar over
        <strong>informatie en lidmaatschappen</strong> die te ruim zijn.</p>

        <h3>Wachtwoorden in config, geschiedenis en back-ups</h3>
        <p>Beheerders en ontwikkelaars laten sporen achter. Kijk in:</p>
        <ul>
          <li><code>~/.bash_history</code>: wie ooit <code>mysql -u app -pGeheim123</code> typte, heeft dat wachtwoord
          in zijn geschiedenis staan.</li>
          <li>Configuratiebestanden van applicaties: <code>.env</code>, <code>wp-config.php</code>,
          <code>config.php</code>, <code>application.yml</code>. Zoek breed met <code>grep -ri pass /var/www</code>.</li>
          <li>Back-ups en kopieën: <code>find / -name "*.bak"</code>, <code>*.old</code>, <code>*~</code>. Een
          <code>.env.bak</code> is vaak vergeten nadat het origineel werd opgeruimd.</li>
        </ul>
        <p>Een gevonden databasewachtwoord is vaak meer waard dan het lijkt: <strong>hergebruik</strong> van wachtwoorden
        tussen database, applicatie en serveraccounts is nog steeds een van de meest voorkomende routes naar root.
        ATT&amp;CK: <strong>T1552.001 Credentials In Files</strong>. De fix: geheimen in een kluis (vault) of
        omgevingsvariabelen van de dienst, geen kopieën in webmappen, <code>HISTCONTROL</code>/<code>HISTIGNORE</code>
        voor beheerders, en unieke wachtwoorden per dienst.</p>

        <h3>NFS met no_root_squash</h3>
        <p>NFS deelt mappen over het netwerk. Standaard staat <strong>root_squash</strong> aan: wie op de client root is,
        wordt op de share behandeld als de onbevoegde gebruiker <code>nobody</code>. Staat in <code>/etc/exports</code>
        de optie <code>no_root_squash</code>, dan blijft root van de client ook root op de share. Iemand die root is op
        een machine die de share mag koppelen (bijvoorbeeld zijn eigen laptop in hetzelfde netwerk), kan dan bestanden
        met root als eigenaar en een SUID-bit op de share zetten. Op de server zijn dat daarna gewoon SUID-root-programma's.
        De fix: <code>root_squash</code> laten staan (of <code>all_squash</code>), de share alleen aan specifieke hosts
        geven en waar het kan <code>nosuid</code> op de client.</p>

        <h3>De groepen docker en lxd</h3>
        <p>Lid zijn van de groep <code>docker</code> klinkt onschuldig ("ik mag containers starten"), maar wie containers
        mag starten, mag ook een container starten waarin het bestandssysteem van de host is gekoppeld, als root. De
        Docker-documentatie zegt het zelf: de groep docker geeft rechten die gelijkstaan aan root. Voor <code>lxd</code>
        geldt hetzelfde. In ATT&amp;CK valt het uitbreken naar de host onder <strong>T1611 Escape to Host</strong>. De fix:
        alleen beheerders in die groepen, of <em>rootless</em> Docker of Podman gebruiken.</p>

        <h3>Gevoelige bestandsrechten</h3>
        <table>
          <thead><tr><th>Bestand</th><th>Normaal</th><th>Fout</th><th>Waarom erg</th></tr></thead>
          <tbody>
            <tr><td><code>/etc/passwd</code></td><td><code>-rw-r--r-- root root</code> (644)</td><td>schrijfbaar voor anderen</td><td>Je kunt een account toevoegen of wijzigen met uid 0, of een wachtwoordhash direct in het bestand zetten.</td></tr>
            <tr><td><code>/etc/shadow</code></td><td><code>-rw-r----- root shadow</code> (640)</td><td>leesbaar voor iedereen</td><td>Alle wachtwoordhashes liggen op straat en zijn offline te kraken.</td></tr>
            <tr><td><code>/etc/sudoers</code></td><td><code>-r--r----- root root</code> (440)</td><td>schrijfbaar</td><td>Je kunt jezelf elke sudo-regel geven.</td></tr>
          </tbody>
        </table>
        <p>Een leesbare <code>/etc/shadow</code> leidt je naar de room over hashes kraken; de hashes zijn daar meestal
        <code>$y$</code> (yescrypt, standaard op Debian 11+ en Ubuntu 22.04+) of <code>$6$</code> (sha512crypt). Beide
        zijn bewust traag, dus alleen zwakke wachtwoorden vallen.</p>

        <div class="callout tip"><strong>Tip:</strong> noteer ook wat <em>goed</em> is. "/etc/shadow heeft de juiste
        rechten" is nuttige informatie voor de beheerder en laat zien dat je het gecontroleerd hebt.</div>
      `,
      questions: [
        { q: 'Welke optie in /etc/exports zorgt ervoor dat root van de client ook root blijft op de NFS-share?', answer: ['no_root_squash'],
          hints: ['De standaard heet root_squash.', 'Het is de ontkenning van de standaardoptie.'],
          wrong: { 'root_squash': 'Dat is juist de veilige standaard: root wordt dan nobody.', 'all_squash': 'all_squash maakt iedereen nobody; dat is nog strenger.' },
          explain: 'no_root_squash schakelt de bescherming uit, zodat root van een client volledige rootrechten op de share heeft.' },
        { q: 'id toont groups=1001(mvos),998(docker). Waarom is dat een bevinding?', options: [
            'Omdat de groep docker containers langzamer maakt',
            'Omdat wie containers mag starten de host kan koppelen in een container als root; de groep is in de praktijk gelijk aan root',
            'Omdat groepsnummers boven 900 verboden zijn',
            'Het is geen bevinding; docker draait geïsoleerd'],
          answer: 1,
          wrong: { 0: 'Snelheid heeft er niets mee te maken.', 2: 'Het nummer zegt niets; de rechten van de groep tellen.', 3: 'Containers zijn geen beveiligingsgrens tegen iemand die de Docker-daemon mag besturen.' },
          why: 'Ontwikkelaars worden vaak aan de groep docker toegevoegd "zodat ze geen sudo hoeven te typen". Daarmee krijgen ze ongemerkt volledige root.',
          explain: 'De Docker-daemon draait als root. Wie hem mag besturen, kan een container starten met het bestandssysteem van de host en zo root worden.' },
        { q: 'Welke rechten (octaal) hoort /etc/shadow op Debian te hebben?', answer: ['640', '0640'],
          hints: ['Root mag lezen en schrijven, de groep shadow alleen lezen.', 'Iedereen anders: niets. Reken rw- r-- --- om.'],
          wrong: { '644': 'Dan kan iedereen de hashes lezen; zo hoort /etc/passwd, niet /etc/shadow.', '600': 'Kan ook voorkomen op andere distributies, maar Debian geeft de groep shadow leesrecht: 640.' },
          explain: 'rw-r----- is 640: root leest en schrijft, de groep shadow leest, de rest niets.' },
      ],
    },
    {
      title: 'Taak 5 — Enumereer web01',
      tryFirst: true,
      intro: `<p>Je hebt via een getekende opdracht een SSH-sessie als de ontwikkelaar <code>mvos</code> op <strong>web01</strong>
        van Duinvaart Webdiensten (fictief). De vraag van de klant: "Hoe ver komt iemand met een gewoon account?" Werk de
        checklist uit taak 1 af in de terminal. Je hoeft niets te misbruiken; vind de zwakke plekken en de vlaggen die
        onderweg in bestanden staan. Probeer het eerst zelf; de uitleg met de opdrachten staat hieronder.</p>`,
      content: `
        <p>Werk de checklist van boven naar beneden af. Deze opdrachten werken in de terminal (typ ze precies zo):</p>
        <ol>
          <li><strong>Identiteit:</strong> <code>id</code>, <code>sudo -l</code></li>
          <li><strong>Systeem:</strong> <code>uname -a</code>, <code>cat /etc/os-release</code></li>
          <li><strong>SUID/SGID:</strong> <code>find / -perm -4000 -type f 2&gt;/dev/null</code>,
          <code>find / -perm -2000 -type f 2&gt;/dev/null</code>, daarna <code>ls -l /usr/local/bin</code> en
          <code>strings /usr/local/bin/logviewer</code></li>
          <li><strong>Capabilities:</strong> <code>getcap -r / 2&gt;/dev/null</code></li>
          <li><strong>Geplande taken:</strong> <code>crontab -l</code>, <code>cat /etc/crontab</code>,
          <code>systemctl list-timers</code>, <code>ls -l /opt</code>, <code>ls -l /opt/scripts</code>,
          <code>cat /opt/scripts/opschonen.sh</code>, <code>cat /usr/local/sbin/logrotatie.sh</code></li>
          <li><strong>PATH:</strong> <code>echo $PATH</code></li>
          <li><strong>Wachtwoorden:</strong> <code>cat ~/.bash_history</code>, <code>find / -name "*.bak"</code>,
          <code>grep -ri pass /var/www</code></li>
          <li><strong>NFS en groepen:</strong> <code>cat /etc/exports</code>, <code>docker ps</code></li>
          <li><strong>Bestandsrechten:</strong> <code>ls -l /etc/passwd</code>, <code>ls -l /etc/shadow</code>,
          <code>cat /etc/shadow</code></li>
        </ol>
        <p>Let op de valse sporen. De sudo-regel laat je één dienst herstarten; kijk met
        <code>cat /etc/systemd/system/portaal.service</code> als welke gebruiker die dienst draait voordat je er iets van
        vindt. De timer <code>portaal-sync</code> draait ook, maar als wie? Een vondst is pas een bevinding als hij je
        meer rechten geeft dan je al hebt.</p>
        <div class="callout info"><strong>Werkwijze:</strong> houd een lijstje bij met per vondst: wat zag je, welke
        opdracht liet het zien, en waarom is het (g)een risico. Dat lijstje wordt in taak 6 je rapport.</div>
      `,
      lab: {
        type: 'terminal',
        user: 'mvos',
        host: 'web01',
        home: '/home/mvos',
        cwd: '/home/mvos',
        motd: 'Duinvaart Webdiensten · web01 (fictief, oefenomgeving). Ingelogd als mvos via SSH. Typ help voor de ingebouwde opdrachten; de checklist-opdrachten staan in de taak.',
        fs: {
          '/home/mvos/notities.txt': 'TODO deze week\n- portaal-sync timer nalopen (draait die nog?)\n- .env.bak weggooien na de migratie!!\n- /opt/tools opruimen, daar staat van alles\n',
          '/home/mvos/.bash_history': 'ls -la\ncd /var/www/portaal\ngit pull\nsudo systemctl restart portaal.service\nmysql -h 10.10.20.15 -u portaal -pKade!Portaal2025\ndocker ps\ndocker compose up -d\nls -l /opt/tools\nvim /usr/local/sbin/logrotatie.sh\nexit\n',
          '/home/mvos/.profile': '# ~/.profile\nif [ -d "$HOME/bin" ] ; then\n    PATH="$HOME/bin:$PATH"\nfi\n',
          '/etc/os-release': 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\nNAME="Debian GNU/Linux"\nVERSION_ID="12"\nVERSION="12 (bookworm)"\nVERSION_CODENAME=bookworm\nID=debian\n',
          '/etc/crontab': '# /etc/crontab: system-wide crontab\nSHELL=/bin/sh\nPATH=/opt/tools:/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin\n\n# m h dom mon dow user  command\n17 *    * * *   root    cd / && run-parts --report /etc/cron.hourly\n*/5 *   * * *   root    /opt/scripts/opschonen.sh\n30 3    * * *   root    /usr/local/sbin/logrotatie.sh\n',
          '/etc/cron.d/e2scrub_all': '30 3 * * 0 root test -e /run/systemd/system || SERVICE_MODE=1 /usr/lib/x86_64-linux-gnu/e2fsprogs/e2scrub_all_cron\n',
          '/etc/exports': '# /etc/exports: the access control list for filesystems which may be exported\n/srv/exports/back-ups  10.10.20.0/24(rw,sync,no_subtree_check,no_root_squash)\n',
          '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nportaal:x:999:999:Portaal dienst:/var/www/portaal:/usr/sbin/nologin\nmvos:x:1001:1001:Mila Vos,,,:/home/mvos:/bin/bash\n',
          '/etc/shadow': 'root:$y$j9T$....\n',
          '/etc/systemd/system/portaal.service': '[Unit]\nDescription=Duinvaart klantportaal (Node)\nAfter=network.target\n\n[Service]\nUser=portaal\nGroup=portaal\nWorkingDirectory=/var/www/portaal\nExecStart=/usr/bin/node /var/www/portaal/server.js\nRestart=on-failure\n\n[Install]\nWantedBy=multi-user.target\n',
          '/etc/systemd/system/portaal-sync.service': '[Unit]\nDescription=Synchroniseer uploads naar de opslag\n\n[Service]\nType=oneshot\nUser=www-data\nExecStart=/opt/scripts/sync.sh\n',
          '/etc/systemd/system/portaal-sync.timer': '[Timer]\nOnCalendar=*:0/10\n\n[Install]\nWantedBy=timers.target\n',
          '/opt/scripts/opschonen.sh': '#!/bin/bash\n# Opschonen tijdelijke uploads van het portaal\n# draait elke 5 minuten als root via /etc/crontab\n# beheer-ID: NM{schrijfbaar_cronscript}\nfind /var/www/portaal/tmp -type f -mmin +60 -delete\n',
          '/opt/scripts/sync.sh': '#!/bin/bash\n# draait als www-data via portaal-sync.timer\nrsync -a /var/www/portaal/uploads/ /srv/exports/back-ups/uploads/\n',
          '/opt/tools/leesmij.txt': 'Gedeelde map voor hulpscripts van het ontwikkelteam.\nIedereen mag hier schrijven (tijdelijk, tot de deploy-pipeline af is).\n',
          '/usr/local/sbin/logrotatie.sh': '#!/bin/sh\n# Nachtelijke rotatie van de portaallogs\nfor f in /var/log/portaal/*.log.1; do\n  gzip -9 "$f"\ndone\n',
          '/usr/local/bin/logviewer': '\u007fELF\u0002\u0001\u0001\n/lib64/ld-linux-x86-64.so.2\nsetuid\nsystem\nlibc.so.6\nGLIBC_2.34\nlogviewer v0.3 - toont de laatste regels van het portaallog\ntail -n 20 /var/log/portaal/portaal.log\n;*3$"\n',
          '/usr/bin/passwd': '\u007fELF',
          '/usr/bin/sudo': '\u007fELF',
          '/usr/bin/su': '\u007fELF',
          '/usr/bin/python3.11': '\u007fELF',
          '/usr/bin/tail': '\u007fELF',
          '/usr/bin/gzip': '\u007fELF',
          '/var/www/portaal/.env.bak': '# kopie van .env voor de migratie, daarna weggooien\nDB_HOST=10.10.20.15\nDB_USER=portaal\nDB_PASS=Kade!Portaal2025\nADMIN_MAIL=beheer@duinvaart.nm.lab\n# controle-ID: NM{wachtwoord_in_backup}\n',
          '/var/www/portaal/.env': 'DB_HOST=10.10.20.15\nDB_USER=portaal\nDB_PASS_FILE=/run/secrets/db_pass\n',
          '/var/www/portaal/server.js': '// Duinvaart klantportaal\nconst express = require("express");\n',
          '/var/log/portaal/portaal.log': '2026-12-17T14:02:11Z GET / 200\n2026-12-17T14:02:15Z POST /login 302\n',
          '/srv/exports/back-ups/leesmij.txt': 'Back-upshare, via NFS gekoppeld door backup01 (10.10.20.30).\n',
        },
        denied: ['/root', '/etc/shadow', '/var/backups'],
        modes: {
          '/usr/bin/passwd': '-rwsr-xr-x',
          '/usr/bin/sudo': '-rwsr-xr-x',
          '/usr/bin/su': '-rwsr-xr-x',
          '/usr/bin/python3.11': '-rwxr-xr-x',
          '/usr/bin/tail': '-rwxr-xr-x',
          '/usr/bin/gzip': '-rwxr-xr-x',
          '/usr/local/bin/logviewer': '-rwsr-xr-x',
          '/usr/local/sbin/logrotatie.sh': '-rwxr-xr-x',
          '/opt/scripts': 'drwxr-xr-x',
          '/opt/tools': 'drwxrwxrwx',
          '/opt/scripts/opschonen.sh': '-rwxrwxrwx',
          '/opt/scripts/sync.sh': '-rwxr-xr-x',
          '/opt/tools/leesmij.txt': '-rw-rw-rw-',
        },
        owners: {
          '/usr/bin/passwd': 'root', '/usr/bin/sudo': 'root', '/usr/bin/su': 'root', '/usr/bin/python3.11': 'root',
          '/usr/bin/tail': 'root', '/usr/bin/gzip': 'root', '/usr/local/bin/logviewer': 'root',
          '/usr/local/sbin/logrotatie.sh': 'root', '/opt/scripts': 'root', '/opt/tools': 'root',
          '/opt/scripts/opschonen.sh': 'root', '/opt/scripts/sync.sh': 'root', '/opt/tools/leesmij.txt': 'mvos',
        },
        commands: {
          'id': 'uid=1001(mvos) gid=1001(mvos) groups=1001(mvos),998(docker)',
          'sudo -l': 'Matching Defaults entries for mvos on web01:\n    env_reset, mail_badpass, secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\\:/sbin\\:/bin, use_pty\n\nUser mvos may run the following commands on web01:\n    (root) NOPASSWD: /usr/bin/systemctl restart portaal.service',
          'uname -a': 'Linux web01 6.1.0-28-amd64 #1 SMP PREEMPT_DYNAMIC Debian 6.1.119-1 (2024-11-22) x86_64 GNU/Linux',
          'find / -perm -4000 -type f 2>/dev/null': '/usr/bin/chfn\n/usr/bin/chsh\n/usr/bin/gpasswd\n/usr/bin/mount\n/usr/bin/newgrp\n/usr/bin/passwd\n/usr/bin/su\n/usr/bin/sudo\n/usr/bin/umount\n/usr/lib/dbus-1.0/dbus-daemon-launch-helper\n/usr/lib/openssh/ssh-keysign\n/usr/local/bin/logviewer',
          'find / -perm -u=s -type f 2>/dev/null': '/usr/bin/chfn\n/usr/bin/chsh\n/usr/bin/gpasswd\n/usr/bin/mount\n/usr/bin/newgrp\n/usr/bin/passwd\n/usr/bin/su\n/usr/bin/sudo\n/usr/bin/umount\n/usr/lib/dbus-1.0/dbus-daemon-launch-helper\n/usr/lib/openssh/ssh-keysign\n/usr/local/bin/logviewer',
          'find / -perm -4000 -type f': 'find: \'/root\': Permission denied\nfind: \'/var/backups\': Permission denied\n/usr/bin/chfn\n/usr/bin/chsh\n/usr/bin/gpasswd\n/usr/bin/mount\n/usr/bin/newgrp\n/usr/bin/passwd\n/usr/bin/su\n/usr/bin/sudo\n/usr/bin/umount\n/usr/lib/dbus-1.0/dbus-daemon-launch-helper\n/usr/lib/openssh/ssh-keysign\n/usr/local/bin/logviewer\n(tip: met 2>/dev/null verdwijnen de Permission denied-regels)',
          'find / -perm -2000 -type f 2>/dev/null': '/usr/bin/chage\n/usr/bin/crontab\n/usr/bin/expiry\n/usr/bin/ssh-agent\n/usr/sbin/unix_chkpwd',
          'getcap -r / 2>/dev/null': '/usr/bin/ping cap_net_raw=ep\n/usr/bin/python3.11 cap_setuid=ep',
          'crontab -l': 'no crontab for mvos',
          'systemctl list-timers': 'NEXT                        LEFT     LAST                        PASSED   UNIT                    ACTIVATES\nThu 2026-12-17 14:20:00 CET 3min     Thu 2026-12-17 14:10:00 CET 6min ago portaal-sync.timer      portaal-sync.service\nFri 2026-12-18 00:00:00 CET 9h       Thu 2026-12-17 00:00:00 CET 14h ago  logrotate.timer         logrotate.service\nFri 2026-12-18 06:41:12 CET 16h      Thu 2026-12-17 06:12:40 CET 8h ago   apt-daily-upgrade.timer apt-daily-upgrade.service\n\n3 timers listed.',
          'systemctl list-timers --all': 'NEXT                        LEFT     LAST                        PASSED   UNIT                    ACTIVATES\nThu 2026-12-17 14:20:00 CET 3min     Thu 2026-12-17 14:10:00 CET 6min ago portaal-sync.timer      portaal-sync.service\nFri 2026-12-18 00:00:00 CET 9h       Thu 2026-12-17 00:00:00 CET 14h ago  logrotate.timer         logrotate.service\nFri 2026-12-18 06:41:12 CET 16h      Thu 2026-12-17 06:12:40 CET 8h ago   apt-daily-upgrade.timer apt-daily-upgrade.service\n\n3 timers listed.',
          'echo $PATH': '/usr/local/bin:/usr/bin:/bin:/usr/local/games:/usr/games',
          'ls -l /etc/passwd': '-rw-r--r-- 1 root root 1786 nov 30 09:12 /etc/passwd',
          'ls -l /etc/shadow': '-rw-r----- 1 root shadow 1043 nov 30 09:12 /etc/shadow',
          'ls -l /etc/passwd /etc/shadow': '-rw-r--r-- 1 root root   1786 nov 30 09:12 /etc/passwd\n-rw-r----- 1 root shadow 1043 nov 30 09:12 /etc/shadow',
          'docker ps': 'CONTAINER ID   IMAGE                COMMAND                  STATUS        PORTS                    NAMES\n3f1c9a2be7d4   redis:7-alpine       "docker-entrypoint.s…"   Up 9 days     6379/tcp                 portaal-cache\n9b72e0c41a55   duinvaart/worker:2   "node worker.js"         Up 9 days                              portaal-worker',
          'ls -l /usr/local/bin': '-rwsr-xr-x 1 root root 16424 sep 12 11:03 logviewer',
          'sudo systemctl restart portaal.service': '(simulatie) De dienst portaal is herstart. Hij draait weer als de gebruiker portaal, niet als root: deze sudo-regel geeft je geen extra rechten.',
        },
      },
      questions: [
        { q: 'Welke vlag staat in het geplande script dat iedereen kan aanpassen?', answer: ['NM{schrijfbaar_cronscript}'],
          hints: ['Lees /etc/crontab: welke scripts draaien als root?', 'Bekijk de rechten met ls -l /opt/scripts. Welk script is rwxrwxrwx?', 'cat /opt/scripts/opschonen.sh'],
          explain: 'opschonen.sh draait elke vijf minuten als root en is -rwxrwxrwx: iedereen kan bepalen wat root uitvoert.' },
        { q: 'Welke vlag staat in de vergeten back-up van de applicatieconfiguratie?', answer: ['NM{wachtwoord_in_backup}'],
          hints: ['Zoek naar bestanden die op .bak eindigen.', 'find / -name "*.bak"', 'cat /var/www/portaal/.env.bak'],
          explain: 'De .env.bak bevat het databasewachtwoord, dat ook in de shellgeschiedenis van mvos staat: twee plekken waar een geheim lekt.' },
        { q: 'Welk zelfgebouwd SUID-programma roept een ander programma aan zonder absoluut pad? (alleen de bestandsnaam)', answer: ['logviewer', '/usr/local/bin/logviewer'],
          hints: ['Vergelijk de SUID-lijst met de standaardlijst uit taak 2.', 'Eén programma staat in /usr/local/bin.', 'Bekijk het met strings: welke opdracht staat er zonder / ervoor?'],
          wrong: { 'passwd': 'passwd hoort SUID te zijn.', 'sudo': 'sudo hoort SUID te zijn.', 'tail': 'tail is het programma dat wordt aangeroepen; gevraagd is het SUID-programma zelf.' },
          explain: 'logviewer is SUID-root, roept setuid en system aan en start "tail" zonder pad. Het PATH van de aanroeper bepaalt dan welke tail er als root draait.' },
        { q: 'Welk programma heeft een capability die het gelijk maakt aan root? (alleen de bestandsnaam)', answer: ['python3.11', '/usr/bin/python3.11'],
          hints: ['getcap -r / 2>/dev/null', 'ping met cap_net_raw is normaal.', 'Het andere programma is een scripttaal.'],
          wrong: { 'ping': 'ping met cap_net_raw is de normale, veilige opzet.', 'python': 'Bijna: geef de exacte bestandsnaam uit de getcap-uitvoer.' },
          explain: '/usr/bin/python3.11 heeft cap_setuid=ep: de interpreter mag zijn uid naar 0 zetten.' },
        { q: 'De sudo-regel laat mvos portaal.service herstarten. Waarom is dat hier een vals spoor?', options: [
            'Omdat sudo op web01 niet werkt',
            'Omdat de dienst als de gebruiker portaal draait; herstarten geeft je geen rootrechten',
            'Omdat systemctl geen SUID-bit heeft',
            'Omdat de regel een wachtwoord vraagt'],
          answer: 1,
          wrong: { 0: 'sudo werkt gewoon; de regel is alleen beperkt.', 2: 'sudo heeft geen SUID op systemctl nodig; het punt is wat de regel je laat doen.', 3: 'De regel is juist NOPASSWD.' },
          why: 'Een vals spoor herkennen scheelt tijd en voorkomt een overdreven rapport. Een beperkte sudo-regel op een dienst die niet als root draait, is geen weg naar root.',
          explain: 'portaal.service heeft User=portaal. Herstarten doet niets met jouw rechten; let wel op of de unit of de bestanden die hij start voor jou schrijfbaar zijn.' },
      ],
    },
    {
      title: 'Taak 6 — Van vondst naar advies',
      content: `
        <p>Een enumeratie is pas waardevol als de beheerder er iets mee kan. Voor elke vondst schrijf je drie dingen op:
        <strong>wat</strong> je zag (met de opdracht als bewijs), <strong>waarom</strong> het een risico is, en
        <strong>wat</strong> de beheerder moet doen. Zo ziet een deel van het rapport voor web01 eruit:</p>
        <table>
          <thead><tr><th>Vondst</th><th>Risico</th><th>Advies</th></tr></thead>
          <tbody>
            <tr><td>Root-cronscript is voor iedereen schrijfbaar</td><td>Elke lokale gebruiker kan binnen vijf minuten code als root laten draaien</td><td>Eigenaar root, rechten 755; wijzigingen bewaken</td></tr>
            <tr><td>Interpreter met <code>cap_setuid</code></td><td>Elke gebruiker die hem kan starten, kan root worden</td><td><code>setcap -r</code>; als een dienst echt een capability nodig heeft, geef die aan de dienst en niet aan de interpreter</td></tr>
            <tr><td>Zelfgebouwd SUID-programma roept een opdracht zonder pad aan</td><td>Het PATH van de aanroeper bepaalt wat er als root start</td><td>SUID-bit eraf; vervang door een beperkte sudo-regel en gebruik absolute paden</td></tr>
            <tr><td>Gebruiker in groep <code>docker</code></td><td>Groep is gelijk aan root</td><td>Uit de groep halen of rootless containers</td></tr>
            <tr><td>NFS-export met <code>no_root_squash</code></td><td>Root op een client wordt root op de share, en via SUID-bestanden op de server</td><td><code>root_squash</code>, share alleen aan de back-upserver geven</td></tr>
            <tr><td>Wachtwoord in <code>.env.bak</code> en shellgeschiedenis</td><td>Hergebruik naar database en mogelijk andere accounts</td><td>Wachtwoord wijzigen, back-up verwijderen, geheimen uit webmappen</td></tr>
          </tbody>
        </table>

        <h3>Prioriteren</h3>
        <p>Niet alles is even dringend. Een vuistregel voor lokale rechtenverhoging: <em>hoeveel stappen en hoeveel
        voorwaarden</em> heeft een aanvaller nodig? Een schrijfbaar root-script of een interpreter met
        <code>cap_setuid</code> is één stap voor elke lokale gebruiker: hoogste prioriteit. NFS vraagt een tweede machine
        in het juiste netwerk: hoog, maar met een voorwaarde. Een wachtwoord in een back-up is pas root als het ergens
        hergebruikt wordt: bewijs dat eerst of rapporteer het als risico.</p>

        <h3>Wat de verdediger had kunnen zien</h3>
        <ul>
          <li>auditd-regels op wijzigingen in <code>/etc/crontab</code>, <code>/opt/scripts</code> en op het aanroepen
          van SUID-programma's (ATT&amp;CK T1548.001, T1053.003).</li>
          <li>Een EDR of auditd-melding wanneer een interpreter of SUID-programma een shell als root start.</li>
          <li>Een periodieke controle (bijvoorbeeld CIS Benchmark of Lynis) die SUID-bestanden, capabilities en
          wereldschrijfbare mappen vergelijkt met een basislijn.</li>
        </ul>
        <p>Combineer in de laatste vraag twee vondsten uit web01 tot één route die er op het eerste gezicht veilig uitzag.
        Kijk daarvoor nog eens naar de terminal van taak 5: de nachtelijke taak, het zoekpad en de rechten op de mappen.</p>
        <p>Oefenen in een range? Doe daarna <a href="#/room/range-rechten-verhogen">Rechten verhogen</a> en kijk in
        <a href="#/room/linux-container-hardening">Linux- en containerhardening</a> hoe je dit vanaf de beheerkant voorkomt.</p>
      `,
      questions: [
        { q: 'Welke vondst op web01 geef je de hoogste prioriteit?', options: [
            'De NFS-export met no_root_squash, want die vraagt een tweede machine',
            'Het voor iedereen schrijfbare root-cronscript, want elke lokale gebruiker kan daarmee binnen vijf minuten root worden',
            'De sudo-regel voor portaal.service',
            'De verouderde kernel, want die is altijd het ergst'],
          answer: 1,
          wrong: { 0: 'NFS is ernstig, maar heeft een voorwaarde (een eigen machine in het juiste netwerk). Dat maakt hem iets minder direct.', 2: 'Die regel gaf geen extra rechten; het was een vals spoor.', 3: 'Een verouderde kernel is een bevinding, maar misbruik is riskant en onzeker. Een schrijfbaar root-script is één stap.' },
          why: 'Een beheerder heeft beperkte tijd. Een goede prioritering zorgt dat de makkelijkste weg naar root als eerste dicht gaat.',
          explain: 'Eén stap, geen voorwaarden, elke lokale gebruiker: het schrijfbare root-script en de interpreter met cap_setuid gaan voor.' },
        { q: 'Wat is de beste fix voor het zelfgebouwde SUID-programma dat tail zonder pad aanroept?', options: [
            'Het programma hernoemen',
            'De SUID-bit verwijderen, het programma tail met een absoluut pad laten aanroepen en de taak via een beperkte sudo-regel laten lopen',
            'Het programma naar /usr/bin verplaatsen',
            'tail verwijderen van het systeem'],
          answer: 1,
          wrong: { 0: 'Een andere naam verandert niets aan de rechten of het zoekpad.', 2: 'Verplaatsen verandert niets: het blijft SUID-root en roept tail nog steeds zonder pad aan.', 3: 'Dan werkt het programma niet meer, en het principiële probleem blijft.' },
          explain: 'Haal de onnodige rechten weg, maak de aanroep eenduidig (absoluut pad) en geef beperkte rechten via sudo.' },
        { q: 'Boss: het nachtelijke rotatiescript op web01 is netjes van root en niet schrijfbaar, toch is het een weg naar root. Welke map maakt dat mogelijk? (volledig pad)', boss: true,
          answer: ['/opt/tools', '/opt/tools/'],
          hints: ['Welk programma roept het rotatiescript aan zonder pad?', 'In welke volgorde zoekt cron naar dat programma? Kijk naar de PATH-regel bovenaan /etc/crontab.', 'Controleer met ls -l /opt welke map uit dat PATH voor iedereen schrijfbaar is.'],
          wrong: { '/^\\/opt\\/scripts\\/?$/': 'Daar staat het andere cronscript. De map zelf is drwxr-xr-x; het probleem daar was het script, niet de map.', '/^\\/usr\\/local\\/sbin\\/?$/': 'Daar staat het rotatiescript zelf; die map is niet schrijfbaar voor anderen.', '/^\\/usr\\/bin\\/?$/': 'Daar staat de echte gzip, maar die map komt pas later in het PATH en is niet schrijfbaar.' },
          why: 'Een script kan er veilig uitzien en toch misbruikbaar zijn, omdat het risico in zijn omgeving zit: het zoekpad en de rechten van een map. Twee kleine slordigheden samen geven root.',
          explain: 'logrotatie.sh roept gzip aan zonder pad. Het PATH in /etc/crontab begint met /opt/tools, en die map is drwxrwxrwx. Een bestand met de naam gzip in /opt/tools wordt om 03:30 als root uitgevoerd. De fix: /opt/tools uit het PATH, absolute paden in het script, en de map niet wereldschrijfbaar.' },
      ],
    },
    {
      title: 'Taak 7 — Zo komt dit voor op een examen',
      kind: 'examen',
      optional: true,
      content: `
        <p>Praktijkexamens als OSCP, PNPT en eJPT geven je een machine en een paar uur. Rechten verhogen is daar zelden
        moeilijk, maar wel makkelijk te <em>missen</em>. De meeste kandidaten die vastlopen, zijn niet te dom maar
        slordig: ze draaien LinPEAS, scrollen door honderden regels en zien de ene afwijkende regel niet.</p>
        <p>Een paar gewoontes die examens (en echte opdrachten) winnen:</p>
        <ul>
          <li>Werk de checklist <strong>altijd</strong> handmatig af naast een automatische tool. Begin met <code>id</code>
          en <code>sudo -l</code>; die twee leveren verrassend vaak direct iets op.</li>
          <li>Vergelijk SUID-bestanden en capabilities met wat je op een schone installatie verwacht.</li>
          <li>Zoek naar wat <em>anders</em> is: bestanden in <code>/opt</code>, <code>/srv</code>,
          <code>/usr/local</code>, recente wijzigingsdatums, eigen scripts van ontwikkelaars.</li>
          <li>Probeer gevonden wachtwoorden op andere accounts (su, SSH) voordat je aan kernel-exploits denkt.</li>
          <li>Schrijf tijdens het werk je bewijs op (opdracht + uitvoer). Het examenrapport telt mee.</li>
        </ul>
      `,
      questions: [
        { q: 'Je hebt 30 minuten op een examenmachine als gewone gebruiker. LinPEAS toont honderden regels. Wat doe je eerst?', options: [
            'Een kernel-exploit proberen, want die werkt meestal',
            'id en sudo -l bekijken en daarna gericht SUID, capabilities, cron en wachtwoordbestanden nalopen',
            'De LinPEAS-uitvoer helemaal overtypen in je rapport',
            'Opnieuw beginnen op een andere machine'],
          answer: 1,
          wrong: { 0: 'Kernel-exploits zijn riskant en meestal niet de bedoelde route.', 2: 'Ruwe uitvoer is geen bevinding; je moet zelf de afwijking aanwijzen.', 3: 'Opgeven is te vroeg; de checklist is juist voor dit moment.' },
          explain: 'De korte, handmatige checks leveren het vaakst iets op en helpen je de uitvoer van tools te duiden.' },
        { q: 'Welke ATT&CK-subtechniek hoort bij misbruik van een cronjob? (ID)', answer: ['T1053.003', 't1053.003'],
          hints: ['Het valt onder Scheduled Task/Job, T1053.', 'Kijk in taak 3.'],
          wrong: { 't1053': 'Dat is de hoofdtechniek; gevraagd is de subtechniek voor cron.', 't1053.006': 'Dat zijn systemd-timers, niet cron.' },
          explain: 'T1053.003 Cron valt onder T1053 Scheduled Task/Job.' },
      ],
    },
  ],
  terms: [
    { term: 'Privilege escalation', def: 'Rechten verhogen: van een gewone gebruiker naar root of een andere gebruiker met meer rechten, meestal via een verkeerde instelling.' },
    { term: 'Enumeratie', def: 'Systematisch informatie verzamelen over een systeem (gebruikers, rechten, taken, bestanden) voordat je iets probeert.' },
    { term: 'SUID/SGID', def: 'Bestandsrechten waardoor een programma draait als de eigenaar (SUID, octaal 4000) of met de groep (SGID, 2000) van het bestand in plaats van als de aanroeper.' },
    { term: 'Capability', def: 'Een afgesplitst stukje rootrecht (zoals cap_net_raw of cap_setuid) dat aan een programma kan worden gegeven. Sommige zijn in de praktijk gelijk aan root.' },
    { term: 'PATH', def: 'De lijst mappen die de shell van links naar rechts doorzoekt om een opdracht zonder volledig pad te vinden.' },
    { term: 'Cronjob / systemd-timer', def: 'Een taak die automatisch op gezette tijden draait, onder een vaste gebruiker. Als root en beïnvloedbaar is het een weg naar root.' },
    { term: 'no_root_squash', def: 'NFS-optie die de standaardbescherming uitzet, zodat root op een client ook root is op de gedeelde map.' },
    { term: 'Groep docker', def: 'Linuxgroep die de Docker-daemon mag besturen; in de praktijk gelijk aan rootrechten op de host.' },
    { term: 'LinPEAS', def: 'Script uit het PEASS-ng-project dat de Linux-checklist automatisch afloopt en opvallende resultaten kleurt.' },
    { term: 'pspy', def: 'Hulpmiddel dat zonder rootrechten laat zien welke processen er starten, handig om verborgen cronjobs te vinden.' },
    { term: 'GTFOBins', def: 'Naslagwerk dat per standaard Unix-programma beschrijft wat het kan als het met sudo, SUID of capabilities draait.' },
  ],
  resources: [
    { title: 'GTFOBins', url: 'https://gtfobins.github.io/' },
    { title: 'HackTricks: Linux Privilege Escalation', url: 'https://book.hacktricks.wiki/en/linux-hardening/privilege-escalation/index.html' },
    { title: 'MITRE ATT&CK: Abuse Elevation Control Mechanism (T1548)', url: 'https://attack.mitre.org/techniques/T1548/' },
    { title: 'PEASS-ng (LinPEAS en WinPEAS)', url: 'https://github.com/peass-ng/PEASS-ng' },
  ],
  check: [
    { q: 'Welke opdracht vindt alle SUID-bestanden zonder foutmeldingen?', options: ['find / -perm -4000 -type f 2>/dev/null', 'ls -l / | grep s', 'getcap -r /', 'sudo -l'], answer: 0, explain: '-perm -4000 zoekt op de SUID-bit; 2>/dev/null gooit Permission denied weg.' },
    { q: 'Een root-cronscript is -rwxr-xr-x root root, maar staat in een map die drwxrwxrwx is. Is dat een risico?', options: ['Nee, het script zelf is veilig', 'Ja, in een schrijfbare map kun je het bestand vervangen', 'Alleen als het script langer is dan 100 regels', 'Nee, cron controleert de map'], answer: 1, explain: 'Wie in de map mag schrijven, kan het bestand verwijderen en een eigen versie neerzetten.' },
    { q: 'Wat is de veilige standaardinstelling voor NFS-exports?', options: ['no_root_squash', 'root_squash', 'rw voor iedereen', 'insecure'], answer: 1, explain: 'root_squash maakt root van een client tot nobody op de share.' },
    { q: 'Waarvoor gebruik je GTFOBins in een professionele opdracht?', options: ['Om exploits te downloaden', 'Als naslag om te beoordelen of een programma met deze rechten gevaarlijk is', 'Om wachtwoorden te kraken', 'Om poorten te scannen'], answer: 1, explain: 'GTFOBins beschrijft wat standaardprogramma\'s kunnen met verhoogde rechten; het helpt je een vondst te wegen.' },
  ],
});
