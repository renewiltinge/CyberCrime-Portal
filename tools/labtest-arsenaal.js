#!/usr/bin/env node
/* Labtest Arsenaal: opent het arsenaal, zoekt, bekijkt tooldetails (ExifTool, hexedit),
 * vult doel/bestand in, zet een ster en herlaadt, maakt een installatiescript, opent een
 * werkwijze, en controleert dat alle #/room/ en #/hq/tool/ links naar bestaande rooms/tools
 * wijzen. Op desktop en telefoonbreedte. Gebruik: node tools/labtest-arsenaal.js */
const path = require('path');
const fs = require('fs');
const { chromium } = require('./_playwright');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const SHOT = '/tmp/claude-0/s/368881534621/scratchpad/ars';
try { fs.mkdirSync(SHOT, { recursive: true }); } catch (e) { /* bestaat al */ }

(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [w, h, tag] of [[1280, 900, 'desk'], [390, 844, 'mob']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', (e) => errs.push(tag + ' pageerror ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(tag + ' console ' + m.text()); });
    const noScroll = async (where) => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > w + 1) errs.push(tag + ' horizontaal scrollen ' + where + ' ' + sw); };

    // --- Overzicht ---
    await p.goto(url + '#/hq/arsenaal', { waitUntil: 'networkidle' }); await p.waitForTimeout(250);
    const count = await p.evaluate(() => window.CS.hqArsenaal.count());
    if (count < 60) errs.push(tag + ' te weinig tools: ' + count);
    const cards = await p.$$('.hq-ars-tcard');
    if (cards.length < 60) errs.push(tag + ' overzicht toont te weinig kaarten: ' + cards.length);
    await noScroll('overzicht');
    if (tag === 'desk') await p.screenshot({ path: SHOT + '/overzicht-' + tag + '.png', fullPage: true });
    else await p.screenshot({ path: SHOT + '/overzicht-' + tag + '.png', fullPage: true });

    // --- Zoeken op exif ---
    await p.fill('#arsSearch', 'exif'); await p.waitForTimeout(200);
    const after = await p.$$eval('.hq-ars-tcard h3', (ns) => ns.map((n) => n.textContent));
    if (!after.some((t) => /ExifTool/i.test(t))) errs.push(tag + ' zoeken op exif vindt ExifTool niet (' + after.join(', ') + ')');
    await p.fill('#arsSearch', ''); await p.waitForTimeout(150);

    // --- Doel/bestand invullen ---
    await p.fill('.hq-ars-var[aria-label="Doel"]', '10.10.20.99');
    await p.fill('.hq-ars-var[aria-label="Bestand"]', 'vakantie.jpg');
    await p.waitForTimeout(150);

    // --- Detail ExifTool ---
    await p.goto(url + '#/hq/arsenaal/exiftool'); await p.waitForTimeout(200);
    const exifTxt = await p.textContent('.hq-ars');
    if (!/exiftool/i.test(exifTxt)) errs.push(tag + ' exiftool-detail toont geen commando');
    if (!exifTxt.includes('vakantie.jpg')) errs.push(tag + ' exiftool-detail vult bestand niet in');
    if (!/-all=/.test(exifTxt)) errs.push(tag + ' exiftool-detail mist het wis-commando');
    await noScroll('exiftool');
    await p.screenshot({ path: SHOT + '/exiftool-' + tag + '.png', fullPage: true });

    // --- Detail hexedit ---
    await p.goto(url + '#/hq/arsenaal/hexedit'); await p.waitForTimeout(200);
    const hexTxt = await p.textContent('.hq-ars');
    if (!/hexedit/i.test(hexTxt)) errs.push(tag + ' hexedit-detail toont geen handeling');
    if (!/Ctrl\+X|Tab/.test(hexTxt)) errs.push(tag + ' hexedit-detail mist sneltoetsen');
    await noScroll('hexedit');

    // --- Doel invullen bij nmap ---
    await p.goto(url + '#/hq/arsenaal/nmap'); await p.waitForTimeout(200);
    if (!(await p.textContent('.hq-ars')).includes('10.10.20.99')) errs.push(tag + ' nmap-detail vult doel niet in');

    // --- Ster zetten + filter mijn kit + herladen ---
    await p.goto(url + '#/hq/arsenaal'); await p.waitForTimeout(200);
    // ster op ExifTool via zijn kaart
    await p.evaluate(() => { const c = [...document.querySelectorAll('.hq-ars-tcard')].find((x) => /ExifTool/.test(x.querySelector('h3').textContent)); c.querySelector('.hq-ars-star').click(); });
    await p.waitForTimeout(150);
    // ook nmap sterren zodat er een apt-regel in het script komt
    await p.evaluate(() => { const c = [...document.querySelectorAll('.hq-ars-tcard')].find((x) => /^Nmap$/.test(x.querySelector('h3').textContent)); c.querySelector('.hq-ars-star').click(); });
    await p.waitForTimeout(150);
    const stored = await p.evaluate(() => JSON.parse(localStorage.getItem('nineminds-cyber-dojo-v1')).hq.kit);
    if (!stored || !stored.includes('exiftool') || !stored.includes('nmap')) errs.push(tag + ' kit niet opgeslagen: ' + JSON.stringify(stored));
    // filter alleen mijn kit
    await p.click('.hq-ars-kitchip'); await p.waitForTimeout(200);
    const kitCards = await p.$$('.hq-ars-tcard');
    if (kitCards.length !== 2) errs.push(tag + ' kitfilter toont niet precies 2 tools: ' + kitCards.length);
    // herladen behoudt de kit
    await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(250);
    const stored2 = await p.evaluate(() => JSON.parse(localStorage.getItem('nineminds-cyber-dojo-v1')).hq.kit);
    if (!stored2 || !stored2.includes('exiftool')) errs.push(tag + ' kit niet behouden na herladen');

    // --- Installatiescript bevat de apt-regel ---
    const toggle = await p.$('.hq-ars-kitbar button:has-text("Installatiescript")');
    if (!toggle) errs.push(tag + ' geen kit-script-knop');
    else {
      await toggle.click(); await p.waitForTimeout(200);
      const script = await p.textContent('.hq-ars-script');
      if (!/apt install nmap/.test(script)) errs.push(tag + ' installatiescript mist de apt-regel voor nmap');
      if (!/exiftool/i.test(script)) errs.push(tag + ' installatiescript mist exiftool');
    }
    await noScroll('kitbalk');

    // --- Werkwijze opent ---
    await p.goto(url + '#/hq/arsenaal/werkwijze/foto-osint'); await p.waitForTimeout(200);
    const wfTxt = await p.textContent('.hq-ars');
    if (!/thumbnail|GPS/i.test(wfTxt)) errs.push(tag + ' werkwijze foto-osint toont geen stappen');
    if (!(await p.$('.hq-ars-steps li'))) errs.push(tag + ' werkwijze zonder stappen');
    await noScroll('werkwijze');
    await p.screenshot({ path: SHOT + '/werkwijze-' + tag + '.png', fullPage: true });

    // --- Alle room- en hq-tool-links verwijzen naar bestaande rooms/tools ---
    const check = await p.evaluate(() => {
      const bad = [];
      const roomIds = new Set(window.CS.api.rooms().map((r) => r.id));
      const toolIds = new Set(Object.keys(window.CS.labs || {}));
      const T = window.CS.hqArsenaal.TOOLS;
      T.forEach((t) => {
        (t.rooms || []).forEach((id) => { /* rooms worden bij rendering gefilterd, maar we eisen dat ze bestaan */ if (!roomIds.has(id)) bad.push('room ' + id + ' (tool ' + t.id + ')'); });
        if (t.hqtool && !toolIds.has(t.hqtool)) bad.push('hqtool ' + t.hqtool + ' (tool ' + t.id + ')');
      });
      window.CS.hqArsenaal.WORKFLOWS.forEach((wf) => wf.steps.forEach((s) => { if (s[2] && !T.some((t) => t.id === s[2])) bad.push('werkwijze ' + wf.id + ' verwijst naar onbekende tool ' + s[2]); }));
      return bad;
    });
    check.forEach((c) => errs.push(tag + ' ongeldige verwijzing: ' + c));

    // --- Rendered links in de DOM wijzen naar bestaande routes ---
    await p.goto(url + '#/hq/arsenaal/exiftool'); await p.waitForTimeout(150);
    const domCheck = await p.evaluate(() => {
      const bad = [];
      const roomIds = new Set(window.CS.api.rooms().map((r) => r.id));
      const toolIds = new Set(Object.keys(window.CS.labs || {}));
      document.querySelectorAll('a[href^="#/room/"]').forEach((a) => { const id = decodeURIComponent(a.getAttribute('href').slice(7)); if (!roomIds.has(id)) bad.push('room ' + id); });
      document.querySelectorAll('a[href^="#/hq/tool/"]').forEach((a) => { const id = a.getAttribute('href').slice(10); if (!toolIds.has(id)) bad.push('hqtool ' + id); });
      return bad;
    });
    domCheck.forEach((c) => errs.push(tag + ' ongeldige DOM-link: ' + c));

    await p.close();
  }
  console.log(errs.length ? errs.join('\n') : 'Arsenaal: geen fouten. Screenshots in ' + SHOT);
  process.exitCode = errs.length ? 1 : 0;
  await b.close();
})();
