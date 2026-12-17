/* ======================================================================
   NineMinds Cyber Dojo — Hacker HQ, AI-mentor (#/hq/mentor)
   De mentor is Claude, via je eigen Cloudflare Worker (map mentor/). De
   API-sleutel staat in die worker, nooit in de browser. Hier staan alleen
   het adres van de worker en een toegangscode, in een eigen opslagsleutel
   die niet in de back-up van je voortgang meegaat.
   Vijf werkvormen: bevinding beoordelen, managementsamenvatting, hint bij
   een vraag, writeup van een machine, en coach.
   Zie docs/adr/0007-ai-mentor.md.
   ====================================================================== */
(function () {
  'use strict';
  const CS = window.CS;
  const { el, $ } = CS.util;
  const A = () => CS.api;
  const LS = 'nineminds-mentor';
  const hq = () => { const s = A().store(); s.hq = s.hq || {}; s.hq.eng = s.hq.eng || []; s.hq.log = s.hq.log || []; return s.hq; };
  const save = () => A().save();
  const SEV = (s) => s >= 9 ? 'Kritiek' : s >= 7 ? 'Hoog' : s >= 4 ? 'Middel' : s > 0 ? 'Laag' : 'Info';
  /* Prijzen per miljoen tokens (invoer, uitvoer) in dollars, voor een schatting achteraf. */
  const PRICES = { 'claude-opus-5-5': [4, 20], 'claude-sonnet-5-5': [2, 10], 'claude-haiku-5-5': [0.1, 0.5], 'claude-opus-5': [5, 25], 'claude-fable-5-2': [8, 40] };

  // ---------------------------------------------------------------------
  //  Instellingen en verbinding
  // ---------------------------------------------------------------------
  function cfg() { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } }
  function setCfg(c) { try { localStorage.setItem(LS, JSON.stringify(c)); } catch (e) { /* privémodus */ } }
  const base = () => String(cfg().url || '').trim().replace(/\/+$/, '');
  const ready = () => !!(base() && cfg().code);
  const origin = () => (location.protocol === 'file:' ? 'null' : location.origin);

  async function ping() {
    const res = await fetch(base() + '/v1/ping', { headers: { 'X-Mentor-Code': cfg().code || '' } });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || 'De worker antwoordde met ' + res.status + '.');
    return body;
  }

  /* Stuurt een taak naar de worker en geeft de gebeurtenissen één voor één door aan onEvent. */
  async function ask(task, input, onEvent, signal) {
    let res;
    try {
      res = await fetch(base() + '/v1/mentor', { method: 'POST', signal, headers: { 'Content-Type': 'application/json', 'X-Mentor-Code': cfg().code || '' }, body: JSON.stringify({ task, input }) });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw new Error('De mentor is niet bereikbaar. Klopt het adres van de worker, en staat "' + origin() + '" in ALLOWED_ORIGINS?');
    }
    if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b.error || 'De worker antwoordde met ' + res.status + '.'); }
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, i); buf = buf.slice(i + 2);
        const line = block.split('\n').find((l) => l.startsWith('data: '));
        if (!line) continue;
        let ev;
        try { ev = JSON.parse(line.slice(6)); } catch (e) { continue; /* onleesbaar blok overslaan */ }
        if (ev.t === 'error') throw new Error(ev.v || 'Er ging iets mis in de worker.');
        onEvent(ev);
      }
    }
  }

  // ---------------------------------------------------------------------
  //  Markdown naar DOM, zonder innerHTML: koppen, lijsten, code, vet, [aanvullen: ...]
  // ---------------------------------------------------------------------
  function inline(text) {
    const frag = document.createDocumentFragment();
    const re = /(\*\*[^*]+\*\*|`[^`]+`|\[aanvullen:[^\]]*\])/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) frag.append(document.createTextNode(text.slice(last, m.index)));
      const t = m[0];
      if (t.startsWith('**')) frag.append(el('strong', { text: t.slice(2, -2) }));
      else if (t.startsWith('`')) frag.append(el('code', { text: t.slice(1, -1) }));
      else frag.append(el('mark', { class: 'hq-todo', text: t }));
      last = m.index + t.length;
    }
    if (last < text.length) frag.append(document.createTextNode(text.slice(last)));
    return frag;
  }
  function md(text) {
    const out = document.createDocumentFragment();
    const lines = String(text).replace(/\r/g, '').split('\n');
    let para = [], list = null, code = null;
    const flushPara = () => { if (para.length) { const p = el('p'); p.append(inline(para.join(' '))); out.append(p); para = []; } };
    const flushList = () => { if (list) { out.append(list); list = null; } };
    for (const ln of lines) {
      if (code) { if (/^```/.test(ln)) { out.append(el('pre', { class: 'hq-code', text: code.join('\n') })); code = null; } else code.push(ln); continue; }
      if (/^```/.test(ln)) { flushPara(); flushList(); code = []; continue; }
      const h = ln.match(/^(#{1,4})\s+(.*)$/);
      if (h) { flushPara(); flushList(); const n = el(h[1].length <= 2 ? 'h3' : 'h4'); n.append(inline(h[2])); out.append(n); continue; }
      const ul = ln.match(/^\s*[-*•]\s+(.*)$/), ol = ln.match(/^\s*\d+[.)]\s+(.*)$/);
      if (ul || ol) {
        flushPara();
        const tag = ul ? 'ul' : 'ol';
        if (!list || list.tagName.toLowerCase() !== tag) { flushList(); list = el(tag); }
        const li = el('li'); li.append(inline((ul || ol)[1])); list.append(li); continue;
      }
      if (!ln.trim()) { flushPara(); flushList(); continue; }
      flushList(); para.push(ln.trim());
    }
    if (code) out.append(el('pre', { class: 'hq-code', text: code.join('\n') }));
    flushPara(); flushList();
    return out;
  }

  // ---------------------------------------------------------------------
  //  Het antwoordpaneel: vragen, live meelezen, stoppen, kosten, acties
  // ---------------------------------------------------------------------
  function runner(task, getInput, opts) {
    opts = opts || {};
    const box = el('div', { class: 'hq-mentor-run' });
    const go = el('button', { class: 'btn primary' }, [CS.icon('mentor', 16), el('span', { text: opts.label || 'Vraag de mentor' })]);
    const stop = el('button', { class: 'btn', hidden: true, text: 'Stop' });
    const status = el('div', { class: 'hq-mentor-status', 'aria-live': 'polite' });
    const out = el('article', { class: 'hq-mentor-out', hidden: true });
    const meta = el('div', { class: 'hq-mentor-meta num' });
    const acts = el('div', { class: 'hq-links' });
    box.append(el('div', { class: 'hq-links' }, [go, stop]), status, out, meta, acts);
    let ctrl = null;
    const setStatus = (txt, kind) => { status.innerHTML = ''; if (!txt) return; status.className = 'hq-mentor-status' + (kind ? ' ' + kind : ''); status.append(el('span', { class: 'pr', text: 'mentor ›' }), el('span', { text: ' ' + txt })); if (kind === 'busy') status.append(el('span', { class: 'cur' })); };
    go.addEventListener('click', async () => {
      if (!consentOk()) return;
      let input;
      try { input = getInput(); } catch (e) { setStatus(e.message, 'bad'); return; }
      ctrl = new AbortController();
      let text = '', raf = 0, stopReason = null;
      const paint = () => { raf = 0; out.innerHTML = ''; out.append(md(text)); };
      go.disabled = true; stop.hidden = false; out.hidden = false; out.innerHTML = ''; meta.textContent = ''; acts.innerHTML = '';
      setStatus('denkt na', 'busy');
      try {
        await ask(task, input, (ev) => {
          if (ev.t === 'text') { text += ev.v; if (!raf) raf = requestAnimationFrame(paint); setStatus('schrijft', 'busy'); }
          else if (ev.t === 'error') throw new Error(ev.v);
          else if (ev.t === 'done') {
            stopReason = ev.stop;
            const p = PRICES[ev.model]; const u = ev.usage || {};
            meta.textContent = [ev.model, (u.in || 0) + ' tokens in, ' + (u.out || 0) + ' uit', p ? '≈ $' + (((u.in || 0) * p[0] + (u.out || 0) * p[1]) / 1e6).toFixed(3) : '', ev.fallback ? 'beantwoord door een ander model na een weigering' : ''].filter(Boolean).join(' · ');
          }
        }, ctrl.signal);
        if (raf) cancelAnimationFrame(raf); paint();
        if (stopReason === 'refusal') setStatus('weigerde dit verzoek (veiligheidsfilter). Vraag naar begrip, detectie of herstel in plaats van naar een aanval.', 'bad');
        else if (stopReason === 'max_tokens') setStatus('klaar, maar het antwoord is afgekapt.', 'bad');
        else if (!text.trim()) setStatus('gaf geen antwoord. Probeer het opnieuw.', 'bad');
        else {
          setStatus('klaar', 'ok');
          acts.append(el('button', { class: 'btn small', onclick: () => CS.copyText && CS.copyText(text) }, [CS.icon('copy', 16), el('span', { text: 'Kopieer' })]));
          (opts.actions ? opts.actions(text) : []).forEach((b) => acts.append(b));
        }
      } catch (e) {
        if (e.name === 'AbortError') setStatus('gestopt.', 'bad');
        else setStatus(e.message, 'bad');
        if (text) paint();
      } finally { go.disabled = false; stop.hidden = true; ctrl = null; }
    });
    stop.addEventListener('click', () => { if (ctrl) ctrl.abort(); });
    return box;
  }

  let consentBox = null;
  function consentOk() {
    if (cfg().consent) return true;
    if (consentBox) { consentBox.classList.add('need'); consentBox.querySelector('input').focus(); }
    return false;
  }
  function consentNode() {
    const c = cfg();
    const cb = el('input', { type: 'checkbox', checked: !!c.consent });
    cb.addEventListener('change', () => { const n = cfg(); n.consent = cb.checked; setCfg(n); consentBox.classList.remove('need'); });
    consentBox = el('label', { class: 'hq-consent' }, [cb, el('span', { text: 'Ik begrijp dat wat ik instuur via mijn worker naar de Claude API van Anthropic gaat, en ik stuur geen echte klantgegevens, wachtwoorden of tokens mee (ik lak ze weg).' })]);
    return consentBox;
  }

  // ---------------------------------------------------------------------
  //  Pagina
  // ---------------------------------------------------------------------
  const MODES = [
    ['bevinding', 'Bevinding beoordelen', 'Een reviewer leest je bevinding: titel, ernst, reproduceerbaarheid, impact en advies.'],
    ['samenvatting', 'Managementsamenvatting', 'De samenvatting van je rapport, voor een directeur zonder techniek. Over te nemen in het rapport.'],
    ['hint', 'Hint bij een vraag', 'Vast bij een vraag in een room? De mentor kijkt naar je poging en geeft één hint, nooit het antwoord.'],
    ['writeup', 'Writeup van een machine', 'Van je aantekeningen in het oefenlog naar een writeup voor je portfolio.'],
    ['coach', 'Coach', 'Vragen over leren, certificeringen, solliciteren en je bedrijf.'],
  ];

  function render(h) {
    const parts = (h.replace(/^#\/hq\/mentor\/?/, '') || '').split('/').filter(Boolean).map(decodeURIComponent);
    const mode = MODES.some((m) => m[0] === parts[0]) ? parts[0] : (ready() ? 'coach' : null);
    const root = $('#app'); root.innerHTML = '';
    const wrap = el('section', { class: 'roomview wrap hq hq-mentor' });
    wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ', '#/hq'], ['AI-mentor']]), A().pageHead('mentor', 'AI-mentor', 'Claude als reviewer, docent en coach, via je eigen worker. De sleutel blijft op de server; jij betaalt per gebruik, meestal een paar cent per vraag.'));
    wrap.append(settings(!ready()));
    if (ready()) {
      const nav = el('div', { class: 'chip-row' });
      MODES.forEach(([k, n]) => nav.append(el('a', { class: 'chip' + (k === mode ? ' on' : ''), href: '#/hq/mentor/' + k, text: n })));
      wrap.append(nav);
      const md0 = MODES.find((m) => m[0] === mode);
      wrap.append(el('p', { class: 'found-note', text: md0[2] }), consentNode());
      const body = el('div', { class: 'hq-mentor-body' });
      wrap.append(body);
      ({ bevinding: modeFinding, samenvatting: modeSummary, hint: modeHint, writeup: modeWriteup, coach: modeCoach })[mode](body, parts.slice(1));
    }
    wrap.append(el('p', {}, el('a', { class: 'btn', href: '#/hq' }, [CS.icon('arrowLeft', 16), el('span', { text: 'Terug naar Hacker HQ' })])));
    root.append(wrap); A().renderFooter(root); window.scrollTo(0, 0);
  }

  function settings(open) {
    const c = cfg();
    const url = el('input', { type: 'url', value: c.url || '', placeholder: 'https://nineminds-mentor.<jouw-naam>.workers.dev', 'aria-label': 'Adres van de worker', autocomplete: 'off' });
    const code = el('input', { type: 'password', value: c.code || '', placeholder: 'De MENTOR_CODE van je worker', 'aria-label': 'Toegangscode', autocomplete: 'off' });
    const res = el('div', { class: 'hq-verdict-line', 'aria-live': 'polite' });
    const keep = () => { const n = cfg(); n.url = url.value.trim(); n.code = code.value; setCfg(n); };
    const test = el('button', { class: 'btn primary', text: 'Opslaan en testen' });
    test.addEventListener('click', async () => {
      keep(); res.innerHTML = '';
      if (!base() || !cfg().code) { res.append(el('span', { class: 'no', text: 'Vul het adres en de toegangscode in.' })); return; }
      res.append(el('span', { text: 'Verbinding testen…' }));
      try { const r = await ping(); res.innerHTML = ''; res.append(el('span', { class: 'ok' }, [CS.icon('check', 16), el('span', { text: ' Verbonden. Model: ' + r.model + '.' })])); setTimeout(() => A().go('#/hq/mentor'), 600); }
      catch (e) { res.innerHTML = ''; res.append(el('span', { class: 'no', text: e.message })); }
    });
    const forget = el('button', { class: 'btn ghost', text: 'Vergeten op dit apparaat', onclick: () => { localStorage.removeItem(LS); A().go('#/hq/mentor'); } });
    const steps = el('ol', { class: 'hq-steps-plain' }, [
      'Maak een API-sleutel in de Claude Console (platform.claude.com) en zet daar een maandlimiet.',
      'Zet de worker online vanuit de map mentor/ van deze repo: npm install, dan npx wrangler secret put ANTHROPIC_API_KEY en npx wrangler secret put MENTOR_CODE (kies een lange code), dan npm run deploy. Stap voor stap in mentor/README.md.',
      'Zet in mentor/wrangler.toml bij ALLOWED_ORIGINS de herkomst van deze pagina: ' + origin() + '.',
      'Vul hieronder het adres van de worker en je toegangscode in.',
    ].map((t) => el('li', { text: t })));
    const det = el('details', { class: 'hq-mentor-settings', open: open || null }, [
      el('summary', {}, [el('span', { class: 'stamp', text: ready() ? 'Verbinding · ingesteld' : 'Verbinding · nog niet ingesteld' })]),
      ready() ? null : steps,
      el('div', { class: 'hq-fields' }, [el('div', {}, [el('label', { text: 'Adres van de worker' }), url]), el('div', {}, [el('label', { text: 'Toegangscode' }), code])]),
      el('div', { class: 'hq-links' }, [test, ready() ? forget : null].filter(Boolean)), res,
      el('p', { class: 'found-note', text: 'Adres en code staan alleen in deze browser, apart van je voortgang, en gaan niet mee in een back-up. Herkomst van deze pagina: ' + origin() + '.' }),
    ].filter(Boolean));
    return det;
  }

  const pick = (label, options, value, onChange) => {
    const s = el('select', { 'aria-label': label }, options.map(([v, t]) => el('option', { value: v, text: t, selected: v === value })));
    s.addEventListener('change', () => onChange(s.value));
    return el('div', {}, [el('label', { text: label }), s]);
  };
  const empty = (body, text, href, label) => body.append(el('div', { class: 'callout' }, [el('p', { text }), href ? el('a', { class: 'btn small', href, text: label }) : null]));

  function modeFinding(body, args) {
    const eng = hq().eng.filter((e) => (e.findings || []).length);
    if (!eng.length) return empty(body, 'Er staan nog geen bevindingen in je werkplek.', '#/hq/werkplek', 'Naar de werkplek');
    const e = eng.find((x) => x.id === args[0]) || eng[eng.length - 1];
    const f = e.findings.find((x) => x.id === args[1]) || e.findings[0];
    body.append(el('div', { class: 'hq-fields' }, [
      pick('Opdracht', eng.map((x) => [x.id, x.name]), e.id, (v) => A().go('#/hq/mentor/bevinding/' + v)),
      pick('Bevinding', e.findings.map((x, i) => [x.id, (i + 1) + '. ' + (x.title || 'zonder titel') + ' · ' + SEV(+x.cvss || 0)]), f.id, (v) => A().go('#/hq/mentor/bevinding/' + e.id + '/' + v)),
    ]));
    const filled = ['title', 'desc', 'impact', 'fix'].filter((k) => (f[k] || '').trim()).length;
    body.append(el('p', { class: 'found-note', text: filled < 2 ? 'Deze bevinding is nog bijna leeg. De mentor kan beter helpen als titel, beschrijving en impact zijn ingevuld.' : 'De mentor krijgt titel, CVSS, host, status, beschrijving, impact en advies van deze bevinding.' }));
    body.append(runner('bevinding', () => ({ finding: { title: f.title, cvss: f.cvss, vector: f.vector, host: f.host, status: f.status, desc: f.desc, impact: f.impact, fix: f.fix }, engagement: { name: e.name, type: e.type } }), {
      label: 'Laat de mentor meelezen',
      actions: () => [el('a', { class: 'btn small', href: '#/hq/werkplek/' + e.id, text: 'Naar de bevinding' })],
    }));
  }

  function modeSummary(body, args) {
    const eng = hq().eng;
    if (!eng.length) return empty(body, 'Maak eerst een opdracht in je werkplek.', '#/hq/werkplek', 'Naar de werkplek');
    const e = eng.find((x) => x.id === args[0]) || eng[eng.length - 1];
    body.append(el('div', { class: 'hq-fields' }, [pick('Opdracht', eng.map((x) => [x.id, x.name]), e.id, (v) => A().go('#/hq/mentor/samenvatting/' + v))]));
    const fs = e.findings || [];
    if (!fs.length) return empty(body, 'Deze opdracht heeft nog geen bevindingen.', '#/hq/werkplek/' + e.id, 'Naar de opdracht');
    if (e.mgmt) body.append(el('div', { class: 'callout' }, [el('p', { text: 'In het rapport staat al een samenvatting van de mentor. Een nieuwe vervangt die pas als je op Overnemen klikt.' }), el('button', { class: 'btn small ghost', text: 'Uit het rapport halen', onclick: () => { delete e.mgmt; save(); A().go('#/hq/mentor/samenvatting/' + e.id); } })]));
    const profile = hq().profile || {};
    body.append(runner('samenvatting', () => ({ company: profile.company || 'NineMinds', engagement: { name: e.name, client: e.client, type: e.type, from: e.from, to: e.to, hostCount: (e.hosts || []).length, scopeCount: (e.scope || []).length, findings: fs.map((f) => ({ title: f.title || 'zonder titel', sev: SEV(+f.cvss || 0), cvss: f.cvss, host: f.host, status: f.status, impact: (f.impact || '').slice(0, 800) })) } }), {
      label: 'Schrijf de samenvatting',
      actions: (text) => [
        el('button', { class: 'btn small primary', onclick: (ev) => { e.mgmt = text.trim(); save(); ev.currentTarget.replaceWith(el('a', { class: 'btn small', href: '#/hq/rapport/' + e.id }, [CS.icon('check', 16), el('span', { text: 'In het rapport gezet · bekijken' })])); } }, [CS.icon('note', 16), el('span', { text: 'Overnemen in het rapport' })]),
      ],
    }));
  }

  function modeHint(body, args) {
    const all = A().rooms(); const rooms = (Array.isArray(all) ? all : Object.values(all)).filter((r) => (r.tasks || []).some((t) => (t.questions || []).length));
    const room = rooms.find((r) => r.id === args[0]) || rooms.find((r) => r.path === 'ethical-hacker') || rooms[0];
    const qs = [];
    (room.tasks || []).forEach((t, ti) => (t.questions || []).forEach((q, qi) => { if (!q.noAnswer) qs.push({ t, q, ti, qi }); }));
    const [ti0, qi0, used0] = String(args[1] || '').split('-').map(Number);
    const cur = qs.find((x) => x.ti === ti0 && x.qi === qi0) || qs[0];
    const paths = A().paths || [];
    const pathName = (id) => { const p = paths.find((x) => x.id === id); return p ? p.title || p.name || id : id; };
    body.append(el('div', { class: 'hq-fields' }, [
      pick('Room', rooms.map((r) => [r.id, pathName(r.path) + ' · ' + r.title]), room.id, (v) => A().go('#/hq/mentor/hint/' + v)),
      pick('Vraag', qs.map((x) => [x.ti + '-' + x.qi, 'Taak ' + (x.ti + 1) + ', vraag ' + (x.qi + 1) + ': ' + String(x.q.q).replace(/<[^>]+>/g, '').slice(0, 70)]), cur.ti + '-' + cur.qi, (v) => A().go('#/hq/mentor/hint/' + room.id + '/' + v)),
    ]));
    const qtext = String(cur.q.q).replace(/<[^>]+>/g, '');
    body.append(el('div', { class: 'hq-mentor-q' }, [el('div', { class: 'stamp', text: room.title + ' · ' + (cur.t.title || '') }), el('p', { text: qtext }), cur.q.options ? el('ol', {}, cur.q.options.map((o) => el('li', { text: String(o).replace(/<[^>]+>/g, '') }))) : null, el('a', { class: 'lnk', href: '#/room/' + room.id, text: 'Open de room' })].filter(Boolean)));
    const attempt = el('textarea', { rows: 3, 'aria-label': 'Jouw poging', placeholder: 'Wat heb je geprobeerd, en waar loop je vast?' });
    body.append(el('label', { text: 'Jouw poging' }), attempt);
    const hints = Array.isArray(cur.q.hints) ? cur.q.hints : (cur.q.hint ? [cur.q.hint] : []);
    const seen = Number.isFinite(used0) ? hints.slice(0, used0) : [];
    const teacher = () => {
      const q = cur.q; const a = [];
      if (Array.isArray(q.answer)) a.push('Antwoord: ' + q.answer.join(' of '));
      else if (q.options && typeof q.answer === 'number') a.push('Juiste keuze: ' + String(q.options[q.answer]).replace(/<[^>]+>/g, ''));
      if (q.explain) a.push('Uitleg: ' + String(q.explain).replace(/<[^>]+>/g, ''));
      if (hints.length) a.push('Hints van de room: ' + hints.join(' | '));
      return a.join('\n').slice(0, 1500);
    };
    body.append(runner('hint', () => {
      if (!attempt.value.trim()) throw new Error('Schrijf eerst kort wat je probeerde. Daar haakt de hint op in.');
      return { room: room.title, task: cur.t.title || '', question: qtext.slice(0, 1500), options: cur.q.options ? cur.q.options.map((o) => String(o).replace(/<[^>]+>/g, '').slice(0, 400)) : undefined, attempt: attempt.value.trim().slice(0, 1500), hintsSeen: seen, teacherNote: teacher() };
    }, { label: 'Geef me een hint', actions: () => [el('a', { class: 'btn small', href: '#/room/' + room.id, text: 'Terug naar de room' })] }));
  }

  function modeWriteup(body, args) {
    const log = hq().log.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    if (!log.length) return empty(body, 'Je oefenlog is nog leeg. Voeg een machine toe met je aantekeningen.', '#/hq/oefenlog', 'Naar het oefenlog');
    const x = log.find((m) => m.id === args[0]) || log[0];
    body.append(el('div', { class: 'hq-fields' }, [pick('Machine', log.map((m) => [m.id, (m.date || '') + ' · ' + m.name + ' (' + (m.platform || '') + ')']), x.id, (v) => A().go('#/hq/mentor/writeup/' + v))]));
    const notes = el('textarea', { rows: 8, 'aria-label': 'Aantekeningen', placeholder: 'Verkenning, toegang, rechten verhogen, wat je leerde…' });
    notes.value = x.notes || '';
    notes.addEventListener('input', () => { x.notes = notes.value; save(); });
    body.append(el('label', { text: 'Aantekeningen (worden ook in je oefenlog bewaard)' }), notes);
    if (x.writeup) body.append(el('p', { class: 'found-note', text: 'Bij deze machine staat al een writeup. Een nieuwe vervangt die pas als je op Bewaren klikt.' }));
    body.append(runner('writeup', () => {
      if ((notes.value || '').trim().length < 20) throw new Error('Schrijf eerst wat aantekeningen: de mentor verzint niets.');
      return { machine: { name: x.name, platform: x.platform, os: x.os, diff: x.diff, date: x.date, notes: notes.value.slice(0, 12000) } };
    }, {
      label: 'Maak de writeup',
      actions: (text) => [
        el('button', { class: 'btn small primary', onclick: (ev) => { x.writeup = text; save(); ev.currentTarget.replaceWith(el('span', { class: 'ok', text: 'Bewaard bij ' + x.name })); } }, [CS.icon('note', 16), el('span', { text: 'Bewaren bij de machine' })]),
        el('button', { class: 'btn small', onclick: () => download('writeup-' + x.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.md', text) }, [CS.icon('download', 16), el('span', { text: 'Download .md' })]),
      ],
    }));
  }

  function modeCoach(body) {
    const h = hq(); h.coach = Array.isArray(h.coach) ? h.coach : [];
    const chat = el('div', { class: 'hq-chat', 'aria-live': 'polite' });
    const bubble = (m) => { const b = el('div', { class: 'hq-bubble ' + m.role }); b.append(el('div', { class: 'stamp', text: m.role === 'user' ? 'Jij' : 'Mentor' })); const c = el('div', { class: 'c' }); c.append(m.role === 'user' ? el('p', { text: m.content }) : md(m.content)); b.append(c); return b; };
    const draw = () => { chat.innerHTML = ''; if (!h.coach.length) chat.append(el('p', { class: 'found-note', text: 'Bijvoorbeeld: "Moet ik eerst eJPT of meteen PNPT doen?", "Hoe schrijf ik een cv als ik nog geen ervaring heb?" of "Wat moet er in mijn algemene voorwaarden als pentester?"' })); h.coach.forEach((m) => chat.append(bubble(m))); };
    draw();
    const q = el('textarea', { rows: 3, 'aria-label': 'Je vraag', placeholder: 'Stel je vraag…' });
    const send = el('button', { class: 'btn primary' }, [CS.icon('mentor', 16), el('span', { text: 'Versturen' })]);
    const reset = el('button', { class: 'btn ghost', text: 'Nieuw gesprek', onclick: () => { h.coach = []; save(); draw(); } });
    const status = el('div', { class: 'hq-mentor-status' });
    body.append(chat, q, el('div', { class: 'hq-links' }, [send, reset]), status);
    const go = async () => {
      const text = q.value.trim(); if (!text || send.disabled) return;
      if (!consentOk()) return;
      while (h.coach.length > 14) h.coach.splice(0, 2);
      h.coach.push({ role: 'user', content: text.slice(0, 4000) }); q.value = ''; draw();
      const live = { role: 'assistant', content: '' }; const node = bubble(live); chat.append(node);
      const c = node.querySelector('.c');
      send.disabled = true; reset.disabled = true; status.innerHTML = ''; status.append(el('span', { class: 'pr', text: 'mentor ›' }), el('span', { text: ' denkt na' }), el('span', { class: 'cur' }));
      let stopReason = null;
      try {
        await ask('coach', { messages: h.coach }, (ev) => {
          if (ev.t === 'text') { live.content += ev.v; c.innerHTML = ''; c.append(md(live.content)); }
          else if (ev.t === 'error') throw new Error(ev.v);
          else if (ev.t === 'done') stopReason = ev.stop;
        });
        if (stopReason === 'refusal' || !live.content.trim()) throw new Error(stopReason === 'refusal' ? 'De mentor weigerde deze vraag (veiligheidsfilter). Stel hem anders: over begrip, detectie of herstel.' : 'De mentor gaf geen antwoord.');
        h.coach.push({ role: 'assistant', content: live.content }); save(); status.innerHTML = '';
      } catch (e) {
        h.coach.pop(); q.value = text; node.remove(); save(); draw();
        status.innerHTML = ''; status.className = 'hq-mentor-status bad'; status.append(el('span', { class: 'pr', text: 'mentor ›' }), el('span', { text: ' ' + e.message }));
      } finally { send.disabled = false; reset.disabled = false; }
    };
    send.addEventListener('click', go);
    q.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) go(); });
  }

  function download(name, text) {
    const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/markdown' })), download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  CS.hqMentor = { render, ready, md };
})();
