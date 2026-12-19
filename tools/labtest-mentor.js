#!/usr/bin/env node
/* Labtest AI-mentor (#/hq/mentor). De worker wordt nagebootst met Playwright-routes, dus er gaat
 * niets naar de Claude API. Test: instellen en verbinden, toestemming, streaming en opmaak, overnemen
 * in het rapport, hint vanuit een room, writeup, coach, foutmeldingen, weigering, XSS, telefoonbreedte.
 * Gebruik: node tools/labtest-mentor.js */
const path = require('path');
const { chromium } = require('./_playwright');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const W = 'https://mentor.test';

const sse = (events) => events.map((e) => 'data: ' + JSON.stringify(e) + '\n\n').join('');
const ANSWERS = {
  bevinding: '## Oordeel\nSterke titel, maar de impact is te algemeen.\n\n## Wat beter moet\n1. Noem het **tijdstip** van het bewijs.\n2. Zet `q` als parameter in de titel.\n\n## Voorstel\nImpact: [aanvullen: welke gegevens zijn bereikbaar]',
  samenvatting: 'NineMinds heeft de omgeving van Glazen Huis getest en één kritiek lek gevonden.\n\nWe raden aan dit deze week op te lossen en daarna een hertest te laten doen.',
  hint: 'Je zit dicht bij: sudo is het programma. Welke optie laat een lijst zien?',
  writeup: '# Lame (Hack The Box)\n\n## Samenvatting\nEen oude Samba-dienst.\n\n<img src=x onerror="window.__xss=1">',
  coach: 'Begin met **eJPT**: die toetst de basis.\n- Daarna PNPT.',
};

(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [w, h, tag] of [[1280, 900, 'desk'], [390, 844, 'mob']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(tag + ' pageerror ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(tag + ' console ' + m.text()); });
    const sent = [];
    let mode = 'ok';
    await p.route(W + '/**', async (route) => {
      const r = route.request();
      const cors = { 'Access-Control-Allow-Origin': 'null', 'Access-Control-Allow-Headers': 'Content-Type, X-Mentor-Code', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
      if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (r.headers()['x-mentor-code'] !== 'code-123') return route.fulfill({ status: 401, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ error: 'Toegangscode klopt niet.' }) });
      if (r.url().endsWith('/v1/ping')) return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ ok: true, model: 'claude-opus-5-5' }) });
      const body = JSON.parse(r.postData()); sent.push(body);
      if (mode === 'down') return route.fulfill({ status: 500, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ error: 'De worker is nog niet ingesteld.' }) });
      if (mode === 'midError') return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'text/event-stream' }, body: sse([{ t: 'text', v: 'NineMinds heeft de omgeving' }, { t: 'error', v: 'De Claude API is even te druk.' }]) });
      if (mode === 'refusal') return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'text/event-stream' }, body: sse([{ t: 'done', stop: 'refusal', model: 'claude-opus-5-5', usage: { in: 10, out: 0 } }]) });
      const text = ANSWERS[body.task] || 'ok';
      const parts = text.match(/[\s\S]{1,9}/g);
      return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'text/event-stream' }, body: sse([...parts.map((v) => ({ t: 'text', v })), { t: 'done', stop: 'end_turn', model: 'claude-opus-5-5', usage: { in: 1200, out: 300 } }]) });
    });
    const noScroll = async (label) => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > w + 1) errs.push(tag + ' horizontal scroll ' + label + ' ' + sw); };
    const expect = async (cond, msg) => { if (!(await cond)) errs.push(tag + ' ' + msg); };

    // 1. nog niet ingesteld: stappen en velden, geen werkvormen
    await p.goto(url + '#/hq/mentor', { waitUntil: 'networkidle' });
    await expect(p.isVisible('text=Maak een API-sleutel'), 'installatiestappen ontbreken');
    await expect(p.$('.hq-mentor .chip-row').then((x) => !x), 'werkvormen zichtbaar zonder instelling');
    await expect(p.textContent('.hq-mentor-settings').then((t) => /Herkomst van deze pagina: null/.test(t)), 'herkomst null niet getoond');
    await noScroll('mentor-setup');
    // verkeerde code, dan goede
    await p.fill('input[aria-label="Adres van de worker"]', W + '/'); await p.fill('input[aria-label="Toegangscode"]', 'fout');
    await p.click('text=Opslaan en testen'); await p.waitForTimeout(250);
    await expect(p.textContent('.hq-verdict-line').then((t) => /klopt niet/.test(t)), 'verkeerde code niet gemeld');
    await p.fill('input[aria-label="Toegangscode"]', 'code-123'); await p.click('text=Opslaan en testen'); await p.waitForTimeout(900);
    await expect(p.textContent('.hq-mentor').then((t) => /Coach/.test(t)), 'na verbinden geen werkvormen');

    // testdata: een opdracht met bevinding en een machine in het oefenlog
    const ids = await p.evaluate(() => {
      const s = CS.api.store(); s.hq = s.hq || {}; s.hq.eng = s.hq.eng || []; s.hq.log = s.hq.log || [];
      s.hq.eng.push({ id: 'e1', name: 'Glazen Huis', client: 'Glazen Huis BV', start: '2026-12-01', scope: ['10.10.40.0/24'], hosts: [{ ip: '10.10.40.12', name: 'web01' }], findings: [{ id: 'f1', title: 'SQL-injectie in zoekfunctie', cvss: '9.8', host: '10.10.40.12', desc: 'Parameter q in /zoek', impact: 'Database leesbaar', status: 'Open' }], checks: {}, notes: '' });
      s.hq.log.push({ id: 'm1', date: '2026-12-10', platform: 'Hack The Box', name: 'Lame', diff: 'Makkelijk', os: 'Linux', notes: 'nmap toonde smb en ftp; oude samba-versie; root via de dienst zelf', done: true });
      CS.api.save(); return true;
    });
    if (!ids) errs.push(tag + ' testdata niet gezet');

    // 2. bevinding: zonder toestemming geen verzoek; daarna streaming en opmaak
    await p.goto(url + '#/hq/werkplek/e1'); await p.waitForTimeout(150);
    await expect(p.$('a[href="#/hq/mentor/bevinding/e1/f1"]'), 'mentorknop bij bevinding ontbreekt');
    await p.click('a[href="#/hq/mentor/bevinding/e1/f1"]'); await p.waitForTimeout(150);
    await p.click('text=Laat de mentor meelezen'); await p.waitForTimeout(150);
    await expect(p.$('.hq-consent.need'), 'toestemming niet gevraagd'); if (sent.length) errs.push(tag + ' verzoek zonder toestemming');
    await p.check('.hq-consent input'); await p.click('text=Laat de mentor meelezen'); await p.waitForSelector('.hq-mentor-status.ok', { timeout: 4000 }).catch(() => errs.push(tag + ' bevinding: geen klaar-status'));
    const last = sent[sent.length - 1] || {};
    if (last.task !== 'bevinding' || !/SQL-injectie/.test(JSON.stringify(last.input))) errs.push(tag + ' bevinding: verkeerd verzoek ' + JSON.stringify(last).slice(0, 200));
    await expect(p.$('.hq-mentor-out h3'), 'kop niet opgemaakt');
    await expect(p.$('.hq-mentor-out ol li strong'), 'genummerde lijst met vet ontbreekt');
    await expect(p.$('.hq-mentor-out mark.hq-todo'), '[aanvullen] niet gemarkeerd');
    await expect(p.textContent('.hq-mentor-meta').then((t) => /≈ \$0\.011/.test(t)), 'kostenschatting klopt niet');
    await noScroll('mentor-bevinding');

    // 3. samenvatting overnemen in het rapport
    await p.goto(url + '#/hq/rapport/e1'); await p.click('a[href="#/hq/mentor/samenvatting/e1"]'); await p.waitForTimeout(150);
    await p.click('text=Schrijf de samenvatting'); await p.waitForSelector('text=Overnemen in het rapport', { timeout: 4000 }).catch(() => errs.push(tag + ' geen overnemen-knop'));
    await p.click('text=Overnemen in het rapport'); await p.click('text=In het rapport gezet · bekijken'); await p.waitForTimeout(150);
    await expect(p.textContent('.nm-doc').then((t) => /één kritiek lek gevonden/.test(t) && /hertest te laten doen/.test(t)), 'samenvatting niet in het rapport');
    await expect(p.evaluate(() => /één kritiek lek/.test(CS.hqReport(CS.api.store().hq.eng.find((e) => e.id === 'e1')))), 'samenvatting niet in de Markdown');

    // 4. hint vanuit een room: knop bij de hints, poging verplicht, docentnotitie mee
    await p.goto(url + '#/room/eh-linux-privesc'); await p.waitForTimeout(200);
    const link = await p.$('a.hq-askmentor');
    if (!link) errs.push(tag + ' geen "Vraag de mentor" bij de vraag'); else { await link.click(); await p.waitForTimeout(150); }
    await expect(p.textContent('.hq-mentor-q').then((t) => /sudo|root/i.test(t)), 'vraag niet getoond');
    const n0 = sent.length;
    await p.click('text=Geef me een hint'); await p.waitForTimeout(150);
    await expect(p.textContent('.hq-mentor-status').then((t) => /Schrijf eerst/.test(t)), 'lege poging niet tegengehouden'); if (sent.length !== n0) errs.push(tag + ' verzoek met lege poging');
    await p.fill('textarea[aria-label="Jouw poging"]', 'Ik typte sudo maar dat klopt niet'); await p.click('text=Geef me een hint'); await p.waitForSelector('.hq-mentor-status.ok', { timeout: 4000 }).catch(() => errs.push(tag + ' hint: geen klaar-status'));
    const hint = sent[sent.length - 1] || {};
    if (hint.task !== 'hint' || !/sudo -l/.test(hint.input.teacherNote || '') || hint.input.attempt.indexOf('sudo') < 0) errs.push(tag + ' hint: verkeerd verzoek ' + JSON.stringify(hint).slice(0, 300));

    // 5. writeup: bewaren bij de machine, en geen HTML uit het antwoord
    await p.goto(url + '#/hq/oefenlog'); await p.click('a[href="#/hq/mentor/writeup/m1"]'); await p.waitForTimeout(150);
    await p.click('text=Maak de writeup'); await p.waitForSelector('text=Bewaren bij de machine', { timeout: 4000 }).catch(() => errs.push(tag + ' geen bewaar-knop'));
    await expect(p.$('.hq-mentor-out img').then((x) => !x), 'HTML uit het antwoord is gerenderd');
    await expect(p.evaluate(() => !window.__xss), 'XSS uitgevoerd');
    await p.click('text=Bewaren bij de machine');
    await expect(p.evaluate(() => /Lame/.test(CS.api.store().hq.log.find((x) => x.id === 'm1').writeup || '')), 'writeup niet bewaard');

    // 6. coach: gesprek, dan een fout (vraag terug in het veld), dan een weigering
    await p.goto(url + '#/hq/mentor/coach'); await p.waitForTimeout(100);
    await p.fill('textarea[aria-label="Je vraag"]', 'Eerst eJPT of PNPT?'); await p.click('text=Versturen');
    await p.waitForSelector('.hq-bubble.assistant strong', { timeout: 4000 }).catch(() => errs.push(tag + ' coach: geen antwoord'));
    await expect(p.evaluate(() => CS.api.store().hq.coach.length === 2), 'coachgesprek niet bewaard');
    mode = 'down';
    await p.fill('textarea[aria-label="Je vraag"]', 'En daarna?'); await p.click('text=Versturen'); await p.waitForTimeout(300);
    await expect(p.textContent('.hq-mentor-status').then((t) => /niet ingesteld/.test(t)), 'fout van de worker niet getoond');
    await expect(p.inputValue('textarea[aria-label="Je vraag"]').then((v) => v === 'En daarna?'), 'vraag niet teruggezet na fout');
    await expect(p.evaluate(() => CS.api.store().hq.coach.length === 2), 'mislukte vraag bleef in het gesprek');
    mode = 'midError';
    await p.goto(url + '#/hq/mentor/samenvatting/e1'); await p.click('text=Schrijf de samenvatting'); await p.waitForTimeout(300);
    await expect(p.textContent('.hq-mentor-status').then((t) => /te druk/.test(t)), 'fout halverwege niet getoond');
    await expect(p.$('text=Overnemen in het rapport').then((x) => !x), 'afgebroken samenvatting is over te nemen');
    await p.goto(url + '#/hq/mentor/coach'); await p.fill('textarea[aria-label="Je vraag"]', 'Nog een vraag'); await p.click('text=Versturen'); await p.waitForTimeout(300);
    await expect(p.evaluate(() => CS.api.store().hq.coach.length === 2), 'afgebroken coachantwoord bewaard');
    await expect(p.textContent('.hq-mentor-status').then((t) => /te druk/.test(t)), 'coach: fout halverwege niet getoond');
    mode = 'refusal';
    await p.goto(url + '#/hq/mentor/bevinding/e1/f1'); await p.click('text=Laat de mentor meelezen'); await p.waitForTimeout(300);
    await expect(p.textContent('.hq-mentor-status').then((t) => /weigerde/.test(t)), 'weigering niet uitgelegd');
    mode = 'ok';
    await noScroll('mentor-coach');

    // 7. dashboard-kaart, en de backup bevat de toegangscode niet
    await p.goto(url + '#/hq'); await p.waitForTimeout(150);
    await expect(p.textContent('.hq-mentor-card').then((t) => /verbonden/.test(t)), 'dashboardkaart toont geen verbinding');
    await expect(p.evaluate(() => localStorage.getItem('nineminds-cyber-dojo-v1').indexOf('code-123') < 0), 'toegangscode staat in de voortgang');
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'AI-mentor: geen fouten.'); process.exitCode = errs.length ? 1 : 0;
  await b.close();
})();
