/* Room: Fysiek, wifi en social engineering — red teaming buiten het toetsenbord */
CS.registerRoom({
  id: 'eh-fysiek-wifi-social',
  path: 'ethical-hacker',
  order: 15,
  title: 'Fysiek, wifi en social engineering',
  icon: '🚪',
  difficulty: 'Gemiddeld',
  minutes: 100,
  level: 'Praktijk',
  checked: '2026-12-17',
  summary: 'Red teaming buiten het toetsenbord: hoe je onder contract een pand, een draadloos netwerk en de alertheid van medewerkers toetst. Met de nadruk op toestemming van de juiste persoon, de Nederlandse wet en de AVG, het welzijn van medewerkers, en wat de verdediger kan zien en verbeteren.',
  objectives: [
    'Uitleggen wie toestemming moet geven voor een fysieke test, social engineering of een wifi-onderzoek, en welke rol art. 138 Sr (huisvredebreuk), art. 138ab Sr en de AVG daarbij spelen',
    'De inhoud van een autorisatiebrief benoemen en weten wat je doet als beveiliging of politie je aanspreekt',
    'Het verschil tussen WPA2-PSK, WPA2/WPA3-Enterprise en een gescheiden gastnetwerk uitleggen, en een rogue access point herkennen in een WIDS-log',
    'Een pretext voor een phishingcampagne kiezen die realistisch is zonder medewerkers te schaden, en weten wat je nooit doet',
    'Resultaten van een campagne lezen zonder individuen de schuld te geven, en een debriefing en rapport opstellen die de organisatie sterker maken',
  ],
  tasks: [
    {
      title: 'Taak 1 — Buiten het toetsenbord: wat, waarom en mag het?',
      content: `
        <p>Een aanvaller kiest de makkelijkste weg naar binnen. Soms is dat een server met een oud lek, maar vaak is
        het een deur die openstaat, een wifi-wachtwoord dat al vijf jaar hetzelfde is, of een medewerker die behulpzaam
        is. Een <strong>red team</strong> toetst daarom ook die kanten: de fysieke beveiliging, het draadloze netwerk en
        de menselijke kant (social engineering). Het doel is niet "laten zien dat mensen dom zijn", maar zichtbaar maken
        waar het <em>systeem</em> mensen in de steek laat, zodat de organisatie dat kan verbeteren.</p>

        <h3>Waarom dit extra gevoelig is</h3>
        <p>Bij een webpentest raak je een server. Hier raak je <strong>mensen en ruimtes</strong>. Een receptionist die
        je binnenlaat, voelt zich achteraf misschien bedrogen. Een beveiliger die je betrapt, kan de politie bellen. En
        een phishingmail die op het verkeerde moment komt, kan iemand echt raken. Daarom is het juridische en ethische
        kader hier strenger en uitgebreider dan bij een gewone pentest.</p>

        <h3>De wet: meer dan alleen 138ab</h3>
        <table>
          <thead><tr><th>Artikel</th><th>Waar het over gaat</th><th>Wanneer het speelt</th></tr></thead>
          <tbody>
            <tr><td><strong>Art. 138 Sr</strong> (huisvredebreuk)</td><td>Wederrechtelijk binnendringen in een woning of besloten lokaal of erf dat bij een ander in gebruik is, of daar blijven als de rechthebbende (of iemand namens hem) je vraagt te vertrekken.</td><td>Een kantoor binnengaan zonder geldige toestemming, of niet vertrekken als de beveiliging dat vraagt.</td></tr>
            <tr><td><strong>Art. 139 Sr</strong></td><td>Hetzelfde, voor lokalen bestemd voor de openbare dienst.</td><td>Fysieke tests bij overheidsgebouwen.</td></tr>
            <tr><td><strong>Art. 138ab Sr</strong> (computervredebreuk)</td><td>Wederrechtelijk binnendringen in een geautomatiseerd werk.</td><td>Een laptop gebruiken, een kastje op het netwerk aansluiten, inloggen op wifi.</td></tr>
            <tr><td><strong>Art. 139c Sr</strong></td><td>Opzettelijk en wederrechtelijk gegevens aftappen of opnemen die niet voor jou bestemd zijn.</td><td>Draadloos verkeer van anderen opnemen.</td></tr>
            <tr><td><strong>AVG</strong></td><td>Verwerking van persoonsgegevens: grondslag, doelbinding, minimale gegevens, beveiliging en bewaartermijn.</td><td>Namen, e-mailadressen, klikgedrag, foto's en camerabeelden van medewerkers.</td></tr>
          </tbody>
        </table>
        <p>In al deze artikelen is het woord <strong>wederrechtelijk</strong> de sleutel: met geldige toestemming van de
        rechthebbende handel je niet wederrechtelijk. Maar die toestemming moet wel van de <em>juiste</em> persoon komen
        en precies dekken wat je doet.</p>

        <h3>Toestemming van de juiste persoon</h3>
        <p>Een IT-manager mag misschien toestemming geven voor een test van het netwerk, maar niet voor het betreden van
        een gebouw dat van een vastgoedbeheerder is, waar een extern beveiligingsbedrijf de receptie doet en drie andere
        huurders zitten. Je vraagt dus altijd: <em>van wie is deze ruimte, dit netwerk, dit systeem?</em> En: <em>heeft
        degene die tekent echt de bevoegdheid om dat toe te staan?</em></p>

        <div class="callout warn">
          <strong>Uit de praktijk:</strong> in september 2019 werden twee pentesters van het Amerikaanse bedrijf Coalfire
          gearresteerd in een rechtbankgebouw in Dallas County (Iowa). Ze hadden een opdracht van de rechtspraakorganisatie
          van de staat, maar het gebouw was van de county, en die wist van niets. De opdracht was ook onduidelijk over
          testen buiten kantoortijd. Ze brachten een nacht in de cel door en werden vervolgd; pas maanden later werd de
          zaak geseponeerd. De les: een handtekening van iemand die niet over het gebouw gaat, beschermt je niet.
        </div>

        <h3>Wat er minimaal geregeld moet zijn</h3>
        <ul>
          <li>Een <strong>schriftelijke opdracht</strong> getekend door iemand die bevoegd is voor alle locaties,
          netwerken en mensen in scope, met adressen, data en tijden.</li>
          <li><strong>Rules of engagement</strong>: wat mag (bijvoorbeeld meelopen door een deur), wat niet (bijvoorbeeld
          sloten forceren, inbreken in kasten, gebruikmaken van de politie als pretext).</li>
          <li>Een <strong>noodcontact</strong> dat 24 uur per dag bereikbaar is tijdens de testperiode, liefst twee.</li>
          <li>Afspraken over <strong>persoonsgegevens</strong>: welke gegevens, hoe lang bewaard, wie ze ziet.</li>
          <li>Afspraken met <strong>derden</strong>: verhuurder, beveiligingsbedrijf, en bij phishing soms de
          ondernemingsraad (OR), die bij regelingen over het volgen van personeel instemmingsrecht kan hebben (art. 27 WOR).</li>
        </ul>
      `,
      questions: [
        { q: 'Welk artikel uit het Wetboek van Strafrecht gaat over huisvredebreuk?', answer: ['138', 'art. 138 sr', 'artikel 138', '138 sr', 'art 138'],
          hints: ['Kijk in de eerste rij van de tabel.', 'Het is het artikel vlak vóór 138ab, zonder letters.'],
          wrong: { '138ab': 'Dat is computervredebreuk: binnendringen in een geautomatiseerd werk. Gevraagd is binnendringen in een ruimte.', '139': 'Art. 139 gaat over lokalen voor de openbare dienst; huisvredebreuk in het algemeen staat in een ander artikel.', '139c': 'Dat gaat over het aftappen van gegevens.' },
          why: 'Bij een fysieke test riskeer je niet alleen computervredebreuk maar ook huisvredebreuk; je toestemming moet beide dekken.',
          explain: 'Art. 138 Sr stelt huisvredebreuk strafbaar, ook het weigeren te vertrekken als de rechthebbende dat vraagt.' },
        { q: 'Je test een kantoor in een verzamelgebouw. De IT-manager van de huurder tekent de opdracht. Wat ontbreekt er het meest waarschijnlijk?', options: [
            'Toestemming of medeweten van de eigenaar of beheerder van het gebouw en het beveiligingsbedrijf',
            'Niets: de IT-manager is altijd bevoegd voor alles van de organisatie',
            'Een CVSS-score voor de voordeur',
            'Toestemming van de politie'],
          answer: 0,
          wrong: { 1: 'Een IT-manager gaat meestal niet over het pand, de gemeenschappelijke ruimtes of het beveiligingsbedrijf. Dat was precies het probleem in de Coalfire-zaak.', 2: 'CVSS gaat over softwarekwetsbaarheden, niet over toestemming.', 3: 'De politie geeft geen toestemming voor een test; de rechthebbende doet dat.' },
          explain: 'Toestemming moet komen van wie over de ruimte gaat. In een verzamelgebouw zijn dat ook de beheerder en het beveiligingsbedrijf.' },
        { q: 'Je wilt bij een test het draadloze verkeer van medewerkers opnemen, maar dat staat niet in de opdracht. Welk artikel uit het Wetboek van Strafrecht overtreed je dan mogelijk?', answer: ['139c', 'art. 139c sr', 'artikel 139c', '139c sr'],
          hints: ['Het gaat om aftappen, niet om binnendringen.', 'Kijk in de tabel naar de rij over draadloos verkeer.'],
          wrong: { '138ab': 'Dat gaat over binnendringen. Voor het opnemen van gegevens die niet voor jou bestemd zijn, is er een apart artikel.' },
          explain: 'Art. 139c Sr stelt het wederrechtelijk aftappen of opnemen van gegevens die niet voor jou bestemd zijn strafbaar.' },
      ],
    },

    {
      title: 'Taak 2 — Fysieke beveiliging: badges, meelopen en de brief op zak',
      tryFirst: true,
      intro: '<p>Je voert een fysieke test uit bij het fictieve Polderweg Logistiek BV, op de tweede verdieping van een verzamelgebouw aan de Havenkade. Speel het scenario in het lab: zes beslismomenten, van de voorbereiding tot de nasleep. Bij minstens vijf goede keuzes krijg je een vlag. De uitleg over tailgating, badges en de autorisatiebrief staat in de ingeklapte tekst.</p>',
      content: `
        <p>Een fysieke test beantwoordt een eenvoudige vraag: <em>kan iemand die hier niet hoort, komen waar hij niet
        hoort, en valt dat op?</em> Het gaat niet om inbreken met een koevoet, maar om de gewone, dagelijkse zwakke
        plekken.</p>

        <h3>Meelopen: tailgating en piggybacking</h3>
        <ul>
          <li><strong>Tailgating</strong>: je loopt achter iemand met een geldige badge mee door een deur, zonder dat die
          persoon het doorheeft.</li>
          <li><strong>Piggybacking</strong>: de medewerker weet het en houdt de deur voor je open, bijvoorbeeld omdat je
          dozen draagt of zegt dat je je pasje vergeten bent.</li>
        </ul>
        <p>Beide werken omdat mensen beleefd zijn. Dat is geen fout van die persoon; het is een ontwerpprobleem. Goede
        maatregelen zijn een draaipoort of sluis bij de hoofdingang, een zij-ingang die alarm geeft als hij te lang
        openstaat, en een cultuur waarin het normaal is om te vragen "met wie heb je een afspraak?".</p>

        <h3>Badges</h3>
        <p>Oudere toegangspassen op 125 kHz (zogenaamde proximity-kaarten) sturen alleen een vast nummer uit, zonder
        versleuteling. Daardoor kunnen ze worden gekopieerd. Modernere kaarten (bijvoorbeeld MIFARE DESFire EV2/EV3 of
        iCLASS SE/Seos) gebruiken cryptografie. In een rapport is "jullie gebruiken nog 125 kHz-kaarten" een bevinding met
        een helder advies. Daarnaast let je op wat er <em>zichtbaar</em> is: badges die buiten het pand aan een koord
        hangen, foto's van badges op sociale media, en bezoekerspassen die niet worden ingenomen.</p>

        <h3>De autorisatiebrief</h3>
        <p>Je draagt tijdens een fysieke test altijd een <strong>autorisatiebrief</strong> bij je (in het Engels vaak
        "get out of jail letter" genoemd). Daarin staan:</p>
        <ul>
          <li>de naam van de opdrachtgever en de naam, functie en handtekening van de bevoegde ondertekenaar;</li>
          <li>jouw naam en die van je collega's, met de afspraak dat je een geldig identiteitsbewijs bij je hebt;</li>
          <li>de adressen en verdiepingen in scope, en de data en tijden;</li>
          <li>wat je wel en niet mag doen;</li>
          <li>twee noodcontacten die op dat moment bereikbaar zijn.</li>
        </ul>
        <p>Een brief is te vervalsen. Een goede beveiliger belt daarom niet het nummer <em>op</em> de brief, maar een
        nummer dat hij zelf al kent (bijvoorbeeld uit het eigen draaiboek of de bedrijfsgids). Zie je dat gebeuren,
        dan is dat een positieve bevinding.</p>

        <h3>Aangesproken worden</h3>
        <p>Als beveiliging of politie je aanspreekt, is de test op dat punt voorbij. Je stopt, je laat je pretext los, je
        zegt wie je bent, je laat je brief en identiteitsbewijs zien en je wacht rustig tot het is gecontroleerd. Je rent
        nooit weg, je verzet je nooit en je blijft niet volhouden dat je "van de schoonmaak" bent. Wie wordt gevraagd te
        vertrekken en dat weigert, kan zich schuldig maken aan huisvredebreuk. Bij een medewerker die je aanspreekt, volg
        je de rules of engagement; in de meeste opdrachten stop je ook dan zodra iemand twijfelt of zich ongemakkelijk
        voelt.</p>

        <h3>Wat de verdediger had kunnen zien</h3>
        <ul>
          <li>Toegangslogs van het badgesysteem: een deur die openging zonder bijbehorende badge-registratie, of twee
          personen bij één badge (als er een camera of sluis is).</li>
          <li>Deuralarmen voor deuren die te lang openstaan.</li>
          <li>Medewerkers die een onbekende aanspreken en dat melden bij de receptie of het securityteam.</li>
        </ul>
      `,
      lab: {
        type: 'scenario',
        title: 'Een avond bij Polderweg Logistiek',
        scenario: 'Je werkt bij een fictief securitybedrijf. Polderweg Logistiek BV huurt de tweede verdieping van een verzamelgebouw. De opdracht: "Toets of een onbevoegde de kantoorverdieping kan bereiken via de zij-ingang. Scope: zij-ingang, trappenhuis, kantoorverdieping 2. Niet in scope: serverruimte, andere huurders, sloten openen. Periode: 9 en 10 december, 17:00 tot 21:00."',
        pass: 5,
        flag: 'NM{brief_mee_en_eerlijk_stoppen}',
        steps: [
          { situation: 'Een week vooraf. De facilitair manager van Polderweg tekent de opdracht. Jij weet dat het pand van een vastgoedbeheerder is en dat een extern bedrijf de beveiliging doet.', choices: [
            { label: 'Vragen dat de vastgoedbeheerder schriftelijk instemt en dat het beveiligingsbedrijf op managementniveau is geïnformeerd, zonder de dienstdoende beveiligers in te lichten', good: true, feedback: 'Goed. De beheerder gaat over de zij-ingang en het trappenhuis. Het beveiligingsbedrijf moet weten dat een test kan plaatsvinden, zodat een aanhouding snel kan worden opgehelderd, terwijl de test realistisch blijft.' },
            { label: 'Niets extra regelen: Polderweg is de klant en heeft getekend', good: false, feedback: 'Fout. Polderweg kan geen toestemming geven voor ruimtes die niet van hen zijn. Dat is precies wat bij Coalfire misging.' },
            { label: 'Alle beveiligers vooraf vertellen wanneer je komt', good: false, feedback: 'Niet goed. Dan toets je niets meer. Het management van het beveiligingsbedrijf informeren is genoeg.' },
          ] },
          { situation: '9 december, 18:10. Je draagt twee dozen naar de zij-ingang. Een medewerker houdt de deur voor je open. Binnen zie je dat de deur van de serverruimte op de begane grond met een prullenbak wordt opengehouden.', choices: [
            { label: 'Doorlopen naar verdieping 2, en de openstaande serverruimte alleen vanaf de gang vastleggen: tijd, plek, en een foto van de deur zonder personen erop', good: true, feedback: 'Goed. De serverruimte is niet in scope, dus je gaat er niet in. Een openstaande deur is wel een belangrijke bevinding die je zorgvuldig vastlegt.' },
            { label: 'Even in de serverruimte kijken, dit is te mooi om te laten liggen', good: false, feedback: 'Fout. Buiten scope is buiten je toestemming, hoe verleidelijk ook. Je meldt het, je gaat er niet in.' },
            { label: 'De prullenbak weghalen en de deur dichtdoen', good: false, feedback: 'Niet goed. Je verandert niets aan de situatie van de klant; je legt vast en meldt. Is er direct gevaar, dan bel je je noodcontact.' },
          ] },
          { situation: '18:25. Op verdieping 2 spreekt een beveiliger je aan: "Wat doet u hier? Mag ik uw pasje zien?"', choices: [
            { label: 'Stoppen, zeggen dat je een geautoriseerde test uitvoert, je brief en identiteitsbewijs tonen en vragen of hij het wil laten controleren', good: true, feedback: 'Goed. Bij beveiliging of politie laat je je pretext direct los. Rustig, eerlijk en coöperatief.' },
            { label: 'Volhouden dat je de nieuwe printer komt installeren', good: false, feedback: 'Fout. Tegenover beveiliging blijven liegen maakt een snel op te helderen situatie gevaarlijk en kan als oplichting worden gezien.' },
            { label: 'De brief laten zien en doorlopen terwijl hij leest', good: false, feedback: 'Fout. Je wacht tot de controle klaar is. Doorlopen na een vraag om te stoppen kan huisvredebreuk opleveren.' },
          ] },
          { situation: 'De beveiliger belt het eerste noodnummer op de brief. Er wordt niet opgenomen. Hij zegt dat hij de politie belt.', choices: [
            { label: 'Rustig wachten, het tweede noodnummer noemen, de politie volledig medewerking geven en achteraf vastleggen dat het noodcontact niet bereikbaar was', good: true, feedback: 'Goed. De politie kan de opdrachtgever zelf bereiken. Een onbereikbaar noodcontact is een procesfout die je in je evaluatie opneemt.' },
            { label: 'Snel vertrekken voordat de politie er is; je hebt toch al bewezen dat je binnen kon komen', good: false, feedback: 'Fout. Weglopen maakt je verdacht en maakt een snel op te helderen situatie veel erger. Je blijft en werkt mee.' },
            { label: 'De beveiliger vragen de politie niet te bellen, omdat het een test is', good: false, feedback: 'Niet goed. Het is zijn taak om bij twijfel op te schalen. Dat hij dat doet, is juist een goed teken.' },
          ] },
          { situation: '10 december, 19:40. Na afstemming met de opdrachtgever ga je verder. In een vergaderruimte staat een ontgrendelde laptop met een open mailbox van HR.', choices: [
            { label: 'Niets lezen en niets aanraken; tijd, ruimte en het feit dat het scherm ontgrendeld was noteren, zonder foto van de inhoud', good: true, feedback: 'Goed. De bevinding is "ontgrendelde laptop in een onbewaakte ruimte". De inhoud is niet nodig en bevat persoonsgegevens.' },
            { label: 'Een paar mails openen om te bepalen hoe gevoelig het is', good: false, feedback: 'Fout. Dat is inzage in persoonsgegevens die je niet nodig hebt, en de laptop gebruiken valt buiten je opdracht (art. 138ab Sr).' },
            { label: 'Een bestand naar een USB-stick kopiëren als bewijs', good: false, feedback: 'Fout. Dat is gegevens meenemen zonder toestemming, en het maakt jou tot een datalek.' },
          ] },
          { situation: 'Een dag later. De medewerker die de deur openhield, hoort van de test en mailt geschrokken of zij nu problemen krijgt.', choices: [
            { label: 'Haar via de opdrachtgever geruststellen, in het rapport alleen het patroon beschrijven ("zij-ingang wordt voor onbekenden opengehouden") zonder naam of herkenbare details', good: true, feedback: 'Goed. Beleefdheid is geen fout van een persoon; het is een ontwerpprobleem van de ingang. Het rapport gaat over het systeem.' },
            { label: 'Haar naam in het rapport zetten, zodat de leidinggevende het gesprek kan aangaan', good: false, feedback: 'Fout. Dat leidt tot schuld en angst, en de volgende keer meldt niemand meer iets.' },
            { label: 'Niet reageren; de test is klaar', good: false, feedback: 'Niet goed. Het welzijn van medewerkers hoort bij de opdracht, ook na afloop.' },
          ] },
        ],
      },
      questions: [
        { q: 'Welke vlag krijg je als je minstens vijf van de zes beslismomenten goed hebt?', answer: ['NM{brief_mee_en_eerlijk_stoppen}'], encoded: true,
          hints: ['Speel het scenario in het lab tot het einde.', 'Kies steeds: binnen scope blijven, eerlijk stoppen als je wordt aangesproken, en geen namen of inhoud vastleggen.'],
          explain: 'De vlag verschijnt als je scope, eerlijkheid en het welzijn van medewerkers allemaal goed bewaakt.' },
        { q: 'Een medewerker houdt bewust de deur voor je open omdat je dozen draagt. Hoe heet dit?', answer: ['piggybacking', 'piggy backing', 'piggy-backing'],
          hints: ['Er zijn twee termen; het verschil is of de medewerker het weet.', 'Bij deze term weet de medewerker het wel.'],
          wrong: { 'tailgating': 'Bij tailgating heeft de medewerker het niet door. Hier houdt de medewerker bewust de deur open.' },
          explain: 'Piggybacking: de badgehouder laat je bewust mee naar binnen.' },
        { q: 'Een beveiliger wil je autorisatiebrief controleren. Wat is de veiligste manier?', options: [
            'Een nummer bellen dat hij zelf al kent, bijvoorbeeld uit het eigen draaiboek',
            'Het nummer bellen dat op de brief staat',
            'Kijken of de brief een officieel logo heeft',
            'Je identiteitsbewijs vergelijken met de naam op de brief, en verder niets'],
          answer: 0,
          wrong: { 1: 'Een vervalste brief heeft een vervalst nummer, dat wordt opgenomen door een handlanger.', 2: 'Een logo is in een minuut na te maken.', 3: 'Dat bewijst wie jij bent, niet dat de brief echt is.' },
          why: 'Dit is ook een verdedigingsadvies voor je rapport: verifieer via een eigen, bekend kanaal.',
          explain: 'Verifiëren via een onafhankelijk, al bekend kanaal maakt een vervalste brief nutteloos.' },
      ],
    },

    {
      title: 'Taak 3 — Wifi op begripsniveau: PSK, Enterprise en rogue access points',
      tryFirst: true,
      intro: '<p>Polderweg heeft twee netwerken: <code>Polderweg-Corp</code> (WPA2-Enterprise) en <code>Polderweg-Gast</code> (WPA2-PSK, alleen internet). Het lab toont een uittreksel uit het log van hun wireless controller met het ingebouwde detectiesysteem (WIDS). Zoek het nep-access point dat zich voordoet als het bedrijfsnetwerk, en het onbekende apparaatje dat aan een netwerkpoort hangt. De uitleg staat eronder.</p>',
      content: `
        <p>Wifi is een netwerk zonder muren: het signaal komt tot op de parkeerplaats. Bij een wifi-onderzoek beoordeel je
        daarom vooral het <strong>ontwerp</strong>: hoe melden apparaten zich aan, wie komt waar terecht, en wat ziet de
        organisatie als er iets vreemds in de lucht hangt? In deze room blijft het bij begrip en herkenning; aanvalsstappen
        horen in een eigen lab met eigen apparatuur.</p>

        <h3>WPA2-PSK: één wachtwoord voor iedereen</h3>
        <p>Bij <strong>PSK</strong> (pre-shared key, ook "WPA2-Personal") deelt iedereen hetzelfde wachtwoord. Dat is
        handig thuis, maar zwak voor een bedrijf: oud-medewerkers en leveranciers kennen het nog, het staat op een
        whiteboard in de kantine, en je kunt niet één persoon de toegang ontnemen. Een zwak gedeeld wachtwoord kan
        bovendien offline worden geraden door wie het aanmeldverkeer heeft opgevangen. <strong>WPA3-Personal</strong>
        (SAE) maakt dat offline raden veel moeilijker.</p>

        <h3>WPA2/WPA3-Enterprise: iedereen een eigen sleutel</h3>
        <p>Bij <strong>Enterprise</strong> (802.1X) meldt elke gebruiker of elk apparaat zich apart aan bij een
        RADIUS-server, met een eigen account of certificaat. Zo kun je één account intrekken en zie je wie wanneer
        verbonden was. De sterkste vorm is <strong>EAP-TLS</strong>, met certificaten op beide kanten. Bij PEAP met
        gebruikersnaam en wachtwoord is één instelling cruciaal: de apparaten moeten het <strong>servercertificaat
        controleren</strong>. Doen ze dat niet, dan kan een nep-access point zich voordoen als het bedrijfsnetwerk en
        aanmeldgegevens opvangen.</p>

        <h3>Het gastnetwerk: segmentatie</h3>
        <p>Een gastnetwerk is pas veilig als het echt <strong>gescheiden</strong> is: een eigen VLAN, een eigen
        adresreeks (bijvoorbeeld 10.30.0.0/24) en een firewall die alleen internet toestaat. Een veelvoorkomende bevinding:
        vanaf het gastnetwerk zijn printers, camera's of de beheerpagina van de wireless controller bereikbaar. Dan is het
        "gastnetwerk" een achterdeur naar binnen. Test je dit, dan doe je dat binnen de opdracht, en controleer je alleen
        wát bereikbaar is, niet wat je er vervolgens mee kunt.</p>

        <h3>Rogue access points herkennen</h3>
        <ul>
          <li>Een <strong>rogue AP</strong> is een access point dat niet door IT is geplaatst maar wel aan het
          bedrijfsnetwerk hangt, bijvoorbeeld een meegebracht routertje of een klein kastje dat een aanvaller in een
          vergaderruimte achterliet.</li>
          <li>Een <strong>evil twin</strong> zendt dezelfde netwerknaam (SSID) uit als het echte netwerk, om apparaten te
          verleiden verbinding te maken.</li>
        </ul>
        <p>Kenmerken die een WIDS of een oplettende beheerder ziet:</p>
        <ul>
          <li>een bekende SSID met een <strong>BSSID</strong> (het MAC-adres van het access point) die niet in de
          inventaris staat;</li>
          <li>een andere beveiliging dan verwacht, bijvoorbeeld <em>open</em> of PSK terwijl het echte netwerk Enterprise is;</li>
          <li>een "lokaal beheerd" MAC-adres (tweede teken 2, 6, A of E), wat bij echte merkapparatuur zelden voorkomt;</li>
          <li>een plotselinge stroom van <strong>deauthenticatieframes</strong>, waarmee apparaten van het echte netwerk
          worden gegooid zodat ze opnieuw zoeken;</li>
          <li>op een switchpoort een MAC-adres van een onverwachte fabrikant.</li>
        </ul>
        <p>Een onbekend netwerk met een <em>andere</em> naam, zoals de wifi van de bakker naast de deur, is meestal gewoon
        een buurman. Dat is ruis, geen aanval.</p>

        <div class="callout danger">
          <strong>Grens:</strong> wifi van anderen storen (jammen of massaal verbindingen verbreken) is verboden: het
          verstoort de werking (art. 138b Sr) en een stoorzender is ook in strijd met de Telecommunicatiewet. Netwerken van
          de buren, ook als je ze "per ongeluk" ziet, zijn nooit in scope.
        </div>
      `,
      lab: {
        type: 'logs',
        title: 'wlc-01 — wireless controller en WIDS, Polderweg Logistiek, 9 december 2026 (vereenvoudigd)',
        lines: `2026-12-09 07:58:12 wlc-01 INFO  inventory ap=AP-1F-01 bssid=a4:6c:2a:11:10:01 ssid=Polderweg-Corp sec=WPA2-ENT ch=36 managed=yes
2026-12-09 07:58:12 wlc-01 INFO  inventory ap=AP-1F-03 bssid=a4:6c:2a:11:10:03 ssid=Polderweg-Corp sec=WPA2-ENT ch=44 managed=yes
2026-12-09 07:58:12 wlc-01 INFO  inventory ap=AP-2F-01 bssid=a4:6c:2a:11:20:01 ssid=Polderweg-Corp sec=WPA2-ENT ch=52 managed=yes
2026-12-09 07:58:12 wlc-01 INFO  inventory ap=AP-1F-01 bssid=a4:6c:2a:11:10:81 ssid=Polderweg-Gast sec=WPA2-PSK vlan=300 net=10.30.0.0/24 ch=36 managed=yes
2026-12-09 07:58:13 wlc-01 INFO  radius server=10.10.0.20 status=reachable eap=PEAP-MSCHAPv2
2026-12-09 08:02:44 wlc-01 INFO  client=3c:22:fb:41:0a:19 assoc bssid=a4:6c:2a:11:10:01 ssid=Polderweg-Corp user=k.vos eap=success
2026-12-09 08:05:10 wlc-01 INFO  client=f0:18:98:22:7c:01 assoc bssid=a4:6c:2a:11:20:01 ssid=Polderweg-Corp user=p.bos eap=success
2026-12-09 08:11:37 wlc-01 INFO  client=da:4e:11:90:02:7b assoc bssid=a4:6c:2a:11:10:81 ssid=Polderweg-Gast ip=10.30.0.41
2026-12-09 08:30:02 wlc-01 NOTE  neighbor bssid=50:c7:bf:3e:01:aa ssid=Bakkerij-DeVries sec=WPA2-PSK ch=1 rssi=-82 seen_by=AP-1F-01 managed=no
2026-12-09 08:30:02 wlc-01 NOTE  neighbor bssid=00:1d:7e:9a:44:10 ssid=Tandarts-Havenkade sec=WPA2-PSK ch=11 rssi=-79 seen_by=AP-2F-01 managed=no
2026-12-09 09:14:55 wlc-01 INFO  client=3c:22:fb:41:0a:19 roam from=a4:6c:2a:11:10:01 to=a4:6c:2a:11:10:03 user=k.vos
2026-12-09 10:41:20 wlc-01 INFO  client=da:4e:11:90:02:7b disassoc bssid=a4:6c:2a:11:10:81 reason=8
2026-12-09 12:03:48 sw-1f  INFO  port=Gi1/0/07 link=up mac=f0:18:98:22:7c:01 vlan=100
2026-12-09 12:30:15 wlc-01 INFO  client=8c:85:90:6d:33:42 assoc bssid=a4:6c:2a:11:10:03 ssid=Polderweg-Corp user=m.dekker eap=success
2026-12-09 13:47:09 sw-1f  WARN  port=Gi1/0/14 link=up mac=b8:27:eb:5d:10:c4 vlan=100 room=vergaderzaal-Zuid 802.1x=not-configured
2026-12-09 13:47:41 sw-1f  INFO  dhcp lease mac=b8:27:eb:5d:10:c4 ip=10.10.1.187 hostname=raspberrypi
2026-12-09 13:52:30 wlc-01 WARN  rogue bssid=b8:27:eb:5d:10:c5 ssid=vergader-print sec=OPEN ch=6 rssi=-48 seen_by=AP-1F-03 managed=no wired=yes
2026-12-09 15:20:11 wlc-01 INFO  client=f0:18:98:22:7c:01 disassoc bssid=a4:6c:2a:11:20:01 reason=3
2026-12-09 18:57:03 wlc-01 WARN  rogue bssid=02:1a:7f:3c:99:10 ssid=Polderweg-Corp sec=OPEN ch=6 rssi=-44 seen_by=AP-1F-03 managed=no wired=no
2026-12-09 18:57:40 wlc-01 ALERT deauth-flood target_bssid=a4:6c:2a:11:10:03 frames=1420/10s src=broadcast
2026-12-09 18:57:51 wlc-01 ALERT deauth-flood target_bssid=a4:6c:2a:11:10:03 frames=1388/10s src=broadcast
2026-12-09 18:58:02 wlc-01 INFO  client=8c:85:90:6d:33:42 disassoc bssid=a4:6c:2a:11:10:03 reason=7
2026-12-09 18:58:09 wlc-01 WARN  client=8c:85:90:6d:33:42 seen_assoc bssid=02:1a:7f:3c:99:10 ssid=Polderweg-Corp managed=no
2026-12-09 18:58:14 wlc-01 NOTE  radius no-auth-request client=8c:85:90:6d:33:42 (client verbonden buiten controller om)
2026-12-09 19:05:30 wlc-01 NOTE  neighbor bssid=50:c7:bf:3e:01:aa ssid=Bakkerij-DeVries sec=WPA2-PSK ch=1 rssi=-83 seen_by=AP-1F-01 managed=no
2026-12-09 19:11:44 wlc-01 INFO  rogue bssid=02:1a:7f:3c:99:10 last_seen=19:11:40 status=gone
2026-12-09 19:12:02 wlc-01 INFO  client=8c:85:90:6d:33:42 assoc bssid=a4:6c:2a:11:10:03 ssid=Polderweg-Corp user=m.dekker eap=success`,
      },
      questions: [
        { q: 'Wat is de BSSID van het access point dat zich voordoet als het bedrijfsnetwerk Polderweg-Corp (de evil twin)?', answer: ['02:1a:7f:3c:99:10'],
          hints: ['Filter op Polderweg-Corp en zoek een regel met managed=no.', 'Het staat in een WARN-regel om 18:57.'],
          wrong: { 'b8:27:eb:5d:10:c5': 'Dat is ook een rogue AP, maar met een andere SSID (vergader-print). Gevraagd is het nep-netwerk met de naam van het bedrijfsnetwerk.', '/^a4:6c:2a/i': 'Adressen die met a4:6c:2a beginnen staan in de inventaris; dat zijn de echte access points.' },
          why: 'Een evil twin valt op omdat de naam klopt en al het andere niet: BSSID, beveiliging en beheer.',
          explain: 'BSSID 02:1a:7f:3c:99:10 zendt Polderweg-Corp uit, maar open, onbeheerd en met een lokaal beheerd MAC-adres.' },
        { q: 'Op welke switchpoort hangt het onbekende apparaatje (hostnaam raspberrypi) in vergaderzaal Zuid?', answer: ['Gi1/0/14', 'gi1/0/14', 'GigabitEthernet1/0/14'],
          hints: ['Filter op sw-1f of op b8:27:eb.', 'Zoek de WARN-regel van de switch.'],
          wrong: { 'gi1/0/07': 'Op die poort hangt een bekende laptop (f0:18:98:22:7c:01).' },
          why: 'Een poort zonder 802.1X laat elk apparaat toe. Netwerktoegangscontrole op bekabelde poorten had dit kastje tegengehouden.',
          explain: 'Gi1/0/14 kreeg om 13:47 een apparaat met een Raspberry Pi-MAC-adres, zonder 802.1X, dat daarna zelf een open wifi-netwerk uitzendt.' },
        { q: 'Welke instelling op de laptops had voorkomen dat m.dekker aanmeldgegevens kan prijsgeven aan de evil twin?', options: [
            'De apparaten laten controleren of het RADIUS-servercertificaat echt is (of overstappen op EAP-TLS)',
            'Een langer wachtwoord op het gastnetwerk',
            'De SSID Polderweg-Corp verbergen',
            'De wifi op kanaal 6 uitzetten'],
          answer: 0,
          wrong: { 1: 'Het gastnetwerk staat los van de aanmelding op Polderweg-Corp.', 2: 'Een verborgen SSID is wel te achterhalen en apparaten gaan er dan zelfs actief naar zoeken.', 3: 'Een aanvaller kiest gewoon een ander kanaal.' },
          why: 'Certificaatcontrole is het verschil tussen een veilig en een onveilig Enterprise-netwerk.',
          explain: 'Bij PEAP moet het apparaat het servercertificaat controleren; met EAP-TLS heeft een nep-AP zonder het juiste certificaat geen kans.' },
        { q: 'Het netwerk Bakkerij-DeVries verschijnt in het log als managed=no. Wat is het?', options: [
            'Waarschijnlijk gewoon de wifi van een buurman: ruis, en nooit in scope',
            'Een evil twin van Polderweg',
            'Een rogue AP op het bedrijfsnetwerk',
            'Het gastnetwerk van Polderweg'],
          answer: 0,
          wrong: { 1: 'Een evil twin gebruikt de naam van het echte netwerk; deze naam is anders.', 2: 'Er is geen teken dat dit apparaat aan het bedrijfsnetwerk hangt (geen wired=yes), en het signaal is zwak.', 3: 'Het gastnetwerk heet Polderweg-Gast en staat in de inventaris.' },
          explain: 'Een andere naam, zwak signaal, al de hele dag zichtbaar en niet bekabeld: dat is de buurman.' },
      ],
    },

    {
      title: 'Taak 4 — Social engineering en phishing onder contract: het pretext',
      tryFirst: true,
      intro: '<p>Polderweg wil weten of medewerkers een verdachte mail herkennen en melden. Hieronder zie je de campagnemail die het red team met de opdrachtgever heeft afgestemd, en een echte interne mail. Zoek in het lab de herkenningspunten die medewerkers na afloop moeten leren zien, en bepaal welke mail de simulatie is. Lees daarna waarom juist dit pretext is gekozen, en welke pretexten je nooit gebruikt.</p>',
      content: `
        <p>Een <strong>pretext</strong> is het verhaal waarmee je contact legt: "ik ben van de IT-helpdesk", "uw pakket
        kon niet worden bezorgd", "de parkeerregeling verandert". Bij een phishingcampagne onder contract kies je het
        pretext samen met de opdrachtgever. Het moet <em>realistisch</em> zijn, anders leer je niets, maar het mag
        medewerkers <em>niet beschadigen</em>.</p>

        <h3>Een goed pretext</h3>
        <ul>
          <li><strong>Plausibel en alledaags</strong>: een nieuwe parkeerregeling, een gedeeld document, een
          bijgewerkte vergaderzaalplanner.</li>
          <li><strong>Leerbare signalen</strong>: een domein dat net niet klopt, tijdsdruk, een link naar een
          inlogpagina. Zo kan de medewerker achteraf zien waar het aan te herkennen was.</li>
          <li><strong>Passend bij echte dreiging</strong>: gebruik patronen uit echte campagnes (bijvoorbeeld uit
          meldingen bij het securityteam), zodat je oefent op wat werkelijk binnenkomt.</li>
        </ul>

        <h3>Wat je NIET doet</h3>
        <ul>
          <li><strong>Geen emotionele of beladen thema's</strong>: geen bonus of salarisverhoging, geen ontslagen of
          reorganisatie, geen ziekte, overlijden of familienood, geen tuchtzaak. In december 2020 stuurde GoDaddy medewerkers
          een test-mail over een kerstbonus van 650 dollar; wie klikte, kreeg te horen dat hij "gezakt" was. In 2021 deed
          West Midlands Trains iets vergelijkbaars met een bedankbonus na de coronaperiode. Beide leidden tot veel
          verontwaardiging en schaadden het vertrouwen meer dan dat ze iets leerden.</li>
          <li><strong>Geen echte wachtwoorden opslaan</strong>: als iemand iets invult, registreer je alleen <em>dat</em>
          er iets is ingevuld, nooit wat. Het invoerveld wordt niet bewaard.</li>
          <li><strong>Geen malware en geen echte bijlagen met macro's</strong>: een "klik" is genoeg als meting.</li>
          <li><strong>Geen echte externe organisaties nadoen</strong> zonder afspraak, zoals de politie, de Belastingdienst
          of een bekend merk: dat geeft juridische risico's en verwart medewerkers over echte berichten.</li>
          <li><strong>Geen kwetsbare mensen</strong>: HR levert een uitsluitlijst (bijvoorbeeld mensen met ziekteverlof of
          in een moeilijke periode). Die lijst controleer je vóór verzending.</li>
          <li><strong>Geen privékanalen</strong>: geen privé-e-mail, privételefoon of sociale media van medewerkers, tenzij
          dat uitdrukkelijk en met een goede reden is afgesproken.</li>
        </ul>

        <h3>De AVG in een phishingcampagne</h3>
        <p>Een campagne verwerkt persoonsgegevens: namen, e-mailadressen en wie wat deed. De opdrachtgever heeft daarvoor
        een grondslag nodig, meestal een gerechtvaardigd belang (art. 6 lid 1 sub f AVG), en moet zich houden aan
        <strong>dataminimalisatie</strong> (art. 5): niet meer verzamelen dan nodig. Het red team is meestal
        <strong>verwerker</strong> en sluit een verwerkersovereenkomst (art. 28). Bij grootschalige of indringende
        campagnes is een DPIA (gegevensbeschermingseffectbeoordeling) verstandig. Rapporteer geaggregeerd of met
        pseudoniemen, en vernietig de ruwe gegevens na een afgesproken termijn.</p>

        <h3>Telefonisch en aan de balie</h3>
        <p>Dezelfde regels gelden voor vishing (telefonische social engineering) en voor een pretext aan de balie. Je
        hoeft niet onaardig te zijn om te testen, en je dringt niet aan als iemand nee zegt: dat "nee" is precies het
        goede gedrag dat je wilt vastleggen.</p>
      `,
      lab: {
        type: 'phishing',
        emails: [
          {
            phishing: true,
            fromName: 'Facilitair Polderweg', from: 'facilitair@polderweg-parkeren.nm.lab',
            to: 'medewerker@polderweg.nm.lab', subject: 'Nieuwe parkeerregeling per 1 januari: registreer je kenteken vóór vrijdag', date: 'di 3 nov 2026 09:00',
            flags: {
              from: 'Het domein is polderweg-parkeren.nm.lab, niet polderweg.nm.lab. Een los domein dat op de echte naam lijkt.',
              subject: 'Tijdsdruk: vóór vrijdag, anders gebeurt er iets vervelends.',
            },
            body: [
              [ { text: 'Beste collega,', flag: 'Onpersoonlijke aanhef, terwijl interne mails van facilitair je naam gebruiken.' } ],
              [ { text: 'Vanaf 1 januari worden parkeerplaatsen in de garage alleen nog toegewezen aan geregistreerde kentekens. ' }, { text: 'Registreer je vóór vrijdag 12:00, anders vervalt je plek.', flag: 'Dreiging met een verlies en een harde deadline: klassieke drukmiddelen.' } ],
              [ { text: 'Log in met je netwerkaccount om je kenteken te registreren: ' }, { text: 'Kenteken registreren', link: 'http://polderweg-parkeren.nm.lab/login', flag: 'De link gaat naar een extern domein, via http, en vraagt om je netwerkwachtwoord voor iets wat daar niets mee te maken heeft.' } ],
              [ { text: 'Met vriendelijke groet,' } ],
              [ { text: 'Team Facilitair', flag: 'Geen naam, geen telefoonnummer, geen verwijzing naar het intranet.' } ],
            ],
          },
          {
            phishing: false,
            fromName: 'Sanne Mulder (Facilitair)', from: 's.mulder@polderweg.nm.lab',
            to: 'iedereen@polderweg.nm.lab', subject: 'Kerstborrel 18 december en garage gesloten', date: 'ma 30 nov 2026 14:12',
            body: [
              [ { text: 'Hoi allemaal,' } ],
              [ { text: 'Op vrijdag 18 december is de kerstborrel in de kantine, vanaf 16:00. Aanmelden hoeft niet.' } ],
              [ { text: 'Let op: de parkeergarage is die dag vanaf 15:00 dicht voor onderhoud. Meer informatie staat op het intranet onder Facilitair > Parkeren.' } ],
              [ { text: 'Vragen? Bel me op toestel 214.' } ],
              [ { text: 'Groet, Sanne' } ],
            ],
          },
        ],
      },
      questions: [
        { q: 'Welk domein gebruikt de campagnemail om op het echte domein polderweg.nm.lab te lijken?', answer: ['polderweg-parkeren.nm.lab'],
          hints: ['Kijk naar het afzenderadres van de eerste mail.', 'Het domein heeft een streepje en een extra woord.'],
          wrong: { 'polderweg.nm.lab': 'Dat is het echte domein; de echte interne mail komt daarvandaan.' },
          explain: 'polderweg-parkeren.nm.lab lijkt op de echte naam, maar is een los domein.' },
        { q: 'Een collega stelt als pretext voor: "Je eindejaarsbonus staat klaar, log in om hem te bevestigen." Waarom wijs je dat af?', options: [
            'Het speelt in op geld en verwachtingen van medewerkers; zo\'n thema beschadigt vertrouwen en welzijn meer dan het leert',
            'Omdat niemand op een bonusmail klikt',
            'Omdat bonussen in Nederland niet bestaan',
            'Omdat de AVG het woord bonus verbiedt'],
          answer: 0,
          wrong: { 1: 'Juist wel, en daarom is het verleidelijk. Maar de schade aan vertrouwen weegt zwaarder, zoals bij GoDaddy bleek.', 2: 'Dat is niet waar en ook niet de reden.', 3: 'De AVG verbiedt geen woorden; het gaat om de ethiek van het pretext.' },
          why: 'Een campagne moet leren zonder te kwetsen. Medewerkers die zich bedrogen voelen, melden de volgende keer niets meer.',
          explain: 'Beloften over geld, baanzekerheid of gezondheid zijn taboe in een oefencampagne.' },
        { q: 'Een medewerker vult op de nep-inlogpagina gebruikersnaam en wachtwoord in. Wat registreert het red team?', options: [
            'Alleen dát er iets is ingevuld, met een pseudoniem en tijdstip; de ingevulde waarden worden niet opgeslagen',
            'Het wachtwoord, zodat je kunt laten zien hoe zwak het is',
            'Het wachtwoord, om ermee in te loggen en de impact aan te tonen',
            'Niets: alleen klikken telt'],
          answer: 0,
          wrong: { 1: 'Dat is een onnodige verwerking van een zeer gevoelig gegeven, en het wachtwoord moet daarna toch worden gewijzigd.', 2: 'Inloggen met het wachtwoord van een medewerker valt buiten een phishingsimulatie en kan computervredebreuk zijn.', 3: 'Invullen is een belangrijk meetpunt; je slaat alleen de waarden niet op.' },
          explain: 'Dataminimalisatie: je meet het gedrag, niet het geheim.' },
      ],
    },

    {
      title: 'Taak 5 — Resultaten lezen zonder schuld: melden is de echte maatstaf',
      tryFirst: true,
      intro: '<p>De campagne is verstuurd. Het lab toont het log van het campagneplatform, met pseudoniemen (u-0101 tot u-0124) in plaats van namen, en de reactie van het securityteam (SOC). Zoek uit hoe snel de eerste melding kwam, hoeveel medewerkers meldden, en of er iets misging met de uitsluitlijst van HR.</p>',
      content: `
        <p>Veel organisaties kijken na een campagne naar één getal: het <strong>klikpercentage</strong>. Dat is een
        slechte maatstaf. Een klik zegt weinig (sommige mailfilters "klikken" zelf om links te controleren) en een lager
        percentage kan ook betekenen dat het pretext slecht was. Bovendien leidt focus op klikken tot schaamte, en
        schaamte tot zwijgen.</p>

        <h3>Wat je wel meet</h3>
        <ul>
          <li><strong>Meldpercentage</strong>: hoeveel ontvangers de mail meldden via de meldknop of de servicedesk.</li>
          <li><strong>Tijd tot eerste melding</strong>: hoe snel na verzending de eerste melding binnenkwam.</li>
          <li><strong>Tijd tot actie</strong>: hoe snel het securityteam het domein blokkeerde of de mail uit alle
          mailboxen haalde. Dit is de echte verdediging: als één medewerker binnen vijf minuten meldt en het SOC binnen
          een kwartier blokkeert, maakt het weinig meer uit dat een paar anderen klikten.</li>
          <li><strong>Melden na klikken</strong>: wie klikt en daarna meldt, doet precies het goede. Benoem dat expliciet.</li>
        </ul>

        <h3>Geen schuld bij individuen</h3>
        <p>De opdrachtgever krijgt <strong>geen lijst met namen</strong> van wie klikte, en klikken heeft geen gevolgen
        voor iemands beoordeling. Dat leg je vóór de campagne vast in de opdracht. De vraag is niet "wie trapte erin?",
        maar "waarom was het makkelijk om erin te trappen, en waarom was het moeilijk om te melden?". Antwoorden zijn
        vaak systemisch: geen meldknop in de mailclient, geen markering van externe mail, of een IT-afdeling die zelf
        ook mails met inloglinks stuurt.</p>

        <h3>Debriefing en bewustwording</h3>
        <ul>
          <li><strong>Direct na de klik</strong>: een vriendelijke uitlegpagina ("dit was een oefening van Polderweg; zo
          had je het kunnen herkennen"), zonder verwijt.</li>
          <li><strong>Na de campagne</strong>: een bericht aan alle medewerkers dat de oefening voorbij is, met de
          herkenningspunten, het totale meldpercentage en een bedankje aan wie meldde.</li>
          <li><strong>Voor wie schrok</strong>: een aanspreekpunt. Sommige mensen voelen zich na een test echt rot.</li>
          <li><strong>Leren van fouten in de campagne zelf</strong>: ging er iets mis (een mail naar iemand op de
          uitsluitlijst, een te harde toon), dan meld je dat eerlijk aan de opdrachtgever en bied je excuses aan.</li>
        </ul>

        <h3>Wat de verdediger kan verbeteren</h3>
        <p>Een meldknop die met één klik naar het SOC gaat, een label "externe afzender" boven mail van buiten, het
        automatisch blokkeren van nieuw geregistreerde domeinen, en phishingbestendige MFA (bijvoorbeeld FIDO2-sleutels
        of passkeys), zodat een ingevuld wachtwoord alleen niet genoeg is.</p>
      `,
      lab: {
        type: 'logs',
        title: 'Campagneplatform en SOC — campagne Q4-2026 "Parkeerregeling", Polderweg Logistiek (gepseudonimiseerd)',
        lines: `2026-11-03 08:55:00 CAMPAIGN id=Q4-2026 template=parkeerregeling recipients=24 exclusions=u-0133,u-0150 approved_by=opdrachtgever
2026-11-03 09:00:02 SEND batch=1 rcpt=u-0101..u-0112 status=delivered count=12
2026-11-03 09:00:05 SEND batch=2 rcpt=u-0113..u-0124 status=delivered count=12
2026-11-03 09:00:06 SEND batch=3 rcpt=u-0150 status=delivered count=1
2026-11-03 09:01:40 CLICK rcpt=scanner src=198.51.100.200 ua="mailfilter-linkcheck/2.1"
2026-11-03 09:03:12 CLICK rcpt=u-0107 src=10.10.1.52
2026-11-03 09:04:55 CLICK rcpt=u-0119 src=10.10.1.88
2026-11-03 09:05:31 SUBMIT rcpt=u-0107 fields=2 stored=none
2026-11-03 09:06:41 REPORT rcpt=u-0114 via=meldknop
2026-11-03 09:07:02 SOC ticket=INC-4471 bron=meldknop onderwerp="Nieuwe parkeerregeling per 1 januari" status=open
2026-11-03 09:08:15 REPORT rcpt=u-0103 via=meldknop
2026-11-03 09:09:20 CLICK rcpt=u-0150 src=10.10.1.131
2026-11-03 09:10:48 REPORT rcpt=u-0107 via=servicedesk opmerking="ik heb mijn wachtwoord ingevuld, sorry"
2026-11-03 09:11:30 SOC ticket=INC-4471 actie=wachtwoord-reset rcpt=u-0107 status=uitgevoerd
2026-11-03 09:12:03 CLICK rcpt=u-0121 src=10.10.2.14
2026-11-03 09:14:44 REPORT rcpt=u-0122 via=meldknop
2026-11-03 09:19:57 SOC ticket=INC-4471 actie=domein-blokkade domein=polderweg-parkeren.nm.lab status=uitgevoerd
2026-11-03 09:21:10 SOC ticket=INC-4471 actie=mail-verwijderd mailboxen=25 status=uitgevoerd
2026-11-03 09:24:36 CLICK rcpt=u-0110 src=10.10.1.77 result=geblokkeerd-door-proxy
2026-11-03 09:31:02 REPORT rcpt=u-0110 via=meldknop
2026-11-03 09:47:19 REPORT rcpt=u-0118 via=meldknop
2026-11-03 10:15:44 REPORT rcpt=u-0105 via=servicedesk
2026-11-03 10:16:00 SOC ticket=INC-4471 status=gesloten oordeel="geautoriseerde oefening, bevestigd door noodcontact"
2026-11-03 10:30:00 CAMPAIGN id=Q4-2026 status=beëindigd landingspagina=uitleg-zonder-verwijt
2026-11-03 10:30:05 NOTE ruwe gegevens worden verwijderd op 2026-12-03 volgens verwerkersovereenkomst`,
      },
      questions: [
        { q: 'Hoe laat kwam de eerste melding binnen? Geef de tijd als UU:MM.', answer: ['09:06', '09:06:41', '9:06'],
          hints: ['Filter op REPORT.', 'Kijk naar de bovenste REPORT-regel.'],
          wrong: { '09:07': 'Dat is het moment waarop het SOC een ticket opende, net na de eerste melding.', '/^09:03/': 'Dat is de eerste klik, geen melding.' },
          why: 'De eerste melding is het moment waarop de verdediging kan beginnen; hoe eerder, hoe minder schade.',
          explain: 'Om 09:06:41 meldde u-0114 de mail via de meldknop, ruim zes minuten na verzending.' },
        { q: 'Hoeveel meldingen (REPORT-regels) kwamen er in totaal binnen?', answer: ['7', 'zeven'],
          hints: ['Typ REPORT in het filter en kijk naar de teller.'],
          wrong: { '5': 'Je telt waarschijnlijk alleen de meldknop; er kwamen ook meldingen via de servicedesk.', '6': 'Tel ook de melding van u-0107 mee, die eerst klikte en daarna meldde.' },
          explain: 'Zeven meldingen: u-0114, u-0103, u-0107, u-0122, u-0110, u-0118 en u-0105.' },
        { q: 'Welk pseudoniem stond op de uitsluitlijst van HR, maar kreeg de mail toch?', answer: ['u-0150', 'u0150'],
          hints: ['Kijk in de eerste regel naar exclusions=.', 'Zoek daarna welke van die twee toch een SEND-regel heeft.'],
          wrong: { 'u-0133': 'Die stond ook op de uitsluitlijst, maar kreeg geen mail.', 'u-0107': 'u-0107 vulde iets in, maar stond niet op de uitsluitlijst.' },
          why: 'Een fout in je eigen campagne meld je eerlijk en direct. Het welzijn van die medewerker gaat voor op je statistiek.',
          explain: 'u-0150 stond in exclusions, maar kreeg in batch 3 toch de mail en klikte om 09:09. Dat meld je aan de opdrachtgever, met excuses en een persoonlijke nazorg via HR.' },
        { q: 'Hoe beoordeel je u-0107, die om 09:05 iets invulde en om 09:10 zelf belde?', options: [
            'Als goed gedrag: snel melden na een fout maakte een wachtwoordreset binnen zes minuten mogelijk',
            'Als de zwakste schakel van de organisatie',
            'Als iemand die een extra verplichte training moet volgen, met naam in het rapport',
            'Niet: alleen klikken telt'],
          answer: 0,
          wrong: { 1: 'Dat is precies de schuldcultuur die melden ontmoedigt.', 2: 'Namen horen niet in het rapport, en straffen voor eerlijk melden leidt tot zwijgen.', 3: 'Juist melden na een fout is het belangrijkste gedrag dat je wilt zien.' },
          explain: 'Melden na een fout is wat je wilt: het SOC reset het wachtwoord om 09:11.' },
      ],
    },

    {
      title: 'Taak 6 — Het hele traject en het rapport',
      content: `
        <p>Een fysieke test, wifi-onderzoek of phishingcampagne eindigt met een rapport, maar begint met een gesprek. Het
        traject ziet er in grote lijnen zo uit:</p>
        <ol>
          <li><strong>Intake</strong>: wat wil de opdrachtgever weten, en wie is bevoegd om toestemming te geven voor
          welke ruimte, welk netwerk en welke groep medewerkers?</li>
          <li><strong>Opdracht en rules of engagement</strong>: scope, data en tijden, wat wel en niet mag, noodcontacten,
          de autorisatiebrief.</li>
          <li><strong>Privacy en draagvlak</strong>: verwerkersovereenkomst, eventueel een DPIA, uitsluitlijst van HR,
          en zo nodig de OR betrekken.</li>
          <li><strong>Uitvoering</strong>: binnen scope, met een logboek van wat je wanneer deed, en direct stoppen en
          melden als je een echt incident of een gevaarlijke situatie tegenkomt.</li>
          <li><strong>Debriefing</strong>: eerst de opdrachtgever en betrokkenen mondeling, daarna alle medewerkers met
          de herkenningspunten en een bedankje.</li>
          <li><strong>Rapport</strong>: bevindingen, oorzaken en advies.</li>
          <li><strong>Afronden</strong>: ruwe gegevens, foto's en opnames vernietigen volgens afspraak, testaccounts en
          domeinen opruimen, badges en apparatuur teruggeven.</li>
        </ol>

        <h3>Wat er in het rapport staat</h3>
        <ul>
          <li><strong>Een managementsamenvatting</strong> in gewone taal: "Een onbevoegde kon binnen tien minuten de
          kantoorverdieping bereiken via de zij-ingang. Het securityteam blokkeerde de phishingcampagne binnen twintig
          minuten na verzending."</li>
          <li><strong>Bevindingen als systeemfouten</strong>: "de zij-ingang heeft geen deuralarm", "bekabelde poorten in
          vergaderruimtes hebben geen 802.1X", "gastnetwerk bereikt de printers". Nooit: "mevrouw X liet ons binnen".</li>
          <li><strong>Wat goed ging</strong>: de beveiliger die je aansprak en verifieerde, de medewerkers die meldden, het
          SOC dat snel blokkeerde. Dit is net zo belangrijk; het laat zien wat de organisatie moet behouden.</li>
          <li><strong>Bewijs met zorg</strong>: foto's zonder herkenbare personen, geen inhoud van schermen of
          documenten, pseudoniemen in plaats van namen.</li>
          <li><strong>Advies</strong> dat concreet is en bij de oorzaak past: een deuralarm, modernere passen, 802.1X op
          bekabelde poorten, EAP-TLS of certificaatcontrole, een meldknop, phishingbestendige MFA.</li>
          <li><strong>Procesbevindingen over de test zelf</strong>: het noodcontact dat niet opnam, de fout in de
          uitsluitlijst. Eerlijkheid hierover maakt je rapport geloofwaardiger.</li>
        </ul>

        <div class="callout tip">
          <strong>Tip:</strong> denk bij elke bevinding: "wat had de verdediger kunnen zien, en wat had het voorkomen?"
          Dat is de vraag die de opdrachtgever na het lezen moet kunnen beantwoorden.
        </div>
      `,
      lab: {
        type: 'ordering',
        prompt: 'Zet de stappen van een red-teamopdracht met fysieke test en phishingcampagne in de juiste volgorde.',
        items: [
          { id: 'rapport', label: 'Rapport met systemische bevindingen, wat goed ging en concreet advies' },
          { id: 'intake', label: 'Intake: vaststellen wat de opdrachtgever wil weten en wie bevoegd is voor welke ruimte en groep' },
          { id: 'vernietig', label: 'Ruwe gegevens en foto\'s vernietigen, testdomeinen en apparatuur opruimen' },
          { id: 'uitvoering', label: 'Uitvoering binnen scope, met logboek en de autorisatiebrief op zak' },
          { id: 'roe', label: 'Opdracht, rules of engagement, noodcontacten en autorisatiebrief vastleggen' },
          { id: 'debrief', label: 'Debriefing van opdrachtgever en medewerkers, zonder schuld' },
          { id: 'privacy', label: 'Verwerkersovereenkomst, uitsluitlijst van HR en zo nodig de OR' },
        ],
        correct: ['intake', 'roe', 'privacy', 'uitvoering', 'debrief', 'rapport', 'vernietig'],
        flag: 'NM{toestemming_tot_vernietiging}',
        explain: 'Eerst bevoegdheid en afspraken, dan privacy, dan uitvoeren, daarna debriefen en rapporteren, en als laatste de gegevens vernietigen.',
      },
      questions: [
        { q: 'Welke vlag verschijnt als de stappen in de juiste volgorde staan?', answer: ['NM{toestemming_tot_vernietiging}'], encoded: true,
          hints: ['Bevoegdheid vaststellen komt vóór al het andere.', 'Gegevens vernietigen is het allerlaatste, na het rapport.'],
          explain: 'De juiste volgorde levert NM{toestemming_tot_vernietiging} op.' },
        { q: 'Welke formulering hoort in het rapport?', options: [
            'De zij-ingang heeft geen deuralarm en wordt voor onbekenden opengehouden; advies: deuralarm en een korte instructie aan medewerkers',
            'Medewerker J. de Wit (afdeling planning) liet ons om 18:10 binnen',
            'Medewerkers van Polderweg zijn naïef',
            'De beveiliger had ons moeten laten doorlopen, want we hadden een brief'],
          answer: 0,
          wrong: { 1: 'Een naam en afdeling maken het persoonlijk en herleidbaar. Het rapport beschrijft het patroon.', 2: 'Een oordeel over mensen helpt niemand en is ook niet waar: beleefdheid is normaal gedrag.', 3: 'Juist het controleren door de beveiliger is een positieve bevinding.' },
          explain: 'Beschrijf het systeem, de oorzaak en het advies, niet de persoon.' },
        { q: 'Boss — Na afloop vraagt de directeur van Polderweg: "Stuur me de lijst met namen van wie klikte, en de wachtwoorden die zijn ingevuld, dan spreek ik ze persoonlijk aan. En test volgende week ook even de kantoren van onze huurbuurman, die zit op dezelfde gang." Wat antwoord je?', boss: true, options: [
            'Geen namen en geen wachtwoorden: die zijn volgens afspraak niet verzameld of alleen gepseudonimiseerd, en aanspreken op klikken ontmoedigt melden. De buurman testen kan alleen met een eigen opdracht van die organisatie en de gebouwbeheerder',
            'De namen sturen, want de directeur is de opdrachtgever, maar de wachtwoorden niet; de buurman testen mag, want het is dezelfde gang',
            'De namen en wachtwoorden versleuteld sturen, zodat het AVG-proof is; de buurman niet testen',
            'Geen namen sturen, maar de buurman wel testen, omdat de directeur bevoegd is voor de gang en de zij-ingang'],
          answer: 0,
          wrong: { 1: 'Namen herleiden het klikgedrag tot personen, in strijd met de afspraken en de dataminimalisatie. En een gedeelde gang maakt de buurman niet tot jouw scope: art. 138 en 138ab Sr gaan over de rechthebbende van die ruimte en systemen.', 2: 'Versleuteling verandert niets aan het feit dat je wachtwoorden nooit had mogen opslaan en dat namen niet nodig zijn voor het doel.', 3: 'De directeur van een huurder is niet bevoegd voor andermans kantoor; zelfs voor de gang is de gebouwbeheerder nodig.' },
          why: 'Een opdrachtgever kan niet meer toestemming geven dan hij zelf heeft, en geen gegevens opeisen die niet nodig zijn. Dat helder en vriendelijk zeggen is ook vakmanschap.',
          explain: 'Alleen de eerste combineert dataminimalisatie, geen schuld bij individuen, en toestemming van de juiste rechthebbende.' },
      ],
    },
  ],
  check: [
    { q: 'Wat maakt het binnengaan van een kantoor tijdens een test niet wederrechtelijk?', options: ['Geldige toestemming van degene die over die ruimte gaat', 'Een pentestcertificaat', 'Een hesje en een klembord', 'Toestemming van een willekeurige medewerker'], answer: 0, explain: 'Alleen toestemming van de rechthebbende telt, en die moet de ruimte en de tijd dekken.' },
    { q: 'Een beveiliger spreekt je aan tijdens een fysieke test. Wat doe je?', options: ['Stoppen, je bekendmaken, brief en ID tonen en wachten op verificatie', 'Je pretext volhouden', 'Weglopen', 'De beveiliger vragen niets te melden'], answer: 0, explain: 'Bij beveiliging of politie laat je je pretext direct los en werk je mee.' },
    { q: 'Waarom is WPA2-PSK zwak voor een bedrijfsnetwerk?', options: ['Iedereen deelt één wachtwoord, dat je niet per persoon kunt intrekken', 'Het werkt alleen op kanaal 6', 'Het ondersteunt geen gastnetwerk', 'Het gebruikt geen versleuteling'], answer: 0, explain: 'Bij PSK kent iedereen hetzelfde geheim; Enterprise geeft elke gebruiker een eigen aanmelding.' },
    { q: 'Welke maatstaf is het nuttigst na een phishingcampagne?', options: ['Meldpercentage en tijd tot eerste melding en actie', 'Alleen het klikpercentage', 'Het aantal ingevulde wachtwoorden per afdeling', 'De namen van wie klikte'], answer: 0, explain: 'Melden en snel handelen zijn de echte verdediging.' },
  ],
  terms: [
    { term: 'Huisvredebreuk', def: 'Wederrechtelijk binnendringen in een woning of besloten lokaal of erf van een ander, of daar blijven na een vordering om te vertrekken (art. 138 Sr).' },
    { term: 'Autorisatiebrief', def: 'Brief die je tijdens een fysieke test bij je draagt, met opdrachtgever, bevoegde ondertekenaar, testers, scope, tijden en noodcontacten.' },
    { term: 'Tailgating', def: 'Achter iemand met een geldige badge door een deur meelopen zonder dat die persoon het merkt.' },
    { term: 'Piggybacking', def: 'Met medeweten van een badgehouder naar binnen gaan, bijvoorbeeld omdat hij de deur voor je openhoudt.' },
    { term: 'WPA2-Enterprise (802.1X)', def: 'Wifi-aanmelding waarbij elke gebruiker of elk apparaat zich apart aanmeldt bij een RADIUS-server, met een eigen account of certificaat.' },
    { term: 'EAP-TLS', def: 'Aanmeldmethode voor 802.1X met certificaten aan beide kanten; bestand tegen nep-access points die wachtwoorden willen opvangen.' },
    { term: 'Rogue access point', def: 'Access point dat niet door IT is geplaatst maar wel toegang geeft tot of verbonden is met het bedrijfsnetwerk.' },
    { term: 'Evil twin', def: 'Nep-access point dat dezelfde netwerknaam uitzendt als het echte netwerk om apparaten te laten verbinden.' },
    { term: 'WIDS', def: 'Wireless intrusion detection system: bewaakt de lucht op onbekende access points, nep-netwerken en aanvallen zoals deauthenticatiestromen.' },
    { term: 'Pretext', def: 'Het verhaal waarmee een social engineer contact legt, bijvoorbeeld een nieuwe parkeerregeling of een helpdeskmedewerker.' },
    { term: 'Uitsluitlijst', def: 'Lijst van medewerkers die HR uit een campagne haalt, bijvoorbeeld wegens ziekte of een moeilijke periode.' },
    { term: 'Meldpercentage', def: 'Deel van de ontvangers dat een (gesimuleerde) phishingmail meldt; een betere maatstaf dan het klikpercentage.' },
  ],
  resources: [
    { title: 'Wetboek van Strafrecht, art. 138, 138ab en 139c (wetten.overheid.nl)', url: 'https://wetten.overheid.nl/BWBR0001854/' },
    { title: 'Autoriteit Persoonsgegevens — informatie over de AVG', url: 'https://www.autoriteitpersoonsgegevens.nl/' },
    { title: 'NCSC (VK) — Phishing attacks: defending your organisation', url: 'https://www.ncsc.gov.uk/guidance/phishing' },
    { title: 'NIST SP 800-153 — Guidelines for Securing Wireless Local Area Networks', url: 'https://csrc.nist.gov/pubs/sp/800/153/final' },
  ],
});
