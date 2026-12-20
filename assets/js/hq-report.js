/* ======================================================================
   NineMinds Cyber Dojo — Hacker HQ, rapportage
   Twee labs voor het rapport:
   - attckmap:      technieken uit je bevindingen als ATT&CK-heatmap per tactiek,
                    met gaten in de kill chain, een Navigator-laag en Markdown
   - findingwriter: één bevinding schrijven met CVSS 3.1, een live kwaliteitscontrole
                    en een knop om hem in een opdracht in de werkplek te zetten
   Alles draait in de browser. Er gaat niets het netwerk op en er worden geen
   aanvalsstrings gemaakt. De pure analysefuncties staan ook op CS.hackerData.
   MITRE ATT&CK® is een geregistreerd handelsmerk van The MITRE Corporation.
   ====================================================================== */
(function () {
  'use strict';
  const CS = window.CS;
  const { el } = CS.util;
  const A = () => CS.api;
  CS.hackerData = CS.hackerData || {};
  const HD = CS.hackerData;

  function shell(title, bodyNode) {
    const box = el('div', { class: 'lab' });
    box.append(el('div', { class: 'lab-head' }, el('span', { class: 'title', html: title })), el('div', { class: 'lab-body' }, bodyNode));
    return box;
  }
  const icon = (n, s) => (CS.icon ? CS.icon(n, s) : null);
  const verdict = (ok, text) => el('span', { class: 'hq-verdict ' + (ok === true ? 'ok' : ok === false ? 'no' : 'mid') }, [icon(ok === true ? 'check' : ok === false ? 'cross' : 'chevron', 15), el('span', { text })]);
  const SEV_LABEL = { hoog: 'Hoog', middel: 'Middel', laag: 'Laag', info: 'Info', goed: 'Goed' };
  const SEV_RANK = { hoog: 0, middel: 1, laag: 2, info: 3, goed: 4 };
  const sevTag = (s) => (s === 'goed' ? verdict(true, 'Goed') : el('span', { class: 'hq-sev s-' + s, text: SEV_LABEL[s] || s }));
  const nl = (n, d) => (+n).toFixed(d == null ? 1 : d).replace('.', ',');
  const stat = (n, l) => (A() && A().stat ? A().stat(n, l) : el('div', { class: 'stat' }, [el('div', { class: 'n', text: n }), el('div', { class: 'l', text: l })]));
  const copy = (txt, btn) => { if (CS.copyText) CS.copyText(txt, btn); };
  function download(name, text, type) {
    const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })), download: name });
    document.body.append(a); a.click(); a.remove();
  }
  const slug = (s) => String(s || 'export').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'export';
  const mdCell = (s) => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
  function checkList(items) {
    const ul = el('ul', { class: 'hq-checks' });
    items.forEach((x) => ul.append(el('li', {}, [el('div', {}, sevTag(x.sev)), el('div', {}, [
      el('strong', { text: x.title }),
      x.text ? el('p', { text: x.text }) : null,
      x.fix ? el('p', {}, [el('strong', { text: 'Zo maak je het beter: ' }), el('span', { text: x.fix })]) : null,
    ])])));
    return ul;
  }
  const sortBySev = (list) => list.slice().sort((a, b) => SEV_RANK[a.sev] - SEV_RANK[b.sev]);
  function chips(opts, current, onPick) {
    return el('div', { class: 'chip-row' }, opts.map(([k, l]) => el('button', { type: 'button', class: 'chip' + (current === k ? ' on' : ''), 'aria-pressed': String(current === k), text: l, onclick: () => onPick(k) })));
  }

  // =====================================================================
  //  1. ATT&CK-heatmap
  // =====================================================================
  const ATTACK_VERSION = '16';
  const ATTACK_LABEL = 'ATT&CK Enterprise v16 (oktober 2024)';
  const TACTICS = [
    { c: 'RE', id: 'TA0043', short: 'reconnaissance', en: 'Reconnaissance', nl: 'Verkenning', gap: 'Geen verkenning vastgelegd. Bij een black-box-test hoort het rapport te laten zien wat je van buitenaf kon vinden (subdomeinen, open poorten, medewerkers). Bij een assumed-breach-test zeg je dat verkenning buiten scope was.' },
    { c: 'RD', id: 'TA0042', short: 'resource-development', en: 'Resource Development', nl: 'Middelen opbouwen', gap: 'Normaal bij een pentest: je bouwt geen aanvalsinfrastructuur. Bij een red-team- of phishingopdracht noem je hier domeinen, accounts of servers die je voor de test hebt ingericht.' },
    { c: 'IA', id: 'TA0001', short: 'initial-access', en: 'Initial Access', nl: 'Eerste toegang', gap: 'Geen eerste toegang. Was het een assumed-breach-test (je kreeg een account of een plek in het netwerk)? Schrijf dat dan expliciet in de scope, anders lijkt het alsof de buitenkant niet getest is.' },
    { c: 'EX', id: 'TA0002', short: 'execution', en: 'Execution', nl: 'Uitvoering', gap: 'Geen code uitgevoerd. Dat kan kloppen bij een webtest zonder RCE. Bij een interne test is het opvallend: vermeld of uitvoering bewust niet geprobeerd is.' },
    { c: 'PE', id: 'TA0003', short: 'persistence', en: 'Persistence', nl: 'Vastzetten', gap: 'Persistentie wordt bij pentests vaak bewust niet uitgevoerd. Zeg in het rapport dat het buiten scope was, of beschrijf welke mogelijkheden je zag zonder ze te gebruiken.' },
    { c: 'PR', id: 'TA0004', short: 'privilege-escalation', en: 'Privilege Escalation', nl: 'Rechten verhogen', gap: 'Geen rechtenverhoging. Als je wel toegang had: noem wat je controleerde (sudo, services, patches) zodat de klant ziet dat het getest is en niets opleverde.' },
    { c: 'DE', id: 'TA0005', short: 'defense-evasion', en: 'Defense Evasion', nl: 'Detectie ontwijken', gap: 'Geen ontwijking vastgelegd. Interessant voor de blauwe kant: werd je gezien? Noteer of de SOC of EDR alarm sloeg; dat is ook een bevinding (positief of negatief).' },
    { c: 'CA', id: 'TA0006', short: 'credential-access', en: 'Credential Access', nl: 'Inloggegevens', gap: 'Geen inloggegevens buitgemaakt. Noem welke routes je probeerde (spray, Kerberoasting, bestanden) en dat ze niets opleverden: dat is goed nieuws voor de klant.' },
    { c: 'DI', id: 'TA0007', short: 'discovery', en: 'Discovery', nl: 'Interne verkenning', gap: 'Geen interne verkenning. Bij een externe test logisch; bij een interne test mist dan het bewijs van hoe je de omgeving in kaart bracht.' },
    { c: 'LM', id: 'TA0008', short: 'lateral-movement', en: 'Lateral Movement', nl: 'Zijwaarts bewegen', gap: 'Niet zijwaarts bewogen. Was segmentatie effectief, of was het buiten scope? Beide zijn de moeite van een zin in het rapport waard.' },
    { c: 'CO', id: 'TA0009', short: 'collection', en: 'Collection', nl: 'Verzamelen', gap: 'Geen gegevens verzameld. Prima als je bewust alleen bewijs hebt verzameld: zeg dat. Een kroonjuweel aanwijzen maakt de impact voor het management wel tastbaar.' },
    { c: 'CC', id: 'TA0011', short: 'command-and-control', en: 'Command and Control', nl: 'Aansturing (C2)', gap: 'Geen C2-kanaal. Bij een pentest normaal. Bij red teaming hoort hier te staan hoe je de omgeving bestuurde en of het verkeer opviel.' },
    { c: 'EF', id: 'TA0010', short: 'exfiltration', en: 'Exfiltration', nl: 'Weglekken', gap: 'Geen exfiltratie getest. Als de klant wil weten of DLP of egress-filtering werkt, stel dan een veilige test voor met nepgegevens.' },
    { c: 'IM', id: 'TA0040', short: 'impact', en: 'Impact', nl: 'Impact', gap: 'Geen impacttechnieken: bij een pentest bijna altijd terecht, want je versleutelt of verwijdert niets. Beschrijf de mogelijke impact in woorden bij de bevindingen.' },
  ];
  const TAC = Object.fromEntries(TACTICS.map((t) => [t.c, t]));
  // ID|naam|tactieken (subtechnieken erven de tactieken van hun hoofdtechniek)
  const ATTACK_RAW = `T1595|Active Scanning|RE
T1595.001|Scanning IP Blocks
T1595.002|Vulnerability Scanning
T1595.003|Wordlist Scanning
T1592|Gather Victim Host Information|RE
T1589|Gather Victim Identity Information|RE
T1589.001|Credentials
T1589.002|Email Addresses
T1589.003|Employee Names
T1590|Gather Victim Network Information|RE
T1590.002|DNS
T1591|Gather Victim Org Information|RE
T1593|Search Open Websites/Domains|RE
T1593.001|Social Media
T1593.002|Search Engines
T1593.003|Code Repositories
T1594|Search Victim-Owned Websites|RE
T1596|Search Open Technical Databases|RE
T1596.003|Digital Certificates
T1598|Phishing for Information|RE
T1598.003|Spearphishing Link
T1583|Acquire Infrastructure|RD
T1583.001|Domains
T1583.003|Virtual Private Server
T1584|Compromise Infrastructure|RD
T1585|Establish Accounts|RD
T1586|Compromise Accounts|RD
T1587|Develop Capabilities|RD
T1587.001|Malware
T1588|Obtain Capabilities|RD
T1588.002|Tool
T1608|Stage Capabilities|RD
T1650|Acquire Access|RD
T1189|Drive-by Compromise|IA
T1190|Exploit Public-Facing Application|IA
T1133|External Remote Services|IA PE
T1200|Hardware Additions|IA
T1566|Phishing|IA
T1566.001|Spearphishing Attachment
T1566.002|Spearphishing Link
T1566.003|Spearphishing via Service
T1566.004|Spearphishing Voice
T1195|Supply Chain Compromise|IA
T1195.002|Compromise Software Supply Chain
T1199|Trusted Relationship|IA
T1078|Valid Accounts|IA PE PR DE
T1078.001|Default Accounts
T1078.002|Domain Accounts
T1078.003|Local Accounts
T1078.004|Cloud Accounts
T1091|Replication Through Removable Media|IA LM
T1059|Command and Scripting Interpreter|EX
T1059.001|PowerShell
T1059.003|Windows Command Shell
T1059.004|Unix Shell
T1059.005|Visual Basic
T1059.006|Python
T1059.007|JavaScript
T1203|Exploitation for Client Execution|EX
T1047|Windows Management Instrumentation|EX
T1053|Scheduled Task/Job|EX PE PR
T1053.003|Cron
T1053.005|Scheduled Task
T1569|System Services|EX
T1569.002|Service Execution
T1204|User Execution|EX
T1204.001|Malicious Link
T1204.002|Malicious File
T1106|Native API|EX
T1072|Software Deployment Tools|EX LM
T1609|Container Administration Command|EX
T1610|Deploy Container|EX DE
T1648|Serverless Execution|EX
T1098|Account Manipulation|PE PR
T1098.001|Additional Cloud Credentials
T1098.004|SSH Authorized Keys
T1136|Create Account|PE
T1136.001|Local Account
T1136.002|Domain Account
T1136.003|Cloud Account
T1543|Create or Modify System Process|PE PR
T1543.002|Systemd Service
T1543.003|Windows Service
T1547|Boot or Logon Autostart Execution|PE PR
T1547.001|Registry Run Keys / Startup Folder
T1037|Boot or Logon Initialization Scripts|PE PR
T1505|Server Software Component|PE
T1505.003|Web Shell
T1546|Event Triggered Execution|PE PR
T1546.003|Windows Management Instrumentation Event Subscription
T1574|Hijack Execution Flow|PE PR DE
T1574.001|DLL Search Order Hijacking
T1574.002|DLL Side-Loading
T1137|Office Application Startup|PE
T1556|Modify Authentication Process|CA DE PE
T1556.006|Multi-Factor Authentication
T1525|Implant Internal Image|PE
T1197|BITS Jobs|PE DE
T1068|Exploitation for Privilege Escalation|PR
T1548|Abuse Elevation Control Mechanism|PR DE
T1548.001|Setuid and Setgid
T1548.002|Bypass User Account Control
T1548.003|Sudo and Sudo Caching
T1134|Access Token Manipulation|DE PR
T1134.001|Token Impersonation/Theft
T1484|Domain or Tenant Policy Modification|DE PR
T1484.001|Group Policy Modification
T1611|Escape to Host|PR
T1055|Process Injection|DE PR
T1562|Impair Defenses|DE
T1562.001|Disable or Modify Tools
T1562.002|Disable Windows Event Logging
T1070|Indicator Removal|DE
T1070.001|Clear Windows Event Logs
T1070.004|File Deletion
T1027|Obfuscated Files or Information|DE
T1036|Masquerading|DE
T1036.005|Match Legitimate Name or Location
T1112|Modify Registry|DE
T1218|System Binary Proxy Execution|DE
T1218.005|Mshta
T1218.011|Rundll32
T1140|Deobfuscate/Decode Files or Information|DE
T1550|Use Alternate Authentication Material|DE LM
T1550.001|Application Access Token
T1550.002|Pass the Hash
T1550.003|Pass the Ticket
T1497|Virtualization/Sandbox Evasion|DE DI
T1222|File and Directory Permissions Modification|DE
T1564|Hide Artifacts|DE
T1620|Reflective Code Loading|DE
T1553|Subvert Trust Controls|DE
T1553.005|Mark-of-the-Web Bypass
T1612|Build Image on Host|DE
T1110|Brute Force|CA
T1110.001|Password Guessing
T1110.002|Password Cracking
T1110.003|Password Spraying
T1110.004|Credential Stuffing
T1003|OS Credential Dumping|CA
T1003.001|LSASS Memory
T1003.002|Security Account Manager
T1003.003|NTDS
T1003.006|DCSync
T1003.008|/etc/passwd and /etc/shadow
T1552|Unsecured Credentials|CA
T1552.001|Credentials In Files
T1552.002|Credentials in Registry
T1552.004|Private Keys
T1552.005|Cloud Instance Metadata API
T1552.006|Group Policy Preferences
T1552.007|Container API
T1558|Steal or Forge Kerberos Tickets|CA
T1558.001|Golden Ticket
T1558.003|Kerberoasting
T1558.004|AS-REP Roasting
T1557|Adversary-in-the-Middle|CA CO
T1557.001|LLMNR/NBT-NS Poisoning and SMB Relay
T1555|Credentials from Password Stores|CA
T1555.003|Credentials from Web Browsers
T1539|Steal Web Session Cookie|CA
T1528|Steal Application Access Token|CA
T1056|Input Capture|CA CO
T1056.001|Keylogging
T1621|Multi-Factor Authentication Request Generation|CA
T1111|Multi-Factor Authentication Interception|CA
T1187|Forced Authentication|CA
T1606|Forge Web Credentials|CA
T1649|Steal or Forge Authentication Certificates|CA
T1212|Exploitation for Credential Access|CA
T1040|Network Sniffing|CA DI
T1087|Account Discovery|DI
T1087.001|Local Account
T1087.002|Domain Account
T1087.004|Cloud Account
T1482|Domain Trust Discovery|DI
T1069|Permission Groups Discovery|DI
T1069.001|Local Groups
T1069.002|Domain Groups
T1046|Network Service Discovery|DI
T1135|Network Share Discovery|DI
T1018|Remote System Discovery|DI
T1082|System Information Discovery|DI
T1083|File and Directory Discovery|DI
T1016|System Network Configuration Discovery|DI
T1049|System Network Connections Discovery|DI
T1033|System Owner/User Discovery|DI
T1057|Process Discovery|DI
T1007|System Service Discovery|DI
T1012|Query Registry|DI
T1518|Software Discovery|DI
T1518.001|Security Software Discovery
T1201|Password Policy Discovery|DI
T1580|Cloud Infrastructure Discovery|DI
T1526|Cloud Service Discovery|DI
T1613|Container and Resource Discovery|DI
T1615|Group Policy Discovery|DI
T1021|Remote Services|LM
T1021.001|Remote Desktop Protocol
T1021.002|SMB/Windows Admin Shares
T1021.004|SSH
T1021.006|Windows Remote Management
T1210|Exploitation of Remote Services|LM
T1534|Internal Spearphishing|LM
T1570|Lateral Tool Transfer|LM
T1563|Remote Service Session Hijacking|LM
T1005|Data from Local System|CO
T1039|Data from Network Shared Drive|CO
T1213|Data from Information Repositories|CO
T1213.002|Sharepoint
T1213.003|Code Repositories
T1530|Data from Cloud Storage|CO
T1114|Email Collection|CO
T1114.002|Remote Email Collection
T1560|Archive Collected Data|CO
T1560.001|Archive via Utility
T1074|Data Staged|CO
T1113|Screen Capture|CO
T1119|Automated Collection|CO
T1115|Clipboard Data|CO
T1071|Application Layer Protocol|CC
T1071.001|Web Protocols
T1071.004|DNS
T1105|Ingress Tool Transfer|CC
T1572|Protocol Tunneling|CC
T1090|Proxy|CC
T1090.001|Internal Proxy
T1219|Remote Access Software|CC
T1573|Encrypted Channel|CC
T1102|Web Service|CC
T1095|Non-Application Layer Protocol|CC
T1571|Non-Standard Port|CC
T1132|Data Encoding|CC
T1041|Exfiltration Over C2 Channel|EF
T1048|Exfiltration Over Alternative Protocol|EF
T1567|Exfiltration Over Web Service|EF
T1567.002|Exfiltration to Cloud Storage
T1537|Transfer Data to Cloud Account|EF
T1020|Automated Exfiltration|EF
T1030|Data Transfer Size Limits|EF
T1486|Data Encrypted for Impact|IM
T1490|Inhibit System Recovery|IM
T1489|Service Stop|IM
T1485|Data Destruction|IM
T1565|Data Manipulation|IM
T1565.001|Stored Data Manipulation
T1491|Defacement|IM
T1491.002|External Defacement
T1498|Network Denial of Service|IM
T1499|Endpoint Denial of Service|IM
T1496|Resource Hijacking|IM
T1531|Account Access Removal|IM
T1657|Financial Theft|IM`;
  const ATTACK = {};
  const ATTACK_ORDER = [];
  ATTACK_RAW.split('\n').forEach((line) => {
    const [id, name, tac] = line.split('|');
    const parent = id.includes('.') ? id.split('.')[0] : null;
    const tactics = parent ? (ATTACK[parent] ? ATTACK[parent].tactics : []) : tac.split(' ');
    ATTACK[id] = { id, name, parent, tactics };
    ATTACK_ORDER.push(id);
  });

  const ID_RE = /\bT\d{4}(?:\.\d{3})?\b/gi;
  const COUNT_RE = /^\s*[-*]?\s*(T\d{4}(?:\.\d{3})?)\s*(?:[,;:\t]\s*|\s+)[x×]?(\d{1,4})[x×]?\s*(?:(?:[,;:\t|]|\s[-–]\s)\s*(.*))?$/i;
  const cleanLabel = (s) => String(s || '').replace(ID_RE, ' ').replace(/[()[\]]\s*[()[\]]/g, ' ').replace(/^[\s#>*\-–—:;,|]+|[\s\-–—:;,|(]+$/g, '').replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').trim();

  /** Leest techniek-ID's uit vrije tekst: één ID per regel (met telling of label) of bevindingen met ID's erin. */
  function parseAttack(text) {
    const uses = {}; // id -> { count, findings: [] }
    let heading = '';
    const add = (id, n, label) => {
      const u = uses[id] || (uses[id] = { id, count: 0, findings: [] });
      u.count += n;
      if (label && !u.findings.includes(label)) u.findings.push(label);
    };
    String(text || '').split(/\r?\n/).forEach((raw) => {
      const line = raw.trim();
      if (!line || /^\/\//.test(line)) return;
      const ids = (line.match(ID_RE) || []).map((x) => x.toUpperCase());
      if (!ids.length) { heading = cleanLabel(line); return; }
      const m = line.match(COUNT_RE);
      if (m && ids.length === 1) { add(m[1].toUpperCase(), Math.max(1, +m[2]), cleanLabel(m[3] || '') || ''); return; }
      const label = cleanLabel(line) || heading;
      Array.from(new Set(ids)).forEach((id) => add(id, 1, label));
    });
    return uses;
  }

  /** Bouwt de matrix: per tactiek de hoofdtechnieken met hun gebruikte subtechnieken. */
  function buildAttack(uses, opts) {
    const o = opts || {};
    const known = {}; const unknown = [];
    Object.values(uses).forEach((u) => {
      if (ATTACK[u.id]) known[u.id] = u;
      else unknown.push(Object.assign({ parentName: ATTACK[u.id.split('.')[0]] ? ATTACK[u.id.split('.')[0]].name : null }, u));
    });
    const max = Math.max(1, ...Object.values(known).map((u) => u.count));
    const columns = TACTICS.map((t) => {
      const techs = [];
      ATTACK_ORDER.forEach((id) => {
        const T = ATTACK[id];
        if (T.parent || !T.tactics.includes(t.c)) return;
        const subs = ATTACK_ORDER.filter((s) => ATTACK[s].parent === id);
        const usedSubs = subs.filter((s) => known[s]).map((s) => ({ id: s, name: ATTACK[s].name, count: known[s].count, findings: known[s].findings }));
        const own = known[id];
        const total = (own ? own.count : 0) + usedSubs.reduce((n, s) => n + s.count, 0);
        if (!total && !o.all) return;
        techs.push({ id, name: T.name, count: own ? own.count : 0, findings: own ? own.findings : [], total, subs: o.all ? subs.map((s) => known[s] ? { id: s, name: ATTACK[s].name, count: known[s].count, findings: known[s].findings } : { id: s, name: ATTACK[s].name, count: 0, findings: [] }) : usedSubs, used: total > 0 });
      });
      techs.sort((a, b) => (b.total - a.total) || (a.id < b.id ? -1 : 1));
      return { tactic: t, techs, used: techs.filter((x) => x.used).length, hits: techs.reduce((n, x) => n + x.total, 0) };
    });
    const empty = columns.filter((c) => !c.used).map((c) => c.tactic);
    const firstUsed = columns.findIndex((c) => c.used);
    const lastUsed = columns.length - 1 - columns.slice().reverse().findIndex((c) => c.used);
    const notes = [];
    if (firstUsed >= 0) {
      if (!columns[2].used && columns.slice(3).some((c) => c.used)) notes.push('Er is geen Initial Access, maar wel latere stappen. Leg uit hoe je binnenkwam (assumed breach, een gegeven account of een VPN-plek), anders mist de lezer het begin van het verhaal.');
      const mids = columns.slice(firstUsed, lastUsed + 1).filter((c) => !c.used && c.tactic.c !== 'RD').map((c) => c.tactic.en);
      if (mids.length) notes.push('Gaten midden in je keten: ' + mids.join(', ') + '. Zet bij elk gat één zin in het rapport: buiten scope, bewust niet gedaan, of geprobeerd zonder resultaat.');
      if (columns[7].used && !columns[9].used && columns[8].used) notes.push('Je had inloggegevens en deed interne verkenning, maar bewoog niet zijwaarts. Noem of dat door segmentatie kwam of buiten scope lag.');
    }
    const usedTechs = Object.keys(known).length;
    return { columns, empty, unknown, max, notes, usedTechs, totalHits: Object.values(known).reduce((n, u) => n + u.count, 0) };
  }

  /** ATT&CK Navigator-laag (layerformaat 4.5). */
  function attackLayer(uses, name, description) {
    const ids = Object.keys(uses).sort();
    const max = Math.max(1, ...ids.map((id) => uses[id].count));
    const parentsWithSubs = new Set(ids.filter((id) => id.includes('.')).map((id) => id.split('.')[0]));
    return {
      name: name || 'Pentest-technieken',
      versions: { attack: ATTACK_VERSION, navigator: '5.1.0', layer: '4.5' },
      domain: 'enterprise-attack',
      description: description || 'Gemaakt met de ATT&CK-heatmap van de NineMinds Cyber Dojo. Score = aantal keer dat de techniek in de bevindingen voorkomt.',
      filters: { platforms: ['Windows', 'Linux', 'macOS', 'Network', 'PRE', 'Containers', 'IaaS', 'SaaS', 'Office Suite', 'Identity Provider'] },
      sorting: 3,
      layout: { layout: 'side', aggregateFunction: 'sum', showID: true, showName: true, showAggregateScores: true, countUnscored: false, expandedSubtechniques: 'annotated' },
      hideDisabled: false,
      techniques: ids.map((id) => {
        const t = { techniqueID: id, score: uses[id].count, comment: uses[id].findings.join('; '), enabled: true, metadata: [], links: [] };
        if (!id.includes('.') && parentsWithSubs.has(id)) t.showSubtechniques = true;
        return t;
      }).concat(Array.from(parentsWithSubs).filter((p) => !uses[p]).map((p) => ({ techniqueID: p, enabled: true, showSubtechniques: true, metadata: [], links: [] }))),
      gradient: { colors: ['#e8e8e8', '#141414'], minValue: 0, maxValue: max },
      legendItems: [],
      metadata: [{ name: 'bron', value: 'NineMinds Cyber Dojo, ATT&CK-heatmap' }],
      links: [],
      showTacticRowBackground: false,
      tacticRowBackground: '#dddddd',
      selectTechniquesAcrossTactics: true,
      selectSubtechniquesWithParent: false,
      selectVisibleTechniques: false,
    };
  }

  /** Markdown-samenvatting per tactiek. */
  function attackMarkdown(uses, name) {
    const r = buildAttack(uses);
    const out = ['## ATT&CK-overzicht' + (name ? ': ' + name : ''), '', '_Technieken uit de bevindingen, ingedeeld naar de tactieken van MITRE ATT&CK® (ingebouwde lijst: ' + ATTACK_LABEL + '). Tussen haakjes: hoe vaak de techniek voorkomt._', ''];
    r.columns.forEach((c) => {
      if (!c.used) return;
      out.push('### ' + c.tactic.en + ' (' + c.tactic.nl + ')', '');
      c.techs.forEach((t) => {
        if (t.count) out.push('- **' + t.id + ' ' + t.name + '** (' + t.count + '×)' + (t.findings.length ? ': ' + t.findings.join('; ') : ''));
        else out.push('- **' + t.id + ' ' + t.name + '**');
        t.subs.forEach((s) => out.push('  - ' + s.id + ' ' + s.name + ' (' + s.count + '×)' + (s.findings.length ? ': ' + s.findings.join('; ') : '')));
      });
      out.push('');
    });
    if (r.empty.length) out.push('### Tactieken zonder technieken', '', r.empty.map((t) => t.en).join(', ') + '. Geef per tactiek aan of hij buiten scope was, bewust niet is uitgevoerd of zonder resultaat is geprobeerd.', '');
    if (r.unknown.length) out.push('### Niet in de ingebouwde lijst', '', r.unknown.map((u) => u.id + (u.findings.length ? ' (' + u.findings.join('; ') + ')' : '')).join(', ') + '. Controleer deze ID\'s op attack.mitre.org.', '');
    out.push('_MITRE ATT&CK® is een geregistreerd handelsmerk van The MITRE Corporation._');
    return out.join('\n');
  }

  const ATTACK_DEMO = [
    '# Proefpentest Glazen Huis (fictief): technieken per bevinding',
    'Subdomeinen gevonden via certificaatlogboeken: T1596.003, T1593.002',
    'Poortscan van de externe range: T1595.001, T1046',
    'SQL-injectie in de zoekfunctie van shop.glazenhuis.nm.lab: T1190, T1059.004',
    'Webshell via de uploadfunctie (alleen een bewijsbestand geplaatst): T1505.003',
    'Databasewachtwoord in .env op web01: T1552.001',
    'Hetzelfde wachtwoord werkt voor SSH op db01: T1078.003, T1021.004',
    'sudo-regel laat find als root draaien: T1548.003',
    'Wachtwoordspray tegen de webmail: T1110.003',
    'LLMNR-vergiftiging op het kantoornetwerk: T1557.001, T1110.002',
    'Kerberoasting van svc_backup: T1558.003, T1110.002',
    'DCSync met het backup-account: T1003.006',
    'Pass-the-hash naar de fileserver via admin-shares: T1550.002, T1021.002',
    'Bestanden van de HR-share bekeken (alleen bewijs): T1039, T1083',
    '',
    '# Losse tellingen uit het testlogboek (ID en aantal)',
    'T1087.002 3',
    'T1069.002 2',
    'T1482 1',
    'T1999.001 Techniek uit een oude notitie',
  ].join('\n');

  HD.attack = { version: ATTACK_VERSION, label: ATTACK_LABEL, tactics: TACTICS.map((t) => ({ code: t.c, id: t.id, shortname: t.short, name: t.en, nl: t.nl })), techniques: ATTACK, parse: parseAttack, build: buildAttack, layer: attackLayer, markdown: attackMarkdown, demo: ATTACK_DEMO };

  // Grijstinten voor de cellen: inkt op papier, geen regenboog.
  function cellStyle(count, max, viaSub) {
    if (!count && viaSub) return 'background:var(--surface-2);border:1px solid var(--border-strong);color:var(--text)';
    if (!count) return 'background:var(--bg);border:1px dashed var(--border-strong);color:var(--muted)';
    const lvl = Math.max(1, Math.min(4, Math.ceil((count / max) * 4)));
    const pct = [0, 18, 40, 68, 100][lvl];
    const dark = lvl >= 3;
    return 'background:color-mix(in srgb, var(--text) ' + pct + '%, var(--bg));border:1px solid ' + (lvl >= 2 ? 'var(--text)' : 'var(--border-strong)') + ';color:' + (dark ? 'var(--bg)' : 'var(--text)');
  }

  CS.registerLab('attckmap', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '10', spellcheck: 'false', 'aria-label': 'Techniek-ID\'s of bevindingen met ID\'s' }); ta.value = cfg.input || ATTACK_DEMO;
    const nameIn = el('input', { type: 'text', value: cfg.name || 'Proefpentest Glazen Huis', 'aria-label': 'Naam van de laag', spellcheck: 'false' });
    const out = el('div', { 'aria-live': 'polite' });
    let view = 'used';
    let selected = null;
    let uses = {};
    function detailFor(id) {
      const T = ATTACK[id]; const u = uses[id];
      const subsUsed = ATTACK_ORDER.filter((s) => ATTACK[s].parent === id && uses[s]);
      const tac = (T ? T.tactics : []).map((c) => TAC[c].en + ' (' + TAC[c].nl + ')').join(', ');
      const kids = [el('h4', { style: 'margin:0 0 4px' }, [el('span', { class: 'num', text: id + ' ' }), el('span', { text: T ? T.name : 'onbekend' })]),
        el('p', { class: 'found-note', style: 'margin:0 0 6px', text: (T && T.parent ? 'Subtechniek van ' + T.parent + ' ' + ATTACK[T.parent].name + '. ' : '') + 'Tactiek: ' + (tac || 'onbekend') + '.' })];
      const list = [];
      if (u) u.findings.forEach((f) => list.push(f));
      if (u && !u.findings.length) list.push(u.count + '× geteld, zonder bevindingstekst');
      subsUsed.forEach((s) => uses[s].findings.forEach((f) => list.push(s + ': ' + f)));
      kids.push(list.length ? el('ul', { style: 'margin:4px 0 0;padding-left:18px' }, list.map((f) => el('li', { text: f }))) : el('p', { class: 'found-note', style: 'margin:0', text: 'Niet gebruikt in deze invoer.' }));
      return el('div', { class: 'hq-next', style: 'margin:12px 0' }, kids);
    }
    function cellBtn(t, max, sub) {
      const n = t.count;
      const b = el('button', { type: 'button', 'data-tid': t.id, 'aria-pressed': String(selected === t.id), title: t.id + ' ' + t.name + (n ? ' · ' + n + '×' : ''),
        style: 'display:block;width:100%;text-align:left;font:inherit;font-size:0.76rem;line-height:1.3;padding:5px 6px;margin:0 0 4px;cursor:pointer;overflow-wrap:anywhere;' + (sub ? 'margin-left:0;width:calc(100% - 10px);margin-left:10px;' : '') + cellStyle(t.count, max, !sub && t.total > 0) + (selected === t.id ? ';outline:2px solid var(--text);outline-offset:1px' : ''),
        onclick: () => { selected = selected === t.id ? null : t.id; render(); } }, [
        el('span', { class: 'num', style: 'display:block;font-size:0.68rem;opacity:0.85', text: t.id + (n ? ' · ' + n + '×' : (!sub && t.total ? ' · via subtechniek' : '')) }), el('span', { text: t.name })]);
      return b;
    }
    function render() {
      out.innerHTML = '';
      uses = parseAttack(ta.value);
      if (!Object.keys(uses).length) { out.append(el('p', { class: 'found-note', text: 'Plak techniek-ID\'s zoals T1078 of T1552.001, één per regel met een telling of label, of je bevindingen met de ID\'s erin.' })); return; }
      const r = buildAttack(uses, { all: view === 'all' });
      out.append(el('div', { class: 'stat-row' }, [stat(String(r.usedTechs), 'technieken herkend'), stat(String(r.totalHits), 'keer gebruikt'), stat(String(14 - r.empty.length) + '/14', 'tactieken gedekt'), stat(String(r.unknown.length), 'niet in de lijst')]));
      out.append(chips([['used', 'Alleen gebruikte technieken'], ['all', 'Hele ingebouwde lijst']], view, (k) => { view = k; render(); }));
      const grid = el('div', { role: 'list', 'aria-label': 'ATT&CK-matrix per tactiek', style: 'display:grid;grid-template-columns:repeat(14,minmax(132px,1fr));gap:8px;min-width:' + (14 * 140) + 'px;padding:4px 2px 8px' });
      r.columns.forEach((c) => {
        const col = el('div', { role: 'listitem', 'aria-label': c.tactic.en + ': ' + c.used + ' technieken' });
        col.append(el('div', { style: 'border-bottom:2px solid var(--text);padding:0 0 5px;margin-bottom:6px;min-height:58px' }, [
          el('strong', { style: 'display:block;font-size:0.8rem;line-height:1.25', text: c.tactic.en }),
          el('span', { class: 'found-note', style: 'display:block;margin:0;font-size:0.72rem', text: c.tactic.nl }),
          el('span', { class: 'num', style: 'font-size:0.7rem;color:' + (c.used ? 'var(--text)' : 'var(--bad)'), text: c.used ? c.used + ' techn. · ' + c.hits + '×' : 'leeg' })]));
        if (!c.used && view === 'used') col.append(el('div', { style: 'border:1px dashed var(--border-strong);padding:8px 6px;font-size:0.74rem;color:var(--muted)', text: 'Geen technieken: zie gaten hieronder.' }));
        c.techs.forEach((t) => {
          col.append(cellBtn(t, r.max, false));
          t.subs.forEach((s) => col.append(cellBtn(s, r.max, true)));
        });
        grid.append(col);
      });
      out.append(el('div', { class: 'hq-scroll', tabindex: '0', 'aria-label': 'Matrix, horizontaal scrollbaar', style: 'margin:10px 0 4px;border-top:1px solid var(--border);border-bottom:1px solid var(--border)' }, grid));
      out.append(el('div', { class: 'hq-heat-legend' }, [el('span', { text: 'Donkerder = vaker gebruikt (maximaal ' + r.max + '×). Lichtgrijs = alleen via een subtechniek. Gestippeld = niet gebruikt. Klik op een cel voor de bevindingen.' }),
        el('span', { 'aria-hidden': 'true', style: 'display:inline-flex;gap:3px;align-items:center' }, [el('span', { text: 'minder', style: 'margin-right:4px' }), ...[1, 2, 3, 4].map((l) => el('i', { style: 'display:block;width:13px;height:13px;' + cellStyle(l, 4) })), el('span', { text: 'meer', style: 'margin-left:4px' })])]));
      if (selected) out.append(detailFor(selected));

      // gaten in de kill chain
      out.append(el('h4', { text: 'Gaten in de kill chain' }));
      if (!r.empty.length) out.append(el('p', {}, verdict(true, 'Alle 14 tactieken hebben minstens één techniek.')));
      else out.append(checkList(r.empty.map((t) => ({ sev: ['IM', 'RD', 'CC', 'EF', 'PE'].includes(t.c) ? 'info' : 'laag', title: t.en + ' is leeg (' + t.nl.replace(/ \(C2\)/, '') + ')', text: t.gap }))));
      if (r.notes.length) out.append(el('div', { class: 'callout warn' }, el('ul', {}, r.notes.map((n) => el('li', { text: n })))));

      // per techniek
      const rows = [];
      r.columns.forEach((c) => c.techs.forEach((t) => { if (!t.used) return; if (t.count) rows.push([c.tactic, t.id, t.name, t.count, t.findings]); t.subs.forEach((s) => { if (s.count) rows.push([c.tactic, s.id, s.name, s.count, s.findings]); }); }));
      const seen = new Set();
      const tb = el('tbody');
      rows.forEach(([tac, id, name, n, f]) => {
        const key = id;
        const multi = (ATTACK[id].parent ? ATTACK[ATTACK[id].parent] : ATTACK[id]).tactics;
        if (seen.has(key)) return; seen.add(key);
        tb.append(el('tr', {}, [el('td', { class: 'num', style: 'white-space:nowrap;word-break:normal', text: id }), el('td', {}, [el('strong', { text: name }), el('div', { class: 'found-note', style: 'margin:2px 0 0', text: multi.map((x) => TAC[x].en).join(', ') })]), el('td', { class: 'num', text: n + '×' }), el('td', { text: f.length ? f.join('; ') : '—' })]));
      });
      out.append(el('h4', { text: 'Per techniek: in welke bevindingen' }), el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, ['ID', 'Techniek en tactiek', 'Aantal', 'Bevindingen'].map((h) => el('th', { text: h })))), tb])));
      if (r.unknown.length) {
        out.append(el('h4', { text: 'Niet in de ingebouwde lijst' }), el('ul', { class: 'hq-checks' }, r.unknown.map((u) => el('li', {}, [el('span', { class: 'hq-sev s-info', style: 'justify-self:start;align-self:start', text: u.id }), el('div', {}, [
          el('strong', { text: u.parentName ? 'Subtechniek van ' + u.id.split('.')[0] + ' ' + u.parentName + '?' : 'Onbekend ID' }),
          el('p', { text: (u.findings.length ? 'Komt voor in: ' + u.findings.join('; ') + '. ' : '') + 'Deze lijst bevat de meest gebruikte technieken, niet alle. Controleer het ID op attack.mitre.org: bestaat hij, en is hij niet ingetrokken of hernoemd? Hij gaat wel mee in de Navigator-laag.' })])]))));
      }

      // export
      const md = attackMarkdown(uses, nameIn.value.trim());
      const cp = el('button', { type: 'button', class: 'btn small' }, [icon('copy', 14), el('span', { text: 'Kopieer Markdown' })]); cp.addEventListener('click', () => copy(md, cp));
      const dl = el('button', { type: 'button', class: 'btn small primary' }, [icon('download', 14), el('span', { text: 'Download Navigator-laag (JSON)' })]);
      dl.addEventListener('click', () => download(slug(nameIn.value || 'attack') + '-layer.json', JSON.stringify(attackLayer(uses, nameIn.value.trim()), null, 2), 'application/json'));
      out.append(el('h4', { text: 'Export voor je rapport' }), el('div', { class: 'hq-links', style: 'margin-top:0' }, [dl, cp]),
        el('p', { class: 'found-note', text: 'Open de laag in de ATT&CK Navigator via Open Existing Layer, Upload from local. Score = aantal keer gebruikt; in het commentaar staan de bevindingen.' }),
        el('pre', { class: 'sqlquery hq-code', style: 'max-height:320px', text: md }));
    }
    let tmr = 0; ta.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(render, 120); });
    nameIn.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(render, 200); });
    wrap.append(
      el('label', { text: 'Plak techniek-ID\'s (T1078, T1552.001 …): één per regel, eventueel met een telling (T1078 3) of label, of een lijst bevindingen met de ID\'s erin. Een regel zonder ID dient als kopje voor de regels eronder.' }), ta,
      el('label', { text: 'Naam van de laag' }), nameIn,
      out,
      el('div', { class: 'callout info' }, [
        el('p', {}, el('strong', { text: 'Waarom ATT&CK in je rapport?' })),
        el('ul', {}, [
          el('li', { text: 'De blauwe kant denkt in technieken: met de ID\'s kan het SOC per stap nagaan of er detectie is en waar die ontbreekt.' }),
          el('li', { text: 'Gaten in de keten zijn geen fout, maar leg ze uit. Een lege kolom zonder uitleg leest als "niet getest".' }),
          el('li', { text: 'Een techniek is geen kwetsbaarheid. Koppel elke techniek aan een bevinding met een eigen ernst en herstel.' }),
        ]),
      ]),
      el('p', { class: 'found-note', text: 'Ingebouwde lijst: ' + Object.keys(ATTACK).length + ' technieken en subtechnieken uit ' + ATTACK_LABEL + ', gekozen op hoe vaak ze in pentests en incidentrapporten voorkomen. Namen en tactieken kunnen in nieuwere versies anders zijn. MITRE ATT&CK® is een geregistreerd handelsmerk van The MITRE Corporation. De voorbeeldinvoer is een verzonnen proefpentest.' }));
    render();
    container.append(shell('<b>ATT&amp;CK-heatmap</b> — technieken uit je bevindingen per tactiek, met de gaten in de keten', wrap));
  });

  // =====================================================================
  //  2. Bevinding schrijven
  // =====================================================================
  const CVSS_METRICS = [
    { k: 'AV', name: 'Aanvalsvector', opts: { N: 'Network', A: 'Adjacent', L: 'Local', P: 'Physical' } },
    { k: 'AC', name: 'Complexiteit', opts: { L: 'Low', H: 'High' } },
    { k: 'PR', name: 'Rechten vooraf', opts: { N: 'None', L: 'Low', H: 'High' } },
    { k: 'UI', name: 'Interactie', opts: { N: 'None', R: 'Required' } },
    { k: 'S', name: 'Bereik', opts: { U: 'Unchanged', C: 'Changed' } },
    { k: 'C', name: 'Vertrouwelijkheid', opts: { N: 'None', L: 'Low', H: 'High' } },
    { k: 'I', name: 'Integriteit', opts: { N: 'None', L: 'Low', H: 'High' } },
    { k: 'A', name: 'Beschikbaarheid', opts: { N: 'None', L: 'Low', H: 'High' } },
  ];
  const CW = {
    AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.2 }, AC: { L: 0.77, H: 0.44 },
    PR: { N: 0.85, L: 0.62, H: 0.27 }, PRc: { N: 0.85, L: 0.68, H: 0.5 },
    UI: { N: 0.85, R: 0.62 }, CIA: { N: 0, L: 0.22, H: 0.56 },
  };
  function roundup(x) { const i = Math.round(x * 100000); return (i % 10000 === 0) ? i / 100000 : (Math.floor(i / 10000) + 1) / 10; }
  const cvssSeverity = (s) => (s == null ? null : s === 0 ? 'Geen' : s < 4 ? 'Laag' : s < 7 ? 'Middel' : s < 9 ? 'Hoog' : 'Kritiek');
  /** CVSS 3.1-basisscore uit een vector. Geeft { ok, score, severity, m, errors }. */
  function cvss31(vector) {
    const v = String(vector || '').trim();
    const errors = []; const m = {};
    if (!v) return { ok: false, score: null, severity: null, m, errors: ['Geen vector ingevuld.'], version: null };
    const parts = v.split('/').map((p) => p.trim()).filter(Boolean);
    let version = null;
    if (/^CVSS:/i.test(parts[0] || '')) { version = parts.shift().split(':')[1]; if (version !== '3.1' && version !== '3.0') errors.push('Versie CVSS:' + version + ' wordt niet ondersteund; deze tool rekent met 3.1.'); }
    else errors.push('De vector begint niet met CVSS:3.1/.');
    parts.forEach((p) => {
      const [k, val] = p.split(':');
      const def = CVSS_METRICS.find((x) => x.k === k);
      if (!def) { if (!/^(E|RL|RC|CR|IR|AR|MAV|MAC|MPR|MUI|MS|MC|MI|MA)$/.test(k)) errors.push('Onbekend onderdeel "' + p + '".'); return; }
      if (m[k]) { errors.push(k + ' staat er twee keer in.'); return; }
      if (!def.opts[val]) { errors.push(k + ':' + (val || '') + ' is geen geldige waarde (kies uit ' + Object.keys(def.opts).join(', ') + ').'); return; }
      m[k] = val;
    });
    const missing = CVSS_METRICS.filter((x) => !m[x.k]).map((x) => x.k);
    if (missing.length) errors.push('Ontbrekende basisonderdelen: ' + missing.join(', ') + '.');
    if (missing.length || errors.some((e) => !/^De vector begint/.test(e) && !/^Versie/.test(e))) return { ok: false, score: null, severity: null, m, errors, version };
    const iss = 1 - (1 - CW.CIA[m.C]) * (1 - CW.CIA[m.I]) * (1 - CW.CIA[m.A]);
    const impact = m.S === 'U' ? 6.42 * iss : 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15);
    const expl = 8.22 * CW.AV[m.AV] * CW.AC[m.AC] * (m.S === 'C' ? CW.PRc[m.PR] : CW.PR[m.PR]) * CW.UI[m.UI];
    const score = impact <= 0 ? 0 : roundup(m.S === 'U' ? Math.min(impact + expl, 10) : Math.min(1.08 * (impact + expl), 10));
    return { ok: errors.length === 0, score, severity: cvssSeverity(score), m, errors, version, impact: Math.round(impact * 10) / 10, exploitability: Math.round(expl * 10) / 10 };
  }
  const vectorOf = (m) => 'CVSS:3.1/' + CVSS_METRICS.map((x) => x.k + ':' + (m[x.k] || '?')).join('/');
  HD.cvss31 = { score: cvss31, severity: cvssSeverity, vector: vectorOf };

  const CWE_NAMES = {
    20: 'Improper Input Validation', 22: 'Path Traversal', 77: 'Command Injection', 78: 'OS Command Injection', 79: 'Cross-site Scripting', 89: 'SQL Injection', 94: 'Code Injection',
    200: 'Exposure of Sensitive Information', 209: 'Information Exposure Through an Error Message', 256: 'Plaintext Storage of a Password', 284: 'Improper Access Control', 285: 'Improper Authorization',
    287: 'Improper Authentication', 295: 'Improper Certificate Validation', 306: 'Missing Authentication for Critical Function', 307: 'Improper Restriction of Excessive Authentication Attempts',
    311: 'Missing Encryption of Sensitive Data', 319: 'Cleartext Transmission of Sensitive Information', 326: 'Inadequate Encryption Strength', 327: 'Use of a Broken or Risky Cryptographic Algorithm',
    352: 'Cross-Site Request Forgery', 384: 'Session Fixation', 434: 'Unrestricted Upload of File with Dangerous Type', 476: 'NULL Pointer Dereference', 502: 'Deserialization of Untrusted Data',
    521: 'Weak Password Requirements', 532: 'Insertion of Sensitive Information into Log File', 601: 'Open Redirect', 611: 'XML External Entity Reference', 613: 'Insufficient Session Expiration',
    614: 'Sensitive Cookie Without Secure Attribute', 639: 'Authorization Bypass Through User-Controlled Key', 640: 'Weak Password Recovery Mechanism', 693: 'Protection Mechanism Failure',
    732: 'Incorrect Permission Assignment for Critical Resource', 798: 'Use of Hard-coded Credentials', 862: 'Missing Authorization', 863: 'Incorrect Authorization', 918: 'Server-Side Request Forgery',
    922: 'Insecure Storage of Sensitive Information', 1004: 'Sensitive Cookie Without HttpOnly Flag', 1021: 'Improper Restriction of Rendered UI Layers (clickjacking)', 1104: 'Use of Unmaintained Third Party Components',
    1236: 'CSV Injection', 1321: 'Prototype Pollution', 1333: 'Inefficient Regular Expression Complexity',
  };

  // ---- persoonsgegevens en sessiegegevens in bewijs --------------------
  function bsnOk(s) { if (!/^\d{9}$/.test(s)) return false; let sum = 0; for (let i = 0; i < 8; i++) sum += (9 - i) * +s[i]; sum -= +s[8]; return sum % 11 === 0 && !/^0+$/.test(s); }
  function ibanOk(s) {
    const t = s.replace(/\s+/g, '').toUpperCase(); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(t)) return false;
    const r = (t.slice(4) + t.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
    let mod = 0; for (const ch of r) mod = (mod * 10 + +ch) % 97; return mod === 1;
  }
  const maskPii = (s) => { const t = String(s); return t.length <= 4 ? '****' : t.slice(0, 2) + '****' + t.slice(-2); };
  /** Zoekt persoonsgegevens: e-mail, telefoon, IBAN, BSN (elfproef). */
  function findPii(text) {
    const res = []; const t = String(text || '');
    const add = (kind, v) => res.push({ kind, masked: maskPii(v) });
    (t.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).forEach((v) => add('e-mailadres', v));
    (t.match(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,4})?\b/g) || []).filter(ibanOk).forEach((v) => add('IBAN', v));
    (t.match(/(?:\+31[\s-]?(?:\(0\))?|\b0)6[\s-]?\d(?:[\s-]?\d){7}\b/g) || []).forEach((v) => add('telefoonnummer', v));
    (t.match(/\b\d{9}\b/g) || []).filter(bsnOk).forEach((v) => add('mogelijk BSN', v));
    (t.match(/"(?:naam|name|voornaam|achternaam|klant|customer|geboortedatum|dob|adres|address)"\s*:\s*"[^"]{3,}"/gi) || []).forEach((v) => add('naam- of adresveld', v.split(':').slice(1).join(':').trim().replace(/"/g, '')));
    return res;
  }
  /** Sessiecookies en autorisatieheaders die niet gemaskeerd zijn. */
  function findSessionHeaders(text) {
    const res = [];
    String(text || '').split(/\r?\n/).forEach((line, i) => {
      const m = line.match(/^\s*(cookie|set-cookie|authorization|x-api-key|x-auth-token|proxy-authorization)\s*:\s*(.+)$/i);
      if (!m) return;
      if (/\*{3,}|weggelakt|redacted|ingekort|<[^>]+>|\[[^\]]*(?:token|sessie|session|geheim)[^\]]*\]|x{6,}/i.test(m[2])) return;
      if (m[2].replace(/^(bearer|basic)\s+/i, '').trim().length < 8) return;
      res.push({ line: i + 1, header: m[1], masked: m[2].trim().slice(0, 6) + '****' });
    });
    return res;
  }

  // ---- kwaliteitscontrole ---------------------------------------------
  const W = (s) => String(s || '').trim();
  const words = (s) => W(s).split(/\s+/).filter(Boolean);
  const PROBLEM_WORDS = /(\bte (vragen|zien|lezen|wijzigen|downloaden|raden|kraken|omzeilen|misbruiken|uploaden|overschrijven)\b|andere (klant|gebruiker|account)|injectie|injection|xss|scripting|idor|toegang|toegankelijk|ontbre|zonder|zwak|verouderd|onveilig|lek|lekt|omzeil|bypass|standaard|onbeveiligd|leesbaar|onversleuteld|hergebruik|onbevoegd|ongeautoriseerd|autorisatie|authenticatie|kwetsbaar|cve-\d|rce|ssrf|csrf|xxe|traversal|blootgesteld|gelekt|inzien|inzage|wijzigen|overnemen|overname|uitvoeren|upload|redirect|wachtwoord|sessie|clickjacking|open\b|geen\b|niet\b|onjuist|fout|misconfig|enumeratie|uitlezen|opvragen|uitvoerbaar|kraakbaar|hardcoded|hard gecodeerd|default|missing|exposed|unauth|weak|insecure|leak|disclosure)/i;
  const LOCATION_WORDS = /\b(in|op|bij|via|van|voor|naar|door|tegen)\b|\/|\.\w{2,}|:\d{2,5}\b|\bapi\b|\bendpoint\b|\bpagina\b|\bformulier\b|\bserver\b|\bportal\b|\bmodule\b/i;
  const GENERIC_TITLES = /^(idor|xss|sqli|sql[- ]?injectie|sql injection|csrf|ssrf|rce|lfi|rfi|xxe|bevinding( \d+)?|kwetsbaarheid( gevonden)?|probleem|issue|bug|test|todo|nieuwe bevinding|beveiligingslek|lek|security issue)[.!]?$/i;
  const BUSINESS_WORDS = /(klant|klanten|cliënt|patiënt|burger|leverancier|medewerker|personeel|persoonsgegevens|privacy|avg|gdpr|meldplicht|datalek|autoriteit persoonsgegevens|\bap\b|boete|reputatie|vertrouwen|omzet|kosten|financ|fraude|geld|betal|factur|contract|aansprakelijk|bedrijf|organisatie|onderneming|dienstverlening|continuïteit|uitval|stilstand|productie|imago|concurrent|toezicht|nis2|wet|compliance|schade|zakelijk|management|bedrijfsgeheim|intellectueel eigendom)/i;
  const TECH_WORDS = /(aanvaller|request|verzoek|endpoint|api|parameter|query|sql|shell|root|admin|token|cookie|header|payload|id['’]?s?\b|idor|xss|database|server|json|http|exploit|rce|uitvoeren)/i;
  const VAGUE_FIX = /^(patch(\s+(het|dit|deze|de software|alles))?|patchen|updaten?|update (de )?(software|systemen|alles)|upgrade(n)?|fix(en)?( het| dit)?|oplossen|los (het|dit) op|repareren|verhelpen|verhelp (het|dit)|installeer (de )?(laatste )?updates|bijwerken|houd (de )?software (up-to-date|bij)|zorg (voor|dat het) veilig( is)?|beveilig(en)? (het|dit)|implement(eer|eren) (best practices|security))[.!]*$/i;
  const CONCRETE_FIX = /(controleer|controle|check|valideer|validatie|autoris|server-?side|middleware|rol|rechten|eigenaar|policy|header|instelling|configur|parameter|versie\s*\d|\d+\.\d+|uitschakel|zet .* uit|verwijder|beperk|whitelist|allowlist|denylist|prepared|parameteri|escape|encod|rotat|roteer|wijzig|mfa|tweestaps|segment|firewall|rate.?limit|lockout|logging|monitor|test|uuid|guid|indirect|object|sessie|cookie|flag|httponly|secure|samesite|csp|hsts|tls|hash|bcrypt|argon|scrypt)/i;
  const STEP_LINE = /^\s*(\d+[.)]|[-*•]|stap\s*\d+)/i;
  const CONCRETE_STEP = /(https?:\/\/|\/[\w.-]+|\b(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b|\?\w+=|\w+=\w+|burp|curl|repeater|parameter|veld|knop|account|gebruiker\s+\w+|id\s*\d+|\d{3,})/i;
  const VAGUE_STEPS = /(enzovoort|etc\.?|zie bijlage|zie screenshot|gewoon|probeer wat|op de bekende manier|zoals altijd|\.\.\.)/i;

  /** Kwaliteitscontrole van één bevinding. Geeft een lijst { sev, field, title, text, fix }. */
  function checkFinding(f0) {
    const f = f0 || {};
    const R = [];
    const add = (sev, field, title, text, fix) => R.push({ sev, field, title, text: text || '', fix: fix || '' });
    const title = W(f.title), desc = W(f.desc), steps = W(f.steps), ev = W(f.evidence), impact = W(f.impact), fix = W(f.fix), refs = W(f.refs);
    const cv = cvss31(f.vector);

    // titel
    if (!title) add('hoog', 'title', 'Geen titel', 'De titel is het eerste (en soms enige) dat de lezer ziet: in de samenvatting, de tabel en de mail.', 'Schrijf wat er mis is en waar, bijvoorbeeld "Facturen van andere klanten op te vragen via /api/v1/facturen".');
    else if (GENERIC_TITLES.test(title) || words(title).length < 3) add('middel', 'title', 'De titel zegt niet wat er mis is', '"' + title + '" is een categorie, geen bevinding. Een manager weet na het lezen niet wat er kapot is en waar.', 'Noem het gevolg en de plek: wat kan een ander, in welk onderdeel. Zet de vaktermen (IDOR, CWE) in de tekst eronder.');
    else if (!PROBLEM_WORDS.test(title) || !LOCATION_WORDS.test(title)) add('laag', 'title', 'Titel kan concreter', 'De titel noemt ' + (!PROBLEM_WORDS.test(title) ? 'niet duidelijk wat er mis is' : 'niet waar het zit') + '.', 'Formule: [wat kan er mis] + [in welk onderdeel], in maximaal ongeveer twaalf woorden.');
    else if (words(title).length > 16) add('laag', 'title', 'Titel is lang', 'Lange titels worden afgekapt in tabellen en mails.', 'Houd het rond de twaalf woorden en zet de details in de beschrijving.');
    else add('goed', 'title', 'Titel zegt wat er mis is en waar', '', '');

    if (!W(f.host)) add('laag', 'host', 'Geen host of component', 'De beheerder moet weten welk systeem hij moet aanpakken, zeker als er meerdere omgevingen zijn.', 'Vul de hostnaam, URL of het onderdeel in (bijv. api.klant.nl, /api/v1/facturen).');

    // CVSS
    if (!W(f.vector)) add('middel', 'vector', 'Geen CVSS-vector', 'Zonder vector is de ernst niet na te rekenen. Een klant of hertester wil zien hoe je op het getal kwam.', 'Kies de acht onderdelen hieronder; de score wordt dan berekend.');
    else if (cv.score == null) add('hoog', 'vector', 'CVSS-vector klopt niet', cv.errors.join(' '), 'Gebruik de vorm CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H, of kies de onderdelen in de keuzelijsten.');
    else if (cv.errors.length) add('laag', 'vector', 'CVSS-vector is bijna goed', cv.errors.join(' '), 'Zet CVSS:3.1/ vooraan.');

    // beschrijving
    if (!desc) add('hoog', 'desc', 'Geen beschrijving', 'Zonder uitleg kan de ontwikkelaar de oorzaak niet vinden.', 'Beschrijf in een paar zinnen: welk onderdeel, wat het doet, wat het zou moeten doen, en waarom dat misgaat.');
    else if (desc.length < 80) add('middel', 'desc', 'Beschrijving is erg kort', 'Een of twee korte zinnen zijn vaak niet genoeg om de oorzaak te begrijpen.', 'Noem wat het onderdeel doet, welke controle ontbreekt en wat je daardoor kon.');

    // reproductie
    const stepLines = steps.split(/\r?\n/).filter((l) => W(l));
    const numbered = stepLines.filter((l) => STEP_LINE.test(l)).length;
    if (!steps) add('hoog', 'steps', 'Geen reproduceerbare stappen', 'Een ontwikkelaar of hertester moet het probleem zelf kunnen zien. Zonder stappen wordt een bevinding vaak afgedaan als "niet te reproduceren".', 'Schrijf genummerde stappen: met welk account, welk verzoek of welke pagina, wat je aanpast en wat je dan ziet.');
    else {
      if (Math.max(numbered, stepLines.length) < 2) add('middel', 'steps', 'Te weinig stappen om te reproduceren', 'Eén regel als "' + stepLines[0].slice(0, 60) + '" laat te veel open: welk account, welk verzoek, welke waarde?', 'Splits het in genummerde stappen, één handeling per stap, en eindig met wat je verwacht en wat je ziet.');
      if (!CONCRETE_STEP.test(steps)) add('middel', 'steps', 'Stappen noemen geen concreet verzoek of adres', 'De stappen bevatten geen URL, pad, HTTP-methode, parameter of account.', 'Noem het exacte pad of verzoek en welke waarde je verandert (de waarde zelf mag fictief of gemaskeerd zijn).');
      if (VAGUE_STEPS.test(steps)) add('laag', 'steps', 'Vage woorden in de stappen', 'Woorden als "enzovoort" of "zie bijlage" dwingen de lezer te raden.', 'Schrijf elke stap uit; verwijs naar bijlagen alleen als extra bewijs.');
    }

    // bewijs
    if (!ev) add('middel', 'evidence', 'Geen bewijs', 'Een verzoek en antwoord, een schermafdruk of een logregel maakt de bevinding controleerbaar.', 'Plak het verzoek en het relevante deel van het antwoord, met geheimen en persoonsgegevens gemaskeerd.');
    else {
      const secrets = (HD.secretScan && HD.secretScan.scan ? HD.secretScan.scan(ev, { threshold: 4.5 }) : []).filter((s) => !s.doc);
      if (secrets.length) add('hoog', 'evidence', 'Geheimen in het bewijs (' + secrets.length + ')', secrets.slice(0, 4).map((s) => s.kind + ' op regel ' + s.line + ' (' + s.masked + ')').join('; ') + '. Een rapport wordt doorgestuurd, geprint en bewaard: elk geheim daarin is gelekt.', 'Vervang de waarde door de eerste tekens en **** of [weggelakt]. Meld de klant dat het geheim gewijzigd moet worden.');
      const sess = findSessionHeaders(ev);
      if (sess.length) add('hoog', 'evidence', 'Sessiecookie of autorisatieheader niet gemaskeerd', sess.map((s) => s.header + ' op regel ' + s.line + ' (' + s.masked + ')').join('; ') + '. Zolang de sessie geldig is, kan iedereen met het rapport inloggen als dat account.', 'Maskeer de waarde, bijvoorbeeld Cookie: session=8f2c****, en log het testaccount uit.');
      const pii = findPii(ev);
      if (pii.length) {
        const c = {}; pii.forEach((p) => { c[p.kind] = (c[p.kind] || 0) + 1; });
        add('hoog', 'evidence', 'Persoonsgegevens in het bewijs', Object.entries(c).map(([k, n]) => n + '× ' + k).join(', ') + ' (bijv. ' + pii[0].masked + '). Door het rapport verspreid je die gegevens verder; onder de AVG moet je minimaliseren, ook als het voor bewijs is.', 'Laat zien dat je de gegevens van een ander kon zien, maar maskeer ze: "klant": "J. ****", IBAN NL** **** ****. Gebruik waar het kan een eigen tweede testaccount.');
      }
      if (!secrets.length && !sess.length && !pii.length) add('goed', 'evidence', 'Geen geheimen of persoonsgegevens in het bewijs gevonden', 'Gecontroleerd op sleutels, tokens, sessieheaders, e-mailadressen, IBAN, telefoonnummers en BSN. Kijk zelf ook nog naar schermafdrukken.', '');
    }

    // impact
    if (!impact) add('hoog', 'impact', 'Geen impact', 'De impact bepaalt of het management geld en tijd vrijmaakt. Zonder impact is het een technisch weetje.', 'Beschrijf wat een kwaadwillende ermee kan en wat dat de organisatie kost: welke gegevens, hoeveel klanten, welke wettelijke plicht.');
    else {
      if (!BUSINESS_WORDS.test(impact)) add('middel', 'impact', 'Impact in technische taal, zonder zakelijk gevolg', 'De impact beschrijft wat technisch kan' + (TECH_WORDS.test(impact) ? ' (' + (impact.match(TECH_WORDS) || [''])[0] + ' …)' : '') + ', maar niet wat dat betekent voor de organisatie of haar klanten.', 'Vertaal het: "Iedere klant kan de facturen van alle andere klanten inzien, met naam, adres en IBAN. Dat is een datalek dat binnen 72 uur bij de Autoriteit Persoonsgegevens gemeld moet worden."');
      if (!/\d|\balle\b|\belke\b|\biedere?\b|\bduizenden\b|\bhonderden\b|\bmiljoen/i.test(impact)) add('laag', 'impact', 'Impact noemt geen omvang', 'Gaat het om één record of om alle klanten? De omvang bepaalt de urgentie.', 'Noem een schatting: aantal records, gebruikers of systemen (bijv. "de id\'s lopen op tot ongeveer 48.000").');
    }

    // aanbeveling
    if (!fix) add('hoog', 'fix', 'Geen aanbeveling', 'Een bevinding zonder advies is voor de klant een probleem zonder oplossing.', 'Geef een concrete maatregel voor nu en een structurele oplossing.');
    else if (VAGUE_FIX.test(fix) || (fix.length < 40 && !CONCRETE_FIX.test(fix))) add('middel', 'fix', 'Aanbeveling is "patch het" zonder concrete maatregel', '"' + fix.slice(0, 60) + '" vertelt niet wat er moet veranderen. Bij een ontwerpfout als ontbrekende autorisatie bestaat er bovendien geen patch.', 'Noem de maatregel: wat, waar en hoe je controleert dat het werkt. Bijvoorbeeld: "Controleer in de API bij elk verzoek of het opgevraagde object bij de ingelogde gebruiker hoort; doe dat centraal in de autorisatielaag en voeg een test toe."');
    else if (!CONCRETE_FIX.test(fix)) add('laag', 'fix', 'Aanbeveling kan concreter', 'Er staat geen specifieke instelling, controle, versie of maatregel in.', 'Noem een korte-termijnmaatregel en de structurele oplossing, en hoe de klant kan testen dat het werkt.');
    else if (!/(kort|structureel|daarnaast|ook|tijdelijk|daarna|test|controleer of|verifieer|hertest)/i.test(fix)) add('laag', 'fix', 'Aanbeveling zonder controle achteraf', 'Hoe weet de klant dat de oplossing werkt?', 'Voeg toe hoe het te testen is, of bied een hertest aan.');

    // samenhang CVSS en tekst
    if (cv.score != null) {
      const txt = [title, desc, steps, impact].join('\n').toLowerCase();
      const m = cv.m;
      const say = (sev, metr, t, why, fx) => add(sev, 'vector', 'CVSS en tekst spreken elkaar tegen: ' + t, why, fx);
      if (m.AV === 'N' && /(lokaal|lokale (toegang|gebruiker|shell)|fysiek|fysieke toegang|op de machine zelf|achter het toetsenbord|usb|\blocal\b|ingelogd op de server|shell op de server)/.test(txt)) say('middel', 'AV', 'AV:N maar de tekst zegt lokaal', 'AV:N (Network) betekent: op afstand via het netwerk uit te buiten. De tekst noemt lokale of fysieke toegang.', 'Kies AV:L (lokaal) of AV:P (fysiek), of pas de tekst aan als het echt op afstand kan.');
      if ((m.AV === 'L' || m.AV === 'P') && /(vanaf internet|via internet|op afstand|\bremote\b|zonder toegang tot het netwerk|van buitenaf)/.test(txt)) say('middel', 'AV', 'AV:' + m.AV + ' maar de tekst zegt op afstand', 'De tekst zegt dat het van buitenaf kan, maar de vector rekent met lokale toegang. Dat drukt de score.', 'Kies AV:N als het via het netwerk kan.');
      if (m.PR === 'N' && /(ingelogd|inloggen|log in|login als|geauthenticeerd|met (een|zijn|haar|je) (eigen )?(gebruikers)?account|na het inloggen|als gebruiker \w+|eigen account)/.test(txt)) say('middel', 'PR', 'PR:N maar je moet inloggen', 'PR:N (None) betekent: zonder account. De tekst zegt dat de aanvaller eerst inlogt.', 'Kies PR:L als een gewoon account volstaat (een klantaccount aanmaken telt ook), of PR:H voor een beheerdersaccount.');
      if ((m.PR === 'L' || m.PR === 'H') && /(zonder in te loggen|niet ingelogd|anoniem|ongeauthenticeerd|unauthenticated|zonder account|zonder wachtwoord)/.test(txt)) say('middel', 'PR', 'PR:' + m.PR + ' maar het kan zonder account', 'De tekst zegt dat er geen account nodig is; de vector rekent met een account. Dat drukt de score.', 'Kies PR:N.');
      if (m.UI === 'N' && /(slachtoffer (moet|klikt|opent|bezoekt)|gebruiker (moet|klikt|opent)|link (openen|aanklikken|klikken)|phishing|social engineering|laten klikken)/.test(txt)) say('middel', 'UI', 'UI:N maar het slachtoffer moet iets doen', 'UI:N betekent dat niemand anders iets hoeft te doen. De tekst zegt dat een gebruiker moet klikken of iets openen.', 'Kies UI:R.');
      const ci = [desc, impact, title].join('\n').toLowerCase();
      if (m.C === 'N' && /(inzien|inzage|lezen|uitlezen|uitlekken|lekt|opvragen|persoonsgegevens|gegevens van andere|downloaden|exfiltr)/.test(ci)) say('middel', 'C', 'C:N maar er lekken gegevens', 'De tekst zegt dat gegevens te lezen zijn; de vector zegt dat de vertrouwelijkheid niet geraakt wordt.', 'Kies C:L (beperkt) of C:H (alles of zeer gevoelig).');
      if (m.I === 'N' && /(wijzigen|aanpassen|overschrijven|verwijderen van|manipuleren|vervalsen|aanmaken namens)/.test(ci)) say('laag', 'I', 'I:N maar er kan iets gewijzigd worden', 'De tekst noemt wijzigen of verwijderen; de vector zegt dat de integriteit niet geraakt wordt.', 'Kies I:L of I:H, of haal het uit de tekst als het niet kan.');
      if (m.A === 'H' && !/(beschikbaar|uitval|plat|crash|onbereikbaar|denial|dos\b|stilstand|vastlopen|overbelast|verwijder|versleutel|ransomware)/.test(ci)) say('laag', 'A', 'A:H zonder gevolg voor de beschikbaarheid in de tekst', 'A:H betekent dat de dienst (bijna) helemaal onbruikbaar wordt. Daar staat niets over in de beschrijving of impact.', 'Kies A:N of A:L, of beschrijf hoe de dienst uitvalt.');
      if (m.S === 'C' && !/(ander(e)? (systeem|component|server|omgeving)|browser van|host|container|uitbreken|escape|onderliggend|scope)/.test(ci)) say('laag', 'S', 'S:C zonder uitleg', 'Scope Changed betekent dat de aanval een ander onderdeel raakt dan het kwetsbare (bijv. XSS raakt de browser, een container-escape de host). De tekst legt dat niet uit.', 'Leg uit welk ander onderdeel geraakt wordt, of kies S:U.');
    }

    // referenties
    const cwes = (refs.match(/CWE-\d+/gi) || []);
    if (!cwes.length) add('middel', 'refs', 'Geen CWE', 'Met een CWE-nummer kan de klant bevindingen over rapporten heen tellen, en vindt de ontwikkelaar uitleg en voorbeelden van de oorzaak.', 'Voeg het CWE toe dat de oorzaak beschrijft, bijv. CWE-639 (Authorization Bypass Through User-Controlled Key) voor een IDOR.');
    else {
      const unk = cwes.filter((c) => !CWE_NAMES[+c.split('-')[1]]);
      if (unk.length === cwes.length && cwes.length) add('info', 'refs', 'CWE niet in de ingebouwde lijst', unk.join(', ') + ' staat niet in de korte lijst van deze tool. Dat kan kloppen; controleer het op cwe.mitre.org.', '');
    }
    if (!/OWASP|ASVS|WSTG|API\d|A\d{2}:\d{4}/i.test(refs)) add('laag', 'refs', 'Geen OWASP-verwijzing', 'Een verwijzing naar de OWASP Top 10, API Top 10, ASVS of WSTG helpt de klant de bevinding te plaatsen en te testen.', 'Bijv. OWASP A01:2021 Broken Access Control, of API1:2023 Broken Object Level Authorization.');

    return sortBySev(R);
  }

  const fence = (s) => { let f = '```'; while (String(s).includes(f)) f += '`'; return f; };
  function stepsMd(steps) {
    const lines = W(steps).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return '';
    if (lines.every((l) => STEP_LINE.test(l))) return lines.join('\n');
    return lines.map((l, i) => (i + 1) + '. ' + l.replace(/^[-*•]\s*/, '')).join('\n');
  }
  /** Markdown voor het rapport. */
  function findingMarkdown(f0) {
    const f = f0 || {}; const cv = cvss31(f.vector);
    const sev = cv.score == null ? 'onbekend' : cv.severity + ' (' + nl(cv.score, 1) + ')';
    const refs = W(f.refs).split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean).map((x) => { const m = x.match(/^CWE-(\d+)$/i); return m && CWE_NAMES[+m[1]] ? 'CWE-' + m[1] + ' ' + CWE_NAMES[+m[1]] : x; });
    const o = ['### ' + (W(f.title) || 'Bevinding zonder titel'), '', '| | |', '|---|---|', '| Ernst | ' + mdCell(sev) + ' |', '| CVSS-vector | ' + (W(f.vector) ? '`' + mdCell(W(f.vector)) + '`' : '—') + ' |', '| Host of component | ' + mdCell(W(f.host) || '—') + ' |', '| Referenties | ' + mdCell(refs.join(', ') || '—') + ' |', ''];
    const sec = (h, body) => { if (W(body)) o.push('#### ' + h, '', W(body), ''); };
    sec('Beschrijving', f.desc);
    sec('Reproductie', stepsMd(f.steps));
    if (W(f.evidence)) { const fc = fence(f.evidence); o.push('#### Bewijs', '', fc + 'text', W(f.evidence), fc, ''); }
    sec('Impact', f.impact);
    sec('Aanbeveling', f.fix);
    return o.join('\n').replace(/\n+$/, '\n');
  }
  /** Zet het formulier om naar de velden die de werkplek kent: title, cvss, vector, host, status, desc, impact, fix. */
  function toWorkplace(f0) {
    const f = f0 || {}; const cv = cvss31(f.vector);
    const desc = [W(f.desc), W(f.steps) ? 'Reproductie:\n' + stepsMd(f.steps) : '', W(f.evidence) ? 'Bewijs:\n' + W(f.evidence) : '', W(f.refs) ? 'Referenties: ' + W(f.refs).split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean).join(', ') : ''].filter(Boolean).join('\n\n');
    return { title: W(f.title), cvss: cv.score == null ? '' : cv.score.toFixed(1), vector: W(f.vector), host: W(f.host), status: 'Open', desc, impact: W(f.impact), fix: W(f.fix) };
  }

  const FINDING_DEMO = {
    title: 'IDOR',
    host: 'api.glazenhuis.nm.lab',
    vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N',
    desc: 'Het endpoint /api/v1/facturen/{id} controleert niet of de factuur bij de ingelogde gebruiker hoort. Door het nummer in de URL aan te passen, krijg je facturen van andere klanten te zien.',
    steps: 'Log in en verander het nummer.',
    evidence: [
      'GET /api/v1/facturen/10432 HTTP/1.1',
      'Host: api.glazenhuis.nm.lab',
      'Cookie: session=8f2c1e9a7b3d4c5e6f708192a3b4c5d6',
      '',
      'HTTP/1.1 200 OK',
      'Content-Type: application/json',
      '',
      '{"factuur":10432,"klant":"J. de Vries","email":"j.devries@example.com","iban":"NL91ABNA0417164300","bedrag":"249,95"}',
    ].join('\n'),
    impact: 'Een aanvaller kan via de API andere id\'s opvragen en zo de JSON-objecten van andere records ophalen.',
    fix: 'Patch het.',
    refs: 'OWASP A01:2021',
  };
  HD.findingWriter = { check: checkFinding, toMarkdown: findingMarkdown, toWorkplace, findPii, findSessionHeaders, cwe: CWE_NAMES, demo: FINDING_DEMO };

  // Concept blijft bewaard zolang de pagina open is (ook als je naar een andere tool gaat).
  let DRAFT = null;
  let LAST_ADDED = null; // { engId, fId }

  CS.registerLab('findingwriter', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const f = DRAFT || (DRAFT = Object.assign({}, cfg.finding || FINDING_DEMO));
    const FIELDS = [
      ['title', 'Titel', 'input', 'Wat is er mis, en waar? Bijv. "Facturen van andere klanten op te vragen via de API"'],
      ['host', 'Host of component', 'input', 'api.klant.nm.lab of /api/v1/facturen'],
      ['vector', 'CVSS 3.1-vector', 'input', 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N'],
      ['desc', 'Beschrijving', 'area', 'Welk onderdeel, wat het doet, welke controle ontbreekt'],
      ['steps', 'Reproductiestappen (één stap per regel)', 'area', '1. Log in als testgebruiker A\n2. Open …\n3. Verander … in …\n4. Je ziet …'],
      ['evidence', 'Bewijs (verzoek en antwoord, logregel; maskeer geheimen en persoonsgegevens)', 'area', 'GET /pad HTTP/1.1 …'],
      ['impact', 'Impact (wat betekent dit voor de organisatie?)', 'area', 'Wat kan een kwaadwillende, en wat kost dat de organisatie of haar klanten?'],
      ['fix', 'Aanbeveling', 'area', 'Concrete maatregel nu, structurele oplossing, en hoe je test dat het werkt'],
      ['refs', 'Referenties (CWE, OWASP), gescheiden door komma\'s', 'input', 'CWE-639, OWASP A01:2021'],
    ];
    const inputs = {};
    const fieldBox = {};
    const sevBox = el('div', { class: 'hq-grade', style: 'margin:8px 0 4px' });
    const metricSel = {};
    const selRow = el('div', { class: 'hq-fields', style: 'grid-template-columns:repeat(auto-fit,minmax(130px,1fr));margin-top:4px' });
    CVSS_METRICS.forEach((mt) => {
      const s = el('select', { 'aria-label': mt.k + ' ' + mt.name }, [el('option', { value: '', text: mt.k + ': kies' })].concat(Object.entries(mt.opts).map(([c, l]) => el('option', { value: c, text: mt.k + ':' + c + ' ' + l }))));
      s.addEventListener('change', () => {
        const cur = cvss31(f.vector).m; cur[mt.k] = s.value;
        f.vector = 'CVSS:3.1/' + CVSS_METRICS.filter((x) => cur[x.k]).map((x) => x.k + ':' + cur[x.k]).join('/');
        inputs.vector.value = f.vector; run();
      });
      metricSel[mt.k] = s;
      selRow.append(el('div', {}, [el('label', { style: 'margin-top:0', text: mt.name }), s]));
    });
    const form = el('div', {});
    FIELDS.forEach(([k, label, type, ph]) => {
      const n = type === 'area' ? el('textarea', { rows: k === 'evidence' ? '8' : k === 'steps' ? '5' : '3', spellcheck: k === 'evidence' ? 'false' : 'true', placeholder: ph, 'aria-label': label, 'data-field': k }) : el('input', { type: 'text', placeholder: ph, 'aria-label': label, 'data-field': k, spellcheck: k === 'vector' || k === 'host' ? 'false' : 'true' });
      n.value = f[k] || '';
      n.addEventListener('input', () => { f[k] = n.value; schedule(); });
      inputs[k] = n;
      const box = el('div', { 'data-box': k }, [el('label', { text: label }), n]);
      fieldBox[k] = box;
      form.append(box);
      if (k === 'vector') form.append(selRow, sevBox);
    });

    const checks = el('div', { 'aria-live': 'polite' });
    const exportBox = el('div', {});
    const engBox = el('div', {});
    let tmr = 0;
    const schedule = () => { clearTimeout(tmr); tmr = setTimeout(run, 150); };

    function drawSev() {
      const cv = cvss31(f.vector);
      CVSS_METRICS.forEach((mt) => { metricSel[mt.k].value = cv.m[mt.k] || ''; });
      sevBox.innerHTML = '';
      if (cv.score == null) { sevBox.append(el('span', { class: 'g', style: 'font-size:1.1rem', text: '?' }), el('div', {}, [el('strong', { text: 'Nog geen score' }), el('div', { class: 'found-note', style: 'margin:0', text: W(f.vector) ? cv.errors.join(' ') : 'Vul een vector in of kies de acht onderdelen.' })])); return; }
      const s = cv.severity.toLowerCase();
      sevBox.append(el('span', { class: 'g', style: 'font-size:1.4rem', text: nl(cv.score, 1) }), el('div', {}, [
        el('span', { class: 'hq-sev s-' + (s === 'geen' ? 'info' : s), text: cv.severity }),
        el('div', { class: 'found-note', style: 'margin:4px 0 0', text: 'CVSS 3.1-basisscore. Impact ' + nl(cv.impact, 1) + ', exploiteerbaarheid ' + nl(cv.exploitability, 1) + '.' + (cv.errors.length ? ' ' + cv.errors.join(' ') : '') })]));
    }
    function drawEng() {
      engBox.innerHTML = '';
      const store = A() && A().store ? A().store() : null;
      const engs = store && store.hq && Array.isArray(store.hq.eng) ? store.hq.eng : [];
      if (!engs.length) { engBox.append(el('p', { class: 'found-note' }, [el('span', { text: 'Je hebt nog geen opdracht in de werkplek. ' }), el('a', { href: '#/hq/werkplek', text: 'Maak eerst een opdracht in de werkplek' }), el('span', { text: ' om deze bevinding toe te voegen.' })])); return; }
      const sel = el('select', { 'aria-label': 'Opdracht' }, engs.slice().reverse().map((e) => el('option', { value: e.id, text: e.name || 'Opdracht zonder naam', selected: LAST_ADDED && LAST_ADDED.engId === e.id })));
      const label = () => { const e = engs.find((x) => x.id === sel.value); return e && LAST_ADDED && LAST_ADDED.engId === e.id && (e.findings || []).some((x) => x.id === LAST_ADDED.fId) ? 'Bijwerken in opdracht' : 'Toevoegen aan opdracht'; };
      const btxt = el('span', { text: label() });
      sel.addEventListener('change', () => { btxt.textContent = label(); });
      const btn = el('button', { type: 'button', class: 'btn primary small' }, [icon('plus', 16), btxt]);
      const res = el('p', { class: 'found-note', 'aria-live': 'polite' });
      btn.addEventListener('click', () => {
        const e = engs.find((x) => x.id === sel.value); if (!e) return;
        e.findings = Array.isArray(e.findings) ? e.findings : [];
        const data = toWorkplace(f);
        let target = LAST_ADDED && LAST_ADDED.engId === e.id ? e.findings.find((x) => x.id === LAST_ADDED.fId) : null;
        const isNew = !target;
        if (isNew) { target = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }; e.findings.push(target); }
        ['title', 'cvss', 'vector', 'host', 'desc', 'impact', 'fix'].forEach((k) => { target[k] = data[k]; });
        if (isNew) target.status = 'Open';
        A().save();
        LAST_ADDED = { engId: e.id, fId: target.id };
        btxt.textContent = label();
        res.innerHTML = '';
        res.append(el('span', { text: (isNew ? 'Toegevoegd aan ' : 'Bijgewerkt in ') + (e.name || 'de opdracht') + '. ' }), el('a', { href: '#/hq/werkplek/' + e.id, text: 'Naar de opdracht' }));
        if (CS.toast) CS.toast(isNew ? 'Bevinding toegevoegd' : 'Bevinding bijgewerkt', e.name || '');
      });
      engBox.append(el('div', { class: 'hq-cmdrow' }, [sel, btn]), res,
        el('p', { class: 'found-note', text: 'De werkplek heeft één veld voor beschrijving en reproductie: stappen, bewijs en referenties komen daar onder elkaar in te staan. De status wordt Open.' }));
    }
    function run() {
      drawSev();
      const R = checkFinding(f);
      const bad = R.filter((x) => x.sev === 'hoog').length, mid = R.filter((x) => x.sev === 'middel').length, low = R.filter((x) => x.sev === 'laag').length;
      Object.entries(fieldBox).forEach(([k, box]) => { const worst = R.filter((x) => x.field === k && (x.sev === 'hoog' || x.sev === 'middel')).length; box.style.borderLeft = worst ? '3px solid var(--bad)' : '3px solid transparent'; box.style.paddingLeft = '8px'; });
      checks.innerHTML = '';
      const ready = !bad && !mid;
      checks.append(el('div', { class: 'stat-row' }, [stat(String(bad), 'moet beter'), stat(String(mid), 'zwak'), stat(String(low), 'kan beter')]),
        el('p', {}, ready ? verdict(true, 'Klaar voor het rapport' + (low ? ' (met ' + low + ' kleine verbeterpunten)' : '')) : verdict(false, 'Nog niet klaar: ' + (bad + mid) + ' punten om op te lossen')),
        checkList(R.filter((x) => x.sev !== 'goed').concat(R.filter((x) => x.sev === 'goed'))));
      exportBox.innerHTML = '';
      const md = findingMarkdown(f);
      const cp = el('button', { type: 'button', class: 'btn small' }, [icon('copy', 14), el('span', { text: 'Kopieer Markdown' })]); cp.addEventListener('click', () => copy(md, cp));
      exportBox.append(el('div', { class: 'hq-links', style: 'margin-top:0' }, [cp]), el('pre', { class: 'sqlquery hq-code', style: 'max-height:360px;white-space:pre-wrap;word-break:break-word', text: md }));
    }
    const resetBtns = el('div', { class: 'hq-links', style: 'margin-top:0' }, [
      el('button', { type: 'button', class: 'btn small ghost', onclick: () => { Object.keys(f).forEach((k) => delete f[k]); Object.assign(f, FINDING_DEMO); LAST_ADDED = null; Object.entries(inputs).forEach(([k, n]) => { n.value = f[k] || ''; }); run(); drawEng(); } }, [icon('reset', 14), el('span', { text: 'Voorbeeld laden' })]),
      el('button', { type: 'button', class: 'btn small ghost', onclick: () => { Object.keys(f).forEach((k) => delete f[k]); LAST_ADDED = null; Object.values(inputs).forEach((n) => { n.value = ''; }); run(); drawEng(); } }, [icon('trash', 14), el('span', { text: 'Leeg formulier' })]),
    ]);
    wrap.append(
      el('p', { class: 'found-note', text: 'Het voorbeeld is een half afgemaakte, verzonnen IDOR-bevinding met een paar typische fouten. Werk hem bij en kijk hoe de controle verandert.' }),
      resetBtns,
      el('div', { class: 'hq-cols wide-left' }, [
        el('div', {}, [form]),
        el('div', {}, [el('h4', { style: 'margin-top:0', text: 'Kwaliteitscontrole' }), checks]),
      ]),
      el('h4', { text: 'Markdown voor je rapport' }), exportBox,
      el('h4', { text: 'In de werkplek zetten' }), engBox,
      el('p', { class: 'found-note', text: 'Alles blijft in je browser. De controle is een hulpmiddel: hij zoekt naar patronen en kan zich vergissen. Jij blijft verantwoordelijk voor wat er in het rapport staat. Zet geen echte klantgegevens in de werkplek.' }));
    run(); drawEng();
    container.append(shell('<b>Bevinding schrijven</b> — van ruwe notitie naar een bevinding die een klant kan oplossen', wrap));
  });
})();
