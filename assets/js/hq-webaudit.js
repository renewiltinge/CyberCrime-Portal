/* ======================================================================
   NineMinds Cyber Dojo — Hacker HQ, web en rapportage
   Vier labs die analyseren, ordenen en verklaren:
   - cspaudit:    een Content-Security-Policy beoordelen, met een strengere policy als voorstel
   - cookieaudit: Set-Cookie-regels nalopen op vlaggen, prefixen, levensduur en wat de waarde lekt
   - respdiff:    twee HTTP-antwoorden vergelijken (gebruikersenumeratie, IDOR-onderzoek)
   - vulnprio:    kwetsbaarheden prioriteren met CVSS, EPSS, CISA KEV en blootstelling
   Alles draait in de browser. Er gaat niets het netwerk op en er worden geen
   aanvalsstrings gemaakt. De pure analysefuncties staan ook op CS.hackerData.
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
  const verdict = (ok, text) => el('span', { class: 'hq-verdict ' + (ok === true ? 'ok' : ok === false ? 'no' : 'mid') }, [CS.icon(ok === true ? 'check' : ok === false ? 'cross' : 'chevron', 15), el('span', { text })]);
  const SEV_LABEL = { hoog: 'Hoog', middel: 'Middel', laag: 'Laag', info: 'Info', goed: 'Goed' };
  const SEV_RANK = { hoog: 0, middel: 1, laag: 2, info: 3, goed: 4 };
  const sevTag = (s) => (s === 'goed' ? verdict(true, 'Goed') : el('span', { class: 'hq-sev s-' + s, text: SEV_LABEL[s] || s }));
  const nl = (n, d) => (+n).toFixed(d == null ? 1 : d).replace('.', ',');
  const stat = (n, l) => (A() && A().stat ? A().stat(n, l) : el('div', { class: 'stat' }, [el('div', { class: 'n', text: n }), el('div', { class: 'l', text: l })]));
  const copy = (txt, btn) => { if (CS.copyText) CS.copyText(txt, btn); };
  const svgEl = (tag, attrs) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  function checkList(items) {
    const ul = el('ul', { class: 'hq-checks' });
    items.forEach((x) => ul.append(el('li', {}, [el('div', {}, sevTag(x.sev)), el('div', {}, [
      el('strong', { text: x.title }),
      x.text ? el('p', { text: x.text }) : null,
      x.fix ? el('p', {}, [el('strong', { text: 'Herstel: ' }), el('span', { text: x.fix })]) : null,
    ])])));
    return ul;
  }
  const sortBySev = (list) => list.slice().sort((a, b) => SEV_RANK[a.sev] - SEV_RANK[b.sev]);
  function chips(opts, current, onPick) {
    return el('div', { class: 'chip-row' }, opts.map(([k, l]) => el('button', { type: 'button', class: 'chip' + (current === k ? ' on' : ''), 'aria-pressed': String(current === k), text: l, onclick: () => onPick(k) })));
  }

  // Base64 en base64url als tekst (UTF-8), zonder te crashen op rommel.
  function b64text(s) {
    try {
      let t = String(s).replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
      while (t.length % 4) t += '=';
      const bin = (typeof atob === 'function') ? atob(t) : Buffer.from(t, 'base64').toString('binary');
      try { return decodeURIComponent(bin.split('').map((c) => '%' + ('0' + c.charCodeAt(0).toString(16)).slice(-2)).join('')); } catch (e) { return bin; }
    } catch (e) { return null; }
  }
  function tryJson(s) { try { const v = JSON.parse(s); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } }

  // =====================================================================
  //  1. CSP-evaluator
  // =====================================================================
  const CSP_KNOWN = ['default-src', 'script-src', 'script-src-elem', 'script-src-attr', 'style-src', 'style-src-elem', 'style-src-attr', 'img-src', 'font-src', 'connect-src', 'media-src', 'object-src', 'frame-src', 'child-src', 'worker-src', 'manifest-src', 'prefetch-src', 'fenced-frame-src', 'base-uri', 'form-action', 'frame-ancestors', 'navigate-to', 'sandbox', 'report-uri', 'report-to', 'upgrade-insecure-requests', 'block-all-mixed-content', 'require-trusted-types-for', 'trusted-types', 'plugin-types', 'referrer', 'reflected-xss', 'require-sri-for', 'webrtc'];
  const CSP_DEPRECATED = { 'plugin-types': 'Plugins bestaan niet meer in moderne browsers.', 'block-all-mixed-content': 'Moderne browsers blokkeren gemengde inhoud al; gebruik upgrade-insecure-requests.', referrer: 'Vervangen door de header Referrer-Policy.', 'reflected-xss': 'Werkt nergens meer; de XSS-filter is uit browsers verdwenen.', 'require-sri-for': 'Is nooit breed ingevoerd.', 'navigate-to': 'Is uit de specificatie gehaald.' };
  const KEYWORDS = ['self', 'none', 'unsafe-inline', 'unsafe-eval', 'strict-dynamic', 'unsafe-hashes', 'report-sample', 'wasm-unsafe-eval', 'unsafe-allow-redirects'];
  const SHARED_CDN = 'Een publieke CDN host duizenden bibliotheken, ook oude versies met bekende scriptgadgets (zoals oude AngularJS). Wie HTML in je pagina krijgt, laadt daar een bibliotheek die jouw CSP omzeilt.';
  const SHARED_CLOUD = 'Op dit gedeelde clouddomein kan iedereen een eigen bucket of app met eigen scripts zetten. Je vertrouwt dan ook scripts van vreemden.';
  const JSONP = 'Dit domein heeft endpoints die JSONP of vergelijkbare callbacks teruggeven. Zo kan een aanvaller via een toegestaan adres eigen code laten uitvoeren.';
  const RISKY_HOSTS = [
    ['*.googleapis.com', SHARED_CDN + ' ' + JSONP], ['ajax.googleapis.com', SHARED_CDN], ['cdnjs.cloudflare.com', SHARED_CDN], ['cdn.jsdelivr.net', SHARED_CDN], ['*.jsdelivr.net', SHARED_CDN],
    ['unpkg.com', SHARED_CDN], ['code.jquery.com', SHARED_CDN], ['*.google.com', JSONP], ['www.google.com', JSONP], ['accounts.google.com', JSONP], ['*.gstatic.com', SHARED_CDN],
    ['*.amazonaws.com', SHARED_CLOUD], ['*.s3.amazonaws.com', SHARED_CLOUD], ['*.cloudfront.net', SHARED_CLOUD], ['*.azureedge.net', SHARED_CLOUD], ['*.blob.core.windows.net', SHARED_CLOUD],
    ['*.azurewebsites.net', SHARED_CLOUD], ['*.herokuapp.com', SHARED_CLOUD], ['*.github.io', SHARED_CLOUD], ['raw.githubusercontent.com', SHARED_CLOUD], ['*.firebaseapp.com', SHARED_CLOUD],
    ['*.appspot.com', SHARED_CLOUD], ['*.netlify.app', SHARED_CLOUD], ['*.vercel.app', SHARED_CLOUD], ['*.pages.dev', SHARED_CLOUD],
  ];

  /** Leest een of meer policies uit een header, meta-tag of kale waarde. */
  function parseCsp(input) {
    let text = String(input || '');
    let source = 'header';
    const meta = text.match(/<meta[^>]*content\s*=\s*(["'])([\s\S]*?)\1[^>]*>/i);
    if (meta) { source = 'meta'; const ro = /report-only/i.test(meta[0]); text = (ro ? 'Content-Security-Policy-Report-Only: ' : 'Content-Security-Policy: ') + meta[2].replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&'); }
    const raw = [];
    let cur = null;
    text.split(/\r?\n/).forEach((line) => {
      const m = line.match(/^\s*(content-security-policy(-report-only)?)\s*:\s*(.*)$/i);
      if (m) { cur = { reportOnly: !!m[2], value: m[3] }; raw.push(cur); return; }
      if (!line.trim()) return;
      if (/^\s*[\w-]+:\s/.test(line) || /^\s*HTTP\/[\d.]+\s/i.test(line)) { cur = null; return; } // een andere header: overslaan
      if (!cur) { cur = { reportOnly: false, value: '' }; raw.push(cur); }
      cur.value += ' ; ' + line;
    });
    const policies = [];
    raw.forEach((r) => r.value.split(',').forEach((part) => {
      if (!part.trim().replace(/[;\s]/g, '')) return;
      const directives = []; const seen = {}; const dupes = [];
      part.split(';').forEach((d) => {
        const toks = d.trim().split(/\s+/).filter(Boolean);
        if (!toks.length) return;
        const name = toks[0].toLowerCase();
        if (seen[name]) { dupes.push(name); return; }
        seen[name] = true; directives.push({ name, values: toks.slice(1) });
      });
      policies.push({ reportOnly: r.reportOnly, source, directives, dupes, map: Object.fromEntries(directives.map((d) => [d.name, d.values])) });
    }));
    return policies;
  }

  const lc = (v) => v.toLowerCase();
  const hostOf = (v) => lc(v).replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d+$|:\*$/, '');
  function riskyHost(v) {
    const h = hostOf(v);
    if (!h || /^'/.test(v) || /^[a-z]+:$/i.test(v)) return null;
    for (const [pat, why] of RISKY_HOSTS) {
      if (h === pat) return { pat, why };
      if (pat.startsWith('*.') && (h === pat.slice(2))) return { pat, why };
      if (!pat.startsWith('*.') && h === pat) return { pat, why };
      if (pat.startsWith('*.') && h.startsWith('*.') && h.endsWith(pat.slice(1))) return { pat, why };
    }
    return null;
  }

  /** Beoordeelt één policy. Geeft bevindingen, score en cijfer terug. */
  function analyseCsp(policy) {
    const P = policy || { directives: [], map: {}, dupes: [] };
    const M = P.map || {};
    const F = [];
    const add = (sev, dir, title, text, fix) => F.push({ sev, dir, title, text, fix });
    const scriptDir = M['script-src'] ? 'script-src' : M['default-src'] ? 'default-src' : null;
    const script = scriptDir ? M[scriptDir] : null;
    const S = (script || []).map(lc);
    const hasNonce = S.some((v) => /^'nonce-/.test(v));
    const hasHash = S.some((v) => /^'sha(256|384|512)-/.test(v));
    const strictDyn = S.includes("'strict-dynamic'");
    const strictOk = strictDyn && (hasNonce || hasHash);

    if (P.reportOnly) add('hoog', 'report-only', 'Alleen rapporteren: deze policy blokkeert niets', 'Content-Security-Policy-Report-Only meldt overtredingen, maar laat alles gewoon toe. Als test is dat prima; als bescherming telt hij niet.' + (P.source === 'meta' ? ' In een meta-tag wordt Report-Only zelfs helemaal genegeerd.' : ''), 'Kijk een paar weken naar de meldingen en zet hem dan om naar Content-Security-Policy.');
    if (P.source === 'meta') add('info', 'meta', 'Policy in een meta-tag', 'In een meta-tag werken frame-ancestors, report-uri en sandbox niet, en de policy geldt pas vanaf de plek waar de tag staat.', 'Stuur de policy liever als HTTP-header mee.');
    (P.dupes || []).forEach((d) => add('middel', d, 'Directive ' + d + ' staat er twee keer', 'De browser gebruikt alleen de eerste. Wat je in de tweede zette, telt niet mee.', 'Voeg de twee samen tot één directive.'));
    (P.directives || []).forEach((d) => {
      if (CSP_DEPRECATED[d.name]) add('info', d.name, 'Verouderde directive ' + d.name, CSP_DEPRECATED[d.name], 'Haal hem weg.');
      else if (!CSP_KNOWN.includes(d.name)) add('laag', d.name, 'Onbekende directive "' + d.name + '"', 'De browser slaat onbekende directives over. Vaak is het een tikfout, waardoor je denkt dat iets beschermd is terwijl het dat niet is.', 'Controleer de schrijfwijze.');
      d.values.forEach((v) => {
        const bare = lc(v).replace(/^"|"$/g, '');
        if (KEYWORDS.includes(bare) || /^(nonce|sha256|sha384|sha512)-/.test(bare)) add(d.name.endsWith('-src') || d.name === 'base-uri' ? 'hoog' : 'middel', d.name, 'Sleutelwoord zonder enkele aanhalingstekens: ' + v, 'Zonder \'...\' leest de browser "' + v + '" als een hostnaam. Het sleutelwoord werkt dus niet.', 'Schrijf het als \'' + bare + '\'.');
      });
    });

    // ---- scripts ----
    if (!script) add('hoog', 'script-src', 'Geen script-src en geen default-src', 'Zonder een van beide beperkt de policy scripts helemaal niet. Juist scripts zijn waar het bij XSS om draait.', 'Zet een script-src met een nonce en \'strict-dynamic\' (zie het voorstel hieronder).');
    else {
      if (scriptDir === 'default-src') add('laag', 'script-src', 'Scripts vallen terug op default-src', 'Er is geen aparte script-src, dus default-src bepaalt welke scripts mogen. Dat werkt, maar je mengt regels voor plaatjes en verbindingen met de regels voor scripts.', 'Geef scripts een eigen script-src.');
      if (strictOk) add('goed', scriptDir, '\'strict-dynamic\' met nonce of hash', 'Alleen scripts met de juiste nonce of hash starten, en die mogen zelf verdere scripts laden. Hosts, \'self\' en https: worden in CSP3-browsers genegeerd; ze staan er alleen als terugval voor oude browsers.', '');
      else if (strictDyn) add('middel', scriptDir, '\'strict-dynamic\' zonder nonce of hash', 'Met \'strict-dynamic\' negeert de browser alle hosts en \'self\'. Zonder nonce of hash mag er dan geen enkel script starten: de site breekt, of iemand haalt de policy later weer "tijdelijk" weg.', 'Voeg een nonce toe die de server per antwoord nieuw maakt.');
      else if (hasNonce || hasHash) add('goed', scriptDir, 'Nonce of hash aanwezig', 'Inline scripts draaien alleen als ze de juiste nonce of hash dragen.', 'Overweeg \'strict-dynamic\', dan hoef je geen lijst met hosts meer bij te houden.');
      const ignored = strictOk ? ' In jouw policy wordt dit door \'strict-dynamic\' genegeerd in moderne browsers.' : '';
      const sevH = (s) => (strictOk ? 'info' : s);
      S.forEach((v, i) => {
        const orig = script[i];
        if (v === "'unsafe-inline'") {
          if (hasNonce || hasHash) add('info', scriptDir, '\'unsafe-inline\' naast nonce of hash', 'Browsers met CSP2 of nieuwer negeren \'unsafe-inline\' zodra er een nonce of hash staat. Het is alleen een terugval voor heel oude browsers. Prima zo.', '');
          else add('hoog', scriptDir, '\'unsafe-inline\' in scripts', 'Elk inline script en elke event-handler in de HTML mag draaien. Een XSS-lek is dan gewoon uit te buiten: de CSP houdt het niet tegen.', 'Haal inline scripts naar bestanden, of geef ze een nonce. Vervang onclick="..." door addEventListener.');
        } else if (v === "'unsafe-eval'") add('middel', scriptDir, '\'unsafe-eval\' in scripts', 'eval(), new Function() en setTimeout met een tekst mogen code uit tekst maken. Veel scriptgadgets gebruiken precies dat.', 'Haal eval-gebruik uit je code of bibliotheken. Voor WebAssembly volstaat \'wasm-unsafe-eval\'.');
        else if (v === "'unsafe-hashes'") add('middel', scriptDir, '\'unsafe-hashes\'', 'Hiermee mogen event-handlers in de HTML draaien als hun hash klopt. Dat is een tussenstap, geen eindpunt.', 'Vervang inline event-handlers door addEventListener.');
        else if (v === '*') add(sevH('hoog'), scriptDir, 'Joker * in scripts', 'Scripts van elk domein mogen laden. Een aanvaller zet zijn script gewoon op zijn eigen server.' + ignored, 'Gebruik een nonce met \'strict-dynamic\' in plaats van hostlijsten.');
        else if (v === 'https:' || v === 'http:' || v === 'https://*' || v === 'http://*') add(sevH('hoog'), scriptDir, 'Schema-joker ' + orig + ' in scripts', 'Elk adres met dit schema mag scripts leveren. Dat is bijna hetzelfde als *.' + ignored, 'Gebruik een nonce met \'strict-dynamic\'. Laat https: alleen staan als terugval naast \'strict-dynamic\'.');
        else if (v === 'data:') add('hoog', scriptDir, 'data: in scripts', 'Een script kan dan uit een data:-adres komen, dat de aanvaller zelf invult. Dat staat gelijk aan inline script.', 'Haal data: weg uit script-src (en uit default-src als die de terugval is).');
        else if (v === 'blob:') add(sevH('middel'), scriptDir, 'blob: in scripts', 'Scripts uit blob:-adressen worden in de pagina zelf gemaakt. Als een aanvaller code in de pagina krijgt, kan hij zo meer code laden.' + ignored, 'Gebruik blob: alleen in worker-src als je dat echt nodig hebt.');
        else if (/^http:\/\//.test(v)) add('middel', scriptDir, 'Onversleutelde scriptbron ' + orig, 'Scripts via http kunnen onderweg (wifi, proxy) worden vervangen.', 'Gebruik https, of nog beter een nonce.');
        else if (v === "'self'" && !strictOk) add('info', scriptDir, '\'self\' in scripts', '\'self\' is veilig zolang er op je eigen domein geen JSONP-endpoints, open redirects of door gebruikers geüploade bestanden staan. Is dat wel zo, dan kan een aanvaller via \'self\' toch code laden.', 'Gebruik een nonce met \'strict-dynamic\', of controleer dat je eigen domein geen bestanden van gebruikers serveert.');
        else {
          const r = riskyHost(v);
          if (r) add(sevH('hoog'), scriptDir, 'Gedeelde host ' + orig, 'Staat willekeurige scripts van een gedeelde host toe. ' + r.why + ignored, 'Host de bibliotheek zelf, of gebruik een nonce met \'strict-dynamic\'. Een pad achter de host helpt weinig: na een redirect kijkt de browser niet meer naar het pad.');
          else if (/^(\*\.|[a-z][a-z0-9+.-]*:\/\/\*\.)/.test(v)) add(sevH('laag'), scriptDir, 'Subdomein-joker ' + orig, 'Elk subdomein mag scripts leveren. Een vergeten of overgenomen subdomein (subdomain takeover) wordt zo een scriptbron.' + ignored, 'Noem de precieze hosts, of gebruik een nonce met \'strict-dynamic\'.');
        }
        if (/^'nonce-/.test(v)) {
          const val = orig.slice(7, -1);
          if (val.length < 22) add('middel', scriptDir, 'Korte nonce (' + val.length + ' tekens)', 'Een nonce moet onvoorspelbaar zijn: minstens 128 bits willekeur, base64 is dat 22 tekens of meer. Een korte of vaste nonce is te raden of over te nemen.', 'Laat de server per antwoord 16 willekeurige bytes maken (bijvoorbeeld crypto.randomBytes(16)) en die base64 coderen.');
          else add('info', scriptDir, 'Controleer of de nonce per antwoord verandert', 'Aan één policy is niet te zien of de nonce elke keer nieuw is. Een vaste nonce beschermt niets, want een aanvaller leest hem gewoon uit de pagina.', 'Haal de pagina twee keer op en vergelijk de nonce (bijvoorbeeld met Antwoorden vergelijken).');
        }
      });
    }

    // ---- object-src ----
    const obj = M['object-src'] || M['default-src'];
    if (!obj) add('hoog', 'object-src', 'object-src ontbreekt', 'Zonder object-src (en zonder default-src) mogen <object> en <embed> alles laden. Via plugin-inhoud is soms toch script uit te voeren, ook als script-src streng is.', 'Zet object-src \'none\'.');
    else if (!(obj.length === 1 && lc(obj[0]) === "'none'")) add('middel', 'object-src', 'object-src is niet \'none\'' + (M['object-src'] ? '' : ' (terugval op default-src)'), 'Bijna geen site heeft <object> of <embed> nog nodig. Alles wat je hier toestaat, is extra aanvalsoppervlak.', 'Zet object-src \'none\'.');
    else add('goed', 'object-src', 'object-src \'none\'', 'Plugins en <embed> zijn uitgezet.', '');

    // ---- base-uri ----
    const base = M['base-uri'];
    const usesNonce = hasNonce || hasHash || strictDyn;
    if (!base) add(usesNonce ? 'middel' : 'laag', 'base-uri', 'base-uri ontbreekt', 'base-uri valt niet terug op default-src. Wie een <base>-tag in de pagina krijgt, verandert waar relatieve scriptadressen naartoe wijzen.' + (usesNonce ? ' Bij een nonce-policy is dat extra gevaarlijk: de scripts houden hun nonce, maar komen van een andere server.' : ''), 'Zet base-uri \'none\' (of \'self\' als je een <base>-tag gebruikt).');
    else if (base.some((v) => v === '*' || /^https?:$/.test(lc(v)))) add('middel', 'base-uri', 'base-uri is te ruim', 'Elke basis-URL is toegestaan.', 'Zet base-uri \'none\' of \'self\'.');
    else add('goed', 'base-uri', 'base-uri is beperkt', '', '');

    // ---- frame-ancestors ----
    const fa = M['frame-ancestors'];
    if (!fa) add('middel', 'frame-ancestors', 'frame-ancestors ontbreekt', 'frame-ancestors valt niet terug op default-src. Zonder deze directive (of X-Frame-Options) mag elke site jouw pagina in een onzichtbaar frame zetten: clickjacking.', 'Zet frame-ancestors \'self\' of \'none\', als header (in een meta-tag werkt hij niet).');
    else if (fa.some((v) => v === '*' || /^https?:$/.test(lc(v)))) add('middel', 'frame-ancestors', 'frame-ancestors is te ruim', 'Elke site mag je pagina in een frame tonen.', 'Noem alleen de sites die dat echt nodig hebben, of zet \'none\'.');
    else add(P.source === 'meta' ? 'middel' : 'goed', 'frame-ancestors', 'frame-ancestors is gezet', P.source === 'meta' ? 'Maar in een meta-tag doet hij niets.' : 'Beschermt tegen clickjacking.', P.source === 'meta' ? 'Stuur hem als header mee.' : '');

    // ---- overig ----
    if (!M['default-src']) add('laag', 'default-src', 'default-src ontbreekt', 'Voor alles wat je niet apart noemt (plaatjes, fonts, verbindingen, frames) geldt dan geen beperking.', 'Zet default-src \'self\' als basis en maak daarna uitzonderingen.');
    if (!M['form-action']) add('laag', 'form-action', 'form-action ontbreekt', 'form-action valt niet terug op default-src. Een ingevoegd formulier kan gegevens dan naar elke server sturen.', 'Zet form-action \'self\'.');
    const style = M['style-src'] || M['default-src'];
    if (style && style.map(lc).includes("'unsafe-inline'")) add('info', 'style-src', '\'unsafe-inline\' in styles', 'Minder erg dan bij scripts, maar met ingevoegde CSS kan een aanvaller de pagina misleidend opmaken of soms tekens uit velden afleiden.', 'Gebruik waar het kan stylesheets of een nonce voor styles.');
    if (!M['require-trusted-types-for']) add('info', 'trusted-types', 'Geen Trusted Types', 'Trusted Types dwingt af dat code alleen gecontroleerde waarden aan gevaarlijke plekken zoals innerHTML geeft. Zo voorkom je DOM-XSS.', 'Overweeg require-trusted-types-for \'script\', eerst in Report-Only.');
    if (!M['report-uri'] && !M['report-to']) add('info', 'report-uri', 'Geen rapportage-adres', 'Zonder report-uri of report-to zie je niet wanneer de policy iets blokkeert, of wanneer iemand iets probeert.', 'Voeg report-to (met een Reporting-Endpoints-header) of report-uri toe.');

    const cnt = { hoog: 0, middel: 0, laag: 0, info: 0, goed: 0 };
    F.forEach((f) => { cnt[f.sev]++; });
    const score = Math.max(0, 100 - cnt.hoog * 25 - cnt.middel * 12 - cnt.laag * 4);
    const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 55 ? 'C' : score >= 35 ? 'D' : 'F';
    return { findings: sortBySev(F), counts: cnt, score, grade, strict: strictOk, scriptDir };
  }

  /** Een strengere, nonce-gebaseerde policy, met de overige directives uit de invoer overgenomen. */
  function suggestCsp(policy) {
    const M = (policy && policy.map) || {};
    const lines = [
      "script-src 'nonce-{NONCE}' 'strict-dynamic' https: 'unsafe-inline'",
      "object-src 'none'",
      "base-uri 'none'",
      "frame-ancestors 'self'",
      "form-action 'self'",
    ];
    const keep = ['default-src', 'style-src', 'img-src', 'font-src', 'connect-src', 'media-src', 'frame-src', 'worker-src', 'manifest-src'];
    const carried = [];
    keep.forEach((k) => {
      if (!M[k]) return;
      let v = M[k].filter((x) => x !== '*' && !/^'unsafe-eval'$/i.test(x) && !(k === 'default-src' && /^(data:|blob:|https?:)$/i.test(x)));
      if (M[k].includes('*') && !v.some((x) => /^'self'$/i.test(x))) v.unshift("'self'");
      if (k === 'default-src') v = v.filter((x) => !/^'unsafe-inline'$/i.test(x));
      if (!v.length) v = ["'self'"];
      carried.push(k + ' ' + v.join(' '));
    });
    if (!M['default-src']) carried.unshift("default-src 'self'");
    if (M['upgrade-insecure-requests']) carried.push('upgrade-insecure-requests');
    const rep = M['report-to'] ? 'report-to ' + M['report-to'].join(' ') : M['report-uri'] ? 'report-uri ' + M['report-uri'].join(' ') : 'report-uri /csp-rapport';
    const all = lines.concat(carried, [rep]);
    return { header: 'Content-Security-Policy:\n  ' + all.join(';\n  '), carried: carried.length };
  }
  HD.parseCsp = parseCsp; HD.analyseCsp = analyseCsp; HD.suggestCsp = suggestCsp;

  const CSP_DEMOS = {
    zwak: "Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://*.googleapis.com data:; style-src 'self' 'unsafe-inline'; img-src * data:; report-uri /csp-violation",
    strikt: "Content-Security-Policy: script-src 'nonce-r4nd0mR4nd0mB4se64Q2xkVg' 'strict-dynamic' https: 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'; default-src 'self'; img-src 'self' data:; report-to csp-endpoint",
    report: "Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self' https://*.cloudfront.net; object-src 'none'; frame-ancestors 'none'",
  };

  CS.registerLab('cspaudit', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '6', spellcheck: 'false', 'aria-label': 'Content-Security-Policy' }); ta.value = cfg.csp || CSP_DEMOS.zwak;
    const demoRow = el('div', {});
    const out = el('div', { 'aria-live': 'polite' });
    let demo = cfg.csp ? '' : 'zwak';
    function drawDemos() {
      demoRow.innerHTML = '';
      demoRow.append(chips([['zwak', 'Voorbeeld: zwakke policy'], ['strikt', 'Voorbeeld: strikte nonce-policy'], ['report', 'Voorbeeld: alleen rapporteren']], demo, (k) => { demo = k; ta.value = CSP_DEMOS[k]; drawDemos(); run(); }));
    }
    function run() {
      out.innerHTML = '';
      const pols = parseCsp(ta.value);
      if (!pols.length) { out.append(el('p', { class: 'found-note', text: 'Plak een Content-Security-Policy: de header, de waarde of een meta-tag.' })); return; }
      if (pols.length > 1) out.append(el('div', { class: 'callout info' }, el('p', { text: 'Je plakte ' + pols.length + ' policies. De browser past ze allemaal tegelijk toe: iets mag alleen als élke afgedwongen policy het toestaat. Een tweede policy kan dus alleen strenger maken, nooit ruimer. Hieronder staat elke policy apart.' })));
      pols.forEach((p, i) => {
        const r = analyseCsp(p);
        if (pols.length > 1) out.append(el('h4', { text: 'Policy ' + (i + 1) + (p.reportOnly ? ' (alleen rapporteren)' : '') }));
        out.append(el('div', { class: 'hq-grade' }, [el('span', { class: 'g', text: r.grade }), el('div', {}, [el('div', { class: 'num', text: r.score + ' / 100' }), el('div', { class: 'found-note', style: 'margin:0', text: r.counts.hoog + ' hoog, ' + r.counts.middel + ' middel, ' + r.counts.laag + ' laag. Een cijfer voor deze policy, niet voor de hele site.' })])]));
        const dl = el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, [el('th', { text: 'Directive' }), el('th', { text: 'Waarden' })])), el('tbody', {}, p.directives.map((d) => el('tr', {}, [el('td', { class: 'num', text: d.name }), el('td', { class: 'num', text: d.values.join(' ') || '(geen waarde)' })])))]));
        out.append(dl, checkList(r.findings));
        const sug = suggestCsp(p);
        const pre = el('pre', { class: 'sqlquery hq-cmd hq-code', text: sug.header });
        const cp = el('button', { type: 'button', class: 'btn small' }, [CS.icon('copy', 14), el('span', { text: 'Kopieer' })]); cp.addEventListener('click', () => copy(sug.header, cp));
        out.append(el('h4', { text: 'Voorstel: een strengere policy' }), el('div', { class: 'hq-cmdrow' }, [pre, cp]),
          el('div', { class: 'callout tip' }, [
            el('p', { text: 'Vervang {NONCE} per antwoord door een nieuwe, willekeurige waarde van minstens 128 bits (base64) en zet diezelfde waarde als nonce-attribuut op elk <script> dat je zelf plaatst. \'strict-dynamic\' laat die scripts verdere scripts laden; https: en \'unsafe-inline\' zijn alleen terugval voor oude browsers en worden door moderne genegeerd.' }),
            el('p', { text: (sug.carried ? 'De regels na form-action komen uit jouw policy (zonder jokers en unsafe-eval). Controleer ze. ' : '') + 'Zet hem eerst als Content-Security-Policy-Report-Only live, lees de meldingen, en dwing hem dan af.' }),
          ]));
      });
    }
    ta.addEventListener('input', () => { demo = ''; drawDemos(); run(); });
    drawDemos();
    wrap.append(el('label', { text: 'Plak een Content-Security-Policy (header, kale waarde of meta-tag; ook Report-Only)' }), ta, demoRow, out,
      el('p', { class: 'found-note', text: 'In de geest van Google\'s CSP Evaluator. De tool leest de policy; hij test niets op de site zelf. Een goede CSP is een tweede verdedigingslinie: het eerste blijft invoer goed coderen.' }));
    run();
    container.append(shell('<b>CSP-evaluator</b> — houdt deze policy XSS echt tegen?', wrap));
  });

  // =====================================================================
  //  2. Cookie-audit
  // =====================================================================
  const SESSION_RE = /^(?:__host-|__secure-)?(?:phpsessid|jsessionid|asp\.net_sessionid|aspxauth|\.aspxauth|connect\.sid|laravel_session|ci_session|sid|sessid|session|sess|.*[_.-]session|.*sess(?:ion)?[_-]?id|auth.*|.*[_-]auth|.*token.*|jwt|access.*|refresh.*|remember.*|.*login.*)$/i;
  const CSRF_RE = /csrf|xsrf|requestverificationtoken/i;
  const SENSITIVE_KEYS = /^(e-?mail|mail|role|roles|admin|is_?admin|isadmin|groups?|permissions?|scope|password|pass|pwd|bsn|ssn|iban|phone|telefoon|tel|address|adres|name|naam|first_?name|last_?name|birth.*|dob|user_?id|userid|uid|sub|tenant|salary)$/i;

  function parseSetCookie(text) {
    const out = [];
    String(text || '').split(/\r?\n/).forEach((line, i) => {
      let l = line.trim(); if (!l) return;
      l = l.replace(/^set-cookie\s*:\s*/i, '');
      const parts = l.split(';');
      const first = parts.shift();
      const eq = first.indexOf('=');
      if (eq < 1) return;
      const c = { line: i + 1, raw: line.trim(), name: first.slice(0, eq).trim(), value: first.slice(eq + 1).trim().replace(/^"(.*)"$/, '$1'), attrs: {}, attrOrder: [] };
      parts.forEach((p) => {
        const k = p.split('=')[0].trim(); if (!k) return;
        const v = p.indexOf('=') >= 0 ? p.slice(p.indexOf('=') + 1).trim() : true;
        const key = k.toLowerCase(); c.attrs[key] = v; c.attrOrder.push(k);
      });
      out.push(c);
    });
    return out;
  }

  function decodeJwt(v) {
    const m = String(v || '').match(/^(eyJ[\w-]*)\.(eyJ[\w-]*)\.([\w-]*)$/);
    if (!m) return null;
    const header = tryJson(b64text(m[1])); const payload = tryJson(b64text(m[2]));
    if (!header || !payload) return null;
    return { header, payload, signed: !!m[3] };
  }
  function decodeB64Json(v) {
    let s = String(v || ''); try { s = decodeURIComponent(s); } catch (e) { /* laat staan */ }
    if (/^[{[]/.test(s)) { const j = tryJson(s); if (j) return { json: j, how: 'leesbare JSON' }; }
    if (!/^[A-Za-z0-9+/_-]{12,}={0,2}$/.test(s)) return null;
    const t = b64text(s); if (!t || !/^\s*[{[]/.test(t)) return null;
    const j = tryJson(t); return j ? { json: j, how: 'base64-JSON' } : null;
  }
  const flat = (o, pre) => Object.entries(o || {}).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? flat(v, (pre || '') + k + '.') : [[(pre || '') + k, v]]));

  /** Beoordeelt cookies. now = referentietijd in ms (voor Expires). */
  function analyseCookies(text, now) {
    const T = now == null ? Date.now() : now;
    return parseSetCookie(text).map((c) => {
      const F = [];
      const add = (sev, title, txt, fix) => F.push({ sev, title, text: txt, fix });
      const a = c.attrs;
      const kind = CSRF_RE.test(c.name) ? 'csrf' : SESSION_RE.test(c.name) ? 'sessie' : 'overig';
      const sess = kind === 'sessie';
      const secure = 'secure' in a, httpOnly = 'httponly' in a;
      const ss = typeof a.samesite === 'string' ? a.samesite.toLowerCase() : (a.samesite === true ? '' : null);
      const domain = typeof a.domain === 'string' ? a.domain.replace(/^\./, '') : null;
      const path = typeof a.path === 'string' ? a.path : null;
      const lower = c.name.toLowerCase();

      // prefixen
      if (lower.startsWith('__host-')) {
        const bad = [];
        if (!secure) bad.push('Secure ontbreekt'); if (path !== '/') bad.push('Path is niet /'); if ('domain' in a) bad.push('er staat een Domain');
        if (bad.length) add('hoog', 'Prefix __Host- maar de regels kloppen niet', 'Een __Host--cookie moet Secure hebben, Path=/ en géén Domain. Hier: ' + bad.join(', ') + '. De browser weigert dit cookie dan helemaal: het wordt niet gezet.', 'Zet Secure en Path=/ en haal Domain weg.');
        else add('goed', 'Prefix __Host-', 'Het cookie hoort alleen bij deze host, via https, voor de hele site. Een subdomein kan het niet overschrijven.', '');
      } else if (lower.startsWith('__secure-')) {
        if (!secure) add('hoog', 'Prefix __Secure- zonder Secure', 'Een __Secure--cookie moet de vlag Secure hebben. Zonder die vlag weigert de browser het cookie.', 'Voeg Secure toe.');
        else add('goed', 'Prefix __Secure-', 'De browser accepteert dit cookie alleen via https met Secure.', sess && !domain ? 'Nog strenger: __Host-, dan kan ook geen subdomein het cookie overschrijven.' : '');
      } else if (sess) add('info', 'Geen __Host--prefix', 'Met de prefix __Host- dwingt de browser zelf Secure, Path=/ en geen Domain af. Dan kan een (overgenomen) subdomein jouw sessiecookie niet vooraf zetten of overschrijven (session fixation, cookie tossing).', 'Noem het cookie __Host-' + c.name + '.');

      // Secure
      if (!secure) add(sess ? 'hoog' : kind === 'csrf' ? 'middel' : 'laag', 'Secure ontbreekt', 'Het cookie gaat ook mee over onversleuteld http. Op een open wifi of via een proxy kan iemand het dan meelezen.' + (sess ? ' Bij een sessiecookie betekent dat: het account overnemen.' : ''), 'Voeg Secure toe en stuur http door naar https (met HSTS).');
      else add('goed', 'Secure', 'Gaat alleen over https.', '');
      // HttpOnly
      if (!httpOnly) {
        if (kind === 'csrf') add('info', 'Geen HttpOnly (bij een CSRF-token vaak bewust)', 'Bij het double-submit-patroon leest JavaScript dit token en stuurt het als header mee. Dan moet het leesbaar zijn. Het token is geen sessie: wie het leest, heeft nog geen account.', 'Prima als je framework het zo gebruikt. Zorg wel voor Secure en SameSite.');
        else add(sess ? 'hoog' : 'laag', 'HttpOnly ontbreekt', 'JavaScript op de pagina kan dit cookie lezen. Bij een XSS-lek steelt een aanvaller het zo.' + (sess ? ' Voor een sessiecookie is dat de snelste weg naar een overgenomen account.' : ''), 'Voeg HttpOnly toe, tenzij je eigen JavaScript de waarde echt moet lezen.');
      } else add('goed', 'HttpOnly', 'JavaScript kan het cookie niet lezen.', '');
      // SameSite
      if (ss === null) add(sess ? 'middel' : 'info', 'SameSite ontbreekt', 'Chrome en Edge behandelen een cookie zonder SameSite als Lax (met een korte uitzondering voor POST vlak na het zetten). Andere browsers doen dat niet allemaal. Je bescherming tegen CSRF hangt dan af van de browser van je bezoeker.', 'Zet SameSite expliciet: Lax voor een sessie, Strict als het kan.');
      else if (ss === 'none') {
        if (!secure) add('hoog', 'SameSite=None zonder Secure', 'Moderne browsers weigeren een cookie met SameSite=None zonder Secure. Het wordt dus niet gezet, en de site werkt mogelijk niet zoals je denkt.', 'Voeg Secure toe, of kies Lax.');
        else add(sess ? 'middel' : 'info', 'SameSite=None', 'Het cookie gaat ook mee bij verzoeken die een andere site start (formulieren, plaatjes, fetch). Dan is er een aparte CSRF-bescherming nodig.' + (sess ? ' Voor een gewone sessie is dat zelden nodig.' : ''), 'Gebruik Lax, tenzij het cookie echt in een iframe of bij een andere site moet werken.');
      } else if (ss === 'lax') add('goed', 'SameSite=Lax', 'Gaat mee bij gewone links naar je site, niet bij formulieren of verzoeken die een andere site start.', '');
      else if (ss === 'strict') add('goed', 'SameSite=Strict', 'Gaat alleen mee bij verzoeken vanaf je eigen site.', '');
      else add('middel', 'Onbekende SameSite-waarde "' + a.samesite + '"', 'De browser kent alleen Strict, Lax en None. Een andere waarde telt als ontbrekend.', 'Kies Strict, Lax of None.');
      // Domain
      if (domain) add(sess ? 'middel' : 'laag', 'Domain=' + domain + ' maakt het cookie breed', 'Met een Domain gaat het cookie mee naar ' + domain + ' én elk subdomein daarvan. Elk subdomein kan het ook lezen en overschrijven. Wijst een vergeten DNS-record naar een opgezegde clouddienst, dan kan iemand dat subdomein overnemen (subdomain takeover) en zo dit cookie ontvangen.', 'Laat Domain weg: dan is het cookie alleen voor deze ene host. Moet het gedeeld worden, houd dan je DNS bij en ruim oude records op.');
      else if (!lower.startsWith('__host-')) add('goed', 'Geen Domain (alleen deze host)', 'Subdomeinen krijgen het cookie niet.', '');
      // Path
      if (path && path !== '/') add('info', 'Path=' + path, 'Path bepaalt alleen waar het cookie meegaat. Het is geen beveiligingsgrens: een pagina op een ander pad van dezelfde site kan het cookie toch bereiken.', 'Vertrouw niet op Path voor afscherming.');
      // Levensduur
      let life = null, how = '';
      if (a['max-age'] != null && a['max-age'] !== true && /^-?\d+$/.test(String(a['max-age']).trim())) { life = +a['max-age']; how = 'Max-Age'; }
      else if (typeof a.expires === 'string') { const t = Date.parse(a.expires); if (!isNaN(t)) { life = Math.round((t - T) / 1000); how = 'Expires'; } }
      if (life == null) add('info', 'Sessiecookie (geen Expires of Max-Age)', 'Het cookie verdwijnt als de browser sluit. Let op: browsers die tabbladen herstellen, bewaren het soms toch langer. Laat de server de sessie dus ook zelf laten verlopen.', '');
      else if (life <= 0) add('info', 'Verlopen (' + how + ')', 'Deze regel verwijdert het cookie. Zo log je iemand bijvoorbeeld uit.', '');
      else {
        const days = life / 86400;
        const span = days >= 2 ? Math.round(days) + ' dagen' : Math.round(life / 3600) + ' uur';
        if (sess && days > 30) add('middel', 'Lange levensduur: ' + span, 'Een sessie die zo lang geldig blijft, is ook zo lang bruikbaar voor wie het cookie in handen krijgt.', 'Houd een sessie kort (uren) met een vervaltijd bij inactiviteit, en laat de server haar ook echt beëindigen bij uitloggen.');
        else if (sess && days > 1) add('laag', 'Levensduur: ' + span, 'Langer dan een werkdag. Prima voor "onthoud mij", maar dan hoort er een aparte, intrekbare token bij.', 'Kies een korte sessie plus een vervaltijd bij inactiviteit.');
        else if (days > 400) add('info', 'Levensduur: ' + span, 'Chrome kapt cookies af op 400 dagen. Meer heeft geen zin.', '');
        else add('goed', 'Levensduur: ' + span, '', '');
      }
      // Waarde
      const jwt = decodeJwt(c.value);
      let decoded = null;
      if (jwt) {
        decoded = { kind: 'JWT', data: { header: jwt.header, payload: jwt.payload } };
        const leaks = flat(jwt.payload).filter(([k]) => SENSITIVE_KEYS.test(k.split('.').pop()));
        const alg = String(jwt.header.alg || '').toLowerCase();
        if (alg === 'none' || !jwt.signed) add('hoog', 'JWT zonder handtekening (alg ' + (jwt.header.alg || '?') + ')', 'Zonder handtekening kan iedereen de inhoud aanpassen. Accepteert de server zo\'n token, dan kiest de gebruiker zelf zijn rol.', 'Laat de server alleen ondertekende tokens met een vast algoritme accepteren.');
        add(leaks.length ? 'middel' : 'info', 'De waarde is een JWT: iedereen kan hem lezen', 'Een JWT is ondertekend, niet versleuteld. De inhoud staat gewoon leesbaar in het cookie' + (leaks.length ? ', en lekt: ' + leaks.map(([k, v]) => k + ' = ' + JSON.stringify(v)).join(', ') + '.' : '.') + ' Wie het cookie ziet (logbestand, proxy, gedeelde pc), ziet die gegevens ook.', 'Zet geen persoonsgegevens of rollen in een token in een cookie. Gebruik liever een willekeurige sessie-ID en houd de gegevens op de server.');
        if (jwt.payload.exp) { const left = jwt.payload.exp * 1000 - T; if (left > 30 * 86400000) add('laag', 'Token blijft ' + Math.round(left / 86400000) + ' dagen geldig (exp)', 'Een JWT is lastig in te trekken. Hoe langer hij geldt, hoe langer een gestolen token bruikbaar is.', 'Kort leven (minuten) plus een refresh-token dat je kunt intrekken.'); }
      } else {
        const bj = decodeB64Json(c.value);
        if (bj) {
          decoded = { kind: bj.how, data: bj.json };
          const leaks = flat(bj.json).filter(([k]) => SENSITIVE_KEYS.test(k.split('.').pop()) || /admin|role|priv/i.test(k));
          add(leaks.length ? 'middel' : 'laag', 'De waarde is ' + bj.how + ' zonder handtekening', 'Dit is geen geheim: decoderen is geen ontsleutelen. Inhoud: ' + flat(bj.json).map(([k, v]) => k + ' = ' + JSON.stringify(v)).join(', ') + '. De gebruiker kan dit lezen en aanpassen.' + (leaks.length ? ' Let vooral op ' + leaks.map((x) => x[0]).join(', ') + ': als de server die velden vertrouwt, kan iemand zichzelf meer rechten geven.' : ''), 'Bewaar alleen niet-gevoelige voorkeuren in het cookie, of onderteken het (HMAC) en controleer de handtekening op de server.');
        } else if (/^(true|false|yes|no|0|1|admin|user|guest)$/i.test(c.value) && /admin|role|priv|level|is_?|auth/i.test(c.name)) {
          add('middel', 'Leesbare rechten-waarde: ' + c.name + '=' + c.value, 'Het lijkt erop dat de server rechten uit een cookie haalt dat de gebruiker zelf kan wijzigen.', 'Bepaal rechten altijd op de server, aan de hand van de sessie.');
        } else if (sess && c.value.length < 16) add('middel', 'Korte sessiewaarde (' + c.value.length + ' tekens)', 'Een sessie-ID moet minstens 128 bits willekeur bevatten (zo\'n 22 tekens of meer). Kort of voorspelbaar is te raden.', 'Laat het framework een sessie-ID maken met een cryptografisch veilige generator.');
      }
      const worst = F.reduce((m, f) => (SEV_RANK[f.sev] < SEV_RANK[m] ? f.sev : m), 'goed');
      // voorbeeld
      const nm = lower.startsWith('__host-') || lower.startsWith('__secure-') ? c.name.replace(/^__secure-/i, '__Host-') : (sess ? '__Host-' + c.name : c.name);
      const good = 'Set-Cookie: ' + nm + '=<waarde>; Path=/; Secure' + (kind === 'csrf' ? '' : '; HttpOnly') + '; SameSite=' + (sess ? 'Lax' : kind === 'csrf' ? 'Strict' : 'Lax') + (sess ? '' : '; Max-Age=' + Math.min(life && life > 0 ? life : 2592000, 2592000));
      return { name: c.name, value: c.value, kind, attrs: a, findings: sortBySev(F), worst, decoded, good, lifeSeconds: life };
    });
  }
  HD.parseSetCookie = parseSetCookie; HD.analyseCookies = analyseCookies; HD.decodeJwt = decodeJwt; HD.decodeB64Json = decodeB64Json;

  const DEMO_COOKIES = [
    'Set-Cookie: PHPSESSID=9f2c1e7ab04d4c55e1a3b8c6d2f7a901; path=/',
    'Set-Cookie: auth_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMDQyIiwiZW1haWwiOiJqLmphbnNlbkBleGFtcGxlLmNvbSIsInJvbGUiOiJhZG1pbiIsInRlbmFudCI6ImdsYXplbmh1aXMiLCJleHAiOjE4MzAyOTc2MDB9.Zm9yLWRlbW8tb25seS1ub3QtYS1yZWFsLXNpZw; Domain=.example.com; Path=/; Expires=Sat, 01 Jan 2028 00:00:00 GMT; SameSite=None',
    'Set-Cookie: __Host-sid=Qm9vbS1kZW1vLXNlc3Npb24taWQtNzc0MjE; Path=/; Secure; HttpOnly; SameSite=Lax',
    'Set-Cookie: prefs=eyJ0aGVtZSI6ImRvbmtlciIsImxhbmciOiJubCIsInVzZXJJZCI6MTA0MiwiaXNBZG1pbiI6ZmFsc2V9; Max-Age=31536000; Path=/',
    'Set-Cookie: __Secure-csrf=Hk29dLq0aZ7mXv3sP1nB; Path=/; SameSite=Strict',
    'Set-Cookie: XSRF-TOKEN=c2f1a7d09e3b4b8f; Path=/; Secure; SameSite=Strict',
  ].join('\n');

  CS.registerLab('cookieaudit', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '7', spellcheck: 'false', 'aria-label': 'Set-Cookie-regels, één per regel' }); ta.value = cfg.cookies || DEMO_COOKIES;
    const out = el('div', { 'aria-live': 'polite' });
    function run() {
      out.innerHTML = '';
      const res = analyseCookies(ta.value);
      if (!res.length) { out.append(el('p', { class: 'found-note', text: 'Plak een of meer Set-Cookie-regels, één per regel (uit curl -i, Burp of het tabblad Netwerk).' })); return; }
      const sess = res.filter((r) => r.kind === 'sessie').length;
      const hi = res.filter((r) => r.worst === 'hoog').length;
      const noSec = res.filter((r) => !('secure' in r.attrs)).length;
      out.append(el('div', { class: 'stat-row' }, [stat(String(res.length), 'cookies'), stat(String(sess), 'sessie of token'), stat(String(hi), 'met een hoog risico'), stat(String(noSec), 'zonder Secure')]));
      res.forEach((r) => {
        const box = el('div', { style: 'margin-top:22px' });
        box.append(el('h4', { style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:4px' }, [sevTag(r.worst), el('span', { class: 'num', style: 'word-break:break-all', text: r.name }), el('span', { class: 'found-note', style: 'margin:0', text: r.kind === 'sessie' ? 'sessie of token: streng beoordeeld' : r.kind === 'csrf' ? 'CSRF-token' : 'overig cookie' })]));
        box.append(checkList(r.findings));
        if (r.decoded) box.append(el('p', { class: 'found-note', text: 'Gedecodeerd (' + r.decoded.kind + '), als tekst:' }), el('pre', { class: 'sqlquery hq-code', text: JSON.stringify(r.decoded.data, null, 2) }));
        const cp = el('button', { type: 'button', class: 'btn small' }, [CS.icon('copy', 14), el('span', { text: 'Kopieer' })]); cp.addEventListener('click', () => copy(r.good, cp));
        box.append(el('p', { class: 'found-note', text: 'Zo kan het beter:' }), el('div', { class: 'hq-cmdrow' }, [el('pre', { class: 'sqlquery hq-cmd hq-code', text: r.good }), cp]));
        out.append(box);
      });
    }
    ta.addEventListener('input', run);
    wrap.append(el('label', { text: 'Plak Set-Cookie-regels, één per regel (de voorbeelden zijn verzonnen)' }), ta, out,
      el('p', { class: 'found-note', text: 'Sessie-achtige namen (session, sid, PHPSESSID, JSESSIONID, connect.sid, auth, token) worden strenger beoordeeld. Zet in een rapport nooit een echte sessiewaarde: lak die weg.' }));
    run();
    container.append(shell('<b>Cookie-audit</b> — vlaggen, prefixen, levensduur en wat de waarde verraadt', wrap));
  });

  // =====================================================================
  //  3. Antwoorden vergelijken
  // =====================================================================
  const NOISE = {
    datum: { label: 'Datums en tijden', rules: [
      [/\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT\b/g, '‹datum›'],
      [/\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?\b/g, '‹datum›'],
      [/\b1\d{9}(?:\d{3})?\b/g, '‹tijd›'],
    ] },
    token: { label: 'CSRF-tokens en nonces', rules: [
      [/((?:csrf|xsrf|_token|authenticity_token|__RequestVerificationToken|nonce)[\w-]*["']?\s*(?:[:=]|value=)\s*["']?)[A-Za-z0-9+/=_.-]{8,}/gi, '$1‹token›'],
      [/(\bname=["'](?:csrf|_token|authenticity_token|__RequestVerificationToken)[^"']*["'][^>]*?value=["'])[^"']+/gi, '$1‹token›'],
    ] },
    id: { label: 'Request-id\'s en UUID\'s', rules: [
      [/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '‹id›'],
      [/^((?:x-request-id|x-correlation-id|x-amzn-trace-id|x-amz-request-id|cf-ray|x-trace-id|traceparent|x-runtime|etag)\s*:\s*).+$/gim, '$1‹id›'],
      [/\b[0-9a-f]{16,}\b/gi, '‹id›'],
    ] },
  };
  function applyNoise(text, keys, custom) {
    let t = String(text || '');
    (keys || []).forEach((k) => (NOISE[k] ? NOISE[k].rules : []).forEach(([re, rep]) => { t = t.replace(re, rep); }));
    if (custom) { try { t = t.replace(new RegExp(custom, 'g'), '‹ruis›'); } catch (e) { /* ongeldige regex: negeren */ } }
    return t;
  }
  function parseHttpResponse(text) {
    const t = String(text || '').replace(/\r\n/g, '\n');
    const lines = t.split('\n');
    while (lines.length && !lines[0].trim()) lines.shift();
    const r = { statusLine: '', code: null, reason: '', headers: [], body: '' };
    if (!lines.length) return r;
    const m = lines[0].match(/^HTTP\/[\d.]+\s+(\d{3})\s*(.*)$/i);
    let i = 0;
    if (m) { r.statusLine = lines[0].trim(); r.code = +m[1]; r.reason = m[2].trim(); i = 1; }
    for (; i < lines.length; i++) {
      if (!lines[i].trim()) { i++; break; }
      const h = lines[i].match(/^([\w-]+)\s*:\s*(.*)$/);
      if (!h) break;
      r.headers.push([h[1], h[2]]);
    }
    r.body = lines.slice(i).join('\n');
    return r;
  }
  const byteLen = (s) => (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s).length : unescape(encodeURIComponent(s)).length);

  /** Regelgebaseerde diff met LCS. Geeft [{op:' '|'-'|'+', t}] en of hij is ingekort. */
  function lineDiff(a, b, maxCells) {
    let s = 0; while (s < a.length && s < b.length && a[s] === b[s]) s++;
    let ea = a.length, eb = b.length; while (ea > s && eb > s && a[ea - 1] === b[eb - 1]) { ea--; eb--; }
    const out = a.slice(0, s).map((t) => ({ op: ' ', t }));
    const X = a.slice(s, ea), Y = b.slice(s, eb); const n = X.length, m = Y.length;
    let rough = false;
    if ((n + 1) * (m + 1) > (maxCells || 4e6)) { rough = true; X.forEach((t) => out.push({ op: '-', t })); Y.forEach((t) => out.push({ op: '+', t })); }
    else {
      const W = m + 1; const dp = new Uint32Array((n + 1) * W);
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i * W + j] = X[i] === Y[j] ? dp[(i + 1) * W + j + 1] + 1 : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
      let i = 0, j = 0;
      while (i < n && j < m) {
        if (X[i] === Y[j]) { out.push({ op: ' ', t: X[i] }); i++; j++; }
        else if (dp[(i + 1) * W + j] >= dp[i * W + j + 1]) { out.push({ op: '-', t: X[i] }); i++; }
        else { out.push({ op: '+', t: Y[j] }); j++; }
      }
      while (i < n) out.push({ op: '-', t: X[i++] }); while (j < m) out.push({ op: '+', t: Y[j++] });
    }
    a.slice(ea).forEach((t) => out.push({ op: ' ', t }));
    return { ops: out, rough };
  }

  /** Vergelijkt twee ruwe antwoorden. opts: { noise: ['datum','token','id'], custom, msA, msB, mode: 'enum'|'idor' } */
  function compareResponses(rawA, rawB, opts) {
    const o = Object.assign({ noise: ['datum', 'token', 'id'], mode: 'enum' }, opts || {});
    const A1 = parseHttpResponse(rawA), B1 = parseHttpResponse(rawB);
    const nz = (s) => applyNoise(s, o.noise, o.custom);
    const hmap = (r) => { const m = {}; r.headers.forEach(([k, v]) => { const key = k.toLowerCase(); m[key] = m[key] ? m[key] + ' | ' + v : v; }); return m; };
    const HA = hmap(A1), HB = hmap(B1);
    const headerDiffs = [];
    const keys = Array.from(new Set(Object.keys(HA).concat(Object.keys(HB))));
    keys.forEach((k) => {
      if (k === 'content-length') return;
      const va = HA[k], vb = HB[k];
      if (va == null || vb == null) headerDiffs.push({ name: k, a: va, b: vb, kind: va == null ? 'alleen B' : 'alleen A' });
      else if (nz(k + ': ' + va) !== nz(k + ': ' + vb)) headerDiffs.push({ name: k, a: va, b: vb, kind: 'anders' });
    });
    const bodyA = nz(A1.body), bodyB = nz(B1.body);
    const diff = lineDiff(bodyA.split('\n'), bodyB.split('\n'));
    const changed = diff.ops.filter((x) => x.op !== ' ' && x.t.trim());
    const lenA = byteLen(A1.body), lenB = byteLen(B1.body);
    const nlenA = byteLen(bodyA), nlenB = byteLen(bodyB);
    const msA = o.msA === '' || o.msA == null ? null : +o.msA, msB = o.msB === '' || o.msB == null ? null : +o.msB;
    const signals = [];
    const sig = (key, title, text) => signals.push({ key, title, text });
    if (A1.code !== B1.code) sig('status', 'Statuscode verschilt: ' + (A1.code || '?') + ' tegenover ' + (B1.code || '?'), 'Alleen al de statuscode laat zien welk geval je hebt. Een script hoeft de pagina niet eens te lezen.');
    if (nlenA !== nlenB) sig('lengte', 'Lengte verschilt: ' + nlenA + ' tegenover ' + nlenB + ' bytes (na het wegfilteren van ruis)', 'Tools als Burp Intruder sorteren op lengte. Een vast verschil is genoeg om duizenden namen automatisch te testen.' + (Math.abs(nlenA - nlenB) <= 3 ? ' Het verschil is klein: controleer of het niet alleen de ingevulde naam is die terugkomt.' : ''));
    if (changed.length) sig('inhoud', 'Inhoud of foutmelding verschilt (' + changed.length + ' regel' + (changed.length === 1 ? '' : 's') + ')', 'Twee verschillende meldingen vertellen de aanvaller precies welk geval hij te pakken heeft.');
    const hdrSig = headerDiffs.filter((h) => !/^(date|expires|last-modified|age)$/.test(h.name));
    if (hdrSig.length) sig('headers', 'Headers verschillen: ' + hdrSig.map((h) => h.name).join(', '), 'Ook een extra cookie, een andere redirect (Location) of cache-header kan het verschil verraden.');
    let timing = null;
    if (msA != null && msB != null && !isNaN(msA) && !isNaN(msB) && msA >= 0 && msB >= 0) {
      const hi = Math.max(msA, msB), lo = Math.min(msA, msB);
      const ratio = lo > 0 ? hi / lo : (hi > 0 ? Infinity : 1);
      timing = { msA, msB, ratio, diff: hi - lo, leaks: ratio > 1.5 && hi - lo > 100 };
      if (timing.leaks) sig('timing', 'Timing verschilt: ' + msA + ' ms tegenover ' + msB + ' ms', 'Meer dan 1,5 keer en meer dan 100 ms verschil. Vaak komt dat doordat de server alleen voor een bestaand account het wachtwoord hasht (bcrypt, Argon2). Meet het wel een paar keer: één meting kan toeval zijn.');
    }
    let verdictText, leaks = signals.length > 0;
    if (o.mode === 'idor') {
      const okB = B1.code >= 200 && B1.code < 300;
      if (okB && nlenB > 40) verdictText = 'Antwoord B geeft gegevens terug. Controleer of jouw account dit object mocht zien: zo niet, dan is dit een mogelijke IDOR (Broken Object Level Authorization).';
      else if (B1.code === 403 || B1.code === 401) verdictText = 'De server weigert B. De toegangscontrole lijkt te werken.' + (A1.code === 404 || (signals.length && A1.code !== B1.code) ? ' Let wel: een verschil tussen 403 en 404 verraadt nog steeds welke objecten bestaan.' : '');
      else if (B1.code === 404) verdictText = 'De server zegt dat B niet bestaat. Vergelijk met een ID dat echt niet bestaat: geeft dat hetzelfde antwoord, dan verraadt de server niets.';
      else verdictText = 'Geen duidelijk beeld. Kijk zelf naar de verschillen hieronder.';
    } else verdictText = leaks ? 'Deze antwoorden verraden of een gebruiker bestaat.' : 'Deze antwoorden zijn niet van elkaar te onderscheiden (met deze ruisfilters).';
    return { a: A1, b: B1, lenA, lenB, nlenA, nlenB, headerDiffs, diff, changed, signals, timing, leaks, verdict: verdictText, mode: o.mode };
  }
  HD.parseHttpResponse = parseHttpResponse; HD.applyNoise = applyNoise; HD.lineDiff = lineDiff; HD.compareResponses = compareResponses;

  const respBody = (o) => JSON.stringify(o, null, 2);
  const mkResp = (status, date, rid, cookie, body) => 'HTTP/1.1 ' + status + '\nDate: ' + date + '\nContent-Type: application/json; charset=utf-8\nX-Request-Id: ' + rid + (cookie ? '\nSet-Cookie: ' + cookie : '') + '\nCache-Control: no-store\nContent-Length: ' + byteLen(body) + '\n\n' + body;
  const RESP_DEMOS = {
    lek: {
      a: mkResp('401 Unauthorized', 'Thu, 17 Dec 2026 10:42:07 GMT', '6f1c2a9e-4b7d-4c1e-9a3f-2d8e5b7c1a04', 'login_attempts=4; Path=/login; Secure; HttpOnly; SameSite=Strict',
        respBody({ ok: false, error: 'invalid_password', message: 'Het wachtwoord is onjuist.', attemptsLeft: 4, csrf: 'q8Zr2LmT0vXa91KcPe3s7Hd2' })),
      b: mkResp('404 Not Found', 'Thu, 17 Dec 2026 10:42:09 GMT', 'a03d77b1-02c4-4f9e-8d55-91b0c6e2f3aa', '',
        respBody({ ok: false, error: 'unknown_user', message: 'Er bestaat geen account met dit e-mailadres.', csrf: 'Wk3nB7xQe0Pz55RtYa1mLc9u' })),
      msA: '412', msB: '38',
    },
    goed: {
      a: mkResp('401 Unauthorized', 'Thu, 17 Dec 2026 11:05:51 GMT', 'c1d2e3f4-1111-4aaa-8bbb-0123456789ab', '',
        respBody({ ok: false, error: 'invalid_credentials', message: 'E-mailadres of wachtwoord onjuist.', csrf: 'Lp0Qe7Ys2Kd9Wm4Rb8Tn1Xv5' })),
      b: mkResp('401 Unauthorized', 'Thu, 17 Dec 2026 11:05:53 GMT', '9a8b7c6d-2222-4ccc-8ddd-ba9876543210', '',
        respBody({ ok: false, error: 'invalid_credentials', message: 'E-mailadres of wachtwoord onjuist.', csrf: 'Zt6Hn3Pq0Va8Lc2Me5Rs9Kw1' })),
      msA: '405', msB: '398',
    },
  };

  CS.registerLab('respdiff', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const S = { noise: ['datum', 'token', 'id'], mode: 'enum', demo: 'lek' };
    const taA = el('textarea', { rows: '12', spellcheck: 'false', 'aria-label': 'Ruw HTTP-antwoord A' });
    const taB = el('textarea', { rows: '12', spellcheck: 'false', 'aria-label': 'Ruw HTTP-antwoord B' });
    const msA = el('input', { type: 'number', min: '0', 'aria-label': 'Responstijd A in ms', style: 'max-width:140px' });
    const msB = el('input', { type: 'number', min: '0', 'aria-label': 'Responstijd B in ms', style: 'max-width:140px' });
    const custom = el('input', { type: 'text', spellcheck: 'false', placeholder: 'bijv. "ts":\\d+', 'aria-label': 'Eigen regex voor ruis' });
    const loadDemo = (k) => { const d = RESP_DEMOS[k]; taA.value = d.a; taB.value = d.b; msA.value = d.msA; msB.value = d.msB; };
    if (cfg.a) { taA.value = cfg.a; taB.value = cfg.b || ''; S.demo = ''; } else loadDemo('lek');
    const ctl = el('div', {}); const out = el('div', { 'aria-live': 'polite' });
    const labA = el('label', {}); const labB = el('label', {});
    function drawCtl() {
      ctl.innerHTML = '';
      labA.textContent = S.mode === 'enum' ? 'Antwoord A: bestaande gebruiker, fout wachtwoord' : 'Antwoord A: jouw eigen object (bijv. /api/facturen/1042)';
      labB.textContent = S.mode === 'enum' ? 'Antwoord B: niet-bestaande gebruiker' : 'Antwoord B: object van een ander account, met jouw sessie';
      ctl.append(el('div', { class: 'stamp', text: 'Wat onderzoek je?' }), chips([['enum', 'Gebruikersenumeratie'], ['idor', 'IDOR / toegangscontrole']], S.mode, (k) => { S.mode = k; drawCtl(); run(); }));
      ctl.append(el('div', { class: 'stamp', text: 'Demo (fictieve app login.glazenhuis.nm.lab)' }), chips([['lek', 'Login die lekt'], ['goed', 'Na herstel']], S.demo, (k) => { S.demo = k; loadDemo(k); drawCtl(); run(); }));
      ctl.append(el('div', { class: 'stamp', text: 'Ruis negeren' }), el('div', { class: 'chip-row' }, Object.keys(NOISE).map((k) => { const on = S.noise.includes(k); return el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), text: NOISE[k].label, onclick: () => { S.noise = on ? S.noise.filter((x) => x !== k) : S.noise.concat(k); drawCtl(); run(); } }); })));
    }
    function cell(v) { return el('td', { class: 'num', text: v == null || v === '' ? '—' : String(v) }); }
    function run() {
      out.innerHTML = '';
      if (!taA.value.trim() || !taB.value.trim()) { out.append(el('p', { class: 'found-note', text: 'Plak in beide vakken een ruw antwoord: statusregel, headers, lege regel, body.' })); return; }
      const r = compareResponses(taA.value, taB.value, { noise: S.noise, custom: custom.value.trim(), msA: msA.value, msB: msB.value, mode: S.mode });
      const bad = S.mode === 'enum' ? r.leaks : null;
      out.append(el('div', { class: 'hq-pathres' + (bad === false ? ' ok' : '') }, [el('p', {}, [verdict(bad === null ? null : !bad, bad === null ? 'Oordeel' : bad ? 'Lekt' : 'Gelijk'), el('span', { text: ' ' + r.verdict })])]));
      out.append(el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table' }, [
        el('thead', {}, el('tr', {}, [el('th', { text: '' }), el('th', { text: 'A' }), el('th', { text: 'B' })])),
        el('tbody', {}, [
          el('tr', {}, [el('td', { text: 'Status' }), cell(r.a.statusLine || '(geen statusregel)'), cell(r.b.statusLine || '(geen statusregel)')]),
          el('tr', {}, [el('td', { text: 'Lengte body (bytes)' }), cell(r.lenA), cell(r.lenB)]),
          el('tr', {}, [el('td', { text: 'Lengte na ruisfilter' }), cell(r.nlenA), cell(r.nlenB)]),
          el('tr', {}, [el('td', { text: 'Responstijd (ms)' }), cell(r.timing ? r.timing.msA : msA.value), cell(r.timing ? r.timing.msB : msB.value)]),
          el('tr', {}, [el('td', { text: 'Headers' }), cell(r.a.headers.length), cell(r.b.headers.length)]),
        ]),
      ])));
      if (r.signals.length) out.append(el('h4', { text: S.mode === 'enum' ? 'Waaraan je het verschil ziet' : 'Verschillen' }), checkList(r.signals.map((s) => ({ sev: S.mode === 'enum' ? 'hoog' : 'info', title: s.title, text: s.text }))));
      if (r.timing && !r.timing.leaks) out.append(el('p', { class: 'found-note', text: 'Timing: ' + r.timing.msA + ' tegenover ' + r.timing.msB + ' ms. Dat valt binnen de drempel (minder dan 1,5 keer of minder dan 100 ms verschil).' }));
      if (r.headerDiffs.length) {
        out.append(el('h4', { text: 'Headers die verschillen (na ruisfilter)' }), el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table' }, [
          el('thead', {}, el('tr', {}, [el('th', { text: 'Header' }), el('th', { text: 'Soort' }), el('th', { text: 'A' }), el('th', { text: 'B' })])),
          el('tbody', {}, r.headerDiffs.map((h) => el('tr', {}, [el('td', { class: 'num', text: h.name }), el('td', { text: h.kind }), cell(h.a), cell(h.b)]))),
        ])));
      }
      // body-diff
      out.append(el('h4', { text: 'Body: regel voor regel' }));
      const pre = el('pre', { class: 'sqlquery hq-code', 'aria-label': 'Verschil tussen de bodies; min is alleen in A, plus alleen in B' });
      const ops = r.diff.ops;
      const same = (y) => pre.append(document.createTextNode('  ' + y.t + '\n'));
      let k = 0;
      while (k < ops.length) {
        if (ops[k].op !== ' ') { pre.append(el('b', { text: (ops[k].op === '-' ? '- ' : '+ ') + ops[k].t + '\n' })); k++; continue; }
        let e = k; while (e < ops.length && ops[e].op === ' ') e++;
        const blk = ops.slice(k, e);
        const head = k === 0 ? 0 : 2, tail = e === ops.length ? 0 : 2;
        if (blk.length > head + tail + 2) { blk.slice(0, head).forEach(same); pre.append(document.createTextNode('  … ' + (blk.length - head - tail) + ' gelijke regels …\n')); blk.slice(blk.length - tail).forEach(same); }
        else blk.forEach(same);
        k = e;
      }
      if (!r.changed.length) pre.append(document.createTextNode('(na het ruisfilter zijn de bodies gelijk)\n'));
      out.append(pre, el('p', { class: 'found-note', text: '"- " staat alleen in A, "+ " alleen in B. Ruis is vervangen door ‹datum›, ‹token› of ‹id›.' + (r.diff.rough ? ' De bodies zijn zo groot dat de diff grof is: alles tussen het eerste en laatste verschil staat als weg en erbij.' : '') }));
      const fix = S.mode === 'enum' ? [
        'Eén generieke melding voor beide gevallen, zoals "E-mailadres of wachtwoord onjuist", met dezelfde statuscode, dezelfde headers en dezelfde body.',
        'Gelijke timing: laat de server ook voor onbekende accounts een wachtwoordhash controleren (tegen een vaste nep-hash), zodat beide paden even lang duren.',
        'Rate limiting per IP én per account, met oplopende vertraging of een CAPTCHA na een paar pogingen. Meld blokkades aan de echte eigenaar per mail, niet in het antwoord.',
        'Hetzelfde geldt voor registreren en wachtwoord vergeten: "Als dit adres bij ons bekend is, ontvang je een mail."',
        'Log en monitor veel mislukte pogingen op verschillende namen vanaf één bron: dat is een enumeratie- of password-spraying-poging.',
      ] : [
        'Controleer bij elk verzoek op de server of de ingelogde gebruiker eigenaar is van (of rechten heeft op) het gevraagde object. Een onvoorspelbaar ID is geen toegangscontrole.',
        'Geef voor "bestaat niet" en "mag je niet zien" hetzelfde antwoord (meestal 404), zodat niemand kan aftasten welke ID\'s bestaan.',
        'Test met twee accounts (Burp-extensies als Autorize doen dit voor je) en neem het op in je geautomatiseerde tests.',
      ];
      out.append(el('div', { class: 'callout info' }, [el('p', {}, el('strong', { text: 'Herstel voor de klant' })), el('ul', {}, fix.map((f) => el('li', { text: f })))]));
    }
    [taA, taB, msA, msB, custom].forEach((n) => n.addEventListener('input', () => { if (n === taA || n === taB) { S.demo = ''; drawCtl(); } run(); }));
    drawCtl();
    wrap.append(ctl, el('div', { class: 'hq-cols' }, [
      el('div', {}, [labA, taA, el('label', { text: 'Responstijd A (ms, optioneel)' }), msA]),
      el('div', {}, [labB, taB, el('label', { text: 'Responstijd B (ms, optioneel)' }), msB]),
    ]), el('label', { text: 'Eigen ruis-regex (optioneel; treffers worden ‹ruis›)' }), custom, out,
    el('p', { class: 'found-note', text: 'Plak twee antwoorden uit Burp (Repeater, tabblad Raw). De tool vergelijkt alleen wat je plakt; hij stuurt zelf niets. Test alleen binnen je scope en met testaccounts.' }));
    run();
    container.append(shell('<b>Antwoorden vergelijken</b> — verraadt de server wie er bestaat?', wrap));
  });

  // =====================================================================
  //  4. Kwetsbaarheden prioriteren
  // =====================================================================
  const DECISIONS = ['Nu handelen', 'Binnen een week', 'Gepland', 'Volgen'];
  const DEC_SEV = { 'Nu handelen': 'hoog', 'Binnen een week': 'middel', Gepland: 'laag', Volgen: 'info' };
  const EXPO_PTS = { internet: 15, intern: 6, geisoleerd: 0 };
  const ASSET_MUL = { hoog: 1, middel: 0.85, laag: 0.7 };
  const EXPO_LABEL = { internet: 'internet', intern: 'intern', geisoleerd: 'geïsoleerd' };

  const num = (s) => { const t = String(s == null ? '' : s).trim().replace('%', '').replace(',', '.'); if (t === '') return null; const n = +t; return isNaN(n) ? null : n; };
  function normExpo(s) { const t = String(s || '').toLowerCase(); if (/internet|extern|publiek|public|dmz|online/.test(t)) return 'internet'; if (/isol|offline|air.?gap/.test(t)) return 'geisoleerd'; return 'intern'; }
  function normAsset(s) { const t = String(s || '').toLowerCase(); if (/hoog|high|krit|crit|kroon/.test(t)) return 'hoog'; if (/laag|low/.test(t)) return 'laag'; return 'middel'; }
  const isYes = (s) => /^(ja|j|yes|y|true|1|x|kev|waar)$/i.test(String(s || '').trim());

  function parseVulnTable(text) {
    const lines = String(text || '').split(/\r?\n/).filter((l) => l.trim() && !/^\s*#/.test(l));
    if (!lines.length) return [];
    const delim = lines[0].includes('\t') ? '\t' : (lines[0].split(';').length >= lines[0].split(',').length ? ';' : ',');
    const split = (l) => l.split(delim).map((x) => x.trim().replace(/^"(.*)"$/, '$1'));
    let cols = { naam: 0, cvss: 1, epss: 2, kev: 3, expo: 4, asset: 5 };
    const head = split(lines[0]).map((h) => h.toLowerCase());
    const isHead = head.some((h) => /cvss|epss|kev|naam|name|cve/.test(h)) && !head.some((h) => /^\d+([.,]\d+)?$/.test(h));
    if (isHead) {
      const find = (re, d) => { const i = head.findIndex((h) => re.test(h)); return i >= 0 ? i : d; };
      cols = { naam: find(/naam|name|cve|titel|title|bevinding/, 0), cvss: find(/cvss/, 1), epss: find(/epss/, 2), kev: find(/kev/, 3), expo: find(/bloot|expo|internet|bereik/, 4), asset: find(/asset|waarde|value|belang/, 5) };
      lines.shift();
    }
    return lines.map((l, i) => {
      const c = split(l);
      let cvss = num(c[cols.cvss]); if (cvss != null) cvss = Math.max(0, Math.min(10, cvss));
      let epss = num(c[cols.epss]); if (epss != null && epss > 1) epss = epss / 100; if (epss != null) epss = Math.max(0, Math.min(1, epss));
      return { row: i + 1, name: c[cols.naam] || ('Regel ' + (i + 1)), cvss, epss, kev: isYes(c[cols.kev]), expo: normExpo(c[cols.expo]), asset: normAsset(c[cols.asset]) };
    });
  }

  /** De formule, ook zichtbaar in de tool:
   *  basis = CVSS × 3 (max 30)  +  EPSS × 30 (max 30)  +  KEV 25  +  blootstelling (internet 15, intern 6, geïsoleerd 0)
   *  score = basis × assetwaarde (hoog 1,0 · middel 0,85 · laag 0,7), afgerond op een geheel getal, maximaal 100.
   *  De beslissing volgt een SSVC-achtige boom (zie decide). Sortering: eerst beslissing, dan score. */
  function decide(v) {
    const cvss = v.cvss || 0, epss = v.epss || 0;
    const impact = cvss >= 9 || (cvss >= 7 && v.asset === 'hoog') ? 'hoog' : cvss >= 4 ? 'middel' : 'laag';
    const expl = v.kev ? 'actief' : epss >= 0.1 ? 'waarschijnlijk' : 'geen bewijs';
    let d, why;
    if (v.kev && v.expo === 'internet') { d = 'Nu handelen'; why = 'wordt aantoonbaar misbruikt (KEV) en is vanaf internet bereikbaar'; }
    else if (v.kev && impact === 'hoog' && v.expo !== 'geisoleerd') { d = 'Nu handelen'; why = 'wordt aantoonbaar misbruikt (KEV) met hoge impact'; }
    else if (epss >= 0.5 && v.expo === 'internet' && cvss >= 7) { d = 'Nu handelen'; why = 'grote kans op misbruik, bereikbaar vanaf internet, hoge ernst'; }
    else if (v.kev) { d = 'Binnen een week'; why = 'wordt aantoonbaar misbruikt (KEV), maar ' + (v.expo === 'geisoleerd' ? 'het systeem is geïsoleerd' : 'niet direct vanaf internet bereikbaar'); }
    else if (epss >= 0.1 && v.expo !== 'geisoleerd' && cvss >= 7) { d = 'Binnen een week'; why = 'reële kans op misbruik bij hoge ernst'; }
    else if (v.expo === 'internet' && cvss >= 9) { d = 'Binnen een week'; why = 'kritiek en vanaf internet bereikbaar'; }
    else if (cvss >= 7 || epss >= 0.1 || (v.expo === 'internet' && cvss >= 4)) { d = 'Gepland'; why = 'meenemen in de volgende patchronde'; }
    else { d = 'Volgen'; why = 'lage ernst en weinig kans op misbruik; houd EPSS en KEV in de gaten'; }
    return { decision: d, why, impact, exploitation: expl };
  }
  function prioritiseVulns(list) {
    const res = list.map((v) => {
      const pC = (v.cvss || 0) * 3, pE = (v.epss || 0) * 30, pK = v.kev ? 25 : 0, pX = EXPO_PTS[v.expo] || 0, mul = ASSET_MUL[v.asset] || 0.85;
      const score = Math.min(100, Math.round((pC + pE + pK + pX) * mul));
      const parts = [];
      if (v.kev) parts.push('op CISA KEV (+25)');
      parts.push('EPSS ' + (v.epss == null ? 'onbekend' : nl(v.epss, 2)) + ' (+' + nl(pE, 1) + ')');
      parts.push('CVSS ' + (v.cvss == null ? 'onbekend' : nl(v.cvss, 1)) + ' (+' + nl(pC, 1) + ')');
      parts.push((EXPO_LABEL[v.expo] || v.expo) + ' (+' + pX + ')');
      parts.push('asset ' + v.asset + ' (×' + nl(mul, 2) + ')');
      const dd = decide(v);
      return Object.assign({}, v, { score, parts, explain: parts.join(', '), decision: dd.decision, decisionWhy: dd.why, impact: dd.impact, exploitation: dd.exploitation, missing: v.cvss == null || v.epss == null });
    });
    res.sort((a, b) => DECISIONS.indexOf(a.decision) - DECISIONS.indexOf(b.decision) || b.score - a.score || (b.cvss || 0) - (a.cvss || 0));
    res.forEach((r, i) => { r.rank = i + 1; });
    return res;
  }
  function vulnsToMarkdown(res) {
    const esc = (s) => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    const rows = ['| # | Kwetsbaarheid | CVSS | EPSS | KEV | Blootstelling | Asset | Score | Beslissing | Waarom |', '|---|---|---|---|---|---|---|---|---|---|'];
    res.forEach((r) => rows.push('| ' + [r.rank, esc(r.name), r.cvss == null ? '?' : nl(r.cvss, 1), r.epss == null ? '?' : nl(r.epss, 2), r.kev ? 'ja' : 'nee', EXPO_LABEL[r.expo], r.asset, r.score, r.decision, esc(r.decisionWhy + '; ' + r.explain)].join(' | ') + ' |'));
    rows.push('', '_Score = (CVSS × 3 + EPSS × 30 + 25 bij KEV + blootstelling 15/6/0) × assetwaarde 1,0/0,85/0,7. EPSS- en KEV-gegevens: controleer de actuele waarden bij FIRST (first.org/epss) en CISA (cisa.gov/known-exploited-vulnerabilities-catalog)._');
    return rows.join('\n');
  }
  HD.parseVulnTable = parseVulnTable; HD.prioritiseVulns = prioritiseVulns; HD.vulnsToMarkdown = vulnsToMarkdown; HD.vulnDecide = decide;

  const DEMO_VULNS = [
    'naam;cvss;epss;kev;blootstelling;asset',
    'CVE-2021-44228 (Log4Shell, Log4j);10.0;0.94;ja;internet;hoog',
    'CVE-2023-34362 (MOVEit Transfer, SQL-injectie);9.8;0.94;ja;internet;hoog',
    'CVE-2023-4966 (Citrix Bleed, NetScaler);9.4;0.94;ja;internet;middel',
    'CVE-2020-1472 (Zerologon, domeincontroller);10.0;0.94;ja;intern;hoog',
    'CVE-2021-3156 (Baron Samedit, sudo);7.8;0.30;ja;intern;middel',
    'CVE-2024-6387 (regreSSHion, OpenSSH);8.1;0.40;nee;internet;middel',
    'CVE-2023-48795 (Terrapin, SSH);5.9;0.55;nee;internet;laag',
    'CVE-2023-38545 (curl SOCKS5);9.8;0.02;nee;intern;laag',
    'Verouderde jQuery op intranet (pentestbevinding);6.1;0.01;nee;geisoleerd;laag',
  ].join('\n');

  function scatter(res) {
    const W = 560, H = 340, L = 56, R = 20, T = 16, B = 50;
    const pw = W - L - R, ph = H - T - B;
    const X = (v) => L + (v / 10) * pw, Y = (v) => T + (1 - v) * ph;
    const pts = res.filter((r) => r.cvss != null && r.epss != null);
    const kev = pts.filter((r) => r.kev).length;
    const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', style: 'max-width:' + W + 'px;display:block;height:auto', role: 'img', 'aria-label': 'Spreidingsplot van ' + pts.length + ' kwetsbaarheden: horizontaal CVSS-basisscore 0 tot 10, verticaal EPSS-kans 0 tot 1. ' + kev + ' staan op CISA KEV (gevulde vierkantjes). Rechtsboven: ' + pts.filter((r) => r.cvss >= 7 && r.epss >= 0.1).map((r) => '#' + r.rank).join(', ') + '.' });
    // kwadrant "eerst"
    svg.append(svgEl('rect', { x: X(7), y: Y(1), width: X(10) - X(7), height: Y(0.1) - Y(1), fill: 'currentColor', opacity: '0.06' }));
    const tx = (x, y, s, a) => { const t = svgEl('text', Object.assign({ x, y, 'font-size': '11', fill: 'currentColor' }, a || {})); t.textContent = s; svg.append(t); return t; };
    tx(X(7) + 5, Y(0.1) - 6, 'ernstig én waarschijnlijk', { 'font-size': '10', opacity: '0.7' });
    for (let c = 0; c <= 10; c += 2) { svg.append(svgEl('line', { x1: X(c), x2: X(c), y1: T, y2: T + ph, stroke: 'currentColor', opacity: c === 0 ? '0.8' : '0.12' })); tx(X(c), T + ph + 16, String(c), { 'text-anchor': 'middle', class: 'mono' }); }
    for (let e = 0; e <= 1.0001; e += 0.25) { svg.append(svgEl('line', { x1: L, x2: L + pw, y1: Y(e), y2: Y(e), stroke: 'currentColor', opacity: e === 0 ? '0.8' : '0.12' })); tx(L - 6, Y(e) + 4, nl(e, 2), { 'text-anchor': 'end', class: 'mono' }); }
    svg.append(svgEl('line', { x1: X(7), x2: X(7), y1: T, y2: T + ph, stroke: 'currentColor', opacity: '0.35', 'stroke-dasharray': '3 3' }));
    svg.append(svgEl('line', { x1: L, x2: L + pw, y1: Y(0.1), y2: Y(0.1), stroke: 'currentColor', opacity: '0.35', 'stroke-dasharray': '3 3' }));
    tx(L + pw / 2, H - 8, 'CVSS-basisscore (impact)', { 'text-anchor': 'middle' });
    tx(14, T + ph / 2, 'EPSS-kans (waarschijnlijkheid)', { 'text-anchor': 'middle', transform: 'rotate(-90 14 ' + (T + ph / 2) + ')' });
    // punten die (bijna) op elkaar liggen, krijgen één gezamenlijk label
    const groups = [];
    // Transitief samenvoegen: een groep groeit zolang een punt binnen 32 px (x) en 12 px (y) van haar rand ligt.
    const near = (a, b) => a.minX - 32 <= b.maxX && b.minX - 32 <= a.maxX && a.minY - 12 <= b.maxY && b.minY - 12 <= a.maxY;
    pts.forEach((r) => { const x = X(r.cvss), y = Y(r.epss); groups.push({ x, y, minX: x, maxX: x, minY: y, maxY: y, items: [r] }); });
    for (let merged = true; merged;) {
      merged = false;
      for (let i = 0; i < groups.length && !merged; i++) for (let j = i + 1; j < groups.length && !merged; j++) {
        if (!near(groups[i], groups[j])) continue;
        const a = groups[i], b = groups.splice(j, 1)[0];
        a.items.push(...b.items); a.minX = Math.min(a.minX, b.minX); a.maxX = Math.max(a.maxX, b.maxX); a.minY = Math.min(a.minY, b.minY); a.maxY = Math.max(a.maxY, b.maxY);
        merged = true;
      }
    }
    groups.forEach((g) => { g.items.sort((p, q) => p.rank - q.rank); g.y = g.minY; });
    const placed = [];
    groups.forEach((gr) => {
      gr.items.forEach((r) => {
        const x = X(r.cvss), y = Y(r.epss);
        const g = svgEl('g');
        if (r.kev) g.append(svgEl('rect', { x: x - 6, y: y - 6, width: '12', height: '12', fill: 'var(--bad)', stroke: 'var(--bg, #fff)', 'stroke-width': '1' }));
        else g.append(svgEl('circle', { cx: x, cy: y, r: '6', fill: 'var(--bg, #fff)', stroke: 'currentColor', 'stroke-width': '1.5' }));
        const tt = svgEl('title'); tt.textContent = '#' + r.rank + ' ' + r.name + ' — CVSS ' + nl(r.cvss, 1) + ', EPSS ' + nl(r.epss, 2) + (r.kev ? ', op KEV' : '') + ' → ' + r.decision; g.append(tt);
        svg.append(g);
      });
      const label = gr.items.map((r) => '#' + r.rank).join(' ');
      const right = gr.x > L + pw * 0.6;
      let lx = right ? gr.minX - 11 : gr.maxX + 11, ly = gr.y + 4;
      const wdt = label.length * 6.6;
      const hit = () => placed.some((q) => Math.abs(q.y - ly) < 12 && (right ? lx - wdt : lx) < q.x2 && (right ? lx : lx + wdt) > q.x1);
      let guard = 0; while (hit() && guard++ < 10) ly += 13;
      if (ly > T + ph + 2) ly = gr.y - 9;
      placed.push({ x1: right ? lx - wdt : lx, x2: right ? lx : lx + wdt, y: ly });
      const t = svgEl('text', { x: lx, y: ly, 'font-size': '11', fill: 'currentColor', 'text-anchor': right ? 'end' : 'start', class: 'mono' }); t.textContent = label; svg.append(t);
    });
    return el('figure', { style: 'margin:14px 0' }, [svg, el('figcaption', { class: 'found-note', text: 'Gevuld vierkant (vermiljoen): staat op CISA KEV. Open rondje: niet op KEV. De stippellijnen liggen bij CVSS 7 en EPSS 0,10. Wijs een punt aan voor de naam.' })]);
  }

  CS.registerLab('vulnprio', function (container, cfg) {
    const wrap = el('div', { class: 'lab-pad' });
    const ta = el('textarea', { rows: '9', spellcheck: 'false', 'aria-label': 'Bevindingen als CSV of TSV' }); ta.value = cfg.vulns || DEMO_VULNS;
    const out = el('div', { 'aria-live': 'polite' });
    // invoerrij
    const fN = el('input', { type: 'text', placeholder: 'CVE-… of naam', 'aria-label': 'Naam of CVE' });
    const fC = el('input', { type: 'number', min: '0', max: '10', step: '0.1', placeholder: '0–10', 'aria-label': 'CVSS-basisscore' });
    const fE = el('input', { type: 'number', min: '0', max: '1', step: '0.01', placeholder: '0–1', 'aria-label': 'EPSS-kans' });
    const sel = (label, opts) => el('select', { 'aria-label': label }, opts.map(([v, t]) => el('option', { value: v, text: t })));
    const fK = sel('Op CISA KEV', [['nee', 'KEV: nee'], ['ja', 'KEV: ja']]);
    const fX = sel('Blootstelling', [['internet', 'internet'], ['intern', 'intern'], ['geisoleerd', 'geïsoleerd']]);
    const fA = sel('Assetwaarde', [['middel', 'asset middel'], ['hoog', 'asset hoog'], ['laag', 'asset laag']]);
    const addBtn = el('button', { type: 'button', class: 'btn small' }, [CS.icon('plus', 14), el('span', { text: 'Toevoegen' })]);
    addBtn.addEventListener('click', () => {
      if (!fN.value.trim()) { fN.focus(); return; }
      const d = ta.value.split(/\r?\n/)[0].includes('\t') ? '\t' : ';';
      ta.value = ta.value.replace(/\s*$/, '') + '\n' + [fN.value.trim().replace(/[;\t]/g, ' '), fC.value, fE.value, fK.value, fX.value, fA.value].join(d);
      fN.value = ''; fC.value = ''; fE.value = ''; run();
    });
    function run() {
      out.innerHTML = '';
      const res = prioritiseVulns(parseVulnTable(ta.value));
      if (!res.length) { out.append(el('p', { class: 'found-note', text: 'Plak bevindingen met de kolommen naam; cvss; epss; kev; blootstelling; asset.' })); return; }
      const cnt = {}; res.forEach((r) => { cnt[r.decision] = (cnt[r.decision] || 0) + 1; });
      out.append(el('div', { class: 'stat-row' }, DECISIONS.map((d) => stat(String(cnt[d] || 0), d))));
      out.append(scatter(res));
      const tb = el('tbody');
      res.forEach((r) => tb.append(el('tr', {}, [
        el('td', { class: 'num', style: 'white-space:nowrap', text: '#' + r.rank }),
        el('td', {}, [el('strong', { text: r.name }), el('div', { class: 'found-note', style: 'margin:2px 0 0', text: r.decisionWhy + '. Opbouw: ' + r.explain + '.' + (r.missing ? ' Let op: CVSS of EPSS ontbreekt en telt als 0.' : '') })]),
        el('td', { class: 'num', style: 'white-space:nowrap;word-break:normal', text: r.cvss == null ? '?' : nl(r.cvss, 1) }),
        el('td', { class: 'num', style: 'white-space:nowrap;word-break:normal', text: r.epss == null ? '?' : nl(r.epss, 2) }),
        el('td', { text: r.kev ? 'ja' : 'nee' }),
        el('td', { text: EXPO_LABEL[r.expo] + ' · ' + r.asset }),
        el('td', { class: 'num', style: 'white-space:nowrap', text: String(r.score) }),
        el('td', {}, el('span', { class: 'hq-sev s-' + DEC_SEV[r.decision], text: r.decision })),
      ])));
      out.append(el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, ['#', 'Kwetsbaarheid en waarom', 'CVSS', 'EPSS', 'KEV', 'Bereik · asset', 'Score', 'Beslissing'].map((h) => el('th', { text: h })))), tb])));
      const md = vulnsToMarkdown(res);
      const cp = el('button', { type: 'button', class: 'btn small' }, [CS.icon('copy', 14), el('span', { text: 'Kopieer Markdown' })]); cp.addEventListener('click', () => copy(md, cp));
      out.append(el('h4', { text: 'Export voor je rapport' }), el('div', { class: 'hq-cmdrow' }, [el('pre', { class: 'sqlquery hq-cmd hq-code', text: md }), cp]));
    }
    ta.addEventListener('input', run);
    wrap.append(
      el('label', { text: 'Plak bevindingen (CSV of TSV): naam of CVE; CVSS-basisscore; EPSS-kans 0–1; op KEV ja/nee; blootstelling internet/intern/geïsoleerd; assetwaarde hoog/middel/laag' }), ta,
      el('div', { class: 'hq-fields' }, [fN, fC, fE, fK, fX, fA, addBtn]),
      el('div', { class: 'callout warn' }, el('p', { text: 'De CVE-nummers in het voorbeeld bestaan echt, maar de EPSS-waarden zijn voorbeeldwaarden en de blootstelling en assetwaarde zijn verzonnen. EPSS verandert dagelijks: zoek de actuele kans op bij FIRST (first.org/epss) en controleer of een CVE op de CISA KEV-lijst staat (cisa.gov/known-exploited-vulnerabilities-catalog).' })),
      out,
      el('div', { class: 'callout info' }, [
        el('p', {}, el('strong', { text: 'Zo rekent de tool' })),
        el('ul', {}, [
          el('li', { text: 'Score = (CVSS × 3 + EPSS × 30 + 25 als hij op KEV staat + blootstelling) × assetwaarde, maximaal 100.' }),
          el('li', { text: 'CVSS meet de impact (max 30 punten), EPSS de kans op misbruik in de komende 30 dagen (max 30), KEV het bewijs dat hij nu al misbruikt wordt (25). Blootstelling: internet 15, intern 6, geïsoleerd 0. Assetwaarde: hoog × 1,0, middel × 0,85, laag × 0,7.' }),
          el('li', { text: 'De beslissing volgt een boom in de geest van SSVC: KEV en vanaf internet bereikbaar is Nu handelen. KEV elders, of EPSS van 0,10 of meer bij CVSS 7+, is Binnen een week. CVSS 7+, EPSS 0,10+ of internet met CVSS 4+ is Gepland. De rest is Volgen.' }),
          el('li', { text: 'Sortering: eerst op beslissing, dan op score. Een score is een hulpmiddel om te praten, geen vervanging van je eigen oordeel over de context van de klant.' }),
        ]),
      ]));
    run();
    container.append(shell('<b>Kwetsbaarheden prioriteren</b> — CVSS, EPSS, KEV en blootstelling in één volgorde', wrap));
  });
})();
