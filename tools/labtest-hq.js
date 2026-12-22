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
    for (const t of ['nmapbuilder','portref','cheatsheet','scope','headers','entropy','wordlist','dork','cvss','cyberchef','hashid','hashcrack','jwt','subnet','url','multidecode','nmapparse','attackpath','pwaudit','httpraw','ctrecon','mailauth','secretscan','cspaudit','cookieaudit','respdiff','vulnprio','attckmap','findingwriter','exifview','hexedit']) hrefs.push('#/hq/tool/' + t);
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
    const labText = async (exclude) => p.evaluate((ex) => { const n = document.querySelector('.lab').cloneNode(true); if (ex) n.querySelectorAll(ex).forEach((x) => x.remove()); return n.textContent; }, exclude);
    const expect = async (tool, needles, exclude) => { await p.goto(url + '#/hq/tool/' + tool); await p.waitForTimeout(150); const t = await labText(exclude); needles.forEach((n) => { if (!t.includes(n)) errs.push(tag + ' ' + tool + ' mist "' + n + '"'); }); return t; };
    await expect('ctrecon', ['api-staging.glazenhuis.nm.lab', 'Wildcards (2)', 'CT-logs zijn passief']);
    await p.fill('.lab input[type=text]', 'vpn'); await p.waitForTimeout(80);
    if ((await p.$$('.lab tbody tr')).length !== 1) errs.push(tag + ' ctrecon-filter op vpn geeft niet precies 1 rij');
    await expect('mailauth', ['Spoofen van glazenhuis.nm.lab', '2 SPF-records', 'RSA ongeveer 1024 bit']);
    if ((await p.textContent('.hq-grade .g')).trim() !== 'F') errs.push(tag + ' mailauth geeft geen F voor het zwakke demodomein');
    const ss = await expect('secretscan', ['Stripe-sleutel', 'sk_l****', 'Voorbeeld', 'Rapportregel kopiëren'], 'textarea');
    if (ss.includes('Zomer2026!Glas')) errs.push(tag + ' secretscan toont een volledig wachtwoord');
    await expect('cspaudit', ['Gedeelde host https://cdnjs.cloudflare.com']);
    if ((await p.textContent('.hq-grade .g')).trim() !== 'F') errs.push(tag + ' cspaudit geeft geen F voor de zwakke demo');
    await p.click('text=Voorbeeld: strikte nonce-policy'); await p.waitForTimeout(80);
    if ((await p.textContent('.hq-grade .g')).trim() !== 'A') errs.push(tag + ' cspaudit geeft geen A voor de strikte policy');
    await expect('cookieaudit', ['j.jansen@example.com', 'subdomain takeover']);
    await p.goto(url + '#/hq/tool/respdiff'); await p.waitForTimeout(150);
    if (!(await p.textContent('.hq-pathres')).includes('verraden of een gebruiker bestaat')) errs.push(tag + ' respdiff ziet het lek niet');
    await p.click('text=Na herstel'); await p.waitForTimeout(80);
    if (!(await p.textContent('.hq-pathres')).includes('niet van elkaar te onderscheiden')) errs.push(tag + ' respdiff na herstel klopt niet');
    await p.goto(url + '#/hq/tool/vulnprio'); await p.waitForTimeout(150);
    if ((await p.$$('.hq-table tbody tr')).length !== 9) errs.push(tag + ' vulnprio heeft geen 9 rijen');
    if (!(await p.$('svg[role="img"][aria-label^="Spreidingsplot"]'))) errs.push(tag + ' vulnprio zonder spreidingsplot');
    if (!(await p.textContent('.hq-table tbody tr td:nth-child(2) strong')).includes('Log4Shell')) errs.push(tag + ' vulnprio zet Log4Shell niet bovenaan');
    await p.goto(url + '#/hq/tool/attckmap'); await p.waitForTimeout(150);
    if ((await p.$$('[data-tid]')).length < 20) errs.push(tag + ' attckmap toont te weinig technieken');
    { const t = await p.textContent('.lab'); if (!t.includes('Command and Control is leeg')) errs.push(tag + ' attckmap meldt het gat niet'); }
    await p.click('[data-tid="T1110.002"]'); await p.waitForTimeout(80);
    if (!(await p.textContent('.lab')).includes('Kerberoasting van svc_backup')) errs.push(tag + ' attckmap toont de bevinding bij de techniek niet');
    await p.goto(url + '#/hq/tool/findingwriter'); await p.waitForTimeout(150);
    { const t = await p.textContent('.lab'); ['Nog niet klaar', '7,5', 'PR:N maar je moet inloggen'].forEach((n) => { if (!t.includes(n)) errs.push(tag + ' findingwriter mist "' + n + '"'); }); }
    await p.selectOption('select[aria-label="PR Rechten vooraf"]', 'L'); await p.waitForTimeout(80);
    if (!(await p.textContent('.lab')).includes('6,5')) errs.push(tag + ' findingwriter rekent PR:L niet door');
    { const before = await p.evaluate(() => JSON.parse(localStorage.getItem('nineminds-cyber-dojo-v1')).hq.eng[0].findings.length);
      const add = await p.$('button:has-text("Toevoegen aan opdracht")');
      if (!add) errs.push(tag + ' findingwriter zonder knop Toevoegen aan opdracht');
      else { await add.click(); await p.waitForTimeout(80); await p.click('button:has-text("Bijwerken in opdracht")'); await p.waitForTimeout(80);
        const after = await p.evaluate(() => JSON.parse(localStorage.getItem('nineminds-cyber-dojo-v1')).hq.eng[0].findings.length);
        if (after !== before + 1) errs.push(tag + ' findingwriter voegt niet precies een bevinding toe (' + before + ' -> ' + after + ')'); } }
    // bestanden en forensie: metadata lezen en wissen, hex-editor bewerken, ongedaan maken en zoeken
    await expect('exifview', ['Locatie: 52.373100, 4.892200', 'BodySerialNumber NM-0004217', 'ligt vóór', 'Ingebedde miniatuur']);
    await p.click('button:has-text("Maak schone kopie")'); await p.waitForTimeout(200);
    if (!(await p.textContent('.lab')).includes('Geen GPS-gegevens meer')) errs.push(tag + ' exifview: kopie heeft nog GPS');
    await expect('hexedit', ['PNG-afbeelding', 'past niet bij de inhoud', 'NM{data-na-IEND-gevonden}']);
    await p.click('.hq-hexview [data-o="0"][data-p="hex"]'); await p.keyboard.type('41'); await p.waitForTimeout(50);
    if ((await p.$eval('.hq-hexview [data-o="0"][data-p="hex"]', (e) => e.textContent + e.getAttribute('data-mod'))) !== '411') errs.push(tag + ' hexedit: byte niet overschreven of niet gemarkeerd');
    await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.waitForTimeout(50);
    if ((await p.$eval('.hq-hexview [data-o="0"][data-p="hex"]', (e) => e.textContent + (e.getAttribute('data-mod') || ''))) !== '89') errs.push(tag + ' hexedit: ongedaan maken werkt niet');
    await p.fill('input[aria-label="Zoeken"]', '49 45 ?? 44'); await p.press('input[aria-label="Zoeken"]', 'Enter'); await p.waitForTimeout(50);
    if (!(await p.textContent('.lab')).includes('Treffer 1 van 2 op 0x000000A0')) errs.push(tag + ' hexedit: zoeken met jokerteken vindt IEND niet');
    await p.goto(url + '#/hq/oefenlog'); await p.fill('input[aria-label="Naam"]', 'Lame'); await p.click('button:has-text("Toevoegen")'); await p.waitForTimeout(100);
    await p.goto(url + '#/hq/tool/nmapbuilder'); 
    await p.goto(url + '#/hq/tool/headers'); 
    await p.goto(url + '#/hq'); await p.waitForTimeout(150); 
    await p.close();
  }
  console.log(errs.length ? errs.join('\n') : 'Hacker HQ: geen fouten.'); process.exitCode = errs.length ? 1 : 0;
  await b.close();
})();
