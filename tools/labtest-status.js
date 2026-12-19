#!/usr/bin/env node
/* Labtest Beveiligingsstatus per laag (assets/js/hq-status.js): voorbeeldopdracht, scores en
 * visual, bewijs-waarschuwing, CSV-import met ontdubbeling, open kritiek, momentopname en trend,
 * klantversie (verantwoording, gemaskeerde geheimen, Markdown en JSON), XSS, overlap van labels,
 * horizontaal scrollen en herladen. Op desktop en telefoonbreedte.
 * Gebruik: node tools/labtest-status.js   (SHOTS=<map> bewaart schermafdrukken) */
const path = require('path');
const fs = require('fs');
const { chromium } = require('./_playwright');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const KEY = 'nineminds-cyber-dojo-v1';
const XSS = '<img src=x onerror=alert(1)>';
const SHOTS = process.env.SHOTS || '';
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [w, h, tag] of [[1280, 900, 'desk'], [390, 844, 'mob']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true });
    const p = await ctx.newPage();
    const err = (m) => errs.push(tag + ' ' + m);
    p.on('pageerror', (e) => err('pageerror ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error') err('console ' + m.text()); });
    p.on('dialog', (d) => { if (d.type() === 'alert') err('alert uitgevoerd: ' + d.message()); d.accept(); });
    const store = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
    const noScroll = async (where) => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > w + 1) err('horizontaal scrollen op ' + where + ': ' + sw); };
    const st = (layer) => p.getAttribute('.hq-st-top svg.hq-st-viz g.lay[data-layer="' + layer + '"]', 'data-st');
    const openLayer = async (id) => { if (!(await p.$('.hq-st-layer[data-layer="' + id + '"][open]'))) { await p.click('.hq-st-layer[data-layer="' + id + '"] > summary'); await p.waitForTimeout(60); } };
    const shot = async (name, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, tag + '-' + name + '.png'), fullPage: !!full }); };

    // 1. voorbeeldopdracht laden
    await p.goto(url + '#/hq/status'); await p.waitForTimeout(150);
    if (!(await p.$('text=Voorbeeldopdracht laden'))) err('geen knop Voorbeeldopdracht laden op de kieslijst');
    await p.click('text=Voorbeeldopdracht laden'); await p.waitForTimeout(700);
    const demoId = (p.url().match(/#\/hq\/status\/([^/]+)$/) || [])[1];
    if (!demoId) err('na laden geen editor-route: ' + p.url());
    if (!(await p.$('.hq-st-top svg.hq-st-viz[role="img"][aria-label]'))) err('geen lagenvisual met role=img en aria-label');
    if ((await p.$$('.hq-st-top svg.hq-st-viz g.lay')).length !== 12) err('visual heeft geen 12 lagen');
    if ((await p.$$('.hq-st-table tbody tr')).length !== 12) err('tabel heeft geen 12 lagen');
    if (await st('data') !== 'green') err('demo: data en back-up is niet op orde (' + await st('data') + ')');
    if (await st('edge') !== 'red') err('demo: netwerkrand met open kritieke kwetsbaarheid is niet rood (' + await st('edge') + ')');
    if (await st('phys') !== 'grey') err('demo: fysieke beveiliging is niet "niet getoetst"');
    await shot('editor');

    // labels in de visual mogen elkaar niet overlappen
    const overlaps = await p.evaluate(() => {
      const out = []; document.querySelectorAll('svg.hq-st-viz:not(.hq-st-mksvg)').forEach((svg) => {
        const bs = Array.from(svg.querySelectorAll('text')).map((t) => ({ t: t.textContent, r: t.getBoundingClientRect() }));
        for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i].r, c = bs[j].r; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push(bs[i].t + ' / ' + bs[j].t); }
        const sv = svg.getBoundingClientRect(); bs.forEach((x) => { if (x.r.right > sv.right + 1 || x.r.left < sv.left - 1) out.push('buiten de visual: ' + x.t); });
      }); return out;
    });
    if (overlaps.length) err('labels overlappen: ' + overlaps.slice(0, 4).join('; '));

    // 2. maatregel wijzigen: score en visual veranderen mee
    const label0 = await p.getAttribute('.hq-st-top svg.hq-st-viz', 'aria-label');
    const comp0 = await p.textContent('.hq-st-kpis > div:nth-child(2) .n');
    await openLayer('data');
    await p.selectOption('select[aria-label="Status dat-4"]', 'nee'); await p.waitForTimeout(80);
    if (await st('data') === 'green') err('data blijft op orde na "voldoet niet"');
    if (await p.getAttribute('.hq-st-top svg.hq-st-viz', 'aria-label') === label0) err('aria-label van de visual veranderde niet');
    if (await p.textContent('.hq-st-kpis > div:nth-child(2) .n') === comp0) err('naleving veranderde niet (' + comp0 + ')');
    if (!/Aandacht|Tekort/.test(await p.textContent('.hq-st-table tr[data-layer="data"]'))) err('tabelrij data veranderde niet');
    await p.selectOption('select[aria-label="Status dat-4"]', 'ja'); await p.waitForTimeout(80);
    if (await st('data') !== 'green') err('data niet terug op orde na herstel');

    // 3. voldoet zonder bewijs: waarschuwing, en de laag is niet meer op orde
    await p.fill('textarea[aria-label="Bewijs dat-7"]', ''); await p.waitForTimeout(80);
    const warn = await p.textContent('li[data-ctrl="dat-7"] .hq-st-warn');
    if (!/Voldoet zonder bewijs/.test(warn)) err('geen waarschuwing bij voldoet zonder bewijs: ' + warn);
    if (await st('data') === 'green') err('laag blijft op orde met een maatregel zonder bewijs');
    await p.fill('textarea[aria-label="Bewijs dat-7"]', 'Bewaarbeleid v1.1 en steekproef opschoonronde.'); await p.waitForTimeout(80);
    if (await p.textContent('li[data-ctrl="dat-7"] .hq-st-warn')) err('waarschuwing blijft staan na invullen bewijs');
    if (await st('data') !== 'green') err('data niet op orde na invullen bewijs');

    // 4. een open kritieke kwetsbaarheid houdt de laag uit groen
    await p.fill('input[aria-label="Host"]', '192.0.2.99'); await p.fill('input[aria-label="Naam van de kwetsbaarheid"]', 'Testkritiek back-upserver');
    await p.fill('input[aria-label="CVSS"]', '9.8'); await p.selectOption('select[aria-label="Laag van de nieuwe kwetsbaarheid"]', 'data');
    await p.click('text=Kwetsbaarheid toevoegen'); await p.waitForTimeout(100);
    if (await st('data') === 'green') err('open kritieke kwetsbaarheid laat de laag groen');
    await p.selectOption('select[aria-label="Status van Testkritiek back-upserver"]', 'Opgelost'); await p.waitForTimeout(80);
    if (await st('data') !== 'green') err('laag niet terug op orde na oplossen kritieke kwetsbaarheid');
    await p.click('button[aria-label="Verwijderen: Testkritiek back-upserver"]'); await p.waitForTimeout(80);

    // 5. momentopname en trend
    await p.click('.hq-links button:has-text("Momentopname vastleggen")'); await p.waitForTimeout(100);
    { const s = await store(); const e = s.hq.eng.find((x) => x.id === demoId); if (!e || e.posture.history.length !== 3) err('momentopname niet vastgelegd (' + (e && e.posture.history.length) + ')'); }
    if (!(await p.$('svg.hq-st-spark[role="img"]'))) err('geen trend bij drie momentopnamen');
    await openLayer('cloud'); await noScroll('editor');
    await shot('editor-full', true);

    // 6. klantversie
    await p.goto(url + '#/hq/status/' + demoId + '/klant'); await p.waitForTimeout(300);
    const doc = await p.textContent('.nm-doc');
    if (!doc.includes('Dit overzicht geeft de status weer op de genoemde datums voor de getoetste onderdelen; het is geen garantie dat er geen kwetsbaarheden zijn.')) err('klantversie mist de verantwoording');
    if (doc.includes('Polder2024!')) err('klantversie toont een volledig wachtwoord');
    if (!doc.includes('wachtwoord=****')) err('klantversie maskeert het wachtwoord niet zichtbaar');
    if (!doc.includes('Voldoet (bewijs ontbreekt)')) err('klantversie toont "Voldoet (bewijs ontbreekt)" niet');
    if (!doc.includes('Aangetoond op')) err('klantversie zegt niet "Aangetoond op"');
    if (/\bis veilig\b|\bveilig bevonden\b/i.test(doc)) err('klantversie claimt "veilig"');
    for (const n of ['Managementsamenvatting', 'Verdediging in de diepte', 'Verloop', 'Scope en toetsingsperiode', 'Fortinet FortiOS']) if (!doc.includes(n)) err('klantversie mist "' + n + '"');
    if (!(await p.$('.nm-doc svg.hq-st-viz[role="img"]'))) err('klantversie zonder lagenvisual');
    await noScroll('klantversie');
    for (const [btn, needle] of [['Markdown', '## Verantwoording'], ['JSON', '"disclaimer"']]) {
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 3000 }), p.click('.hq-docbar button:has-text("' + btn + '")')]);
      const txt = fs.readFileSync(await dl.path(), 'utf8');
      if (!txt.includes(needle)) err(btn + '-export mist ' + needle);
      if (txt.includes('Polder2024!')) err(btn + '-export bevat een volledig wachtwoord');
    }
    await shot('klant-full', true);
    await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(100);
    if (await p.isVisible('.hq-docbar')) err('knoppenbalk zichtbaar bij afdrukken');
    await shot('klant-print', true);
    await p.emulateMedia({ media: 'screen' });

    // 7. nieuwe opdracht: CSV-import met ontdubbeling, en XSS-invoer
    await p.goto(url + '#/hq/werkplek'); await p.fill('input[aria-label="Naam van de opdracht"]', 'Importtest ' + XSS); await p.click('text=Nieuwe opdracht'); await p.waitForTimeout(150);
    const newId = (p.url().match(/werkplek\/([^/]+)$/) || [])[1];
    await p.goto(url + '#/hq/status/' + newId); await p.waitForTimeout(200);
    if (await st('gov') !== 'grey') err('nieuwe opdracht: laag niet "niet getoetst"');
    if (!/Nog niet getoetst/.test(await p.textContent('.hq-st-verdict'))) err('nieuwe opdracht: oordeel is niet "Nog niet getoetst"');
    await p.click('text=Voorbeeld-CSV (Nessus) invullen'); await p.click('button:has-text("Importeren")'); await p.waitForTimeout(150);
    const nV = async () => { const s = await store(); return s.hq.eng.find((x) => x.id === newId).posture.vulns.length; };
    if (await nV() !== 9) err('CSV-import gaf ' + await nV() + ' kwetsbaarheden in plaats van 9');
    if (!/1 informatief overgeslagen/.test(await p.textContent('.hq-st-impmsg'))) err('importmelding noemt het overgeslagen informatieve regel niet');
    await p.click('text=Voorbeeld-CSV (Nessus) invullen'); await p.click('button:has-text("Importeren")'); await p.waitForTimeout(150);
    if (await nV() !== 9) err('tweede import dubbelt: ' + await nV());
    if (!/0 nieuw, 9 bijgewerkt/.test(await p.textContent('.hq-st-impmsg'))) err('tweede import meldt niet 0 nieuw, 9 bijgewerkt');
    { const s = await store(); const v = s.hq.eng.find((x) => x.id === newId).posture.vulns.find((x) => x.host === '192.0.2.30'); if (!v || !/445\/tcp/.test(v.port) || !/139\/tcp/.test(v.port)) err('poorten niet samengevoegd bij ontdubbelen: ' + (v && v.port)); }
    if (await st('edge') !== 'grey') err('ongetoetste laag met kritieke kwetsbaarheid hoort grijs (niet getoetst) te blijven, niet ' + await st('edge'));
    await openLayer('gov');
    await p.selectOption('select[aria-label="Status gov-1"]', 'ja');
    await p.fill('textarea[aria-label="Bewijs gov-1"]', XSS + ' token=abcd1234efgh5678'); await p.fill('input[aria-label="Opmerking gov-1"]', XSS); await p.press('input[aria-label="Opmerking gov-1"]', 'Tab'); await p.waitForTimeout(100);
    await p.click('.hq-links button:has-text("Momentopname vastleggen")'); await p.waitForTimeout(80);
    if (await p.$('svg.hq-st-spark')) err('trend getoond bij één momentopname');
    if (await p.$('img[src="x"]')) err('XSS: img uit invoer staat in de editor');
    await p.goto(url + '#/hq/status/' + newId + '/klant'); await p.waitForTimeout(250);
    if (await p.$('img[src="x"]')) err('XSS: img uit invoer staat in de klantversie');
    { const t = await p.textContent('.nm-doc'); if (!t.includes('<img src=x onerror=alert(1)>')) err('XSS-invoer staat niet als tekst in de klantversie'); if (t.includes('abcd1234efgh5678')) err('token niet gemaskeerd in de klantversie'); }
    await noScroll('klantversie nieuwe opdracht');

    // 8. herladen behoudt alles
    await p.reload(); await p.waitForTimeout(300);
    { const s = await store(); const d = s.hq.eng.find((x) => x.id === demoId), n = s.hq.eng.find((x) => x.id === newId);
      if (!d || d.posture.history.length !== 3) err('na herladen: momentopnamen weg');
      if (!n || n.posture.vulns.length !== 9) err('na herladen: scanresultaten weg');
      if (!n || !n.posture.controls['gov-1'] || !n.posture.controls['gov-1'].evidence.includes(XSS)) err('na herladen: bewijs weg');
      if (!d || !d.findings.some((f) => f.layer === 'iam')) err('laag op bevinding niet opgeslagen'); }
    await p.goto(url + '#/hq/status/' + demoId); await p.waitForTimeout(250);
    if (await st('data') !== 'green') err('na herladen: data niet meer op orde');
    await p.goto(url + '#/hq/werkplek/' + demoId); await p.waitForTimeout(150);
    if (!(await p.$('a[href="#/hq/status/' + demoId + '"]'))) err('werkplek zonder knop naar de beveiligingsstatus');
    await p.goto(url + '#/hq/status/bestaatniet'); await p.waitForTimeout(150);
    if (!(await p.$('.pathrow[href^="#/hq/status/"]'))) err('onbekende opdracht toont geen kieslijst');
    await noScroll('kieslijst');
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'Beveiligingsstatus per laag: geen fouten.'); process.exitCode = errs.length ? 1 : 0;
  await b.close();
})();
