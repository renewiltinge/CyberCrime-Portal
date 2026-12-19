/* ======================================================================
   NineMinds Cyber Dojo — Hacker HQ: beveiligingsstatus per laag
   Laat per opdracht zien hoe elke laag van de verdediging ervoor staat
   (verdediging in de diepte), met bewijs per maatregel en de
   kwetsbaarheden per laag. Kern: aantonen, niet beweren. "Niet getoetst"
   telt nooit als goed, en "Voldoet" zonder bewijs of datum telt maar half.
   Routes: #/hq/status (kies een opdracht), #/hq/status/<id> (invullen),
           #/hq/status/<id>/klant (klantversie, afdrukbaar als pdf).
   Data: e.posture = { controls: {[id]: {status, evidence, date, by, note}},
                       vulns: [...], scope: {...}, history: [...] }.
   ====================================================================== */
(function () {
  'use strict';
  const CS = window.CS;
  const { el, $ } = CS.util;
  const A = () => CS.api;
  const PRO = () => CS.hqPro || {};
  const save = () => A().save();
  const hq = () => { const s = A().store(); s.hq = s.hq || {}; s.hq.eng = s.hq.eng || []; s.hq.log = s.hq.log || []; return s.hq; };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const SEV = (s) => (CS.hq && CS.hq.SEV ? CS.hq.SEV(s) : s >= 9 ? 'Kritiek' : s >= 7 ? 'Hoog' : s >= 4 ? 'Middel' : s > 0 ? 'Laag' : 'Info');
  const SEVS = ['Kritiek', 'Hoog', 'Middel', 'Laag', 'Info'];
  const svgEl = (tag, attrs) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const pct = (x) => Math.round((x || 0) * 100) + '%';
  const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
  const fmtDate = (s) => (PRO().fmtDate ? PRO().fmtDate(s) : s || '—');
  const clip = (s, n) => String(s == null ? '' : s).slice(0, n);

  // Begrenzingen: alles staat in localStorage, dus houd het klein.
  const MAX = { evidence: 1500, note: 600, by: 80, host: 120, name: 220, cve: 400, port: 80, plugin: 60, src: 30, scopeText: 3000, basis: 200, vulns: 2000, history: 60, csvChars: 2000000, csvRows: 5000 };

  // =====================================================================
  //  Model: twaalf lagen, van buiten naar binnen, en de lagen die er dwars doorheen lopen
  // =====================================================================
  // ring 'in' = een schil van de ui (van buiten naar binnen); ring 'x' = loopt door alle schillen.
  // Verwijzingen: CIS Controls v8 (safeguard en Implementation Group), ISO/IEC 27001:2022
  // Annex A, en waar logisch NIS2 artikel 21 lid 2 (letter). BIO 2.0 volgt de nummering van
  // ISO/IEC 27002:2022, dus de ISO-verwijzing geldt daar ook.
  const C = (id, t, how, cis, iso, nis2) => ({ id, t, how, cis, iso, nis2 });
  const LAYERS = [
    { id: 'gov', ring: 'in', name: 'Governance en beleid', short: 'Governance en beleid', desc: 'De afspraken die alles dragen: beleid, rollen, risico\'s, leveranciers en het beheer van kwetsbaarheden.', controls: [
      C('gov-1', 'Informatiebeveiligingsbeleid is vastgesteld door de directie en in de afgelopen 12 maanden herzien.', 'Beleidsdocument met versie, datum en het besluit van de directie.', '', '5.1', 'a'),
      C('gov-2', 'Rollen en verantwoordelijkheden zijn belegd: een security officer en een eigenaar per systeem.', 'Organogram of RACI, en de systeemeigenaren in de inventaris.', '', '5.2', 'a'),
      C('gov-3', 'Er is een actuele inventaris van hardware en software, met eigenaar per item.', 'Export uit CMDB of beheertool, vergeleken met een netwerkscan (aantal onbekende apparaten).', '1.1 (IG1), 2.1 (IG1)', '5.9', 'i'),
      C('gov-4', 'Er is een risicoanalyse van de afgelopen 12 maanden, met een behandelplan, eigenaren en termijnen.', 'Risicoregister en behandelplan; steekproef van drie risico\'s op opvolging.', '', '§6.1.2, §6.1.3', 'a'),
      C('gov-5', 'Leveranciers en SaaS-partijen zijn in beeld, met beveiligingseisen in het contract of de verwerkersovereenkomst.', 'Leverancierslijst; steekproef van contracten op beveiligingsclausules.', '15.1 (IG1), 15.4 (IG2)', '5.19, 5.20', 'd'),
      C('gov-6', 'Kwetsbaarheden worden beheerd met vaste hersteltermijnen per ernst (bijvoorbeeld kritiek 7 dagen, hoog 30 dagen).', 'Proces of procedure, en de laatste scanrapporten met doorlooptijden.', '7.1 (IG1), 7.2 (IG1)', '8.8', 'e'),
      C('gov-7', 'De beveiliging wordt periodiek onafhankelijk getoetst (pentest of audit), en bevindingen worden opgevolgd.', 'Vorige rapporten en de status van de bevindingen daaruit.', '18.1 (IG2), 18.3 (IG2)', '5.35, 5.36', 'f'),
    ] },
    { id: 'people', ring: 'x', name: 'Mensen en bewustzijn', short: 'Mensen en bewustzijn', desc: 'Wat medewerkers weten, herkennen en melden.', controls: [
      C('ppl-1', 'Er is een bewustwordingsprogramma; minstens 90% van de medewerkers volgde het in de afgelopen 12 maanden.', 'Deelnameregistratie uit het leerplatform.', '14.1 (IG1)', '6.3', 'g'),
      C('ppl-2', 'In de afgelopen 6 maanden was er een phishingsimulatie, met gemeten klik- en meldratio.', 'Rapport van de simulatie: verzonden, geklikt, gemeld.', '14.2 (IG1)', '6.3', 'g'),
      C('ppl-3', 'Medewerkers weten hoe ze een incident of verdachte mail melden (meldknop of meldpunt).', 'Meldknop in de mailclient, intranetpagina, aantal meldingen per maand.', '14.6 (IG1)', '6.8', 'b'),
      C('ppl-4', 'Screening bij indiensttreding voor vertrouwensfuncties (VOG) en geheimhouding in de arbeidsovereenkomst.', 'Procedure HR en steekproef van drie dossiers (alleen aanwezigheid, geen inhoud).', '', '6.1, 6.2, 6.6', 'i'),
      C('ppl-5', 'Beheerders en ontwikkelaars krijgen training die bij hun rol past.', 'Trainingsoverzicht per rol.', '14.9 (IG2), 16.9 (IG2)', '6.3', 'g'),
      C('ppl-6', 'Clean desk en clean screen: schermen vergrendelen automatisch na maximaal 15 minuten.', 'GPO of MDM-instelling, en een rondgang.', '4.3 (IG1)', '7.7', ''),
    ] },
    { id: 'phys', ring: 'in', name: 'Fysieke beveiliging', short: 'Fysieke beveiliging', desc: 'Wie kan er bij de apparatuur, de kabels en de datadragers.', controls: [
      C('phy-1', 'Serverruimte en netwerkkasten zijn afgesloten; toegang is op naam en wordt gelogd.', 'Toegangslijst en log van het toegangssysteem; zelf proberen.', '', '7.2, 7.3', ''),
      C('phy-2', 'Bezoekers worden geregistreerd en begeleid.', 'Bezoekersregistratie en een proef bij de receptie.', '', '7.2', ''),
      C('phy-3', 'Ingangen hebben cameratoezicht en alarm; beelden worden bewaard volgens beleid.', 'Plattegrond met camera\'s, bewaartermijn, alarmopvolging.', '', '7.4', ''),
      C('phy-4', 'Serverruimte heeft noodstroom (UPS), koeling en brandmelding, en die worden onderhouden en getest.', 'Onderhoudsrapporten en de laatste UPS-test.', '', '7.5, 7.11, 7.13', 'c'),
      C('phy-5', 'Datadragers worden veilig afgevoerd, met een vernietigingscertificaat.', 'Procedure en de laatste certificaten.', '3.5 (IG1)', '7.10, 7.14', ''),
      C('phy-6', 'Netwerkaansluitingen in openbare ruimtes zijn uitgeschakeld of vragen 802.1X.', 'Steekproef: laptop in een vrije wandcontactdoos in de wachtruimte.', '13.9 (IG3)', '7.12, 8.20', ''),
    ] },
    { id: 'edge', ring: 'in', name: 'Netwerkrand en firewall', short: 'Netwerkrand en firewall', desc: 'De grens met internet: wat komt erin, wat gaat eruit, en hoe is die grens beheerd.', controls: [
      C('edg-1', 'De firewall staat op default deny, inkomend en uitgaand; elke regel heeft een eigenaar en een reden.', 'Export van de regelset; tellen van any-any-regels en regels zonder omschrijving.', '4.2 (IG1), 13.4 (IG2)', '8.20, 8.21', 'e'),
      C('edg-2', 'Firewallregels worden minstens elk halfjaar gereviewd; ongebruikte regels worden verwijderd.', 'Verslag van de laatste review, hit counts per regel.', '4.2 (IG1), 12.3 (IG2)', '8.20, 8.32', 'f'),
      C('edg-3', 'Beheerinterfaces (firewall, VPN, hypervisor, iLO/iDRAC) zijn niet bereikbaar vanaf internet.', 'Externe scan van alle publieke adressen op beheerpoorten.', '4.6 (IG1), 12.3 (IG2)', '8.20, 8.22', 'e'),
      C('edg-4', 'Het externe aanvalsoppervlak is gescand: alleen bedoelde diensten staan open.', 'Externe poortscan vergeleken met de lijst van gepubliceerde diensten.', '7.6 (IG2), 12.2 (IG2)', '8.8, 8.20', 'e'),
      C('edg-5', 'Toegang op afstand alleen via VPN met MFA; geen RDP, SMB of SSH direct op internet.', 'VPN-configuratie (MFA verplicht), externe scan op 3389, 445 en 22.', '6.4 (IG1), 12.7 (IG2)', '8.5, 8.20', 'j'),
      C('edg-6', 'IDS/IPS of threat prevention is actief aan de rand, met actuele signatures.', 'Licentie en datum van de laatste signature-update; testalarm.', '13.3 (IG2), 13.8 (IG3)', '8.16, 8.20', ''),
      C('edg-7', 'Firmware van firewall en VPN zit binnen de patchtermijn (kritieke CVE\'s binnen 7 dagen).', 'Versie op het apparaat vergeleken met de advisories van de leverancier.', '12.1 (IG1), 7.4 (IG1)', '8.8', 'e'),
    ] },
    { id: 'seg', ring: 'in', name: 'Netwerksegmentatie en interne netwerken', short: 'Netwerksegmentatie', desc: 'Hoe ver een aanvaller komt nadat hij binnen is: zones, filters tussen zones en interne protocollen.', controls: [
      C('seg-1', 'Het netwerk is opgedeeld in zones (VLAN\'s): servers, werkplekken, beheer, gast, OT/medisch en IoT.', 'Netwerkontwerp en switchconfiguratie; vanuit elk segment een scan.', '12.2 (IG2)', '8.22', 'e'),
      C('seg-2', 'Gastnetwerk en OT/IoT kunnen niet bij servers en werkplekken.', 'Vanuit het gast- en OT-segment geprobeerd servers te bereiken (scan meegeleverd).', '12.2 (IG2), 13.4 (IG2)', '8.22', 'e'),
      C('seg-3', 'Verkeer tussen zones (oost-west) wordt gefilterd op poortniveau; werkplekken kunnen elkaar niet bereiken.', 'Regels tussen zones; vanaf een werkplek een andere werkplek op 445 en 3389 geprobeerd.', '13.4 (IG2), 4.5 (IG1)', '8.22', 'e'),
      C('seg-4', 'Beheer gebeurt alleen vanuit een aparte beheerzone, via beheerwerkplekken of een jumphost.', 'Firewallregels naar beheerpoorten; inlogbronnen van beheeraccounts.', '12.8 (IG3)', '8.2, 8.22', 'i'),
      C('seg-5', 'Onveilige protocollen staan uit: LLMNR, NBT-NS en SMBv1; SMB-signing is verplicht.', 'GPO-instellingen en een passieve luistertest (Responder in analysemodus).', '4.8 (IG2), 12.6 (IG2)', '8.9, 8.20', 'e'),
      C('seg-6', 'Er is een actuele netwerktekening met zones en verbindingen.', 'Tekening met datum, vergeleken met wat de scan liet zien.', '12.4 (IG2)', '8.20', 'i'),
      C('seg-7', 'Wifi: WPA2/WPA3-Enterprise voor het bedrijfsnetwerk, gastwifi gescheiden.', 'Configuratie van de controller en een meting ter plaatse.', '12.6 (IG2)', '8.20', 'h'),
    ] },
    { id: 'end', ring: 'in', name: 'Endpoints en servers', short: 'Endpoints en servers', desc: 'De machines zelf: detectie, updates, hardening, beheerrechten en versleuteling.', controls: [
      C('end-1', 'EDR draait op alle werkplekken en servers en wordt centraal beheerd; dekking minstens 98% van de inventaris.', 'Export uit de EDR-console vergeleken met de inventaris.', '10.1 (IG1), 10.6 (IG2), 10.7 (IG2)', '8.7', 'e'),
      C('end-2', 'Beveiligingsupdates binnen termijn (kritiek 14 dagen, overig 30 dagen); geen systemen die niet meer worden ondersteund.', 'Patchrapport en lijst van besturingssystemen met versie.', '7.3 (IG1), 7.4 (IG1), 2.2 (IG1)', '8.8', 'e'),
      C('end-3', 'Systemen zijn gehard volgens een baseline (CIS Benchmark of eigen), en afwijkingen worden gemeten.', 'Baseline-document en een meting (bijv. Secure Score of CIS-CAT).', '4.1 (IG1)', '8.9', 'e'),
      C('end-4', 'Gebruikers hebben geen lokale beheerrechten; elk lokaal beheerwachtwoord is uniek (Windows LAPS).', 'Lid van lokale Administrators op een steekproef; LAPS-dekking.', '5.4 (IG1), 5.2 (IG1)', '8.2', 'i'),
      C('end-5', 'Laptops en verwijderbare media zijn versleuteld (BitLocker of FileVault).', 'Rapport uit het beheer (MDM/Intune) met versleutelingsstatus.', '3.6 (IG1), 3.9 (IG2)', '8.1, 8.24', 'h'),
      C('end-6', 'De host-firewall staat aan op werkplekken en servers.', 'GPO of MDM-instelling, steekproef.', '4.4 (IG1), 4.5 (IG1)', '8.20', ''),
      C('end-7', 'Alleen toegestane software draait (allowlisting of beheerde catalogus); macro\'s uit internetbestanden zijn geblokkeerd.', 'Beleid in de beheeromgeving; proef met een onbekend programma.', '2.5 (IG2), 2.7 (IG3)', '8.19', 'e'),
    ] },
    { id: 'iam', ring: 'x', name: 'Identiteit en toegang', short: 'Identiteit en toegang', desc: 'Wie er mag inloggen, met welke rechten, en hoe goed dat is beschermd.', controls: [
      C('iam-1', 'MFA voor alle gebruikers op e-mail, VPN en alle applicaties die vanaf internet bereikbaar zijn.', 'Conditional access of IdP-beleid; rapport van gebruikers zonder MFA.', '6.3 (IG1), 6.4 (IG1)', '8.5', 'j'),
      C('iam-2', 'Beheerders gebruiken phishingbestendige MFA (FIDO2, passkeys of certificaat).', 'Methodes per beheeraccount in de IdP.', '6.5 (IG1)', '8.2, 8.5', 'j'),
      C('iam-3', 'Beheer gebeurt met aparte beheeraccounts en tiering; domeinbeheer via PAM of just-in-time.', 'Leden van Domain Admins en andere bevoorrechte groepen; inlogbronnen.', '5.4 (IG1), 6.8 (IG3)', '8.2, 8.18', 'i'),
      C('iam-4', 'Joiners-movers-leavers: account dicht binnen 1 werkdag na uitdienst; accounts die 45 dagen niet zijn gebruikt staan uit.', 'Lijst van uitdiensttredingen naast de accountstatus; rapport van slapende accounts.', '5.3 (IG1), 6.1 (IG1), 6.2 (IG1)', '5.16, 5.18, 6.5', 'i'),
      C('iam-5', 'Wachtwoordbeleid: minimaal 14 tekens, controle op gelekte wachtwoorden.', 'Domeinbeleid en eventuele fine-grained policies; audit op gelekte hashes.', '5.2 (IG1)', '5.17', 'i'),
      C('iam-6', 'Serviceaccounts zijn bekend, met eigenaar, minimale rechten en een lang willekeurig wachtwoord (bij voorkeur gMSA).', 'Lijst van accounts met SPN; kerberoast-test met een wachtwoordlijst.', '5.5 (IG2)', '5.16, 8.2', 'i'),
      C('iam-7', 'Rechten worden periodiek herbeoordeeld: minstens jaarlijks, beheerrechten elk kwartaal.', 'Verslag van de laatste herbeoordeling met wijzigingen.', '5.1 (IG1), 6.8 (IG3)', '5.18', 'i'),
      C('iam-8', 'Standaardaccounts en standaardwachtwoorden zijn gewijzigd of uitgeschakeld.', 'Test op standaardwachtwoorden bij apparaten en applicaties in scope.', '4.7 (IG1)', '5.17', 'i'),
    ] },
    { id: 'app', ring: 'in', name: 'Applicaties en API\'s', short: 'Applicaties en API\'s', desc: 'De software die de organisatie zelf bouwt of publiceert: ontwikkeling, tests, bescherming en afhankelijkheden.', controls: [
      C('app-1', 'Er is een veilig ontwikkelproces: beveiligingseisen, code review en gescheiden ontwikkel-, test- en productieomgevingen.', 'Procesbeschrijving, pull requests met review, omgevingsoverzicht.', '16.1 (IG2), 16.8 (IG2)', '8.25, 8.31', 'e'),
      C('app-2', 'Applicaties die vanaf internet bereikbaar zijn worden minstens jaarlijks en na grote wijzigingen getest; bevindingen worden opgelost.', 'Laatste pentestrapport en de status van de bevindingen.', '16.13 (IG3), 18.2 (IG2)', '8.29', 'e'),
      C('app-3', 'Publieke webapplicaties staan achter een WAF of vergelijkbare filtering.', 'Configuratie en een eenvoudige proef met een bekend aanvalspatroon.', '13.10 (IG3)', '8.20, 8.26', ''),
      C('app-4', 'Geen geheimen in code of configuratie: secrets staan in een kluis, de pipeline scant op geheimen.', 'Secret scan van de repositories en de pipelineconfiguratie.', '16.1 (IG2)', '8.24, 8.28', 'e'),
      C('app-5', 'Afhankelijkheden zijn bekend (SBOM) en worden automatisch gecontroleerd op bekende kwetsbaarheden.', 'SBOM of dependency-rapport, en hoe oud de openstaande meldingen zijn.', '16.4 (IG2), 16.5 (IG2)', '8.8, 8.28', 'e'),
      C('app-6', 'Overal TLS 1.2 of hoger, met security headers (HSTS, CSP) en veilige cookies.', 'TLS-scan en headercontrole van alle publieke hosts.', '3.10 (IG2)', '8.24, 8.26', 'h'),
      C('app-7', 'API\'s controleren autorisatie per object (geen IDOR), hebben rate limiting en een overzicht van endpoints.', 'Test met twee accounts op elkaars objecten; API-specificatie.', '16.10 (IG2)', '8.26, 8.27', 'e'),
    ] },
    { id: 'data', ring: 'in', name: 'Data en back-up', short: 'Data en back-up', desc: 'De kern: weten welke gegevens er zijn, wie erbij kan, en of je ze terugkrijgt na een aanval.', controls: [
      C('dat-1', 'Gegevens zijn geclassificeerd; bekend is waar persoonsgegevens en bijzondere gegevens staan.', 'Classificatieschema en dataregister (verwerkingsregister AVG).', '3.2 (IG1), 3.7 (IG2)', '5.12, 5.34', 'i'),
      C('dat-2', 'Toegang tot gevoelige gegevens gaat op basis van need-to-know en wordt gecontroleerd.', 'Rechten op de gevoelige shares en applicaties; steekproef.', '3.3 (IG1)', '8.3', 'i'),
      C('dat-3', 'Gevoelige gegevens zijn versleuteld opgeslagen (databases, back-ups), met sleutelbeheer.', 'Configuratie van database en back-upsoftware; waar de sleutels staan.', '3.11 (IG2)', '8.24', 'h'),
      C('dat-4', 'Back-up volgens 3-2-1-1-0: drie kopieën, twee media, één extern, één offline of onveranderbaar, nul fouten bij controle.', 'Back-upschema en de controlerapporten van de laatste maand.', '11.2 (IG1), 11.4 (IG1)', '8.13', 'c'),
      C('dat-5', 'Back-ups zijn onveranderbaar (immutable) of offline, met aparte inloggegevens buiten het domein.', 'Instelling van de back-upopslag; poging tot verwijderen met een domeinbeheeraccount.', '11.3 (IG1), 11.4 (IG1)', '8.13', 'c'),
      C('dat-6', 'Herstel wordt minstens elk kwartaal getest, met de gemeten hersteltijd naast RTO en RPO.', 'Verslag van de laatste hersteltest.', '11.5 (IG2)', '8.13, 5.30', 'c'),
      C('dat-7', 'Bewaartermijnen zijn vastgelegd en gegevens worden na afloop verwijderd.', 'Bewaarbeleid en een steekproef van oude gegevens.', '3.4 (IG1)', '8.10', ''),
    ] },
    { id: 'cloud', ring: 'x', name: 'Cloud en SaaS', short: 'Cloud en SaaS', desc: 'Microsoft 365, Azure, AWS en de SaaS-diensten: configuratie, toegang en logging.', controls: [
      C('cld-1', 'Er is een overzicht van alle cloud- en SaaS-diensten met eigenaar, ook de diensten die afdelingen zelf afnemen.', 'Lijst naast facturen en aanmeldingen via de IdP.', '15.1 (IG1), 2.1 (IG1)', '5.23', 'd'),
      C('cld-2', 'De configuratie is getoetst tegen een baseline (bijv. Microsoft Secure Score of de CIS Benchmark).', 'Score en de openstaande aanbevelingen met eigenaar.', '4.1 (IG1)', '5.23, 8.9', 'e'),
      C('cld-3', 'Er is geen publiek toegankelijke opslag (buckets, blobs, gedeelde links) zonder reden.', 'Rapport van publieke opslag en anonieme deellinks.', '3.3 (IG1)', '5.23, 8.3', 'i'),
      C('cld-4', 'Audit- en aanmeldlogs van het cloudplatform staan aan, worden bewaard en gaan naar de SIEM.', 'Instelling van audit logging en bewaartermijn; voorbeeld in de SIEM.', '8.2 (IG1), 8.12 (IG3)', '8.15', 'b'),
      C('cld-5', 'Gebruikers kunnen apps niet zelf toestemming geven (OAuth consent); toestemmingen worden beoordeeld.', 'Tenantinstelling en lijst van apps met toestemmingen.', '', '5.23, 8.2', 'i'),
      C('cld-6', 'Aanmelden alleen vanaf beheerde apparaten of vertrouwde locaties; legacy-authenticatie is geblokkeerd.', 'Conditional access-beleid en aanmeldlogs.', '6.3 (IG1), 6.7 (IG2)', '8.5', 'j'),
    ] },
    { id: 'mail', ring: 'x', name: 'E-mail en DNS', short: 'E-mail en DNS', desc: 'Je naam op internet: of anderen namens jou kunnen mailen, en of je DNS te vertrouwen is.', controls: [
      C('mal-1', 'SPF is ingesteld met -all of ~all: één record, binnen 10 DNS-lookups.', 'DNS-opvraging van het TXT-record.', '9.5 (IG2)', '5.14, 8.21', ''),
      C('mal-2', 'DKIM-ondertekening staat aan voor alle verzendende diensten, sleutel minstens 2048 bit.', 'DNS-opvraging van de selectors en de headers van een testmail.', '9.5 (IG2)', '5.14, 8.24', 'h'),
      C('mal-3', 'DMARC staat op p=quarantine of p=reject, met rapportage (rua) die iemand leest.', 'DNS-opvraging en de laatste geaggregeerde rapporten.', '9.5 (IG2)', '5.14', ''),
      C('mal-4', 'Een mailfilter houdt phishing en malware tegen, met sandboxing van bijlagen; gevaarlijke bijlagetypen worden geblokkeerd.', 'Filterbeleid en een test met een onschuldig testbestand (EICAR).', '9.6 (IG2), 9.7 (IG3)', '8.7', 'g'),
      C('mal-5', 'DNSSEC staat aan op eigen domeinen; het registrar-account heeft MFA en een registrar lock.', 'DNSSEC-validatie en de instellingen bij de registrar.', '', '8.20, 8.21', ''),
      C('mal-6', 'Uitgaand DNS wordt gefilterd: bekende kwaadaardige domeinen zijn geblokkeerd.', 'Configuratie van de resolver en een test met een testdomein.', '9.2 (IG1)', '8.23', ''),
      C('mal-7', 'Geen open relay, en zoneoverdracht (AXFR) is niet mogelijk vanaf internet.', 'Relaytest en een AXFR-poging van buitenaf.', '4.2 (IG1)', '8.20', ''),
    ] },
    { id: 'mon', ring: 'x', name: 'Monitoring, detectie en respons', short: 'Detectie en respons', desc: 'Zien dat er iets gebeurt, en weten wat je dan doet.', controls: [
      C('mon-1', 'Beveiligingsrelevante logs (AD, firewall, EDR, VPN, cloud) worden centraal verzameld en minstens 90 dagen bewaard.', 'Bronnenlijst van de SIEM en de bewaartermijn.', '8.2 (IG1), 8.9 (IG2), 8.10 (IG2)', '8.15', 'b'),
      C('mon-2', 'Een SIEM of SOC volgt alarmen 24/7 op, met afgesproken reactietijden.', 'Contract of dienstbeschrijving; reactietijd op een testalarm.', '13.1 (IG2)', '8.16', 'b'),
      C('mon-3', 'Er zijn detectieregels voor de belangrijkste aanvalstechnieken, gekoppeld aan MITRE ATT&CK en getest.', 'Lijst van use cases met de laatste testdatum.', '8.11 (IG2), 13.11 (IG3)', '8.16', 'b'),
      C('mon-4', 'Alle systemen synchroniseren hun tijd met een vertrouwde bron.', 'NTP-configuratie en een steekproef van tijdstempels.', '8.4 (IG2)', '8.17', ''),
      C('mon-5', 'Er is een incidentresponsplan met rollen, contactgegevens en meldplichten (AP binnen 72 uur, NIS2 vroege waarschuwing binnen 24 uur).', 'Het plan met versie en datum.', '17.1 (IG1), 17.2 (IG1), 17.4 (IG2)', '5.24, 5.26', 'b'),
      C('mon-6', 'Het incidentresponsplan is in de afgelopen 12 maanden geoefend (tabletop of technisch), met verbeterpunten.', 'Verslag van de oefening en de opvolging.', '17.7 (IG2), 17.8 (IG2)', '5.27', 'b, c'),
      C('mon-7', 'Detectie werkt aantoonbaar: de testactiviteiten van deze opdracht zijn opgemerkt en gemeld.', 'Tijdlijn van de test naast de meldingen van SOC of SIEM.', '18.4 (IG3)', '8.16', 'f'),
    ] },
  ];
  const LMAP = {}; LAYERS.forEach((L, i) => { L.no = i + 1; LMAP[L.id] = L; });
  const CTRL = {}; LAYERS.forEach((L) => L.controls.forEach((c) => { CTRL[c.id] = Object.assign({ layer: L.id }, c); }));

  // Status van een maatregel. 'nt' (niet getoetst) is de standaard en telt nooit als goed.
  const STATUS = [['nt', 'Niet getoetst'], ['ja', 'Voldoet'], ['deels', 'Deels'], ['nee', 'Voldoet niet'], ['nvt', 'N.v.t.']];
  const STATUS_LABEL = Object.fromEntries(STATUS);
  const TESTED = { ja: 1, deels: 1, nee: 1 };
  // Laagstatus. Het stoplicht krijgt hier geen oranje en groen: violet = aangetoond op orde,
  // inkt = aandacht, vermiljoen = tekort, gestippeld = niet getoetst (ADR-0001).
  const LST = {
    green: { w: 'Op orde', long: 'Op orde (aangetoond)', light: 'groen' },
    amber: { w: 'Aandacht', long: 'Aandacht nodig', light: 'oranje' },
    red: { w: 'Tekort', long: 'Tekort', light: 'rood' },
    grey: { w: 'Niet getoetst', long: 'Niet getoetst', light: 'grijs' },
    na: { w: 'N.v.t.', long: 'Niet van toepassing', light: 'grijs' },
  };
  const VSTAT = ['Open', 'Opgelost', 'Geaccepteerd risico'];
  const findingOpen = (f) => !/^(Opgelost|Geaccepteerd risico)$/.test(f.status || 'Open');

  // =====================================================================
  //  Opslag: alleen bekende velden, begrensd
  // =====================================================================
  function cleanCtrl(c) {
    c = c && typeof c === 'object' ? c : {};
    const st = STATUS_LABEL[c.status] ? c.status : 'nt';
    return { status: st, evidence: clip(c.evidence, MAX.evidence), date: isDate(c.date) ? c.date : '', by: clip(c.by, MAX.by), note: clip(c.note, MAX.note) };
  }
  function cleanVuln(v) {
    v = v && typeof v === 'object' ? v : {};
    const cv = parseFloat(v.cvss);
    return { id: clip(v.id || uid(), 40), host: clip(v.host, MAX.host), name: clip(v.name, MAX.name), cve: clip(v.cve, MAX.cve), cvss: isFinite(cv) ? Math.max(0, Math.min(10, Math.round(cv * 10) / 10)) : 0, port: clip(v.port, MAX.port), plugin: clip(v.plugin, MAX.plugin),
      layer: LMAP[v.layer] ? v.layer : '', status: VSTAT.includes(v.status) ? v.status : 'Open', date: isDate(v.date) ? v.date : '', first: isDate(v.first) ? v.first : '', src: clip(v.src, MAX.src), note: clip(v.note, MAX.note) };
  }
  function cleanSnap(s) {
    s = s && typeof s === 'object' ? s : {};
    const num = (x) => (isFinite(+x) ? Math.max(0, Math.min(100, Math.round(+x))) : 0);
    const layers = {}; Object.keys(s.layers || {}).forEach((k) => { if (LMAP[k]) { const x = s.layers[k] || {}; layers[k] = { st: LST[x.st] ? x.st : 'grey', comp: num(x.comp), cov: num(x.cov) }; } });
    const open = {}; SEVS.forEach((k) => { open[k] = Math.max(0, Math.min(99999, Math.round(+(s.open || {})[k] || 0))); });
    return { date: isDate(s.date) ? s.date : today(), comp: num(s.comp), cov: num(s.cov), green: Math.max(0, Math.min(99, Math.round(+s.green || 0))), layers, open };
  }
  /** Haalt e.posture op en maakt het schoon. Onbekende velden vallen weg. */
  function P(e) {
    const p = e.posture && typeof e.posture === 'object' ? e.posture : {};
    const controls = {};
    Object.keys(p.controls || {}).slice(0, 500).forEach((k) => { if (/^[a-z0-9-]{1,20}$/.test(k)) controls[k] = cleanCtrl(p.controls[k]); });
    const sc = p.scope && typeof p.scope === 'object' ? p.scope : {};
    e.posture = {
      controls,
      vulns: (Array.isArray(p.vulns) ? p.vulns : []).slice(0, MAX.vulns).map(cleanVuln),
      scope: { from: isDate(sc.from) ? sc.from : (isDate(e.from) ? e.from : ''), to: isDate(sc.to) ? sc.to : (isDate(e.to) ? e.to : ''), incl: clip(sc.incl, MAX.scopeText), excl: clip(sc.excl, MAX.scopeText), basis: clip(sc.basis == null ? 'CIS Controls v8 (IG2) en ISO/IEC 27001:2022 Annex A' : sc.basis, MAX.basis) },
      history: (Array.isArray(p.history) ? p.history : []).slice(-MAX.history).map(cleanSnap),
    };
    return e.posture;
  }
  const ctrlOf = (p, id) => p.controls[id] || cleanCtrl(null);
  function setCtrl(p, id, patch) {
    const c = cleanCtrl(Object.assign({}, ctrlOf(p, id), patch));
    if (c.status === 'nt' && !c.evidence && !c.date && !c.by && !c.note) delete p.controls[id]; else p.controls[id] = c;
    return c;
  }

  // =====================================================================
  //  Laag voorstellen op basis van trefwoorden
  // =====================================================================
  const KW = [
    ['edge', /fortinet|fortigate|fortios|pan-os|palo alto|sophos|watchguard|sonicwall|checkpoint|firewall|ssl[- ]?vpn|\bvpn\b|ipsec|\bike\b|citrix|netscaler|pulse secure|ivanti connect|beheerinterface|management interface|exposed (rdp|ssh|smb)|\btelnet\b|\bsnmp\b/i],
    ['seg', /\bvlan|segment|llmnr|nbt-ns|netbios|mdns|smb signing|signing not required|responder|lateral|oost-west|east-west|\bwpa2?\b|wifi|wireless|802\.1x|\barp\b/i],
    ['iam', /kerberoast|as-rep|asrep|kerberos|\bntlm|active directory|\bldap|password|wachtwoord|\bmfa\b|multi-factor|default (credential|account)|standaardwachtwoord|brute|lockout|account|\blaps\b|domain admin|ad cs|\besc\d|privileged|login|aanmeld/i],
    ['app', /sql|xss|cross-site|csrf|idor|injection|injectie|\bapi\b|web ?app|http|cookie|header|\bcsp\b|cors|ssrf|deserial|tomcat|apache|nginx|\biis\b|php|wordpress|drupal|joomla|\bjwt\b|session|upload|traversal|log4j|struts|spring|certificate|certificaat|\btls\b|\bssl\b|cipher|portaal|portal/i],
    ['data', /back-?up|veeam|restore|versleutel|encrypt|database|mysql|mssql|sql server|postgres|mongodb|redis|elasticsearch|\bnfs\b|share|\bnas\b|bewaar/i],
    ['cloud', /\baws\b|azure|\bs3\b|bucket|blob|\bgcp\b|m365|office ?365|entra|tenant|sharepoint|onedrive|saas|oauth consent|conditional access/i],
    ['mail', /\bspf\b|dmarc|dkim|dnssec|\bmx\b|smtp|open relay|zone transfer|axfr|\bdns\b|e-?mail|phishing filter/i],
    ['mon', /\blogging\b|\bsiem\b|\bsoc\b|audit ?log|monitoring|alerting|detectieregel|use case|incidentrespons/i],
    ['people', /phishing(?! filter)|social engineering|bewustzijn|awareness|training|vishing/i],
    ['phys', /\busb\b|badge|toegangspas|camera|\bdeur|fysiek|physical|serverruimte|tailgat/i],
    ['end', /windows|ubuntu|debian|red hat|centos|linux|macos|patch|update|\bkb\d+|\bms\d\d-|unsupported|end of life|\beol\b|outdated|openssh|openssl|kernel|smbv1|antivirus|\bedr\b|bitlocker|local admin|privilege escalation|rechtenverhoging|printnightmare|eternalblue/i],
    ['gov', /beleid|policy|procedure|inventaris|risicoanalyse/i],
  ];
  const HOST_KW = [['edge', /(^|[.-])(fw|vpn|gw|edge|firewall)\d*[.-]/i], ['mail', /(^|[.-])(mail|mx|smtp|ns)\d*[.-]/i], ['iam', /(^|[.-])(dc|ad|adfs|idp)\d*[.-]/i], ['data', /(^|[.-])(backup|bkp|nas|db|sql)\d*[.-]/i], ['app', /(^|[.-])(www|web|app|portaal|portal|api)\d*[.-]/i]];
  /** Stelt een laag voor op basis van titel en host. Standaard: endpoints en servers. */
  function suggestLayer(title, host) {
    const t = String(title || ''), h = String(host || '');
    const score = {};
    KW.forEach(([id, re], i) => { if (re.test(t)) score[id] = (score[id] || 0) + 2 + (KW.length - i) * 0.01; });
    HOST_KW.forEach(([id, re]) => { if (re.test(h + '.')) score[id] = (score[id] || 0) + 1; });
    const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
    return best ? best[0] : 'end';
  }

  // =====================================================================
  //  Kwetsbaarheden per laag en de scores
  // =====================================================================
  function vulnList(e, p, findings) {
    const out = [];
    (findings || e.findings || []).forEach((f) => {
      const cv = +f.cvss || 0;
      out.push({ kind: 'bevinding', ref: f, title: f.title || 'Bevinding zonder titel', host: f.host || '', cvss: cv, sev: SEV(cv), status: f.status || 'Open', open: findingOpen(f), layer: LMAP[f.layer] ? f.layer : suggestLayer(f.title, f.host), suggested: !LMAP[f.layer], cve: '' });
    });
    p.vulns.forEach((v) => out.push({ kind: 'scan', ref: v, title: v.name || 'Zonder naam', host: v.host, cvss: v.cvss, sev: SEV(v.cvss), status: v.status, open: v.status === 'Open', layer: LMAP[v.layer] ? v.layer : suggestLayer(v.name, v.host), suggested: !LMAP[v.layer], cve: v.cve, port: v.port, date: v.date }));
    return out.sort((a, b) => (b.open - a.open) || (b.cvss - a.cvss));
  }
  const hasProof = (c) => c.status === 'ja' && String(c.evidence || '').trim().length >= 5 && isDate(c.date);
  /** Berekent per laag dekking, naleving, open kwetsbaarheden en de laagstatus. */
  function scoreAll(e, p, findings) {
    p = p || P(e);
    const vulns = vulnList(e, p, findings);
    const layers = LAYERS.map((L) => {
      let applicable = 0, tested = 0, pts = 0, ja = 0, deels = 0, nee = 0, unproven = 0, nt = 0, last = '';
      L.controls.forEach((c) => {
        const x = ctrlOf(p, c.id);
        if (x.status === 'nvt') return;
        applicable++;
        if (!TESTED[x.status]) { nt++; return; }
        tested++;
        if (x.date && x.date > last) last = x.date;
        if (x.status === 'ja') { if (hasProof(x)) { ja++; pts += 1; } else { unproven++; pts += 0.5; } } else if (x.status === 'deels') { deels++; pts += 0.5; } else nee++;
      });
      const vs = vulns.filter((v) => v.layer === L.id);
      const open = {}; SEVS.forEach((s) => { open[s] = 0; }); vs.filter((v) => v.open).forEach((v) => { open[v.sev]++; });
      const cov = applicable ? tested / applicable : 0, comp = tested ? pts / tested : 0;
      let st;
      if (!applicable) st = 'na';
      else if (!tested) st = 'grey';
      else if (open.Kritiek > 0 || comp < 0.5) st = 'red';
      else if (ja === applicable && !open.Hoog) st = 'green';
      else st = 'amber';
      const why = [];
      if (st === 'grey') why.push('nog niets getoetst');
      if (open.Kritiek) why.push(open.Kritiek + ' open kritieke kwetsbaarhe' + (open.Kritiek > 1 ? 'den' : 'id'));
      if (open.Hoog) why.push(open.Hoog + ' open hoog');
      if (nee) why.push(nee + ' voldoet niet');
      if (deels) why.push(deels + ' deels');
      if (unproven) why.push(unproven + ' zonder bewijs');
      if (tested && tested < applicable) why.push((applicable - tested) + ' niet getoetst');
      return { L, applicable, tested, pts, ja, deels, nee, unproven, nt, cov, comp, open, vulns: vs, st, why, last };
    });
    const sum = (k) => layers.reduce((n, x) => n + x[k], 0);
    const T = { applicable: sum('applicable'), tested: sum('tested'), pts: sum('pts'), ja: sum('ja'), deels: sum('deels'), nee: sum('nee'), unproven: sum('unproven') };
    T.cov = T.applicable ? T.tested / T.applicable : 0; T.comp = T.tested ? T.pts / T.tested : 0;
    T.count = {}; Object.keys(LST).forEach((k) => { T.count[k] = layers.filter((x) => x.st === k).length; });
    T.open = {}; SEVS.forEach((s) => { T.open[s] = 0; }); layers.forEach((x) => SEVS.forEach((s) => { T.open[s] += x.open[s]; }));
    T.openList = vulns.filter((v) => v.open);
    T.last = layers.reduce((m, x) => (x.last > m ? x.last : m), '');
    T.first = layers.reduce((m, x) => { let f = m; L_FIRST(p, x.L).forEach((d) => { if (!f || d < f) f = d; }); return f; }, '');
    T.verdict = !T.tested ? 'Nog niet getoetst' : T.count.red ? 'Tekorten gevonden' : (T.count.green === layers.length - T.count.na ? 'Op orde aangetoond' : 'Deels aangetoond');
    T.verdictSt = !T.tested ? 'grey' : T.count.red ? 'red' : T.verdict === 'Op orde aangetoond' ? 'green' : 'amber';
    return { layers, T, vulns };
  }
  function L_FIRST(p, L) { return L.controls.map((c) => ctrlOf(p, c.id)).filter((x) => TESTED[x.status] && isDate(x.date)).map((x) => x.date); }
  function snapshotOf(e, p, date, findings) {
    const S = scoreAll(e, p, findings);
    const layers = {}; S.layers.forEach((x) => { layers[x.L.id] = { st: x.st, comp: Math.round(x.comp * 100), cov: Math.round(x.cov * 100) }; });
    return cleanSnap({ date: date || today(), comp: Math.round(S.T.comp * 100), cov: Math.round(S.T.cov * 100), green: S.T.count.green, layers, open: S.T.open });
  }
  /** Waarschuwingen bij een maatregel: wat ontbreekt om het aan te tonen. */
  function ctrlWarnings(x) {
    const w = [];
    if (x.status === 'ja' && !hasProof(x)) w.push('Voldoet zonder ' + (!String(x.evidence || '').trim() ? 'bewijs' : String(x.evidence).trim().length < 5 ? 'voldoende bewijs' : '') + (!String(x.evidence || '').trim() && !isDate(x.date) ? ' en ' : '') + (!isDate(x.date) ? 'datum' : '') + '. Telt in de klantversie als "Voldoet (bewijs ontbreekt)" en maar voor de helft mee.');
    else if (TESTED[x.status] && !isDate(x.date)) w.push('Geen datum van toetsing.');
    if (TESTED[x.status] && isDate(x.date) && x.date > today()) w.push('De datum ligt in de toekomst.');
    if (TESTED[x.status] && isDate(x.date) && (new Date(today()) - new Date(x.date)) / 864e5 > 365) w.push('Het bewijs is ouder dan een jaar: toets opnieuw.');
    if (x.status === 'nvt' && !String(x.note || '').trim()) w.push('Leg in de opmerking vast waarom dit niet van toepassing is.');
    return w;
  }
  const refsOf = (c) => [c.cis ? 'CIS ' + c.cis : '', 'ISO 27001 ' + (/^§/.test(c.iso) ? c.iso : 'A.' + c.iso.replace(/, /g, ', A.')), c.nis2 ? 'NIS2 21(2)(' + c.nis2 + ')' : ''].filter(Boolean).join(' · ');
  const statusText = (x) => (x.status === 'ja' && !hasProof(x) ? 'Voldoet (bewijs ontbreekt)' : STATUS_LABEL[x.status]);

  // =====================================================================
  //  Geheimen maskeren in alles wat naar de klant gaat
  // =====================================================================
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function maskSecrets(text) {
    let s = String(text == null ? '' : text);
    if (!s) return s;
    s = s.replace(/-----BEGIN ([A-Z ]*PRIVATE KEY(?: BLOCK)?)-----[\s\S]*?(-----END [A-Z ]*PRIVATE KEY(?: BLOCK)?-----|$)/g, '-----BEGIN $1----- (sleutelinhoud weggelakt)');
    s = s.replace(/\b([a-z][a-z0-9+.-]{1,15}:\/\/[^\s:@/'"]+:)([^\s@/'"]+)@/gi, '$1****@');
    s = s.replace(/((?:password|passwd|passwoord|wachtwoord|pwd|secret|api[_-]?key|apikey|access[_-]?key|client[_-]?secret|auth[_-]?token|token|private[_-]?key)[A-Za-z0-9_.-]*["']?\s*(?::=|=>|[:=])\s*["'`]?)([^\s"'`,;]{4,})/gi, (m, a, v) => (/^\*+$/.test(v) ? m : a + '****'));
    const SS = CS.hackerData && CS.hackerData.secretScan;
    if (!SS || !SS.scan) return s;
    const lines = s.split('\n');
    const real = (line) => { try { return SS.scan(line, { threshold: 4.5 }).filter((h) => !h.doc); } catch (err) { return []; } };
    return lines.map((line) => {
      let hits = real(line); if (!hits.length) return line;
      hits.forEach((h) => { const pre = String(h.masked || '').replace(/\*{4}[\s\S]*$/, ''); if (pre.length >= 2 && !/\s/.test(pre)) line = line.replace(new RegExp(reEsc(pre) + '[^\\s"\'`,;]*', 'g'), pre + '****'); });
      hits = real(line);
      return hits.length ? '[regel weggelakt: ' + hits[0].kind + ']' : line;
    }).join('\n');
  }

  // =====================================================================
  //  Import van scanresultaten (Nessus/Tenable en OpenVAS/Greenbone CSV)
  // =====================================================================
  function parseCsv(text) {
    text = String(text || '').replace(/^\uFEFF/, '');
    if (text.length > MAX.csvChars) throw new Error('Het bestand is te groot (meer dan ' + Math.round(MAX.csvChars / 1e6) + ' MB tekst). Exporteer per host of per ernst.');
    const head = text.slice(0, text.indexOf('\n') < 0 ? text.length : text.indexOf('\n'));
    const cnt = (ch) => head.split(ch).length;
    const d = cnt('\t') > cnt(',') && cnt('\t') > cnt(';') ? '\t' : cnt(';') > cnt(',') ? ';' : ',';
    const rows = []; let row = [], f = '', q = false, i = 0;
    for (; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
      if (c === '"' && f === '') q = true;
      else if (c === d) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; if (rows.length > MAX.csvRows + 1) break; }
      else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return { rows: rows.filter((r) => r.some((x) => String(x).trim())), truncated: rows.length > MAX.csvRows + 1 };
  }
  const COLS = {
    host: ['host', 'ip', 'ip address', 'ip-adres', 'asset', 'target'],
    hostname: ['hostname', 'dns name', 'fqdn', 'netbios name'],
    name: ['name', 'nvt name', 'plugin name', 'vulnerability', 'vulnerability name', 'title', 'kwetsbaarheid'],
    cve: ['cve', 'cves'],
    cvss3: ['cvss v3.0 base score', 'cvss v3.1 base score', 'cvss v3 base score', 'cvssv3', 'cvss3', 'cvss v3'],
    cvss: ['cvss', 'cvss base score', 'cvss score', 'score', 'cvss v2.0 base score', 'cvss v2 base score'],
    risk: ['risk', 'severity', 'threat', 'risk factor', 'ernst'],
    port: ['port'], proto: ['protocol', 'port protocol'],
    plugin: ['plugin id', 'nvt oid', 'oid', 'plugin'],
  };
  const RISK = (r) => { r = String(r || '').trim().toLowerCase(); return /crit|kritiek/.test(r) ? 9.0 : /high|hoog/.test(r) ? 7.0 : /med|middel/.test(r) ? 5.0 : /low|laag/.test(r) ? 2.0 : 0; };
  /** Leest een CSV-export en geeft unieke kwetsbaarheden per host en naam. */
  function parseScanCsv(text, opts) {
    opts = opts || {};
    const { rows, truncated } = parseCsv(text);
    if (rows.length < 2) throw new Error('Geen regels gevonden. Plak de CSV met de kopregel erbij.');
    const hdr = rows[0].map((h) => String(h).trim().toLowerCase().replace(/^"|"$/g, ''));
    const ix = {}; Object.entries(COLS).forEach(([k, names]) => { ix[k] = -1; for (const n of names) { const j = hdr.indexOf(n); if (j >= 0) { ix[k] = j; break; } } });
    if (ix.name < 0 || (ix.host < 0 && ix.hostname < 0)) throw new Error('Kolommen niet herkend. Nodig: een naamkolom (Name, NVT Name, Plugin Name) en een hostkolom (Host, IP of Hostname). Gevonden: ' + hdr.slice(0, 12).join(', ').slice(0, 300));
    const format = hdr.includes('plugin id') ? 'Nessus/Tenable' : (hdr.includes('nvt name') || hdr.includes('nvt oid')) ? 'OpenVAS/Greenbone' : 'CSV';
    const get = (r, k) => (ix[k] >= 0 ? String(r[ix[k]] == null ? '' : r[ix[k]]).trim() : '');
    const map = new Map(); let skippedInfo = 0, skippedBad = 0;
    rows.slice(1, MAX.csvRows + 1).forEach((r) => {
      const host = clip(get(r, 'host') || get(r, 'hostname'), MAX.host), name = clip(get(r, 'name').replace(/\s+/g, ' '), MAX.name);
      if (!host || !name) { skippedBad++; return; }
      const v3 = parseFloat(get(r, 'cvss3').replace(',', '.')), v = parseFloat(get(r, 'cvss').replace(',', '.'));
      const risk = get(r, 'risk');
      let cvss = isFinite(v3) && v3 > 0 ? v3 : isFinite(v) && v > 0 ? v : RISK(risk);
      cvss = Math.max(0, Math.min(10, cvss));
      if (cvss === 0 && !opts.includeInfo) { skippedInfo++; return; }
      const port = get(r, 'port'), proto = get(r, 'proto');
      const portS = port && port !== '0' && port !== 'general' ? (proto && !/\//.test(port) && !/general/i.test(proto) ? port + '/' + proto.toLowerCase() : port) : '';
      const cves = get(r, 'cve').split(/[\s,;]+/).filter((x) => /^CVE-\d{4}-\d{3,7}$/i.test(x)).map((x) => x.toUpperCase());
      const key = host.toLowerCase() + '|' + name.toLowerCase();
      const cur = map.get(key);
      if (cur) {
        cur.cvss = Math.max(cur.cvss, cvss); cves.forEach((c) => cur.cves.add(c)); if (portS) cur.ports.add(portS);
      } else map.set(key, { host, name, cvss, cves: new Set(cves), ports: new Set(portS ? [portS] : []), plugin: clip(get(r, 'plugin'), MAX.plugin) });
    });
    const items = Array.from(map.values()).map((x) => ({ host: x.host, name: x.name, cvss: x.cvss, cve: clip(Array.from(x.cves).join(', '), MAX.cve), port: clip(Array.from(x.ports).join(', '), MAX.port), plugin: x.plugin }));
    return { format, rows: rows.length - 1, skippedInfo, skippedBad, truncated, items };
  }
  /** Voegt geïmporteerde items toe aan de opdracht, ontdubbeld per host en naam. */
  function mergeVulns(p, items, src) {
    const idx = new Map(p.vulns.map((v) => [v.host.toLowerCase() + '|' + v.name.toLowerCase(), v]));
    let added = 0, updated = 0, reopened = 0, dropped = 0;
    items.forEach((it) => {
      const key = it.host.toLowerCase() + '|' + it.name.toLowerCase();
      const cur = idx.get(key);
      if (cur) {
        updated++;
        cur.cvss = it.cvss;
        const cv = new Set((cur.cve ? cur.cve.split(/,\s*/) : []).concat(it.cve ? it.cve.split(/,\s*/) : [])); cur.cve = clip(Array.from(cv).filter(Boolean).join(', '), MAX.cve);
        const pt = new Set((cur.port ? cur.port.split(/,\s*/) : []).concat(it.port ? it.port.split(/,\s*/) : [])); cur.port = clip(Array.from(pt).filter(Boolean).join(', '), MAX.port);
        if (cur.status === 'Opgelost') { cur.status = 'Open'; cur.date = today(); cur.note = clip('Opnieuw gevonden bij de scan van ' + today() + '.', MAX.note); reopened++; }
        return;
      }
      if (p.vulns.length >= MAX.vulns) { dropped++; return; }
      const v = cleanVuln(Object.assign({}, it, { id: uid(), status: 'Open', date: today(), first: today(), src, layer: suggestLayer(it.name, it.host) }));
      p.vulns.push(v); idx.set(key, v); added++;
    });
    return { added, updated, reopened, dropped };
  }

  const DEMO_CSV = [
    '"Plugin ID","CVE","CVSS v2.0 Base Score","CVSS v3.0 Base Score","Risk","Host","Protocol","Port","Name","Synopsis"',
    '"177893","CVE-2023-27997","10.0","9.8","Critical","198.51.100.10","tcp","443","Fortinet FortiOS SSL-VPN Heap Buffer Overflow (FG-IR-23-097)","De SSL-VPN van de firewall is kwetsbaar voor uitvoeren van code zonder inloggen."',
    '"186365","CVE-2023-46589","5.0","7.5","High","192.0.2.20","tcp","8080","Apache Tomcat 9.0.0.M1 < 9.0.83 Multiple Vulnerabilities","De Tomcat-versie mist beveiligingsupdates."',
    '"57608","","5.0","5.3","Medium","192.0.2.30","tcp","445","SMB Signing not required","SMB-verkeer kan worden doorgestuurd (relay)."',
    '"57608","","5.0","5.3","Medium","192.0.2.30","tcp","139","SMB Signing not required","SMB-verkeer kan worden doorgestuurd (relay)."',
    '"57608","","5.0","5.3","Medium","192.0.2.31","tcp","445","SMB Signing not required","SMB-verkeer kan worden doorgestuurd (relay)."',
    '"51192","","6.4","6.5","Medium","192.0.2.20","tcp","8443","SSL Certificate Cannot Be Trusted","Het certificaat is niet ondertekend door een vertrouwde uitgever."',
    '"84729","","10.0","10.0","Critical","192.0.2.40","tcp","0","Microsoft Windows Server 2012 R2 Unsupported Version Detection","Het besturingssysteem krijgt geen beveiligingsupdates meer."',
    '"10114","CVE-1999-0524","2.1","","Low","192.0.2.40","icmp","0","ICMP Timestamp Request Remote Date Disclosure","De host geeft zijn systeemtijd prijs."',
    '"11219","","","","None","192.0.2.20","tcp","443","Nessus SYN scanner","Poort 443 staat open."',
    '"201194","CVE-2024-6387","","8.1","High","192.0.2.20","tcp","22","OpenSSH < 9.8 RCE (regreSSHion)","De OpenSSH-versie is kwetsbaar voor een race condition."',
    '"10595","","5.0","5.3","Medium","198.51.100.53","tcp","53","DNS Server Zone Transfer Information Disclosure (AXFR)","De DNS-server geeft de hele zone aan iedereen."',
  ].join('\n');

  // =====================================================================
  //  Visual: verdediging in de diepte (geneste schillen) en de lagen die er dwars doorheen lopen
  // =====================================================================
  function marker(x, y, st, s) {
    const g = svgEl('g', { class: 'mk-g' });
    g.append(svgEl('rect', { x, y, width: s, height: s, class: 'mk st-' + st }));
    if (st === 'amber') g.append(svgEl('path', { d: 'M' + x + ' ' + (y + s) + ' L' + (x + s) + ' ' + y + ' L' + (x + s) + ' ' + (y + s) + ' Z', class: 'half' }));
    return g;
  }
  function viz(S, opts) {
    opts = opts || {};
    const narrow = opts.narrow != null ? opts.narrow : (window.innerWidth || 1280) < 700;
    const W = narrow ? 360 : 640, dx = narrow ? 9 : 16, h = narrow ? 30 : 32, b = 7, fs = narrow ? 11 : 12.5, ms = 11;
    const onion = S.layers.filter((x) => x.L.ring === 'in'), cross = S.layers.filter((x) => x.L.ring === 'x');
    const top = 26, n = onion.length, coreH = h + 12, nestH = (n - 1) * (h + b) + coreH;
    const crossTop = top + nestH + 40, H = crossTop + cross.length * (h + 6) + 2;
    const label = S.layers.map((x) => x.L.name + ': ' + LST[x.st].long.toLowerCase() + (x.tested ? ', naleving ' + pct(x.comp) + ', ' + x.tested + ' van ' + x.applicable + ' getoetst' : '') + (x.open.Kritiek ? ', ' + x.open.Kritiek + ' open kritiek' : '')).join('; ');
    const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'hq-st-viz' + (opts.still ? '' : ' live'), role: 'img', 'aria-label': 'Verdediging in de diepte. ' + label + '.' });
    const tx = (x, y, t, cls, anchor) => { const n2 = svgEl('text', { x, y, class: cls, 'font-size': cls === 'hd' ? 10 : /^sw/.test(cls) ? Math.round(fs * 0.88 * 10) / 10 : fs, 'text-anchor': anchor || 'start' }); n2.textContent = t; return n2; };
    svg.append(tx(0, 12, 'Van buiten naar binnen', 'hd'));
    const band = (x, i, bx, by, bw, bh, cls) => {
      const g = svgEl('g', { class: 'lay', style: 'animation-delay:' + (i * 35) + 'ms', 'data-layer': x.L.id, 'data-st': x.st });
      const t = svgEl('title'); t.textContent = x.L.name + ' — ' + LST[x.st].long + (x.tested ? '. Naleving ' + pct(x.comp) + ', dekking ' + pct(x.cov) : '') + (x.why.length ? '. ' + x.why.join(', ') : '') + '.'; g.append(t);
      g.append(svgEl('rect', { x: bx + 0.5, y: by + 0.5, width: bw - 1, height: bh - 1, class: 'band st-' + x.st + (cls ? ' ' + cls : '') }));
      g.append(marker(bx + 10, by + (h - ms) / 2, x.st, ms));
      g.append(tx(bx + 10 + ms + 8, by + h / 2 + fs * 0.36, narrow ? x.L.short : x.L.name.length > 34 ? x.L.short : x.L.name, 'nm'));
      g.append(tx(bx + bw - 10, by + h / 2 + fs * 0.36, LST[x.st].w + (x.tested ? ' · ' + pct(x.comp) : ''), 'sw st-' + x.st, 'end'));
      return g;
    };
    onion.forEach((x, i) => { const bx = i * dx, by = top + i * h, bw = W - 2 * i * dx, bh = nestH - i * h - i * b; svg.append(band(x, i, bx, by, bw, bh, i % 2 ? 'alt' : '')); });
    svg.append(tx(0, crossTop - 12, 'Dwars door alle lagen', 'hd'));
    cross.forEach((x, j) => svg.append(band(x, n + j, 0, crossTop + j * (h + 6), W, h, '')));
    return svg;
  }
  function legend() {
    return el('div', { class: 'hq-st-legend' }, ['green', 'amber', 'red', 'grey'].map((k) => { const s = svgEl('svg', { viewBox: '0 0 12 12', width: '12', height: '12', 'aria-hidden': 'true', class: 'hq-st-viz hq-st-mksvg' }); s.append(marker(0.5, 0.5, k, 11)); return el('span', {}, [s, el('span', { text: LST[k].long + ' (' + LST[k].light + ')' })]); }));
  }
  function layerTable(S) {
    const tb = el('tbody');
    S.layers.forEach((x) => {
      const o = x.open; const ov = ['Kritiek', 'Hoog', 'Middel', 'Laag'].filter((s) => o[s]).map((s) => o[s] + ' ' + s.toLowerCase()).join(', ');
      tb.append(el('tr', { 'data-layer': x.L.id }, [
        el('td', {}, [el('span', { class: 'num hq-st-lno', text: String(x.L.no).padStart(2, '0') }), el('span', { text: x.L.name })]),
        el('td', {}, el('span', { class: 'hq-st-pill st-' + x.st, text: LST[x.st].w })),
        el('td', { class: 'num', text: x.applicable ? x.tested + '/' + x.applicable : '—' }),
        el('td', { class: 'num', text: x.tested ? pct(x.comp) : '—' }),
        el('td', { class: o.Kritiek || o.Hoog ? 'hq-st-hot' : '', text: ov || (x.vulns.length ? 'geen open' : '—') }),
      ]));
    });
    return el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table hq-st-table' }, [el('thead', {}, el('tr', {}, ['Laag', 'Status', 'Getoetst', 'Naleving', 'Open kwetsbaarheden'].map((t) => el('th', { text: t })))), tb]));
  }
  function sparkline(hist) {
    const W = 340, H = 92, pad = 26;
    const lo = Math.max(0, Math.min(...hist.map((s) => s.comp)) - 15), hi = Math.min(100, Math.max(...hist.map((s) => s.comp)) + 5), span = Math.max(1, hi - lo);
    const xs = (i) => pad + (hist.length < 2 ? 0 : i * (W - 2 * pad) / (hist.length - 1)), ys = (v) => 18 + (hi - v) / span * (H - 44);
    const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'hq-st-spark', role: 'img', 'aria-label': 'Naleving per momentopname: ' + hist.map((s) => s.date + ' ' + s.comp + '%').join(', ') });
    svg.append(svgEl('line', { x1: pad, x2: W - pad, y1: H - 22, y2: H - 22, class: 'ax' }));
    svg.append(svgEl('polyline', { points: hist.map((s, i) => xs(i) + ',' + ys(s.comp)).join(' '), class: 'ln' }));
    hist.forEach((s, i) => svg.append(svgEl('rect', { x: xs(i) - 3, y: ys(s.comp) - 3, width: 6, height: 6, class: 'pt' + (i === hist.length - 1 ? ' last' : '') })));
    const t = (x, y, s, a) => { const n = svgEl('text', { x, y, 'text-anchor': a, class: 'lb' }); n.textContent = s; svg.append(n); };
    const a = hist[0], z = hist[hist.length - 1];
    t(xs(0), H - 4, a.date, 'start'); t(xs(hist.length - 1), H - 4, z.date, 'end');
    t(xs(0), ys(a.comp) - 7, a.comp + '%', 'start'); t(xs(hist.length - 1), ys(z.comp) - 7, z.comp + '%', 'end');
    return svg;
  }

  // =====================================================================
  //  Samenvatting in woorden (editor, klantversie en Markdown delen hem)
  // =====================================================================
  const names = (arr) => (arr.length <= 1 ? arr.join('') : arr.slice(0, -1).join(', ') + ' en ' + arr[arr.length - 1]);
  function summary(e, S) {
    const p = P(e), T = S.T, co = (PRO().profile ? PRO().profile().company : '') || 'NineMinds';
    const by = (st) => S.layers.filter((x) => x.st === st).map((x) => x.L.name);
    const per = (p.scope.from || T.first) ? ' tussen ' + fmtDate(p.scope.from || T.first) + ' en ' + fmtDate(p.scope.to || T.last || today()) : '';
    const out = [];
    if (!T.tested) out.push(co + ' heeft voor ' + (e.client || 'deze opdrachtgever') + ' nog geen maatregelen getoetst. Dit overzicht doet daarom nog geen uitspraak over de beveiliging.');
    else {
      out.push(co + ' heeft' + per + ' de beveiliging van ' + (e.client || 'de opdrachtgever') + ' per laag getoetst tegen ' + (p.scope.basis || 'de gekozen basis') + '. Van de ' + T.applicable + ' maatregelen die van toepassing zijn, zijn er ' + T.tested + ' getoetst (' + pct(T.cov) + '). Daarvan ' + (T.ja === 1 ? 'voldoet er 1' : 'voldoen er ' + T.ja) + ' aantoonbaar (met bewijs en datum), ' + (T.deels === 1 ? 'voldoet 1 deels' : 'voldoen ' + T.deels + ' deels') + ' en ' + (T.nee === 1 ? 'voldoet 1 niet' : 'voldoen ' + T.nee + ' niet') + (T.unproven ? '. ' + (T.unproven === 1 ? '1 maatregel staat' : T.unproven + ' maatregelen staan') + ' op voldoet zonder vastgelegd bewijs en ' + (T.unproven === 1 ? 'telt' : 'tellen') + ' daarom maar half mee' : '') + '. De naleving van de getoetste maatregelen is ' + pct(T.comp) + '.');
      const g = by('green'), a = by('amber'), r = by('red'), n = by('grey');
      out.push([g.length ? 'Aangetoond op orde: ' + names(g) + '.' : 'Geen enkele laag is volledig op orde aangetoond.', a.length ? 'Aandacht nodig: ' + names(a) + '.' : '', r.length ? 'Tekort: ' + names(r) + '.' : '', n.length ? 'Niet getoetst: ' + names(n) + '; over ' + (n.length > 1 ? 'deze lagen' : 'deze laag') + ' doet dit overzicht geen uitspraak.' : ''].filter(Boolean).join(' '));
    }
    const o = T.open, nOpen = T.openList.length;
    out.push(nOpen ? 'Er ' + (nOpen === 1 ? 'staat' : 'staan') + ' ' + nOpen + ' bekende kwetsbaarhe' + (nOpen === 1 ? 'id' : 'den') + ' open: ' + SEVS.filter((s) => o[s]).map((s) => o[s] + ' ' + s.toLowerCase()).join(', ') + '.' : (S.vulns.length ? 'Alle bekende kwetsbaarheden zijn opgelost of als risico geaccepteerd.' : 'Er zijn geen kwetsbaarheden vastgelegd.'));
    const risks = T.openList.filter((v) => v.cvss >= 7).slice(0, 5).map((v) => ({ t: v.title + (v.host ? ' (' + v.host + ')' : ''), sev: v.sev, cvss: v.cvss, layer: LMAP[v.layer].name }))
      .concat(LAYERS.flatMap((L) => L.controls.filter((c) => ctrlOf(p, c.id).status === 'nee').map((c) => ({ t: 'Voldoet niet: ' + c.t, sev: 'Maatregel', layer: L.name })))).slice(0, 8);
    return { paras: out, risks };
  }
  const DISCLAIMER = 'Dit overzicht geeft de status weer op de genoemde datums voor de getoetste onderdelen; het is geen garantie dat er geen kwetsbaarheden zijn.';
  function baselineOf(p) { const h = p.history; if (!h.length) return null; const before = h.filter((s) => s.date < today()); return before.length ? before[before.length - 1] : h.length >= 2 ? h[h.length - 2] : null; }

  // =====================================================================
  //  Pagina: kies een opdracht
  // =====================================================================
  function renderList() {
    const root = $('#app'); root.innerHTML = '';
    const wrap = el('section', { class: 'roomview wrap hq hq-st' });
    wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ', '#/hq'], ['Beveiligingsstatus per laag']]), A().pageHead('lock', 'Beveiligingsstatus per laag', 'Toon een klant per laag van de verdediging wat er getoetst is, met welk bewijs, en welke kwetsbaarheden er nog openstaan. Kies een opdracht.'));
    wrap.append(el('div', { class: 'hq-links' }, [el('button', { class: 'btn primary', onclick: () => { const e = loadDemo(); A().go('#/hq/status/' + e.id); } }, [CS.icon('plus', 16), el('span', { text: 'Voorbeeldopdracht laden' })]), el('a', { class: 'btn', href: '#/hq/werkplek' }, [CS.icon('note', 16), el('span', { text: 'Naar de werkplek' })])]));
    const engs = hq().eng;
    if (!engs.length) wrap.append(el('p', { class: 'found-note', text: 'Je hebt nog geen opdrachten. Maak er een in de werkplek, of laad de voorbeeldopdracht.' }));
    else {
      const ul = el('ol', { class: 'pathlist', style: 'margin-top:24px' });
      engs.slice().reverse().forEach((e) => {
        const S = scoreAll(e);
        ul.append(el('li', {}, el('a', { class: 'pathrow', href: '#/hq/status/' + encodeURIComponent(e.id) }, [el('span', { class: 'no', text: e.start || '' }), el('span', { class: 'glyph' }, CS.icon('lock', 20)), el('div', {}, [el('h3', { text: e.name || 'Opdracht' }), el('p', { text: (e.client || 'zonder opdrachtgever') + ' · ' + S.T.tested + ' van ' + S.T.applicable + ' maatregelen getoetst · ' + S.T.openList.length + ' open kwetsbaarheden' })]), el('span', { class: 'hq-st-pill st-' + S.T.verdictSt, text: S.T.verdict }), el('span', { class: 'go' }, CS.icon('chevron', 18))])));
      });
      wrap.append(ul);
    }
    root.append(wrap); A().renderFooter(root); window.scrollTo(0, 0);
  }

  // =====================================================================
  //  Pagina: invullen (editor)
  // =====================================================================
  const layerOpen = {};
  function layerSelect(cur, suggested, label, onPick) {
    const s = el('select', { 'aria-label': label, class: 'hq-st-lsel' }, [el('option', { value: '', text: 'Voorstel: ' + LMAP[suggested].short, selected: !cur })].concat(LAYERS.map((L) => el('option', { value: L.id, text: L.short, selected: cur === L.id }))));
    s.addEventListener('change', () => onPick(s.value));
    return s;
  }
  function section(title, sub, body, cls) {
    return el('section', { class: 'home-section hq-section' + (cls ? ' ' + cls : '') }, [el('header', {}, [el('h2', { text: title }), sub ? el('p', { text: sub }) : null]), body]);
  }
  function renderEditor(e) {
    const p = P(e); save();
    const root = $('#app'); root.innerHTML = '';
    const wrap = el('section', { class: 'roomview wrap hq hq-st' });
    wrap.append(A().crumbs([['Overzicht', '#/'], ['Hacker HQ', '#/hq'], ['Werkplek', '#/hq/werkplek'], [e.name || 'Opdracht', '#/hq/werkplek/' + encodeURIComponent(e.id)], ['Beveiligingsstatus']]));
    wrap.append(A().pageHead('lock', 'Beveiligingsstatus per laag', 'Per laag van de verdediging: welke maatregelen zijn getoetst, met welk bewijs, en welke kwetsbaarheden staan open. Wat je niet toetst, telt niet als goed.'));
    const snapMsg = el('span', { class: 'found-note hq-st-msg', role: 'status' });
    wrap.append(el('div', { class: 'hq-links' }, [
      el('a', { class: 'btn primary', href: '#/hq/status/' + encodeURIComponent(e.id) + '/klant' }, [CS.icon('seal', 16), el('span', { text: 'Klantversie (pdf)' })]),
      el('button', { class: 'btn', onclick: () => takeSnapshot() }, [CS.icon('clock', 16), el('span', { text: 'Momentopname vastleggen' })]),
      el('a', { class: 'btn', href: '#/hq/werkplek/' + encodeURIComponent(e.id) }, [CS.icon('arrowLeft', 16), el('span', { text: 'Terug naar de opdracht' })]),
      el('button', { class: 'btn ghost', onclick: () => { const d = loadDemo(); A().go('#/hq/status/' + d.id); } }, [CS.icon('plus', 16), el('span', { text: 'Voorbeeldopdracht laden' })]),
      snapMsg,
    ]));
    wrap.append(el('div', { class: 'callout' }, [el('p', { text: 'Aantonen, niet beweren. Zet een maatregel pas op "Voldoet" als je vastlegt wat je hebt bekeken en wanneer. Zonder bewijs en datum telt hij maar half en staat in de klantversie "bewijs ontbreekt". De pagina schrijft nergens "veilig": alleen wat op welke datum is aangetoond.' })]));

    // Totaal: oordeel, kerncijfers, visual en tabel
    const top = el('div', { class: 'hq-st-top' });
    wrap.append(section('Totaalbeeld', 'Verdediging in de diepte: de schillen van buiten naar binnen, en daaronder wat door alle lagen heen loopt.', top));
    let firstTop = true;
    function drawTop() {
      const S = scoreAll(e, p); top.innerHTML = ''; const still = !firstTop; firstTop = false;
      top.append(verdictBlock(S));
      top.append(el('div', { class: 'hq-st-grid' }, [el('figure', { class: 'hq-st-fig' }, [viz(S, { still }), legend()]), el('div', {}, [layerTable(S), S.T.openList.length && PRO().sevBar ? el('div', {}, [el('h3', { class: 'hq-h3', text: 'Open kwetsbaarheden' }), PRO().sevBar(S.T.openList.map((v) => ({ cvss: v.cvss })))]) : null])]));
    }

    // Scope
    const sc = p.scope;
    const scf = (k, l, type) => { const n = type === 'area' ? el('textarea', { rows: '5', 'aria-label': l, maxlength: String(MAX.scopeText) }) : el('input', { type: type || 'text', value: sc[k] || '', 'aria-label': l, maxlength: String(k === 'basis' ? MAX.basis : 200) }); if (type === 'area') n.value = sc[k] || ''; n.addEventListener('change', () => { const v = type === 'date' ? (isDate(n.value) ? n.value : '') : clip(n.value, k === 'basis' ? MAX.basis : MAX.scopeText); sc[k] = v; save(); drawTop(); }); return el('div', {}, [el('label', { text: l }), n]); };
    wrap.append(section('Scope en toetsingsperiode', 'Wat er getoetst is, wanneer, en waartegen. Wat niet getoetst is, schrijf je er ook bij.', el('div', {}, [
      el('div', { class: 'hq-fields' }, [scf('from', 'Toetsing vanaf', 'date'), scf('to', 'Toetsing tot en met', 'date'), scf('basis', 'Getoetst tegen')]),
      el('div', { class: 'hq-cols' }, [scf('incl', 'Binnen de toetsing (systemen, locaties, diensten)', 'area'), scf('excl', 'Niet getoetst of buiten scope', 'area')]),
    ])));

    // Maatregelen per laag
    const layersBox = el('div', { class: 'hq-st-layers' });
    wrap.append(section('Maatregelen per laag', 'Per maatregel: status, wat je hebt bekeken, wanneer en door wie. Verwijzingen naar CIS Controls v8 (met Implementation Group), ISO/IEC 27001:2022 Annex A en NIS2 artikel 21 lid 2.', layersBox));
    const heads = {};
    function layerHead(L) {
      const S = scoreAll(e, p); const x = S.layers.find((y) => y.L.id === L.id);
      const h = heads[L.id]; h.innerHTML = '';
      const mk = svgEl('svg', { viewBox: '0 0 12 12', width: '13', height: '13', class: 'hq-st-viz hq-st-mksvg', 'aria-hidden': 'true' }); mk.append(marker(0.5, 0.5, x.st, 11));
      h.append(mk, el('span', { class: 'num hq-st-lno', text: String(L.no).padStart(2, '0') }), el('strong', { text: L.name }),
        el('span', { class: 'hq-st-sum' }, [el('span', { class: 'hq-st-pill st-' + x.st, text: LST[x.st].w }), el('span', { class: 'num', text: x.tested + '/' + x.applicable + ' getoetst' + (x.tested ? ' · ' + pct(x.comp) : '') }), x.why.length && x.st !== 'grey' ? el('span', { class: 'why', text: x.why.join(' · ') }) : null]));
    }
    function drawLayers() {
      layersBox.innerHTML = '';
      const S = scoreAll(e, p);
      LAYERS.forEach((L) => {
        const d = el('details', { class: 'hq-st-layer', 'data-layer': L.id, open: !!layerOpen[L.id] });
        d.addEventListener('toggle', () => { layerOpen[L.id] = d.open; });
        heads[L.id] = el('summary', {}); d.append(heads[L.id]); layerHead(L);
        const body = el('div', { class: 'hq-st-lbody' }, [el('p', { class: 'found-note', text: L.desc })]);
        const ol = el('ol', { class: 'hq-st-ctrls' });
        L.controls.forEach((c) => {
          const x = ctrlOf(p, c.id);
          const li = el('li', { class: 'hq-st-ctrl', 'data-ctrl': c.id });
          const refs = refsOf(c);
          const warn = el('div', { class: 'hq-st-warn', role: 'status' });
          const status = el('select', { 'aria-label': 'Status ' + c.id }, STATUS.map(([v, t]) => el('option', { value: v, text: t, selected: x.status === v })));
          const date = el('input', { type: 'date', value: x.date || '', 'aria-label': 'Datum van toetsing ' + c.id });
          const by = el('input', { type: 'text', value: x.by || '', 'aria-label': 'Getoetst door ' + c.id, maxlength: String(MAX.by), placeholder: 'Naam' });
          const ev = el('textarea', { rows: '2', 'aria-label': 'Bewijs ' + c.id, maxlength: String(MAX.evidence), placeholder: 'Wat heb je bekeken? Bijv.: ' + c.how });
          ev.value = x.evidence || '';
          const note = el('input', { type: 'text', value: x.note || '', 'aria-label': 'Opmerking ' + c.id, maxlength: String(MAX.note), placeholder: 'Opmerking (optioneel)' });
          const drawWarn = () => { const cur = ctrlOf(p, c.id); warn.innerHTML = ''; li.dataset.st = cur.status === 'ja' && !hasProof(cur) ? 'unproven' : cur.status; ctrlWarnings(cur).forEach((w) => warn.append(el('p', {}, [CS.icon('flag', 14), el('span', { text: w })]))); };
          const upd = (patch) => { setCtrl(p, c.id, patch); save(); drawWarn(); layerHead(L); drawTop(); };
          status.addEventListener('change', () => {
            const patch = { status: status.value };
            if (TESTED[status.value] && !date.value) { patch.date = today(); date.value = patch.date; }
            if (TESTED[status.value] && !by.value.trim()) { const nm = PRO().profile ? PRO().profile().consultant : ''; if (nm) { patch.by = nm; by.value = nm; } }
            upd(patch);
          });
          date.addEventListener('change', () => upd({ date: isDate(date.value) ? date.value : '' }));
          by.addEventListener('change', () => upd({ by: by.value.trim() }));
          ev.addEventListener('input', () => upd({ evidence: ev.value }));
          note.addEventListener('change', () => upd({ note: note.value.trim() }));
          li.append(el('div', { class: 'hq-st-ctrl-head' }, [el('span', { class: 'num', text: c.id }), el('div', {}, [el('strong', { text: c.t }), el('div', { class: 'hq-st-refs', text: refs }), el('div', { class: 'hq-st-how', text: 'Bewijs: ' + c.how })])]),
            el('div', { class: 'hq-st-ctrl-f' }, [el('div', {}, [el('label', { text: 'Status' }), status]), el('div', {}, [el('label', { text: 'Getoetst op' }), date]), el('div', {}, [el('label', { text: 'Getoetst door' }), by]), el('div', {}, [el('label', { text: 'Opmerking' }), note])]),
            el('label', { text: 'Bewijs' }), ev, warn);
          drawWarn();
          ol.append(li);
        });
        body.append(ol);
        const vs = S.layers.find((y) => y.L.id === L.id).vulns;
        body.append(el('h4', { class: 'hq-st-h4', text: 'Kwetsbaarheden in deze laag (' + vs.length + ')' }), vs.length ? vulnMiniList(vs) : el('p', { class: 'found-note', text: 'Geen bevindingen of scanresultaten aan deze laag gekoppeld.' }));
        d.append(body);
        layersBox.append(d);
      });
    }

    // Kwetsbaarheden
    const vBox = el('div', {});
    let importNote = null, manualNote = '';
    wrap.append(section('Kwetsbaarheden', 'De bevindingen uit de opdracht en je scanresultaten, elk aan een laag gekoppeld. De laag wordt voorgesteld op trefwoorden; kies zelf als het niet klopt.', vBox));
    function drawVulns() {
      vBox.innerHTML = '';
      // (a) bevindingen
      vBox.append(el('h3', { class: 'hq-h3', text: 'Bevindingen uit de opdracht (' + (e.findings || []).length + ')' }));
      if ((e.findings || []).length) {
        const tb = el('tbody');
        e.findings.slice().sort((a, b) => (+b.cvss || 0) - (+a.cvss || 0)).forEach((f) => {
          const sev = SEV(+f.cvss || 0);
          tb.append(el('tr', {}, [el('td', { text: f.title || 'Bevinding zonder titel' }), el('td', { class: 'num', text: f.host || '—' }), el('td', {}, el('span', { class: 'hq-sev s-' + sev.toLowerCase(), text: sev + (f.cvss ? ' · ' + f.cvss : '') })), el('td', { text: f.status || 'Open' }),
            el('td', {}, layerSelect(LMAP[f.layer] ? f.layer : '', suggestLayer(f.title, f.host), 'Laag van bevinding ' + (f.title || ''), (v) => { if (v) f.layer = v; else delete f.layer; save(); refresh(); }))]));
        });
        vBox.append(el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table hq-st-vt' }, [el('thead', {}, el('tr', {}, ['Bevinding', 'Host', 'Ernst', 'Status', 'Laag'].map((t) => el('th', { text: t })))), tb])));
      } else vBox.append(el('p', { class: 'found-note', text: 'Nog geen bevindingen. Die voeg je toe in de werkplek.' }));
      // (b) scan-import
      vBox.append(el('h3', { class: 'hq-h3', text: 'Scanresultaten importeren' }));
      const ta = el('textarea', { rows: '6', spellcheck: 'false', 'aria-label': 'CSV van de vulnerability-scanner', placeholder: 'Plak hier de CSV-export van Nessus/Tenable (Host, Name, CVE, CVSS v3.0 Base Score, Risk, Port, Plugin ID) of OpenVAS/Greenbone (IP, NVT Name, CVSS, Severity, CVEs).' });
      const info = el('input', { type: 'checkbox', 'aria-label': 'Ook informatieve regels importeren' });
      const msg = el('div', { class: 'found-note hq-st-impmsg', role: 'status' });
      if (importNote) { msg.append(el('span', { class: importNote.bad ? 'hq-st-err' : '', text: importNote.text })); importNote = null; }
      const file = el('input', { type: 'file', accept: '.csv,text/csv', 'aria-label': 'CSV-bestand kiezen', class: 'hq-st-file' });
      file.addEventListener('change', () => { const f = file.files && file.files[0]; if (!f) return; if (f.size > MAX.csvChars) { msg.textContent = 'Het bestand is te groot.'; return; } const r = new FileReader(); r.onload = () => { ta.value = String(r.result || ''); }; r.readAsText(f); });
      const doImport = () => {
        msg.innerHTML = '';
        try {
          const res = parseScanCsv(ta.value, { includeInfo: info.checked });
          const m = mergeVulns(p, res.items, res.format);
          importNote = { text: res.format + ': ' + res.rows + ' regels gelezen' + (res.skippedInfo ? ', ' + res.skippedInfo + ' informatief overgeslagen' : '') + (res.skippedBad ? ', ' + res.skippedBad + ' zonder host of naam' : '') + '. ' + res.items.length + ' unieke kwetsbaarheden (samengevoegd per host en naam): ' + m.added + ' nieuw, ' + m.updated + ' bijgewerkt' + (m.reopened ? ', ' + m.reopened + ' opnieuw geopend' : '') + (m.dropped ? ', ' + m.dropped + ' niet opgeslagen (maximum bereikt)' : '') + (res.truncated ? '. Alleen de eerste ' + MAX.csvRows + ' regels zijn gelezen.' : '.') };
          save(); refresh();
        } catch (err) { msg.append(el('span', { class: 'hq-st-err', text: err.message })); }
      };
      vBox.append(ta, el('div', { class: 'hq-links' }, [el('button', { class: 'btn small primary', onclick: doImport }, [CS.icon('upload', 16), el('span', { text: 'Importeren' })]), el('button', { class: 'btn small', onclick: () => { ta.value = DEMO_CSV; } }, [CS.icon('note', 16), el('span', { text: 'Voorbeeld-CSV (Nessus) invullen' })]), file, el('label', { class: 'hq-check hq-st-inl' }, [info, el('span', { text: 'Ook informatieve regels (Risk None)' })])]), msg);
      // handmatig
      vBox.append(el('h3', { class: 'hq-h3', text: 'Handmatig toevoegen' }));
      const mh = el('input', { type: 'text', 'aria-label': 'Host', placeholder: '192.0.2.10', maxlength: String(MAX.host) }), mn = el('input', { type: 'text', 'aria-label': 'Naam van de kwetsbaarheid', placeholder: 'Naam van de kwetsbaarheid', maxlength: String(MAX.name) }), mc = el('input', { type: 'text', 'aria-label': 'CVSS', placeholder: '7.5', inputmode: 'decimal' }), mcv = el('input', { type: 'text', 'aria-label': 'CVE', placeholder: 'CVE-2024-0000 (optioneel)', maxlength: String(MAX.cve) }), mp = el('input', { type: 'text', 'aria-label': 'Poort', placeholder: '443/tcp', maxlength: String(MAX.port) });
      const ml = el('select', { 'aria-label': 'Laag van de nieuwe kwetsbaarheid' }, [el('option', { value: '', text: 'Voorstel' })].concat(LAYERS.map((L) => el('option', { value: L.id, text: L.short }))));
      const mmsg = el('span', { class: 'found-note', role: 'status', text: manualNote }); manualNote = '';
      vBox.append(el('div', { class: 'hq-fields hq-st-manual' }, [el('div', {}, [el('label', { text: 'Host' }), mh]), el('div', { class: 'wide' }, [el('label', { text: 'Kwetsbaarheid' }), mn]), el('div', {}, [el('label', { text: 'CVSS (0–10)' }), mc]), el('div', {}, [el('label', { text: 'CVE' }), mcv]), el('div', {}, [el('label', { text: 'Poort' }), mp]), el('div', {}, [el('label', { text: 'Laag' }), ml])]),
        el('div', { class: 'hq-links' }, [el('button', { class: 'btn small', onclick: () => {
          const host = mh.value.trim(), name = mn.value.trim().replace(/\s+/g, ' '), cv = parseFloat(mc.value.replace(',', '.'));
          if (!host || !name) { mmsg.textContent = 'Vul host en naam in.'; return; }
          if (!isFinite(cv) || cv < 0 || cv > 10) { mmsg.textContent = 'CVSS moet een getal van 0 tot 10 zijn.'; return; }
          const cves = mcv.value.split(/[\s,;]+/).filter((x) => /^CVE-\d{4}-\d{3,7}$/i.test(x)).map((x) => x.toUpperCase()).join(', ');
          const m = mergeVulns(p, [{ host: clip(host, MAX.host), name: clip(name, MAX.name), cvss: cv, cve: cves, port: clip(mp.value.trim(), MAX.port), plugin: '' }], 'Handmatig');
          if (ml.value) { const v = p.vulns.find((y) => y.host.toLowerCase() === host.toLowerCase() && y.name.toLowerCase() === name.toLowerCase()); if (v) v.layer = ml.value; }
          manualNote = m.added ? 'Toegevoegd.' : 'Bestond al voor deze host; bijgewerkt.'; save(); refresh();
        } }, [CS.icon('plus', 16), el('span', { text: 'Kwetsbaarheid toevoegen' })]), mmsg]));
      // lijst
      vBox.append(el('h3', { class: 'hq-h3', text: 'Scanresultaten (' + p.vulns.length + ')' }));
      if (p.vulns.length) {
        const tb = el('tbody'); const list = p.vulns.slice().sort((a, b) => ((b.status === 'Open') - (a.status === 'Open')) || (b.cvss - a.cvss));
        list.slice(0, 400).forEach((v) => {
          const sev = SEV(v.cvss);
          const st = el('select', { 'aria-label': 'Status van ' + v.name }, VSTAT.map((s) => el('option', { value: s, text: s, selected: v.status === s })));
          st.addEventListener('change', () => { v.status = st.value; v.date = today(); save(); refresh(); });
          const nt = el('input', { type: 'text', value: v.note || '', 'aria-label': 'Opmerking bij ' + v.name, maxlength: String(MAX.note), placeholder: v.status === 'Geaccepteerd risico' ? 'Waarom geaccepteerd, door wie?' : 'Opmerking' });
          nt.addEventListener('change', () => { v.note = clip(nt.value.trim(), MAX.note); save(); });
          tb.append(el('tr', { 'data-vid': v.id }, [el('td', { class: 'num', text: v.host }), el('td', {}, [el('div', { text: v.name }), v.cve || v.port ? el('div', { class: 'hq-st-refs', text: [v.cve, v.port ? 'poort ' + v.port : ''].filter(Boolean).join(' · ') }) : null]),
            el('td', {}, el('span', { class: 'hq-sev s-' + sev.toLowerCase(), text: sev + ' · ' + v.cvss })),
            el('td', {}, layerSelect(v.layer, suggestLayer(v.name, v.host), 'Laag van ' + v.name, (val) => { v.layer = LMAP[val] ? val : ''; save(); refresh(); })),
            el('td', {}, [st, el('div', { class: 'hq-st-refs', text: v.date ? 'sinds ' + v.date : '' })]), el('td', {}, nt),
            el('td', {}, el('button', { class: 'btn small ghost', 'aria-label': 'Verwijderen: ' + v.name, onclick: () => { p.vulns.splice(p.vulns.indexOf(v), 1); save(); refresh(); } }, CS.icon('trash', 16)))]));
        });
        vBox.append(el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table hq-st-vt' }, [el('thead', {}, el('tr', {}, ['Host', 'Kwetsbaarheid', 'Ernst', 'Laag', 'Status', 'Opmerking', ''].map((t) => el('th', { text: t })))), tb])));
        if (list.length > 400) vBox.append(el('p', { class: 'found-note', text: 'Alleen de eerste 400 van ' + list.length + ' staan in de lijst; de scores tellen ze allemaal mee.' }));
        vBox.append(el('button', { class: 'btn small ghost', onclick: () => { if (confirm('Alle ' + p.vulns.length + ' scanresultaten verwijderen?')) { p.vulns.length = 0; save(); refresh(); } } }, [CS.icon('trash', 16), el('span', { text: 'Alle scanresultaten verwijderen' })]));
      } else vBox.append(el('p', { class: 'found-note', text: 'Nog geen scanresultaten.' }));
    }

    // Hertoets en trend
    const hBox = el('div', {});
    wrap.append(section('Hertoets en trend', 'Leg na elke toetsing een momentopname vast. Vanaf twee momentopnamen zie je het verloop, en de klantversie vergelijkt met de vorige.', hBox));
    function drawHist() {
      hBox.innerHTML = '';
      hBox.append(el('button', { class: 'btn small', onclick: () => takeSnapshot() }, [CS.icon('clock', 16), el('span', { text: 'Momentopname vastleggen' })]));
      if (!p.history.length) { hBox.append(el('p', { class: 'found-note', text: 'Nog geen momentopnamen.' })); return; }
      if (p.history.length >= 2) hBox.append(el('figure', { class: 'hq-st-trend' }, [sparkline(p.history), el('figcaption', { class: 'found-note', text: 'Naleving van de getoetste maatregelen per momentopname.' })]));
      hBox.append(historyTable(p.history, (i) => { p.history.splice(i, 1); save(); drawHist(); }));
    }
    function takeSnapshot() {
      const s = snapshotOf(e, p, today());
      const same = p.history.findIndex((x) => x.date === s.date);
      if (same >= 0) p.history[same] = s; else p.history.push(s);
      p.history.sort((a, b) => a.date.localeCompare(b.date)); if (p.history.length > MAX.history) p.history.splice(0, p.history.length - MAX.history);
      save(); drawHist(); snapMsg.textContent = same >= 0 ? 'Momentopname van vandaag bijgewerkt.' : 'Momentopname vastgelegd.';
    }

    function refresh() { drawTop(); drawLayers(); drawVulns(); }
    drawTop(); drawLayers(); drawVulns(); drawHist();
    root.append(wrap); A().renderFooter(root); window.scrollTo(0, 0);
  }
  function verdictBlock(S) {
    const T = S.T;
    return el('div', { class: 'hq-st-verdict' }, [
      el('div', {}, [el('div', { class: 'stamp', text: 'Totaaloordeel' }), el('div', { class: 'v st-' + T.verdictSt, text: T.verdict }), el('div', { class: 'found-note', text: T.last ? 'Aangetoond op ' + fmtDate(T.last) + ' (laatste toetsing), voor de getoetste onderdelen.' : 'Nog geen toetsing vastgelegd.' })]),
      el('dl', { class: 'hq-st-kpis' }, [
        ['Dekking', pct(T.cov), T.tested + ' van ' + T.applicable + ' getoetst'],
        ['Naleving', T.tested ? pct(T.comp) : '—', 'van de getoetste maatregelen'],
        ['Lagen op orde', T.count.green + '/' + (LAYERS.length - T.count.na), T.count.grey ? T.count.grey + ' niet getoetst' : 'alle lagen getoetst'],
        ['Open kwetsbaarheden', String(T.openList.length), T.open.Kritiek ? T.open.Kritiek + ' kritiek, ' + T.open.Hoog + ' hoog' : T.open.Hoog ? T.open.Hoog + ' hoog' : 'geen kritiek of hoog'],
      ].map(([k, v, s]) => el('div', { class: k === 'Open kwetsbaarheden' && T.open.Kritiek ? 'hot' : '' }, [el('dt', { text: k }), el('dd', {}, [el('span', { class: 'n num', text: v }), el('span', { class: 's', text: s })])]))),
    ]);
  }
  function vulnMiniList(vs, masked) {
    const m = masked ? maskSecrets : (x) => x;
    return el('ul', { class: 'hq-st-vlist' }, vs.slice(0, 60).map((v) => el('li', { class: v.open ? '' : 'closed' }, [el('span', { class: 'hq-sev s-' + v.sev.toLowerCase(), text: v.sev + (v.cvss ? ' · ' + v.cvss : '') }), el('span', { class: 't' }, [el('span', { text: m(v.title) }), el('span', { class: 'hq-st-refs', text: [v.host, v.cve, v.kind === 'bevinding' ? 'bevinding' : 'scan'].filter(Boolean).join(' · ') })]), el('span', { class: 'st', text: v.status })])));
  }
  function historyTable(hist, onDel) {
    const tb = el('tbody');
    hist.forEach((s, i) => tb.append(el('tr', {}, [el('td', { class: 'num', text: s.date }), el('td', { class: 'num', text: s.comp + '%' }), el('td', { class: 'num', text: s.cov + '%' }), el('td', { class: 'num', text: String(s.green) }),
      el('td', { class: 'num', text: ['Kritiek', 'Hoog', 'Middel', 'Laag'].map((k) => s.open[k] || 0).join(' / ') }),
      onDel ? el('td', {}, el('button', { class: 'btn small ghost', 'aria-label': 'Momentopname ' + s.date + ' verwijderen', onclick: () => onDel(i) }, CS.icon('trash', 16))) : null])));
    return el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table hq-st-hist' }, [el('thead', {}, el('tr', {}, ['Datum', 'Naleving', 'Dekking', 'Lagen op orde', 'Open K / H / M / L'].concat(onDel ? [''] : []).map((t) => el('th', { text: t })))), tb]));
  }

  // =====================================================================
  //  Klantversie (afdrukbaar), Markdown en JSON
  // =====================================================================
  function renderClient(e) {
    const p = P(e); const S = scoreAll(e, p); const T = S.T; const m = maskSecrets;
    const pro = PRO();
    let bar, doc;
    if (pro.docShell) ({ bar, doc } = pro.docShell('st hq-st-doc', e, 'Beveiligingsstatus'));
    else { const root = $('#app'); root.innerHTML = ''; const wrap = el('section', { class: 'roomview wrap hq hq-docpage' }); bar = el('div', { class: 'hq-docbar noprint' }); doc = el('article', { class: 'nm-doc st hq-st-doc' }); wrap.append(bar, doc); root.append(wrap); A().renderFooter(root); }
    const slug = (e.name || 'opdracht').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'opdracht';
    const dl = (name, text, type) => (pro.download ? pro.download(name, text, type) : null);
    bar.append(el('button', { class: 'btn primary', onclick: () => window.print() }, [CS.icon('download', 16), el('span', { text: 'Afdrukken of opslaan als pdf' })]),
      el('button', { class: 'btn', onclick: () => dl('beveiligingsstatus-' + slug + '.md', toMarkdown(e), 'text/markdown') }, [CS.icon('note', 16), el('span', { text: 'Markdown' })]),
      el('button', { class: 'btn', onclick: () => dl('beveiligingsstatus-' + slug + '.json', JSON.stringify(toJson(e), null, 2), 'application/json') }, [CS.icon('download', 16), el('span', { text: 'JSON' })]),
      el('a', { class: 'btn', href: '#/hq/status/' + encodeURIComponent(e.id) }, [CS.icon('arrowLeft', 16), el('span', { text: 'Terug naar invullen' })]));
    if (T.unproven) bar.append(el('div', { class: 'callout warn', style: 'flex-basis:100%' }, [el('p', { text: T.unproven + ' maatregel' + (T.unproven > 1 ? 'en staan' : ' staat') + ' op voldoet zonder bewijs of datum. In dit document staat daar "Voldoet (bewijs ontbreekt)". Vul het bewijs aan voordat je het verstuurt.' })]));
    const status = !T.tested || T.unproven ? 'Concept' : 'Definitief';
    if (pro.cover) pro.cover(doc, 'Beveiligingsstatus per laag', e, { status });
    else doc.append(el('h1', { text: e.name || 'Beveiligingsstatus' }));
    const sec = (n, t, kids) => el('section', { class: 'nm-sec' }, [el('h2', {}, [el('span', { class: 'no', text: n }), el('span', { text: t })])].concat(kids.filter(Boolean)));
    const sm = summary(e, S);
    doc.append(sec('1', 'Managementsamenvatting', [
      el('div', { class: 'nm-verdict' }, [el('div', { class: 'stamp', text: 'Totaaloordeel' }), el('div', { class: 'v hq-st-v st-' + T.verdictSt, text: T.verdict })]),
      el('p', { class: 'hq-st-asof', text: T.last ? 'Aangetoond op ' + fmtDate(T.last) + ' voor de getoetste onderdelen.' : 'Er is nog niets getoetst.' }),
      ...sm.paras.map((t) => el('p', { text: m(t) })),
      sm.risks.length ? el('h3', { text: 'Grootste risico\'s' }) : null,
      sm.risks.length ? el('ol', { class: 'hq-st-risks' }, sm.risks.map((r) => el('li', {}, [el('span', {}, el('span', { class: 'hq-sev ' + (r.sev === 'Maatregel' ? '' : 's-' + r.sev.toLowerCase()), text: r.sev + (r.cvss ? ' · ' + r.cvss : '') })), el('span', {}, [el('span', { text: m(r.t) }), el('span', { class: 'hq-st-refs', text: r.layer })])]))) : null,
      T.openList.length && pro.sevBar ? pro.sevBar(T.openList.map((v) => ({ cvss: v.cvss }))) : null,
    ]));
    doc.append(sec('2', 'Verdediging in de diepte', [
      el('p', { text: 'Elke laag is een verdedigingslinie. De schillen lopen van buiten (beleid, gebouw, internetrand) naar binnen (de data). Identiteit, mensen, cloud, e-mail en detectie lopen dwars door alle schillen heen. Een laag is pas "op orde" als elke maatregel aantoonbaar voldoet, met bewijs en datum, en er geen kritieke of hoge kwetsbaarheid openstaat.' }),
      el('figure', { class: 'hq-st-fig' }, [viz(S, { still: true, narrow: (window.innerWidth || 1280) < 700 }), legend()]),
      layerTable(S),
    ]));
    const sub = [];
    S.layers.forEach((x, i) => {
      const L = x.L;
      const tb = el('tbody');
      L.controls.forEach((c) => {
        const y = ctrlOf(p, c.id);
        const stCls = y.status === 'ja' ? (hasProof(y) ? 'ok' : 'unproven') : y.status;
        tb.append(el('tr', {}, [el('td', {}, [el('div', { text: c.t }), el('div', { class: 'hq-st-refs', text: refsOf(c) })]),
          el('td', {}, el('span', { class: 'hq-st-cs s-' + stCls, text: statusText(y) })),
          el('td', {}, [el('div', { class: 'pre', text: m(y.evidence) || (TESTED[y.status] ? 'Geen bewijs vastgelegd.' : '—') }), y.note ? el('div', { class: 'hq-st-refs', text: m(y.note) }) : null]),
          el('td', { class: 'hq-st-when' }, y.date || y.by ? [el('div', { class: 'num', text: y.date || '—' }), y.by ? el('div', { class: 'by', text: y.by }) : null] : '—')]));
      });
      sub.push(el('div', { class: 'hq-st-dlayer', 'data-layer': L.id }, [
        el('div', { class: 'hq-st-dlhead' }, [(() => { const s = svgEl('svg', { viewBox: '0 0 12 12', width: '14', height: '14', class: 'hq-st-viz hq-st-mksvg', 'aria-hidden': 'true' }); s.append(marker(0.5, 0.5, x.st, 11)); return s; })(), el('h3', { text: '3.' + (i + 1) + ' ' + L.name }), el('span', { class: 'hq-st-pill st-' + x.st, text: LST[x.st].long })]),
        el('p', { class: 'hq-st-refs', text: (x.tested ? 'Getoetst ' + x.tested + ' van ' + x.applicable + ', naleving ' + pct(x.comp) : 'Niet getoetst') + (x.why.length && x.st !== 'grey' ? ' · ' + x.why.join(', ') : '') }),
        el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table hq-st-ctab' }, [el('thead', {}, el('tr', {}, ['Maatregel', 'Status', 'Bewijs', 'Datum, door'].map((t) => el('th', { text: t })))), tb])),
        x.vulns.length ? el('h4', { text: 'Kwetsbaarheden (' + x.vulns.filter((v) => v.open).length + ' open van ' + x.vulns.length + ')' }) : null,
        x.vulns.length ? vulnMiniList(x.vulns, true) : null,
      ].filter(Boolean)));
    });
    doc.append(sec('3', 'Status per laag, met bewijs', sub));
    const base = baselineOf(p);
    doc.append(sec('4', 'Verloop', base ? [
      el('p', { text: 'Vergeleken met de momentopname van ' + fmtDate(base.date) + '.' }),
      el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table hq-st-delta' }, [el('thead', {}, el('tr', {}, ['Laag', 'Toen', 'Nu', 'Naleving toen', 'Naleving nu'].map((t) => el('th', { text: t })))), el('tbody', {}, S.layers.map((x) => { const b = base.layers[x.L.id] || { st: 'grey', comp: 0 }; return el('tr', {}, [el('td', { text: x.L.name }), el('td', {}, el('span', { class: 'hq-st-pill st-' + b.st, text: LST[b.st].w })), el('td', {}, el('span', { class: 'hq-st-pill st-' + x.st, text: LST[x.st].w })), el('td', { class: 'num', text: b.st === 'grey' ? '—' : b.comp + '%' }), el('td', { class: 'num', text: x.tested ? pct(x.comp) : '—' })]); }).concat([el('tr', { class: 'tot' }, [el('td', { text: 'Totaal' }), el('td', { text: base.green + ' op orde' }), el('td', { text: T.count.green + ' op orde' }), el('td', { class: 'num', text: base.comp + '%' }), el('td', { class: 'num', text: pct(T.comp) })])]))])),
      p.history.length >= 2 ? el('figure', { class: 'hq-st-trend' }, [sparkline(p.history), el('figcaption', { class: 'found-note', text: 'Naleving per momentopname.' })]) : null,
      historyTable(p.history),
    ] : [el('p', { text: 'Er is nog geen eerdere momentopname. Bij de volgende toetsing staat hier het verloop.' })]));
    const sc = p.scope;
    doc.append(sec('5', 'Scope en toetsingsperiode', [
      el('dl', { class: 'nm-meta wide' }, [['Opdrachtgever', e.client || '—'], ['Toetsingsperiode', (sc.from ? fmtDate(sc.from) : (T.first ? fmtDate(T.first) : '—')) + ' tot en met ' + (sc.to ? fmtDate(sc.to) : (T.last ? fmtDate(T.last) : '—'))], ['Getoetst tegen', sc.basis || '—'], ['Getoetste maatregelen', T.tested + ' van ' + T.applicable + ' (' + pct(T.cov) + ')']].flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })])),
      el('h3', { text: 'Binnen de toetsing' }), el('pre', { class: 'nm-pre', text: m(sc.incl) || (e.scope || []).filter((s) => !String(s).startsWith('!')).join('\n') || '(niet vastgelegd)' }),
      el('h3', { text: 'Niet getoetst of buiten scope' }), el('pre', { class: 'nm-pre', text: m(sc.excl) || S.layers.filter((x) => x.st === 'grey').map((x) => x.L.name).join('\n') || '(niets uitgesloten)' }),
    ]));
    doc.append(sec('6', 'Verantwoording', [
      el('p', { class: 'hq-st-disclaimer', text: DISCLAIMER }),
      el('ul', {}, ['Statussen: Voldoet (aangetoond met vastgelegd bewijs en datum), Deels, Voldoet niet, Niet getoetst en Niet van toepassing. "Niet getoetst" telt nooit als goed.',
        'Naleving: Voldoet telt 1, Deels 0,5, Voldoet niet 0, alleen over de getoetste maatregelen. Voldoet zonder bewijs telt 0,5 en staat er als "Voldoet (bewijs ontbreekt)".',
        'Dekking: het aandeel van de maatregelen die van toepassing zijn en getoetst zijn.',
        'Een laag is op orde als elke maatregel die van toepassing is aantoonbaar voldoet (met bewijs en datum) en er geen kritieke of hoge kwetsbaarheid openstaat. Een open kritieke kwetsbaarheid of een naleving onder 50% is een tekort. Al het andere vraagt aandacht.',
        'Ernst van kwetsbaarheden volgens CVSS: kritiek 9,0 en hoger, hoog 7,0 tot 9,0, middel 4,0 tot 7,0, laag lager dan 4,0. Scanresultaten zijn samengevoegd per host en naam.',
        'Verwijzingen: CIS Controls v8 (met Implementation Group), ISO/IEC 27001:2022 Annex A (BIO 2.0 volgt dezelfde nummering) en NIS2 artikel 21 lid 2.',
        'Wachtwoorden, sleutels en tokens zijn in dit document gemaskeerd.'].map((t) => el('li', { text: t }))),
    ]));
    doc.append(el('footer', { class: 'nm-docfoot' }, [pro.markSvg ? pro.markSvg('nm-mark') : null, el('span', { text: ((pro.profile && pro.profile().company) || 'NineMinds') + ' · Vertrouwelijk · ' + (e.name || '') })].filter(Boolean)));
  }
  const mdc = (s) => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ').trim();
  function toMarkdown(e) {
    const p = P(e), S = scoreAll(e, p), T = S.T, m = maskSecrets, sm = summary(e, S), pr = PRO().profile ? PRO().profile() : {};
    const L = ['# Beveiligingsstatus per laag: ' + mdc(e.name), '', '- **Opdrachtgever:** ' + mdc(e.client || '—'), '- **Opgesteld door:** ' + mdc([pr.consultant, pr.company].filter(Boolean).join(', ') || 'NineMinds'), '- **Datum:** ' + today(), '- **Toetsingsperiode:** ' + (p.scope.from || T.first || '—') + ' tot en met ' + (p.scope.to || T.last || '—'), '- **Getoetst tegen:** ' + mdc(p.scope.basis || '—'), '',
      '## Managementsamenvatting', '', '**Totaaloordeel: ' + T.verdict + '.** ' + (T.last ? 'Aangetoond op ' + T.last + ' voor de getoetste onderdelen.' : ''), ''];
    sm.paras.forEach((t) => L.push(m(t), ''));
    if (sm.risks.length) { L.push('### Grootste risico\'s', ''); sm.risks.forEach((r, i) => L.push((i + 1) + '. [' + r.sev + (r.cvss ? ' ' + r.cvss : '') + '] ' + mdc(m(r.t)) + ' — ' + r.layer)); L.push(''); }
    L.push('## Overzicht per laag', '', '| Laag | Status | Getoetst | Naleving | Open kwetsbaarheden |', '|---|---|---|---|---|');
    S.layers.forEach((x) => L.push('| ' + x.L.name + ' | ' + LST[x.st].long + ' | ' + (x.applicable ? x.tested + '/' + x.applicable : '—') + ' | ' + (x.tested ? pct(x.comp) : '—') + ' | ' + (['Kritiek', 'Hoog', 'Middel', 'Laag'].filter((s) => x.open[s]).map((s) => x.open[s] + ' ' + s.toLowerCase()).join(', ') || '—') + ' |'));
    L.push('');
    S.layers.forEach((x) => {
      L.push('## ' + x.L.no + '. ' + x.L.name + ' — ' + LST[x.st].long, '', '| Maatregel | Status | Bewijs | Datum | Door |', '|---|---|---|---|---|');
      x.L.controls.forEach((c) => { const y = ctrlOf(p, c.id); L.push('| ' + mdc(c.t) + ' | ' + statusText(y) + ' | ' + (mdc(m(y.evidence)) || '—') + (y.note ? ' (' + mdc(m(y.note)) + ')' : '') + ' | ' + (y.date || '—') + ' | ' + (mdc(y.by) || '—') + ' |'); });
      L.push('');
      if (x.vulns.length) { L.push('Kwetsbaarheden:', ''); x.vulns.forEach((v) => L.push('- [' + v.sev + (v.cvss ? ' ' + v.cvss : '') + '] ' + mdc(m(v.title)) + (v.host ? ' — ' + mdc(v.host) : '') + (v.cve ? ' (' + mdc(v.cve) + ')' : '') + ' — ' + v.status)); L.push(''); }
    });
    const base = baselineOf(p);
    L.push('## Verloop', '');
    if (base) { L.push('Vergeleken met de momentopname van ' + base.date + ': naleving ' + base.comp + '% → ' + pct(T.comp) + ', lagen op orde ' + base.green + ' → ' + T.count.green + '.', '', '| Datum | Naleving | Dekking | Lagen op orde | Open K/H/M/L |', '|---|---|---|---|---|'); p.history.forEach((s) => L.push('| ' + s.date + ' | ' + s.comp + '% | ' + s.cov + '% | ' + s.green + ' | ' + ['Kritiek', 'Hoog', 'Middel', 'Laag'].map((k) => s.open[k] || 0).join('/') + ' |')); L.push(''); }
    else L.push('Nog geen eerdere momentopname.', '');
    L.push('## Scope', '', '**Binnen de toetsing:**', '', '```', m(p.scope.incl) || '(niet vastgelegd)', '```', '', '**Niet getoetst of buiten scope:**', '', '```', m(p.scope.excl) || '(niets uitgesloten)', '```', '');
    L.push('## Verantwoording', '', DISCLAIMER, '');
    return L.join('\n');
  }
  function toJson(e) {
    const p = P(e), S = scoreAll(e, p), m = maskSecrets;
    return { format: 'nineminds-beveiligingsstatus/v1', generated: today(), engagement: { name: e.name || '', client: e.client || '' }, scope: { from: p.scope.from, to: p.scope.to, basis: p.scope.basis, incl: m(p.scope.incl), excl: m(p.scope.excl) },
      verdict: S.T.verdict, totals: { coverage: Math.round(S.T.cov * 100), compliance: Math.round(S.T.comp * 100), tested: S.T.tested, applicable: S.T.applicable, layersOk: S.T.count.green, open: S.T.open },
      layers: S.layers.map((x) => ({ id: x.L.id, name: x.L.name, status: LST[x.st].long, coverage: Math.round(x.cov * 100), compliance: Math.round(x.comp * 100),
        controls: x.L.controls.map((c) => { const y = ctrlOf(p, c.id); return { id: c.id, title: c.t, cis: c.cis, iso27001: c.iso, nis2: c.nis2, status: statusText(y), evidence: m(y.evidence), date: y.date, by: y.by, note: m(y.note) }; }),
        vulnerabilities: x.vulns.map((v) => ({ source: v.kind, title: m(v.title), host: v.host, cve: v.cve || '', cvss: v.cvss, severity: v.sev, status: v.status })) })),
      history: p.history, disclaimer: DISCLAIMER };
  }

  // =====================================================================
  //  Voorbeeldopdracht: Polderzorg B.V. (fictief, *.nm.lab, documentatie-IP's)
  // =====================================================================
  const DEMO_BY = 'NineMinds-team';
  const DEMO = {
    'gov-1': ['ja', 'Informatiebeveiligingsbeleid v3.2, vastgesteld door de directie op 2026-03-14 (besluitenlijst DT-2026-07).', '2026-12-02'],
    'gov-2': ['ja', 'RACI informatiebeveiliging v1.4; security officer benoemd per 2025-09-01; 41 van 41 systemen in de CMDB hebben een eigenaar.', '2026-12-02'],
    'gov-3': ['ja', 'CMDB-export 2026-12-01 (612 items) naast netwerkscan 192.0.2.0/24: 3 onbekende apparaten, alle drie printers, inmiddels opgenomen.', '2026-12-03'],
    'gov-4': ['deels', 'Risicoanalyse is van 2025-05-20 (ouder dan 12 maanden); behandelplan bestaat, 4 van 11 maatregelen zonder eigenaar.', '2026-12-02', 'Herziening gepland in januari 2027.'],
    'gov-5': ['ja', 'Leverancierslijst (27 partijen); steekproef van 5 contracten: alle 5 met verwerkersovereenkomst en beveiligingsbijlage.', '2026-12-04'],
    'gov-6': ['ja', 'Procedure kwetsbaarheidsbeheer v2.0 (kritiek 7 dagen, hoog 30 dagen); scanrapporten okt-nov: mediane doorlooptijd kritiek 5 dagen.', '2026-12-04'],
    'gov-7': ['ja', 'Pentest 2025 (extern bureau): 14 bevindingen, 13 opgelost, 1 geaccepteerd risico met onderbouwing.', '2026-12-04'],
    'ppl-1': ['ja', 'Leerplatform-export 2026-11-30: 94% van 380 medewerkers heeft de jaarlijkse module afgerond.', '2026-12-05'],
    'ppl-2': ['ja', 'Phishingsimulatie 2026-10-08: 380 verzonden, 9% geklikt, 41% gemeld via de meldknop.', '2026-12-05'],
    'ppl-3': ['ja', 'Meldknop staat in Outlook (beleid via Intune); 63 meldingen in november; intranetpagina Incident melden gecontroleerd.', '2026-12-05'],
    'ppl-4': ['ja', 'HR-procedure Indiensttreding v2; steekproef van 3 dossiers: VOG en geheimhoudingsclausule aanwezig.', '2026-12-05'],
    'ppl-5': ['deels', 'Beheerders volgden in 2026 een training; voor de 4 ontwikkelaars is nog geen secure-coding-training gepland.', '2026-12-05'],
    'ppl-6': ['ja', 'Intune-profiel: schermvergrendeling na 10 minuten; rondgang 2026-12-08: 2 van 40 werkplekken ontgrendeld en onbeheerd.', '2026-12-08', 'Bevinding teruggekoppeld aan de afdelingen.'],
    'edg-1': ['ja', 'Firewallexport 2026-12-10, regels 1-240 gereviewd: default deny in- en uitgaand, 0 any-any-regels, 6 regels zonder omschrijving aangevuld.', '2026-12-10'],
    'edg-2': ['ja', 'Reviewverslag 2026-06-30 en 2026-12-10; 18 regels zonder hits in 180 dagen verwijderd.', '2026-12-10'],
    'edg-3': ['ja', 'Externe scan 198.51.100.0/28 op 22, 443, 4443, 8443, 10443, 623: geen beheerinterface bereikbaar; beheer alleen vanaf beheer-VLAN.', '2026-12-09'],
    'edg-4': ['ja', 'Externe poortscan (alle TCP-poorten) vergeleken met de publicatielijst: alleen 443 (portaal, VPN) en 25 (mail) open, zoals bedoeld.', '2026-12-09'],
    'edg-5': ['ja', 'VPN-configuratie: MFA verplicht via de IdP; externe scan: 3389, 445 en 22 dicht op alle publieke adressen.', '2026-12-09'],
    'edg-6': ['ja', 'IPS-profiel actief op WAN-interfaces; laatste signature-update 2026-12-10 04:12; testalarm gezien in de SIEM.', '2026-12-10'],
    'edg-7': ['nee', 'FortiOS 7.0.11 op vpn.polderzorg.nm.lab; de advisory voor CVE-2023-27997 vraagt 7.0.12 of hoger. Patch staat open sinds de vorige maand.', '2026-12-09', 'Direct gemeld aan de contactpersoon op 2026-12-09.'],
    'seg-1': ['ja', 'Netwerkontwerp v5 en switchconfiguratie: 7 VLAN\'s (servers, werkplekken, beheer, gast, medisch, IoT, printers).', '2026-12-10'],
    'seg-2': ['ja', 'Scan vanuit gast-VLAN en medisch VLAN naar 192.0.2.0/24: alles gefilterd behalve DNS en DHCP.', '2026-12-10'],
    'seg-3': ['deels', 'Regels tussen zones zijn er; werkplekken kunnen elkaar nog bereiken op 445 (host-firewall laat SMB toe).', '2026-12-10'],
    'seg-4': ['deels', 'Beheer-VLAN bestaat, maar 3 beheerders loggen nog in op servers vanaf hun gewone werkplek.', '2026-12-10'],
    'seg-5': ['nee', 'LLMNR en NBT-NS staan aan; met Responder in analysemodus binnen 20 minuten verzoeken gezien. SMBv1 is wel uit.', '2026-12-10', 'Zie bevinding LLMNR/NBT-NS.'],
    'seg-6': ['ja', 'Netwerktekening 2026-11-15 komt overeen met de scan, op 2 printers na.', '2026-12-10'],
    'seg-7': ['ja', 'Controller: bedrijfswifi WPA3-Enterprise met certificaten; gastwifi apart VLAN, client isolation aan.', '2026-12-08'],
    'end-1': ['ja', 'EDR-console 2026-12-10: 401 van 406 apparaten (98,8%); de 5 ontbrekende zijn uit gebruik genomen en uit de CMDB gehaald.', '2026-12-10'],
    'end-2': ['deels', 'Patchrapport november: werkplekken 97% binnen termijn; fs01 draait Windows Server 2012 R2 zonder ondersteuning (geaccepteerd risico tot Q1 2027).', '2026-12-10'],
    'end-3': ['ja', 'CIS-CAT op 10 servers: gemiddeld 88% naleving baseline; afwijkingen gedocumenteerd.', '2026-12-10'],
    'end-4': ['ja', 'Steekproef 20 werkplekken: geen gebruikers in lokale Administrators; Windows LAPS op 100% van de werkplekken.', '2026-12-10'],
    'end-5': ['ja', 'Intune-rapport: 214 van 214 laptops BitLocker aan; USB-opslag alleen versleuteld schrijfbaar.', '2026-12-10'],
    'end-6': ['ja', 'GPO Firewall-Baseline: aan voor alle profielen; steekproef 10 servers bevestigd.', '2026-12-10'],
    'end-7': ['deels', 'Macro\'s uit internetbestanden geblokkeerd (GPO); allowlisting alleen op kassasystemen, niet op werkplekken.', '2026-12-10'],
    'iam-1': ['ja', 'Conditional access-rapport: 0 gebruikers zonder MFA; VPN en portaal vragen MFA (getest met testaccount).', '2026-12-08'],
    'iam-2': ['ja', 'Alle 7 beheeraccounts hebben alleen FIDO2-sleutels als methode; andere methodes uitgeschakeld.', '2026-12-08'],
    'iam-3': ['deels', 'Aparte beheeraccounts aanwezig; Domain Admins heeft 5 leden waarvan 1 serviceaccount; geen just-in-time.', '2026-12-09'],
    'iam-4': ['ja', '12 uitdiensttredingen in Q4 naast AD: alle accounts binnen 1 werkdag uitgeschakeld; 0 accounts > 45 dagen inactief.', '2026-12-09'],
    'iam-5': ['ja', 'Domeinbeleid minimaal 14 tekens; audit op gelekte hashes: 2 van 391 wachtwoorden gevonden, beide gereset.', '2026-12-09'],
    'iam-6': ['nee', 'Kerberoast-test 2026-12-09: svc_backup gekraakt binnen 4 minuten (wachtwoord=Polder2024!), account is lid van Backup Operators.', '2026-12-09', 'Wachtwoord inmiddels gewijzigd; overstap naar gMSA gepland.'],
    'iam-7': ['ja', 'Herbeoordeling 2026-10: 31 rechten ingetrokken; beheerrechten per kwartaal, laatste 2026-12-01.', '2026-12-09'],
    'iam-8': ['ja', 'Test op standaardwachtwoorden bij 14 apparaten (printers, UPS, switches): geen standaardwachtwoord meer in gebruik.', '2026-12-09'],
    'app-1': ['ja', 'Ontwikkelproces v1.3; pull requests vereisen review (branch protection gecontroleerd); aparte omgevingen O/T/A/P.', '2026-12-11'],
    'app-2': ['ja', 'Pentest cliëntportaal 2026-12 (deze opdracht) en 2025-11; bevindingen 2025 alle opgelost.', '2026-12-11'],
    'app-3': ['ja', 'portaal.polderzorg.nm.lab achter WAF in blokkeermodus; testpayload werd geblokkeerd (request-id in verslag).', '2026-12-11'],
    'app-4': ['ja', 'Secret scan van 6 repositories: 0 actuele geheimen; pipeline heeft secret scanning als verplichte stap.', '2026-12-11'],
    'app-5': ['ja', 'SBOM per release; dependency-rapport: 0 kritieke, 2 hoge meldingen jonger dan 14 dagen.', '2026-12-11'],
    'app-6': ['ja', 'TLS-scan van 4 publieke hosts: alleen TLS 1.2 en 1.3; HSTS, CSP en Secure/HttpOnly-cookies aanwezig.', '2026-12-11'],
    'app-7': ['nee', 'IDOR in /api/dossiers/{id}: met testaccount B dossiers van testaccount A opvraagbaar. Geen rate limiting op deze API.', '2026-12-11', 'Zie bevinding IDOR.'],
    'dat-1': ['ja', 'Classificatieschema v2 en verwerkingsregister (34 verwerkingen) bijgewerkt op 2026-10-01; locaties bijzondere gegevens bekend.', '2026-12-11'],
    'dat-2': ['ja', 'Rechten op share Dossiers en de EPD-rollen gecontroleerd: alleen zorgteams, steekproef 15 accounts zonder afwijking.', '2026-12-11'],
    'dat-3': ['ja', 'TDE aan op de EPD-database; back-ups AES-256 versleuteld; sleutels in een HSM-kluis bij de back-upleverancier.', '2026-12-11'],
    'dat-4': ['ja', 'Back-upschema: dagelijks naar lokaal, kopie naar tweede locatie, wekelijks naar immutable opslag; controlerapport november: 0 fouten.', '2026-12-11'],
    'dat-5': ['ja', 'Immutable opslag met 30 dagen object lock; verwijderpoging met domeinbeheeraccount geweigerd (logregel in verslag).', '2026-12-11'],
    'dat-6': ['ja', 'Hersteltest 2026-11-20: EPD-database teruggezet in 3 uur 10 minuten (RTO 4 uur), dataverlies 6 uur (RPO 24 uur).', '2026-12-11'],
    'dat-7': ['ja', 'Bewaarbeleid v1.1; steekproef: dossiers ouder dan bewaartermijn verwijderd volgens de jaarlijkse opschoonronde.', '2026-12-11'],
    'cld-1': ['ja', 'SaaS-overzicht (19 diensten) naast IdP-aanmeldingen en facturen: 1 onbekende dienst gevonden en opgenomen.', '2026-12-07'],
    'cld-2': ['ja', 'Microsoft Secure Score 74%; openstaande aanbevelingen hebben een eigenaar en datum.', '2026-12-07'],
    'cld-3': ['ja', 'Rapport anonieme deellinks: 0 actief; storage accounts: publieke toegang uitgeschakeld.', '2026-12-07'],
    'cld-4': ['ja', 'Unified audit log aan, 180 dagen bewaard, doorgestuurd naar de SIEM (voorbeeldmelding 2026-12-07).', '2026-12-07'],
    'cld-5': ['ja', '', ''],
    'cld-6': ['ja', 'Conditional access: alleen beheerde apparaten voor e-mail en SharePoint; legacy-authenticatie geblokkeerd (0 aanmeldingen in 30 dagen).', '2026-12-07'],
    'mal-1': ['ja', 'TXT-record polderzorg.nm.lab: één SPF-record, -all, 6 lookups.', '2026-12-06'],
    'mal-2': ['ja', 'DKIM-selectors s1 en s2 (2048 bit) voor beide verzendende diensten; testmail dkim=pass.', '2026-12-06'],
    'mal-3': ['ja', 'DMARC p=reject sinds 2026-11-25 (was p=none, zie bevinding); rua-rapporten worden wekelijks gelezen.', '2026-12-06'],
    'mal-4': ['ja', 'Mailfilter met sandboxing; EICAR-testbestand en .iso-bijlage geblokkeerd.', '2026-12-06'],
    'mal-5': ['ja', 'DNSSEC valideert (AD-vlag); registrar-account met MFA en registrar lock aan.', '2026-12-06'],
    'mal-6': ['ja', 'Resolver met dreigingsfeed; testdomein werd geblokkeerd.', '2026-12-06'],
    'mal-7': ['nee', 'Geen open relay. Wel: AXFR van ns2.polderzorg.nm.lab (198.51.100.53) gaf vanaf internet de hele zone.', '2026-12-06'],
    'mon-1': ['ja', 'SIEM-bronnenlijst: AD, firewall, EDR, VPN, M365, EPD; bewaartermijn 180 dagen.', '2026-12-12'],
    'mon-2': ['ja', 'SOC-contract 24/7 met reactietijd 30 minuten voor hoog; testalarm 2026-12-12 02:14 binnen 12 minuten opgepakt.', '2026-12-12'],
    'mon-3': ['ja', '42 use cases gekoppeld aan ATT&CK; laatste testronde 2026-10 (purple team).', '2026-12-12'],
    'mon-4': ['ja', 'NTP via de domeincontrollers; steekproef 10 systemen: afwijking onder 1 seconde.', '2026-12-12'],
    'mon-5': ['ja', 'Incidentresponsplan v4.0 (2026-09) met rollen, 24/7-nummers en meldplichten AP en NIS2.', '2026-12-12'],
    'mon-6': ['ja', 'Tabletop-oefening ransomware 2026-06-18 met directie; 7 verbeterpunten, 6 afgerond.', '2026-12-12'],
    'mon-7': ['ja', 'Kerberoast-poging en Responder-analyse van deze test zijn binnen 25 minuten door het SOC gemeld (ticket SOC-8812).', '2026-12-12'],
  };
  function loadDemo() {
    const e = { id: uid(), name: 'Beveiligingsstatus Polderzorg (voorbeeld)', client: 'Polderzorg B.V.', start: today(), from: '2026-12-01', to: '2026-12-12', type: 'grey', srcip: '203.0.113.50', contact: 'J. Bakker, ICT-manager (fictief)', emergency: '', checks: {},
      notes: 'Fictieve voorbeeldopdracht om de beveiligingsstatus per laag te laten zien. Domeinen eindigen op .nm.lab; IP-adressen zijn documentatieadressen.',
      scope: ['polderzorg.nm.lab', '*.polderzorg.nm.lab', '192.0.2.0/24', '198.51.100.0/24', '!198.51.100.1'],
      hosts: [{ ip: '198.51.100.10', name: 'vpn.polderzorg.nm.lab', os: 'FortiOS 7.0.11', ports: '443' }, { ip: '192.0.2.20', name: 'portaal.polderzorg.nm.lab', os: 'Ubuntu 22.04', ports: '22, 443, 8080, 8443' }, { ip: '192.0.2.10', name: 'dc01.polderzorg.nm.lab', os: 'Windows Server 2022', ports: '53, 88, 389, 445' }, { ip: '192.0.2.30', name: 'ws030.polderzorg.nm.lab', os: 'Windows 11', ports: '139, 445' }, { ip: '192.0.2.40', name: 'fs01.polderzorg.nm.lab', os: 'Windows Server 2012 R2', ports: '445' }, { ip: '198.51.100.53', name: 'ns2.polderzorg.nm.lab', os: 'Linux', ports: '53' }],
      findings: [
        { id: uid(), title: 'Kerberoastbaar serviceaccount svc_backup met zwak wachtwoord', cvss: '8.1', vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N', host: 'dc01.polderzorg.nm.lab', status: 'Open', layer: 'iam', desc: 'Het serviceaccount heeft een SPN en een wachtwoord uit een woordenlijst.', impact: 'Wie een gewoon account heeft, kan via dit account back-ups lezen en zo bij alle dossiers.', fix: 'Gebruik een gMSA of een willekeurig wachtwoord van 30+ tekens, en haal het account uit Backup Operators.' },
        { id: uid(), title: 'IDOR in cliëntportaal: dossiers van andere cliënten opvraagbaar', cvss: '7.7', vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:C/C:H/I:N/A:N', host: 'portaal.polderzorg.nm.lab', status: 'Gemeld', desc: 'Het endpoint /api/dossiers/{id} controleert niet of het dossier bij de ingelogde cliënt hoort.', impact: 'Iedere cliënt met een account kan de dossiers van alle ongeveer 9.000 andere cliënten opvragen.', fix: 'Controleer per verzoek of het object bij de gebruiker hoort; voeg rate limiting toe.' },
        { id: uid(), title: 'LLMNR en NBT-NS actief: hashes onderschept met Responder', cvss: '6.5', host: '192.0.2.0/24', status: 'Open', desc: 'Naamomzetting via LLMNR en NBT-NS staat aan.', impact: 'Een aanvaller in het netwerk kan wachtwoordhashes van medewerkers onderscheppen.', fix: 'Zet LLMNR en NBT-NS uit via GPO en DHCP.' },
        { id: uid(), title: 'DMARC staat op p=none', cvss: '4.3', host: 'polderzorg.nm.lab', status: 'Opgelost', layer: 'mail', desc: 'Het DMARC-beleid vroeg ontvangers niets te doen met mail die niet klopt.', impact: 'Iedereen kon mail versturen die van Polderzorg lijkt te komen.', fix: 'Zet DMARC op p=reject na controle van de rapporten.' },
      ],
    };
    const controls = {};
    Object.entries(DEMO).forEach(([id, [status, evidence, date, note]]) => { controls[id] = cleanCtrl({ status, evidence, date, by: evidence || date ? DEMO_BY : '', note: note || '' }); });
    const p = { controls, vulns: [], scope: { from: '2026-12-01', to: '2026-12-12', basis: 'CIS Controls v8 (IG2) en ISO/IEC 27001:2022 Annex A', incl: 'Kantoor Zwolle (hoofdlocatie)\nInternetrand en VPN: 198.51.100.0/24\nInterne netwerken: 192.0.2.0/24\nMicrosoft 365-tenant polderzorg.nm.lab\nCliëntportaal portaal.polderzorg.nm.lab', excl: 'Fysieke beveiliging (volgt in het voorjaar van 2027)\nLocaties Kampen en Deventer\nHet EPD van de leverancier (eigen pentest van de leverancier)' }, history: [] };
    const res = parseScanCsv(DEMO_CSV, {}); mergeVulns(p, res.items, res.format);
    p.vulns.forEach((v) => { v.first = '2026-12-09'; v.date = '2026-12-09'; });
    const win = p.vulns.find((v) => /2012 R2/.test(v.name)); if (win) { win.status = 'Geaccepteerd risico'; win.date = '2026-12-11'; win.note = 'Uitfasering gepland in Q1 2027; fs01 staat in een eigen VLAN zonder internettoegang. Besluit ICT-manager 2026-12-11.'; }
    const icmp = p.vulns.find((v) => /ICMP Timestamp/.test(v.name)); if (icmp) { icmp.status = 'Opgelost'; icmp.date = '2026-12-12'; }
    e.posture = p;
    // Twee eerdere momentopnamen: dezelfde opdracht in een eerdere, zwakkere staat.
    const earlier = (every, date, untested) => {
      const q = JSON.parse(JSON.stringify(p));
      Object.keys(q.controls).forEach((id, i) => { if (i % every === 0 && q.controls[id].status === 'ja') q.controls[id].status = i % (every * 2) === 0 ? 'nee' : 'deels'; if (untested.includes(CTRL[id] && CTRL[id].layer)) delete q.controls[id]; });
      q.controls['mal-3'] = cleanCtrl({ status: 'nee', evidence: 'DMARC p=none', date });
      q.vulns.forEach((v) => { v.status = 'Open'; });
      const fs = e.findings.map((f) => Object.assign({}, f, { status: 'Open' }));
      return snapshotOf(e, q, date, fs);
    };
    p.history = [earlier(3, '2026-06-16', ['cloud', 'mon']), earlier(5, '2026-09-22', [])];
    hq().eng.push(e); save();
    return e;
  }

  // =====================================================================
  //  Router
  // =====================================================================
  function render(arg) {
    const parts = String(arg || '').split('/');
    const e = parts[0] ? hq().eng.find((x) => x.id === parts[0]) : null;
    if (!e) { renderList(); return; }
    if (parts[1] === 'klant') renderClient(e); else renderEditor(e);
  }

  CS.hqStatus = { render, LAYERS, STATUS, score: (e) => scoreAll(e), snapshot: (e) => snapshotOf(e, P(e)), suggestLayer, parseScanCsv, maskSecrets, loadDemo, toMarkdown, toJson, DEMO_CSV, DISCLAIMER };
})();
