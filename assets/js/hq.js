/* ======================================================================
   NineMinds Cyber Dojo — Hacker HQ
   Het tweede portaal: een dashboard voor wie ethical hacker wil worden.
   Rang, skill-radar, certificeringsroute, activiteit, een pentest-werkplek
   met rapportexport, een oefenlog voor externe machines en het gereedschap.
   Alles staat in STATE.hq (localStorage) en gaat mee in de back-up.
   Routes: #/hq, #/hq/werkplek[/id], #/hq/oefenlog, #/hq/tool/<type>, #/hq/status/<id>[/klant].
   ====================================================================== */
(function () {
  'use strict';
  const CS = window.CS;
  const { el, esc, $ } = CS.util;
  const A = () => CS.api;
  const hq = () => { const s = A().store(); s.hq = s.hq || {}; const h = s.hq; h.eng = h.eng || []; h.log = h.log || []; return h; };
  const save = () => A().save();
  const room = (id) => A().rooms().find((r) => r.id === id);
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---- Model: domeinen, mijlpalen, rangen -----------------------------
  const DOMAINS = [
    { k: 'Verkenning', rooms: ['netwerken-basis', 'verkenning-scannen', 'eh-dienst-enumeratie', 'osint-opsporing', 'osint-pivoting', 'eh-osint-recon', 'range-extern-aanvalsoppervlak', 'uitdaging-staging-subdomein'] },
    { k: 'Web', rooms: ['hoe-het-web-werkt', 'owasp-top-10', 'webhacking-sqli', 'eh-webapp-pentest', 'eh-api-security', 'veilig-ontwikkelen-codereview', 'range-webshop-bugbounty', 'uitdaging-idor-factuur', 'uitdaging-reset-link', 'uitdaging-webshell-sporen', 'eh-llm-security'] },
    { k: 'Linux', rooms: ['linux-basis', 'eh-linux-privesc', 'range-eerste-inbraak', 'range-rechten-verhogen', 'linux-container-hardening', 'range-dev-supply-chain'] },
    { k: 'Windows en AD', rooms: ['windows-basis', 'eh-windows-ad-aanval', 'range-active-directory', 'active-directory-verdedigen', 'range-assumed-breach-ad', 'uitdaging-mfa-moeheid', 'uitdaging-oauth-toestemming'] },
    { k: 'Netwerk', rooms: ['subnetting', 'range-pivoteren', 'netwerkbeveiliging-wifi', 'netwerk-forensie', 'eh-cloud-pentest', 'range-cloud-lek', 'uitdaging-lekkende-ci-log', 'eh-fysiek-wifi-social'] },
    { k: 'Crypto en wachtwoorden', rooms: ['cryptografie', 'wachtwoorden-kraken', 'crack-the-hash', 'rainbow-tables-salt', 'tls-pki'] },
    { k: 'Reverse engineering', rooms: ['reverse-engineering', 'decoderen-ctf', 'malware-analyse-basis'] },
    { k: 'Rapport en recht', rooms: ['eh-de-carriere', 'kwetsbaarheden-cvss', 'pentest-methodiek-rapportage', 'eh-bug-bounty-cvd', 'eh-capstone-glazen-huis', 'eh-threat-modeling', 'uitdaging-rapport-review', 'eh-solliciteren-pentester'] },
  ];
  const MILESTONES = [
    { k: 'Fundament', cert: 'Basis', desc: 'Netwerken, web, Linux en Windows; je lab staat en je kent de regels.', rooms: ['eh-de-carriere', 'intro-cybersecurity', 'netwerken-basis', 'subnetting', 'hoe-het-web-werkt', 'linux-basis', 'windows-basis', 'eh-hacklab-methodiek'] },
    { k: 'Junior', cert: 'eJPT-niveau', desc: 'Verkennen, enumereren, een bekende webzwakte en een eerste inbraak in een lab.', rooms: ['verkenning-scannen', 'eh-dienst-enumeratie', 'owasp-top-10', 'webhacking-sqli', 'wachtwoorden-kraken', 'kwetsbaarheden-cvss', 'range-eerste-inbraak'] },
    { k: 'Medior', cert: 'PNPT-niveau', desc: 'Webapps grondig, rechten verhogen, pivoteren, Active Directory en een rapport.', rooms: ['eh-webapp-pentest', 'eh-linux-privesc', 'range-rechten-verhogen', 'range-pivoteren', 'eh-windows-ad-aanval', 'range-active-directory', 'pentest-methodiek-rapportage', 'eh-osint-recon', 'range-extern-aanvalsoppervlak'] },
    { k: 'Gevorderd', cert: 'OSCP-niveau', desc: 'API\'s, hashes, reverse engineering, de volledige keten en de proefpentest, plus twintig machines op een oefenplatform.', rooms: ['eh-api-security', 'crack-the-hash', 'reverse-engineering', 'range-rood-vs-blauw', 'eh-capstone-glazen-huis', 'range-assumed-breach-ad', 'range-cloud-lek'], machines: 20 },
    { k: 'Specialist', cert: 'OSWE · CRTO · bug bounty', desc: 'Kies een richting: code lezen voor web, cloud, of AD als red teamer; en meld wat je vindt op de juiste manier.', rooms: ['eh-bug-bounty-cvd', 'veilig-ontwikkelen-codereview', 'cloudbeveiliging', 'active-directory-verdedigen', 'tls-pki', 'eh-cloud-pentest', 'eh-fysiek-wifi-social', 'range-webshop-bugbounty', 'range-dev-supply-chain'], machines: 50 },
  ];
  const RANKS = [[0, 'Aspirant', 'Begin met De ethical hacker en richt je lab in.'], [0.1, 'Lab-rat', 'Je lab draait. Nu verkennen en enumereren.'], [0.3, 'Junior pentester', 'Je kunt een eerste doel aan. Verdiep je in web en rechten verhogen.'], [0.55, 'Pentester', 'De volledige keten zit erin. Werk aan AD, rapportage en volume.'], [0.8, 'Senior pentester', 'Proefpentest en specialisatie: kies je richting.'], [1, 'Red teamer', 'Alles in de dojo gedaan. Tijd voor echte opdrachten, binnen de regels.']];
  const CERTS = [['eJPT', 1], ['PNPT', 2], ['OSCP', 3], ['OSWE', 4], ['CRTO', 4], ['Bug bounty', 4]];

  const ids = (list) => list.map(room).filter(Boolean);
  const progOf = (list) => { const rs = ids(list); return rs.length ? rs.reduce((n, r) => n + A().roomProgress(r), 0) / rs.length : 0; };
  const machinesDone = () => hq().log.filter((x) => x.done !== false).length;
  function milestoneProg(m) {
    const p = progOf(m.rooms);
    if (!m.machines) return p;
    return (p * 3 + Math.min(1, machinesDone() / m.machines)) / 4;
  }
  function career() {
    const rt = A().routes.find((r) => r.id === 'ethical-hacker');
    const rs = rt ? ids(rt.rooms) : [];
    const p = rs.length ? rs.reduce((n, r) => n + A().roomProgress(r), 0) / rs.length : 0;
    let i = 0; RANKS.forEach((r, j) => { if (p >= r[0] - 1e-9) i = j; });
    if (i === RANKS.length - 1 && machinesDone() < 20) i--;
    const next = rs.find((r) => !A().roomDone(r));
    return { p, rank: RANKS[i], nextRank: RANKS[i + 1], next, rooms: rs };
  }

  // ---- Bouwstenen ------------------------------------------------------
  function section(title, sub, body, extra) {
    return el('section', { class: 'home-section hq-section' }, [el('header', {}, [el('h2', { text: title }), sub ? el('p', { text: sub }) : null, extra || null]), body]);
  }
  function radar() {
    const n = DOMAINS.length, cx = 170, cy = 150, R = 105;
    const pt = (i, f) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f]; };
    const vals = DOMAINS.map((d) => progOf(d.rooms));
    let svg = '<svg viewBox="-70 0 480 300" role="img" aria-labelledby="hqRadarT"><title id="hqRadarT">Skill-radar: voortgang per domein</title>';
    [0.25, 0.5, 0.75, 1].forEach((f) => { svg += '<polygon points="' + DOMAINS.map((d, i) => pt(i, f).join(',')).join(' ') + '" fill="none" stroke="var(--border)" stroke-width="1"/>'; });
    DOMAINS.forEach((d, i) => { const [x, y] = pt(i, 1); svg += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x + '" y2="' + y + '" stroke="var(--border)" stroke-width="1"/>'; });
    svg += '<polygon points="' + vals.map((v, i) => pt(i, Math.max(0.03, v)).join(',')).join(' ') + '" fill="var(--accent-soft)" stroke="currentColor" stroke-width="2" stroke-linejoin="round" class="hq-grow"/>';
    vals.forEach((v, i) => { const [x, y] = pt(i, Math.max(0.03, v)); svg += '<circle cx="' + x + '" cy="' + y + '" r="3.2" fill="' + (v >= 1 ? 'var(--good)' : 'currentColor') + '"/>'; });
    DOMAINS.forEach((d, i) => {
      const [x, y] = pt(i, 1.17); const anchor = Math.abs(x - cx) < 8 ? 'middle' : x > cx ? 'start' : 'end';
      svg += '<text x="' + x + '" y="' + (y + 4) + '" text-anchor="' + anchor + '" font-size="11.5" fill="currentColor">' + esc(d.k) + '</text>';
    });
    svg += '</svg>';
    const fig = el('figure', { class: 'hq-radar' }, [el('div', { class: 'hq-radar-svg', html: svg })]);
    const tb = el('tbody');
    DOMAINS.forEach((d, i) => {
      const rs = ids(d.rooms); const weakest = rs.filter((r) => !A().roomDone(r)).sort((a, b) => A().roomProgress(a) - A().roomProgress(b))[0];
      tb.append(el('tr', {}, [el('td', { text: d.k }), el('td', { class: 'num', text: Math.round(vals[i] * 100) + '%' }), el('td', {}, weakest ? el('a', { href: '#/room/' + weakest.id, text: weakest.title }) : el('span', { class: 'found-note', text: 'af' }))]));
    });
    const table = el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, [el('th', { text: 'Domein' }), el('th', { text: 'Voortgang' }), el('th', { text: 'Volgende room' })])), tb]);
    const weakIdx = vals.indexOf(Math.min(...vals));
    return el('div', { class: 'hq-cols' }, [fig, el('div', {}, [table, el('p', { class: 'found-note', text: 'Je zwakste domein is ' + DOMAINS[weakIdx].k.toLowerCase() + '. Een goede pentester heeft geen gaten in de basis: werk daar eerst aan.' })])]);
  }
  function roadmap() {
    const ol = el('ol', { class: 'hq-road' });
    const g = hq().goal;
    MILESTONES.forEach((m, i) => {
      const p = milestoneProg(m); const done = p >= 0.999;
      const rs = ids(m.rooms); const nxt = rs.find((r) => !A().roomDone(r));
      const isGoal = g && CERTS.some(([c, mi]) => c === g.cert && mi === i);
      ol.append(el('li', { class: 'hq-mile' + (done ? ' done' : p > 0 ? ' half' : '') + (isGoal ? ' goal' : '') }, [
        el('span', { class: 'node', 'aria-hidden': 'true' }, done ? CS.icon('check', 14) : null),
        el('div', { class: 'body' }, [
          el('div', { class: 'stamp', text: 'Mijlpaal ' + (i + 1) + ' · ' + m.cert + (isGoal ? ' · jouw doel' : '') }),
          el('h3', { text: m.k }), el('p', { text: m.desc }),
          A().meterLine(p, done),
          el('div', { class: 'hq-mile-foot' }, [
            el('span', { class: 'num', text: rs.filter(A().roomDone).length + '/' + rs.length + ' rooms' + (m.machines ? ' · ' + Math.min(machinesDone(), m.machines) + '/' + m.machines + ' machines' : '') }),
            nxt ? el('a', { href: '#/room/' + nxt.id, text: 'Volgende: ' + nxt.title }) : (m.machines && machinesDone() < m.machines ? el('a', { href: '#/hq/oefenlog', text: 'Log je machines' }) : el('span', { text: 'Afgerond' })),
          ]),
        ]),
      ]));
    });
    return ol;
  }
  function goalBlock() {
    const h = hq(); const g = h.goal || {};
    const box = el('div', { class: 'hq-goal' });
    const sel = el('select', { 'aria-label': 'Certificeringsdoel' }, [el('option', { value: '', text: 'Kies een doel…' })].concat(CERTS.map(([c]) => el('option', { value: c, text: c, selected: g.cert === c }))));
    const date = el('input', { type: 'date', value: g.date || '', 'aria-label': 'Streefdatum' });
    const out = el('div', {});
    function draw() {
      out.innerHTML = '';
      if (!g.cert) { out.append(el('p', { class: 'found-note', text: 'Kies een certificering en een datum. HQ rekent uit hoeveel rooms per week je nodig hebt.' })); return; }
      const mi = (CERTS.find((c) => c[0] === g.cert) || [0, 1])[1];
      const need = []; MILESTONES.slice(0, mi + 1).forEach((m) => ids(m.rooms).forEach((r) => { if (!A().roomDone(r) && !need.includes(r)) need.push(r); }));
      const mach = MILESTONES[mi].machines ? Math.max(0, MILESTONES[mi].machines - machinesDone()) : 0;
      const days = g.date ? Math.ceil((new Date(g.date) - new Date(today())) / 864e5) : null;
      const weeks = days != null ? Math.max(1, days / 7) : null;
      const line = need.length + ' rooms' + (mach ? ' en ' + mach + ' machines' : '') + ' te gaan tot ' + g.cert + '-niveau.';
      out.append(el('div', { class: 'stat-row' }, [
        A().stat(String(need.length), 'rooms te gaan'), A().stat(String(mach), 'machines te gaan'),
        A().stat(days == null ? '—' : String(Math.max(0, days)), 'dagen tot je datum'),
        A().stat(weeks ? (need.length / weeks).toFixed(1).replace('.', ',') : '—', 'rooms per week nodig'),
      ]));
      out.append(el('p', { class: 'found-note', text: line + (days != null && days < 0 ? ' Je datum is voorbij: kies een nieuwe.' : '') + ' De dojo dekt de stof, niet het examen zelf; oefen daarnaast op het platform van de certificering.' }));
    }
    const persist = () => { h.goal = { cert: sel.value, date: date.value }; g.cert = sel.value; g.date = date.value; save(); draw(); };
    sel.addEventListener('change', persist); date.addEventListener('change', persist);
    box.append(el('div', { class: 'hq-fields' }, [el('div', {}, [el('label', { text: 'Doel' }), sel]), el('div', {}, [el('label', { text: 'Streefdatum' }), date])]), out);
    draw();
    return box;
  }
  function heatmap() {
    const st = A().store(); const act = Object.assign({}, st.act || {});
    hq().log.forEach((x) => { if (x.date) act[x.date] = (act[x.date] || 0) + 3; });
    const weeks = 20; const end = new Date(); end.setHours(0, 0, 0, 0);
    // Kolommen zijn weken (maandag bovenaan); de laatste kolom is deze week.
    const start = new Date(end); start.setDate(start.getDate() - ((end.getDay() + 6) % 7) - 7 * (weeks - 1));
    const grid = el('div', { class: 'hq-heat', role: 'img' });
    let total = 0, active = 0, streak = 0;
    const key = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const v = act[key(d)] || 0; total += v; if (v) active++;
      const lvl = v === 0 ? 0 : v < 3 ? 1 : v < 8 ? 2 : v < 15 ? 3 : 4;
      grid.append(el('i', { class: 'l' + lvl, title: key(d) + ': ' + v + (v === 1 ? ' activiteit' : ' activiteiten') }));
    }
    for (let d = new Date(end); ; d.setDate(d.getDate() - 1)) { if (act[key(d)]) streak++; else if (key(d) !== key(end)) break; else continue; }
    grid.setAttribute('aria-label', 'Activiteit over de laatste ' + weeks + ' weken: ' + active + ' actieve dagen.');
    return el('div', {}, [grid, el('div', { class: 'hq-heat-legend' }, [el('span', { class: 'num', text: active + ' actieve dagen · reeks ' + streak + (streak === 1 ? ' dag' : ' dagen') }), el('span', { class: 'hq-heat-scale', 'aria-hidden': 'true' }, [el('span', { text: 'minder' }), ...[0, 1, 2, 3, 4].map((l) => el('i', { class: 'l' + l })), el('span', { text: 'meer' })])]),
      el('p', { class: 'found-note', text: 'Elk goed antwoord in de dojo telt, en elke machine in je oefenlog telt drie keer. Een kwartier per dag wint van een hele zaterdag per maand.' })]);
  }

  const TOOL_GROUPS = [
    ['Voorbereiding en verkenning', [['scope', 'target', 'Scope-checker'], ['dork', 'search', 'Dork-bouwer'], ['ctrecon', 'radar', 'Subdomeinen uit CT-logs'], ['mailauth', 'question', 'SPF, DMARC en DKIM'], ['nmapbuilder', 'radar', 'Nmap-commandobouwer'], ['nmapparse', 'chart', 'Nmap-uitvoer lezen'], ['subnet', 'paths', 'Subnet-calculator']]],
    ['Enumeratie', [['portref', 'book', 'Poortreferentie'], ['cheatsheet', 'hq', 'Commandospiekbrief'], ['headers', 'question', 'Security-headers'], ['url', 'link', 'URL-ontleder'], ['secretscan', 'lock', 'Geheimen-scanner']]],
    ['Web en API', [['httpraw', 'link', 'HTTP-verzoek omzetten'], ['jwt', 'lock', 'JWT-inspecteur'], ['cyberchef', 'tools', 'CyberChef'], ['multidecode', 'reset', 'Multi-decoder'], ['cspaudit', 'question', 'CSP-evaluator'], ['cookieaudit', 'lock', 'Cookie-audit'], ['respdiff', 'chart', 'Antwoorden vergelijken']]],
    ['Bestanden en forensie', [['exifview', 'search', 'Metadata (ExifTool-stijl)'], ['hexedit', 'tools', 'Hex-editor']]],
    ['Wachtwoorden en Active Directory', [['attackpath', 'paths', 'Aanvalspaden in AD'], ['pwaudit', 'chart', 'Wachtwoordaudit-analyse'], ['hashid', 'question', 'Hash-herkenner'], ['hashcrack', 'flag', 'Hash-kraker'], ['entropy', 'lock', 'Entropie en kraaktijd'], ['wordlist', 'note', 'Woordenlijst-generator']]],
    ['Rapportage', [['cvss', 'chart', 'CVSS-calculator'], ['findingwriter', 'note', 'Bevinding schrijven'], ['attckmap', 'chart', 'ATT&CK-heatmap'], ['vulnprio', 'flag', 'Kwetsbaarheden prioriteren']]],
  ];
  const HQ_TOOLS = TOOL_GROUPS.flatMap((g) => g[1]);
  const toolMeta = (type) => (A().toolbox().find((t) => t.type === type)) || { type, name: type, desc: '', cfg: {} };

  // ---- Dashboard -------------------------------------------------------
  function renderDash() {
    const root = $('#app'); root.innerHTML = '';
    const wrap = el('section', { class: 'roomview wrap hq' });
    const c = career();
    const eh = A().pathRooms('ethical-hacker');
    const ranges = A().rooms().filter((r) => r.path === 'offensief' || /^range-/.test(r.id) || r.path === 'ethical-hacker');
    const qDone = ranges.reduce((n, r) => n + A().roomAnsweredCount(r), 0);
    wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ']]));
    wrap.append(el('header', { class: 'hq-hero' }, [
      el('div', { class: 'hq-hero-main' }, [
        el('div', { class: 'stamp', text: ((hq().profile && hq().profile.company) || 'NineMinds') + ' · security operations' }),
        el('h1', {}, [CS.icon('hq', 26), el('span', { text: 'Hacker HQ' })]),
        el('p', { text: 'Je commandocentrum op weg naar een baan als ethical hacker. Hier zie je waar je staat, wat de volgende stap is, en heb je je gereedschap, je pentest-werkplek en je oefenlog bij elkaar. Alles blijft in je browser.' }),
      ]),
      el('div', { class: 'hq-rank' }, [
        el('div', { class: 'stamp', text: 'Dojo-rang' }),
        el('div', { class: 'r', text: c.rank[1] }),
        A().meterLine(c.p, c.p >= 1),
        el('div', { class: 'num', text: Math.round(c.p * 100) + '% van de carrièreroute' }),
        el('p', { text: c.rank[2] }),
        c.next ? el('a', { class: 'btn primary wide', href: '#/room/' + c.next.id }, [el('span', { text: 'Volgende: ' + c.next.title }), CS.icon('arrowRight', 18)]) : el('a', { class: 'btn primary wide', href: '#/hq/werkplek' }, [el('span', { text: 'Open je werkplek' }), CS.icon('arrowRight', 18)]),
      ]),
    ]));
    wrap.append(el('div', { class: 'stats hq-stats' }, [
      el('div', { class: 's' }, [el('div', { class: 'n', text: eh.filter(A().roomDone).length + '/' + eh.length }), el('div', { class: 'l', text: 'rooms in het pad Ethical hacker' })]),
      el('div', { class: 's' }, [el('div', { class: 'n', text: String(qDone) }), el('div', { class: 'l', text: 'offensieve vragen en vlaggen' })]),
      el('div', { class: 's' }, [el('div', { class: 'n', text: String(machinesDone()) }), el('div', { class: 'l', text: 'machines in je oefenlog' })]),
      el('div', { class: 's' }, [el('div', { class: 'n', text: String(hq().eng.reduce((n, e) => n + (e.findings || []).length, 0)) }), el('div', { class: 'l', text: 'bevindingen in je werkplek' })]),
    ]));
    const P = CS.hqPro;
    // De ops-console: je status, getypt door de machine.
    const brief = P ? P.briefing() : [];
    if (P) {
      const pr = P.profile(); const allF = hq().eng.flatMap((e) => e.findings || []);
      const crit = allF.filter((f) => (+f.cvss || 0) >= 7 && (f.status || 'Open') === 'Open').length;
      const dots = (k, n) => k + ' ' + '.'.repeat(Math.max(2, n - k.length)) + ' ';
      const screen = el('div', { class: 'hq-ops', role: 'log', 'aria-label': 'Status' });
      const host = (pr.company || 'NineMinds').toLowerCase().replace(/[^a-z0-9]+/g, '') + '-ops';
      P.fx.type(screen, [
        [{ t: (pr.consultant || 'operator').toLowerCase().split(' ')[0] + '@' + host, c: 'pr' }, { t: ' ~ $ ', c: 'dim' }, { t: 'status --vandaag' }],
        [{ t: '[ ok ] ', c: 'ok' }, { t: dots('rang', 22) }, { t: c.rank[1] + ' · ' + Math.round(c.p * 100) + '% carrièreroute' }],
        [{ t: c.next ? '[ >> ] ' : '[ ok ] ', c: c.next ? 'dim' : 'ok' }, { t: dots('volgende missie', 22) }, c.next ? { t: c.next.title, href: '#/room/' + c.next.id } : { t: 'route afgerond' }],
        [{ t: crit ? '[ !! ] ' : '[ ok ] ', c: crit ? 'bad' : 'ok' }, { t: dots('open bevindingen', 22) }, { t: allF.length + ' totaal' + (crit ? ' · ' + crit + ' kritiek of hoog open' : '') }],
        [{ t: '[ ok ] ', c: 'ok' }, { t: dots('oefenlog', 22) }, { t: machinesDone() + ' machines' }],
        [{ t: brief.length ? '[ >> ] ' : '[ ok ] ', c: 'dim' }, { t: dots('briefing', 22) }, { t: brief.length ? brief.length + ' acties, de eerste: ' + brief[0].title.toLowerCase() : 'niets dringends' }],
        [{ t: (pr.consultant || 'operator').toLowerCase().split(' ')[0] + '@' + host, c: 'pr' }, { t: ' ~ $ ', c: 'dim' }],
      ], 'dash');
      wrap.append(screen);
      wrap.querySelectorAll('.hq-stats .n, .hq-rank .num').forEach((n) => P.fx.countUp(n));
      // Briefing
      const bl = el('ol', { class: 'hq-brief' });
      brief.slice(0, 4).forEach((b, i) => bl.append(el('li', { class: b.prio >= 90 ? 'urgent' : '' }, [el('span', { class: 'no', text: String(i + 1).padStart(2, '0') }), el('div', {}, [el('h3', { text: b.title }), el('p', { text: b.text })]), el('a', { class: 'btn small' + (i === 0 ? ' primary' : ''), href: b.href }, [el('span', { text: b.label }), CS.icon('arrowRight', 14)])])));
      if (!brief.length) bl.append(el('li', {}, [el('span', { class: 'no', text: '—' }), el('div', {}, [el('h3', { text: 'Alles op orde' }), el('p', { text: 'Geen open acties. Kies een machine of een uitdaging.' })])]));
      wrap.append(section('Briefing van vandaag', 'Wat nu het meeste oplevert, op volgorde. Regels uit de praktijk van een pentester.', bl));
    }

    // Lesstof
    const list = el('ol', { class: 'pathlist' });
    eh.forEach((r, i) => list.append(el('li', {}, el('a', { class: 'pathrow' + (A().roomDone(r) ? ' done' : ''), href: '#/room/' + r.id }, [
      el('span', { class: 'no', text: String(i + 1).padStart(2, '0') }), el('span', { class: 'glyph' }, CS.icon('path-ethical-hacker', 20)),
      el('div', {}, [el('h3', { text: r.title }), el('p', { text: r.summary || '' })]),
      el('div', { class: 'prog' }, [A().meterLine(A().roomProgress(r), A().roomDone(r)), el('span', { class: 'num', text: A().fmtMinutes(r.minutes || 60) })]),
      el('span', { class: 'go' }, CS.icon('chevron', 18)),
    ]))));
    if (!eh.length) list.append(el('li', { class: 'found-note', text: 'De rooms van dit pad worden geladen.' }));
    wrap.append(section('Lesstof: het pad Ethical hacker', 'Negen rooms van carrière en wet tot een complete proefpentest. Daarnaast tellen de offensieve rooms en de oefenranges mee.', el('div', {}, [list,
      el('div', { class: 'hq-links' }, [el('a', { class: 'btn', href: '#/route/ethical-hacker' }, [CS.icon('target', 16), el('span', { text: 'De hele carrièreroute (27 rooms) met proefexamen' })]), el('a', { class: 'btn', href: '#/pad/offensief' }, [CS.icon('path-offensief', 16), el('span', { text: 'Offensief' })]), el('a', { class: 'btn', href: '#/pad/gamerooms' }, [CS.icon('path-gamerooms', 16), el('span', { text: 'Game rooms' })])])])));

    wrap.append(section('Skill-radar', 'Je voortgang per vakgebied, uit alle rooms die erbij horen.', radar()));
    wrap.append(section('Certificeringsroute', 'Vijf mijlpalen van basis tot specialist. De niveaus volgen de stof van bekende praktijkexamens; de dojo geeft zelf geen certificaat.', el('div', { class: 'hq-cols wide-left' }, [roadmap(), el('div', {}, [el('h3', { class: 'hq-h3', text: 'Jouw doel' }), goalBlock()])])));

    // Gereedschap
    const grid = el('div', {});
    TOOL_GROUPS.forEach(([gname, tools]) => {
      grid.append(el('h3', { class: 'hq-h3 hq-toolgroup', text: gname }));
      const g = el('div', { class: 'practice-grid hq-tools' });
      tools.forEach(([type, icon, name]) => { const m = toolMeta(type); g.append(el('a', { class: 'tile', href: '#/hq/tool/' + type }, [CS.icon(icon, 20), el('div', {}, [el('h3', { text: name }), el('p', { text: m.desc })])])); });
      grid.append(g);
    });
    wrap.append(section('Gereedschap', HQ_TOOLS.length + ' tools op volgorde van een opdracht. Alles draait in je browser; er gaat niets het netwerk op.', grid));
    if (CS.hqArsenaal) wrap.append(el('div', { class: 'hq-card hq-span hq-ars-card' }, [
      el('div', {}, [el('div', { class: 'stamp', text: 'Arsenaal · ' + CS.hqArsenaal.count() + ' echte tools' }), el('h3', { text: 'De tools van het vak, met hoe je ze gebruikt' }),
        el('p', { text: 'ExifTool, hexedit en ImHex, nmap, Burp, Wireshark, Ghidra, hashcat en meer: waarvoor, installeren, de belangrijkste commando\'s, valkuilen en waar je oefent. Plus stappenplannen en je eigen kit.' })]),
      el('a', { class: 'btn primary', href: '#/hq/arsenaal' }, [CS.icon('tools', 16), el('span', { text: 'Naar het arsenaal' })])]));

    // Werkplek en oefenlog
    const engs = hq().eng;
    const wp = el('div', { class: 'hq-cols' }, [
      el('div', { class: 'hq-card' }, [el('div', { class: 'stamp', text: 'Pentest-werkplek' }), el('h3', { text: engs.length ? engs.length + (engs.length === 1 ? ' opdracht' : ' opdrachten') : 'Nog geen opdracht' }),
        el('p', { text: 'Scope, hosts, bevindingen met CVSS en een checklist per fase. Exporteer met één klik een rapport in Markdown.' }),
        engs.slice(-3).reverse().map((e) => el('a', { class: 'hq-mini', href: '#/hq/werkplek/' + e.id }, [el('span', { text: e.name }), el('span', { class: 'num', text: (e.findings || []).length + ' bev.' })])),
        el('a', { class: 'btn', href: '#/hq/werkplek' }, [el('span', { text: 'Naar de werkplek' }), CS.icon('arrowRight', 16)])].flat()),
      el('div', { class: 'hq-card' }, [el('div', { class: 'stamp', text: 'Oefenlog' }), el('h3', { text: machinesDone() + ' machines gedaan' }),
        el('p', { text: 'Houd bij welke machines je op Hack The Box, TryHackMe of Proving Grounds deed, met je eigen lessen. Werkgevers vragen ernaar.' }),
        hq().log.slice(-3).reverse().map((x) => el('div', { class: 'hq-mini' }, [el('span', { text: x.name + ' · ' + x.platform }), el('span', { class: 'num', text: x.date || '' })])),
        el('a', { class: 'btn', href: '#/hq/oefenlog' }, [el('span', { text: 'Naar het oefenlog' }), CS.icon('arrowRight', 16)])].flat()),
    ]);
    if (CS.hqMentor) {
      const on = CS.hqMentor.ready();
      wp.append(el('div', { class: 'hq-card hq-span hq-mentor-card' }, [
        el('div', {}, [el('div', { class: 'stamp', text: 'AI-mentor · ' + (on ? 'verbonden' : 'optioneel, niet ingesteld') }), el('h3', { text: 'Een reviewer, docent en coach naast je' }),
          el('p', { text: 'Laat Claude je bevindingen beoordelen, je managementsamenvatting schrijven, een hint geven zonder het antwoord te verklappen, of een writeup maken van je aantekeningen.' })]),
        el('a', { class: 'btn' + (on ? '' : ' ghost'), href: '#/hq/mentor' }, [CS.icon('mentor', 16), el('span', { text: on ? 'Naar de mentor' : 'Mentor instellen' })]),
      ]));
    }
    const lastE = engs[engs.length - 1];
    if (lastE && CS.hqPro && (lastE.hosts || []).length) wp.append(el('div', { class: 'hq-screen hq-span' }, [el('div', { class: 'stamp', text: 'Netwerkkaart · ' + lastE.name }), CS.hqPro.netmap(lastE)]));
    wrap.append(section('Werkplek en oefenlog', 'Werk als een professional: notities, bewijs en een rapport op naam van ' + ((hq().profile && hq().profile.company) || 'NineMinds') + '.', el('div', {}, [wp, el('div', { class: 'hq-links' }, [el('a', { class: 'btn', href: '#/hq/bedrijf' }, [CS.icon('user', 16), el('span', { text: 'Bedrijfsprofiel' })])])])));
    wrap.append(section('Activiteit', 'De laatste twintig weken.', heatmap()));

    const RES = [
      ['PortSwigger Web Security Academy', 'https://portswigger.net/web-security', 'Gratis, de beste plek om webkwetsbaarheden te leren.'],
      ['Hack The Box', 'https://www.hackthebox.com/', 'Machines en Academy; legale doelen.'],
      ['TryHackMe', 'https://tryhackme.com/', 'Begeleide rooms, goed na de dojo.'],
      ['OWASP Web Security Testing Guide', 'https://owasp.org/www-project-web-security-testing-guide/', 'De methodiek voor webtests.'],
      ['HackTricks', 'https://book.hacktricks.wiki/', 'Naslag per dienst en techniek.'],
      ['GTFOBins', 'https://gtfobins.github.io/', 'Hoe Unix-programma\'s rechten kunnen lekken.'],
      ['LOLBAS', 'https://lolbas-project.github.io/', 'Hetzelfde voor Windows.'],
      ['MITRE ATT&CK', 'https://attack.mitre.org/', 'De taal om technieken te benoemen.'],
      ['NCSC: Coordinated Vulnerability Disclosure', 'https://www.ncsc.nl/contact/kwetsbaarheid-melden', 'Hoe je in Nederland een kwetsbaarheid meldt.'],
      ['DIVD', 'https://www.divd.nl/', 'Nederlandse vrijwilligers die kwetsbaarheden melden; leerzaam om te volgen.'],
    ];
    wrap.append(section('Kennisbank', 'Bronnen die pentesters dagelijks openen.', el('ul', { class: 'hq-res' }, RES.map(([t, u, d]) => el('li', {}, [el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: t }), el('span', { text: d })])))));
    wrap.append(el('div', { class: 'callout warn hq-ethics' }, [el('p', {}, [el('strong', { text: 'De regel boven alles. ' }), el('span', { text: 'Hack alleen je eigen lab, een oefenplatform, of een systeem waarvoor je een schriftelijke opdracht met scope hebt. Toegang zonder toestemming is computervredebreuk (art. 138ab Sr), ook als je het goed bedoelt. Vind je per ongeluk iets: stop, bewaar niets, en meld het via het CVD-beleid van de organisatie.' })])]));
    root.append(wrap);
    A().renderFooter(root);
    window.scrollTo(0, 0);
    if (CS.hqPro) CS.hqPro.fx.reveal(wrap);
  }

  // ---- Losse tool ------------------------------------------------------
  function renderTool(type) {
    const root = $('#app'); root.innerHTML = '';
    const wrap = el('section', { class: 'roomview wrap hq' });
    const m = toolMeta(type); const def = HQ_TOOLS.find((t) => t[0] === type);
    wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ', '#/hq'], [def ? def[2] : m.name]]), A().pageHead(def ? def[1] : 'tools', def ? def[2] : m.name, m.desc));
    const nav = el('div', { class: 'chip-row' });
    HQ_TOOLS.forEach(([t, , n]) => nav.append(el('a', { class: 'chip' + (t === type ? ' on' : ''), href: '#/hq/tool/' + t, text: n })));
    wrap.append(nav);
    const box = el('div', {});
    const fn = CS.labs[type];
    if (fn) { try { fn(box, m.cfg || {}, {}); } catch (e) { box.append(el('div', { class: 'callout danger', text: 'Tool kon niet laden: ' + e.message })); } }
    else box.append(el('div', { class: 'callout warn', text: 'Onbekende tool: ' + type }));
    wrap.append(box, el('p', {}, el('a', { class: 'btn', href: '#/hq' }, [CS.icon('arrowLeft', 16), el('span', { text: 'Terug naar Hacker HQ' })])));
    root.append(wrap); A().renderFooter(root); window.scrollTo(0, 0);
  }

  // ---- Pentest-werkplek -------------------------------------------------
  const PHASES = [
    ['Voorbereiding', ['Schriftelijke opdracht en vrijwaring getekend', 'Scope en uitsluitingen vastgelegd (en in de scope-checker gezet)', 'Testvenster en contactpersoon voor noodgevallen afgesproken', 'Jouw bron-IP doorgegeven aan de opdrachtgever']],
    ['Verkenning', ['Passieve OSINT: dorks, certificaatlogboeken, vacatures', 'Host discovery op elk subnet in scope', 'Volledige TCP-poortscan (-p-) per host', 'UDP top 20 per host']],
    ['Enumeratie', ['Elke open dienst bekeken (versie, anonieme toegang, standaardwachtwoorden)', 'Webapps: technologie, mappen, vhosts, API-documentatie', 'SMB, LDAP en SNMP waar ze openstaan', 'Versies opgezocht op bekende kwetsbaarheden']],
    ['Toegang', ['Kwetsbaarheid bevestigd met een onschuldig bewijs', 'Screenshot en tijdstempel van elk bewijs', 'Niet meer data bekeken dan nodig voor het bewijs']],
    ['Rechten en beweging', ['Lokale enumeratie (sudo -l, SUID, diensten, taken)', 'Wachtwoordhergebruik getest binnen scope', 'Nieuwe netwerksegmenten alleen als ze in scope staan']],
    ['Afronding', ['Alle accounts, bestanden en tools die je plaatste verwijderd', 'Elke bevinding gewogen met CVSS', 'Rapport met managementsamenvatting geschreven', 'Hertest afgesproken']],
  ];
  const SEV = (s) => s >= 9 ? 'Kritiek' : s >= 7 ? 'Hoog' : s >= 4 ? 'Middel' : s > 0 ? 'Laag' : 'Info';
  function renderWerkplek(id) {
    const root = $('#app'); root.innerHTML = '';
    const wrap = el('section', { class: 'roomview wrap hq' });
    const h = hq();
    if (!id) {
      wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ', '#/hq'], ['Werkplek']]), A().pageHead('note', 'Pentest-werkplek', 'Eén plek per opdracht: scope, hosts, bevindingen en je checklist, en aan het eind een rapport in Markdown. Gebruik het voor je lab, een oefenplatform of je proefpentest.'));
      wrap.append(el('div', { class: 'callout warn' }, [el('p', { text: 'Alles staat alleen in deze browser (en in je back-up). Zet er geen echte klantgegevens, wachtwoorden of persoonsgegevens in: voor echte opdrachten hoort dit in de versleutelde omgeving van je werkgever.' })]));
      const form = el('div', { class: 'hq-fields' });
      const name = el('input', { type: 'text', placeholder: 'bijv. HTB – Lame, of Proefpentest Glazen Huis', 'aria-label': 'Naam van de opdracht' });
      const client = el('input', { type: 'text', placeholder: 'Opdrachtgever of platform', 'aria-label': 'Opdrachtgever' });
      form.append(el('div', {}, [el('label', { text: 'Naam' }), name]), el('div', {}, [el('label', { text: 'Opdrachtgever' }), client]));
      const add = el('button', { class: 'btn primary', onclick: () => {
        const e = { id: uid(), name: name.value.trim() || 'Nieuwe opdracht', client: client.value.trim(), start: today(), scope: [], hosts: [], findings: [], checks: {}, notes: '' };
        h.eng.push(e); save(); A().go('#/hq/werkplek/' + e.id);
      } }, [CS.icon('plus', 16), el('span', { text: 'Nieuwe opdracht' })]);
      wrap.append(form, add);
      const ul = el('ol', { class: 'pathlist', style: 'margin-top:24px' });
      h.eng.slice().reverse().forEach((e) => {
        const done = PHASES.reduce((n, [, items]) => n + items.filter((_, i) => e.checks[i + '@' + items[0]]).length, 0), tot = PHASES.reduce((n, p) => n + p[1].length, 0);
        ul.append(el('li', {}, el('a', { class: 'pathrow', href: '#/hq/werkplek/' + e.id }, [el('span', { class: 'no', text: e.start || '' }), el('span', { class: 'glyph' }, CS.icon('note', 20)), el('div', {}, [el('h3', { text: e.name }), el('p', { text: (e.client || 'zonder opdrachtgever') + ' · ' + e.hosts.length + ' hosts · ' + e.findings.length + ' bevindingen' })]), el('div', { class: 'prog' }, [A().meterLine(done / tot, false), el('span', { class: 'num', text: done + '/' + tot + ' stappen' })]), el('span', { class: 'go' }, CS.icon('chevron', 18))])));
      });
      wrap.append(ul);
      root.append(wrap); A().renderFooter(root); window.scrollTo(0, 0);
      return;
    }
    const e = h.eng.find((x) => x.id === id);
    if (!e) { A().go('#/hq/werkplek'); return; }
    wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ', '#/hq'], ['Werkplek', '#/hq/werkplek'], [e.name]]));
    const title = el('input', { type: 'text', class: 'hq-title-in', value: e.name, 'aria-label': 'Naam van de opdracht' });
    title.addEventListener('change', () => { e.name = title.value.trim() || e.name; save(); });
    wrap.append(el('header', { class: 'page-head' }, [el('div', { class: 'stamp', text: 'Opdracht · gestart ' + (e.start || '') }), title]));

    // Scope
    const scopeTa = el('textarea', { rows: '5', spellcheck: 'false', 'aria-label': 'Scope', placeholder: '10.10.40.0/24\n!10.10.40.1\nportal.voorbeeld.nm.lab' }); scopeTa.value = (e.scope || []).join('\n');
    const testIn = el('input', { type: 'text', placeholder: 'Mag ik dit testen? Typ een IP of host', 'aria-label': 'Snelle scopecontrole' });
    const testOut = el('div', { class: 'found-note' });
    const runTest = () => { const t = testIn.value.trim(); testOut.innerHTML = ''; if (!t) return; const r = CS.hackerData.checkScope(e.scope, t); testOut.append(el('span', { class: 'hq-verdict ' + (r.ok ? 'ok' : 'no') }, [CS.icon(r.ok ? 'check' : 'cross', 15), el('span', { text: (r.ok ? 'In scope. ' : 'Buiten scope. ') + r.why })])); };
    scopeTa.addEventListener('input', () => { e.scope = scopeTa.value.split('\n').map((x) => x.trim()).filter(Boolean); save(); runTest(); });
    testIn.addEventListener('input', runTest);
    const fld = (k, l, type, opts) => {
      const n = type === 'select' ? el('select', { 'aria-label': l }, opts.map(([v, t]) => el('option', { value: v, text: t, selected: e[k] === v }))) : el('input', { type: type || 'text', value: e[k] || '', 'aria-label': l });
      n.addEventListener('change', () => { e[k] = n.value.trim(); save(); });
      return el('div', {}, [el('label', { text: l }), n]);
    };
    wrap.append(section('Opdracht', 'Wat in de opdrachtbevestiging komt.', el('div', { class: 'hq-fields' }, [
      fld('client', 'Opdrachtgever'), fld('type', 'Soort test', 'select', [['', 'Kies…'], ['black', 'Black box'], ['grey', 'Grey box'], ['white', 'White box']]),
      fld('from', 'Testvenster vanaf', 'date'), fld('to', 'Testvenster tot en met', 'date'), fld('srcip', 'Jouw bron-IP'), fld('contact', 'Contact opdrachtgever'), fld('emergency', 'Nummer bij een incident'),
    ])));
    wrap.append(section('Scope', 'Wat mag, en wat uitdrukkelijk niet.', el('div', { class: 'hq-cols' }, [el('div', {}, [scopeTa]), el('div', {}, [testIn, testOut])])));

    // Hosts
    const hostBox = el('div', {});
    function drawHosts() {
      hostBox.innerHTML = '';
      const tb = el('tbody');
      e.hosts.forEach((ho, i) => {
        const cell = (k, ph) => { const inp = el('input', { type: 'text', value: ho[k] || '', placeholder: ph, 'aria-label': k, spellcheck: 'false' }); inp.addEventListener('change', () => { ho[k] = inp.value.trim(); save(); }); return el('td', {}, inp); };
        tb.append(el('tr', {}, [cell('ip', '10.10.40.12'), cell('name', 'web01'), cell('os', 'Ubuntu 22.04'), cell('ports', '22, 80, 445'), cell('notes', 'Tomcat op 8080, login admin?'),
          el('td', {}, el('button', { class: 'btn small ghost', 'aria-label': 'Host verwijderen', onclick: () => { e.hosts.splice(i, 1); save(); drawHosts(); } }, CS.icon('trash', 16)))]));
      });
      hostBox.append(el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table hq-edit' }, [el('thead', {}, el('tr', {}, ['IP', 'Naam', 'Besturingssysteem', 'Open poorten', 'Notities', ''].map((t) => el('th', { text: t })))), tb])),
        el('button', { class: 'btn small', onclick: () => { e.hosts.push({}); save(); drawHosts(); } }, [CS.icon('plus', 16), el('span', { text: 'Host toevoegen' })]));
    }
    drawHosts();
    wrap.append(section('Hosts', 'Wat je vond, per machine. Of importeer een scan met Nmap-uitvoer lezen.', el('div', {}, [hostBox, el('a', { class: 'btn small', href: '#/hq/tool/nmapparse', style: 'margin-top:8px' }, [CS.icon('download', 16), el('span', { text: 'Nmap-scan importeren' })])])));
    if (CS.hqPro) {
      const mapBox = el('div', {});
      const drawMap = () => { mapBox.innerHTML = ''; mapBox.append(el('div', { class: 'hq-screen' }, CS.hqPro.netmap(e)), el('h3', { class: 'hq-h3', style: 'margin-top:22px', text: 'Risico per host' }), CS.hqPro.riskGrid(e)); };
      drawMap();
      wrap.append(section('Netwerkkaart en risico', 'Je hosts en hun ernstigste bevinding, live.', el('div', {}, [mapBox, el('button', { class: 'btn small', style: 'margin-top:10px', onclick: drawMap }, [CS.icon('reset', 14), el('span', { text: 'Ververs' })])])));
    }

    // Bevindingen
    const fBox = el('div', {});
    function drawFindings() {
      fBox.innerHTML = '';
      const counts = {}; e.findings.forEach((f) => { const s = SEV(+f.cvss || 0); counts[s] = (counts[s] || 0) + 1; });
      fBox.append(CS.hqPro && e.findings.length ? CS.hqPro.sevBar(e.findings) : el('div', { class: 'stat-row', style: 'margin-top:0' }, ['Kritiek', 'Hoog', 'Middel', 'Laag', 'Info'].map((s) => A().stat(String(counts[s] || 0), s))));
      e.findings.slice().sort((a, b) => (+b.cvss || 0) - (+a.cvss || 0)).forEach((f) => {
        const card = el('div', { class: 'hq-finding' });
        const inp = (k, ph, area) => { const n = el(area ? 'textarea' : 'input', area ? { rows: '3', placeholder: ph, 'aria-label': ph } : { type: 'text', placeholder: ph, 'aria-label': ph, value: f[k] || '' }); if (area) n.value = f[k] || ''; n.addEventListener('change', () => { f[k] = n.value; save(); if (k === 'cvss') drawFindings(); }); return n; };
        const sev = SEV(+f.cvss || 0);
        const status = el('select', { 'aria-label': 'Status' }, ['Open', 'Gemeld', 'Opgelost', 'Geaccepteerd risico'].map((s) => el('option', { value: s, text: s, selected: f.status === s })));
        status.addEventListener('change', () => { f.status = status.value; save(); });
        card.append(el('div', { class: 'hq-finding-head' }, [el('span', { class: 'hq-sev', text: sev }), inp('title', 'Titel, bijv. SQL-injectie in zoekfunctie'), CS.hqMentor && CS.hqMentor.ready() ? el('a', { class: 'btn small ghost', href: '#/hq/mentor/bevinding/' + e.id + '/' + f.id, title: 'Laat de AI-mentor deze bevinding beoordelen', 'aria-label': 'Mentor laten meelezen' }, CS.icon('mentor', 16)) : null, el('button', { class: 'btn small ghost', 'aria-label': 'Bevinding verwijderen', onclick: () => { if (confirm('Deze bevinding verwijderen?')) { e.findings.splice(e.findings.indexOf(f), 1); save(); drawFindings(); } } }, CS.icon('trash', 16))]),
          el('div', { class: 'hq-fields' }, [el('div', {}, [el('label', { text: 'CVSS-score (0–10)' }), inp('cvss', '7.5')]), el('div', {}, [el('label', { text: 'CVSS-vector (optioneel)' }), inp('vector', 'CVSS:3.1/AV:N/AC:L/…')]), el('div', {}, [el('label', { text: 'Host' }), inp('host', '10.10.40.12')]), el('div', {}, [el('label', { text: 'Status' }), status])]),
          el('label', { text: 'Beschrijving en reproductie' }), inp('desc', 'Wat, waar, en de stappen om het te reproduceren', true),
          el('label', { text: 'Impact' }), inp('impact', 'Wat kan een aanvaller hiermee?', true),
          el('label', { text: 'Advies' }), inp('fix', 'Wat moet de beheerder doen?', true));
        fBox.append(card);
      });
      fBox.append(el('div', { class: 'hq-links' }, [el('button', { class: 'btn small', onclick: () => { e.findings.push({ id: uid(), status: 'Open' }); save(); drawFindings(); } }, [CS.icon('plus', 16), el('span', { text: 'Bevinding toevoegen' })]), el('a', { class: 'btn small', href: '#/hq/tool/cvss' }, [CS.icon('chart', 16), el('span', { text: 'CVSS-calculator' })])]));
    }
    drawFindings();
    wrap.append(section('Bevindingen', 'Gesorteerd op ernst. De score komt uit de CVSS-calculator.', fBox));

    // Checklist
    const cl = el('div', { class: 'hq-phases' });
    PHASES.forEach(([ph, items]) => {
      const col = el('div', { class: 'hq-phase' }, [el('h3', { class: 'hq-h3', text: ph })]);
      items.forEach((it, i) => {
        const k = i + '@' + items[0];
        const cb = el('input', { type: 'checkbox', checked: !!e.checks[k] }); cb.addEventListener('change', () => { e.checks[k] = cb.checked; save(); });
        col.append(el('label', { class: 'hq-check' }, [cb, el('span', { text: it })]));
      });
      cl.append(col);
    });
    wrap.append(section('Methodiek', 'Een checklist per fase, zoals in een echte opdracht.', cl));

    // Notities
    const notes = el('textarea', { rows: '8', 'aria-label': 'Notities', placeholder: 'Vrije notities: tijdlijn, ideeën, rabbit holes die je liet liggen…' }); notes.value = e.notes || '';
    notes.addEventListener('change', () => { e.notes = notes.value; save(); });
    wrap.append(section('Notities', null, notes));

    // Rapport
    const md = () => report(e);
    const pre = el('pre', { class: 'lab-out hq-report' });
    const dl = el('button', { class: 'btn primary', onclick: () => { const blob = new Blob([md()], { type: 'text/markdown' }); const a = el('a', { href: URL.createObjectURL(blob), download: 'rapport-' + e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.md' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); } }, [CS.icon('download', 16), el('span', { text: 'Download rapport (.md)' })]);
    const cp = el('button', { class: 'btn' }, [CS.icon('copy', 16), el('span', { text: 'Kopieer' })]); cp.addEventListener('click', () => CS.copyText(md(), cp.lastChild));
    const show = el('button', { class: 'btn', text: 'Voorbeeld tonen', onclick: () => { pre.textContent = md(); pre.style.display = 'block'; } });
    pre.style.display = 'none';
    const pro = el('div', { class: 'hq-links' }, [el('a', { class: 'btn primary', href: '#/hq/rapport/' + e.id }, [CS.icon('seal', 16), el('span', { text: 'Rapport in huisstijl (pdf)' })]), CS.hqStatus ? el('a', { class: 'btn', href: '#/hq/status/' + e.id }, [CS.icon('lock', 16), el('span', { text: 'Beveiligingsstatus per laag' })]) : null, el('a', { class: 'btn', href: '#/hq/roe/' + e.id }, [CS.icon('note', 16), el('span', { text: 'Opdrachtbevestiging' })])]);
    dl.classList.remove('primary');
    wrap.append(section('Rapport', 'Een rapport op naam van ' + ((hq().profile && hq().profile.company) || 'NineMinds') + ' met voorblad, risico-overzicht en netwerkkaart, of de ruwe versie in Markdown.', el('div', {}, [pro, el('div', { class: 'hq-links' }, [dl, cp, show]), pre])));
    wrap.append(el('div', { class: 'hq-links', style: 'margin-top:40px' }, [el('a', { class: 'btn', href: '#/hq/werkplek' }, [CS.icon('arrowLeft', 16), el('span', { text: 'Alle opdrachten' })]),
      el('button', { class: 'btn ghost', onclick: () => { if (confirm('Opdracht "' + e.name + '" helemaal verwijderen?')) { h.eng.splice(h.eng.indexOf(e), 1); save(); A().go('#/hq/werkplek'); } } }, [CS.icon('trash', 16), el('span', { text: 'Opdracht verwijderen' })])]));
    root.append(wrap); A().renderFooter(root); window.scrollTo(0, 0);
  }
  function report(e) {
    const fs = e.findings.slice().sort((a, b) => (+b.cvss || 0) - (+a.cvss || 0));
    const c = {}; fs.forEach((f) => { const s = SEV(+f.cvss || 0); c[s] = (c[s] || 0) + 1; });
    const worst = fs[0];
    const L = [];
    L.push('# Pentestrapport: ' + e.name, '', '| | |', '|---|---|', '| Opdrachtgever | ' + (e.client || '—') + ' |', '| Gestart | ' + (e.start || '—') + ' |', '| Rapportdatum | ' + today() + ' |', '| Hosts onderzocht | ' + e.hosts.length + ' |', '');
    L.push('## Managementsamenvatting', '');
    if (e.mgmt) L.push(String(e.mgmt).trim(), '');
    else if (!fs.length) L.push('Er zijn geen bevindingen vastgelegd.', '');
    else {
      L.push('Tijdens de test zijn ' + fs.length + ' bevindingen gedaan: ' + ['Kritiek', 'Hoog', 'Middel', 'Laag', 'Info'].filter((s) => c[s]).map((s) => c[s] + ' ' + s.toLowerCase()).join(', ') + '.' +
        (worst ? ' De ernstigste is "' + (worst.title || 'zonder titel') + '" (CVSS ' + (worst.cvss || '?') + ', ' + SEV(+worst.cvss || 0).toLowerCase() + ').' : ''), '');
      L.push('Advies: los eerst alle bevindingen met ernst kritiek en hoog op en laat daarna een hertest doen.', '');
    }
    L.push('## Scope', '', '```', ...(e.scope.length ? e.scope : ['(niet vastgelegd)']), '```', '');
    if (e.hosts.length) { L.push('## Hosts', '', '| IP | Naam | OS | Open poorten | Notities |', '|---|---|---|---|---|'); e.hosts.forEach((h) => L.push('| ' + [h.ip, h.name, h.os, h.ports, h.notes].map((x) => (x || '').replace(/\|/g, '\\|')).join(' | ') + ' |')); L.push(''); }
    L.push('## Bevindingen', '');
    if (fs.length) { L.push('| # | Titel | Ernst | CVSS | Host | Status |', '|---|---|---|---|---|---|'); fs.forEach((f, i) => L.push('| ' + (i + 1) + ' | ' + (f.title || '—') + ' | ' + SEV(+f.cvss || 0) + ' | ' + (f.cvss || '—') + ' | ' + (f.host || '—') + ' | ' + (f.status || 'Open') + ' |')); L.push(''); }
    fs.forEach((f, i) => {
      L.push('### ' + (i + 1) + '. ' + (f.title || 'Bevinding zonder titel'), '', '- **Ernst:** ' + SEV(+f.cvss || 0) + ' (CVSS ' + (f.cvss || '?') + ')' + (f.vector ? ' `' + f.vector + '`' : ''), '- **Host:** ' + (f.host || '—'), '- **Status:** ' + (f.status || 'Open'), '');
      L.push('**Beschrijving en reproductie**', '', f.desc || '_nog in te vullen_', '', '**Impact**', '', f.impact || '_nog in te vullen_', '', '**Advies**', '', f.fix || '_nog in te vullen_', '');
    });
    L.push('## Uitgevoerde stappen', '');
    PHASES.forEach(([ph, items]) => { L.push('**' + ph + '**', ''); items.forEach((it, i) => L.push('- [' + (e.checks[i + '@' + items[0]] ? 'x' : ' ') + '] ' + it)); L.push(''); });
    L.push('---', '_Opgesteld in Hacker HQ (Cyber Dojo). Getest binnen de afgesproken scope en met schriftelijke toestemming._', '');
    return L.join('\n');
  }
  CS.hqReport = report;

  // ---- Oefenlog --------------------------------------------------------
  function renderLog() {
    const root = $('#app'); root.innerHTML = '';
    const wrap = el('section', { class: 'roomview wrap hq' });
    const h = hq();
    wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ', '#/hq'], ['Oefenlog']]), A().pageHead('flag', 'Oefenlog', 'Elke machine die je op een oefenplatform doet, met wat je ervan leerde. Twintig machines horen bij de mijlpaal OSCP-niveau, vijftig bij specialist. Werkgevers vragen in een gesprek graag: "Welke box vond je het lastigst, en waarom?"'));
    const f = { date: el('input', { type: 'date', value: today(), 'aria-label': 'Datum' }), platform: el('select', { 'aria-label': 'Platform' }, ['Hack The Box', 'TryHackMe', 'Proving Grounds', 'VulnHub', 'PortSwigger Academy', 'OverTheWire', 'Eigen lab', 'Anders'].map((p) => el('option', { value: p, text: p }))),
      name: el('input', { type: 'text', placeholder: 'Naam van de machine of lab', 'aria-label': 'Naam' }), diff: el('select', { 'aria-label': 'Moeilijkheid' }, ['Makkelijk', 'Gemiddeld', 'Moeilijk', 'Zeer moeilijk'].map((p) => el('option', { value: p, text: p }))),
      os: el('select', { 'aria-label': 'Besturingssysteem' }, ['Linux', 'Windows', 'Active Directory', 'Web', 'Anders'].map((p) => el('option', { value: p, text: p }))), notes: el('input', { type: 'text', placeholder: 'De les in één zin, bijv. "eerst alle poorten scannen"', 'aria-label': 'Les' }) };
    wrap.append(el('div', { class: 'hq-fields hq-logform' }, [['Datum', f.date], ['Platform', f.platform], ['Machine', f.name], ['Moeilijkheid', f.diff], ['Soort', f.os], ['Les', f.notes]].map(([l, n]) => el('div', {}, [el('label', { text: l }), n]))),
      el('button', { class: 'btn primary', onclick: () => { if (!f.name.value.trim()) { f.name.focus(); return; } h.log.push({ id: uid(), date: f.date.value, platform: f.platform.value, name: f.name.value.trim(), diff: f.diff.value, os: f.os.value, notes: f.notes.value.trim(), done: true }); save(); renderLog(); CS.toast('Machine gelogd', f.name.value.trim()); } }, [CS.icon('plus', 16), el('span', { text: 'Toevoegen' })]));
    const by = {}; h.log.forEach((x) => { by[x.os] = (by[x.os] || 0) + 1; });
    wrap.append(el('div', { class: 'stat-row' }, [A().stat(String(h.log.length), 'machines'), ...['Linux', 'Windows', 'Active Directory', 'Web'].map((k) => A().stat(String(by[k] || 0), k))]));
    if (h.log.length) {
      const tb = el('tbody');
      h.log.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).forEach((x) => tb.append(el('tr', {}, [el('td', { class: 'num', text: x.date || '' }), el('td', { text: x.platform }), el('td', {}, el('strong', { text: x.name })), el('td', { text: x.diff }), el('td', { text: x.os || '' }), el('td', { text: x.notes || '' }),
        el('td', { class: 'hq-rowacts' }, [CS.hqMentor && CS.hqMentor.ready() ? el('a', { class: 'btn small ghost', href: '#/hq/mentor/writeup/' + x.id, title: x.writeup ? 'Writeup bekijken of opnieuw maken' : 'Writeup laten maken door de AI-mentor', 'aria-label': 'Writeup' }, CS.icon(x.writeup ? 'check' : 'mentor', 16)) : null, el('button', { class: 'btn small ghost', 'aria-label': 'Verwijderen', onclick: () => { h.log.splice(h.log.indexOf(x), 1); save(); renderLog(); } }, CS.icon('trash', 16))])])));
      wrap.append(el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, ['Datum', 'Platform', 'Machine', 'Niveau', 'Soort', 'Les', ''].map((t) => el('th', { text: t })))), tb])));
    } else wrap.append(el('p', { class: 'found-note', text: 'Nog niets gelogd. Begin met een makkelijke Linux-machine en schrijf na afloop je les op.' }));
    wrap.append(el('p', {}, el('a', { class: 'btn', href: '#/hq' }, [CS.icon('arrowLeft', 16), el('span', { text: 'Terug naar Hacker HQ' })])));
    root.append(wrap); A().renderFooter(root); window.scrollTo(0, 0);
  }

  CS.renderHQ = function (h) {
    const m = h.match(/^#\/hq\/(werkplek|oefenlog|tool|bedrijf|rapport|roe|mentor|status|arsenaal)(?:\/(.+))?$/);
    const P = CS.hqPro;
    if (!m) renderDash();
    else if (m[1] === 'mentor' && CS.hqMentor) CS.hqMentor.render(h);
    else if (m[1] === 'arsenaal' && CS.hqArsenaal) CS.hqArsenaal.render(m[2] ? decodeURIComponent(m[2]) : '');
    else if (m[1] === 'status' && CS.hqStatus) CS.hqStatus.render(m[2] ? decodeURIComponent(m[2]) : '');
    else if (m[1] === 'bedrijf' && P) P.renderProfile();
    else if (m[1] === 'rapport' && P) P.renderReport(decodeURIComponent(m[2] || ''));
    else if (m[1] === 'roe' && P) P.renderRoE(decodeURIComponent(m[2] || ''));
    else if (m[1] === 'werkplek') renderWerkplek(m[2] ? decodeURIComponent(m[2]) : null);
    else if (m[1] === 'oefenlog') renderLog();
    else renderTool(decodeURIComponent(m[2] || 'nmapbuilder'));
  };
  CS.hq = { career, DOMAINS, MILESTONES, PHASES, SEV };
})();
