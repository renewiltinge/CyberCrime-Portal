/* ======================================================================
   NineMinds Cyber Dojo — Hacker HQ, professionele laag
   - Beweging die iets zegt: een ops-console die je status typt, tellers,
     een netwerkkaart met scanverkeer (stil bij "minder beweging").
   - Vier geavanceerde labs: nmapparse, attackpath, pwaudit, httpraw.
   - NineMinds als afzender: bedrijfsprofiel, rapport in huisstijl (afdrukken
     als pdf), opdrachtbevestiging met vrijwaring.
   - De briefing: regels uit de praktijk die zeggen wat vandaag het beste is.
   Zie docs/adr/0006-hq-als-werkplek-van-nineminds.md.
   ====================================================================== */
(function () {
  'use strict';
  const CS = window.CS;
  const { el, esc, $ } = CS.util;
  const A = () => CS.api;
  const reduce = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const hq = () => { const s = A().store(); s.hq = s.hq || {}; s.hq.eng = s.hq.eng || []; s.hq.log = s.hq.log || []; return s.hq; };
  const SEV = (s) => s >= 9 ? 'Kritiek' : s >= 7 ? 'Hoog' : s >= 4 ? 'Middel' : s > 0 ? 'Laag' : 'Info';
  const SEVS = ['Kritiek', 'Hoog', 'Middel', 'Laag', 'Info'];
  const svgEl = (tag, attrs) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  function shell(title, bodyNode) {
    const box = el('div', { class: 'lab' });
    box.append(el('div', { class: 'lab-head' }, el('span', { class: 'title', html: title })), el('div', { class: 'lab-body' }, bodyNode));
    return box;
  }
  function download(name, text, type) {
    const blob = new Blob([text], { type: type || 'text/plain' });
    const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // =====================================================================
  //  Beweging
  // =====================================================================
  const fx = {};
  /** Telt alle gehele getallen in een element op van 0 naar hun waarde. */
  fx.countUp = function (node, ms) {
    const txt = node.textContent; if (!/\d/.test(txt) || reduce()) return;
    const parts = txt.split(/(\d+)/); const nums = parts.map((p) => (/^\d+$/.test(p) ? +p : null));
    const t0 = performance.now(); const dur = ms || 700;
    function step(t) {
      const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 3);
      node.textContent = parts.map((p, i) => (nums[i] == null ? p : String(Math.round(nums[i] * e)))).join('');
      if (k < 1) requestAnimationFrame(step); else node.textContent = txt;
    }
    requestAnimationFrame(step);
  };
  /** Typt regels op een donker scherm. Eén keer per sessie; daarna (en bij minder beweging) staat alles er meteen. */
  fx.type = function (screen, lines, key) {
    const seenKey = 'nm-hq-typed-' + (key || 'x');
    let seen = false; try { seen = sessionStorage.getItem(seenKey) === '1'; sessionStorage.setItem(seenKey, '1'); } catch (e) { /* privémodus */ }
    const rows = lines.map((ln) => { const r = el('div', { class: 'ln' }); screen.append(r); return { r, ln }; });
    const cursor = el('span', { class: 'cur', 'aria-hidden': 'true' });
    const paint = (row, n) => {
      row.r.innerHTML = '';
      let left = n;
      row.ln.forEach((seg) => { if (left <= 0) return; const t = seg.t.slice(0, left); left -= seg.t.length; row.r.append(seg.href && left >= 0 ? el('a', { class: seg.c || '', href: seg.href, text: t }) : el('span', { class: seg.c || '', text: t })); });
    };
    const len = (row) => row.ln.reduce((n, s) => n + s.t.length, 0);
    if (seen || reduce()) { rows.forEach((row) => paint(row, 1e9)); rows[rows.length - 1].r.append(cursor); return; }
    let i = 0, n = 0;
    const tick = () => {
      if (i >= rows.length) { rows[rows.length - 1].r.append(cursor); return; }
      n += 3; paint(rows[i], n); rows[i].r.append(cursor);
      if (n >= len(rows[i])) { i++; n = 0; setTimeout(tick, 70); } else setTimeout(tick, 11);
    };
    tick();
  };
  /** Secties komen in beeld als je ernaartoe scrolt. */
  fx.reveal = function (root) {
    const items = Array.from(root.querySelectorAll('.hq-section'));
    if (reduce() || !('IntersectionObserver' in window)) return;
    items.forEach((n) => n.classList.add('hq-reveal'));
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -40px 0px', threshold: 0.02 });
    items.forEach((n) => io.observe(n));
    setTimeout(() => items.forEach((n) => n.classList.add('in')), 2500); // vangnet voor afdrukken en screenshots
  };
  CS.fx = fx;

  // =====================================================================
  //  Bedrijfsprofiel: NineMinds als afzender
  // =====================================================================
  const profile = () => { const h = hq(); h.profile = Object.assign({ company: 'NineMinds', unit: 'Security', consultant: '', role: 'Ethical hacker', email: '', phone: '', web: '', kvk: '', city: '' }, h.profile || {}); return h.profile; };
  function markSvg(cls) { const s = el('span', { class: cls || 'nm-mark', 'aria-hidden': 'true' }); s.innerHTML = CS.house ? CS.house.mark : ''; return s; }
  function renderProfile() {
    const root = $('#app'); root.innerHTML = '';
    const wrap = el('section', { class: 'roomview wrap hq' });
    const p = profile();
    wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ', '#/hq'], ['Bedrijfsprofiel']]), A().pageHead('user', 'Bedrijfsprofiel', 'Jouw gegevens als afzender van rapporten en opdrachtbevestigingen. Ze blijven in deze browser en gaan mee in je back-up.'));
    const card = el('div', { class: 'hq-bizcard' });
    const F = [['company', 'Bedrijfsnaam'], ['unit', 'Onderdeel of dienst'], ['consultant', 'Jouw naam'], ['role', 'Functie'], ['email', 'E-mail'], ['phone', 'Telefoon'], ['web', 'Website'], ['kvk', 'KvK-nummer'], ['city', 'Vestigingsplaats']];
    const drawCard = () => {
      card.innerHTML = '';
      card.append(markSvg('nm-mark big'), el('div', {}, [
        el('div', { class: 'co', text: p.company || 'NineMinds' }), el('div', { class: 'stamp', text: (p.unit || '').toUpperCase() }),
        el('div', { class: 'nm', text: p.consultant || 'Jouw naam' }), el('div', { class: 'rl', text: p.role || '' }),
        el('div', { class: 'ct num', text: [p.email, p.phone, p.web].filter(Boolean).join(' · ') || 'contactgegevens' }),
      ]));
    };
    const form = el('div', { class: 'hq-fields' }, F.map(([k, l]) => { const i = el('input', { type: 'text', value: p[k] || '', 'aria-label': l }); i.addEventListener('input', () => { p[k] = i.value.trim(); A().save(); drawCard(); }); return el('div', {}, [el('label', { text: l }), i]); }));
    drawCard();
    wrap.append(el('div', { class: 'hq-cols' }, [form, el('div', {}, [el('div', { class: 'stamp', text: 'Zo sta je op het voorblad' }), card])]));
    wrap.append(el('p', {}, el('a', { class: 'btn', href: '#/hq' }, [CS.icon('arrowLeft', 16), el('span', { text: 'Terug naar Hacker HQ' })])));
    root.append(wrap); A().renderFooter(root); window.scrollTo(0, 0);
  }

  // =====================================================================
  //  Visuals: netwerkkaart, risicoraster, ernstbalk
  // =====================================================================
  const hostFindings = (e, h) => (e.findings || []).filter((f) => f.host && (f.host === h.ip || (h.name && f.host === h.name)));
  const worstOf = (fs) => fs.reduce((m, f) => Math.max(m, +f.cvss || 0), -1);
  function netmap(e, opts) {
    opts = opts || {};
    const hosts = (e.hosts || []).filter((h) => h.ip || h.name);
    const groups = {};
    hosts.forEach((h) => { const g = /^\d+\.\d+\.\d+\.\d+$/.test(h.ip || '') ? h.ip.replace(/\.\d+$/, '.0/24') : 'namen'; (groups[g] = groups[g] || []).push(h); });
    const keys = Object.keys(groups);
    const rowH = 46, perCol = 7;
    let y = 30; const hubs = [];
    let maxCols = 1;
    keys.forEach((k) => { const n = groups[k].length; const cols = Math.ceil(n / perCol); maxCols = Math.max(maxCols, cols); const rows = Math.min(n, perCol); hubs.push({ k, y0: y, rows, cols }); y += rows * rowH + 24; });
    const H = Math.max(200, y + 6), W = 420 + maxCols * 196;
    const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'hq-netmap' + (opts.animate === false ? '' : ' live'), style: 'max-width:' + Math.round(W * 1.25) + 'px', role: 'img', 'aria-label': 'Netwerkkaart: ' + hosts.length + ' hosts in ' + keys.length + ' segmenten' });
    const op = { x: 70, y: H / 2 };
    const g = svgEl('g');
    svg.append(g);
    if (!hosts.length) {
      const t = svgEl('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', 'font-size': '13', fill: 'currentColor', opacity: '.6' }); t.textContent = 'Nog geen hosts. Voeg ze toe of importeer een nmap-scan.'; svg.append(t);
    }
    // operator
    if (opts.animate !== false) { const pulse = svgEl('circle', { cx: op.x, cy: op.y, r: '22', class: 'pulse', fill: 'none', stroke: 'currentColor' }); g.append(pulse); }
    g.append(svgEl('rect', { x: op.x - 22, y: op.y - 22, width: '44', height: '44', fill: 'var(--screen-bg, #111)', stroke: 'currentColor', 'stroke-width': '1.5' }));
    const mk = svgEl('g', { transform: 'translate(' + (op.x - 13) + ' ' + (op.y - 13) + ') scale(' + (26 / 64) + ')', class: 'op-mark' }); mk.innerHTML = (CS.house && CS.house.mark || '').replace(/^<svg[^>]*>|<\/svg>$/g, ''); g.append(mk);
    const lbl = svgEl('text', { x: op.x, y: op.y + 40, 'text-anchor': 'middle', 'font-size': '11', fill: 'currentColor', class: 'mono' }); lbl.textContent = (profile().company || 'NineMinds').toLowerCase() + '-ops'; g.append(lbl);
    hubs.forEach((hb) => {
      const hy = hb.y0 + (hb.rows * rowH) / 2 - rowH / 2 + 17;
      const hx = 220;
      g.append(svgEl('path', { d: 'M' + (op.x + 22) + ' ' + op.y + ' C ' + (op.x + 90) + ' ' + op.y + ', ' + (hx - 74) + ' ' + hy + ', ' + (hx - 52) + ' ' + hy, class: 'edge flow', fill: 'none', stroke: 'currentColor' }));
      g.append(svgEl('rect', { x: hx - 52, y: hy - 14, width: '104', height: '28', fill: 'var(--screen-bg, #111)', stroke: 'currentColor' }));
      const ht = svgEl('text', { x: hx, y: hy + 4, 'text-anchor': 'middle', 'font-size': '10', fill: 'currentColor', class: 'mono' }); ht.textContent = hb.k; g.append(ht);
      groups[hb.k].forEach((h, i) => {
        const col = Math.floor(i / perCol), row = i % perCol;
        const x = 330 + col * 196, yy = hb.y0 + row * rowH;
        g.append(svgEl('path', { d: 'M' + (hx + 52) + ' ' + hy + ' C ' + (hx + 84) + ' ' + hy + ', ' + (x - 40) + ' ' + (yy + 17) + ', ' + x + ' ' + (yy + 17), class: 'edge flow', fill: 'none', stroke: 'currentColor', style: 'animation-delay:' + (-i * 0.37) + 's' }));
        const fs = hostFindings(e, h); const w = worstOf(fs); const sev = w >= 0 ? SEV(w) : '';
        const node = svgEl('g', { class: 'host' + (sev === 'Kritiek' || sev === 'Hoog' ? ' hot' : '') });
        node.append(svgEl('rect', { x, y: yy, width: '176', height: '34', fill: 'var(--screen-bg, #111)', stroke: 'currentColor' }));
        node.append(svgEl('rect', { x, y: yy, width: '5', height: '34', class: 'sevbar s-' + (sev || 'geen').toLowerCase() }));
        const t1 = svgEl('text', { x: x + 13, y: yy + 14, 'font-size': '11', fill: 'currentColor', class: 'mono' }); t1.textContent = h.ip || h.name; node.append(t1);
        const ports = (h.ports || '').split(/[\s,;]+/).filter(Boolean).length;
        const t2 = svgEl('text', { x: x + 13, y: yy + 27, 'font-size': '10', fill: 'currentColor', opacity: '.7' }); t2.textContent = [h.name && h.ip ? (h.name.length > 18 ? h.name.split('.')[0] : h.name) : '', ports ? ports + ' poorten' : '', fs.length ? fs.length + ' bev. · ' + sev.toLowerCase() : ''].filter(Boolean).join(' · ').slice(0, 34); node.append(t2);
        const tt = svgEl('title'); tt.textContent = (h.ip || '') + ' ' + (h.name || '') + (h.os ? ' — ' + h.os : '') + (h.ports ? '\npoorten: ' + h.ports : '') + (fs.length ? '\n' + fs.map((f) => '• ' + (f.title || 'bevinding') + ' (' + SEV(+f.cvss || 0) + ')').join('\n') : ''); node.append(tt);
        g.append(node);
      });
    });
    return el('figure', { class: 'hq-mapfig' }, [svg, el('figcaption', { class: 'found-note', text: 'De streep links van een host is zijn ernstigste bevinding: gevuld vermiljoen bij kritiek of hoog, gevuld inkt bij middel, open bij laag. Wijs een host aan voor de details.' })]);
  }
  function sevBar(findings) {
    const c = {}; findings.forEach((f) => { const s = SEV(+f.cvss || 0); c[s] = (c[s] || 0) + 1; });
    const tot = findings.length || 1;
    const bar = el('div', { class: 'hq-sevbar', role: 'img', 'aria-label': SEVS.map((s) => (c[s] || 0) + ' ' + s.toLowerCase()).join(', ') });
    SEVS.forEach((s) => { if (c[s]) bar.append(el('i', { class: 's-' + s.toLowerCase(), style: 'flex:' + c[s] / tot, title: c[s] + ' ' + s.toLowerCase() }, el('span', { text: String(c[s]) }))); });
    const leg = el('div', { class: 'hq-sevleg' }, SEVS.map((s) => el('span', {}, [el('i', { class: 's-' + s.toLowerCase() }), el('span', { text: s + ' ' + (c[s] || 0) })])));
    return el('div', {}, [bar, leg]);
  }
  function riskGrid(e) {
    const rows = (e.hosts || []).filter((h) => h.ip || h.name).map((h) => ({ label: h.ip || h.name, sub: h.name && h.ip ? h.name : '', fs: hostFindings(e, h) }));
    const linked = new Set(rows.flatMap((r) => r.fs));
    const loose = (e.findings || []).filter((f) => !linked.has(f));
    if (loose.length) rows.push({ label: 'zonder host', sub: '', fs: loose });
    const tb = el('tbody');
    rows.forEach((r) => {
      const c = {}; r.fs.forEach((f) => { const s = SEV(+f.cvss || 0); c[s] = (c[s] || 0) + 1; });
      tb.append(el('tr', {}, [el('td', {}, [el('span', { class: 'num', text: r.label }), r.sub ? el('div', { class: 'found-note', style: 'margin:0', text: r.sub }) : null])].concat(SEVS.map((s) => { const n = c[s] || 0; return el('td', { class: 'hq-rcell l' + Math.min(4, n) + (n && (s === 'Kritiek' || s === 'Hoog') ? ' hot' : ''), text: n ? String(n) : '' }); }))));
    });
    if (!rows.length) return el('p', { class: 'found-note', text: 'Nog geen hosts of bevindingen.' });
    return el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table hq-risk' }, [el('thead', {}, el('tr', {}, [el('th', { text: 'Host' })].concat(SEVS.map((s) => el('th', { text: s }))))), tb]));
  }

  // =====================================================================
  //  Lab: Nmap-uitvoer lezen (normaal, grepbaar, XML) en importeren
  // =====================================================================
  const DEMO_NMAP = `# Nmap 7.95 scan initiated as: nmap -sC -sV -oA eerste 10.10.40.0/24
Nmap scan report for web01.glazenhuis.nm.lab (10.10.40.12)
Host is up (0.0011s latency).
PORT     STATE SERVICE     VERSION
22/tcp   open  ssh         OpenSSH 8.9p1 Ubuntu 3ubuntu0.10 (Ubuntu Linux; protocol 2.0)
80/tcp   open  http        Apache httpd 2.4.52 ((Ubuntu))
8080/tcp open  http        Apache Tomcat 9.0.58
Service Info: OS: Linux; CPE: cpe:/o:linux:linux_kernel

Nmap scan report for fs01.glazenhuis.nm.lab (10.10.40.20)
Host is up (0.0009s latency).
PORT    STATE SERVICE       VERSION
135/tcp open  msrpc         Microsoft Windows RPC
139/tcp open  netbios-ssn   Microsoft Windows netbios-ssn
445/tcp open  microsoft-ds?
3389/tcp open ms-wbt-server Microsoft Terminal Services
Service Info: OS: Windows; CPE: cpe:/o:microsoft:windows

Nmap scan report for dc01.glazenhuis.nm.lab (10.10.40.5)
Host is up (0.0010s latency).
PORT     STATE SERVICE       VERSION
53/tcp   open  domain        Simple DNS Plus
88/tcp   open  kerberos-sec  Microsoft Windows Kerberos
389/tcp  open  ldap          Microsoft Windows Active Directory LDAP (Domain: glazenhuis.nm.lab)
445/tcp  open  microsoft-ds?
5985/tcp open  http          Microsoft HTTPAPI httpd 2.0 (SSDP/UPnP)
Service Info: Host: DC01; OS: Windows`;
  function parseNmap(text) {
    const hosts = []; let cur = null;
    const t = text.trim();
    if (/^<\?xml|<nmaprun/.test(t)) {
      try {
        const doc = new DOMParser().parseFromString(t, 'application/xml');
        doc.querySelectorAll('host').forEach((h) => {
          const st = h.querySelector('status'); if (st && st.getAttribute('state') !== 'up') return;
          const a = h.querySelector('address[addrtype="ipv4"]') || h.querySelector('address');
          const hn = h.querySelector('hostnames hostname');
          const os = h.querySelector('os osmatch');
          const ports = [];
          h.querySelectorAll('ports port').forEach((p) => { const s = p.querySelector('state'), sv = p.querySelector('service'); ports.push({ port: p.getAttribute('portid'), proto: p.getAttribute('protocol'), state: s ? s.getAttribute('state') : '', svc: sv ? sv.getAttribute('name') || '' : '', ver: sv ? [sv.getAttribute('product'), sv.getAttribute('version'), sv.getAttribute('extrainfo')].filter(Boolean).join(' ') : '' }); });
          hosts.push({ ip: a ? a.getAttribute('addr') : '', name: hn ? hn.getAttribute('name') : '', os: os ? os.getAttribute('name') : '', ports });
        });
        return hosts;
      } catch (e) { return hosts; }
    }
    t.split(/\r?\n/).forEach((line) => {
      let m;
      if ((m = /^Nmap scan report for (?:(\S+) \(([\d.]+)\)|(\S+))\s*$/.exec(line))) { cur = { ip: m[2] || (/^[\d.]+$/.test(m[3]) ? m[3] : ''), name: m[1] || (/^[\d.]+$/.test(m[3] || '') ? '' : m[3] || ''), os: '', ports: [] }; hosts.push(cur); return; }
      if ((m = /^Host: ([\d.]+) \(([^)]*)\)\s+Ports: (.*?)(?:\t|$)/.exec(line))) {
        const h = hosts.find((x) => x.ip === m[1]) || (hosts.push({ ip: m[1], name: m[2], os: '', ports: [] }), hosts[hosts.length - 1]);
        m[3].split(/,\s*/).forEach((p) => { const f = p.split('/'); if (f.length >= 5) h.ports.push({ port: f[0], state: f[1], proto: f[2], svc: f[4], ver: (f[6] || '').trim() }); });
        return;
      }
      if (cur && (m = /^(\d+)\/(tcp|udp)\s+(\S+)\s+(\S+)(?:\s+(.*))?$/.exec(line))) { cur.ports.push({ port: m[1], proto: m[2], state: m[3], svc: m[4].replace(/\?$/, ''), ver: (m[5] || '').trim() }); return; }
      if (cur && (m = /^(?:Service Info: .*?OS: ([^;]+)|OS details: (.*)|Running: (.*))/.exec(line))) { cur.os = cur.os || (m[1] || m[2] || m[3] || '').trim(); }
    });
    return hosts;
  }
  CS.hackerData.parseNmap = parseNmap;
  function portTip(port) {
    const P = (CS.hackerData.ports || []).find((e) => e.p.split(/,\s*/).includes(String(port)));
    return P ? P : null;
  }
  CS.registerLab('nmapparse', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '10', spellcheck: 'false', 'aria-label': 'Nmap-uitvoer' }); ta.value = cfg.text || DEMO_NMAP;
    const out = el('div', {});
    const imp = el('div', { class: 'hq-import' });
    let parsed = [];
    function run() {
      parsed = parseNmap(ta.value); out.innerHTML = '';
      const open = parsed.reduce((n, h) => n + h.ports.filter((p) => p.state === 'open').length, 0);
      const svcCount = {}; parsed.forEach((h) => h.ports.filter((p) => p.state === 'open').forEach((p) => { svcCount[p.svc] = (svcCount[p.svc] || 0) + 1; }));
      out.append(el('div', { class: 'stat-row' }, [A().stat(String(parsed.length), 'hosts'), A().stat(String(open), 'open poorten'), A().stat(String(Object.keys(svcCount).length), 'soorten diensten'), A().stat(Object.entries(svcCount).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]).join(', ') || '—', 'meest gezien')]));
      if (!parsed.length) { out.append(el('p', { class: 'found-note', text: 'Geen hosts gevonden. Plak normale uitvoer (-oN), grepbare (-oG) of XML (-oX).' })); return; }
      parsed.forEach((h) => {
        const box = el('div', { class: 'hq-nhost' }, [el('div', { class: 'hq-porthead' }, [el('span', { class: 'num', text: h.ip || '?' }), el('strong', { text: h.name || '' }), h.os ? el('span', { class: 'found-note', style: 'margin:0', text: h.os }) : null])]);
        const tb = el('tbody'); const tips = [];
        h.ports.forEach((p) => {
          const tip = portTip(p.port);
          if (tip && p.state === 'open' && !tips.includes(tip)) tips.push(tip);
          tb.append(el('tr', {}, [el('td', { class: 'num', text: p.port + '/' + (p.proto || 'tcp') }), el('td', { text: p.state }), el('td', { text: p.svc }), el('td', { class: 'num', text: p.ver || '' })]));
        });
        box.append(el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, ['Poort', 'Status', 'Dienst', 'Versie'].map((x) => el('th', { text: x })))), tb])));
        if (tips.length) box.append(el('div', { class: 'hq-next' }, [el('div', { class: 'stamp', text: 'Volgende stappen' }), el('ul', {}, tips.map((tp) => el('li', {}, [el('strong', { text: tp.svc + ': ' }), el('span', { text: tp.enum.slice(0, 2).join('; ') + '.' })])))]));
        out.append(box);
      });
      drawImport();
    }
    function drawImport() {
      imp.innerHTML = '';
      const engs = hq().eng;
      if (!parsed.length) return;
      if (!engs.length) { imp.append(el('p', { class: 'found-note', html: 'Maak eerst een opdracht in de <a href="#/hq/werkplek">werkplek</a> om deze hosts te importeren.' })); return; }
      const sel = el('select', { 'aria-label': 'Opdracht' }, engs.slice().reverse().map((e) => el('option', { value: e.id, text: e.name })));
      const btn = el('button', { class: 'btn primary small', onclick: () => {
        const e = engs.find((x) => x.id === sel.value); if (!e) return;
        let added = 0, upd = 0;
        parsed.forEach((h) => {
          const openP = h.ports.filter((p) => p.state === 'open');
          const ports = openP.map((p) => p.port).join(', ');
          const notes = openP.filter((p) => p.ver).map((p) => p.port + ' ' + p.ver).join('; ').slice(0, 240);
          const ex = e.hosts.find((x) => (h.ip && x.ip === h.ip) || (h.name && x.name === h.name));
          if (ex) { ex.name = ex.name || h.name; ex.os = ex.os || h.os; ex.ports = ports || ex.ports; ex.notes = ex.notes || notes; upd++; } else { e.hosts.push({ ip: h.ip, name: h.name, os: h.os, ports, notes }); added++; }
        });
        A().save(); CS.toast('Scan geïmporteerd', added + ' nieuwe en ' + upd + ' bijgewerkte hosts in ' + e.name);
      } }, [CS.icon('download', 16), el('span', { text: 'Importeer in werkplek' })]);
      imp.append(el('div', { class: 'hq-cmdrow' }, [sel, btn]));
    }
    ta.addEventListener('input', run);
    wrap.append(el('label', { text: 'Plak nmap-uitvoer: normaal (-oN), grepbaar (-oG) of XML (-oX)' }), ta, imp, out);
    run();
    container.append(shell('<b>Nmap-uitvoer lezen</b> — van ruwe scan naar overzicht en volgende stap', wrap));
  });

  // =====================================================================
  //  Lab: aanvalspaden in Active Directory (BloodHound-denken)
  // =====================================================================
  const DEMO_GRAPH = `# bron -> doel : relatie   (fictief domein glazenhuis.nm.lab)
j.devries -> DOMAIN USERS : MemberOf
j.devries -> WS-0412 : AdminTo
WS-0412 -> m.jansen : HasSession
m.jansen -> IT-OPS : MemberOf
IT-OPS -> GPO-SERVERS : GenericWrite
GPO-SERVERS -> FS01 : GPLink
DOMAIN USERS -> svc_sql : Kerberoastable
svc_sql -> SQL01 : AdminTo
SQL01 -> a.beheer : HasSession
FS01 -> a.beheer : HasSession
HELPDESK -> svc_backup : ForceChangePassword
svc_backup -> FS01 : AdminTo
k.smit -> HELPDESK : MemberOf
a.beheer -> DOMAIN ADMINS : MemberOf`;
  const MITIG = {
    memberof: 'Groepslidmaatschap nalopen: hoort dit account in deze groep?', adminto: 'Lokale beheerrechten weghalen; LAPS voor unieke lokale wachtwoorden.',
    hassession: 'Beheerders niet laten aanmelden op lagere tiers (tiering, Protected Users, beheerwerkplekken).', kerberoastable: 'gMSA of een willekeurig wachtwoord van 25+ tekens, alleen AES; let op 4769 met RC4.',
    asreproastable: 'Kerberos-pre-authenticatie weer aanzetten.', forcechangepassword: 'ACL opschonen: wie mag het wachtwoord van dit account resetten?',
    genericall: 'ACL opschonen: volledige controle over een object is volledige controle over het account.', genericwrite: 'ACL opschonen: schrijfrechten op dit object weghalen.',
    writedacl: 'ACL opschonen: wie de rechten mag wijzigen, kan zichzelf alles geven.', owns: 'Eigenaar van het object wijzigen naar een beheergroep.',
    gplink: 'Wie mag de GPO bewerken die aan deze OU hangt? Beperk dat tot tier 0.', canrdp: 'Extern bureaublad beperken tot wie het nodig heeft.',
    canpsremote: 'WinRM alleen vanaf beheerwerkplekken.', allowedtodelegate: 'Delegatie nalopen; gevoelige accounts "cannot be delegated".', dcsync: 'Replicatierechten alleen voor domeincontrollers.',
  };
  function parseGraph(text) {
    const edges = []; const nodes = new Set();
    text.split(/\r?\n/).forEach((l) => { const m = /^\s*([^#][^>]*?)\s*-+>\s*(.+?)\s*(?::\s*(\S+))?\s*$/.exec(l); if (!m) return; edges.push({ a: m[1].trim(), b: m[2].trim(), rel: m[3] || 'Relatie', off: false }); nodes.add(m[1].trim()); nodes.add(m[2].trim()); });
    return { edges, nodes: [...nodes] };
  }
  function bfs(G, s, t) {
    const prev = {}; const q = [s]; const seen = new Set([s]);
    while (q.length) { const u = q.shift(); if (u === t) break; G.edges.forEach((e, i) => { if (!e.off && e.a === u && !seen.has(e.b)) { seen.add(e.b); prev[e.b] = i; q.push(e.b); } }); }
    if (!seen.has(t) || s === t) return null;
    const path = []; let v = t; while (v !== s) { const i = prev[v]; path.unshift(i); v = G.edges[i].a; }
    return path;
  }
  function distTo(G, t) {
    const d = { [t]: 0 }; const q = [t];
    while (q.length) { const u = q.shift(); G.edges.forEach((e) => { if (!e.off && e.b === u && d[e.a] == null) { d[e.a] = d[u] + 1; q.push(e.a); } }); }
    return d;
  }
  CS.hackerData.attackPath = (text, s, t) => { const G = parseGraph(text); const p = bfs(G, s, t); return p ? p.map((i) => G.edges[i]) : null; };
  CS.registerLab('attackpath', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '9', spellcheck: 'false', 'aria-label': 'Relaties in het domein' }); ta.value = cfg.graph || DEMO_GRAPH;
    const sSel = el('select', { 'aria-label': 'Startpunt' }); const tSel = el('select', { 'aria-label': 'Doel' });
    const fig = el('div', { class: 'hq-graph' }); const out = el('div', {});
    let G = null;
    function fillSel() {
      const old = [sSel.value || cfg.start || 'j.devries', tSel.value || cfg.target || 'DOMAIN ADMINS'];
      G = parseGraph(ta.value);
      [sSel, tSel].forEach((s, k) => { s.innerHTML = ''; G.nodes.forEach((n) => s.append(el('option', { value: n, text: n, selected: n === old[k] }))); if (!G.nodes.includes(old[k]) && G.nodes.length) s.value = k ? G.nodes[G.nodes.length - 1] : G.nodes[0]; });
      run();
    }
    function run() {
      const s = sSel.value, t = tSel.value; out.innerHTML = ''; fig.innerHTML = '';
      if (!G || !G.nodes.length) return;
      const path = bfs(G, s, t) || [];
      const d = distTo(G, t);
      const reach = Object.keys(d).filter((n) => n !== t);
      // opmaak: kolom = afstand tot het doel (doel rechts); wie het doel niet bereikt, staat links
      const maxD = Math.max(1, ...Object.values(d));
      const cols = {}; G.nodes.forEach((n) => { const c = d[n] == null ? 0 : maxD - d[n] + 1; (cols[c] = cols[c] || []).push(n); });
      const ncol = maxD + 2, colW = 214, rowH = 50;
      const labels = [];
      const maxRows = Math.max(...Object.values(cols).map((x) => x.length));
      const W = ncol * colW + 20, H = maxRows * rowH + 40;
      const pos = {}; Object.entries(cols).forEach(([c, ns]) => ns.forEach((n, i) => { pos[n] = { x: 14 + (+c) * colW, y: 20 + i * rowH + (maxRows - ns.length) * rowH / 2 }; }));
      const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'hq-graphsvg', role: 'img', 'aria-label': 'Aanvalsgraaf met ' + G.nodes.length + ' objecten' });
      const defs = svgEl('defs'); const mk = svgEl('marker', { id: 'hqArrow', viewBox: '0 0 8 8', refX: '7', refY: '4', markerWidth: '7', markerHeight: '7', orient: 'auto' }); mk.append(svgEl('path', { d: 'M0 0 L8 4 L0 8 z', fill: 'currentColor' })); defs.append(mk); svg.append(defs);
      const onPath = new Set(path);
      G.edges.forEach((e, i) => {
        const a = pos[e.a], b = pos[e.b]; if (!a || !b) return;
        const x1 = a.x + 140, y1 = a.y + 15, x2 = b.x - 4, y2 = b.y + 15;
        const back = x2 <= x1;
        const dPath = back ? 'M' + (a.x + 70) + ' ' + (a.y + 30) + ' C ' + (a.x + 70) + ' ' + (a.y + 70) + ', ' + (b.x + 70) + ' ' + (b.y + 70) + ', ' + (b.x + 70) + ' ' + (b.y + 34) : 'M' + x1 + ' ' + y1 + ' C ' + (x1 + 30) + ' ' + y1 + ', ' + (x2 - 30) + ' ' + y2 + ', ' + x2 + ' ' + y2;
        const p = svgEl('path', { d: dPath, fill: 'none', stroke: 'currentColor', class: 'gedge' + (onPath.has(i) ? ' on flow' : '') + (e.off ? ' off' : ''), 'marker-end': 'url(#hqArrow)', tabindex: '0', role: 'button', 'aria-label': e.a + ' naar ' + e.b + ' (' + e.rel + ')' + (e.off ? ', verbroken' : '') });
        const tt = svgEl('title'); tt.textContent = e.rel + (e.off ? ' (verbroken, klik om te herstellen)' : ' — klik om deze relatie te verbreken'); p.append(tt);
        const toggle = () => { e.off = !e.off; run(); };
        p.addEventListener('click', toggle); p.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(); } });
        svg.append(p);
        if (onPath.has(i)) { const lt = svgEl('text', { x: back ? (a.x + b.x) / 2 + 70 : (x1 + x2) / 2, y: back ? Math.max(a.y, b.y) + 64 : (y1 + y2) / 2 - 5, 'text-anchor': 'middle', 'font-size': '9.5', fill: 'currentColor', class: 'mono elab' }); lt.textContent = e.rel; labels.push(lt); }
      });
      G.nodes.forEach((n) => {
        const p = pos[n]; const isS = n === s, isT = n === t, onP = path.some((i) => G.edges[i].a === n || G.edges[i].b === n);
        const g = svgEl('g', { class: 'gnode' + (isS ? ' start' : '') + (isT ? ' target' : '') + (onP ? ' on' : '') + (d[n] == null && !isT ? ' dim' : '') });
        g.append(svgEl('rect', { x: p.x, y: p.y, width: '140', height: '30' }));
        const tx = svgEl('text', { x: p.x + 8, y: p.y + 19, 'font-size': '11', class: 'mono' }); tx.textContent = n.length > 19 ? n.slice(0, 18) + '…' : n; g.append(tx);
        const tt = svgEl('title'); tt.textContent = n + (d[n] != null ? ' — ' + d[n] + ' stap(pen) van ' + t : ' — geen pad naar ' + t); g.append(tt);
        svg.append(g);
      });
      labels.forEach((lt) => svg.append(lt));
      fig.append(svg);
      // analyse
      if (!path.length) {
        out.append(el('div', { class: 'hq-pathres ok' }, [el('span', { class: 'hq-verdict ok' }, [CS.icon('check', 15), el('span', { text: 'Geen pad' })]), el('p', { text: 'Vanaf ' + s + ' is ' + t + ' niet (meer) bereikbaar. ' + (G.edges.some((e) => e.off) ? 'De relaties die je verbrak, sluiten dit pad af. Dat is je advies aan de beheerder.' : '') })]));
      } else {
        const choke = path.filter((i) => { G.edges[i].off = true; const p2 = bfs(G, s, t); G.edges[i].off = false; return !p2; });
        out.append(el('div', { class: 'hq-pathres' }, [el('span', { class: 'hq-verdict no' }, [CS.icon('cross', 15), el('span', { text: 'Pad in ' + path.length + (path.length === 1 ? ' stap' : ' stappen') })]),
          el('p', { text: reach.length + ' van de ' + (G.nodes.length - 1) + ' objecten hebben een pad naar ' + t + '. Het kortste pad vanaf ' + s + ':' })]));
        const ol = el('ol', { class: 'hq-steps' });
        path.forEach((i) => {
          const e = G.edges[i];
          const isChoke = choke.includes(i);
          ol.append(el('li', {}, [el('div', {}, [el('span', { class: 'num', text: e.a }), el('span', { class: 'rel', text: ' —' + e.rel + '→ ' }), el('span', { class: 'num', text: e.b }), isChoke ? el('span', { class: 'hq-sev', style: 'margin-left:8px', text: 'knelpunt' }) : null]),
            el('p', { text: MITIG[e.rel.toLowerCase()] || 'Nagaan of deze relatie nodig is.' }),
            el('button', { class: 'btn small', onclick: () => { e.off = true; run(); } }, [CS.icon('cross', 14), el('span', { text: 'Verbreek deze relatie' })])]));
        });
        out.append(ol);
        out.append(el('p', { class: 'found-note', text: choke.length ? 'Een knelpunt is een relatie die op élk pad van ' + s + ' naar ' + t + ' ligt: verbreek je die, dan is het doel vanaf hier onbereikbaar. Daar haalt een verdediger de meeste winst.' : 'Er is geen knelpunt: verbreek je één relatie, dan is er nog een ander pad. Verbreek er een en kijk welk pad overblijft.' }));
      }
      if (G.edges.some((e) => e.off)) out.append(el('button', { class: 'btn small', onclick: () => { G.edges.forEach((e) => { e.off = false; }); run(); } }, [CS.icon('reset', 14), el('span', { text: 'Alle relaties herstellen' })]));
    }
    ta.addEventListener('change', fillSel); sSel.addEventListener('change', run); tSel.addEventListener('change', run);
    wrap.append(el('label', { text: 'Relaties (één per regel: bron -> doel : relatie). Klik in de graaf op een pijl om hem te verbreken.' }), ta,
      el('div', { class: 'hq-fields' }, [el('div', {}, [el('label', { text: 'Start (het account dat je hebt)' }), sSel]), el('div', {}, [el('label', { text: 'Doel' }), tSel])]),
      el('div', { class: 'hq-scroll hq-screen' }, fig), out,
      el('p', { class: 'found-note', text: 'Zo denkt BloodHound: niet in kwetsbaarheden maar in relaties. Het kortste pad zoekt de graaf breedte-eerst af. Verdedigers gebruiken hetzelfde: verbreek het knelpunt en tientallen paden verdwijnen tegelijk.' }));
    fillSel();
    container.append(shell('<b>Aanvalspaden in Active Directory</b> — kortste pad, knelpunten en wat ze dichtzet', wrap));
  });

  // =====================================================================
  //  Lab: wachtwoordaudit-analyse (statistiek in de stijl van pipal)
  // =====================================================================
  const DEMO_PW = ['Welkom01!', 'Welkom2024', 'Welkom2025!', 'Zomer2024!', 'Zomer2025', 'Winter2024!', 'Voorjaar2025', 'Herfst2024', 'Glazenhuis1', 'Glazenhuis2024!', 'Glazenhuis!', 'Logistiek01', 'Rotterdam2024', 'Rotterdam010', 'Feyenoord1908', 'Feyenoord2024!', 'Qwerty123!', 'Wachtwoord1', 'Wachtwoord01!', 'Januari2025!', 'Maandag01', 'Welkom01!', 'Zomer2024!', 'P@ssw0rd2024', 'Vrachtwagen1', 'Heftruck2023', 'Lisa2016!', 'Thomas2012', 'Kees1965', 'Welkom123', 'Sanne&Bram2019', 'Zz8#kq!Lm2vR', 'correct-paard-batterij-nietje', 'Glazenhuis2025', 'Welkom2024', 'Hond2020!', 'Zomer2025!', 'Ajax2025', 'Pakket2024!', 'Februari2025'];
  const SEASONS = ['lente', 'voorjaar', 'zomer', 'herfst', 'najaar', 'winter', 'januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag'];
  function maskOf(p) { return [...p].map((c) => /[a-z]/.test(c) ? 'l' : /[A-Z]/.test(c) ? 'u' : /\d/.test(c) ? 'd' : 's').join(''); }
  function analysePwList(list, minLen) {
    const pw = list.map((x) => x.replace(/\r/g, '')).filter((x) => x.length);
    const n = pw.length; const freq = {}; pw.forEach((p) => { freq[p] = (freq[p] || 0) + 1; });
    const reused = Object.values(freq).filter((c) => c > 1).reduce((a, c) => a + c, 0);
    const lens = {}; pw.forEach((p) => { const l = Math.min(20, p.length); lens[l] = (lens[l] || 0) + 1; });
    const base = {}; pw.forEach((p) => { const b = p.toLowerCase().replace(/[^a-z@$]+$/, '').replace(/^[^a-z@$]+/, '').replace(/[@4]/g, 'a').replace(/0/g, 'o').replace(/3/g, 'e').replace(/[1!]/g, (c, i, s) => (/[a-z]/.test(s[i - 1] || '') && /[a-z]/.test(s[i + 1] || '') ? 'i' : c)).replace(/\$/g, 's').replace(/[^a-z]+$/, '').replace(/^[^a-z]+/, ''); if (b.length >= 3) base[b] = (base[b] || 0) + 1; });
    const years = {}; pw.forEach((p) => { const m = p.match(/(19[5-9]\d|20[0-3]\d)/); if (m) years[m[1]] = (years[m[1]] || 0) + 1; });
    const masks = {}; pw.forEach((p) => { const m = maskOf(p).replace(/l+/g, (x) => '?l×' + x.length).replace(/u/g, '?u').replace(/d+/g, (x) => '?d×' + x.length).replace(/s/g, '?s'); masks[m] = (masks[m] || 0) + 1; });
    const cls = { 'alleen letters': 0, 'letters + cijfers': 0, 'letters + cijfers + teken': 0, 'overig': 0 };
    pw.forEach((p) => { const L = /[a-z]/i.test(p), D = /\d/.test(p), S = /[^a-z0-9]/i.test(p); if (L && !D && !S) cls['alleen letters']++; else if (L && D && !S) cls['letters + cijfers']++; else if (L && D && S) cls['letters + cijfers + teken']++; else cls['overig']++; });
    const season = pw.filter((p) => SEASONS.some((s) => p.toLowerCase().includes(s))).length;
    const short = pw.filter((p) => p.length < minLen).length;
    const policy = pw.filter((p) => p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p)).length;
    const endsYear = pw.filter((p) => /(19|20)\d\d[^a-z0-9]?$/i.test(p)).length;
    const top = (o, k) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, k || 8);
    return { n, unique: Object.keys(freq).length, reused, lens, base: top(base, 8), years: top(years, 6), masks: top(masks, 6), cls, season, short, policy, endsYear, avg: n ? pw.reduce((a, p) => a + p.length, 0) / n : 0 };
  }
  CS.hackerData.analysePwList = analysePwList;
  function hbars(rows, total) {
    const max = Math.max(1, ...rows.map((r) => r[1]));
    return el('div', { class: 'hq-hbars' }, rows.map(([k, v]) => el('div', { class: 'r' }, [el('span', { class: 'k num', text: k }), el('span', { class: 'b' }, el('i', { style: '--w:' + (v / max * 100).toFixed(1) + '%' })), el('span', { class: 'v num', text: v + (total ? ' · ' + Math.round(v / total * 100) + '%' : '') })])));
  }
  CS.registerLab('pwaudit', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '8', spellcheck: 'false', 'aria-label': 'Gekraakte wachtwoorden, één per regel' }); ta.value = (cfg.passwords || DEMO_PW).join('\n');
    const minIn = el('input', { type: 'number', value: String(cfg.minLength || 12), min: '6', max: '30', 'aria-label': 'Minimale lengte in het advies', style: 'max-width:110px' });
    const out = el('div', {});
    function run() {
      const minLen = Math.max(6, +minIn.value || 12);
      const r = analysePwList(ta.value.split('\n'), minLen); out.innerHTML = '';
      if (!r.n) { out.append(el('p', { class: 'found-note', text: 'Plak eerst wachtwoorden.' })); return; }
      const st = el('div', { class: 'stat-row' }, [A().stat(String(r.n), 'wachtwoorden'), A().stat(String(r.unique), 'uniek'), A().stat(String(r.reused), 'hergebruikt'), A().stat(r.avg.toFixed(1).replace('.', ','), 'gem. lengte'), A().stat(Math.round(r.policy / r.n * 100) + '%', 'voldoet aan "8 + hoofdletter + cijfer"')]);
      out.append(st); st.querySelectorAll('.n').forEach((x) => fx.countUp(x, 600));
      // lengteverdeling
      const L = []; for (let l = 4; l <= 20; l++) L.push([l === 20 ? '20+' : String(l), r.lens[l] || 0]);
      const mx = Math.max(1, ...L.map((x) => x[1]));
      const hist = el('div', { class: 'hq-hist', role: 'img', 'aria-label': 'Lengteverdeling' }, L.map(([k, v]) => el('div', { class: 'c' + (+k < minLen || k === '' ? ' under' : '') }, [el('i', { style: '--h:' + (v / mx * 100).toFixed(1) + '%', title: v + ' wachtwoorden van ' + k + ' tekens' }), el('span', { class: 'num', text: k })])));
      out.append(el('div', { class: 'hq-cols' }, [
        el('div', {}, [el('h4', { text: 'Lengte (gestreept: korter dan ' + minLen + ')' }), hist]),
        el('div', {}, [el('h4', { text: 'Samenstelling' }), hbars(Object.entries(r.cls), r.n)]),
        el('div', {}, [el('h4', { text: 'Basiswoorden' }), hbars(r.base, 0)]),
        el('div', {}, [el('h4', { text: 'Maskers (hashcat-stijl)' }), hbars(r.masks, r.n)]),
      ]));
      const adv = [];
      if (r.short) adv.push(r.short + ' van de ' + r.n + ' (' + Math.round(r.short / r.n * 100) + '%) zijn korter dan ' + minLen + ' tekens. Verhoog de minimumlengte en laat complexiteitseisen los (NIST SP 800-63B).');
      if (r.base[0] && r.base[0][1] > 1) adv.push('Het woord "' + r.base[0][0] + '" komt ' + r.base[0][1] + ' keer terug. Zet bedrijfsnaam, plaats en producten op een verbodslijst.');
      if (r.endsYear) adv.push(r.endsYear + ' wachtwoorden eindigen op een jaartal (met of zonder leesteken): het gevolg van verplicht periodiek wisselen. Stop met verplicht wisselen zonder aanleiding.');
      if (r.season) adv.push(r.season + ' bevatten een seizoen, maand of dag. Ook die horen op de verbodslijst.');
      if (r.reused) adv.push(r.reused + ' accounts delen een wachtwoord met een ander account. Controleer bij het instellen tegen gelekte en eigen wachtwoorden.');
      adv.push('Algemeen: MFA op alles wat van buiten bereikbaar is, een wachtwoordmanager, en een trage hash (bcrypt, Argon2) waar je zelf wachtwoorden opslaat.');
      out.append(el('div', { class: 'callout info' }, [el('p', {}, el('strong', { text: 'Advies voor het rapport' })), el('ul', {}, adv.map((a) => el('li', { text: a })))]));
    }
    ta.addEventListener('input', run); minIn.addEventListener('input', run);
    wrap.append(el('label', { text: 'Gekraakte wachtwoorden uit een bevoegde audit (de voorbeeldlijst is verzonnen)' }), ta, el('label', { text: 'Minimumlengte voor het advies' }), minIn, out,
      el('p', { class: 'found-note', text: 'Statistiek zoals pipal die maakt: niet wie welk wachtwoord heeft, maar welke patronen een organisatie kwetsbaar maken. Zet nooit echte wachtwoorden in een rapport; rapporteer de patronen. Je invoer verlaat de browser niet.' }));
    run();
    container.append(shell('<b>Wachtwoordaudit-analyse</b> — van gekraakte lijst naar beleidsadvies', wrap));
  });

  // =====================================================================
  //  Lab: ruw HTTP-verzoek naar curl, Python en fetch (met weglakken)
  // =====================================================================
  const DEMO_REQ = `POST /api/v1/users/1187 HTTP/1.1
Host: api.glazenhuis.nm.lab
User-Agent: Mozilla/5.0 (X11; Linux x86_64)
Accept: application/json
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMTg3In0.nm-demo-handtekening
Cookie: sessie=9f2c1e7ab3d4; taal=nl

{"naam":"Testaccount NineMinds","email":"pentest@nineminds.nm.lab"}`;
  const q1 = (s) => "'" + String(s).replace(/'/g, "'\\''") + "'";
  const pyStr = (s) => JSON.stringify(String(s));
  function parseReq(text, https) {
    const [head, ...rest] = text.replace(/\r/g, '').split(/\n\n/);
    const lines = head.split('\n'); const m = /^(\w+)\s+(\S+)(?:\s+HTTP\/[\d.]+)?/.exec(lines[0] || '') || [];
    const headers = []; lines.slice(1).forEach((l) => { const i = l.indexOf(':'); if (i > 0) headers.push([l.slice(0, i).trim(), l.slice(i + 1).trim()]); });
    const host = (headers.find((h) => /^host$/i.test(h[0])) || [])[1] || 'doel.nm.lab';
    const path = m[2] || '/';
    const url = /^https?:\/\//.test(path) ? path : (https ? 'https://' : 'http://') + host + path;
    return { method: (m[1] || 'GET').toUpperCase(), url, headers, body: rest.join('\n\n') };
  }
  const SECRET_H = /^(authorization|cookie|x-api-key|api-key|x-auth-token|proxy-authorization|x-csrf-token)$/i;
  function redact(r) {
    const R = JSON.parse(JSON.stringify(r));
    R.headers = R.headers.map(([k, v]) => [k, /^cookie$/i.test(k) ? v.split(/;\s*/).map((c) => c.split('=')[0] + '=<WEGGELAKT>').join('; ') : SECRET_H.test(k) ? v.replace(/^(Bearer|Basic|Token)\s+.*/i, '$1 <WEGGELAKT>').replace(/^(?!Bearer |Basic |Token ).+/i, '<WEGGELAKT>') : v]);
    R.body = R.body.replace(/("?(?:password|wachtwoord|token|secret|api_?key|pin)"?\s*[:=]\s*"?)([^"&,}\s]+)/gi, '$1<WEGGELAKT>');
    return R;
  }
  function toCurl(r) {
    const h = r.headers.filter(([k]) => !/^(host|content-length|connection)$/i.test(k));
    return ['curl -i -s -X ' + r.method + ' \\'].concat(h.map(([k, v]) => '  -H ' + q1(k + ': ' + v) + ' \\'), r.body ? ['  --data-binary ' + q1(r.body) + ' \\'] : [], ['  ' + q1(r.url)]).join('\n');
  }
  function toPy(r) {
    const h = r.headers.filter(([k]) => !/^(host|content-length|connection|cookie)$/i.test(k));
    const ck = (r.headers.find(([k]) => /^cookie$/i.test(k)) || [])[1];
    const L = ['import requests', '', 'url = ' + pyStr(r.url), 'headers = {'].concat(h.map(([k, v]) => '    ' + pyStr(k) + ': ' + pyStr(v) + ','), ['}']);
    if (ck) { L.push('cookies = {'); ck.split(/;\s*/).forEach((c) => { const i = c.indexOf('='); if (i > 0) L.push('    ' + pyStr(c.slice(0, i)) + ': ' + pyStr(c.slice(i + 1)) + ','); }); L.push('}'); }
    if (r.body) L.push('data = ' + pyStr(r.body));
    L.push('', 'r = requests.request(' + pyStr(r.method) + ', url, headers=headers' + (ck ? ', cookies=cookies' : '') + (r.body ? ', data=data' : '') + ', timeout=10)', 'print(r.status_code, len(r.content))');
    return L.join('\n');
  }
  function toFetch(r) {
    const h = r.headers.filter(([k]) => !/^(host|content-length|connection|cookie|user-agent)$/i.test(k));
    return 'const r = await fetch(' + JSON.stringify(r.url) + ', {\n  method: ' + JSON.stringify(r.method) + ',\n  headers: {\n' + h.map(([k, v]) => '    ' + JSON.stringify(k) + ': ' + JSON.stringify(v) + ',').join('\n') + '\n  },' + (r.body ? '\n  body: ' + JSON.stringify(r.body) + ',' : '') + "\n  credentials: 'include',\n});\nconsole.log(r.status, await r.text());";
  }
  CS.hackerData.httpRaw = { parseReq, redact, toCurl, toPy };
  CS.registerLab('httpraw', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '10', spellcheck: 'false', 'aria-label': 'Ruw HTTP-verzoek' }); ta.value = cfg.request || DEMO_REQ;
    const S = { https: true, red: true, fmt: 'curl' };
    const chips = el('div', { class: 'chip-row' });
    const out = el('pre', { class: 'sqlquery hq-cmd hq-code' });
    const warn = el('div', {});
    const cp = el('button', { class: 'btn small', text: 'Kopieer' }); cp.addEventListener('click', () => CS.copyText(out.textContent, cp));
    function run() {
      chips.innerHTML = '';
      [['curl', 'curl'], ['py', 'Python requests'], ['fetch', 'JavaScript fetch']].forEach(([k, l]) => chips.append(el('button', { class: 'chip' + (S.fmt === k ? ' on' : ''), 'aria-pressed': String(S.fmt === k), text: l, onclick: () => { S.fmt = k; run(); } })));
      chips.append(el('button', { class: 'chip' + (S.https ? ' on' : ''), 'aria-pressed': String(S.https), text: 'HTTPS', onclick: () => { S.https = !S.https; run(); } }), el('button', { class: 'chip' + (S.red ? ' on' : ''), 'aria-pressed': String(S.red), text: 'Geheimen weglakken', onclick: () => { S.red = !S.red; run(); } }));
      const raw = parseReq(ta.value, S.https); const r = S.red ? redact(raw) : raw;
      out.textContent = S.fmt === 'curl' ? toCurl(r) : S.fmt === 'py' ? toPy(r) : toFetch(r);
      warn.innerHTML = '';
      const found = raw.headers.filter(([k]) => SECRET_H.test(k)).map(([k]) => k);
      if (/password|wachtwoord|token|secret/i.test(raw.body)) found.push('geheim in de body');
      if (found.length) warn.append(el('p', { class: 'found-note' }, [el('span', { class: 'hq-verdict ' + (S.red ? 'ok' : 'no') }, [CS.icon(S.red ? 'check' : 'cross', 15), el('span', { text: S.red ? 'Weggelakt: ' : 'Let op, bevat: ' })]), el('span', { text: ' ' + found.join(', ') + '. ' + (S.red ? 'Veilig voor een rapport of ticket.' : 'Zo hoort dit niet in een rapport, chat of ticket.') })]));
    }
    ta.addEventListener('input', run);
    wrap.append(el('label', { text: 'Plak een ruw verzoek (Burp: Copy to file of het tabblad Raw)' }), ta, chips, warn, el('div', { class: 'hq-cmdrow' }, [out, cp]),
      el('p', { class: 'found-note', text: 'Handig om een bevinding reproduceerbaar in je rapport te zetten, of om een stap te herhalen in een script. Draai het alleen tegen systemen binnen je scope.' }));
    run();
    container.append(shell('<b>HTTP-verzoek omzetten</b> — van Burp naar curl, Python of fetch, zonder je sessie te lekken', wrap));
  });

  // =====================================================================
  //  Rapport in NineMinds-huisstijl (afdrukken als pdf)
  // =====================================================================
  const TYPES = { black: 'Black box (geen voorkennis)', grey: 'Grey box (een gewoon account en basisinformatie)', white: 'White box (broncode, documentatie en beheertoegang)' };
  function fmtDate(s) { if (!s) return '—'; const d = new Date(s + 'T12:00:00'); return isNaN(d) ? s : d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function docShell(kind, e, crumbsLabel) {
    const root = $('#app'); root.innerHTML = '';
    const wrap = el('section', { class: 'roomview wrap hq hq-docpage' });
    wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ', '#/hq'], ['Werkplek', '#/hq/werkplek'], [e.name, '#/hq/werkplek/' + e.id], [crumbsLabel]]));
    const bar = el('div', { class: 'hq-docbar noprint' });
    wrap.append(bar);
    const doc = el('article', { class: 'nm-doc ' + kind });
    wrap.append(doc);
    root.append(wrap); A().renderFooter(root); window.scrollTo(0, 0);
    return { bar, doc };
  }
  function cover(doc, title, e, extra) {
    const p = profile();
    doc.append(el('header', { class: 'nm-cover' }, [
      el('div', { class: 'nm-cover-top' }, [markSvg('nm-mark'), el('div', {}, [el('div', { class: 'co', text: p.company || 'NineMinds' }), el('div', { class: 'stamp', text: (p.unit || 'Security') })]), el('div', { class: 'nm-class', text: 'Vertrouwelijk' })]),
      el('div', { class: 'nm-cover-main' }, [el('div', { class: 'stamp', text: title }), el('h1', { text: e.name }), el('p', { class: 'for', text: 'Voor ' + (e.client || 'de opdrachtgever') })]),
      el('dl', { class: 'nm-meta' }, [['Datum', fmtDate(today())], ['Versie', extra.version || '1.0'], ['Status', extra.status || 'Definitief'], ['Opgesteld door', [p.consultant, p.role].filter(Boolean).join(', ') || '—'], ['Organisatie', [p.company, p.city].filter(Boolean).join(', ')]].flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])),
    ]));
  }
  function renderReport(id) {
    const e = hq().eng.find((x) => x.id === id); if (!e) { A().go('#/hq/werkplek'); return; }
    const { bar, doc } = docShell('rpt', e, 'Rapport');
    const PH = (CS.hq && CS.hq.PHASES) || [];
    bar.append(el('button', { class: 'btn primary', onclick: () => window.print() }, [CS.icon('download', 16), el('span', { text: 'Afdrukken of opslaan als pdf' })]),
      el('button', { class: 'btn', onclick: () => download('rapport-' + e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.md', CS.hqReport(e), 'text/markdown') }, [CS.icon('note', 16), el('span', { text: 'Markdown' })]),
      CS.hqMentor && CS.hqMentor.ready() ? el('a', { class: 'btn', href: '#/hq/mentor/samenvatting/' + e.id }, [CS.icon('mentor', 16), el('span', { text: e.mgmt ? 'Samenvatting opnieuw laten schrijven' : 'Samenvatting door de mentor' })]) : null,
      el('a', { class: 'btn', href: '#/hq/werkplek/' + e.id }, [CS.icon('arrowLeft', 16), el('span', { text: 'Terug naar de opdracht' })]));
    const fs = (e.findings || []).slice().sort((a, b) => (+b.cvss || 0) - (+a.cvss || 0));
    cover(doc, 'Rapport penetratietest', e, { status: fs.some((f) => !f.desc || !f.fix) ? 'Concept' : 'Definitief' });
    const worst = fs[0] ? SEV(+fs[0].cvss || 0) : null;
    const sec = (n, t, kids) => el('section', { class: 'nm-sec' }, [el('h2', {}, [el('span', { class: 'no', text: n }), el('span', { text: t })])].concat(kids));
    const c = {}; fs.forEach((f) => { const s = SEV(+f.cvss || 0); c[s] = (c[s] || 0) + 1; });
    doc.append(sec('1', 'Managementsamenvatting', [
      el('div', { class: 'nm-verdict' }, [el('div', { class: 'stamp', text: 'Totaalbeeld' }), el('div', { class: 'v' + (worst === 'Kritiek' || worst === 'Hoog' ? ' hot' : ''), text: worst ? worst : 'Geen bevindingen' })]),
      ...(e.mgmt ? String(e.mgmt).split(/\n\s*\n/).map((t) => el('p', { text: t.replace(/\s*\n\s*/g, ' ').trim() })).filter((p) => p.textContent) : [el('p', { text: fs.length ? (profile().company || 'NineMinds') + ' heeft ' + (e.client ? e.client + ' ' : 'de omgeving ') + 'getest en ' + fs.length + ' bevindingen gedaan: ' + SEVS.filter((s) => c[s]).map((s) => c[s] + ' ' + s.toLowerCase()).join(', ') + '. ' + (fs[0] ? 'De ernstigste is "' + (fs[0].title || 'zonder titel') + '"' + (fs[0].impact ? ': ' + fs[0].impact.replace(/\s+/g, ' ').slice(0, 220) : '.') : '') : 'Binnen de scope zijn geen kwetsbaarheden gevonden. Dat zegt iets over deze test in deze periode, niet dat de omgeving foutloos is.' })]),
      fs.length ? sevBar(fs) : null,
      fs.length && !e.mgmt ? el('p', { text: 'Advies: los de bevindingen met ernst kritiek en hoog direct op, plan middel binnen dertig dagen, en laat daarna een hertest doen.' }) : null,
    ].filter(Boolean)));
    doc.append(sec('2', 'Opdracht en scope', [
      el('dl', { class: 'nm-meta wide' }, [['Opdrachtgever', e.client || '—'], ['Soort test', TYPES[e.type] || 'Niet vastgelegd'], ['Testvenster', (e.from ? fmtDate(e.from) : '—') + ' tot en met ' + (e.to ? fmtDate(e.to) : '—')], ['Bron-IP tester', e.srcip || '—']].flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])),
      el('h3', { text: 'Binnen scope' }), el('pre', { class: 'nm-pre', text: (e.scope || []).filter((s) => !s.startsWith('!')).join('\n') || '(niet vastgelegd)' }),
      (e.scope || []).some((s) => s.startsWith('!')) ? el('h3', { text: 'Uitgesloten' }) : null, (e.scope || []).some((s) => s.startsWith('!')) ? el('pre', { class: 'nm-pre', text: e.scope.filter((s) => s.startsWith('!')).map((s) => s.slice(1)).join('\n') }) : null,
    ].filter(Boolean)));
    doc.append(sec('3', 'Aanpak', [el('p', { text: 'De test volgde de fasen voorbereiding, verkenning, enumeratie, toegang, rechten en beweging, en afronding, in lijn met PTES en de OWASP Web Security Testing Guide. Elke kwetsbaarheid is bevestigd met een onschuldig bewijs; er is niet meer data bekeken dan nodig.' }),
      el('ul', { class: 'nm-checks' }, PH.map(([ph, items]) => { const done = items.filter((_, i) => e.checks && e.checks[i + '@' + items[0]]).length; return el('li', {}, [el('strong', { text: ph }), el('span', { class: 'num', text: done + '/' + items.length + ' stappen' })]); }))]));
    doc.append(sec('4', 'Overzicht', [el('h3', { text: 'Netwerk' }), el('div', { class: 'nm-screen' }, netmap(e, { animate: false })), el('h3', { text: 'Risico per host' }), riskGrid(e),
      fs.length ? el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, ['#', 'Bevinding', 'Ernst', 'CVSS', 'Host', 'Status'].map((x) => el('th', { text: x })))), el('tbody', {}, fs.map((f, i) => el('tr', {}, [el('td', { class: 'num', text: String(i + 1) }), el('td', { text: f.title || '—' }), el('td', {}, el('span', { class: 'hq-sev s-' + SEV(+f.cvss || 0).toLowerCase(), text: SEV(+f.cvss || 0) })), el('td', { class: 'num', text: f.cvss || '—' }), el('td', { class: 'num', text: f.host || '—' }), el('td', { text: f.status || 'Open' })])))]) : null].filter(Boolean)));
    doc.append(sec('5', 'Bevindingen', fs.length ? fs.map((f, i) => el('div', { class: 'nm-finding' }, [
      el('div', { class: 'nm-fhead' }, [el('span', { class: 'num', text: '5.' + (i + 1) }), el('h3', { text: f.title || 'Bevinding zonder titel' }), el('span', { class: 'hq-sev s-' + SEV(+f.cvss || 0).toLowerCase(), text: SEV(+f.cvss || 0) + ' · ' + (f.cvss || '?') })]),
      el('dl', { class: 'nm-meta wide' }, [['Host', f.host || '—'], ['CVSS-vector', f.vector || '—'], ['Status', f.status || 'Open']].flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { class: k === 'CVSS-vector' ? 'num' : '', text: v })])),
      el('h4', { text: 'Beschrijving en reproductie' }), el('p', { class: 'pre', text: f.desc || 'Nog in te vullen.' }),
      el('h4', { text: 'Impact' }), el('p', { class: 'pre', text: f.impact || 'Nog in te vullen.' }),
      el('h4', { text: 'Advies' }), el('p', { class: 'pre', text: f.fix || 'Nog in te vullen.' }),
    ])) : [el('p', { text: 'Geen bevindingen.' })]));
    if ((e.hosts || []).length) doc.append(sec('B', 'Bijlage: onderzochte hosts', [el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, ['IP', 'Naam', 'Besturingssysteem', 'Open poorten'].map((x) => el('th', { text: x })))), el('tbody', {}, e.hosts.map((h) => el('tr', {}, [el('td', { class: 'num', text: h.ip || '' }), el('td', { text: h.name || '' }), el('td', { text: h.os || '' }), el('td', { class: 'num', text: h.ports || '' })])))])]));
    doc.append(el('footer', { class: 'nm-docfoot' }, [markSvg('nm-mark'), el('span', { text: (profile().company || 'NineMinds') + ' · Vertrouwelijk · ' + e.name })]));
  }

  // =====================================================================
  //  Opdrachtbevestiging met vrijwaring (sjabloon)
  // =====================================================================
  function renderRoE(id) {
    const e = hq().eng.find((x) => x.id === id); if (!e) { A().go('#/hq/werkplek'); return; }
    const p = profile();
    const { bar, doc } = docShell('roe', e, 'Opdrachtbevestiging');
    bar.append(el('button', { class: 'btn primary', onclick: () => window.print() }, [CS.icon('download', 16), el('span', { text: 'Afdrukken of opslaan als pdf' })]), el('a', { class: 'btn', href: '#/hq/werkplek/' + e.id }, [CS.icon('arrowLeft', 16), el('span', { text: 'Terug naar de opdracht' })]));
    bar.append(el('div', { class: 'callout warn', style: 'flex-basis:100%' }, [el('p', { text: 'Een sjabloon, geen juridisch advies. Laat de tekst voor echte opdrachten één keer toetsen door een jurist, en leg aansprakelijkheid vast in je algemene voorwaarden.' })]));
    cover(doc, 'Opdrachtbevestiging en vrijwaring', e, { status: 'Ter ondertekening' });
    const sec = (n, t, kids) => el('section', { class: 'nm-sec' }, [el('h2', {}, [el('span', { class: 'no', text: n }), el('span', { text: t })])].concat(kids));
    const inS = (e.scope || []).filter((s) => !s.startsWith('!')), outS = (e.scope || []).filter((s) => s.startsWith('!')).map((s) => s.slice(1));
    doc.append(sec('1', 'Partijen', [el('p', { text: (e.client || '[opdrachtgever]') + ', hierna "opdrachtgever", en ' + (p.company || 'NineMinds') + (p.kvk ? ' (KvK ' + p.kvk + ')' : '') + (p.city ? ', gevestigd te ' + p.city : '') + ', hierna "' + (p.company || 'NineMinds') + '", vertegenwoordigd door ' + (p.consultant || '[naam]') + '.' })]));
    doc.append(sec('2', 'Doel', [el('p', { text: 'Opdrachtgever geeft ' + (p.company || 'NineMinds') + ' opdracht de beveiliging van de hieronder genoemde systemen te testen door ze aan te vallen zoals een kwaadwillende dat zou doen, binnen de grenzen van deze bevestiging, met als doel kwetsbaarheden te vinden en te rapporteren zodat opdrachtgever ze kan oplossen.' })]));
    doc.append(sec('3', 'Scope', [el('dl', { class: 'nm-meta wide' }, [['Soort test', TYPES[e.type] || '[black, grey of white box]']].flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])),
      el('h3', { text: 'Binnen scope' }), el('pre', { class: 'nm-pre', text: inS.join('\n') || '[systemen, adressen, URL\'s]' }), el('h3', { text: 'Uitdrukkelijk buiten scope' }), el('pre', { class: 'nm-pre', text: outS.join('\n') || 'Alle systemen die hierboven niet staan, en systemen van derden (hosting, SaaS) zonder hun schriftelijke toestemming.' }),
      el('p', { text: 'Opdrachtgever verklaart bevoegd te zijn deze opdracht te geven voor alle systemen binnen scope. Voor systemen die door een derde worden beheerd, zorgt opdrachtgever vooraf voor schriftelijke toestemming van die derde.' })]));
    doc.append(sec('4', 'Testvenster en contact', [el('dl', { class: 'nm-meta wide' }, [['Testvenster', (e.from ? fmtDate(e.from) : '[datum]') + ' tot en met ' + (e.to ? fmtDate(e.to) : '[datum]')], ['Bron-IP van de tester', e.srcip || '[IP-adres]'], ['Contact opdrachtgever', e.contact || '[naam, telefoon]'], ['Bereikbaar bij een incident', e.emergency || '[24/7-nummer]'], ['Contact ' + (p.company || 'NineMinds'), [p.consultant, p.phone, p.email].filter(Boolean).join(', ') || '[naam, telefoon]']].flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])),
      el('p', { text: 'Ziet een van beide partijen tijdens de test een verstoring of een aanwijzing voor een echte inbraak van een derde, dan stopt de test en wordt de ander direct gebeld.' })]));
    doc.append(sec('5', 'Spelregels', [el('ul', {}, ['Geen aanvallen die de beschikbaarheid bewust aantasten (denial of service), tenzij hierboven anders afgesproken.', 'Geen social engineering, phishing of fysieke toegang, tenzij hierboven anders afgesproken.', 'Een kwetsbaarheid wordt bevestigd met een onschuldig bewijs. Er wordt niet meer data ingezien of gekopieerd dan daarvoor nodig is; persoonsgegevens worden niet bewaard.', 'Accounts, bestanden en hulpmiddelen die tijdens de test zijn geplaatst, worden na afloop verwijderd en in het rapport vermeld.', 'Een kritieke kwetsbaarheid wordt direct gemeld, niet pas in het rapport.', 'Testgegevens en het rapport worden versleuteld bewaard en na [termijn] verwijderd.'].map((t) => el('li', { text: t })))]));
    doc.append(sec('6', 'Vrijwaring', [el('p', { text: 'Opdrachtgever geeft ' + (p.company || 'NineMinds') + ' en de door haar ingezette personen toestemming om binnen de scope en het testvenster toegang te verkrijgen tot de genoemde systemen, ook waar dat zonder deze toestemming strafbaar zou zijn (onder meer artikel 138ab Wetboek van Strafrecht). Opdrachtgever zal geen aangifte doen of schadevergoeding vorderen voor handelingen die binnen deze bevestiging zijn verricht, behoudens opzet of grove schuld.' })]));
    doc.append(sec('7', 'Ondertekening', [el('div', { class: 'nm-sign' }, [[e.client || 'Opdrachtgever', 'Naam en functie'], [p.company || 'NineMinds', p.consultant || 'Naam en functie']].map(([a, b]) => el('div', {}, [el('div', { class: 'stamp', text: a }), el('div', { class: 'line' }), el('div', { class: 'found-note', text: b }), el('div', { class: 'line short' }), el('div', { class: 'found-note', text: 'Datum en plaats' })])))]));
    doc.append(el('footer', { class: 'nm-docfoot' }, [markSvg('nm-mark'), el('span', { text: (p.company || 'NineMinds') + ' · Opdrachtbevestiging · ' + e.name })]));
  }

  // =====================================================================
  //  De briefing: wat is vandaag de beste volgende stap?
  // =====================================================================
  function briefing() {
    const out = []; const h = hq(); const st = A().store();
    const add = (prio, title, text, href, label) => out.push({ prio, title, text, href, label });
    const open = h.eng.filter((e) => (e.findings || []).length || (e.hosts || []).length);
    // Professioneel eerst: werken zonder opdracht en scope is het grootste risico.
    open.forEach((e) => { const prep = (CS.hq.PHASES[0][1]).slice(0, 2).every((_, i) => e.checks && e.checks[i + '@' + CS.hq.PHASES[0][1][0]]); if (!prep && (e.findings || []).length) add(100, 'Eerst je opdracht op orde', '"' + e.name + '" heeft bevindingen, maar de schriftelijke opdracht en scope zijn niet afgevinkt. Zonder die twee is een test geen test. Maak de opdrachtbevestiging.', '#/hq/roe/' + e.id, 'Opdrachtbevestiging'); });
    h.eng.forEach((e) => { const k = (e.findings || []).filter((f) => (+f.cvss || 0) >= 9 && (f.status || 'Open') === 'Open').length; if (k) add(90, 'Kritiek: direct melden', k + ' kritieke bevinding' + (k > 1 ? 'en' : '') + ' in "' + e.name + '" staat nog open. Een kritieke bevinding meld je meteen aan je contactpersoon, niet pas in het rapport.', '#/hq/werkplek/' + e.id, 'Naar de opdracht'); });
    h.eng.forEach((e) => { const m = (e.findings || []).filter((f) => !f.impact || !f.fix).length; if (m) add(60, 'Maak je bevindingen af', m + ' bevinding' + (m > 1 ? 'en' : '') + ' in "' + e.name + '" mist impact of advies. Een bevinding zonder advies is voor de klant een probleem zonder oplossing.', '#/hq/werkplek/' + e.id, 'Aanvullen'); });
    const due = A().srsDue ? A().srsDue().length : 0;
    if (due) add(70, 'Herhaal wat je fout had', due + (due === 1 ? ' vraag staat' : ' vragen staan') + ' klaar. Herhalen op het juiste moment kost minuten en bespaart uren opnieuw leren.', '#/herhalen', 'Herhaal nu');
    const c = CS.hq.career();
    const g = h.goal;
    if (g && g.cert && g.date) {
      const days = Math.ceil((new Date(g.date) - new Date(today())) / 864e5);
      const mi = ({ eJPT: 1, PNPT: 2, OSCP: 3 })[g.cert] != null ? ({ eJPT: 1, PNPT: 2, OSCP: 3 })[g.cert] : 4;
      const left = []; CS.hq.MILESTONES.slice(0, mi + 1).forEach((m) => m.rooms.forEach((id) => { const r = A().rooms().find((x) => x.id === id); if (r && !A().roomDone(r) && !left.includes(r)) left.push(r); }));
      const perWeek = days > 0 ? left.length / (days / 7) : Infinity;
      if (left.length && perWeek > 4) add(80, 'Je tempo naar ' + g.cert + ' is te hoog', 'Nog ' + left.length + ' rooms in ' + Math.max(0, days) + ' dagen: ' + (isFinite(perWeek) ? perWeek.toFixed(1).replace('.', ',') : 'te veel') + ' per week. Verschuif je datum of maak er een vast blok van in je agenda.', '#/hq', 'Doel aanpassen');
    }
    if (c.next) add(50, 'Volgende room', c.next.title + '. ' + (c.next.summary || '').split('. ')[0] + '.', '#/room/' + c.next.id, 'Start');
    const DOMS = CS.hq.DOMAINS.map((d) => { const rs = d.rooms.map((id) => A().rooms().find((r) => r.id === id)).filter(Boolean); return { d, p: rs.length ? rs.reduce((n, r) => n + A().roomProgress(r), 0) / rs.length : 0, nxt: rs.find((r) => !A().roomDone(r)) }; });
    const avg = DOMS.reduce((n, x) => n + x.p, 0) / DOMS.length; const weak = DOMS.slice().sort((a, b) => a.p - b.p)[0];
    if (weak && weak.nxt && avg > 0.1 && weak.p < avg - 0.2) add(55, 'Gat in je basis: ' + weak.d.k.toLowerCase(), 'Gemiddeld sta je op ' + Math.round(avg * 100) + '%, in ' + weak.d.k.toLowerCase() + ' op ' + Math.round(weak.p * 100) + '%. Op een examen en in een opdracht valt dat als eerste op.', '#/room/' + weak.nxt.id, weak.nxt.title);
    const last = h.log.map((x) => x.date).sort().pop();
    const since = last ? Math.floor((new Date(today()) - new Date(last)) / 864e5) : null;
    if (c.p > 0.15 && (since == null || since > 7)) add(45, 'Tijd voor een echte machine', since == null ? 'Je hebt nog geen machine gelogd. Kies een makkelijke Linux-box op een oefenplatform en schrijf na afloop je les op.' : 'Je laatste machine is ' + since + ' dagen geleden. Ritme wint van volume: één per week.', '#/hq/oefenlog', 'Oefenlog');
    if (h.log.length >= 5) { const win = h.log.filter((x) => x.os === 'Windows' || x.os === 'Active Directory').length; if (win / h.log.length < 0.3) add(40, 'Meer Windows en AD', 'Maar ' + win + ' van je ' + h.log.length + ' machines zijn Windows of AD. In de praktijk en op OSCP is Active Directory een groot deel van het werk.', '#/hq/tool/attackpath', 'Aanvalspaden'); }
    if (!(h.profile && h.profile.consultant)) add(20, 'Zet je naam op je werk', 'Vul je bedrijfsprofiel in; je rapporten en opdrachtbevestigingen komen dan van ' + ((h.profile && h.profile.company) || 'NineMinds') + ', met jou als consultant.', '#/hq/bedrijf', 'Bedrijfsprofiel');
    if (!st.act || !st.act[today()]) add(10, 'Een kwartier vandaag', 'Je hebt vandaag nog niets gedaan. Doe de dagpuzzel of vijf vragen: een reeks bouw je per dag.', '#/puzzel', 'Dagpuzzel');
    return out.sort((a, b) => b.prio - a.prio);
  }

  CS.hqPro = { fx, netmap, sevBar, riskGrid, briefing, profile, markSvg, renderProfile, renderReport, renderRoE, docShell, cover, fmtDate, download };
})();
