/* Uitdaging ★★★: De lekkende buildlog (zonder handleiding) */

// Alles FICTIEF: Meridiaan Apps BV, de CI-dienst, het registry, de tokens, digests en adressen zijn verzonnen.
// Het token in de buildlog staat er alleen Base64-gecodeerd in, zoals in een echte docker-config.
CS.registerRoom({
  id: 'uitdaging-lekkende-ci-log',
  path: 'uitdagingen',
  order: 20,
  title: '★★★ De lekkende buildlog',
  icon: '🔧',
  difficulty: 'Moeilijk',
  level: 'Gevorderd',
  checked: '2026-12-17',
  minutes: 55,
  summary: 'De CI van een open-sourceproject maskeert geheimen netjes met sterretjes. Toch meldt iemand dat er een token in een openbare buildlog staat. Welk geheim lekte, sinds welke build, heeft iemand het gebruikt, en in welke volgorde herstel je? Geen stappenplan.',
  objectives: [
    'Uitleggen waarom het maskeren van geheimen in CI-logs faalt zodra een geheim in een andere vorm wordt afgedrukt',
    'Een gecodeerd geheim in een buildlog terugvinden en vaststellen sinds welke build het openbaar is',
    'In de auditlog van een container-registry legitiem gebruik onderscheiden van een scanner en van misbruik',
    'De herstelvolgorde bij een gelekt geheim onderbouwen: intrekken, roteren, onderzoeken, gevolgen herstellen',
  ],
  terms: [
    { term: 'CI/CD-pipeline', def: 'Geautomatiseerde stappen die bij elke wijziging code bouwen, testen en uitrollen. De pipeline heeft daarvoor vaak krachtige geheimen nodig.' },
    { term: 'Secret masking', def: 'De CI-dienst vervangt de exacte waarde van een geheim in de log door ***. Een andere vorm van dezelfde waarde (Base64, URL-gecodeerd, in stukken) herkent hij niet.' },
    { term: 'Container-registry', def: 'De opslag voor container-images. Een push zet een nieuwe versie neer onder een tag; een pull haalt hem op.' },
    { term: 'Tag en digest', def: 'Een tag (zoals latest) is een verplaatsbaar label. Een digest (sha256:...) is de vingerafdruk van precies één image en verandert nooit.' },
    { term: 'Intrekken en roteren', def: 'Intrekken maakt de gelekte waarde ongeldig. Roteren is een nieuwe waarde uitgeven en overal vervangen. Allebei nodig; alleen de log weghalen helpt niet.' },
    { term: 'Supply-chain-aanval', def: 'Een aanval op de software of het bouwproces waar anderen op vertrouwen, zodat de besmetting met de normale uitrol meekomt (ATT&CK T1195).' },
  ],
  resources: [
    { title: 'OWASP Top 10 CI/CD Security Risks: CICD-SEC-6 Insufficient Credential Hygiene', url: 'https://owasp.org/www-project-top-10-ci-cd-security-risks/CICD-SEC-06-Insufficient-Credential-Hygiene' },
    { title: 'GitHub Docs: Security hardening for GitHub Actions (masking en gestructureerde geheimen)', url: 'https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions' },
    { title: 'MITRE ATT&CK: T1552.001 Unsecured Credentials: Credentials In Files', url: 'https://attack.mitre.org/techniques/T1552/001/' },
    { title: 'Docker Docs: docker login en de credentials store', url: 'https://docs.docker.com/reference/cli/docker/login/' },
  ],
  tasks: [
    {
      title: 'Bewijs 1: de openbare buildlogs',
      content: `
        <p>Meridiaan Apps BV (fictief) bouwt een open-source routeplanner. De code staat openbaar, en daarmee ook de logs van
        de CI-dienst: iedereen kan ze lezen. De pipeline bouwt bij elke wijziging een container-image en zet die in het eigen
        registry <code>registry.meridiaan.nm.lab</code>. Elke nacht om 06:00 UTC haalt het productiecluster de nieuwste versie op.</p>
        <p>Op 4 december om 10:05 UTC opent een onbekende een issue: "Jullie buildlog bevat inloggegevens voor jullie
        registry." De ontwikkelaar antwoordt: "Kan niet, de CI maskeert alle geheimen met sterretjes." Je hebt de logs van
        de laatste zes builds en de pipelineconfiguratie. Zoek uit wie gelijk heeft. Er is geen stappenplan.</p>
        <div class="callout warn"><strong>Scope:</strong> je onderzoekt in opdracht van Meridiaan. Een gevonden token zelf
        uitproberen op het registry, ook "om te kijken of hij werkt", is inloggen met andermans gegevens: zonder
        toestemming computervredebreuk (art. 138ab Sr). Je stelt vast, je gebruikt niet.</div>
      `,
      lab: {
        type: 'terminal',
        user: 'analist', host: 'ir-werkplek',
        home: '/zaak', cwd: '/zaak',
        motd: 'Zaak 2026-219 Meridiaan Apps. Kopie van de openbare buildlogs, gedownload op 05-12-2026. Typ help.',
        fs: {
          '/zaak/LEESMIJ.txt': 'Zaak 2026-219 Meridiaan Apps BV\n\n' +
            'ci/builds/        logs van build #412 t/m #417 (openbaar via ci.openbouw.example/meridiaan/routeplanner)\n' +
            'ci/pipeline.yml   de pipeline zoals hij nu in de repository staat\n' +
            'ci/git-log.txt    commits op de pipeline\n' +
            'ci/secrets.txt    de geheimen die in de CI-instellingen staan (namen, geen waarden)\n\n' +
            'Alle tijden in UTC.\n',
          '/zaak/ci/secrets.txt': 'Naam                     Aangemaakt / gewijzigd    Door\n' +
            'NPM_TOKEN                2026-06-02 09:14          j.koster\n' +
            'REGISTRY_TOKEN           2026-12-03 14:05          j.koster   (vervangen: oude token verlopen)\n' +
            'SONAR_TOKEN              2026-02-11 15:30          p.demir\n',
          '/zaak/ci/git-log.txt': 'commit 6e0b1f2  2026-12-04 16:31  j.koster   ci: debugstap weer weg\n' +
            'commit a93c7d4  2026-12-04 09:02  p.demir    test: betaalscherm met sandbox-sleutel\n' +
            'commit 41f8e20  2026-12-03 14:18  j.koster   ci: debug registry login (tijdelijk!)\n' +
            'commit c2d9a11  2026-12-02 11:40  p.demir    feat: fietsroutes vermijden snelwegen\n' +
            'commit 0b7e3c9  2026-12-01 15:05  j.koster   chore: dependencies bijgewerkt\n',
          '/zaak/ci/pipeline.yml': 'name: build-en-push\non: [push]\njobs:\n  image:\n    runs-on: openbouw-linux\n    steps:\n' +
            '      - uses: checkout\n      - run: npm ci\n        env: { NPM_TOKEN: $' + '{{ secrets.NPM_TOKEN }} }\n' +
            '      - run: npm test\n' +
            '      - run: echo "$REGISTRY_TOKEN" | docker login registry.meridiaan.nm.lab -u deploy-bot --password-stdin\n' +
            '        env: { REGISTRY_TOKEN: $' + '{{ secrets.REGISTRY_TOKEN }} }\n' +
            '      - run: docker build -t registry.meridiaan.nm.lab/meridiaan/routeplanner-api:latest .\n' +
            '      - run: docker push registry.meridiaan.nm.lab/meridiaan/routeplanner-api:latest\n',
          '/zaak/ci/builds/build-412.log': '2026-12-01T15:06:02Z  Build #412  commit 0b7e3c9  runner openbouw-linux-07 (198.51.100.11)\n' +
            '2026-12-01T15:06:05Z  > npm ci\n2026-12-01T15:06:05Z  NPM_TOKEN=***\n2026-12-01T15:06:41Z  added 812 packages in 36s\n' +
            '2026-12-01T15:06:42Z  > npm test\n2026-12-01T15:07:30Z  Tests: 214 passed, 214 total\n' +
            '2026-12-01T15:07:31Z  > docker login registry.meridiaan.nm.lab -u deploy-bot --password-stdin\n2026-12-01T15:07:32Z  Login Succeeded\n' +
            '2026-12-01T15:08:50Z  > docker push registry.meridiaan.nm.lab/meridiaan/routeplanner-api:latest\n' +
            '2026-12-01T15:09:12Z  latest: digest: sha256:5b278d983d12446857d1e86bc3a8507b18bef6c5a8373e3e3e66a16a045c447b size: 2417\n' +
            '2026-12-01T15:09:12Z  Build #412 geslaagd\n',
          '/zaak/ci/builds/build-413.log': '2026-12-02T11:41:10Z  Build #413  commit c2d9a11  runner openbouw-linux-03 (198.51.100.13)\n' +
            '2026-12-02T11:41:12Z  > npm ci\n2026-12-02T11:41:12Z  NPM_TOKEN=***\n2026-12-02T11:41:12Z  npm notice: //npm.meridiaan.nm.lab/:_authToken=***\n2026-12-02T11:41:49Z  added 812 packages in 37s\n' +
            '2026-12-02T11:41:50Z  > npm test\n2026-12-02T11:42:41Z  Tests: 219 passed, 219 total\n' +
            '2026-12-02T11:42:42Z  > docker login registry.meridiaan.nm.lab -u deploy-bot --password-stdin\n2026-12-02T11:42:43Z  Login Succeeded\n' +
            '2026-12-02T11:44:02Z  > docker push registry.meridiaan.nm.lab/meridiaan/routeplanner-api:latest\n' +
            '2026-12-02T11:44:30Z  latest: digest: sha256:9f269eadcc85f50e9215f42fd881e9cd7f15057f2d7f675a04e2c1a2fdbbace8 size: 2417\n' +
            '2026-12-02T11:44:30Z  Build #413 geslaagd\n',
          '/zaak/ci/builds/build-414.log': '2026-12-03T13:57:01Z  Build #414  (handmatig opnieuw gestart)  commit c2d9a11  runner openbouw-linux-07 (198.51.100.11)\n' +
            '2026-12-03T13:57:03Z  > npm ci\n2026-12-03T13:57:03Z  NPM_TOKEN=***\n2026-12-03T13:57:39Z  added 812 packages in 36s\n' +
            '2026-12-03T13:57:40Z  > npm test\n2026-12-03T13:58:31Z  Tests: 219 passed, 219 total\n' +
            '2026-12-03T13:58:32Z  > docker login registry.meridiaan.nm.lab -u deploy-bot --password-stdin\n' +
            '2026-12-03T13:58:33Z  Error response from daemon: Get "https://registry.meridiaan.nm.lab/v2/": unauthorized: token expired\n' +
            '2026-12-03T13:58:33Z  Build #414 mislukt (exit code 1)\n',
          '/zaak/ci/builds/build-415.log': '2026-12-03T14:22:15Z  Build #415  commit 41f8e20  runner openbouw-linux-02 (198.51.100.12)\n' +
            '2026-12-03T14:22:17Z  > npm ci\n2026-12-03T14:22:17Z  NPM_TOKEN=***\n2026-12-03T14:22:53Z  added 812 packages in 36s\n' +
            '2026-12-03T14:22:54Z  > npm test\n2026-12-03T14:23:44Z  Tests: 219 passed, 219 total\n' +
            '2026-12-03T14:23:45Z  > docker login registry.meridiaan.nm.lab -u deploy-bot --password-stdin\n2026-12-03T14:23:46Z  WARNING! Your password will be stored unencrypted in /home/runner/.docker/config.json.\n2026-12-03T14:23:46Z  Login Succeeded\n' +
            '2026-12-03T14:23:46Z  > echo "DEBUG registry login" && cat ~/.docker/config.json\n' +
            '2026-12-03T14:23:46Z  DEBUG registry login\n' +
            '2026-12-03T14:23:46Z  {\n2026-12-03T14:23:46Z    "auths": {\n2026-12-03T14:23:46Z      "registry.meridiaan.nm.lab": {\n' +
            '2026-12-03T14:23:46Z        "auth": "ZGVwbG95LWJvdDpyZ3RfN1F4Mm1WYjlLY0xwNFd6OEhuM0Q="\n' +
            '2026-12-03T14:23:46Z      }\n2026-12-03T14:23:46Z    }\n2026-12-03T14:23:46Z  }\n' +
            '2026-12-03T14:25:01Z  > docker push registry.meridiaan.nm.lab/meridiaan/routeplanner-api:latest\n' +
            '2026-12-03T14:26:40Z  latest: digest: sha256:59ed21dca4e5ba1effe8c7c4b639bfc4a4beab87d920a00f7789df25a71fabb3 size: 2417\n' +
            '2026-12-03T14:26:40Z  Build #415 geslaagd\n',
          '/zaak/ci/builds/build-416.log': '2026-12-04T09:03:40Z  Build #416  commit a93c7d4  runner openbouw-linux-05 (198.51.100.14)\n' +
            '2026-12-04T09:03:42Z  > npm ci\n2026-12-04T09:03:42Z  NPM_TOKEN=***\n2026-12-04T09:04:19Z  added 815 packages in 37s\n' +
            '2026-12-04T09:04:20Z  > npm test\n' +
            '2026-12-04T09:04:58Z  betaalscherm.test.js  config: BETAALDIENST_PUBLIEKE_SLEUTEL=pk_test_51NmL4bExAmPlE0nLyVoOrTeStS (sandbox, publiek)\n' +
            '2026-12-04T09:05:11Z  Tests: 226 passed, 226 total\n' +
            '2026-12-04T09:05:12Z  > docker login registry.meridiaan.nm.lab -u deploy-bot --password-stdin\n2026-12-04T09:05:13Z  WARNING! Your password will be stored unencrypted in /home/runner/.docker/config.json.\n2026-12-04T09:05:13Z  Login Succeeded\n' +
            '2026-12-04T09:05:13Z  > echo "DEBUG registry login" && cat ~/.docker/config.json\n' +
            '2026-12-04T09:05:13Z  DEBUG registry login\n' +
            '2026-12-04T09:05:13Z  {\n2026-12-04T09:05:13Z    "auths": {\n2026-12-04T09:05:13Z      "registry.meridiaan.nm.lab": {\n' +
            '2026-12-04T09:05:13Z        "auth": "ZGVwbG95LWJvdDpyZ3RfN1F4Mm1WYjlLY0xwNFd6OEhuM0Q="\n' +
            '2026-12-04T09:05:13Z      }\n2026-12-04T09:05:13Z    }\n2026-12-04T09:05:13Z  }\n' +
            '2026-12-04T09:06:30Z  > docker push registry.meridiaan.nm.lab/meridiaan/routeplanner-api:latest\n' +
            '2026-12-04T09:07:55Z  latest: digest: sha256:1eb97ae9dc480d9a24a29efe1560e325e11c48ae237fe774aec48a656c03c548 size: 2419\n' +
            '2026-12-04T09:07:55Z  Build #416 geslaagd\n',
          '/zaak/ci/builds/build-417.log': '2026-12-04T16:32:20Z  Build #417  commit 6e0b1f2  runner openbouw-linux-07 (198.51.100.11)\n' +
            '2026-12-04T16:32:22Z  > npm ci\n2026-12-04T16:32:22Z  NPM_TOKEN=***\n2026-12-04T16:32:58Z  added 815 packages in 36s\n' +
            '2026-12-04T16:32:59Z  > npm test\n2026-12-04T16:33:49Z  Tests: 226 passed, 226 total\n' +
            '2026-12-04T16:33:50Z  > docker login registry.meridiaan.nm.lab -u deploy-bot --password-stdin\n2026-12-04T16:33:51Z  Login Succeeded\n' +
            '2026-12-04T16:35:02Z  > docker push registry.meridiaan.nm.lab/meridiaan/routeplanner-api:latest\n' +
            '2026-12-04T16:36:40Z  latest: digest: sha256:7713afe5d44cd3e39557b9c5b70507d91279d897511bac0d63d6fa63a41858af size: 2419\n' +
            '2026-12-04T16:36:40Z  Build #417 geslaagd\n',
        },
      },
      questions: [
        { q: 'Welk CI-geheim (de naam van de variabele) is gelekt?',
          answer: ['REGISTRY_TOKEN', 'secrets.REGISTRY_TOKEN'],
          hints: ['Zoek in de logs naar een plek waar geen sterretjes staan maar wel iets dat op een sleutel lijkt.',
                  'Een docker-config bewaart gebruikersnaam en wachtwoord samen in Base64. Decodeer die waarde met echo ... | base64 -d.',
                  'Kijk in pipeline.yml welke variabele als wachtwoord aan docker login wordt gegeven.'],
          wrong: { 'npm_token': 'Die staat overal netjes als *** in de log: de CI herkent de exacte waarde en maskeert hem.',
                   '/pk_test|publieke_sleutel/i': 'Dat is een publieke sandbox-sleutel voor tests. Die is bedoeld om in de browser te staan en geeft geen toegang. Een vals spoor.',
                   'deploy-bot': 'Dat is de gebruikersnaam. Gevraagd is de CI-variabele met het geheim.' },
          explain: 'In build #415 en #416 staat de inhoud van ~/.docker/config.json, met "auth": Base64 van deploy-bot:rgt_7Qx2…. De CI maskeert alleen de exacte waarde van REGISTRY_TOKEN; de Base64-vorm herkent hij niet. De ontwikkelaar had dus gelijk dat de CI maskeert, en de melder dat het geheim toch openbaar is.',
          why: 'Masking is een vangnet, geen beveiliging. Elk geheim dat in een andere vorm wordt afgedrukt (Base64, URL-gecodeerd, in een foutmelding, in stukken) komt er ongemaskeerd door.' },
        { q: 'Wat is de volledige waarde van het gelekte token?',
          answer: ['rgt_7Qx2mVb9KcLp4Wz8Hn3D'],
          hints: ['De waarde staat niet leesbaar in de log.',
                  'Decodeer de auth-waarde uit de docker-config met echo <waarde> | base64 -d.',
                  'De uitvoer is gebruikersnaam:token. Je hebt alleen het deel na de dubbele punt nodig.'],
          wrong: { '/^deploy-bot:/i': 'Bijna: dat is gebruikersnaam en token samen. Gevraagd is alleen het token.',
                   '/^ZGVw/': 'Dat is nog de Base64-vorm. Decodeer hem eerst.' },
          explain: 'echo ZGVwbG95LWJvdDpy… | base64 -d geeft deploy-bot:rgt_7Qx2mVb9KcLp4Wz8Hn3D. Dat token is om 14:05 aangemaakt, toen het oude verliep.' },
        { q: 'Sinds welke build staat het token openbaar? (buildnummer)',
          answer: ['415', '#415'],
          hints: ['Niet elke build met een docker login lekt.',
                  'Zoek in alle buildlogs naar de debugstap. grep -r kan in een hele map zoeken.',
                  'Het lek kwam binnen met de commit die de pipeline "tijdelijk" iets liet afdrukken.'],
          wrong: { '416': 'In #416 staat het ook, maar het stond er een build eerder al.',
                   '417': 'In #417 is de debugstap juist weggehaald. Maar de logs van eerdere builds blijven openbaar.',
                   '414': 'Die build mislukte op een verlopen token. Daarna maakte de ontwikkelaar een nieuw token en een debugstap.' },
          explain: 'Build #415 (3 december 14:23:46 UTC) is de eerste met cat ~/.docker/config.json, ingevoerd in commit 41f8e20. #416 lekt hetzelfde token opnieuw. #417 haalt de stap weg, maar dat maakt het token niet geheim: de logs van #415 en #416 staan nog online en kunnen al gekopieerd zijn.',
          why: 'Het eerste lekmoment is het begin van je onderzoeksvenster: elk gebruik van het token vanaf dan, buiten de eigen runners, is verdacht.' },
      ],
    },
    {
      title: 'Bewijs 2: de auditlog van het registry',
      content: `
        <p>De beheerder van het registry stuurt de auditlog vanaf 3 december. Het registry logt elke aanmelding, pull en push
        met het gebruikte token en het bronadres. Bovenaan staat welke adressen van Meridiaan zelf zijn.</p>
        <p>Bepaal of het token buiten de eigen pipeline gebruikt is, door wie, en wat dat betekent voor productie.</p>
      `,
      lab: {
        type: 'logs',
        title: 'registry.meridiaan.nm.lab · audit.log (UTC)',
        lines: [
          '# Eigen adressen: CI-runnerpool openbouw 198.51.100.10-198.51.100.14 · productiecluster 10.40.0.0/24 (token prod-pull, alleen pull)',
          '# token deploy-bot: scope pull+push op meridiaan/routeplanner-*, pull op meridiaan/*',
          '2026-12-03T13:58:33Z token=deploy-bot(oud) ip=198.51.100.11 action=login result=denied reden=token_expired ua="docker/27.3.1"',
          '2026-12-03T14:05:12Z token=deploy-bot actor=j.koster ip=10.40.1.15 action=token.create result=ok',
          '2026-12-03T14:23:46Z token=deploy-bot ip=198.51.100.12 action=login result=ok ua="docker/27.3.1"',
          '2026-12-03T14:26:40Z token=deploy-bot ip=198.51.100.12 action=push repo=meridiaan/routeplanner-api tag=latest digest=sha256:59ed21dca4e5ba1effe8c7c4b639bfc4a4beab87d920a00f7789df25a71fabb3 result=ok',
          '2026-12-04T06:00:09Z token=prod-pull ip=10.40.0.21 action=pull repo=meridiaan/routeplanner-api tag=latest digest=sha256:59ed21dca4e5ba1effe8c7c4b639bfc4a4beab87d920a00f7789df25a71fabb3 result=ok',
          '2026-12-04T06:00:10Z token=prod-pull ip=10.40.0.22 action=pull repo=meridiaan/routeplanner-api tag=latest digest=sha256:59ed21dca4e5ba1effe8c7c4b639bfc4a4beab87d920a00f7789df25a71fabb3 result=ok',
          '2026-12-04T09:05:13Z token=deploy-bot ip=198.51.100.14 action=login result=ok ua="docker/27.3.1"',
          '2026-12-04T09:07:55Z token=deploy-bot ip=198.51.100.14 action=push repo=meridiaan/routeplanner-api tag=latest digest=sha256:1eb97ae9dc480d9a24a29efe1560e325e11c48ae237fe774aec48a656c03c548 result=ok',
          '2026-12-04T10:02:31Z token=deploy-bot ip=192.0.2.201 action=login result=ok ua="secretscan-verify/2.1 (+https://scanner.example/abuse)"',
          '2026-12-04T10:02:31Z token=deploy-bot ip=192.0.2.201 action=logout result=ok',
          '2026-12-04T11:47:05Z token=- ip=198.51.100.77 action=login result=denied reden=onbekende_gebruiker gebruiker=admin ua="docker/24.0.7"',
          '2026-12-04T11:47:09Z token=- ip=198.51.100.77 action=login result=denied reden=onbekende_gebruiker gebruiker=meridiaan ua="docker/24.0.7"',
          '2026-12-04T16:33:51Z token=deploy-bot ip=198.51.100.11 action=login result=ok ua="docker/27.3.1"',
          '2026-12-04T16:36:40Z token=deploy-bot ip=198.51.100.11 action=push repo=meridiaan/routeplanner-api tag=latest digest=sha256:7713afe5d44cd3e39557b9c5b70507d91279d897511bac0d63d6fa63a41858af result=ok',
          '2026-12-05T02:47:13Z token=deploy-bot ip=203.0.113.50 action=login result=ok ua="docker/24.0.7"',
          '2026-12-05T02:47:20Z token=deploy-bot ip=203.0.113.50 action=catalog.list result=ok aantal=6',
          '2026-12-05T02:48:02Z token=deploy-bot ip=203.0.113.50 action=pull repo=meridiaan/billing-api tag=prod digest=sha256:a8360c9d179aea3908db07997f776addd93243944d5f8e6ddac927562898aa3c result=ok',
          '2026-12-05T02:50:44Z token=deploy-bot ip=203.0.113.50 action=pull repo=meridiaan/routeplanner-api tag=latest digest=sha256:7713afe5d44cd3e39557b9c5b70507d91279d897511bac0d63d6fa63a41858af result=ok',
          '2026-12-05T02:58:19Z token=deploy-bot ip=203.0.113.50 action=push repo=meridiaan/routeplanner-api tag=latest digest=sha256:dfd085d977c20bfb95d65fc1f2cdf4c9cf89563877ab345e023a66b8244bbeda result=ok',
          '2026-12-05T02:59:01Z token=deploy-bot ip=203.0.113.50 action=push repo=meridiaan/billing-api tag=prod result=denied reden=scope',
          '2026-12-05T06:00:11Z token=prod-pull ip=10.40.0.21 action=pull repo=meridiaan/routeplanner-api tag=latest digest=sha256:dfd085d977c20bfb95d65fc1f2cdf4c9cf89563877ab345e023a66b8244bbeda result=ok',
          '2026-12-05T06:00:12Z token=prod-pull ip=10.40.0.22 action=pull repo=meridiaan/routeplanner-api tag=latest digest=sha256:dfd085d977c20bfb95d65fc1f2cdf4c9cf89563877ab345e023a66b8244bbeda result=ok',
          '2026-12-05T07:41:30Z token=prod-pull ip=10.40.0.23 action=pull repo=meridiaan/billing-api tag=prod digest=sha256:a8360c9d179aea3908db07997f776addd93243944d5f8e6ddac927562898aa3c result=ok',
        ].join('\n'),
      },
      questions: [
        { q: 'Vanaf welk IP-adres is het token misbruikt?',
          answer: ['203.0.113.50'],
          hints: ['Haal eerst alle adressen weg die van Meridiaan zelf zijn.',
                  'Er blijven drie externe adressen over. Kijk wat elk ervan deed na het aanmelden.',
                  'Eén adres meldde zich aan en deed daarna pulls en een push.'],
          wrong: { '192.0.2.201': 'Dat is een secret-scanner: één aanmelding, meteen weer uitloggen, met een abuse-adres in de user-agent. Zo controleren scanners of een gevonden token echt is, en kort daarna kwam de melding. Wel een teken dat het token buiten bekend is.',
                   '198.51.100.77': 'Dat adres probeerde de namen admin en meridiaan, zonder token, en kwam er niet in. Ruis.',
                   '/^10\\.40\\./': 'Dat is het eigen productiecluster met een eigen pull-token.',
                   '/^198\\.51\\.100\\.1[0-4]$/': 'Dat is een runner van de eigen CI-pool.' },
          explain: 'Op 5 december om 02:47 UTC meldde 203.0.113.50 zich aan met deploy-bot, vroeg de lijst met repositories op, haalde twee images op en pushte een eigen image onder routeplanner-api:latest. Een push naar billing-api werd geweigerd omdat het token daar alleen pull mag.',
          why: 'Een gelekt token wordt vaak binnen uren gevonden door geautomatiseerde scanners, van goede én kwade partijen. Reken vanaf het lekmoment, niet vanaf de melding.' },
        { q: 'Welke image buiten de routeplanner heeft de aanvaller binnengehaald? (repository:tag)',
          answer: ['meridiaan/billing-api:prod', 'billing-api:prod', 'meridiaan/billing-api', 'billing-api'],
          hints: ['Het token mag meer lezen dan alleen de routeplanner.',
                  'Kijk naar de pulls van het misbruikte adres.',
                  'Het is een image van de facturatie, met de tag prod.'],
          wrong: { '/routeplanner-api/i': 'Die heeft hij ook opgehaald, maar dat is de openbare routeplanner. Gevraagd is de andere.' },
          explain: 'meridiaan/billing-api:prod. Het token had pull op meridiaan/*, dus ook op een interne image. Alles wat in die image zit (configuratie, ingebakken sleutels, broncode) moet je als gelekt beschouwen.',
          why: 'Te ruime scopes maken van één lek meerdere. Een deploytoken hoort alleen te kunnen wat die ene pipeline nodig heeft.' },
        { q: 'Draait productie op dit moment de image van de aanvaller?',
          options: [
            'Nee: de laatste build van Meridiaan zelf (#417) is na het lek gemaakt',
            'Ja: om 06:00 UTC haalde het cluster latest op, en dat wees toen naar de digest die de aanvaller had gepusht',
            'Nee: een push naar billing-api werd geweigerd',
          ],
          answer: 1,
          wrong: { 0: '#417 pushte om 16:36 op 4 december. De aanvaller pushte daarna, om 02:58 op 5 december, en verving latest.',
                   2: 'Dat klopt voor billing-api, maar de push naar routeplanner-api lukte wel.' },
          explain: 'De nachtelijke uitrol haalde latest op met digest sha256:dfd085d9…, dezelfde als de push van 203.0.113.50. Dat is een supply-chain-aanval: de aanvaller hoefde niet in te breken op het cluster, de normale uitrol deed het werk.',
          why: 'Uitrollen op een tag vertrouwt erop dat niemand anders die tag kan verplaatsen. Uitrollen op digest, met handtekeningen op images (bijvoorbeeld Sigstore/cosign) en een controle in het cluster, had deze image geweigerd.' },
        { q: 'Naar welke digest moet latest terug? Geef de eerste twaalf hextekens na sha256:.',
          answer: ['7713afe5d44c', 'sha256:7713afe5d44c', '7713afe5d44cd3e39557b9c5b70507d91279d897511bac0d63d6fa63a41858af', 'sha256:7713afe5d44cd3e39557b9c5b70507d91279d897511bac0d63d6fa63a41858af'],
          boss: true,
          hints: ['Je zoekt de laatste image die Meridiaan zelf bouwde, niet de laatste in het registry.',
                  'Leg de pushes in de auditlog naast de buildlogs. Welke push kwam van een eigen runner en hoort bij een build die je kunt herleiden?',
                  'De laatste geslaagde build vóór de push van de aanvaller staat in de buildlog met zijn digest.'],
          wrong: { '/dfd085d9/': 'Dat is de digest van de aanvaller.',
                   '/1eb97ae9/': 'Dat is #416. Er is daarna nog een eigen build geweest.',
                   '/59ed21dc/': 'Dat is #415. Er zijn daarna nog twee eigen builds geweest.',
                   '/a8360c9d/': 'Dat is billing-api:prod, een andere repository.' },
          explain: 'Build #417 op runner 198.51.100.11 pushte sha256:7713afe5d44c… om 16:36:40; de auditlog bevestigt dat. Rol productie uit op die digest, niet op latest, en zet de tag pas terug als het nieuwe token er is. Bewaar de image van de aanvaller (dfd085d9…) als bewijs voor analyse.',
          why: 'Herstel naar een bekende, controleerbare toestand: een digest die je kunt herleiden tot een eigen build en commit. Een tag of "de vorige versie" is dat niet.' },
      ],
    },
    {
      title: 'Bewijs 3: het herstelplan',
      content: `
        <p>Het is 5 december 08:15 UTC. De teamleider wil eerst de buildlogs offline halen "zodat niemand het token meer kan
        zien", en daarna rustig kijken. Jij maakt het herstelplan. Zet de stappen in de juiste volgorde.</p>
      `,
      lab: {
        type: 'ordering',
        title: 'Herstel na een gelekt deploytoken',
        prompt: 'Zet de herstelstappen in volgorde. Elke stap heeft de vorige nodig of is urgenter dan de volgende.',
        flag: 'NM{intrekken_roteren_onderzoeken}',
        explain: 'Eerst intrekken: zolang het token geldig is, kan iedereen met een kopie van de log het gebruiken, ook nu. Dan direct roteren, zodat de pipeline weer kan pushen en niemand uit nood het oude token terugzet. Dan onderzoeken vanaf het lekmoment (build #415): pas dan weet je wat er hersteld moet worden. Daarna productie terug naar een eigen digest (de actieve schade), dan de geheimen in billing-api vervangen, en als laatste opruimen en voorkomen. De logs weghalen helpt niet tegen wie ze al heeft.',
        items: [
          { id: 'a', label: 'Token deploy-bot intrekken in het registry' },
          { id: 'b', label: 'Nieuw token aanmaken met alleen push op routeplanner-api en opslaan als CI-geheim (roteren)' },
          { id: 'c', label: 'Auditlog van het registry doorlopen vanaf het eerste lekmoment, op alles buiten de eigen adressen' },
          { id: 'd', label: 'Productie uitrollen op de digest van de laatste eigen build; de image van de aanvaller bewaren voor analyse' },
          { id: 'e', label: 'Alle geheimen vervangen die in de opgehaalde billing-image zitten' },
          { id: 'f', label: 'Buildlogs #415 en #416 verwijderen, geheimscanning op CI-uitvoer aanzetten, uitrollen op digest met ondertekende images' },
        ],
        correct: ['a', 'b', 'c', 'd', 'e', 'f'],
      },
      questions: [
        { q: 'Wat is de vlag die je krijgt bij de juiste volgorde?', answer: ['NM{intrekken_roteren_onderzoeken}'],
          hints: ['Wat maakt de gelekte waarde in één keer waardeloos?', 'Opruimen komt pas als alles hersteld is.'],
          explain: 'Intrekken, roteren, onderzoeken, gevolgen herstellen, voorkomen.' },
        { q: 'Waarom is "eerst de buildlogs offline halen" geen goede eerste stap?',
          options: [
            'Omdat de logs bewijs zijn en je ze nooit mag verwijderen',
            'Omdat het token al gekopieerd en gebruikt is: weghalen beschermt niet tegen wie het al heeft, intrekken wel',
            'Omdat de CI-dienst de logs toch na 90 dagen opruimt',
          ],
          answer: 1,
          wrong: { 0: 'Bewijs veiligstellen is belangrijk, maar je kunt een kopie bewaren en de openbare log daarna weghalen. Het punt is dat weghalen het lek niet dicht.',
                   2: 'Ook dan blijft het token geldig voor iedereen die de log al heeft gezien.' },
          explain: 'De scanner had het token binnen twintig uur, de aanvaller binnen zesendertig. Een geheim dat openbaar is geweest, is gelekt. Alleen intrekken maakt het onschadelijk.',
          why: 'Wat de verdediger had kunnen zien: een aanmelding met deploy-bot vanaf een adres buiten de runnerpool, en een push op een tijd zonder build. Een alarm op die twee had de push van 02:58 gestopt vóór de uitrol van 06:00.' },
      ],
    },
  ],
});
