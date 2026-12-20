/* ======================================================================
   NineMinds Cyber Dojo — Hacker HQ, verkenning en geheimen
   Drie labs die analyseren en verklaren, niets aanvallen:
   - ctrecon:    subdomeinen uit certificaatlogs (crt.sh-export of hostlijst)
   - mailauth:   SPF, DMARC en DKIM lezen en beoordelen op spoofing
   - secretscan: gelekte sleutels en wachtwoorden vinden in code en logs
   Alles draait in de browser: geen netwerkverzoeken, invoer blijft lokaal.
   Zie docs/adr/0004-offensieve-oefenranges.md voor de ethische grens.
   ====================================================================== */
(function () {
  'use strict';
  const CS = window.CS;
  const { el } = CS.util;
  CS.hackerData = CS.hackerData || {};

  function shell(title, bodyNode) {
    const box = el('div', { class: 'lab' });
    box.append(el('div', { class: 'lab-head' }, el('span', { class: 'title', html: title })), el('div', { class: 'lab-body' }, bodyNode));
    return box;
  }
  const icon = (n, s) => (CS.icon ? CS.icon(n, s) : null);
  const verdict = (ok, text) => el('span', { class: 'hq-verdict ' + (ok === true ? 'ok' : ok === false ? 'no' : 'mid') }, [icon(ok === true ? 'check' : ok === false ? 'cross' : 'chevron', 15), el('span', { text })]);
  const stat = (n, l) => (CS.api && CS.api.stat ? CS.api.stat(n, l) : el('div', { class: 'stat' }, [el('div', { class: 'n', text: n }), el('div', { class: 'l', text: l })]));
  const copy = (txt, btn) => { if (CS.copyText) CS.copyText(txt, btn); };
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const SEV_ORDER = { Kritiek: 0, Hoog: 1, Middel: 2, Laag: 3, Info: 4 };

  // =====================================================================
  //  Lab: subdomeinen uit certificaatlogs (Certificate Transparency)
  // =====================================================================
  const CT_TAGS = [
    { id: 'staging', label: 'staging', env: true, re: /^(staging|stage|stag|stg|preprod|preproductie)$/, why: 'Een staging-omgeving lijkt op productie maar wordt vaak minder goed beheerd en draait soms met echte data.' },
    { id: 'acc', label: 'acc/uat', env: true, re: /^(acc|acceptatie|acceptance|uat)$/, why: 'Acceptatie draait vaak met kopieën van productiedata en zwakkere toegangscontrole.' },
    { id: 'test', label: 'test', env: true, re: /^(test|tst|testing|qa)$/, why: 'Testomgevingen hebben vaak standaardwachtwoorden, debugmodus aan of oude versies.' },
    { id: 'dev', label: 'dev', env: true, re: /^(dev|develop|development|ontw|ontwikkel|sandbox)$/, why: 'Ontwikkelomgevingen lekken vaak broncode, foutmeldingen en geheimen.' },
    { id: 'admin', label: 'admin', re: /^(admin|administrator|beheer|manage|mgmt|cpanel|panel|dashboard|backoffice|cms)$/, why: 'Een beheerinterface hoort niet open op internet te staan, of alleen achter VPN en MFA.' },
    { id: 'vpn', label: 'vpn/remote', re: /^(vpn|sslvpn|remote|citrix|rdweb|rdp|gateway|gw|fortigate|anyconnect|globalprotect|ra)$/, why: 'Toegang op afstand is een veelgebruikte ingang: controleer versie, bekende kwetsbaarheden en MFA.' },
    { id: 'intranet', label: 'intranet', re: /^(intranet|intra|internal|intern|corp|sharepoint|wiki|confluence)$/, why: 'Interne diensten die toch een publiek certificaat hebben, staan mogelijk vanaf internet open.' },
    { id: 'ci', label: 'ci/git', re: /^(jenkins|ci|cd|git|gitlab|gitea|github|build|builds|jira|bamboo|teamcity|argo|argocd|drone|sonar|sonarqube|nexus|artifactory|registry|harbor)$/, why: 'Bouwstraten en coderepositories bevatten broncode en geheimen; een lek hier raakt alles wat ze uitrollen.' },
    { id: 'backup', label: 'backup', re: /^(backup|backups|bak|bkp|veeam|nas|storage|dump)$/, why: 'Back-upsystemen bevatten alle data in één keer en zijn een doelwit van ransomwaregroepen.' },
    { id: 'old', label: 'oud/legacy', re: /^(old|legacy|oud|oude|archive|archief|deprecated|v1|classic)$/, why: 'Oude systemen worden vaak vergeten en niet meer gepatcht.' },
    { id: 'api', label: 'api', re: /^(api|apis|graphql|rest|ws|soap)$/, why: 'API\'s geven vaak direct toegang tot data; let op autorisatie per object (BOLA/IDOR).' },
    { id: 'mail', label: 'mail', re: /^(mail|smtp|imap|pop|pop3|mx|webmail|owa|autodiscover|exchange|mta|mta-sts|mailgw)$/, why: 'Maildiensten zijn doel van wachtwoordaanvallen en phishing; controleer ook SPF, DMARC en DKIM.' },
  ];
  const ENV_ORDER = ['staging', 'acc', 'test', 'dev'];
  const TWO_LEVEL = /^(co|com|org|net|gov|ac|edu|nm)\.[a-z]{2,4}$/;

  function hostTags(host) {
    const toks = host.toLowerCase().split(/[.\-_]/).flatMap((t) => [t, t.replace(/\d+$/, '')]).filter(Boolean);
    return CT_TAGS.filter((t) => toks.some((x) => t.re.test(x))).map((t) => t.id);
  }
  function issuerShort(s) {
    if (!s) return '';
    const o = /(?:^|,\s*)O="?([^,"]+)"?/.exec(s); const cn = /(?:^|,\s*)CN="?([^,"]+)"?/.exec(s);
    if (o && cn && cn[1].length < 14) return o[1].trim() + ' ' + cn[1].trim();
    return (o ? o[1] : cn ? cn[1] : s).trim();
  }
  const validHost = (h) => /^(\*\.)?([a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9_])?\.)+[a-z][a-z0-9-]{0,62}$/.test(h);
  function guessApex(names) {
    const cnt = {};
    names.forEach((n) => { const p = n.split('.'); let s = p.slice(-2).join('.'); if (TWO_LEVEL.test(s) && p.length > 2) s = p.slice(-3).join('.'); cnt[s] = (cnt[s] || 0) + 1; });
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    return top ? top[0] : '';
  }
  /** Leest een crt.sh-JSON-export of een platte lijst hostnamen. Geeft { entries:[{names, nb, na, issuer}], mode }. */
  function parseCt(text) {
    const t = String(text || '').trim();
    if (!t) return { entries: [], mode: 'leeg' };
    if (/^\[/.test(t)) {
      try {
        const arr = JSON.parse(t);
        if (Array.isArray(arr)) {
          return { mode: 'json', entries: arr.filter((o) => o && typeof o === 'object').map((o) => ({
            names: String(o.name_value || o.common_name || '').split(/\s+/).filter(Boolean),
            nb: o.not_before || '', na: o.not_after || '', issuer: issuerShort(o.issuer_name || ''),
          })) };
        }
      } catch (e) { /* geen geldige JSON: val terug op tekst */ }
    }
    const names = (t.match(/(?:\*\.)?(?:[A-Za-z0-9_](?:[A-Za-z0-9_-]{0,61}[A-Za-z0-9_])?\.)+[A-Za-z][A-Za-z0-9-]{1,62}/g) || []);
    return { mode: 'lijst', entries: names.map((n) => ({ names: [n], nb: '', na: '', issuer: '' })) };
  }
  /** Ordent de hosts: uniek, wildcards apart, labels, geldig of verlopen per laatste not_after. */
  function analyseCt(text, now) {
    const P = parseCt(text); const nowT = (now ? new Date(now) : new Date()).getTime();
    const map = new Map();
    P.entries.forEach((e) => {
      const seen = new Set();
      e.names.forEach((raw) => {
        const n = raw.toLowerCase().replace(/\.$/, '');
        if (!validHost(n) || seen.has(n)) return; seen.add(n);
        const wild = n.startsWith('*.'); const name = wild ? n.slice(2) : n; const key = (wild ? '*' : '') + name;
        let h = map.get(key);
        if (!h) { h = { name, wild, certs: 0, first: '', last: '', issuers: {} }; map.set(key, h); }
        h.certs++;
        const nb = String(e.nb).slice(0, 10), na = String(e.na).slice(0, 10);
        if (nb && (!h.first || nb < h.first)) h.first = nb;
        if (na && (!h.last || na > h.last)) h.last = na;
        if (e.issuer) h.issuers[e.issuer] = (h.issuers[e.issuer] || 0) + 1;
      });
    });
    const all = Array.from(map.values());
    const apex = guessApex(all.map((h) => h.name));
    const apexDepth = apex ? apex.split('.').length : 0;
    all.forEach((h) => {
      h.tags = hostTags(apex && h.name.endsWith('.' + apex) ? h.name.slice(0, -apex.length - 1) : (h.name === apex ? '' : h.name));
      h.env = ENV_ORDER.find((x) => h.tags.includes(x)) || '';
      h.inApex = !!apex && (h.name === apex || h.name.endsWith('.' + apex));
      h.depth = h.inApex ? h.name.split('.').length - apexDepth : -1;
      h.status = !h.last ? 'onbekend' : new Date(h.last + 'T23:59:59Z').getTime() < nowT ? 'verlopen' : 'geldig';
      h.issuer = Object.entries(h.issuers).sort((a, b) => b[1] - a[1]).map((x) => x[0]).join(', ');
    });
    const sortFn = (a, b) => a.name.split('.').reverse().join('.').localeCompare(b.name.split('.').reverse().join('.'));
    const hosts = all.filter((h) => !h.wild).sort(sortFn);
    const wild = all.filter((h) => h.wild).sort(sortFn);
    return { mode: P.mode, certs: P.entries.length, apex, hosts, wild,
      expired: hosts.filter((h) => h.status === 'verlopen').length, tagged: hosts.filter((h) => h.tags.length).length };
  }
  function groupCt(hosts, by) {
    const g = new Map();
    const add = (k, h) => { if (!g.has(k)) g.set(k, []); g.get(k).push(h); };
    if (by === 'env') {
      const lab = { staging: 'Staging', acc: 'Acceptatie (acc/uat)', test: 'Test', dev: 'Ontwikkeling (dev)' };
      ENV_ORDER.forEach((e) => hosts.filter((h) => h.env === e).forEach((h) => add(lab[e], h)));
      hosts.filter((h) => !h.env).forEach((h) => add('Geen omgevingslabel (vaak productie)', h));
    } else {
      hosts.slice().sort((a, b) => (a.depth < 0 ? 99 : a.depth) - (b.depth < 0 ? 99 : b.depth)).forEach((h) => add(h.depth < 0 ? 'Ander domein' : h.depth === 0 ? 'Hoofddomein' : h.depth === 1 ? 'Niveau 1 (sub.domein)' : 'Niveau ' + h.depth + ' (dieper)', h));
    }
    return Array.from(g.entries());
  }
  function ctDemo() {
    const day = 864e5, t = Date.now();
    const d = (n) => new Date(t + n * day).toISOString().slice(0, 19);
    const LE = 'C=US, O=Let\'s Encrypt, CN=R11', LE2 = 'C=US, O=Let\'s Encrypt, CN=E6';
    const SE = 'C=GB, ST=Greater Manchester, L=Salford, O=Sectigo Limited, CN=Sectigo RSA Domain Validation Secure Server CA';
    const D = 'glazenhuis.nm.lab';
    const rows = [
      [D + '\nwww.' + D, -60, 30, LE], [D + '\nwww.' + D, -150, -60, LE], ['*.' + D, -200, 165, SE], ['mail.' + D + '\nautodiscover.' + D, -40, 50, LE],
      ['vpn.' + D, -20, 70, LE2], ['vpn.' + D, -110, -20, LE2], ['portal.' + D, -10, 80, LE], ['api.' + D, -30, 60, LE], ['api-staging.' + D, -45, 45, LE],
      ['staging.' + D, -400, -310, LE], ['acc.portal.' + D, -15, 75, LE], ['uat-api.' + D, -70, 20, LE], ['test.app.' + D, -500, -410, LE], ['dev.app.' + D, -90, 0 - 1, LE],
      ['*.dev.' + D, -90, 0 + 2, LE], ['jenkins.' + D, -800, -710, LE], ['git.' + D, -25, 65, LE], ['backup01.' + D, -650, -560, LE], ['old-www.' + D, -900, -810, SE],
      ['intranet.' + D + '\nlegacy.intranet.' + D, -365, -1, SE], ['admin.' + D, -5, 85, LE2], ['sso.' + D, -35, 55, LE],
    ];
    return '[\n' + rows.map(([n, a, b, iss], i) => JSON.stringify({ issuer_name: iss, common_name: n.split('\n')[0], name_value: n, id: 9100000 + i * 137, not_before: d(a), not_after: d(b) })).join(',\n') + '\n]';
  }
  CS.hackerData.ctRecon = { parse: parseCt, analyse: analyseCt, group: groupCt, tags: hostTags, demo: ctDemo };

  CS.registerLab('ctrecon', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '8', spellcheck: 'false', 'aria-label': 'crt.sh-JSON-export of lijst hostnamen' }); ta.value = cfg.input || ctDemo();
    const filter = el('input', { type: 'text', placeholder: 'bijv. api, staging, vpn', 'aria-label': 'Filter op hostnaam of label' });
    const S = { by: 'env' };
    const chips = el('div', { class: 'chip-row', role: 'group', 'aria-label': 'Groeperen' });
    [['env', 'Per omgeving'], ['depth', 'Per niveau']].forEach(([k, l]) => { const c = el('button', { class: 'chip' + (S.by === k ? ' on' : ''), type: 'button', 'aria-pressed': String(S.by === k), text: l }); c.addEventListener('click', () => { S.by = k; chips.querySelectorAll('.chip').forEach((x) => { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', String(x === c)); }); run(); }); chips.append(c); });
    const out = el('div', { 'aria-live': 'polite' });
    let lastList = [];
    const cpBtn = el('button', { class: 'btn small', type: 'button' }, [icon('copy', 16), el('span', { text: 'Kopieer lijst als tekst' })]);
    cpBtn.addEventListener('click', () => copy(lastList.join('\n'), cpBtn.lastChild));
    function matches(h, f) { if (!f) return true; const lab = h.tags.map((id) => (CT_TAGS.find((t) => t.id === id) || {}).label || id).join(' '); return (h.name + ' ' + h.tags.join(' ') + ' ' + lab + ' ' + h.status + ' ' + h.issuer).toLowerCase().includes(f); }
    function run() {
      const r = analyseCt(ta.value); out.innerHTML = '';
      if (!r.hosts.length && !r.wild.length) { lastList = []; out.append(el('p', { class: 'found-note', text: 'Plak een crt.sh-export (JSON) of een lijst hostnamen.' })); return; }
      const f = filter.value.trim().toLowerCase();
      const hs = r.hosts.filter((h) => matches(h, f)); const ws = r.wild.filter((h) => matches(h, f));
      lastList = Array.from(new Set(hs.map((h) => h.name).concat(ws.map((h) => h.name))));
      out.append(el('div', { class: 'stat-row' }, [stat(String(r.hosts.length), 'unieke hosts'), stat(String(r.wild.length), 'wildcards'), stat(String(r.certs), r.mode === 'json' ? 'certificaten' : 'regels gelezen'), stat(String(r.tagged), 'met label'), stat(String(r.expired), 'alleen verlopen certs')]));
      out.append(el('p', { class: 'found-note', text: (r.apex ? 'Hoofddomein (geschat): ' + r.apex + '. ' : '') + (r.mode === 'lijst' ? 'Platte lijst: geen datums of uitgevers bekend.' : 'Status volgt de laatste not_after: "verlopen" betekent dat er geen geldig certificaat meer is gezien, niet dat de host weg is.') + (f ? ' Filter: ' + hs.length + ' hosts en ' + ws.length + ' wildcards.' : '') }));
      const table = (list) => {
        const tb = el('tbody');
        list.forEach((h) => tb.append(el('tr', {}, [
          el('td', { class: 'num', text: h.name }),
          el('td', {}, h.tags.length ? h.tags.map((id) => el('span', { class: 'tag', style: 'margin:0 4px 4px 0', text: (CT_TAGS.find((t) => t.id === id) || {}).label || id })) : el('span', { class: 'found-note', style: 'margin:0', text: '—' })),
          el('td', { class: 'num', text: String(h.certs) }),
          el('td', { class: 'num', text: h.first || '—' }),
          el('td', {}, h.status === 'onbekend' ? el('span', { text: '—' }) : el('span', {}, [el('span', { text: h.status === 'verlopen' ? 'verlopen ' : 'geldig tot ' }), el('span', { class: 'num', text: h.last })])),
          el('td', { text: h.issuer || '—' }),
        ])));
        return el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, ['Host', 'Labels', 'Certs', 'Eerst gezien', 'Status', 'Uitgever'].map((x) => el('th', { text: x })))), tb]));
      };
      groupCt(hs, S.by).forEach(([k, list]) => out.append(el('h4', { text: k + ' (' + list.length + ')' }), table(list)));
      if (!hs.length) out.append(el('p', { class: 'found-note', text: 'Geen hosts die bij het filter passen.' }));
      if (ws.length) {
        out.append(el('h4', { text: 'Wildcards (' + ws.length + ')' }), el('p', { class: 'found-note', text: 'Bij een wildcard is "*." weggehaald. Zo\'n certificaat dekt elk subdomein op dat niveau, dus de echte namen erachter zie je niet in de logs. Zoek die via DNS of je scope-afspraken, niet door te raden op het doelwit.' }), table(ws));
      }
      const used = CT_TAGS.filter((t) => hs.some((h) => h.tags.includes(t.id)));
      if (used.length) out.append(el('h4', { text: 'Wat de labels betekenen' }), el('ul', { class: 'hq-checks' }, used.map((t) => el('li', {}, [el('span', { class: 'tag', text: t.label }), el('div', {}, el('p', { text: t.why }))]))));
      out.append(el('div', { class: 'callout warn' }, [el('p', { text: 'CT-logs zijn passief en openbaar: je raakt het doelwit niet aan. Maar een host vinden betekent niet dat hij in scope is. Leg de lijst eerst naast je opdrachtbevestiging (de scope-checker in je gereedschapskist) en test alleen wat daar expliciet in staat.' }), el('p', { text: 'Advies voor de klant: oude en vergeten hosts (verlopen certs, labels als oud, test, backup) uitzetten of achter VPN zetten, interne namen niet in publieke certificaten zetten (gebruik een interne CA of een wildcard), en de eigen CT-meldingen volgen (bijv. via een monitoringdienst) om onbekende certificaten op je domein te zien.' })]));
    }
    ta.addEventListener('input', run); filter.addEventListener('input', run);
    wrap.append(el('label', { text: 'Plak een crt.sh-JSON-export (crt.sh/?q=%.domein&output=json) of een platte lijst hostnamen. De voorbeelddata is verzonnen.' }), ta,
      el('label', { text: 'Filter (hostnaam, label, status of uitgever)' }), filter, chips, el('div', { class: 'hq-cmdrow' }, [el('span', { class: 'found-note', style: 'margin:0;flex:1', text: 'Kopieert de gefilterde hosts, één per regel, wildcards zonder "*.", voor de scope-checker.' }), cpBtn]), out);
    run();
    container.append(shell('<b>Subdomeinen uit certificaatlogs</b> — wat verraden publieke certificaten over een organisatie?', wrap));
  });

  // =====================================================================
  //  Lab: SPF, DMARC en DKIM
  // =====================================================================
  /** Leest TXT-records zoals dig ze toont (of alleen de waarden). */
  function parseTxt(text) {
    const recs = [];
    String(text || '').replace(/\r/g, '').split('\n').forEach((line) => {
      const l = line.trim(); if (!l || /^;/.test(l)) return;
      let owner = '', val = '';
      const m = /^(\S+)\s+(?:\d+\s+)?(?:IN\s+)?TXT\s+(.*)$/i.exec(l);
      const body = m ? m[2] : l;
      if (m) owner = m[1].toLowerCase().replace(/\.$/, '');
      const q = body.match(/"((?:[^"\\]|\\.)*)"/g);
      val = q ? q.map((s) => s.slice(1, -1).replace(/\\(.)/g, '$1')).join('') : body;
      val = val.trim(); if (!val) return;
      let kind = 'other';
      if (/^v=spf1(\s|$)/i.test(val)) kind = 'spf';
      else if (/^v=DMARC1\s*(;|$)/i.test(val) || /^_dmarc\./.test(owner)) kind = 'dmarc';
      else if (/^v=DKIM1\s*(;|$)/i.test(val) || /\._domainkey\./.test(owner) || /(^|;)\s*p=[A-Za-z0-9+/=]{0,}\s*(;|$)/.test(val) && /(^|;)\s*k=/.test(val)) kind = 'dkim';
      recs.push({ owner, val, kind, selector: (/^(.+)\._domainkey\./.exec(owner) || [])[1] || '' });
    });
    return recs;
  }
  const LOOKUP_MECH = { include: 1, a: 1, mx: 1, ptr: 1, exists: 1 };
  function analyseSpf(val) {
    const terms = val.trim().split(/\s+/).slice(1);
    const r = { terms: [], lookups: 0, all: null, redirect: '', issues: [] };
    terms.forEach((t) => {
      const mm = /^([+\-~?]?)([a-z0-9]+)([:=/].*)?$/i.exec(t);
      if (!mm) { r.issues.push({ ok: false, t: 'Onleesbaar deel: ' + t, d: 'Een SPF-record met een onleesbaar deel geeft een permerror: ontvangers negeren het hele record.', fix: 'Herschrijf het record volgens RFC 7208.' }); return; }
      const q = mm[1] || '+', mech = mm[2].toLowerCase(), arg = (mm[3] || '').replace(/^[:=]/, '');
      if (mech === 'redirect') { r.redirect = arg; r.lookups++; r.terms.push({ q: '', mech, arg }); return; }
      if (mech === 'exp') { r.terms.push({ q: '', mech, arg }); return; }
      if (!/^(all|include|a|mx|ptr|ip4|ip6|exists)$/.test(mech)) { r.issues.push({ ok: false, t: 'Onbekend mechanisme: ' + mech, d: 'Ontvangers geven hierop een permerror.', fix: 'Verwijder of corrigeer "' + t + '".' }); return; }
      if (LOOKUP_MECH[mech]) r.lookups++;
      if (mech === 'all') r.all = q;
      r.terms.push({ q, mech, arg });
      if (mech === 'ptr') r.issues.push({ ok: false, t: 'Mechanisme ptr', d: 'ptr is traag, onbetrouwbaar en volgens RFC 7208 af te raden; sommige ontvangers slaan het over.', fix: 'Vervang ptr door de echte ip4/ip6-reeksen of een include van je mailprovider.' });
      if ((mech === 'ip4' && /\/(\d+)$/.test(arg) && +RegExp.$1 < 16) || (mech === 'ip6' && /\/(\d+)$/.test(arg) && +RegExp.$1 < 32)) r.issues.push({ ok: false, t: 'Zeer breed adresbereik: ' + arg, d: 'Iedereen in dit bereik mag namens je domein mailen.', fix: 'Beperk tot de adressen van je eigen mailservers.' });
    });
    if (r.all === '+') r.issues.unshift({ ok: false, sev: 3, t: '+all (of "all" zonder teken)', d: 'Elke server ter wereld mag namens je domein mailen. Dit is erger dan geen SPF.', fix: 'Gebruik -all (hardfail) zodra al je verzenders in het record staan.' });
    else if (r.all === '?') r.issues.unshift({ ok: false, sev: 2, t: '?all (neutraal)', d: 'Niet-genoemde servers krijgen "neutral": ontvangers doen er niets mee. SPF beschermt dan niet.', fix: 'Ga via ~all naar -all.' });
    else if (r.all === '~') r.issues.unshift({ ok: null, sev: 1, t: '~all (softfail)', d: 'Niet-genoemde servers krijgen "softfail": vaak spam in plaats van weigeren. Acceptabel samen met DMARC p=reject, maar -all is de standaard.', fix: 'Gebruik -all; het Forum Standaardisatie en het NCSC adviseren -all.' });
    else if (r.all === '-') r.issues.unshift({ ok: true, t: '-all (hardfail)', d: 'Niet-genoemde servers falen. Goed.' });
    else if (!r.redirect) r.issues.unshift({ ok: false, sev: 2, t: 'Geen all-mechanisme', d: 'Zonder all of redirect is de standaard "neutral": niets wordt geweigerd.', fix: 'Sluit het record af met -all.' });
    else r.issues.unshift({ ok: null, t: 'redirect=' + r.redirect, d: 'Het beleid komt uit het record van ' + r.redirect + '; dat wordt hier niet opgehaald.', fix: 'Controleer dat record apart.' });
    const lk = { ok: r.lookups > 10 ? false : r.lookups >= 8 ? null : true, t: r.lookups + ' van maximaal 10 DNS-lookups (minimaal)', d: 'Geteld: include, a, mx, ptr, exists en redirect in dit record. Ketens van include (de includes binnen een include) worden niet opgevolgd, dus het echte aantal is meestal hoger.' + (r.lookups > 10 ? ' Boven de 10 geeft een permerror: SPF werkt dan helemaal niet.' : ''), fix: r.lookups >= 8 ? 'Haal ongebruikte includes weg, vervang a/mx door ip4/ip6, of laat je provider een plat record leveren. Controleer de echte telling met een tool die de keten volgt (bijv. internet.nl).' : '' };
    r.issues.push(lk);
    return r;
  }
  function tagMap(val) {
    const m = {}; val.split(';').forEach((p) => { const i = p.indexOf('='); if (i > 0) m[p.slice(0, i).trim().toLowerCase()] = p.slice(i + 1).trim(); });
    return m;
  }
  function analyseDmarc(val) {
    const m = tagMap(val); const issues = [];
    const p = (m.p || '').toLowerCase(), sp = (m.sp || '').toLowerCase(), pct = m.pct == null ? 100 : +m.pct;
    if (!/^(none|quarantine|reject)$/.test(p)) issues.push({ ok: false, sev: 3, t: 'Ongeldige of ontbrekende p=', d: 'Zonder geldig beleid negeren ontvangers het DMARC-record.', fix: 'Zet p=quarantine of p=reject.' });
    else if (p === 'none') issues.push({ ok: false, sev: 3, t: 'p=none (alleen meten)', d: 'Ontvangers rapporteren, maar laten vervalste mail gewoon door. Iedereen kan mail sturen met jouw domein in het Van-veld.', fix: 'Lees eerst de rua-rapporten, zet alle legitieme verzenders in SPF en DKIM, en ga dan via p=quarantine naar p=reject.' });
    else if (p === 'quarantine') issues.push({ ok: null, sev: 1, t: 'p=quarantine', d: 'Vervalste mail gaat naar de spammap: een stuk beter, maar nog niet geweigerd.', fix: 'Ga naar p=reject (de norm van Forum Standaardisatie voor de overheid).' });
    else issues.push({ ok: true, t: 'p=reject', d: 'Ontvangers weigeren mail die SPF en DKIM niet uitgelijnd haalt. Goed.' });
    if (pct < 100 && p !== 'none') issues.push({ ok: false, sev: 2, t: 'pct=' + pct, d: 'Het beleid geldt maar voor ' + pct + '% van de vervalste mail; de rest wordt behandeld als p=none (lager beleid).', fix: 'Zet pct=100 of laat pct weg.' });
    else if (pct < 100) issues.push({ ok: null, t: 'pct=' + pct, d: 'Bij p=none heeft pct geen effect.', fix: '' });
    if (sp === 'none' && p && p !== 'none') issues.push({ ok: false, sev: 2, t: 'sp=none', d: 'Subdomeinen (bijv. factuur.jouwdomein) zijn nog vrij te vervalsen.', fix: 'Laat sp weg (dan geldt p) of zet sp=reject.' });
    if (!m.rua) issues.push({ ok: false, sev: 1, t: 'Geen rua (geen rapporten)', d: 'Je ziet niet wie er namens je domein mailt, dus je kunt niet veilig naar reject.', fix: 'Voeg rua=mailto:... toe, naar een eigen adres of een DMARC-dienst.' });
    else issues.push({ ok: true, t: 'rua=' + m.rua, d: 'Je krijgt dagelijkse overzichtsrapporten. Een extern adres op een ander domein moet dat zelf toestaan (een _report._dmarc-record).' });
    if (m.ruf) issues.push({ ok: null, t: 'ruf=' + m.ruf, d: 'Foutrapporten kunnen persoonsgegevens bevatten (stukken van mails). Weinig ontvangers sturen ze nog.', fix: 'Gebruik ruf alleen met een doel en een verwerkersafspraak (AVG).' });
    const ad = (m.adkim || 'r').toLowerCase(), as = (m.aspf || 'r').toLowerCase();
    issues.push({ ok: true, t: 'Uitlijning: adkim=' + ad + ', aspf=' + as, d: (ad === 's' || as === 's' ? 'Strikt: het domein moet exact gelijk zijn. Veiliger, maar controleer dat al je verzenders dat halen.' : 'Relaxed (standaard): een subdomein van hetzelfde hoofddomein telt ook. Prima voor de meeste organisaties.') });
    return { tags: m, p, sp, pct, issues };
  }
  function analyseDkim(rec) {
    const m = tagMap(rec.val); const issues = [];
    const k = (m.k || 'rsa').toLowerCase(); const p = (m.p || '').replace(/\s+/g, '');
    let bits = 0;
    if (!('p' in m)) issues.push({ ok: false, sev: 1, t: 'Geen p= in het record', d: 'Dit is geen geldig DKIM-record.', fix: 'Controleer de selector en de waarde bij je mailprovider.' });
    else if (!p) issues.push({ ok: null, t: 'Lege p= (sleutel ingetrokken)', d: 'Deze selector is bewust ingetrokken: handtekeningen ermee falen. Prima voor een oude sleutel.', fix: 'Laat staan of verwijder; zorg dat een andere selector actief is.' });
    else if (k === 'ed25519') issues.push({ ok: true, t: 'Ed25519-sleutel', d: 'Moderne, sterke sleutel. Niet alle ontvangers controleren Ed25519; teken daarom ook met RSA 2048.' });
    else {
      const pad = (p.match(/=+$/) || [''])[0].length; const bytes = Math.floor(p.length * 3 / 4) - pad;
      const raw = (bytes - (p.startsWith('MII') || p.startsWith('MIG') ? 36 : 10)) * 8;
      bits = [512, 768, 1024, 1536, 2048, 3072, 4096].reduce((b, x) => (Math.abs(x - raw) < Math.abs(b - raw) ? x : b), 1024);
      if (bits <= 768) issues.push({ ok: false, sev: 3, t: 'RSA ongeveer ' + bits + ' bit', d: 'Zo kort is te kraken: dan kan een aanvaller geldig ondertekende mail namens je sturen.', fix: 'Maak direct een nieuwe sleutel van 2048 bit en trek deze in (p= leeg).' });
      else if (bits <= 1024) issues.push({ ok: false, sev: 2, t: 'RSA ongeveer ' + bits + ' bit', d: '1024 bit geldt als zwak en wordt door NCSC en internet.nl afgeraden.', fix: 'Roteer naar 2048 bit: nieuwe selector publiceren, mailserver laten tekenen, oude selector daarna intrekken.' });
      else issues.push({ ok: true, t: 'RSA ongeveer ' + bits + ' bit', d: 'Voldoende lang.' });
    }
    if (/y/.test(m.t || '')) issues.push({ ok: null, t: 't=y (testmodus)', d: 'Ontvangers mogen DKIM-fouten van deze selector negeren.', fix: 'Haal t=y weg als de sleutel werkt.' });
    if (/sha1/.test(m.h || '') && !/sha256/.test(m.h || '')) issues.push({ ok: false, sev: 1, t: 'h=sha1', d: 'SHA-1 is niet meer toegestaan voor DKIM (RFC 8301).', fix: 'Sta sha256 toe.' });
    return { selector: rec.selector || '(onbekende selector)', k, bits, revoked: 'p' in m && !p, issues };
  }
  function assessMail(text) {
    const recs = parseTxt(text);
    const spfs = recs.filter((r) => r.kind === 'spf'), dmarcs = recs.filter((r) => r.kind === 'dmarc'), dkims = recs.filter((r) => r.kind === 'dkim');
    const domain = ((spfs[0] && spfs[0].owner) || (dmarcs[0] && dmarcs[0].owner.replace(/^_dmarc\./, '')) || ((dkims[0] && dkims[0].owner.split('._domainkey.')[1]) || '')) || '';
    const sec = [];
    // SPF
    const spfIss = [];
    let spf = null;
    if (!spfs.length) spfIss.push({ ok: false, sev: 2, t: 'Geen SPF-record', d: 'Ontvangers weten niet welke servers namens je domein mogen mailen.', fix: 'Publiceer v=spf1 met je verzenders en -all. Mailt het domein niet: v=spf1 -all.' });
    else {
      if (spfs.length > 1) spfIss.push({ ok: false, sev: 3, t: spfs.length + ' SPF-records', d: 'Meer dan één v=spf1-record geeft een permerror: SPF werkt dan voor niemand.', fix: 'Voeg ze samen tot één record.' });
      spf = analyseSpf(spfs[0].val); spf.issues.forEach((x) => spfIss.push(x));
      if (spf.lookups > 10) spfIss.forEach((x) => { if (/DNS-lookups/.test(x.t)) x.sev = 3; });
    }
    sec.push({ id: 'spf', name: 'SPF', rec: spfs.map((r) => r.val), issues: spfIss });
    // DMARC
    const dmIss = []; let dmarc = null;
    if (!dmarcs.length) dmIss.push({ ok: false, sev: 3, t: 'Geen DMARC-record', d: 'Zonder DMARC controleert niemand of het zichtbare Van-adres klopt. SPF alleen kijkt naar het envelopadres, dat de ontvanger niet ziet.', fix: 'Publiceer _dmarc met p=none en rua, lees de rapporten, en ga naar p=reject.' });
    else {
      if (dmarcs.length > 1) dmIss.push({ ok: false, sev: 3, t: dmarcs.length + ' DMARC-records', d: 'Bij meer dan één record negeren ontvangers DMARC helemaal.', fix: 'Houd één record over.' });
      dmarc = analyseDmarc(dmarcs[0].val); dmarc.issues.forEach((x) => dmIss.push(x));
    }
    sec.push({ id: 'dmarc', name: 'DMARC', rec: dmarcs.map((r) => r.val), issues: dmIss });
    // DKIM
    const dk = dkims.map(analyseDkim);
    const dkIss = [];
    if (!dk.length) dkIss.push({ ok: null, t: 'Geen DKIM-record geplakt', d: 'DKIM staat op <selector>._domainkey.<domein>; de selector kun je niet opvragen of raden. Je vindt hem in de kop DKIM-Signature (s=) van een echte mail van het domein.', fix: 'Vraag de selector op bij de klant of lees hem uit een ontvangen mail.' });
    dk.forEach((d) => d.issues.forEach((x) => dkIss.push(Object.assign({}, x, { t: d.selector + ': ' + x.t }))));
    if (dk.length && dk.every((d) => d.revoked)) dkIss.push({ ok: false, sev: 1, t: 'Geen actieve DKIM-sleutel gezien', d: 'Alle geplakte selectors zijn ingetrokken.', fix: 'Controleer of er een actieve selector is.' });
    sec.push({ id: 'dkim', name: 'DKIM', rec: dkims.map((r) => (r.selector ? r.selector + ': ' : '') + r.val), issues: dkIss });
    // Eindoordeel
    const all = sec.flatMap((s) => s.issues);
    const spfBroken = !spf || spfs.length > 1 || spf.all === '+' || spf.lookups > 10;
    const p = dmarc && dmarcs.length === 1 ? dmarc.p : '';
    let level, why;
    if (spf && spf.all === '+') { level = 'Makkelijk'; why = 'SPF staat elke server toe (+all): vervalste mail haalt SPF en daarmee ook DMARC-uitlijning.'; }
    else if (!p || p === 'none') { level = 'Makkelijk'; why = !p ? 'Er is geen (geldig) DMARC-beleid: ontvangers controleren het zichtbare Van-adres niet.' : 'DMARC staat op p=none: vervalste mail wordt alleen gerapporteerd, niet tegengehouden.'; }
    else if (dmarc.pct < 100 || (p === 'quarantine') || dmarc.sp === 'none') { level = 'Beperkt'; why = 'DMARC handhaaft, maar niet volledig' + (dmarc.pct < 100 ? ' (pct=' + dmarc.pct + ')' : '') + (p === 'quarantine' ? ' (spammap in plaats van weigeren)' : '') + (dmarc.sp === 'none' ? ' (subdomeinen open)' : '') + '.'; }
    else { level = 'Moeilijk'; why = 'DMARC p=reject: mail die SPF of DKIM niet uitgelijnd haalt, wordt geweigerd.' + (spfBroken ? ' Let op: SPF is stuk, dus legitieme mail kan ook falen.' : ''); }
    let score = 100; all.forEach((x) => { if (x.ok === false) score -= [0, 8, 15, 30][x.sev || 1]; else if (x.ok === null && x.sev) score -= 5; });
    score = Math.max(0, Math.min(score, level === 'Makkelijk' ? 40 : level === 'Beperkt' ? 74 : 100));
    const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 45 ? 'D' : score >= 30 ? 'E' : 'F';
    return { domain, recs, sec, spf, dmarc, dkim: dk, level, why, score, grade };
  }
  function mailDemo() {
    const D = 'glazenhuis.nm.lab';
    const key1024 = 'MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC' + 'NMdemoXq7Rk2vP0aJt5yWbLhE9cZ3uGfV1oKs8TnQmD4iY6wA2rHxS7jBpUe0lCzN5gOtM3vR9kPd1ZqF8yHbJ2sLwT6nXa4Ec0VuKi7GmNmDemo4Kq9zYr3oSfDh5Ptl9BqWzJ1xNvC8eRaU2kM4gT6bHyLs0QpZ7dI3fVwXo5' + 'IDAQAB';
    return [
      '; <<>> DiG 9.18.28 <<>> TXT ' + D,
      D + '.\t3600\tIN\tTXT\t"v=spf1 a mx ptr include:_spf.mailhost.example include:spf.crm.example include:servers.nieuwsbrief.example include:_spf.helpdesk.example include:spf.factuur.example ip4:198.51.100.0/24 ?all"',
      D + '.\t3600\tIN\tTXT\t"v=spf1 include:spf.oudeprovider.example ~all"',
      D + '.\t3600\tIN\tTXT\t"site-verification=nm-demo-4f1c"',
      '; <<>> DiG 9.18.28 <<>> TXT _dmarc.' + D,
      '_dmarc.' + D + '.\t3600\tIN\tTXT\t"v=DMARC1; p=none; pct=50; ruf=mailto:dmarc@' + D + '"',
      '; <<>> DiG 9.18.28 <<>> TXT mail2019._domainkey.' + D,
      'mail2019._domainkey.' + D + '.\t3600\tIN\tTXT\t"v=DKIM1; k=rsa; t=y; p=' + key1024 + '"',
      's2016._domainkey.' + D + '.\t3600\tIN\tTXT\t"v=DKIM1; k=rsa; p="',
    ].join('\n');
  }
  CS.hackerData.mailAuth = { parseTxt, analyseSpf, analyseDmarc, analyseDkim, assess: assessMail, demo: mailDemo };

  CS.registerLab('mailauth', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '9', spellcheck: 'false', 'aria-label': 'TXT-records van het domein' }); ta.value = cfg.records || mailDemo();
    const out = el('div', { 'aria-live': 'polite' });
    function run() {
      out.innerHTML = '';
      if (!ta.value.trim()) { out.append(el('p', { class: 'found-note', text: 'Plak de uitvoer van dig TXT voor het domein, _dmarc en een DKIM-selector.' })); return; }
      const r = assessMail(ta.value);
      out.append(el('div', { class: 'hq-grade' }, [el('span', { class: 'g', text: r.grade }), el('div', {}, [
        el('div', {}, [el('span', { text: 'Spoofen van ' + (r.domain || 'dit domein') + ': ' }), el('span', { class: 'hq-verdict ' + (r.level === 'Moeilijk' ? 'ok' : r.level === 'Makkelijk' ? 'no' : 'mid') }, el('span', { text: r.level.toLowerCase() }))]),
        el('div', { class: 'found-note', style: 'margin:0', text: r.why }),
      ])]));
      r.sec.forEach((s) => {
        out.append(el('h4', { text: s.name }));
        s.rec.forEach((v) => out.append(el('div', { class: 'lab-out', style: 'margin:6px 0', text: v })));
        out.append(el('ul', { class: 'hq-checks' }, s.issues.map((x) => el('li', {}, [verdict(x.ok, x.ok === true ? 'Goed' : x.ok === false ? 'Zwak' : 'Let op'), el('div', {}, [el('strong', { text: x.t }), el('p', { text: x.d }), x.fix ? el('p', {}, [el('strong', { text: 'Herstel: ' }), el('span', { text: x.fix })]) : null])]))));
      });
      if (r.spf) out.append(el('p', { class: 'found-note', text: 'SPF-onderdelen: ' + r.spf.terms.map((t) => (t.q && t.q !== '+' ? t.q : '') + t.mech + (t.arg ? ':' + t.arg : '')).join(' · ') }));
      out.append(el('div', { class: 'callout info' }, [el('p', {}, el('strong', { text: 'Advies voor het rapport' })), el('ul', {}, [
        el('li', { text: 'Eén SPF-record per domein, afgesloten met -all, onder de 10 DNS-lookups. Domeinen die niet mailen krijgen v=spf1 -all, een DMARC p=reject en een lege DKIM-sleutel.' }),
        el('li', { text: 'DMARC stapsgewijs: p=none met rua om te meten, alle legitieme verzenders laten tekenen, dan p=quarantine en p=reject met pct=100.' }),
        el('li', { text: 'DKIM met RSA van minimaal 2048 bit; roteer sleutels periodiek en trek oude selectors in met een lege p=.' }),
        el('li', { text: 'SPF, DKIM en DMARC staan op de pas-toe-of-leg-uitlijst van het Forum Standaardisatie; het NCSC heeft een factsheet over e-mailbeveiliging. Laat de klant het resultaat controleren met internet.nl.' }),
      ])]));
    }
    ta.addEventListener('input', run);
    wrap.append(el('label', { text: 'Plak TXT-records zoals dig ze toont (dig TXT domein, dig TXT _dmarc.domein, dig TXT selector._domainkey.domein). Het voorbeelddomein is verzonnen en bewust zwak ingesteld.' }), ta, out,
      el('p', { class: 'found-note', text: 'Deze tool doet zelf geen DNS-verzoeken: hij leest alleen wat je plakt. Include-ketens en redirects worden niet opgevolgd.' }));
    run();
    container.append(shell('<b>SPF-, DMARC- en DKIM-check</b> — hoe makkelijk is mail namens dit domein te vervalsen?', wrap));
  });

  // =====================================================================
  //  Lab: geheimen-scanner
  // =====================================================================
  const DOC_EXAMPLES = new Set(['AKIAIOSFODNN7EXAMPLE', 'AKIAI44QH8DHBEXAMPLE', 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', 'je7MtGbClwBF/2Zp9Utk/h3yCo8nvbEXAMPLEKEY', 'sk_' + 'test_4eC39HqLyjWDarjtT1zdp7dc']);
  const ADV = {
    rotate: 'Trek de sleutel in en maak een nieuwe aan (roteren). Verwijderen uit de code is niet genoeg: hij staat nog in de geschiedenis en kopieën.',
    history: 'Schoon de git-geschiedenis op (git filter-repo of BFG) en laat iedereen opnieuw klonen. Ga ervan uit dat de sleutel al gekopieerd is.',
    ci: 'Zet secret-scanning in CI en als pre-commit-hook (bijv. gitleaks of trufflehog, of push protection van je git-platform) en bewaar geheimen in een kluis of de secret store van je CI.',
  };
  const SECRET_RULES = [
    { id: 'pkey', name: 'Privésleutel (PEM-blok)', re: /-----BEGIN ((?:RSA |EC |DSA |OPENSSH |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?)-----/g, sev: (m) => (/ENCRYPTED/.test(m[1]) ? 'Hoog' : 'Kritiek'), why: 'Wie deze sleutel heeft, kan zich voordoen als de server of gebruiker (SSH, TLS, ondertekenen).', adv: 'Vervang het sleutelpaar, trek certificaten in en verwijder de publieke sleutel uit authorized_keys. ' + ADV.history },
    { id: 'aws', name: 'AWS-toegangssleutel-ID', re: /\b((?:AKIA|ASIA)[A-Z0-9]{16})\b/g, val: 1, sev: (m) => (m[1].startsWith('ASIA') ? 'Hoog' : 'Kritiek'), note: (m) => (m[1].startsWith('ASIA') ? 'ASIA: tijdelijke STS-sleutel, verloopt vanzelf maar kan nog geldig zijn.' : 'AKIA: vaste sleutel van een IAM-gebruiker. Zoek de bijbehorende secret key in de buurt.'), why: 'Met de ID en de secret key kan iemand de AWS-account gebruiken met de rechten van die gebruiker.', adv: 'Deactiveer de sleutel in IAM, controleer CloudTrail op misbruik en roteer. ' + ADV.ci },
    { id: 'awssecret', name: 'AWS-secret-access-key', re: /aws_?secret_?access_?key["']?\s*[:=]\s*["']?([A-Za-z0-9/+=]{40})(?![A-Za-z0-9/+=])/gi, val: 1, sev: () => 'Kritiek', why: 'De geheime helft van een AWS-sleutel.', adv: 'Deactiveer de sleutel in IAM en roteer. ' + ADV.history },
    { id: 'ghpat', name: 'GitHub-token (fijnmazig)', re: /\bgithub_pat_[A-Za-z0-9_]{50,}\b/g, sev: () => 'Kritiek', why: 'Geeft toegang tot repositories met de rechten van de eigenaar.', adv: 'Trek het token in via GitHub-instellingen en controleer de auditlog. ' + ADV.ci },
    { id: 'gh', name: 'GitHub-token', re: /\b(gh[pousr])_[A-Za-z0-9]{36,}\b/g, sev: () => 'Kritiek', note: (m) => ({ ghp: 'ghp_: persoonlijk token.', gho: 'gho_: OAuth-token.', ghu: 'ghu_: token van een GitHub App namens een gebruiker.', ghs: 'ghs_: installatietoken van een GitHub App.', ghr: 'ghr_: verversingstoken.' })[m[1]], why: 'Geeft toegang tot code en vaak ook tot CI-geheimen.', adv: 'Trek het token in en controleer de auditlog. ' + ADV.ci },
    { id: 'gitlab', name: 'GitLab-token', re: /\bglpat-[A-Za-z0-9_-]{20,}\b/g, sev: () => 'Kritiek', why: 'Persoonlijk toegangstoken voor GitLab: code, pipelines en variabelen.', adv: 'Trek het token in (User settings, Access tokens). ' + ADV.ci },
    { id: 'slack', name: 'Slack-token', re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g, sev: () => 'Hoog', why: 'Kan berichten lezen of versturen namens een bot of gebruiker: ideaal voor phishing van binnenuit.', adv: 'Trek het token in via de Slack-app-instellingen. ' + ADV.ci },
    { id: 'slackhook', name: 'Slack-webhook', re: /https:\/\/hooks\.slack\.com\/services\/T[A-Za-z0-9]+\/B[A-Za-z0-9]+\/[A-Za-z0-9]{16,}/g, sev: () => 'Middel', why: 'Iedereen met deze URL kan berichten in het kanaal plaatsen.', adv: 'Genereer de webhook opnieuw en zet hem in een kluis.' },
    { id: 'stripe', name: 'Stripe-sleutel', re: /\b((?:sk|rk)_(live|test)_[A-Za-z0-9]{16,})\b/g, val: 1, sev: (m) => (m[2] === 'live' ? 'Kritiek' : 'Laag'), note: (m) => (m[2] === 'live' ? 'Live-sleutel: echte betalingen, terugbetalingen en klantgegevens.' : 'Testsleutel: geen echt geld, maar wel een teken dat sleutels in de code belanden.'), why: 'Een geheime Stripe-sleutel geeft volledige API-toegang tot het account.', adv: 'Rol de sleutel in het Stripe-dashboard en gebruik beperkte sleutels (rk_). ' + ADV.ci },
    { id: 'google', name: 'Google-API-sleutel', re: /\bAIza[0-9A-Za-z_-]{35}\b/g, sev: () => 'Middel', why: 'Vaak bedoeld voor de frontend, maar zonder beperking misbruikt voor betaalde API\'s op jouw rekening.', adv: 'Beperk de sleutel op API en domein of app in Google Cloud, of maak een nieuwe als hij niet publiek hoort te zijn.' },
    { id: 'jwt', name: 'JSON Web Token', re: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/g, sev: () => 'Middel', why: 'Een JWT is vaak een sessie of API-toegang: wie hem heeft, is die gebruiker tot hij verloopt.', adv: 'Laat de sessie verlopen of trek de sleutel in waarmee tokens worden ondertekend als die gelekt is. Log geen tokens.' },
    { id: 'urlcred', name: 'Wachtwoord in URL', re: /\b([a-z][a-z0-9+.-]{1,15}):\/\/([^\s:@/'"]+):([^\s@/'"]+)@([A-Za-z0-9.-]+)/gi, val: 3, sev: (m) => (/^(postgres|postgresql|mysql|mongodb(\+srv)?|redis|amqp|mssql|sqlserver|ldap|ftp|smtp)$/i.test(m[1]) ? 'Kritiek' : 'Hoog'), note: (m) => m[1] + '://' + m[2] + ':****@' + m[4], why: 'Inloggegevens in een verbindings-URL komen in logs, foutmeldingen en procesoverzichten terecht.', adv: 'Wijzig het wachtwoord, haal de URL uit de code en lees hem uit een omgevingsvariabele of kluis.' },
    { id: 'assign', name: 'Geheim in toewijzing', re: /([A-Za-z0-9_.-]*(?:password|passwd|passwoord|wachtwoord|pwd|secret|api[_-]?key|apikey|access[_-]?key|client[_-]?secret|auth[_-]?token|token|private[_-]?key)[A-Za-z0-9_.-]*)["']?\s*(?::=|=>|[:=])\s*["'`]?([^\s"'`,;]{4,})/gi, val: 2, sev: (m) => (/pass|pwd|wachtwoord|secret|private/i.test(m[1]) ? 'Hoog' : 'Middel'), note: (m) => 'Naam: ' + m[1], why: 'Een hard gecodeerd geheim staat in elke kopie van de code, het build-artefact en de geschiedenis.', adv: 'Wijzig het geheim en lees het voortaan uit een omgevingsvariabele of kluis. ' + ADV.ci },
  ];
  const PLACEHOLDER = /^(\$\{?[A-Za-z_]|\{\{|<[^>]*>$|%[A-Za-z_]|process\.env|os\.environ|getenv|env\(|config\.|settings\.|true$|false$|null$|none$|undefined$|\*{3,}|x{4,}$|\.{3}|your[_-]|jouw[_-]|example|placeholder|redacted|weggelakt|dummy|<)/i;
  const WEAK_DEFAULT = /^(changeme|admin|password|wachtwoord|welkom|secret|test|root|123456|qwerty)\d*!?$/i;
  function shannon(s) {
    if (!s) return 0; const f = {}; for (const c of s) f[c] = (f[c] || 0) + 1;
    let h = 0; const n = s.length; Object.values(f).forEach((v) => { const p = v / n; h -= p * Math.log2(p); }); return h;
  }
  function mask(v) {
    const s = String(v || ''); const k = s.length >= 12 ? 4 : s.length >= 8 ? 2 : 0;
    return s.slice(0, k) + '****';
  }
  function b64urlDecode(s) {
    let t = s.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '=';
    try {
      const bin = typeof atob === 'function' ? atob(t) : Buffer.from(t, 'base64').toString('binary');
      try { return decodeURIComponent(bin.split('').map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')); } catch (e) { return bin; }
    } catch (e) { return null; }
  }
  /** Decodeert kop en claims van een JWT, zonder de handtekening te controleren. */
  function decodeJwt(tok) {
    const [h, p] = tok.split('.'); const out = { header: null, claims: null, notes: [] };
    try { out.header = JSON.parse(b64urlDecode(h)); } catch (e) { /* geen JSON */ }
    try { out.claims = JSON.parse(b64urlDecode(p)); } catch (e) { /* geen JSON */ }
    if (out.header && /^none$/i.test(out.header.alg || '')) out.notes.push('alg=none: dit token heeft geen handtekening. Als de server dat accepteert, kan iedereen tokens maken.');
    if (out.claims && typeof out.claims.exp === 'number') out.notes.push('Verloopt (exp): ' + new Date(out.claims.exp * 1000).toISOString().replace('T', ' ').slice(0, 16) + ' UTC' + (out.claims.exp * 1000 < Date.now() ? ', al verlopen.' : ', nog geldig.'));
    else if (out.claims) out.notes.push('Geen exp-claim: dit token verloopt niet vanzelf.');
    return out;
  }
  const isDocExample = (rule, value, m) => DOC_EXAMPLES.has(value) || (rule.id === 'aws' && /EXAMPLE$/.test(value)) || (rule.id === 'awssecret' && /EXAMPLEKEY$/.test(value)) ||
    (rule.id === 'jwt' && /eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ/.test(m[0]));
  /** Zoekt geheimen per regel. Geeft vondsten met gemaskeerde waarde; de volle waarde zit alleen in _v (niet tonen). */
  function scanSecrets(text, opts) {
    opts = opts || {}; const thr = opts.threshold == null ? 4.3 : +opts.threshold; const minLen = opts.minLen || 20;
    const lines = String(text || '').replace(/\r/g, '').split('\n'); const found = [];
    let inKey = null;
    lines.forEach((line, i) => {
      const n = i + 1; const taken = [];
      const overlaps = (a, b) => taken.some(([x, y]) => a < y && b > x);
      if (inKey) { if (/-----END [A-Z ]*PRIVATE KEY(?: BLOCK)?-----/.test(line)) { inKey.endLine = n; inKey = null; } return; }
      SECRET_RULES.forEach((rule) => {
        rule.re.lastIndex = 0; let m;
        while ((m = rule.re.exec(line))) {
          const v = m[rule.val || 0] || m[0];
          const start = m.index, end = m.index + m[0].length;
          if (overlaps(start, end)) continue;
          if ((rule.id === 'assign' || rule.id === 'urlcred') && PLACEHOLDER.test(v)) continue;
          if (rule.id === 'assign' && /^[a-z]+(\.[a-z]+)+\(?/i.test(v) && !/\d/.test(v)) continue; // verwijzing naar een variabele
          taken.push([start, end]);
          const doc = isDocExample(rule, v, m);
          const f = { line: n, rule: rule.id, kind: rule.name, sev: doc ? 'Info' : rule.sev(m), doc, masked: rule.id === 'pkey' ? '-----BEGIN ' + m[1] + '----- (sleutelinhoud ****)' : rule.id === 'urlcred' ? rule.note(m).replace(/:[^:@]*@/, ':' + mask(v) + '@') : mask(v),
            note: doc ? 'Bekend documentatievoorbeeld: geen echte sleutel. Toch opruimen als het in productiecode staat.' : (rule.note && rule.id !== 'urlcred' ? rule.note(m) : ''), why: rule.why, adv: rule.adv, _v: v };
          if (rule.id === 'assign' && WEAK_DEFAULT.test(v)) { f.note = (f.note ? f.note + '. ' : '') + 'Dit is een standaard- of zwak wachtwoord.'; }
          if (rule.id === 'jwt') { f.jwt = decodeJwt(m[0]); }
          if (rule.id === 'pkey') { f.endLine = 0; inKey = f; }
          found.push(f);
        }
      });
      if (inKey) return;
      if (thr > 0) {
        const re = /[A-Za-z0-9+/=_-]{20,}/g; let m;
        while ((m = re.exec(line))) {
          const s = m[0].replace(/=+$/, ''); const start = m.index, end = m.index + m[0].length;
          if (s.length < minLen || overlaps(start, end)) continue;
          if (!/\d/.test(s) || !/[A-Za-z]/.test(s)) continue;
          if (/^[a-z_-]+$/i.test(s.replace(/\d/g, ''))) { if (!/[A-Z]/.test(s) || !/[a-z]/.test(s)) continue; }
          const h = shannon(s); if (h < thr) continue;
          taken.push([start, end]);
          found.push({ line: n, rule: 'entropy', kind: 'Willekeurige string (entropie ' + h.toFixed(2).replace('.', ',') + ')', sev: h >= thr + 0.5 ? 'Middel' : 'Laag', doc: false, masked: mask(s), note: 'Geen bekend formaat, maar zo willekeurig dat het een sleutel kan zijn. Controleer de context; hashes en id\'s geven ook treffers.', why: 'Onbekende sleutels (eigen API\'s, sessiesleutels) herken je alleen aan hun willekeur.', adv: 'Is het een geheim: intrekken, roteren en uit de geschiedenis halen. ' + ADV.ci, _v: s });
        }
      }
    });
    if (inKey) inKey.note = 'Geen END-regel gevonden: het blok loopt door tot het einde van de invoer.';
    found.forEach((f) => { if (f.rule === 'pkey' && f.endLine) f.note = 'Blok van regel ' + f.line + ' tot ' + f.endLine + '.'; });
    return found.sort((a, b) => SEV_ORDER[a.sev] - SEV_ORDER[b.sev] || a.line - b.line);
  }
  const reportLine = (f) => 'Regel ' + f.line + ' — ' + f.kind + ' (' + (f.doc ? 'documentatievoorbeeld' : f.sev) + '): ' + f.masked + '. Advies: ' + f.adv;
  function secretDemo() {
    // De voorbeeldsleutels worden hier uit stukjes samengesteld, zodat dit bestand zelf geen sleutel bevat die
    // secret-scanners van git-platformen laten aanslaan. Ze zijn verzonnen en werken nergens.
    const j = (...p) => p.join('');
    const gh = j('gh', 'p_', 'nmDEMO7kQ2vX9pLr4TzW1bYc8HsJ0aFgNe3u');
    const stripe = j('sk', '_live_', '51NmDemo9xQvB2kLp7RtZ4wYc');
    const slack = j('xo', 'xb-', '7310042-9921034-NmDemoQ8vLk2PzR');
    const glpat = j('gl', 'pat-', 'NmDemo-x7Rk2vQp9LzT4');
    const goog = j('AI', 'za', 'SyNmDemo_4k9QvX2pLr7TzW1bYc8HsJ0aFg');
    const jwtH = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9';
    const jwtP = 'eyJzdWIiOiIxMTg3IiwibmFtZSI6IlRlc3RhY2NvdW50IE5pbmVNaW5kcyIsInJvbGUiOiJiZWhlZXJkZXIiLCJpYXQiOjE3NjYwMDAwMDAsImV4cCI6MTc2NjA4NjQwMH0';
    return [
      '# .env van glazenhuis-webshop (per ongeluk mee gecommit)',
      'APP_ENV=production',
      'DB_URL=' + j('postgres', '://shop_app:', 'Zomer2026!Glas', '@db01.glazenhuis.nm.lab:5432/shop'),
      'AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE',
      'aws_secret_access_key=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
      'STRIPE_SECRET_KEY=' + stripe,
      'GOOGLE_MAPS_KEY=' + goog,
      'SMTP_PASSWORD=${SMTP_PASSWORD}',
      'ADMIN_PASSWORD=changeme',
      '',
      '[build 482] git clone https://' + gh + '@github.example/glazenhuis/webshop.git',
      '[build 482] export GITLAB_TOKEN=' + glpat,
      '[build 482] curl -H "Authorization: Bearer ' + jwtH + '.' + jwtP + '.Nm-demo-handtekening_x7Q" https://api.glazenhuis.nm.lab/v1/me',
      '[build 482] notify slack token ' + slack,
      '[build 482] cache key 9f8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d (md5)',
      'const sessionSalt = "Q7vNm2Xk9pLr4TzWb8YcHs1JaFg0Ne3u";',
      '',
      j('-----BEGIN OPENSSH ', 'PRIVATE KEY-----'),
      'b3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAAMwAAAAtzc2gtZW',
      'NmDemoAAAAIGZha2Ugc2xldXRlbCB2b29yIGRlIGRvam8gLSB3ZXJrdCBuZXJnZW5z',
      j('-----END OPENSSH ', 'PRIVATE KEY-----'),
    ].join('\n');
  }
  CS.hackerData.secretScan = { scan: (t, o) => scanSecrets(t, o).map((f) => { const c = Object.assign({}, f); delete c._v; return c; }), mask, shannon, decodeJwt, reportLine, demo: secretDemo };

  CS.registerLab('secretscan', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '11', spellcheck: 'false', 'aria-label': 'Code, buildlog, .env of JS-bundel' }); ta.value = cfg.input || secretDemo();
    const thr = el('input', { type: 'number', value: String(cfg.threshold || 4.3), min: '0', max: '6', step: '0.1', 'aria-label': 'Entropiedrempel (0 is uit)', style: 'max-width:110px' });
    const out = el('div', { 'aria-live': 'polite' });
    let found = [];
    const cpAll = el('button', { class: 'btn small', type: 'button' }, [icon('copy', 16), el('span', { text: 'Alle rapportregels kopiëren' })]);
    cpAll.addEventListener('click', () => copy(found.map(reportLine).join('\n'), cpAll.lastChild));
    function run() {
      found = scanSecrets(ta.value, { threshold: thr.value === '' ? 4.3 : +thr.value }); out.innerHTML = '';
      if (!ta.value.trim()) { out.append(el('p', { class: 'found-note', text: 'Plak code, een buildlog, een .env of een JS-bundel.' })); return; }
      const c = {}; found.forEach((f) => { c[f.sev] = (c[f.sev] || 0) + 1; });
      out.append(el('div', { class: 'stat-row' }, [stat(String(found.length), 'vondsten'), stat(String(c.Kritiek || 0), 'kritiek'), stat(String(c.Hoog || 0), 'hoog'), stat(String((c.Middel || 0) + (c.Laag || 0)), 'middel of laag'), stat(String(found.filter((f) => f.doc).length), 'documentatievoorbeeld')]));
      if (!found.length) { out.append(el('p', {}, verdict(true, 'Geen geheimen gevonden met deze regels en drempel.')), el('p', { class: 'found-note', text: 'Dat bewijst niet dat er niets in staat: eigen formaten en gesplitste sleutels mis je zo. Verlaag de drempel of gebruik een volledige scanner in CI.' })); return; }
      out.append(el('div', { class: 'hq-cmdrow' }, [el('span', { class: 'found-note', style: 'margin:0;flex:1', text: 'Rapportregels bevatten alleen gemaskeerde waarden: de eerste tekens en ****.' }), cpAll]));
      out.append(el('ul', { class: 'hq-checks' }, found.map((f) => {
        const cp = el('button', { class: 'btn small', type: 'button', style: 'margin-top:6px' }, [icon('copy', 14), el('span', { text: 'Rapportregel kopiëren' })]);
        cp.addEventListener('click', () => copy(reportLine(f), cp.lastChild));
        const kids = [el('strong', { text: f.kind }), el('p', {}, [el('span', { text: 'Regel ' + f.line + ' · ' }), el('code', { class: 'num', text: f.masked })])];
        if (f.note) kids.push(el('p', { text: f.note }));
        if (f.jwt) {
          const txt = 'Kop: ' + (f.jwt.header ? JSON.stringify(f.jwt.header) : 'niet te lezen') + '\nClaims: ' + (f.jwt.claims ? JSON.stringify(f.jwt.claims, null, 1).replace(/\n\s*/g, ' ') : 'niet te lezen');
          kids.push(el('div', { class: 'lab-out', style: 'margin:6px 0', text: txt }), el('p', { text: 'Gedecodeerd zonder de handtekening te controleren. ' + f.jwt.notes.join(' ') }));
        }
        kids.push(el('p', { text: f.why }), el('p', {}, [el('strong', { text: 'Advies: ' }), el('span', { text: f.adv })]), cp);
        return el('li', {}, [el('span', { class: 'hq-sev', style: 'align-self:start;justify-self:start' + (f.sev === 'Kritiek' || f.sev === 'Hoog' ? ';border-color:var(--bad);color:var(--bad)' : ''), text: f.doc ? 'Voorbeeld' : f.sev }), el('div', {}, kids)]);
      })));
      out.append(el('div', { class: 'callout info' }, [el('p', {}, el('strong', { text: 'Volgorde van herstel' })), el('ol', {}, [
        el('li', { text: 'Intrekken en roteren: elk gevonden geheim is gelekt, ook als de repository privé is.' }),
        el('li', { text: 'Controleren op misbruik: auditlogs van de dienst (CloudTrail, GitHub-auditlog, Stripe-events).' }),
        el('li', { text: ADV.history }),
        el('li', { text: ADV.ci }),
      ])]));
    }
    let tmr = 0; ta.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(run, 120); }); thr.addEventListener('input', run);
    wrap.append(el('label', { text: 'Plak code, een buildlog, een .env of een JS-bundel uit een bevoegde test. De voorbeeldsleutels zijn verzonnen.' }), ta,
      el('label', { text: 'Entropiedrempel voor onbekende strings (bits per teken; 0 is uit, hoger is minder ruis)' }), thr, out,
      el('p', { class: 'found-note', text: 'Je invoer verlaat de browser niet. De uitvoer toont nooit een volle waarde: alleen de eerste tekens en ****. Zet in een rapport nooit het geheim zelf, alleen waar het stond en dat het gewijzigd moet worden.' }));
    run();
    container.append(shell('<b>Geheimen-scanner</b> — gelekte sleutels, tokens en wachtwoorden in code en logs', wrap));
  });
})();
