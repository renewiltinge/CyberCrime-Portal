/* Room: De ethical hacker — rollen, route en de wet */
CS.registerRoom({
  id: 'eh-de-carriere',
  path: 'ethical-hacker',
  order: 1,
  title: 'De ethical hacker: rollen, route en de wet',
  icon: '🧭',
  difficulty: 'Makkelijk',
  minutes: 75,
  level: 'Instap',
  checked: '2026-12-17',
  summary: 'Je eerste stap richting een baan als ethical hacker: welke rollen er zijn, wat Nederlandse werkgevers vragen, welke certificaten wat zeggen, hoe je een portfolio bouwt, en waar de wet de grens trekt tussen vakwerk en computervredebreuk.',
  objectives: [
    'De rollen pentester, red teamer, bug bounty hunter, AppSec-engineer en security consultant van elkaar onderscheiden',
    'Benoemen wat werkgevers in Nederland van een junior vragen, inclusief VOG en screening',
    'De certificeringsladder van eJPT via PNPT naar OSCP en de specialisaties daarna plaatsen, en uitleggen wat CEH en OSCP+ wel en niet zeggen',
    'Een portfolio opbouwen met writeups, GitHub, CTF-resultaten en een blog, zonder regels van oefenplatforms te breken',
    'Uitleggen wanneer iets computervredebreuk is (art. 138ab Sr) en welke rol schriftelijke opdracht, scope, het OM-beleid en de NCSC-leidraad CVD spelen',
  ],
  tasks: [
    {
      title: 'Taak 1 — Vijf rollen, één vak',
      content: `
        <p>"Ethical hacker" is geen functietitel die je vaak in een vacature ziet. Het is een verzamelnaam voor
        iedereen die met toestemming aanvalt om een organisatie veiliger te maken. Vergelijk het met "arts": daaronder
        vallen huisartsen, chirurgen en specialisten die heel ander werk doen. Wie zijn carrière plant, moet weten welke
        variant bij hem of haar past, want de dagelijkse praktijk verschilt enorm.</p>

        <h3>De vijf rollen die je het vaakst tegenkomt</h3>
        <table>
          <thead><tr><th>Rol</th><th>Wat je doet</th><th>Eindproduct</th><th>Werkritme</th></tr></thead>
          <tbody>
            <tr><td><strong>Pentester</strong></td><td>Een afgebakend systeem (webapp, netwerk, cloud, mobiele app) in een paar dagen tot weken zo breed mogelijk testen.</td><td>Een rapport met bevindingen, risico en advies.</td><td>Projecten van 3 tot 15 dagen, vaak voor verschillende klanten achter elkaar.</td></tr>
            <tr><td><strong>Red teamer</strong></td><td>Een echte tegenstander nabootsen met één doel (bijvoorbeeld "bereik de betaalomgeving"), en daarbij onopgemerkt blijven.</td><td>Een aanvalsverhaal en een analyse van wat de verdediging wel en niet zag.</td><td>Langlopende operaties van weken tot maanden; meestal pas na jaren pentest-ervaring.</td></tr>
            <tr><td><strong>Bug bounty hunter</strong></td><td>Zelfstandig zoeken naar lekken in programma's op platforms als HackerOne of Intigriti.</td><td>Losse meldingen; je wordt alleen betaald voor geldige, nieuwe vondsten.</td><td>Zelf bepaald, vaak naast een baan; inkomen is onvoorspelbaar.</td></tr>
            <tr><td><strong>AppSec- of product-security-engineer</strong></td><td>In één bedrijf de eigen software veiliger maken: code reviews, threat modeling, tests in de ontwikkelstraat, ontwikkelaars helpen.</td><td>Veiliger producten en processen, minder losse rapporten.</td><td>Vast team, langere lijnen; programmeerkennis weegt zwaar.</td></tr>
            <tr><td><strong>Security consultant</strong></td><td>Adviseren over beleid, architectuur en risico, vaak met een technische achtergrond, soms ook testen.</td><td>Adviezen, roadmaps, presentaties.</td><td>Veel overleg met management; schrijven en presenteren zijn kerntaken.</td></tr>
          </tbody>
        </table>

        <h3>Wat ze gemeen hebben</h3>
        <p>Alle vijf denken als een aanvaller en werken als een verdediger. Ze hebben toestemming nodig voordat ze iets
        aanraken, ze schrijven veel, en hun werk heeft pas waarde als iemand anders het kan begrijpen en gebruiken.
        Dat laatste wordt bij beginners vaak onderschat: een pentester die briljant hackt maar onleesbaar rapporteert,
        is voor een klant weinig waard. De room <code>pentest-methodiek-rapportage</code> gaat dieper in op dat rapport.</p>

        <h3>Welke rol past bij een starter?</h3>
        <p>De meeste mensen beginnen als <strong>junior pentester</strong> bij een securitybedrijf of bij het interne
        securityteam van een grote organisatie. Je leert dan in korte tijd veel verschillende systemen kennen, en een
        senior kijkt mee. Red teaming is zelden een instapfunctie: je moet eerst de basis van netwerken, Active Directory
        en detectie goed beheersen. Bug bounty kan iedereen proberen, maar als enige inkomstenbron is het voor een
        beginner riskant: veel meldingen blijken al eerder gedaan (duplicates) en je krijgt dan niets. Een
        <strong>AppSec</strong>-rol ligt voor de hand als je al ontwikkelaar bent.</p>

        <div class="callout tip">
          <strong>Tip:</strong> lees tien vacatures voor "pentester" en "security tester" en streep aan welke kennis
          steeds terugkomt. Dat lijstje is je eerste leerplan, en het verandert minder snel dan je denkt.
        </div>
      `,
      questions: [
        { q: 'Een organisatie wil weten of haar SOC een gerichte, langdurige aanval op de betaalomgeving opmerkt. Welke rol huurt ze in?', options: ['Pentester', 'Red teamer', 'Bug bounty hunter', 'AppSec-engineer'], answer: 1,
          wrong: { 0: 'Een pentest is breed en kort; of de verdediging iets opmerkt, is daar meestal niet de vraag.', 2: 'Een bug bounty levert losse meldingen op, geen gerichte operatie tegen één doel.', 3: 'Een AppSec-engineer verbetert de eigen software, maar simuleert geen tegenstander.' },
          why: 'Wie de rollen door elkaar haalt, solliciteert op het verkeerde werk of verkoopt een klant het verkeerde product.',
          explain: 'Red teaming bootst een tegenstander na met één doel en test ook of de verdediging (het blue team) de aanval ziet.' },
        { q: 'Welke rol wordt alleen betaald voor geldige, nieuwe vondsten, zodat een dubbele melding niets oplevert?', answer: ['bug bounty hunter', 'bug bounty', 'bugbounty hunter', 'bounty hunter'],
          hints: ['Kijk in de kolom "Eindproduct" van de tabel.', 'Het gaat om iemand die zelfstandig meldingen doet via een platform.', 'De rol is vernoemd naar de beloning (bounty) voor een fout (bug).'],
          wrong: { '/pentest/i': 'Een pentester wordt per opdracht of per dag betaald, ongeacht hoeveel hij vindt.' },
          explain: 'Een bug bounty hunter krijgt alleen een beloning voor een geldige melding die nog niet eerder was gedaan.' },
        { q: 'Waarom is red teaming meestal geen instapfunctie?', options: [
            'Omdat je eerst de basis (netwerken, Active Directory, detectie) goed moet beheersen voordat je onopgemerkt een doel kunt bereiken',
            'Omdat red teaming wettelijk alleen mag met een speciale vergunning van de politie',
            'Omdat red teamers geen rapport hoeven te schrijven en dat moet je eerst afleren'],
          answer: 0,
          wrong: { 1: 'Er bestaat geen politievergunning voor red teaming; het mag met schriftelijke toestemming van de opdrachtgever, net als een pentest.', 2: 'Ook red teamers schrijven uitgebreid: het aanvalsverhaal en de analyse van de verdediging.' },
          explain: 'Red teaming bouwt op jaren ervaring: je moet de hele keten kennen en weten wat de verdediging ziet.' },
      ],
    },

    {
      title: 'Taak 2 — Wat werkgevers in Nederland vragen',
      content: `
        <p>Een vacature voor junior pentester leest soms als een verlanglijstje. Laat je daar niet door afschrikken:
        werkgevers weten dat een junior niet alles kan. Ze zoeken vooral iemand met een stevige basis, nieuwsgierigheid
        en bewijs dat je zelf leert. Hieronder de onderdelen die in Nederlandse vacatures steeds terugkomen.</p>

        <h3>Technische basis</h3>
        <ul>
          <li><strong>Netwerken:</strong> TCP/IP, DNS, HTTP, subnetting, wat een firewall doet. Zonder dit begrijp je geen scanresultaat.</li>
          <li><strong>Besturingssystemen:</strong> Linux op de commandoregel en Windows, inclusief de basis van Active Directory, want vrijwel elke Nederlandse organisatie draait erop.</li>
          <li><strong>Web:</strong> hoe een webapplicatie werkt en de OWASP Top 10 kennen. Webtests zijn het grootste deel van het pentestwerk.</li>
          <li><strong>Een scripttaal:</strong> meestal Python, PowerShell of Bash, om herhalend werk te automatiseren en uitvoer te verwerken.</li>
        </ul>

        <h3>Wat vaak wordt onderschat</h3>
        <ul>
          <li><strong>Schrijven:</strong> in het Nederlands én Engels een helder rapport schrijven. Veel bedrijven vragen bij het sollicitatiegesprek om een voorbeeldrapport of laten je een bevinding uitschrijven.</li>
          <li><strong>Communicatie:</strong> een kwetsbaarheid uitleggen aan een ontwikkelaar én aan een directeur.</li>
          <li><strong>Integriteit:</strong> je krijgt toegang tot gevoelige systemen en gegevens. Werkgevers vragen vrijwel altijd een <strong>Verklaring Omtrent het Gedrag (VOG)</strong> van Justis. Voor opdrachten bij de overheid, defensie of vitale sectoren kan een <strong>veiligheidsonderzoek</strong> (screening voor een vertrouwensfunctie) nodig zijn.</li>
        </ul>

        <div class="callout warn">
          <strong>Let op:</strong> een strafblad voor computervredebreuk kan een VOG voor deze functies in de weg
          staan. "Even proberen" op een systeem zonder toestemming kan je dus niet alleen een strafzaak opleveren, maar
          ook je hele carrière in dit vak kosten. Dat is geen theoretisch risico.
        </div>

        <h3>Welke wegen leiden naar binnen?</h3>
        <p>Er is niet één route. Veel pentesters kwamen binnen via een aanverwante baan:</p>
        <ul>
          <li><strong>Systeem- of netwerkbeheerder:</strong> je kent de systemen die je later aanvalt van binnenuit.</li>
          <li><strong>Ontwikkelaar:</strong> een sterke basis voor webtests en AppSec.</li>
          <li><strong>SOC-analist:</strong> je weet wat een verdediger ziet, wat goud waard is voor red teaming.</li>
          <li><strong>Opleiding:</strong> hbo-opleidingen met een securityrichting en mbo-opleidingen cybersecurity leveren junioren af; een traineeship bij een securitybedrijf is een veelgebruikte eerste stap.</li>
        </ul>

        <h3>Kwaliteitskeurmerken bij werkgevers</h3>
        <p>Grotere klanten vragen soms of een pentestbedrijf een keurmerk heeft. In Nederland bestaat het
        <strong>Keurmerk Pentesten</strong> van het Centrum voor Criminaliteitspreventie en Veiligheid (CCV), en
        internationaal kom je CREST tegen. Zulke keurmerken toetsen onder meer of het bedrijf met vastgelegde
        opdrachten, gescreend personeel en een vaste werkwijze werkt. Voor jou als sollicitant zegt het iets over hoe
        professioneel een werkgever is ingericht.</p>
      `,
      questions: [
        { q: 'Welke verklaring vragen werkgevers in dit vak vrijwel altijd aan nieuwe medewerkers? Geef de gangbare afkorting.', answer: ['VOG', 'verklaring omtrent het gedrag'],
          hints: ['Het gaat om integriteit en wordt afgegeven door Justis.', 'De volledige naam is Verklaring Omtrent het Gedrag.', 'Neem de eerste letters van de drie hoofdwoorden.'],
          wrong: { '/138ab/i': 'Dat is het wetsartikel over computervredebreuk, geen verklaring.', '/oscp|ejpt|pnpt/i': 'Dat is een certificaat over kennis, geen verklaring over gedrag.' },
          why: 'Een VOG kan worden geweigerd na een veroordeling voor computervredebreuk; dan is deze carrière vaak voorbij voordat hij begon.',
          explain: 'Werkgevers vragen een Verklaring Omtrent het Gedrag (VOG) van Justis.' },
        { q: 'Een werkgever vraagt je bij de sollicitatie een kwetsbaarheid uit te schrijven voor een niet-technische lezer. Welke vaardigheid toetst hij vooral?', options: ['Schrijven en communiceren', 'Snel scannen', 'Kennis van exploitcode', 'Typsnelheid'], answer: 0,
          wrong: { 1: 'Scannen is een technische vaardigheid; de opdracht draait om uitleggen.', 2: 'Een uitleg voor een niet-technische lezer bevat juist geen exploitcode.', 3: 'Het gaat om helderheid, niet om snelheid.' },
          explain: 'Rapporteren voor verschillende lezers is een kerntaak; werkgevers toetsen het daarom vaak expliciet.' },
        { q: 'Van welke organisatie is het Nederlandse Keurmerk Pentesten? Geef de afkorting.', answer: ['CCV', 'centrum voor criminaliteitspreventie en veiligheid'],
          hints: ['Kijk bij de kwaliteitskeurmerken onderaan de taak.', 'Het is een Nederlands centrum voor criminaliteitspreventie en veiligheid.'],
          wrong: { '/crest/i': 'CREST is een internationaal keurmerk; gevraagd is het Nederlandse.', '/ncsc/i': 'Het NCSC geeft geen pentestkeurmerk uit.' },
          explain: 'Het Keurmerk Pentesten is van het CCV, het Centrum voor Criminaliteitspreventie en Veiligheid.' },
      ],
    },

    {
      title: 'Taak 3 — De certificeringsladder',
      tryFirst: true,
      intro: '<p>In het lab staan vier praktijkcertificaten door elkaar. Zet ze in een logische leervolgorde, van het eerste instapcertificaat tot een gevorderde specialisatie. Probeer het eerst op wat je er al van weet; de uitleg staat eronder.</p>',
      content: `
        <p>Certificaten zijn geen vervanging voor kunde, maar ze helpen je wel door de eerste selectie van een
        vacature, en de goede examens dwingen je om echt te leren. Er zijn twee soorten: <strong>meerkeuze-examens</strong>
        die kennis toetsen, en <strong>praktijkexamens</strong> waarin je zelf een netwerk binnen moet komen en daarover
        rapporteert. Werkgevers in het pentestvak hechten het meest aan het tweede soort.</p>

        <h3>Een veelgebruikte route</h3>
        <table>
          <thead><tr><th>Stap</th><th>Certificaat</th><th>Van</th><th>Wat het zegt</th></tr></thead>
          <tbody>
            <tr><td>1 · instap</td><td><strong>eJPT</strong> (Junior Penetration Tester)</td><td>INE Security</td><td>Je beheerst de basis: verkennen, scannen, eenvoudige web- en netwerkaanvallen in een begeleide omgeving.</td></tr>
            <tr><td>2 · praktijk</td><td><strong>PNPT</strong> (Practical Network Penetration Tester)</td><td>TCM Security</td><td>Je kunt een realistische test van extern netwerk tot Active Directory uitvoeren, een rapport schrijven én dat mondeling toelichten.</td></tr>
            <tr><td>3 · de standaard</td><td><strong>OSCP</strong> (OffSec Certified Professional)</td><td>OffSec (cursus PEN-200)</td><td>Het certificaat dat in vacatures het vaakst wordt genoemd: een zwaar praktijkexamen onder tijdsdruk, plus een rapport.</td></tr>
            <tr><td>4 · specialisatie</td><td><strong>CRTO</strong>, <strong>CRTP</strong>, <strong>OSEP</strong>, <strong>OSWE</strong></td><td>diverse aanbieders</td><td>Verdieping in een richting (zie hieronder).</td></tr>
          </tbody>
        </table>

        <h3>De specialisaties na OSCP</h3>
        <ul>
          <li><strong>CRTP</strong> (Certified Red Team Professional, Altered Security): Active Directory-aanvallen en -misconfiguraties.</li>
          <li><strong>CRTO</strong> (Certified Red Team Operator, Zero-Point Security): red-teamwerk met een command-and-control-framework, opsec en een volledige aanvalsketen.</li>
          <li><strong>OSEP</strong> (OffSec Experienced Penetration Tester, cursus PEN-300): gevorderde netwerk- en AD-aanvallen, omzeilen van verdediging.</li>
          <li><strong>OSWE</strong> (OffSec Web Expert, cursus WEB-300): webapplicaties aanvallen door de broncode te lezen (white box).</li>
        </ul>
        <p>Een gangbare volgorde is dus <strong>eJPT → PNPT → OSCP → een specialisatie zoals OSEP</strong>. Sommigen
        slaan eJPT of PNPT over; dat kan, maar de opbouw maakt de sprong naar OSCP kleiner.</p>

        <h3>OSCP en OSCP+</h3>
        <p>Sinds eind 2024 krijg je bij het halen van het OSCP-examen twee titels: het klassieke <strong>OSCP</strong>,
        dat niet verloopt, en <strong>OSCP+</strong>, dat na drie jaar verloopt tenzij je het onderhoudt (bijvoorbeeld via
        bijscholing). Het examen zelf werd tegelijk aangepast, onder meer met een Active Directory-deel waarbij je met
        gegeven inloggegevens start ("assumed breach"). OSCP+ zegt dus vooral: deze kennis is recent getoetst of
        bijgehouden. Wie zijn OSCP vóór die wijziging haalde, heeft het OSCP zonder plus.</p>

        <h3>En CEH?</h3>
        <p><strong>CEH</strong> (Certified Ethical Hacker, EC-Council) is bekend bij HR-afdelingen en staat vaak in
        overheidsaanbestedingen. Het standaardexamen is meerkeuze en toetst vooral begrippen. Het zegt dus dat je de
        theorie kent, niet dat je zelfstandig een netwerk kunt testen. Technische teams kijken daarom meestal meer naar
        praktijkcertificaten. Er bestaat een aparte praktijkvariant (CEH Practical).</p>

        <div class="callout warn">
          <strong>Over kosten:</strong> examenprijzen, bundels en abonnementen veranderen geregeld en verschillen sterk
          (van een paar honderd tot ruim duizend euro of dollar). <strong>Controleer de actuele prijs</strong> op de site van
          de aanbieder, en vraag een werkgever of hij het examen vergoedt; veel securitybedrijven doen dat.
        </div>
      `,
      lab: {
        type: 'ordering',
        prompt: 'Zet de vier certificaten in een logische leervolgorde, van instap naar specialisatie.',
        items: [
          { id: 'oscp', label: 'OSCP (OffSec, PEN-200)' },
          { id: 'osep', label: 'OSEP (OffSec, PEN-300)' },
          { id: 'ejpt', label: 'eJPT (INE Security)' },
          { id: 'pnpt', label: 'PNPT (TCM Security)' },
        ],
        correct: ['ejpt', 'pnpt', 'oscp', 'osep'],
        flag: 'NM{van_ejpt_naar_osep}',
        explain: 'eJPT legt de basis, PNPT voegt een realistische AD-test en rapportage toe, OSCP is de standaard in vacatures en OSEP is een specialisatie daarna.',
      },
      questions: [
        { q: 'Welke vlag verschijnt als de volgorde klopt?', answer: ['NM{van_ejpt_naar_osep}'],
          hints: ['Begin met het certificaat dat "Junior" in de naam heeft.', 'Het certificaat met PEN-300 is een vervolg op dat met PEN-200.', 'eJPT, PNPT, OSCP, OSEP.'],
          explain: 'De volgorde eJPT → PNPT → OSCP → OSEP levert NM{van_ejpt_naar_osep} op.' },
        { q: 'Welk certificaat verloopt na drie jaar als je het niet onderhoudt?', answer: ['OSCP+', 'oscp plus'],
          hints: ['Het is een variant van het bekendste praktijkcertificaat.', 'Lees de alinea "OSCP en OSCP+".'],
          wrong: { 'oscp': 'Het klassieke OSCP verloopt juist niet; de variant met een plus wel.', 'ceh': 'Over het verlopen van CEH zegt de tekst niets; gevraagd is de variant van OSCP.' },
          why: 'Werkgevers en aanbestedingen vragen steeds vaker om aantoonbaar actuele kennis; daar speelt OSCP+ op in.',
          explain: 'OSCP+ verloopt na drie jaar tenzij je het onderhoudt; het klassieke OSCP blijft geldig.' },
        { q: 'Je wilt je specialiseren in het vinden van lekken door de broncode van webapplicaties te lezen. Welk certificaat past?', options: ['CRTP', 'OSWE', 'CRTO', 'eJPT'], answer: 1,
          wrong: { 0: 'CRTP gaat over Active Directory, niet over broncode van webapps.', 2: 'CRTO gaat over red-teamoperaties met een C2-framework.', 3: 'eJPT is een breed instapcertificaat.' },
          explain: 'OSWE (WEB-300) richt zich op white-box-webtests: lekken vinden in de broncode.' },
        { q: 'Wat zegt een CEH-certificaat (het standaard meerkeuze-examen) over de houder?', options: [
            'Dat hij de theorie en begrippen kent; niet dat hij zelfstandig een netwerk kan testen',
            'Dat hij een zwaar praktijkexamen onder tijdsdruk heeft gehaald',
            'Dat hij wettelijk bevoegd is om zonder opdracht te testen'],
          answer: 0,
          wrong: { 1: 'Dat geldt voor praktijkexamens als OSCP of PNPT, niet voor het meerkeuze-examen van CEH.', 2: 'Geen enkel certificaat geeft bevoegdheid om zonder opdracht te testen; die komt alleen van de eigenaar van het systeem.' },
          explain: 'CEH toetst kennis met meerkeuzevragen. Praktijkcertificaten laten zien dat je het ook kunt.' },
      ],
    },

    {
      title: 'Taak 4 — Een portfolio dat voor je spreekt',
      tryFirst: true,
      intro: '<p>Het lab toont zestien begrippen uit deze room. Groepeer ze in vier groepen van vier: rollen, certificaten, onderdelen van een portfolio en legale oefenplekken. Probeer het eerst; de uitleg over het portfolio staat eronder.</p>',
      content: `
        <p>Een werkgever die twijfelt tussen twee junioren, kijkt naar wat ze al <em>laten zien</em>. Een portfolio is
        je bewijs dat je zelfstandig leert, systematisch werkt en kunt uitleggen wat je doet. Het hoeft niet groot te
        zijn; het moet echt en verzorgd zijn.</p>

        <h3>De vier bouwstenen</h3>
        <ul>
          <li><strong>Writeups:</strong> uitgewerkte verslagen van een machine of uitdaging die je oploste: wat je vond,
          waarom je die stap zette, wat niet werkte en wat de verdediger had moeten doen. Een goede writeup leest als
          een mini-pentestrapport.</li>
          <li><strong>GitHub-repository:</strong> eigen scripts en tools, bijvoorbeeld een parser die scanuitvoer omzet
          naar een tabel, of een script dat je lab opzet. Netjes gedocumenteerd, met een README.</li>
          <li><strong>CTF-resultaten:</strong> deelname aan Capture The Flag-wedstrijden, alleen of in een team. Een
          ranking op een oefenplatform als Hack The Box of TryHackMe telt ook. In Nederland zijn er studententeams en
          jaarlijkse evenementen waar je kunt meedoen.</li>
          <li><strong>Blog:</strong> korte artikelen over iets wat je hebt uitgezocht, zoals "zo werkt Kerberoasting" of
          "wat ik leerde van mijn eerste OSCP-poging". Schrijven over iets dwingt je het echt te begrijpen.</li>
        </ul>

        <h3>De regels van oefenplatforms</h3>
        <p>Let op: de meeste oefenplatforms verbieden het publiceren van writeups van <strong>actieve</strong>
        machines of uitdagingen. Op Hack The Box mag je pas een writeup delen als een machine is "retired"; andere
        platforms hebben vergelijkbare regels. Wie dat negeert, valt bij een werkgever direct door de mand: het laat
        zien dat je afspraken niet respecteert, en dat is precies wat je in dit vak niet wilt uitstralen. Controleer dus
        altijd de regels van het platform voordat je publiceert.</p>

        <h3>Wat er níet in je portfolio hoort</h3>
        <ul>
          <li>Bevindingen bij echte organisaties waarvoor je geen toestemming had. Dat is geen portfolio maar een
          bekentenis.</li>
          <li>Details uit opdrachten van een werkgever of klant: die zijn vertrouwelijk, ook na afloop.</li>
          <li>Meldingen uit bug-bountyprogramma's, tenzij het programma openbaarmaking na herstel uitdrukkelijk toestaat.</li>
        </ul>

        <h3>Legale oefenplekken</h3>
        <p>Je bouwt je portfolio op plekken die daarvoor bedoeld zijn: Hack The Box, TryHackMe, de gratis
        PortSwigger Web Security Academy voor webaanvallen, en OverTheWire voor de commandoregel. De room
        <code>eh-hacklab-methodiek</code> gaat dieper in op deze plekken en op je eigen lab.</p>

        <div class="callout tip">
          <strong>Tip:</strong> kwaliteit boven kwantiteit. Vijf zorgvuldige writeups met een duidelijke les per stuk
          zeggen meer dan vijftig korte lijstjes commando's.
        </div>
      `,
      lab: {
        type: 'connections',
        prompt: 'Groepeer de zestien begrippen in vier groepen van vier.',
        flag: 'NM{portfolio_op_orde}',
        groups: [
          { name: 'Rol', items: ['Pentester', 'Red teamer', 'Bug bounty hunter', 'AppSec-engineer'] },
          { name: 'Certificaat', items: ['eJPT', 'PNPT', 'OSCP', 'CRTO'] },
          { name: 'Portfolio-bouwsteen', items: ['Writeup', 'GitHub-repository', 'CTF-resultaat', 'Blogartikel'] },
          { name: 'Legale oefenplek', items: ['Hack The Box', 'TryHackMe', 'PortSwigger Academy', 'OverTheWire'] },
        ],
      },
      questions: [
        { q: 'Welke vlag verschijnt als alle vier groepen kloppen?', answer: ['NM{portfolio_op_orde}'],
          hints: ['Begin met de groep die je het zekerst weet, bijvoorbeeld de certificaten.', 'Writeup, GitHub-repository, CTF-resultaat en blogartikel zijn dingen die je laat zien.'],
          explain: 'Met vier goede groepen geeft het lab NM{portfolio_op_orde}.' },
        { q: 'Wanneer mag je op Hack The Box een writeup van een machine publiceren?', options: ['Als de machine retired is', 'Zodra je de rootvlag hebt', 'Altijd, het is je eigen werk', 'Alleen met toestemming van de maker'], answer: 0,
          wrong: { 1: 'Op een actieve machine bederf je het voor anderen; de regels verbieden dat.', 2: 'Je werk is van jou, maar de regels van het platform gaan voor zolang de machine actief is.', 3: 'Niet de maker maar de status van de machine beslist.' },
          why: 'Werkgevers kijken naar je writeups en zien direct of je platformregels respecteert.',
          explain: 'Writeups van actieve machines zijn verboden; pas als een machine retired is, mag je publiceren.' },
        { q: 'Je hebt bij een webshop zonder toestemming een lek gevonden en wilt dat als blog op je portfolio zetten. Wat is het probleem?', options: [
            'Je publiceert bewijs van een mogelijk strafbaar feit en schaadt de organisatie; meld het lek verantwoord en publiceer niets zonder afspraak',
            'Geen probleem, zolang je de naam van de webshop weglaat',
            'Alleen een probleem als de webshop het lek nog niet heeft gerepareerd'],
          answer: 0,
          wrong: { 1: 'Ook zonder naam blijft het testen zonder toestemming het probleem, en vaak is de organisatie toch herkenbaar.', 2: 'Ook na herstel publiceer je alleen in overleg; bovendien was het testen zelf al het probleem.' },
          explain: 'Bevindingen zonder toestemming horen niet in een portfolio; meld zo iets via CVD (zie taak 5).' },
      ],
    },

    {
      title: 'Taak 5 — De wet: wanneer mag het wél?',
      tryFirst: true,
      intro: '<p>In het lab krijg je zes situaties voorgelegd waarin je moet kiezen: mag dit, en wat doe je dan? Maak steeds de keuze die je juridisch en ethisch kunt verdedigen. Probeer het eerst; de uitleg over de wet, het OM-beleid en de NCSC-leidraad staat eronder.</p>',
      content: `
        <p>Het verschil tussen een ethical hacker en een crimineel zit niet in de techniek maar in <strong>toestemming</strong>.
        Een slotenmaker en een inbreker gebruiken hetzelfde gereedschap; alleen de één is door de bewoner gebeld.
        Hieronder de Nederlandse regels die je moet kennen voordat je ook maar één scan start.</p>

        <h3>Artikel 138ab Sr: computervredebreuk</h3>
        <p>Wie <strong>opzettelijk en wederrechtelijk</strong> binnendringt in een geautomatiseerd werk (een computer,
        server, netwerk, webapplicatie) pleegt computervredebreuk. Daar staat een gevangenisstraf van maximaal twee jaar
        op, en zwaardere straffen als je daarna gegevens overneemt of het systeem gebruikt om verder te komen.
        "Binnendringen" wordt ruim uitgelegd: een beveiliging doorbreken, een valse sleutel of inlog gebruiken, of je
        voordoen als iemand anders. Er hoeft geen schade te zijn. Verwante artikelen:</p>
        <ul>
          <li><strong>138b Sr</strong>: de werking van een systeem opzettelijk verstoren, bijvoorbeeld met een (D)DoS-aanval.</li>
          <li><strong>350a Sr</strong>: opzettelijk gegevens wijzigen, wissen of onbruikbaar maken.</li>
          <li><strong>139d Sr</strong>: hulpmiddelen (zoals hacktools of gestolen inloggegevens) maken, verkrijgen of verspreiden <em>met het oogmerk</em> een computermisdrijf te plegen. Een tool installeren in je eigen lab is dus niet strafbaar; hem verzamelen om in te breken wel.</li>
        </ul>

        <h3>Wat maakt het "rechtmatig"?</h3>
        <p>Het sleutelwoord is <em>wederrechtelijk</em>: zonder recht. Dat recht krijg je van de eigenaar of beheerder
        van het systeem, en alleen voor wat die werkelijk zelf mag toestaan. Daarom werk je met:</p>
        <ul>
          <li>een <strong>schriftelijke opdracht</strong>, getekend door iemand die over het systeem gaat (niet een
          willekeurige medewerker), vaak met een <strong>vrijwaring</strong>: de opdrachtgever verklaart dat jij
          handelt in zijn opdracht en neemt bepaalde risico's voor zijn rekening;</li>
          <li>een vastgelegde <strong>scope</strong>: welke adressen, domeinen en applicaties wel en niet;</li>
          <li><strong>rules of engagement</strong>: wanneer, met welke technieken, wat te doen bij gevoelige data en wie je belt als het misgaat.</li>
        </ul>
        <p>Staat het systeem bij een hostingpartij of in de cloud, kijk dan ook of die partij een testbeleid heeft. Je
        opdrachtgever kan geen toestemming geven voor apparatuur van een ander. De uitwerking van scope en rules of
        engagement staat in de room <code>pentest-methodiek-rapportage</code>.</p>

        <h3>Zonder opdracht iets gevonden: het OM-beleid en CVD</h3>
        <p>Soms stuit iemand zonder opdracht op een lek, of test hij toch. Het Openbaar Ministerie heeft sinds 2013 een
        <strong>beleidsbrief over ethisch hacken</strong>. Daarin staat dat het OM bij de beslissing om wel of niet te
        vervolgen drie dingen weegt:</p>
        <ol>
          <li><strong>Maatschappelijk belang:</strong> diende de actie een zwaarwegend algemeen belang, zoals het aan het licht brengen van een ernstig lek?</li>
          <li><strong>Proportionaliteit:</strong> ging de hacker niet verder dan nodig om het lek aan te tonen? Data downloaden, rondkijken of doorpakken past daar niet bij.</li>
          <li><strong>Subsidiariteit:</strong> was er geen minder ingrijpende manier om hetzelfde doel te bereiken?</li>
        </ol>
        <p>Het OM kijkt ook of de melder zich aan het meldbeleid van de organisatie hield. Belangrijk: dit is een
        <em>afweging achteraf</em>, geen vergunning vooraf. Je kunt er dus nooit op rekenen.</p>
        <p>Het meldbeleid zelf heet <strong>Coordinated Vulnerability Disclosure (CVD)</strong>. Het NCSC publiceerde
        daarvoor de <strong>Leidraad CVD</strong> (eerste versie 2013, herzien in 2018). Organisaties met een CVD-beleid
        beloven daarin vaak geen aangifte te doen als je je aan hun regels houdt: alleen aantonen, niets
        downloaden of wijzigen, vertrouwelijk melden en de organisatie tijd geven om te herstellen. Hoe je zo'n melding
        doet, oefen je in de room <code>eh-bug-bounty-cvd</code>.</p>

        <div class="callout danger">
          <strong>Kort samengevat:</strong> geen schriftelijke toestemming van wie erover gaat, dan niet testen. Vind je
          toevallig iets, dan meld je het via het CVD-beleid en ga je geen stap verder dan nodig.
        </div>
      `,
      lab: {
        type: 'scenario',
        title: 'Mag dit? Zes beslismomenten',
        scenario: 'Je bent net begonnen als junior pentester bij een fictief securitybedrijf, Duinwacht Security. Zes keer moet je beslissen of iets mag, en wat je dan doet.',
        pass: 5,
        flag: 'NM{eerst_toestemming_dan_testen}',
        steps: [
          { situation: 'Je ziet in de paginabron van de webshop van de bakkerij om de hoek een sterk verouderd CMS-versienummer. Je wilt "even" een kwetsbaarhedenscanner op de site zetten om te kijken of het echt lek is.', choices: [
            { label: 'Niet scannen. Hoogstens de eigenaar vriendelijk wijzen op het oude versienummer dat je gewoon in de paginabron zag, zonder iets te testen', good: true, feedback: 'Goed. Wat openbaar zichtbaar is, mag je zien; actief scannen zonder toestemming kan al strafbaar zijn.' },
            { label: 'Scannen mag, want je wilt de bakker juist helpen', good: false, feedback: 'Fout. Goede bedoelingen geven geen toestemming; een scan raakt hun systeem aan.' },
            { label: 'Alleen een lichte scan, dan merkt niemand het', good: false, feedback: 'Fout. Of iemand het merkt, maakt voor de wet niet uit.' },
          ] },
          { situation: 'Je opdracht voor 10.10.20.0/24 is getekend door een teamleider van de afdeling marketing. De servers zijn van de IT-afdeling.', choices: [
            { label: 'Eerst laten bevestigen door iemand die werkelijk over die servers gaat, en pas dan beginnen', good: true, feedback: 'Goed. Toestemming moet komen van iemand die bevoegd is over het systeem.' },
            { label: 'Beginnen: een handtekening is een handtekening', good: false, feedback: 'Fout. Een handtekening van iemand die er niet over gaat, maakt je test niet rechtmatig.' },
            { label: 'Beginnen en de IT-afdeling achteraf informeren', good: false, feedback: 'Fout. Achteraf informeren is geen toestemming vooraf.' },
          ] },
          { situation: 'De applicatie die je test, draait bij een hostingbedrijf in een gedeelde omgeving. In de opdracht staat daar niets over.', choices: [
            { label: 'Navragen of de hostingpartij een testbeleid heeft en of haar toestemming nodig is, voordat je zwaardere tests doet', good: true, feedback: 'Goed. Je opdrachtgever kan geen toestemming geven voor apparatuur van een ander.' },
            { label: 'Gewoon alles testen; de klant betaalt de hosting toch', good: false, feedback: 'Fout. Betalen voor hosting maakt de klant geen eigenaar van de gedeelde infrastructuur.' },
            { label: 'Ook de andere klanten op dezelfde server testen, dan is het rapport vollediger', good: false, feedback: 'Fout. Die vallen volledig buiten je scope.' },
          ] },
          { situation: 'Tijdens een toegestane test vind je in een configuratiebestand het wachtwoord van een medewerker. Het lijkt ook te werken voor diens privémailbox bij een externe provider.', choices: [
            { label: 'Het privéaccount niet proberen; de vondst vastleggen en melden aan je contactpersoon', good: true, feedback: 'Goed. De privémailbox valt buiten de scope en buiten wat je opdrachtgever mag toestaan.' },
            { label: 'Even inloggen om te bewijzen dat het wachtwoord wordt hergebruikt', good: false, feedback: 'Fout. Dat is binnendringen in een systeem van een ander zonder toestemming.' },
            { label: 'Het wachtwoord bewaren voor een volgende opdracht bij dezelfde klant', good: false, feedback: 'Fout. Gevonden inloggegevens gebruik je alleen binnen de opdracht en je bewaart ze niet langer dan nodig.' },
          ] },
          { situation: 'Het afgesproken tijdvenster eindigde gisteren om 17.00 uur. Je wilt vandaag nog snel één bevinding nalopen.', choices: [
            { label: 'Eerst verlenging van het tijdvenster schriftelijk laten bevestigen', good: true, feedback: 'Goed. Buiten het tijdvenster heb je geen toestemming meer.' },
            { label: 'Het kan geen kwaad, het is maar één controle', good: false, feedback: 'Fout. De toestemming geldt binnen het afgesproken venster; daarbuiten handel je zonder recht.' },
            { label: 'Doen, en de datum in je notities aanpassen', good: false, feedback: 'Fout, en bovendien vervalsing van je eigen bewijs.' },
          ] },
          { situation: 'Zonder te zoeken zie je dat de website van een gemeente een openbare map toont met cv\'s van sollicitanten.', choices: [
            { label: 'Niets downloaden of delen; via het CVD-beleid of security.txt van de gemeente melden, en anders via het NCSC', good: true, feedback: 'Goed. Melden zonder verder te gaan dan nodig past bij de leidraad CVD en het OM-beleid.' },
            { label: 'Alle cv\'s downloaden als bewijs, dan nemen ze je serieus', good: false, feedback: 'Fout. Dat is niet proportioneel en maakt jou tot een datalek.' },
            { label: 'Een screenshot op sociale media zetten zodat de gemeente in actie komt', good: false, feedback: 'Fout. Openbaar maken voordat de eigenaar kon herstellen, schaadt de sollicitanten.' },
          ] },
        ],
      },
      questions: [
        { q: 'Welke vlag verschijnt als je minstens vijf van de zes keuzes goed maakt?', answer: ['NM{eerst_toestemming_dan_testen}'],
          hints: ['Kies steeds de optie waarbij je eerst toestemming regelt of niet verder gaat dan nodig.', 'Bij twijfel: niet doen, navragen of melden.'],
          explain: 'Wie steeds de verdedigbare keuze maakt, krijgt NM{eerst_toestemming_dan_testen}.' },
        { q: 'Welk artikel uit het Wetboek van Strafrecht gaat over het opzettelijk verstoren van een systeem, zoals met een DDoS-aanval?', answer: ['138b', 'art. 138b sr', 'artikel 138b', '138b sr'],
          hints: ['Het is een van de verwante artikelen onder 138ab.', 'Het nummer begint met 138 en eindigt op één letter.'],
          wrong: { '138ab': 'Dat is computervredebreuk (binnendringen). Gevraagd is het verstoren van de werking.', '350a': 'Dat gaat over gegevens wijzigen of wissen.', '139d': 'Dat gaat over hulpmiddelen met het oogmerk een misdrijf te plegen.' },
          why: 'Een DoS-test hoort daarom expliciet in de rules of engagement, en in de meeste bug-bountyprogramma\'s is hij verboden.',
          explain: 'Artikel 138b Sr stelt het opzettelijk verstoren van de werking van een geautomatiseerd werk strafbaar.' },
        { q: 'Volgens de beleidsbrief van het OM weegt het mee of je "niet verder ging dan nodig". Hoe heet dit criterium?', answer: ['proportionaliteit', 'proportionaliteitsbeginsel'],
          hints: ['Het is een van de drie genummerde criteria.', 'Het gaat om de verhouding tussen wat je deed en wat nodig was.'],
          wrong: { 'subsidiariteit': 'Subsidiariteit gaat over de vraag of er een minder ingrijpende manier was.', '/maatschappelijk/i': 'Maatschappelijk belang gaat over het doel, niet over hoe ver je ging.' },
          explain: 'Proportionaliteit: niet verder gaan dan nodig om het lek aan te tonen.' },
        { q: 'Boss — Iemand vindt zonder opdracht een lek in het klantportaal van een energiebedrijf. Hij toont het aan met één eigen testaccount, logt in op drie andere klantaccounts "voor de zekerheid", downloadt geen data en meldt het daarna via het CVD-beleid. Welke beoordeling is juist?', boss: true, options: [
            'Het melden via CVD is goed, maar inloggen op andere klantaccounts gaat verder dan nodig; dat telt tegen hem in de OM-afweging en schendt vrijwel elk CVD-beleid',
            'Volledig in orde: hij heeft geen data gedownload en het netjes gemeld',
            'Strafbaar zodra hij het lek vond, ook als hij daarna niets had gedaan',
            'Niet strafbaar, want een CVD-melding geeft achteraf altijd toestemming'],
          answer: 0,
          wrong: { 1: 'Niet downloaden is goed, maar drie andere accounts binnengaan was niet nodig om het lek aan te tonen.', 2: 'Een lek zien zonder actief binnen te dringen is geen computervredebreuk; het gaat om wat hij daarna deed.', 3: 'Een CVD-melding is geen toestemming achteraf; het OM weegt het mee maar beslist zelf.' },
          why: 'Het OM-beleid en CVD beschermen alleen wie proportioneel en subsidiair handelt; de grens ligt bij "niet meer dan nodig".',
          explain: 'Melden via CVD telt positief, maar het inloggen op andere klantaccounts is niet proportioneel. Het OM-beleid is een afweging achteraf en geen vrijbrief.' },
      ],
    },

    {
      title: 'Taak 6 — Zo komt dit voor op een sollicitatie of examen',
      kind: 'examen',
      optional: true,
      content: `
        <p>Vier vragen in de stijl van een sollicitatiegesprek of een certificeringsexamen. Ze zijn voor dit portaal
        geschreven en zijn geen echte examenvragen. Lees elke optie: de foute zijn met opzet verleidelijk.</p>
      `,
      questions: [
        { q: 'Een recruiter vraagt: "Je hebt CEH, waarom zou ik je dan nog op een praktijkopdracht testen?" Wat is het eerlijkste antwoord?', options: [
            'CEH laat zien dat ik de begrippen ken; de praktijkopdracht laat zien of ik ze kan toepassen en rapporteren',
            'Dat is niet nodig, CEH is het hoogste certificaat',
            'CEH is hetzelfde als OSCP, alleen goedkoper',
            'Praktijkopdrachten zeggen niets, alleen certificaten tellen'],
          answer: 0,
          wrong: { 1: 'CEH is een meerkeuze-instapexamen; er bestaan veel zwaardere praktijkcertificaten.', 2: 'OSCP is een praktijkexamen; CEH (standaard) niet.', 3: 'Juist praktijkopdrachten laten zien wat je kunt.' },
          explain: 'Wees eerlijk over wat een certificaat toetst. Kennis en kunde zijn twee dingen.' },
        { q: 'Wat is de juridische functie van de getekende opdracht met scope bij een pentest?', options: [
            'Ze maakt dat je handelen niet wederrechtelijk is, binnen wat is afgesproken',
            'Ze verplicht de klant om alle lekken te repareren',
            'Ze geeft je toestemming om ook gekoppelde systemen van leveranciers te testen',
            'Ze is alleen nodig bij overheidsklanten'],
          answer: 0,
          wrong: { 1: 'Herstel is de keuze van de klant; de opdracht gaat over jouw toestemming.', 2: 'Systemen van derden vallen er niet vanzelf onder; daarvoor heb je hun toestemming nodig.', 3: 'Toestemming is bij elke opdracht nodig.' },
          explain: 'Toestemming van de rechthebbende haalt het "wederrechtelijk" uit art. 138ab Sr, maar alleen binnen de afgesproken scope.' },
        { q: 'Je hebt Kali Linux met tientallen aanvalstools op je laptop. Is dat strafbaar onder art. 139d Sr?', options: [
            'Nee, niet zolang je ze niet bezit met het oogmerk een computermisdrijf te plegen',
            'Ja, het bezit van hacktools is altijd strafbaar',
            'Alleen als je ze zelf hebt geschreven',
            'Alleen als je geen certificaat hebt'],
          answer: 0,
          wrong: { 1: 'Het artikel draait om het oogmerk; gereedschap voor eigen lab of opdrachten is legaal.', 2: 'Wie de tool schreef, maakt niet uit; het oogmerk telt.', 3: 'Een certificaat heeft geen juridische betekenis voor dit artikel.' },
          explain: 'Art. 139d Sr vereist het oogmerk om een misdrijf te plegen. Het gereedschap zelf is neutraal.' },
        { q: 'Welke leidraad publiceerde het NCSC voor het verantwoord melden van kwetsbaarheden?', options: ['De Leidraad Coordinated Vulnerability Disclosure', 'De OWASP Top 10', 'Het Keurmerk Pentesten', 'De beleidsbrief ethisch hacken'], answer: 0,
          wrong: { 1: 'De OWASP Top 10 is een lijst van webrisico\'s van OWASP, niet van het NCSC.', 2: 'Het Keurmerk Pentesten is van het CCV.', 3: 'De beleidsbrief ethisch hacken is van het Openbaar Ministerie.' },
          explain: 'Het NCSC publiceerde de Leidraad CVD (2013, herzien 2018).' },
      ],
    },
  ],
  check: [
    { q: 'Welke rol werkt het meest binnen één bedrijf aan de veiligheid van de eigen software, met code reviews en threat modeling?', options: ['Bug bounty hunter', 'AppSec-engineer', 'Red teamer', 'Security consultant'], answer: 1, explain: 'Een AppSec- of product-security-engineer maakt de eigen producten veiliger, in het ontwikkelteam.' },
    { q: 'Welk certificaat noemen Nederlandse pentestvacatures het vaakst?', options: ['CEH', 'OSCP', 'CRTO', 'eJPT'], answer: 1, explain: 'OSCP is de de-facto standaard in pentestvacatures.' },
    { q: 'Wat betekent "wederrechtelijk" in art. 138ab Sr?', options: ['Zonder recht, dus zonder geldige toestemming', 'Met opzet', 'Met schade tot gevolg', 'Via internet'], answer: 0, explain: 'Wederrechtelijk betekent zonder recht; toestemming van de rechthebbende neemt dat weg.' },
    { q: 'Wat is de beleidsbrief ethisch hacken van het OM?', options: ['Een afwegingskader achteraf bij de vraag of het OM vervolgt', 'Een vergunning om zonder opdracht te testen', 'Een lijst met toegestane tools', 'Een certificaat voor ethical hackers'], answer: 0, explain: 'Het OM weegt achteraf maatschappelijk belang, proportionaliteit en subsidiariteit; het is geen vrijbrief.' },
  ],
  terms: [
    { term: 'Ethical hacker', def: 'Verzamelnaam voor iemand die met toestemming systemen aanvalt om ze veiliger te maken: pentester, red teamer, bug bounty hunter en verwante rollen.' },
    { term: 'Red teaming', def: 'Langlopende, doelgerichte simulatie van een echte tegenstander, waarbij ook wordt getoetst of de verdediging de aanval opmerkt.' },
    { term: 'AppSec', def: 'Application security: het veiliger maken van software tijdens ontwerp en ontwikkeling, met code reviews, threat modeling en tests in de ontwikkelstraat.' },
    { term: 'VOG', def: 'Verklaring Omtrent het Gedrag van Justis; werkgevers in security vragen hem vrijwel altijd.' },
    { term: 'OSCP en OSCP+', def: 'Praktijkcertificaat van OffSec (PEN-200). Sinds eind 2024 krijg je naast het blijvende OSCP ook OSCP+, dat na drie jaar verloopt tenzij je het onderhoudt.' },
    { term: 'Praktijkexamen', def: 'Examen waarin je zelf een omgeving test en daarover rapporteert, in plaats van meerkeuzevragen te beantwoorden.' },
    { term: 'Writeup', def: 'Uitgewerkt verslag van hoe je een machine of uitdaging oploste, inclusief keuzes, doodlopende sporen en lessen voor de verdediger.' },
    { term: 'Computervredebreuk', def: 'Opzettelijk en wederrechtelijk binnendringen in een geautomatiseerd werk (art. 138ab Sr).' },
    { term: 'Vrijwaring', def: 'Afspraak in de opdracht waarin de opdrachtgever bevestigt dat je in zijn opdracht handelt en bepaalde risico\'s voor zijn rekening neemt.' },
    { term: 'Proportionaliteit en subsidiariteit', def: 'Criteria uit het OM-beleid: niet verder gaan dan nodig, en geen minder ingrijpende weg hebben gehad.' },
    { term: 'Coordinated Vulnerability Disclosure (CVD)', def: 'Verantwoord melden van een kwetsbaarheid aan de eigenaar, die tijd krijgt om te herstellen voordat er iets openbaar wordt. Zie de NCSC-leidraad.' },
  ],
  resources: [
    { title: 'NCSC — Coordinated Vulnerability Disclosure: de leidraad', url: 'https://www.ncsc.nl/contact/kwetsbaarheid-melden' },
    { title: 'Wetboek van Strafrecht, art. 138ab (wetten.overheid.nl)', url: 'https://wetten.overheid.nl/BWBR0001854/' },
    { title: 'OffSec — OSCP+ en PEN-200', url: 'https://www.offsec.com/courses/pen-200/' },
    { title: 'TCM Security — PNPT', url: 'https://certifications.tcm-sec.com/pnpt/' },
  ],
});
