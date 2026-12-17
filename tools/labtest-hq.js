#!/usr/bin/env node
/* Labtest Hacker HQ: opent het dashboard, alle HQ-tools, de werkplek (scope, bevinding,
 * rapport) en het oefenlog, op desktop en telefoonbreedte. Gebruik: node tools/labtest-hq.js */
const path = require('path');
const { chromium } = require('./_playwright');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [w, h, tag] of [[1280, 900, 'desk'], [390, 844, 'mob']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', (e) => errs.push(tag + ' pageerror ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(tag + ' console ' + m.text()); });
    await p.goto(url + '#/', { waitUntil: 'networkidle' });
    
    const hrefs = ['#/hq', '#/hq/werkplek', '#/hq/oefenlog', '#/hq/bedrijf', '#/tools'];
    for (const t of ['nmapbuilder','portref','cheatsheet','scope','headers','entropy','wordlist','dork','cvss','cyberchef','hashid','hashcrack','jwt','subnet','url','multidecode','nmapparse','attackpath','pwaudit','httpraw']) hrefs.push('#/hq/tool/' + t);
    for (const hsh of hrefs) {
      await p.goto(url + hsh); await p.waitForTimeout(150);
      const sw = await p.evaluate(() => document.documentElement.scrollWidth);
      if (sw > w + 1) errs.push(tag + ' horizontal scroll ' + hsh + ' ' + sw);
      if (await p.$('.callout.danger')) errs.push(tag + ' tool error on ' + hsh + ': ' + await p.$eval('.callout.danger', (e) => e.textContent));
    }
    await p.goto(url + '#/hq'); await p.waitForTimeout(200);
    
    // werkplek flow
    await p.goto(url + '#/hq/werkplek'); await p.fill('input[aria-label="Naam van de opdracht"]', 'Lab test'); await p.click('text=Nieuwe opdracht'); await p.waitForTimeout(150);
    await p.fill('textarea[aria-label="Scope"]', '10.10.40.0/24\n!10.10.40.1'); await p.fill('input[aria-label="Snelle scopecontrole"]', '10.10.40.1');
    const sc = await p.textContent('.hq-verdict'); if (!/Buiten/.test(sc)) errs.push('scope check wrong: ' + sc);
    await p.click('text=Bevinding toevoegen'); await p.fill('input[aria-label="7.5"]', '9.8'); await p.press('input[aria-label="7.5"]', 'Tab');
    if (await p.$('a[href^="#/hq/mentor/bevinding"]')) errs.push(tag + ' mentorknop zichtbaar terwijl de mentor niet is ingesteld');
    await p.click('text=Voorbeeld tonen'); const rep = await p.textContent('.hq-report'); if (!/1 kritiek/.test(rep)) errs.push('report wrong: ' + rep.slice(0, 300));
    
    // professionele laag: rapport, opdrachtbevestiging, netwerkkaart en de nieuwe tools
    const eid = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('nineminds-cyber-dojo-v1') || '{}'); const es = (s.hq && s.hq.eng) || []; return es.length ? es[es.length - 1].id : null; });
    if (!eid) errs.push(tag + ' geen opdracht-id gevonden');
    for (const r of ['rapport', 'roe']) {
      await p.goto(url + '#/hq/' + r + '/' + eid); await p.waitForTimeout(150);
      if (!(await p.$('.nm-doc'))) errs.push(tag + ' geen document op ' + r);
      const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > w + 1) errs.push(tag + ' horizontal scroll ' + r + ' ' + sw);
    }
    await p.goto(url + '#/hq/rapport/' + eid); if (!/kritiek/i.test(await p.textContent('.nm-doc'))) errs.push(tag + ' rapport mist de ernst');
    await p.goto(url + '#/hq/tool/nmapparse'); await p.waitForTimeout(150);
    if (!(await p.$('.hq-ports, .hq-nhost'))) errs.push(tag + ' nmapparse toont geen hosts');
    const imp = await p.$('.hq-import button'); if (imp) { await imp.click(); await p.waitForTimeout(100); } else errs.push(tag + ' geen importknop');
    await p.goto(url + '#/hq/werkplek/' + eid); await p.waitForTimeout(200);
    if (!(await p.$('.hq-netmap .host'))) errs.push(tag + ' netwerkkaart zonder hosts na import');
    await p.goto(url + '#/hq/tool/attackpath'); await p.waitForTimeout(150);
    if (!/stap/i.test(await p.textContent('.hq-pathres'))) errs.push(tag + ' aanvalspad zonder resultaat');
    await p.goto(url + '#/hq/tool/httpraw'); await p.waitForTimeout(150);
    const red = await p.$('input[type=checkbox]'); if (red) { await red.check(); await p.waitForTimeout(80); }
    const code = await p.textContent('.hq-code'); if (/eyJ[A-Za-z0-9]{10,}/.test(code)) errs.push(tag + ' httpraw lekt het token: ' + code.slice(0, 200));
    await p.goto(url + '#/hq/oefenlog'); await p.fill('input[aria-label="Naam"]', 'Lame'); await p.click('button:has-text("Toevoegen")'); await p.waitForTimeout(100);
    await p.goto(url + '#/hq/tool/nmapbuilder'); 
    await p.goto(url + '#/hq/tool/headers'); 
    await p.goto(url + '#/hq'); await p.waitForTimeout(150); 
    await p.close();
  }
  console.log(errs.length ? errs.join('\n') : 'Hacker HQ: geen fouten.'); process.exitCode = errs.length ? 1 : 0;
  await b.close();
})();
