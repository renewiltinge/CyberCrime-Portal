/* ======================================================================
   NineMinds Cyber Dojo — Hacker HQ, bestanden en forensie
   Twee labs die op een bestand van de gebruiker werken, volledig lokaal:
   - exifview: metadata lezen in ExifTool-stijl (JPEG/EXIF/XMP/ICC/IPTC,
               PNG, PDF, Office Open XML en OpenDocument), met een
               privacy-samenvatting, tijdlijn en "metadata wissen" voor JPEG.
   - hexedit:  hex-editor met virtueel scrollen, overschrijven, ongedaan
               maken, zoeken met jokertekens, inspectiepaneel, magic bytes,
               entropie en strings.
   Er gaat niets het netwerk op en er worden geen bibliotheken geladen. De
   bestanden worden met FileReader gelezen en alleen in het geheugen bewerkt.
   Elke lezer is begrensd: geen lus kan oneindig lopen en er wordt nooit
   buiten het bestand gelezen. De pure functies staan op CS.hackerData.
   ====================================================================== */
(function () {
  'use strict';
  const CS = window.CS;
  const { el } = CS.util;
  CS.hackerData = CS.hackerData || {};
  const HD = CS.hackerData;

  const LIMIT_META = 25 * 1024 * 1024;
  const LIMIT_HEX = 10 * 1024 * 1024;
  const ZIP_ENTRY_CAP = 8 * 1024 * 1024;

  // =====================================================================
  //  Bytes lezen, veilig
  // =====================================================================
  function toU8(x) {
    if (x == null) return new Uint8Array(0);
    if (ArrayBuffer.isView(x)) return new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
    if (Object.prototype.toString.call(x) === '[object ArrayBuffer]') return new Uint8Array(x);
    if (typeof x === 'string') { const a = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) a[i] = x.charCodeAt(i) & 255; return a; }
    return Uint8Array.from(x);
  }
  const inRange = (b, o, n) => Number.isFinite(o) && Number.isFinite(n) && o >= 0 && n >= 0 && o + n <= b.length;
  const be16 = (b, o) => (inRange(b, o, 2) ? (b[o] << 8) | b[o + 1] : -1);
  const be32 = (b, o) => (inRange(b, o, 4) ? ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0 : -1);
  const le16 = (b, o) => (inRange(b, o, 2) ? b[o] | (b[o + 1] << 8) : -1);
  const le32 = (b, o) => (inRange(b, o, 4) ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0 : -1);
  function latin1(b, s, e) {
    s = Math.max(0, s | 0); e = Math.min(b.length, e == null ? b.length : e);
    let out = '';
    for (let i = s; i < e; i += 8192) out += String.fromCharCode.apply(null, b.subarray(i, Math.min(e, i + 8192)));
    return out;
  }
  function utf8(b, s, e) {
    s = Math.max(0, s | 0); e = Math.min(b.length, e == null ? b.length : e);
    if (e <= s) return '';
    try { return new TextDecoder('utf-8').decode(b.subarray(s, e)); } catch (x) { return latin1(b, s, e); }
  }
  function utf16(b, s, e, le) {
    s = Math.max(0, s | 0); e = Math.min(b.length, e == null ? b.length : e);
    let out = '';
    for (let i = s; i + 1 < e && out.length < 65536; i += 2) {
      const c = le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1];
      if (c === 0) break;
      out += String.fromCharCode(c);
    }
    return out;
  }
  const startsWith = (b, off, sig) => {
    if (typeof sig === 'string') { if (!inRange(b, off, sig.length)) return false; for (let i = 0; i < sig.length; i++) if (b[off + i] !== (sig.charCodeAt(i) & 255)) return false; return true; }
    if (!inRange(b, off, sig.length)) return false; for (let i = 0; i < sig.length; i++) if (sig[i] != null && b[off + i] !== sig[i]) return false; return true;
  };
  const hex2 = (n) => (n & 255).toString(16).padStart(2, '0');
  const hexOff = (n, w) => '0x' + n.toString(16).toUpperCase().padStart(w || 8, '0');
  const cleanStr = (s) => String(s).replace(/\0+$/, '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '').trim();
  const fmtBytes = (n) => (n < 1024 ? n + ' bytes' : n < 1048576 ? (n / 1024).toFixed(1).replace('.', ',') + ' kB' : (n / 1048576).toFixed(2).replace('.', ',') + ' MB');
  function indexOfBytes(b, sig, from, to) {
    const s = typeof sig === 'string' ? toU8(sig) : sig; to = Math.min(b.length, to == null ? b.length : to);
    if (!s.length) return -1;
    for (let i = Math.max(0, from | 0); i + s.length <= to; i++) {
      i = b.indexOf(s[0], i); if (i < 0 || i + s.length > to) return -1;
      let ok = true; for (let j = 1; j < s.length; j++) if (b[i + j] !== s[j]) { ok = false; break; }
      if (ok) return i;
    }
    return -1;
  }
  function lastIndexOfBytes(b, sig, from) {
    const s = typeof sig === 'string' ? toU8(sig) : sig;
    for (let i = Math.min(from == null ? b.length - s.length : from, b.length - s.length); i >= 0; i--) {
      i = b.lastIndexOf(s[0], i); if (i < 0) return -1;
      let ok = true; for (let j = 1; j < s.length; j++) if (b[i + j] !== s[j]) { ok = false; break; }
      if (ok) return i;
    }
    return -1;
  }
  const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b, s, e) { let c = 0xffffffff; for (let i = s; i < e; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

  // Uitpakken met de ingebouwde DecompressionStream, begrensd tegen zip-bommen.
  async function inflate(data, format, cap) {
    if (typeof DecompressionStream !== 'function') throw new Error('Je browser kan niet uitpakken (DecompressionStream ontbreekt).');
    let ds;
    try { ds = new DecompressionStream(format); } catch (e) { throw new Error('Je browser kent het formaat ' + format + ' niet.'); }
    const w = ds.writable.getWriter();
    w.write(data).catch(() => {}); w.close().catch(() => {});
    const r = ds.readable.getReader(); const parts = []; let total = 0;
    for (;;) {
      const { done, value } = await r.read();
      if (done) break;
      total += value.length;
      if (total > cap) { try { r.cancel(); } catch (e) { /* al gestopt */ } throw new Error('Uitgepakt groter dan ' + fmtBytes(cap) + ': overgeslagen.'); }
      parts.push(value);
    }
    const out = new Uint8Array(total); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; });
    return out;
  }

  // =====================================================================
  //  Magic bytes: wat is dit bestand echt?
  // =====================================================================
  const M = (id, name, ext, test, note) => ({ id, name, ext, test, note });
  const MAGIC = [
    M('png', 'PNG-afbeelding', ['png'], (b) => startsWith(b, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    M('jpeg', 'JPEG-afbeelding', ['jpg', 'jpeg', 'jpe', 'jfif'], (b) => startsWith(b, 0, [0xff, 0xd8, 0xff])),
    M('gif', 'GIF-afbeelding', ['gif'], (b) => startsWith(b, 0, 'GIF87a') || startsWith(b, 0, 'GIF89a')),
    M('webp', 'WebP-afbeelding', ['webp'], (b) => startsWith(b, 0, 'RIFF') && startsWith(b, 8, 'WEBP')),
    M('wav', 'WAV-audio', ['wav'], (b) => startsWith(b, 0, 'RIFF') && startsWith(b, 8, 'WAVE')),
    M('avi', 'AVI-video', ['avi'], (b) => startsWith(b, 0, 'RIFF') && startsWith(b, 8, 'AVI ')),
    M('tiff', 'TIFF-afbeelding (ook veel RAW-formaten)', ['tif', 'tiff', 'dng', 'nef', 'cr2', 'arw'], (b) => startsWith(b, 0, [0x49, 0x49, 0x2a, 0x00]) || startsWith(b, 0, [0x4d, 0x4d, 0x00, 0x2a])),
    M('bmp', 'BMP-afbeelding', ['bmp', 'dib'], (b) => startsWith(b, 0, 'BM') && b.length > 26 && le32(b, 14) >= 12 && le32(b, 14) <= 124),
    M('ico', 'Windows-pictogram (ICO)', ['ico'], (b) => startsWith(b, 0, [0, 0, 1, 0]) && le16(b, 4) > 0 && le16(b, 4) < 256),
    M('cur', 'Windows-cursor (CUR)', ['cur'], (b) => startsWith(b, 0, [0, 0, 2, 0]) && le16(b, 4) > 0 && le16(b, 4) < 256),
    M('psd', 'Photoshop-document', ['psd'], (b) => startsWith(b, 0, '8BPS')),
    M('pdf', 'PDF-document', ['pdf'], (b) => indexOfBytes(b, '%PDF-', 0, 1024) >= 0),
    M('ps', 'PostScript', ['ps', 'eps'], (b) => startsWith(b, 0, '%!PS')),
    M('docx', 'Word-document (Office Open XML)', ['docx', 'docm', 'dotx', 'dotm'], (b) => startsWith(b, 0, 'PK\x03\x04') && zipHas(b, 'word/')),
    M('xlsx', 'Excel-werkmap (Office Open XML)', ['xlsx', 'xlsm', 'xltx', 'xltm'], (b) => startsWith(b, 0, 'PK\x03\x04') && zipHas(b, 'xl/')),
    M('pptx', 'PowerPoint-presentatie (Office Open XML)', ['pptx', 'pptm', 'potx', 'ppsx'], (b) => startsWith(b, 0, 'PK\x03\x04') && zipHas(b, 'ppt/')),
    M('odf', 'OpenDocument (LibreOffice)', ['odt', 'ods', 'odp', 'odg'], (b) => startsWith(b, 0, 'PK\x03\x04') && startsWith(b, 30, 'mimetypeapplication/vnd.oasis.opendocument')),
    M('epub', 'EPUB-boek', ['epub'], (b) => startsWith(b, 0, 'PK\x03\x04') && startsWith(b, 30, 'mimetypeapplication/epub')),
    M('apk', 'Android-app (APK)', ['apk'], (b) => startsWith(b, 0, 'PK\x03\x04') && zipHas(b, 'AndroidManifest.xml')),
    M('jar', 'Java-archief (JAR)', ['jar', 'war', 'ear'], (b) => startsWith(b, 0, 'PK\x03\x04') && zipHas(b, 'META-INF/MANIFEST.MF')),
    M('zip', 'ZIP-archief', ['zip'], (b) => startsWith(b, 0, 'PK\x03\x04') || startsWith(b, 0, 'PK\x05\x06') || startsWith(b, 0, 'PK\x07\x08')),
    M('gzip', 'gzip-gecomprimeerd', ['gz', 'tgz'], (b) => startsWith(b, 0, [0x1f, 0x8b, 0x08])),
    M('bzip2', 'bzip2-gecomprimeerd', ['bz2'], (b) => startsWith(b, 0, 'BZh') && b[3] >= 0x31 && b[3] <= 0x39),
    M('xz', 'xz-gecomprimeerd', ['xz'], (b) => startsWith(b, 0, [0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00])),
    M('zstd', 'Zstandard-gecomprimeerd', ['zst'], (b) => startsWith(b, 0, [0x28, 0xb5, 0x2f, 0xfd])),
    M('lz4', 'LZ4-gecomprimeerd', ['lz4'], (b) => startsWith(b, 0, [0x04, 0x22, 0x4d, 0x18])),
    M('7z', '7-Zip-archief', ['7z'], (b) => startsWith(b, 0, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])),
    M('rar', 'RAR-archief', ['rar'], (b) => startsWith(b, 0, 'Rar!\x1a\x07')),
    M('cab', 'Windows-cabinet (CAB)', ['cab'], (b) => startsWith(b, 0, 'MSCF')),
    M('deb', 'Debian-pakket', ['deb'], (b) => startsWith(b, 0, '!<arch>\ndebian')),
    M('ar', 'ar-archief (statische bibliotheek)', ['a', 'lib'], (b) => startsWith(b, 0, '!<arch>\n')),
    M('rpm', 'RPM-pakket', ['rpm'], (b) => startsWith(b, 0, [0xed, 0xab, 0xee, 0xdb])),
    M('tar', 'tar-archief', ['tar'], (b) => startsWith(b, 257, 'ustar')),
    M('iso', 'ISO 9660-schijfkopie', ['iso'], (b) => startsWith(b, 0x8001, 'CD001') || startsWith(b, 0x8801, 'CD001') || startsWith(b, 0x9001, 'CD001')),
    M('elf', 'ELF-programma (Linux/Unix)', ['', 'elf', 'so', 'o', 'bin'], (b) => startsWith(b, 0, [0x7f, 0x45, 0x4c, 0x46])),
    M('pe', 'Windows-programma of DLL (PE)', ['exe', 'dll', 'sys', 'scr', 'cpl', 'ocx', 'efi'], (b) => startsWith(b, 0, 'MZ') && startsWith(b, le32(b, 0x3c), 'PE\0\0')),
    M('mz', 'DOS-programma (MZ, geen PE-kop)', ['exe', 'com'], (b) => startsWith(b, 0, 'MZ')),
    M('macho', 'Mach-O-programma (macOS/iOS)', ['', 'dylib', 'bundle'], (b) => [[0xfe, 0xed, 0xfa, 0xce], [0xce, 0xfa, 0xed, 0xfe], [0xfe, 0xed, 0xfa, 0xcf], [0xcf, 0xfa, 0xed, 0xfe]].some((s) => startsWith(b, 0, s))),
    M('class', 'Java-klasse (bytecode)', ['class'], (b) => startsWith(b, 0, [0xca, 0xfe, 0xba, 0xbe]) && be16(b, 6) >= 45 && be16(b, 6) < 100),
    M('machofat', 'Mach-O universal binary', [''], (b) => startsWith(b, 0, [0xca, 0xfe, 0xba, 0xbe]) && be32(b, 4) > 0 && be32(b, 4) < 20),
    M('dex', 'Android Dalvik-code (DEX)', ['dex'], (b) => startsWith(b, 0, 'dex\n')),
    M('wasm', 'WebAssembly', ['wasm'], (b) => startsWith(b, 0, [0x00, 0x61, 0x73, 0x6d])),
    M('sqlite', 'SQLite-database', ['sqlite', 'db', 'sqlite3', 'db3'], (b) => startsWith(b, 0, 'SQLite format 3\0')),
    M('pcap', 'Netwerkopname (pcap)', ['pcap', 'cap'], (b) => [[0xd4, 0xc3, 0xb2, 0xa1], [0xa1, 0xb2, 0xc3, 0xd4], [0x4d, 0x3c, 0xb2, 0xa1], [0xa1, 0xb2, 0x3c, 0x4d]].some((s) => startsWith(b, 0, s))),
    M('pcapng', 'Netwerkopname (pcapng)', ['pcapng'], (b) => startsWith(b, 0, [0x0a, 0x0d, 0x0d, 0x0a])),
    M('mp3', 'MP3-audio (ID3-tag)', ['mp3'], (b) => startsWith(b, 0, 'ID3') || startsWith(b, 0, [0xff, 0xfb]) || startsWith(b, 0, [0xff, 0xf3])),
    M('flac', 'FLAC-audio', ['flac'], (b) => startsWith(b, 0, 'fLaC')),
    M('ogg', 'Ogg-media', ['ogg', 'oga', 'ogv', 'opus'], (b) => startsWith(b, 0, 'OggS')),
    M('heic', 'HEIC/HEIF-afbeelding', ['heic', 'heif'], (b) => startsWith(b, 4, 'ftyp') && /^(heic|heix|mif1|msf1|hevc)/.test(latin1(b, 8, 12))),
    M('avif', 'AVIF-afbeelding', ['avif'], (b) => startsWith(b, 4, 'ftypavif')),
    M('mp4', 'MP4/MOV-video (ftyp)', ['mp4', 'm4a', 'm4v', 'mov', '3gp'], (b) => startsWith(b, 4, 'ftyp')),
    M('mkv', 'Matroska/WebM-video', ['mkv', 'webm', 'mka'], (b) => startsWith(b, 0, [0x1a, 0x45, 0xdf, 0xa3])),
    M('midi', 'MIDI-muziek', ['mid', 'midi'], (b) => startsWith(b, 0, 'MThd')),
    M('ole', 'Oud Office-bestand of MSI (OLE/CFB)', ['doc', 'xls', 'ppt', 'msi', 'msg'], (b) => startsWith(b, 0, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])),
    M('rtf', 'RTF-document', ['rtf'], (b) => startsWith(b, 0, '{\\rtf')),
    M('lnk', 'Windows-snelkoppeling (LNK)', ['lnk'], (b) => startsWith(b, 0, [0x4c, 0, 0, 0, 0x01, 0x14, 0x02, 0])),
    M('evtx', 'Windows-gebeurtenislog (EVTX)', ['evtx'], (b) => startsWith(b, 0, 'ElfFile\0')),
    M('regf', 'Windows-register (hive)', ['dat', 'hiv', ''], (b) => startsWith(b, 0, 'regf')),
    M('kdbx', 'KeePass-wachtwoordkluis', ['kdbx'], (b) => startsWith(b, 0, [0x03, 0xd9, 0xa2, 0x9a])),
    M('vmdk', 'VMware-schijf (VMDK)', ['vmdk'], (b) => startsWith(b, 0, 'KDMV')),
    M('vhdx', 'Hyper-V-schijf (VHDX)', ['vhdx'], (b) => startsWith(b, 0, 'vhdxfile')),
    M('qcow', 'QEMU-schijf (qcow)', ['qcow2', 'qcow'], (b) => startsWith(b, 0, 'QFI\xfb')),
    M('woff', 'Webfont (WOFF)', ['woff'], (b) => startsWith(b, 0, 'wOFF')),
    M('woff2', 'Webfont (WOFF2)', ['woff2'], (b) => startsWith(b, 0, 'wOF2')),
    M('otf', 'OpenType-lettertype', ['otf'], (b) => startsWith(b, 0, 'OTTO')),
    M('ttf', 'TrueType-lettertype', ['ttf'], (b) => startsWith(b, 0, [0, 1, 0, 0, 0])),
    M('swf', 'Flash (SWF)', ['swf'], (b) => startsWith(b, 0, 'FWS') || startsWith(b, 0, 'CWS') || startsWith(b, 0, 'ZWS')),
    M('pem', 'PEM-sleutel of -certificaat (tekst)', ['pem', 'crt', 'key', 'cer'], (b) => startsWith(b, 0, '-----BEGIN ')),
    M('script', 'Script met shebang (#!)', ['sh', 'py', 'pl', ''], (b) => startsWith(b, 0, '#!')),
    M('xml', 'XML-document', ['xml', 'svg', 'plist', 'xaml'], (b) => startsWith(b, 0, '<?xml') || startsWith(b, 3, '<?xml')),
    M('html', 'HTML-pagina', ['html', 'htm'], (b) => /^\s*(<!doctype html|<html)/i.test(latin1(b, 0, 64))),
    M('utf16', 'Tekst (UTF-16 met BOM)', ['txt', 'csv', 'log', 'reg'], (b) => startsWith(b, 0, [0xff, 0xfe]) || startsWith(b, 0, [0xfe, 0xff])),
    M('utf8bom', 'Tekst (UTF-8 met BOM)', ['txt', 'csv', 'log', 'json', 'xml'], (b) => startsWith(b, 0, [0xef, 0xbb, 0xbf])),
  ];
  function zipHas(b, name) {
    const head = indexOfBytes(b, name, 0, Math.min(b.length, 65536));
    if (head >= 0) return true;
    return b.length > 65536 && indexOfBytes(b, name, b.length - 65536) >= 0;
  }
  /** Herkent het bestandstype aan de eerste bytes. */
  function magic(input) {
    const b = toU8(input);
    if (!b.length) return { id: 'empty', name: 'Leeg bestand', ext: [] };
    for (const m of MAGIC) { let ok = false; try { ok = m.test(b); } catch (e) { ok = false; } if (ok) return { id: m.id, name: m.name, ext: m.ext.slice() }; }
    let printable = 0; const n = Math.min(b.length, 4096);
    for (let i = 0; i < n; i++) { const c = b[i]; if (c === 9 || c === 10 || c === 13 || (c >= 32 && c < 127) || c >= 0xc2) printable++; }
    if (printable / n > 0.95) return { id: 'text', name: 'Platte tekst (geen handtekening)', ext: ['txt', 'csv', 'log', 'json', 'md', 'js', 'css', 'conf', 'ini', 'yml', 'yaml', 'svg', 'html', 'xml'] };
    return { id: 'unknown', name: 'Onbekend binair formaat', ext: [] };
  }
  function extMismatch(name, m) {
    const ext = (/\.([A-Za-z0-9]{1,8})$/.exec(String(name || '')) || [])[1];
    if (!ext || !m || !m.ext || !m.ext.length || ['unknown', 'empty', 'text'].includes(m.id)) return null;
    const e = ext.toLowerCase();
    if (m.ext.includes(e)) return null;
    if (m.id === 'zip' && ['docx', 'xlsx', 'pptx', 'jar', 'apk', 'odt', 'epub', 'xpi', 'kmz', 'ipa', 'nupkg', 'vsix', 'whl'].includes(e)) return null;
    if (m.id === 'mz' && ['exe', 'dll'].includes(e)) return null;
    return 'De extensie .' + e + ' past niet bij de inhoud: dit is een ' + m.name + '. Bestanden met een verkeerde extensie zijn een klassiek trucje om iets langs een filter te krijgen, of om iets te verbergen.';
  }

  // Extra uitleg voor programma's: waar staat de PE-kop, welke architectuur?
  function exeDetails(input) {
    const b = toU8(input); const out = [];
    if (startsWith(b, 0, 'MZ')) {
      const pe = le32(b, 0x3c);
      if (startsWith(b, pe, 'PE\0\0')) {
        const mach = le16(b, pe + 4); const nsec = le16(b, pe + 6); const ts = le32(b, pe + 8); const ch = le16(b, pe + 22); const opt = le16(b, pe + 24);
        const MACH = { 0x14c: 'x86 (32-bit)', 0x8664: 'x64 (64-bit)', 0xaa64: 'ARM64', 0x1c0: 'ARM', 0x1c4: 'ARM Thumb-2' };
        out.push(['PE-kop op', hexOff(pe) + ' (e_lfanew, het getal op 0x3C)']);
        out.push(['Architectuur', MACH[mach] || hexOff(mach, 4)]);
        out.push(['Soort', (ch & 0x2000 ? 'DLL' : 'Programma (EXE)') + (opt === 0x20b ? ', PE32+' : opt === 0x10b ? ', PE32' : '')]);
        out.push(['Secties', String(nsec)]);
        if (ts) out.push(['Bouwtijd (TimeDateStamp)', new Date(ts * 1000).toISOString().replace('T', ' ').replace('.000Z', ' UTC') + ' (kan vervalst of een hash zijn)']);
      } else out.push(['PE-kop', 'niet gevonden: alleen een DOS-kop']);
    } else if (startsWith(b, 0, [0x7f, 0x45, 0x4c, 0x46])) {
      const cls = b[4] === 2 ? '64-bit' : b[4] === 1 ? '32-bit' : '?'; const le = b[5] === 1;
      const ty = le ? le16(b, 16) : be16(b, 16); const mach = le ? le16(b, 18) : be16(b, 18);
      const TY = { 1: 'objectbestand', 2: 'programma', 3: 'gedeelde bibliotheek of PIE', 4: 'core dump' };
      const MA = { 3: 'x86', 0x3e: 'x86-64', 0x28: 'ARM', 0xb7: 'AArch64', 0xf3: 'RISC-V', 8: 'MIPS' };
      out.push(['Klasse', cls + ', ' + (le ? 'little-endian' : 'big-endian')], ['Soort', TY[ty] || String(ty)], ['Architectuur', MA[mach] || String(mach)]);
    }
    return out;
  }

  // Data na het logische einde: verstopt achter een afbeelding, archief of pdf.
  function trailingData(input) {
    const b = toU8(input); const m = magic(b);
    let end = -1, marker = '';
    if (m.id === 'png') {
      let p = 8;
      for (let i = 0; i < 100000 && p + 12 <= b.length; i++) {
        const len = be32(b, p); if (len < 0 || p + 12 + len > b.length) break;
        if (startsWith(b, p + 4, 'IEND')) { end = p + 12 + len; marker = 'IEND-chunk'; break; }
        p += 12 + len;
      }
    } else if (m.id === 'jpeg') { const r = parseJpeg(b); if (r.eoi > 0) { end = r.eoi; marker = 'EOI-marker (FF D9)'; } }
    else if (m.id === 'gif') { if (b[b.length - 1] !== 0x3b) { const i = lastIndexOfBytes(b, [0x00, 0x3b]); if (i > 0) { end = i + 2; marker = 'GIF-einde (3B)'; } } }
    else if (['zip', 'docx', 'xlsx', 'pptx', 'odf', 'jar', 'apk', 'epub'].includes(m.id)) {
      const e = lastIndexOfBytes(b, 'PK\x05\x06', b.length - 22);
      if (e >= 0) { end = e + 22 + Math.max(0, le16(b, e + 20)); marker = 'einde van de centrale map (EOCD)'; }
    } else if (m.id === 'pdf') {
      const e = lastIndexOfBytes(b, '%%EOF');
      if (e >= 0) { end = e + 5; while (end < b.length && (b[end] === 0x0d || b[end] === 0x0a || b[end] === 0x20)) end++; marker = 'laatste %%EOF'; }
    }
    if (end > 0 && end < b.length) return { offset: end, length: b.length - end, marker };
    return null;
  }

  // =====================================================================
  //  EXIF (TIFF-structuur)
  // =====================================================================
  const T_SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8, 4];
  const TAGS_IFD0 = { 0x000b: 'ProcessingSoftware', 0x0100: 'ImageWidth', 0x0101: 'ImageHeight', 0x0103: 'Compression', 0x010e: 'ImageDescription', 0x010f: 'Make', 0x0110: 'Model', 0x0112: 'Orientation', 0x011a: 'XResolution', 0x011b: 'YResolution', 0x0128: 'ResolutionUnit', 0x0131: 'Software', 0x0132: 'ModifyDate', 0x013b: 'Artist', 0x013c: 'HostComputer', 0x0201: 'ThumbnailOffset', 0x0202: 'ThumbnailLength', 0x0213: 'YCbCrPositioning', 0x4746: 'Rating', 0x8298: 'Copyright', 0x9c9b: 'XPTitle', 0x9c9c: 'XPComment', 0x9c9d: 'XPAuthor', 0x9c9e: 'XPKeywords', 0x9c9f: 'XPSubject', 0xa431: 'SerialNumber' };
  const TAGS_EXIF = { 0x829a: 'ExposureTime', 0x829d: 'FNumber', 0x8822: 'ExposureProgram', 0x8827: 'ISO', 0x8830: 'SensitivityType', 0x9000: 'ExifVersion', 0x9003: 'DateTimeOriginal', 0x9004: 'CreateDate', 0x9010: 'OffsetTime', 0x9011: 'OffsetTimeOriginal', 0x9012: 'OffsetTimeDigitized', 0x9101: 'ComponentsConfiguration', 0x9201: 'ShutterSpeedValue', 0x9202: 'ApertureValue', 0x9204: 'ExposureCompensation', 0x9207: 'MeteringMode', 0x9209: 'Flash', 0x920a: 'FocalLength', 0x927c: 'MakerNote', 0x9286: 'UserComment', 0x9290: 'SubSecTime', 0x9291: 'SubSecTimeOriginal', 0x9292: 'SubSecTimeDigitized', 0xa000: 'FlashpixVersion', 0xa001: 'ColorSpace', 0xa002: 'ExifImageWidth', 0xa003: 'ExifImageHeight', 0xa402: 'ExposureMode', 0xa403: 'WhiteBalance', 0xa405: 'FocalLengthIn35mmFormat', 0xa406: 'SceneCaptureType', 0xa420: 'ImageUniqueID', 0xa430: 'OwnerName', 0xa431: 'SerialNumber', 0xa432: 'LensInfo', 0xa433: 'LensMake', 0xa434: 'LensModel', 0xa435: 'LensSerialNumber' };
  const TAGS_GPS = { 0x00: 'GPSVersionID', 0x01: 'GPSLatitudeRef', 0x02: 'GPSLatitude', 0x03: 'GPSLongitudeRef', 0x04: 'GPSLongitude', 0x05: 'GPSAltitudeRef', 0x06: 'GPSAltitude', 0x07: 'GPSTimeStamp', 0x0c: 'GPSSpeedRef', 0x0d: 'GPSSpeed', 0x10: 'GPSImgDirectionRef', 0x11: 'GPSImgDirection', 0x12: 'GPSMapDatum', 0x1b: 'GPSProcessingMethod', 0x1d: 'GPSDateStamp', 0x1f: 'GPSHPositioningError' };
  const TAGS_INTEROP = { 0x0001: 'InteropIndex', 0x0002: 'InteropVersion' };
  const PTR = { 0x8769: 'ExifIFD', 0x8825: 'GPS', 0xa005: 'InteropIFD' };
  const MAPS = {
    Orientation: { 1: 'Horizontal (normal)', 2: 'Mirror horizontal', 3: 'Rotate 180', 4: 'Mirror vertical', 5: 'Mirror horizontal and rotate 270 CW', 6: 'Rotate 90 CW', 7: 'Mirror horizontal and rotate 90 CW', 8: 'Rotate 270 CW' },
    ResolutionUnit: { 1: 'None', 2: 'inches', 3: 'cm' },
    ExposureProgram: { 0: 'Not Defined', 1: 'Manual', 2: 'Program AE', 3: 'Aperture-priority AE', 4: 'Shutter speed priority AE', 5: 'Creative (Slow speed)', 6: 'Action (High speed)', 7: 'Portrait', 8: 'Landscape' },
    MeteringMode: { 0: 'Unknown', 1: 'Average', 2: 'Center-weighted average', 3: 'Spot', 4: 'Multi-spot', 5: 'Multi-segment', 6: 'Partial', 255: 'Other' },
    ColorSpace: { 1: 'sRGB', 2: 'Adobe RGB', 0xffff: 'Uncalibrated' },
    ExposureMode: { 0: 'Auto', 1: 'Manual', 2: 'Auto bracket' },
    WhiteBalance: { 0: 'Auto', 1: 'Manual' },
    SceneCaptureType: { 0: 'Standard', 1: 'Landscape', 2: 'Portrait', 3: 'Night' },
    YCbCrPositioning: { 1: 'Centered', 2: 'Co-sited' },
    Compression: { 1: 'Uncompressed', 6: 'JPEG (old-style)', 7: 'JPEG' },
    GPSAltitudeRef: { 0: 'Above Sea Level', 1: 'Below Sea Level' },
    GPSLatitudeRef: { N: 'North', S: 'South' }, GPSLongitudeRef: { E: 'East', W: 'West' },
    GPSSpeedRef: { K: 'km/h', M: 'mph', N: 'knots' }, GPSImgDirectionRef: { T: 'True North', M: 'Magnetic North' },
  };
  const ratNum = (r) => (r && r[1] ? r[0] / r[1] : NaN);
  const trimNum = (x, d) => { if (!Number.isFinite(x)) return 'ongeldig'; return String(+x.toFixed(d == null ? 4 : d)); };
  const dmsToDec = (v) => (Array.isArray(v) && v.length >= 3 ? ratNum(v[0]) + ratNum(v[1]) / 60 + ratNum(v[2]) / 3600 : NaN);
  const fmtDms = (v) => { if (!Array.isArray(v) || v.length < 3) return ''; const d = ratNum(v[0]), m = ratNum(v[1]), s = ratNum(v[2]); return trimNum(d, 0) + ' deg ' + trimNum(m, 0) + "' " + (Number.isFinite(s) ? s.toFixed(2) : '?') + '"'; };
  function fmtExif(name, type, v) {
    if (v == null) return '';
    if (typeof v === 'string') { const s = cleanStr(v); return MAPS[name] && MAPS[name][s] ? MAPS[name][s] : s; }
    if (v instanceof Uint8Array || (v && v.bytes)) {
      const by = v.bytes || v;
      if (/^(ExifVersion|FlashpixVersion|InteropVersion)$/.test(name)) return latin1(by, 0, 4);
      if (name === 'GPSVersionID') return Array.from(by.subarray(0, 4)).join('.');
      if (name === 'UserComment' || name === 'GPSProcessingMethod') {
        const head = latin1(by, 0, 8);
        if (head.startsWith('UNICODE')) return cleanStr(utf16(by, 8, by.length, true));
        return cleanStr(head.startsWith('ASCII') || head === '\0\0\0\0\0\0\0\0' ? latin1(by, 8, by.length) : latin1(by, 0, by.length));
      }
      if (/^XP/.test(name)) return cleanStr(utf16(by, 0, by.length, true));
      if (name === 'MakerNote') return '(' + (v.total || by.length) + ' bytes fabrikantdata, eigen formaat per merk)';
      if (name === 'ComponentsConfiguration') return Array.from(by.subarray(0, 4)).map((c) => ['-', 'Y', 'Cb', 'Cr', 'R', 'G', 'B'][c] || '?').join(', ');
      let pr = 0; for (let i = 0; i < by.length; i++) if (by[i] >= 32 && by[i] < 127) pr++;
      if (by.length && pr / by.length > 0.9) return cleanStr(latin1(by, 0, by.length));
      return '(Binary data ' + (v.total || by.length) + ' bytes)';
    }
    if (!Array.isArray(v) || !v.length) return '';
    const first = v[0];
    const isRat = Array.isArray(first);
    if (name === 'GPSLatitude' || name === 'GPSLongitude') return fmtDms(v);
    if (name === 'GPSTimeStamp') { const t = v.slice(0, 3).map(ratNum); if (!t.every(Number.isFinite)) return 'ongeldig'; return t.map((x, i) => String(Math.floor(x)).padStart(2, '0') + (i === 2 && x % 1 ? String(+(x % 1).toFixed(3)).slice(1) : '')).join(':'); }
    if (name === 'GPSVersionID') return v.join('.');
    if (name === 'GPSAltitude') return trimNum(ratNum(first), 1) + ' m';
    if (name === 'ExposureTime') { const x = ratNum(first); return x > 0 && x < 0.25001 ? '1/' + Math.round(1 / x) : trimNum(x, 1); }
    if (name === 'FNumber') return trimNum(ratNum(first), 1);
    if (name === 'FocalLength') return ratNum(first).toFixed(1) + ' mm';
    if (name === 'FocalLengthIn35mmFormat') return first + ' mm';
    if (name === 'ApertureValue') return Math.pow(2, ratNum(first) / 2).toFixed(1);
    if (name === 'ShutterSpeedValue') { const t = 1 / Math.pow(2, ratNum(first)); return t > 0 && t < 0.25 ? '1/' + Math.round(1 / t) : trimNum(t, 1); }
    if (name === 'ExposureCompensation') { const x = ratNum(first); return (x > 0 ? '+' : '') + trimNum(x, 2); }
    if (name === 'LensInfo' && v.length >= 4) { const a = v.map(ratNum); return trimNum(a[0], 0) + (a[1] !== a[0] ? '-' + trimNum(a[1], 0) : '') + 'mm f/' + trimNum(a[2], 1) + (a[3] !== a[2] && Number.isFinite(a[3]) ? '-' + trimNum(a[3], 1) : ''); }
    if (name === 'Flash') return first & 1 ? 'Fired' : 'No Flash';
    if (MAPS[name] && MAPS[name][first] != null) return MAPS[name][first];
    if (isRat) return v.slice(0, 16).map((r) => trimNum(ratNum(r))).join(' ');
    return v.slice(0, 32).join(' ') + (v.length > 32 ? ' …' : '');
  }

  /** Leest een TIFF/EXIF-blok (begint met II*\0 of MM\0*). Begrensd tegen lussen en foute offsets. */
  function parseExif(input) {
    const b = toU8(input);
    const out = { tags: [], gps: null, thumb: null, warnings: [], byteOrder: null, values: {} };
    if (b.length < 8) { out.warnings.push('EXIF-blok is te kort (' + b.length + ' bytes).'); return out; }
    const le = b[0] === 0x49 && b[1] === 0x49 ? true : b[0] === 0x4d && b[1] === 0x4d ? false : null;
    if (le === null) { out.warnings.push('Geen geldige TIFF-kop (verwacht II of MM).'); return out; }
    const u16 = (o) => (le ? le16(b, o) : be16(b, o));
    const u32 = (o) => (le ? le32(b, o) : be32(b, o));
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    out.byteOrder = le ? 'Little-endian (Intel, II)' : 'Big-endian (Motorola, MM)';
    if (u16(2) !== 42) out.warnings.push('TIFF-kop heeft niet het getal 42: het blok is beschadigd of geen EXIF.');
    out.tags.push({ g: 'IFD0', t: 'ExifByteOrder', v: out.byteOrder });
    const seen = new Set(); let ifds = 0; let budget = 4000;
    function readValue(type, count, vo) {
      const size = T_SIZE[type]; const total = size * count;
      if (type === 2) return latin1(b, vo, vo + Math.min(count, 65536));
      if (type === 7 || type === 1 || type === 6) {
        if (type === 7 || count > 64) return { bytes: b.subarray(vo, vo + Math.min(count, 65536)), total: count };
      }
      const n = Math.min(count, 256); const arr = [];
      for (let i = 0; i < n; i++) {
        const o = vo + i * size;
        switch (type) {
          case 1: arr.push(b[o]); break;
          case 6: arr.push(dv.getInt8(o)); break;
          case 3: arr.push(u16(o)); break;
          case 8: arr.push(dv.getInt16(o, le)); break;
          case 4: case 13: arr.push(u32(o)); break;
          case 9: arr.push(dv.getInt32(o, le)); break;
          case 5: arr.push([u32(o), u32(o + 4)]); break;
          case 10: arr.push([dv.getInt32(o, le), dv.getInt32(o + 4, le)]); break;
          case 11: arr.push(dv.getFloat32(o, le)); break;
          case 12: arr.push(dv.getFloat64(o, le)); break;
          default: break;
        }
      }
      void total;
      return arr;
    }
    function readIfd(off, group, table) {
      if (!off || off < 8) return null;
      if (seen.has(off)) { out.warnings.push(group + ': verwijst terug naar een IFD die al gelezen is (lus). Gestopt.'); return null; }
      if (!inRange(b, off, 2)) { out.warnings.push(group + ': offset ' + hexOff(off) + ' ligt buiten het blok.'); return null; }
      if (++ifds > 12) { out.warnings.push('Meer dan 12 IFD\'s: gestopt (verdacht).'); return null; }
      seen.add(off);
      let n = u16(off);
      const fit = Math.floor((b.length - off - 2) / 12);
      if (n > fit) { out.warnings.push(group + ': ' + n + ' velden opgegeven, maar er passen er maar ' + fit + ' (afgebroken bestand).'); n = fit; }
      if (n > 1000) { out.warnings.push(group + ': ' + n + ' velden is onwaarschijnlijk veel; alleen de eerste 1000 gelezen.'); n = 1000; }
      const vals = {};
      for (let i = 0; i < n && budget-- > 0; i++) {
        const e = off + 2 + i * 12;
        const tag = u16(e), type = u16(e + 2), count = u32(e + 4);
        const size = T_SIZE[type];
        if (!size) continue;
        const total = size * count;
        const vo = total <= 4 ? e + 8 : u32(e + 8);
        const name = table[tag] || (PTR[tag] ? null : 'Tag0x' + tag.toString(16).padStart(4, '0'));
        if (!inRange(b, vo, Math.min(total, 65536 * size))) { out.warnings.push(group + ': ' + (name || 'pointer') + ' wijst naar ' + hexOff(vo) + ', buiten het blok. Overgeslagen.'); continue; }
        const v = readValue(type, count, vo);
        if (PTR[tag]) { vals['@' + PTR[tag]] = Array.isArray(v) ? v[0] : 0; continue; }
        vals[name] = v;
        if (name === 'ThumbnailOffset' || name === 'ThumbnailLength') continue;
        const shown = fmtExif(name, type, v);
        out.tags.push({ g: group, t: name, v: shown });
        out.values[group + ':' + name] = shown;
      }
      const nextPos = off + 2 + n * 12;
      return { vals, next: inRange(b, nextPos, 4) ? u32(nextPos) : 0 };
    }
    const ifd0 = readIfd(u32(4), 'IFD0', TAGS_IFD0);
    if (!ifd0) return out;
    const sub = (key, group, table) => (ifd0.vals['@' + key] ? readIfd(ifd0.vals['@' + key], group, table) : null);
    const exif = sub('ExifIFD', 'ExifIFD', TAGS_EXIF);
    if (exif && exif.vals['@InteropIFD']) readIfd(exif.vals['@InteropIFD'], 'InteropIFD', TAGS_INTEROP);
    const gps = sub('GPS', 'GPS', TAGS_GPS);
    if (ifd0.next) {
      const ifd1 = readIfd(ifd0.next, 'IFD1', TAGS_IFD0);
      if (ifd1) {
        const to = ifd1.vals.ThumbnailOffset, tl = ifd1.vals.ThumbnailLength;
        const o = Array.isArray(to) ? to[0] : 0, l = Array.isArray(tl) ? tl[0] : 0;
        if (o && l) {
          if (inRange(b, o, l) && b[o] === 0xff && b[o + 1] === 0xd8) {
            out.thumb = { offset: o, length: l, bytes: b.slice(o, o + l), mime: 'image/jpeg' };
            out.tags.push({ g: 'IFD1', t: 'ThumbnailImage', v: '(Binary data ' + l + ' bytes, use -b option to extract)' });
          } else out.warnings.push('IFD1: de miniatuur (' + l + ' bytes op ' + hexOff(o) + ') ligt buiten het blok of is geen JPEG.');
        }
        if (ifd1.next) out.warnings.push('Na IFD1 volgt nog een IFD: ongebruikelijk, niet gelezen.');
      }
    }
    if (gps) {
      const g = gps.vals;
      let lat = dmsToDec(g.GPSLatitude), lon = dmsToDec(g.GPSLongitude);
      const latRef = cleanStr(g.GPSLatitudeRef || ''), lonRef = cleanStr(g.GPSLongitudeRef || '');
      if (latRef === 'S') lat = -lat; if (lonRef === 'W') lon = -lon;
      const altR = Array.isArray(g.GPSAltitude) ? ratNum(g.GPSAltitude[0]) : NaN;
      const alt = Number.isFinite(altR) ? (Array.isArray(g.GPSAltitudeRef) && g.GPSAltitudeRef[0] === 1 ? -altR : altR) : null;
      let time = null;
      if (Array.isArray(g.GPSTimeStamp) && g.GPSTimeStamp.length >= 3 && typeof g.GPSDateStamp === 'string') {
        const d = cleanStr(g.GPSDateStamp); const t = g.GPSTimeStamp.map(ratNum);
        if (/^\d{4}:\d{2}:\d{2}$/.test(d) && t.every(Number.isFinite)) time = d + ' ' + t.map((x) => String(Math.floor(x)).padStart(2, '0')).join(':') + 'Z';
      }
      if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat || lon)) {
        out.gps = { lat, lon, alt, time };
        out.tags.push({ g: 'Composite', t: 'GPSLatitude', v: Math.abs(lat).toFixed(6) + ' ' + (lat < 0 ? 'S' : 'N') });
        out.tags.push({ g: 'Composite', t: 'GPSLongitude', v: Math.abs(lon).toFixed(6) + ' ' + (lon < 0 ? 'W' : 'E') });
        if (alt != null) out.tags.push({ g: 'Composite', t: 'GPSAltitude', v: Math.abs(alt).toFixed(1) + ' m ' + (alt < 0 ? 'Below' : 'Above') + ' Sea Level' });
        out.tags.push({ g: 'Composite', t: 'GPSPosition', v: Math.abs(lat).toFixed(6) + ' ' + (lat < 0 ? 'S' : 'N') + ', ' + Math.abs(lon).toFixed(6) + ' ' + (lon < 0 ? 'W' : 'E') });
      } else if (g.GPSLatitude || g.GPSLongitude) out.warnings.push('GPS-coördinaten zijn ongeldig of leeg (0,0).');
      if (time) { out.tags.push({ g: 'Composite', t: 'GPSDateTime', v: time }); if (out.gps) out.gps.time = time; else out.gps = { lat: null, lon: null, alt: null, time }; }
    }
    return out;
  }

  // =====================================================================
  //  XMP en ICC
  // =====================================================================
  const decodeXml = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCharCode(parseInt(h, 16) & 0xffff)).replace(/&#(\d+);/g, (m, d) => String.fromCharCode(+d & 0xffff)).replace(/&amp;/g, '&');
  const ucFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  /** Haalt eenvoudige eigenschappen uit XMP-tekst: attributen en elementen, rdf:li samengevoegd. */
  function parseXmp(text) {
    const tags = []; const s = String(text || '').slice(0, 2 * 1024 * 1024); const seen = new Set();
    const skip = /^(xmlns|rdf|x|xml|stRef)$/;
    const add = (pre, name, val) => {
      let v = cleanStr(decodeXml(val)).replace(/\s+/g, ' ').slice(0, 400);
      if (!v || tags.length >= 300) return;
      const t = ucFirst(name); if (/Date$/.test(t)) v = isoToExif(v);
      const key = pre + ':' + t + '=' + v; if (seen.has(key)) return; seen.add(key);
      tags.push({ g: 'XMP-' + pre, t, v });
    };
    const attrRe = /\s([A-Za-z][\w.-]*):([A-Za-z][\w.-]*)="([^"]*)"/g; let m; let guard = 0;
    while ((m = attrRe.exec(s)) && guard++ < 5000) if (!skip.test(m[1])) add(m[1], m[2], m[3]);
    const elRe = /<([A-Za-z][\w.-]*):([A-Za-z][\w.-]*)(?:\s[^>]*)?>([\s\S]*?)<\/\1:\2>/g; guard = 0;
    while ((m = elRe.exec(s)) && guard++ < 5000) {
      const inner = m[3];
      if (skip.test(m[1])) { if (/<[A-Za-z]/.test(inner)) elRe.lastIndex = m.index + 1; continue; }
      const lis = []; const liRe = /<rdf:li(?:\s[^>]*)?>([\s\S]*?)<\/rdf:li>/g; let l; let g2 = 0;
      while ((l = liRe.exec(inner)) && g2++ < 200) { const t = l[1].replace(/<[^>]*>/g, ' ').trim(); if (t) lis.push(t); }
      if (lis.length) add(m[1], m[2], lis.join(', '));
      else if (!/<[A-Za-z]/.test(inner)) add(m[1], m[2], inner);
      // Geneste structuren (zoals xmpMM:History) laten we aan de attribuutlezer over.
      if (/<[A-Za-z]/.test(inner) && !lis.length) elRe.lastIndex = m.index + 1;
    }
    return tags;
  }
  function parseIcc(p) {
    const tags = [];
    if (p.length < 132) return tags;
    const dm = latin1(p, 48, 52).trim(); if (dm && /^[\x20-\x7e]+$/.test(dm)) tags.push({ g: 'ICC_Profile', t: 'DeviceManufacturer', v: dm });
    const cm = latin1(p, 4, 8).trim(); if (cm && /^[\x20-\x7e]+$/.test(cm)) tags.push({ g: 'ICC_Profile', t: 'ProfileCMMType', v: cm });
    const y = be16(p, 24); if (y > 1980 && y < 2200) tags.push({ g: 'ICC_Profile', t: 'ProfileDateTime', v: y + ':' + String(be16(p, 26)).padStart(2, '0') + ':' + String(be16(p, 28)).padStart(2, '0') + ' ' + [30, 32, 34].map((o) => String(be16(p, o)).padStart(2, '0')).join(':') });
    const n = Math.min(be32(p, 128), 200);
    for (let i = 0; i < n; i++) {
      const e = 132 + i * 12; if (!inRange(p, e, 12)) break;
      const sig = latin1(p, e, e + 4), off = be32(p, e + 4), size = be32(p, e + 8);
      if ((sig !== 'desc' && sig !== 'cprt') || !inRange(p, off, Math.min(size, 4096))) continue;
      const type = latin1(p, off, off + 4); let v = '';
      if (type === 'desc') { const len = be32(p, off + 8); v = latin1(p, off + 12, off + 12 + Math.min(len, 1024)); }
      else if (type === 'mluc') { const len = be32(p, off + 20), so = be32(p, off + 24); v = utf16(p, off + so, off + so + Math.min(len, 2048), false); }
      else if (type === 'text') v = latin1(p, off + 8, off + Math.min(size, 2048));
      v = cleanStr(v); if (v) tags.push({ g: 'ICC_Profile', t: sig === 'desc' ? 'ProfileDescription' : 'ProfileCopyright', v });
    }
    return tags;
  }
  // IPTC in een Photoshop-blok (APP13): de bekende velden voor maker en plaats.
  const IPTC_NAMES = { 5: 'ObjectName', 25: 'Keywords', 55: 'DateCreated', 60: 'TimeCreated', 80: 'By-line', 85: 'By-lineTitle', 90: 'City', 95: 'Province-State', 101: 'Country-PrimaryLocationName', 105: 'Headline', 110: 'Credit', 115: 'Source', 116: 'CopyrightNotice', 120: 'Caption-Abstract', 122: 'Writer-Editor' };
  function parseIptc(b, s, e) {
    const tags = []; let p = s; let guard = 0;
    while (p + 5 <= e && guard++ < 2000) {
      const i = b.indexOf(0x1c, p); if (i < 0 || i + 5 > e) break;
      const rec = b[i + 1], ds = b[i + 2], len = be16(b, i + 3);
      if (rec === 2 && len >= 0 && len < 0x8000 && i + 5 + len <= e) {
        if (IPTC_NAMES[ds]) { const v = cleanStr(utf8(b, i + 5, i + 5 + len)); if (v) tags.push({ g: 'IPTC', t: IPTC_NAMES[ds], v }); }
        p = i + 5 + len;
      } else p = i + 1;
    }
    return tags;
  }

  // =====================================================================
  //  JPEG
  // =====================================================================
  const JPEG_NAMES = { 0xc0: 'SOF0 (baseline)', 0xc1: 'SOF1', 0xc2: 'SOF2 (progressive)', 0xc4: 'DHT', 0xdb: 'DQT', 0xdd: 'DRI', 0xda: 'SOS (beelddata)', 0xfe: 'COM (commentaar)', 0xe0: 'APP0', 0xe1: 'APP1', 0xe2: 'APP2', 0xed: 'APP13', 0xee: 'APP14' };
  const XMP_NS = 'http://ns.adobe.com/xap/1.0/\0';
  /** Loopt de segmenten van een JPEG af. Stopt netjes bij afgebroken of kapotte bestanden. */
  function parseJpeg(input) {
    const b = toU8(input);
    const res = { kind: 'jpeg', tags: [], warnings: [], segments: [], exif: null, xmpText: null, thumb: null, eoi: -1, trailing: 0, gps: null };
    if (!(b[0] === 0xff && b[1] === 0xd8)) { res.warnings.push('Geen JPEG: de eerste bytes zijn niet FF D8.'); return res; }
    const icc = []; let p = 2; let guard = 0;
    while (p < b.length && guard++ < 10000) {
      if (b[p] !== 0xff) { res.warnings.push('Onverwachte byte ' + hex2(b[p]) + ' op ' + hexOff(p) + ' waar een marker hoort: het bestand is beschadigd of aangepast.'); break; }
      while (p < b.length && b[p] === 0xff) p++;
      if (p >= b.length) break;
      const m = b[p]; const mpos = p - 1; p++;
      if (m === 0xd9) { res.eoi = p; res.segments.push({ marker: m, name: 'EOI (einde)', offset: mpos, length: 2 }); break; }
      if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) continue;
      const len = be16(b, p);
      if (len < 2 || p + len > b.length) { res.warnings.push('Segment ' + hex2(m).toUpperCase() + ' op ' + hexOff(mpos) + ' loopt voorbij het einde van het bestand (afgebroken).'); break; }
      const ds = p + 2, de = p + len;
      const name = JPEG_NAMES[m] || (m >= 0xe0 && m <= 0xef ? 'APP' + (m - 0xe0) : m >= 0xc0 && m <= 0xcf ? 'SOF' + (m - 0xc0) : 'Marker ' + hex2(m));
      const seg = { marker: m, name, offset: mpos, length: len + 2 };
      res.segments.push(seg);
      if (m === 0xe0 && startsWith(b, ds, 'JFIF\0')) {
        seg.name = 'APP0 (JFIF)';
        res.tags.push({ g: 'JFIF', t: 'JFIFVersion', v: b[ds + 5] + '.' + String(b[ds + 6]).padStart(2, '0') }, { g: 'JFIF', t: 'ResolutionUnit', v: ['None', 'inches', 'cm'][b[ds + 7]] || String(b[ds + 7]) }, { g: 'JFIF', t: 'XResolution', v: String(be16(b, ds + 8)) }, { g: 'JFIF', t: 'YResolution', v: String(be16(b, ds + 10)) });
      } else if (m === 0xe1 && startsWith(b, ds, 'Exif\0')) {
        seg.name = 'APP1 (Exif)';
        if (res.exif) res.warnings.push('Er staat een tweede EXIF-blok in het bestand (op ' + hexOff(mpos) + '): ongebruikelijk, mogelijk samengevoegd of bewerkt.');
        else {
          const ex = parseExif(b.subarray(ds + 6, de)); res.exif = ex;
          res.tags.push(...ex.tags); res.warnings.push(...ex.warnings);
          if (ex.thumb) res.thumb = ex.thumb; if (ex.gps) res.gps = ex.gps;
        }
      } else if (m === 0xe1 && startsWith(b, ds, XMP_NS)) {
        seg.name = 'APP1 (XMP)';
        res.xmpText = utf8(b, ds + XMP_NS.length, de);
        res.tags.push(...parseXmp(res.xmpText));
      } else if (m === 0xe1 && startsWith(b, ds, 'http://ns.adobe.com/xmp/extension/')) {
        seg.name = 'APP1 (XMP-uitbreiding)';
        res.warnings.push('Er is uitgebreide XMP (meer dan 64 kB): niet alles wordt hier getoond.');
      } else if (m === 0xe2 && startsWith(b, ds, 'ICC_PROFILE\0')) {
        seg.name = 'APP2 (ICC-kleurprofiel)';
        if (icc.length < 64) icc.push({ seq: b[ds + 12], data: b.subarray(ds + 14, de) });
      } else if (m === 0xed) {
        seg.name = 'APP13 (Photoshop/IPTC)';
        const ip = parseIptc(b, ds, de);
        res.tags.push(...ip);
        if (!ip.length) res.tags.push({ g: 'Photoshop', t: 'PhotoshopBlock', v: '(' + (len - 2) + ' bytes)' });
      } else if (m === 0xee && startsWith(b, ds, 'Adobe')) seg.name = 'APP14 (Adobe)';
      else if (m === 0xfe) res.tags.push({ g: 'File', t: 'Comment', v: cleanStr(utf8(b, ds, de)).slice(0, 2000) });
      else if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        res.tags.push({ g: 'File', t: 'EncodingProcess', v: m === 0xc2 ? 'Progressive DCT, Huffman coding' : m === 0xc0 ? 'Baseline DCT, Huffman coding' : name });
        res.tags.push({ g: 'File', t: 'ImageWidth', v: String(be16(b, ds + 3)) }, { g: 'File', t: 'ImageHeight', v: String(be16(b, ds + 1)) }, { g: 'File', t: 'BitsPerSample', v: String(b[ds]) }, { g: 'File', t: 'ColorComponents', v: String(b[ds + 5]) });
      }
      p = de;
      if (m === 0xda) {
        let q = p; let found = false;
        while (q + 1 < b.length) {
          q = b.indexOf(0xff, q); if (q < 0 || q + 1 >= b.length) break;
          const n = b[q + 1];
          if (n === 0x00 || (n >= 0xd0 && n <= 0xd7) || n === 0xff) { q += n === 0xff ? 1 : 2; continue; }
          found = true; break;
        }
        if (!found) { res.warnings.push('Geen einde-marker (FF D9) gevonden: het bestand is afgebroken.'); p = b.length; break; }
        p = q;
      }
    }
    if (guard >= 10000) res.warnings.push('Te veel segmenten: gestopt.');
    if (icc.length) {
      icc.sort((x, y) => x.seq - y.seq);
      const total = icc.reduce((n, c) => n + c.data.length, 0); const prof = new Uint8Array(total); let o = 0;
      icc.forEach((c) => { prof.set(c.data, o); o += c.data.length; });
      res.tags.push(...parseIcc(prof));
    }
    if (res.eoi > 0 && res.eoi < b.length) {
      res.trailing = b.length - res.eoi;
      res.warnings.push('Na het einde van de afbeelding (FF D9 op ' + hexOff(res.eoi - 2) + ') staan nog ' + res.trailing + ' bytes. Daar kan iets in verstopt zijn: bekijk het in de hex-editor.');
    }
    return res;
  }

  /** Maakt een kopie van een JPEG zonder APP1 (EXIF/XMP), APP13 (IPTC), COM en andere APP-blokken.
   *  APP0 (JFIF), het ICC-profiel en APP14 (Adobe-kleurinfo) blijven als je dat wilt. Beelddata blijft gelijk. */
  function stripJpeg(input, opts) {
    const o = Object.assign({ keepApp0: true, keepIcc: true }, opts || {});
    const b = toU8(input);
    if (!(b[0] === 0xff && b[1] === 0xd8)) throw new Error('Geen JPEG.');
    const parts = [b.subarray(0, 2)]; const removed = []; let p = 2; let guard = 0; let ended = false;
    while (p < b.length && guard++ < 10000) {
      if (b[p] !== 0xff) throw new Error('Kapotte JPEG op ' + hexOff(p) + ': niet veilig te schonen.');
      const start = p; while (p < b.length && b[p] === 0xff) p++;
      if (p >= b.length) break;
      const m = b[p]; p++;
      if (m === 0xd9) { parts.push(b.subarray(p - 2, p)); ended = true; break; }
      if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) { parts.push(b.subarray(start, p)); continue; }
      const len = be16(b, p); if (len < 2 || p + len > b.length) throw new Error('Afgebroken segment op ' + hexOff(start) + '.');
      const end = p + len; const ds = p + 2;
      let keep = true; let label = '';
      if (m === 0xfe) { keep = false; label = 'COM (commentaar)'; }
      else if (m >= 0xe0 && m <= 0xef) {
        if (m === 0xe0) { keep = o.keepApp0 && startsWith(b, ds, 'JFIF\0'); label = 'APP0'; }
        else if (m === 0xe2 && startsWith(b, ds, 'ICC_PROFILE\0')) { keep = o.keepIcc; label = 'APP2 (ICC-kleurprofiel)'; }
        else if (m === 0xee) { keep = true; }
        else { keep = false; label = m === 0xe1 ? (startsWith(b, ds, 'Exif\0') ? 'APP1 (EXIF, met GPS en miniatuur)' : 'APP1 (XMP)') : m === 0xed ? 'APP13 (Photoshop/IPTC)' : 'APP' + (m - 0xe0); }
      }
      if (keep) parts.push(b.subarray(start, end)); else removed.push({ name: label, length: end - start });
      p = end;
      if (m === 0xda) {
        let q = p;
        while (q + 1 < b.length) {
          q = b.indexOf(0xff, q); if (q < 0 || q + 1 >= b.length) { q = b.length; break; }
          const n = b[q + 1]; if (n === 0x00 || (n >= 0xd0 && n <= 0xd7) || n === 0xff) { q += n === 0xff ? 1 : 2; continue; }
          break;
        }
        q = Math.min(q, b.length);
        parts.push(b.subarray(p, q)); p = q;
      }
    }
    if (ended && p < b.length) removed.push({ name: 'Data na het einde (na FF D9)', length: b.length - p });
    if (!ended) parts.push(new Uint8Array([0xff, 0xd9]));
    const total = parts.reduce((n, x) => n + x.length, 0); const out = new Uint8Array(total); let w = 0;
    parts.forEach((x) => { out.set(x, w); w += x.length; });
    return { bytes: out, removed, before: b.length, after: out.length };
  }

  // =====================================================================
  //  PNG
  // =====================================================================
  const PNG_COLOR = { 0: 'Grayscale', 2: 'RGB', 3: 'Palette', 4: 'Grayscale with Alpha', 6: 'RGB with Alpha' };
  function parsePng(input) {
    const b = toU8(input);
    const res = { kind: 'png', tags: [], warnings: [], chunks: [], pending: [], exif: null, gps: null, thumb: null, iend: -1, trailing: 0 };
    if (!startsWith(b, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) { res.warnings.push('Geen PNG-handtekening.'); return res; }
    let p = 8; let guard = 0; let crcBad = 0;
    while (p + 8 <= b.length && guard++ < 50000) {
      const len = be32(b, p); const type = latin1(b, p + 4, p + 8); const ds = p + 8, de = ds + len;
      if (len < 0 || len > b.length || de + 4 > b.length) { res.warnings.push('Chunk ' + JSON.stringify(type) + ' op ' + hexOff(p) + ' loopt voorbij het einde (afgebroken bestand).'); break; }
      if (!/^[A-Za-z]{4}$/.test(type)) { res.warnings.push('Ongeldige chunknaam op ' + hexOff(p) + ': het bestand is beschadigd.'); break; }
      res.chunks.push({ type, offset: p, length: len });
      if (crcBad < 5 && len < 32 * 1024 * 1024 && crc32(b, p + 4, de) !== be32(b, de)) { crcBad++; res.warnings.push('CRC van chunk ' + type + ' op ' + hexOff(p) + ' klopt niet: de bytes zijn na het maken veranderd (met de hand, of beschadigd).'); }
      const kw = () => { const z = b.indexOf(0, ds); return z >= ds && z < de ? z : -1; };
      if (type === 'IHDR' && len >= 13) {
        res.tags.push({ g: 'PNG', t: 'ImageWidth', v: String(be32(b, ds)) }, { g: 'PNG', t: 'ImageHeight', v: String(be32(b, ds + 4)) }, { g: 'PNG', t: 'BitDepth', v: String(b[ds + 8]) }, { g: 'PNG', t: 'ColorType', v: PNG_COLOR[b[ds + 9]] || String(b[ds + 9]) }, { g: 'PNG', t: 'Interlace', v: b[ds + 12] ? 'Adam7 Interlace' : 'Noninterlaced' });
      } else if (type === 'tEXt') {
        const z = kw(); if (z > 0) res.tags.push({ g: 'PNG', t: cleanStr(latin1(b, ds, z)).replace(/\s+/g, '') || 'Text', v: cleanStr(latin1(b, z + 1, de)).slice(0, 4000) });
      } else if (type === 'zTXt') {
        const z = kw(); if (z > 0) res.pending.push({ g: 'PNG', t: cleanStr(latin1(b, ds, z)).replace(/\s+/g, ''), data: b.subarray(z + 2, de), enc: 'latin1' });
      } else if (type === 'iTXt') {
        const z = kw();
        if (z > 0) {
          const flag = b[z + 1]; let q = z + 3;
          const l1 = b.indexOf(0, q); if (l1 < 0 || l1 >= de) { p = de + 4; continue; } q = l1 + 1;
          const l2 = b.indexOf(0, q); if (l2 < 0 || l2 >= de) { p = de + 4; continue; } q = l2 + 1;
          const key = cleanStr(latin1(b, ds, z)).replace(/\s+/g, '');
          if (key === 'XML:com.adobe.xmp') {
            if (!flag) { res.xmpText = utf8(b, q, de); res.tags.push(...parseXmp(res.xmpText)); } else res.pending.push({ g: 'XMP', t: 'XMP', data: b.subarray(q, de), enc: 'xmp' });
          } else if (flag) res.pending.push({ g: 'PNG', t: key, data: b.subarray(q, de), enc: 'utf8' });
          else res.tags.push({ g: 'PNG', t: key, v: cleanStr(utf8(b, q, de)).slice(0, 4000) });
        }
      } else if (type === 'eXIf') {
        const ex = parseExif(b.subarray(ds, de)); res.exif = ex; res.tags.push(...ex.tags); res.warnings.push(...ex.warnings); if (ex.gps) res.gps = ex.gps; if (ex.thumb) res.thumb = ex.thumb;
      } else if (type === 'tIME' && len >= 7) {
        res.tags.push({ g: 'PNG', t: 'ModifyDate', v: be16(b, ds) + ':' + [b[ds + 2], b[ds + 3]].map((x) => String(x).padStart(2, '0')).join(':') + ' ' + [b[ds + 4], b[ds + 5], b[ds + 6]].map((x) => String(x).padStart(2, '0')).join(':') + 'Z' });
      } else if (type === 'pHYs' && len >= 9) {
        res.tags.push({ g: 'PNG', t: 'PixelsPerUnitX', v: String(be32(b, ds)) }, { g: 'PNG', t: 'PixelsPerUnitY', v: String(be32(b, ds + 4)) }, { g: 'PNG', t: 'PixelUnits', v: b[ds + 8] === 1 ? 'meters' : 'Unknown' });
      } else if (type === 'iCCP') {
        const z = kw(); if (z > 0) res.tags.push({ g: 'PNG', t: 'ProfileName', v: cleanStr(latin1(b, ds, z)) });
      } else if (type === 'sRGB' && len >= 1) res.tags.push({ g: 'PNG', t: 'SRGBRendering', v: ['Perceptual', 'Relative Colorimetric', 'Saturation', 'Absolute Colorimetric'][b[ds]] || String(b[ds]) });
      else if (type === 'gAMA' && len >= 4) res.tags.push({ g: 'PNG', t: 'Gamma', v: trimNum(100000 / be32(b, ds), 3) });
      p = de + 4;
      if (type === 'IEND') { res.iend = p; break; }
    }
    if (res.iend < 0) res.warnings.push('Geen IEND-chunk: het bestand is afgebroken.');
    else if (res.iend < b.length) { res.trailing = b.length - res.iend; res.warnings.push('Na het einde van de PNG (IEND) staan nog ' + res.trailing + ' bytes. Bekijk ze in de hex-editor.'); }
    return res;
  }

  // =====================================================================
  //  PDF
  // =====================================================================
  function pdfDate(s) {
    const m = /^D?:?(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?\s*([Zz+-])?\s*(\d{2})?'?(\d{2})?'?/.exec(String(s).trim());
    if (!m) return String(s);
    const d = m[1] + ':' + (m[2] || '01') + ':' + (m[3] || '01') + ' ' + (m[4] || '00') + ':' + (m[5] || '00') + ':' + (m[6] || '00');
    if (!m[7]) return d;
    if (m[7] === 'Z' || m[7] === 'z') return d + 'Z';
    return d + m[7] + (m[8] || '00') + ':' + (m[9] || '00');
  }
  function pdfStringBytes(s, i) {
    // s: latin1-tekst, i wijst naar '('. Geeft [bytes, eindindex].
    const out = []; let depth = 0; let j = i;
    for (; j < s.length && out.length < 65536; j++) {
      const c = s[j];
      if (c === '\\') {
        const n = s[++j];
        if (n === 'n') out.push(10); else if (n === 'r') out.push(13); else if (n === 't') out.push(9); else if (n === 'b') out.push(8); else if (n === 'f') out.push(12);
        else if (n >= '0' && n <= '7') { let oct = n; while (oct.length < 3 && s[j + 1] >= '0' && s[j + 1] <= '7') oct += s[++j]; out.push(parseInt(oct, 8) & 255); }
        else if (n === '\r') { if (s[j + 1] === '\n') j++; }
        else if (n === '\n') { /* regelvervolg */ }
        else if (n != null) out.push(n.charCodeAt(0) & 255);
        continue;
      }
      if (c === '(') { depth++; if (depth === 1) continue; }
      if (c === ')') { depth--; if (depth === 0) return [out, j + 1]; }
      out.push(c.charCodeAt(0) & 255);
    }
    return [out, j];
  }
  function pdfDecodeText(bytes) {
    const b = toU8(bytes);
    if (b[0] === 0xfe && b[1] === 0xff) return utf16(b, 2, b.length, false);
    if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return utf8(b, 3, b.length);
    return latin1(b, 0, b.length);
  }
  /** Leest een PDF-dictionary vanaf '<<'. Alleen strings, namen, getallen en verwijzingen. */
  function pdfDict(s, i) {
    const out = {}; if (s.substr(i, 2) !== '<<') return out;
    let j = i + 2; const lim = Math.min(s.length, i + 65536); let guard = 0;
    const ws = () => { while (j < lim && /[\s\0]/.test(s[j])) j++; };
    while (j < lim && guard++ < 500) {
      ws(); if (s.substr(j, 2) === '>>') break;
      if (s[j] !== '/') { j++; continue; }
      let k = ++j; while (k < lim && !/[\s\/<>\[\]()%{}]/.test(s[k])) k++;
      const key = s.slice(j, k); j = k; ws();
      let val = null;
      if (s[j] === '(') { const r = pdfStringBytes(s, j); val = pdfDecodeText(r[0]); j = r[1]; }
      else if (s.substr(j, 2) === '<<') { let d = 0; for (; j < lim; j++) { if (s.substr(j, 2) === '<<') { d++; j++; } else if (s.substr(j, 2) === '>>') { d--; j++; if (!d) { j++; break; } } } val = '(dictionary)'; }
      else if (s[j] === '<') { const e = s.indexOf('>', j); const h = s.slice(j + 1, e < 0 ? lim : e).replace(/[^0-9a-fA-F]/g, ''); const by = []; for (let x = 0; x + 1 < h.length && by.length < 65536; x += 2) by.push(parseInt(h.substr(x, 2), 16)); if (h.length % 2) by.push(parseInt(h.slice(-1) + '0', 16)); val = pdfDecodeText(by); j = e < 0 ? lim : e + 1; }
      else if (s[j] === '[') { let d = 0; const st = j; for (; j < lim; j++) { if (s[j] === '[') d++; else if (s[j] === ']') { d--; if (!d) { j++; break; } } } val = s.slice(st, Math.min(j, st + 200)); }
      else if (s[j] === '/') { let e = j + 1; while (e < lim && !/[\s\/<>\[\]()%]/.test(s[e])) e++; val = s.slice(j, e); j = e; }
      else { const m = /^([-+\d.]+(?:\s+\d+\s+R)?|true|false|null)/.exec(s.slice(j, j + 40)); if (m) { val = m[1]; j += m[1].length; } else j++; }
      if (key) out[key] = val;
    }
    return out;
  }
  const PDF_RISK = [
    ['JavaScript', /\/(JavaScript|JS)(?![A-Za-z0-9])/g, 'hoog', 'Er zit JavaScript in de pdf. Dat wordt uitgevoerd in de pdf-lezer en is een bekende route voor aanvallen.', 'Open het niet in een lezer met JavaScript aan. Analyseer het met pdfid/pdf-parser in een sandbox, of vraag de afzender om een versie zonder scripts.'],
    ['OpenAction / AA', /\/(OpenAction|AA)(?![A-Za-z0-9])/g, 'middel', 'Een actie die vanzelf start bij openen of bij een gebeurtenis (pagina, veld).', 'Kijk wat de actie doet (pdf-parser --search OpenAction). Alleen een "ga naar pagina 1" is onschuldig.'],
    ['Launch', /\/Launch(?![A-Za-z0-9])/g, 'hoog', 'Een Launch-actie kan een programma of bestand starten.', 'Behandel het bestand als verdacht. Zet in de pdf-lezer het starten van programma\'s uit.'],
    ['EmbeddedFiles', /\/(EmbeddedFiles?)(?![A-Za-z0-9])/g, 'middel', 'De pdf bevat ingesloten bestanden (bijlagen). Die kunnen alles zijn.', 'Pak ze los uit (pdfdetach -saveall) en bekijk ze apart, met hun eigen metadata.'],
    ['URI', /\/URI(?![A-Za-z0-9])/g, 'info', 'Koppelingen naar websites. Normaal, maar controleer waar ze heen gaan.', 'Lijst de koppelingen op en vergelijk de zichtbare tekst met het echte adres.'],
    ['AcroForm / XFA', /\/(AcroForm|XFA)(?![A-Za-z0-9])/g, 'info', 'Formuliervelden. Bij XFA kan er ook script in zitten.', 'Kijk of het formulier gegevens ergens heen stuurt (SubmitForm).'],
    ['SubmitForm', /\/SubmitForm(?![A-Za-z0-9])/g, 'middel', 'Het formulier kan ingevulde gegevens naar een adres sturen.', 'Controleer het doeladres voordat iemand het formulier invult.'],
    ['RichMedia', /\/RichMedia(?![A-Za-z0-9])/g, 'middel', 'Ingebedde media (vroeger Flash).', 'Verouderd en riskant: vraag om een versie zonder.'],
    ['Encrypt', /\/Encrypt(?![A-Za-z0-9])/g, 'info', 'De pdf is versleuteld of heeft rechtenbeperkingen. Metadata kan dan onleesbaar zijn.', 'Gebruik qpdf --decrypt op een kopie als je het wachtwoord mag gebruiken.'],
    ['ObjStm', /\/ObjStm(?![A-Za-z0-9])/g, 'info', 'Objecten zitten gecomprimeerd in objectstreams. Wat daarin staat (ook de Info en scripts) is hier niet te zien.', 'Pak ze uit met qpdf --qdf --object-streams=disable kopie.pdf uit.pdf en kijk opnieuw.'],
  ];
  function parsePdf(input) {
    const b = toU8(input); const s = latin1(b, 0, b.length);
    const res = { kind: 'pdf', tags: [], warnings: [], flags: [], xmpText: null, gps: null, thumb: null };
    const head = /%PDF-(\d\.\d)/.exec(s.slice(0, 1024));
    if (!head) { res.warnings.push('Geen %PDF-kop gevonden.'); return res; }
    res.tags.push({ g: 'PDF', t: 'PDFVersion', v: head[1] });
    if (/\/Linearized/.test(s.slice(0, 2048))) res.tags.push({ g: 'PDF', t: 'Linearized', v: 'Yes' });
    const eofs = (s.match(/%%EOF/g) || []).length;
    const lin = /\/Linearized/.test(s.slice(0, 2048));
    const updates = Math.max(0, eofs - 1 - (lin ? 1 : 0));
    res.tags.push({ g: 'PDF', t: 'IncrementalUpdates', v: String(updates) });
    res.updates = updates;
    if (!eofs) res.warnings.push('Geen %%EOF: de pdf is afgebroken.');
    // Info-dictionary: de laatste /Info in een trailer telt (die is van de laatste bewerking).
    let info = null; const refs = []; const infoRe = /\/Info\s+(\d+)\s+(\d+)\s+R/g; let m; let guard = 0;
    while ((m = infoRe.exec(s)) && guard++ < 1000) refs.push([m[1], m[2]]);
    for (let r = refs.length - 1; r >= 0 && !info; r--) {
      const objRe = new RegExp('(?:^|[^0-9])' + refs[r][0] + '\\s+' + refs[r][1] + '\\s+obj\\b', 'g'); let last = -1; let om; let g2 = 0;
      while ((om = objRe.exec(s)) && g2++ < 1000) last = om.index + om[0].length;
      if (last > 0) { const lt = s.indexOf('<<', last); if (lt >= 0 && lt - last < 200) info = pdfDict(s, lt); }
    }
    if (!info) {
      const pi = Math.max(s.lastIndexOf('/Producer'), s.lastIndexOf('/Author'), s.lastIndexOf('/Creator'));
      if (pi > 0) { const lt = s.lastIndexOf('<<', pi); if (lt >= 0 && pi - lt < 4000) info = pdfDict(s, lt); }
    }
    if (info) {
      const MAP = { Title: 'Title', Author: 'Author', Subject: 'Subject', Keywords: 'Keywords', Creator: 'Creator', Producer: 'Producer', CreationDate: 'CreateDate', ModDate: 'ModifyDate', Trapped: 'Trapped' };
      Object.keys(info).forEach((k) => {
        if (!MAP[k] && !/^[A-Z]/.test(k)) return;
        let v = info[k]; if (v == null || v === '(dictionary)') return;
        v = /Date$/.test(k) ? pdfDate(v) : cleanStr(String(v).replace(/^\//, ''));
        if (v) res.tags.push({ g: 'PDF', t: MAP[k] || k, v: v.slice(0, 2000) });
      });
    } else if (/\/ObjStm/.test(s)) res.warnings.push('Geen leesbare Info-dictionary: die zit waarschijnlijk in een gecomprimeerde objectstream.');
    const pages = (s.match(/\/Type\s*\/Page(?![s\w])/g) || []).length; if (pages) res.tags.push({ g: 'PDF', t: 'PageCount', v: String(pages) + (/\/ObjStm/.test(s) ? ' (minstens)' : '') });
    const xs = s.indexOf('<x:xmpmeta');
    if (xs >= 0) { const xe = s.indexOf('</x:xmpmeta>', xs); if (xe > xs) { res.xmpText = utf8(b, xs, xe + 12); res.tags.push(...parseXmp(res.xmpText)); } }
    PDF_RISK.forEach(([name, re, sev, text, fix]) => { const n = (s.match(re) || []).length; if (n) res.flags.push({ sev, title: name + ' (' + n + 'x)', text, fix }); });
    const obf = (s.match(/\/[A-Za-z]*#[0-9A-Fa-f]{2}[A-Za-z#0-9]*/g) || []).filter((x) => /#[0-9A-Fa-f]{2}/.test(x));
    if (obf.length) res.flags.push({ sev: 'hoog', title: 'Verstopte namen (' + obf.length + 'x, bijv. ' + obf[0].slice(0, 30) + ')', text: 'Namen met #-codes (zoals /J#61vaScript) zijn een bekende truc om filters te omzeilen. Legitieme pdf\'s doen dit zelden.', fix: 'Behandel als verdacht en analyseer met pdfid (dat telt deze vervalsingen).' });
    if (updates > 0) res.warnings.push('De pdf is na het eerste opslaan nog ' + updates + ' keer bijgewerkt (incrementele update). Oudere versies van de inhoud kunnen er nog in staan.');
    return res;
  }

  // =====================================================================
  //  ZIP, Office Open XML en OpenDocument
  // =====================================================================
  function parseZip(input) {
    const b = toU8(input); const res = { entries: [], warnings: [] };
    let eocd = -1;
    for (let i = b.length - 22; i >= Math.max(0, b.length - 22 - 65535); i--) { if (b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 5 && b[i + 3] === 6) { eocd = i; break; } }
    const push = (e) => { if (res.entries.length < 20000) res.entries.push(e); };
    if (eocd >= 0) {
      const total = le16(b, eocd + 10), cdOff = le32(b, eocd + 16);
      if (cdOff === 0xffffffff) res.warnings.push('ZIP64-archief: alleen gedeeltelijk gelezen.');
      let p = cdOff; let i = 0;
      while (i < total && i < 20000 && startsWith(b, p, 'PK\x01\x02') && inRange(b, p, 46)) {
        const nl = le16(b, p + 28), xl = le16(b, p + 30), cl = le16(b, p + 32);
        if (!inRange(b, p + 46, nl)) break;
        push({ name: utf8(b, p + 46, p + 46 + nl), flags: le16(b, p + 8), method: le16(b, p + 10), csize: le32(b, p + 20), usize: le32(b, p + 24), lho: le32(b, p + 42) });
        p += 46 + nl + xl + cl; i++;
      }
      if (i < total) res.warnings.push('De centrale map noemt ' + total + ' bestanden, er zijn er ' + i + ' gelezen (beschadigd of afgebroken).');
    } else {
      res.warnings.push('Geen einde van de centrale map: het archief is afgebroken. De lokale koppen zijn gebruikt.');
      let p = 0; let i = 0;
      while (startsWith(b, p, 'PK\x03\x04') && inRange(b, p, 30) && i++ < 20000) {
        const fl = le16(b, p + 6), cs = le32(b, p + 18), nl = le16(b, p + 26), xl = le16(b, p + 28);
        push({ name: utf8(b, p + 30, p + 30 + nl), flags: fl, method: le16(b, p + 8), csize: cs, usize: le32(b, p + 22), lho: p });
        if (fl & 8) { res.warnings.push('Lokale koppen zonder groottes (data descriptor): gestopt.'); break; }
        p += 30 + nl + xl + cs;
      }
    }
    return res;
  }
  async function readZipEntry(input, entry, cap) {
    const b = toU8(input); cap = cap || ZIP_ENTRY_CAP;
    if (!entry) throw new Error('Geen bestand.');
    if (entry.flags & 1) throw new Error(entry.name + ' is versleuteld.');
    if (entry.usize > cap) throw new Error(entry.name + ' is uitgepakt ' + fmtBytes(entry.usize) + ': te groot om hier te lezen.');
    const p = entry.lho;
    if (!startsWith(b, p, 'PK\x03\x04')) throw new Error('Lokale kop van ' + entry.name + ' niet gevonden.');
    const start = p + 30 + le16(b, p + 26) + le16(b, p + 28);
    if (!inRange(b, start, entry.csize)) throw new Error(entry.name + ' loopt voorbij het einde van het archief.');
    const data = b.subarray(start, start + entry.csize);
    if (entry.method === 0) return data.slice();
    if (entry.method === 8) return inflate(data, 'deflate-raw', cap);
    throw new Error(entry.name + ' gebruikt compressiemethode ' + entry.method + ', die we niet kennen.');
  }
  const xmlText = (x, tag) => { const m = new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>').exec(x); return m ? cleanStr(decodeXml(m[1].replace(/<[^>]*>/g, ''))) : ''; };
  const isoToExif = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(String(s).trim()); if (!m) return String(s); return m[1] + ':' + m[2] + ':' + m[3] + ' ' + (m[4] || '00') + ':' + (m[5] || '00') + ':' + (m[6] || '00') + (m[7] ? (m[7] === 'Z' ? 'Z' : m[7].replace(/^([+-]\d{2}):?(\d{2})$/, '$1:$2')) : ''); };
  /** Office Open XML (docx/xlsx/pptx) en OpenDocument: docProps, opmerkingen, macro's, wijzigingen bijhouden. */
  async function parseOoxml(input) {
    const b = toU8(input);
    const res = { kind: 'ooxml', tags: [], warnings: [], flags: [], gps: null, thumb: null, xmpText: null, people: [] };
    const z = parseZip(b); res.warnings.push(...z.warnings);
    const by = (n) => z.entries.find((e) => e.name === n);
    const names = z.entries.map((e) => e.name);
    res.tags.push({ g: 'ZIP', t: 'EntryCount', v: String(z.entries.length) });
    const read = async (n) => { const e = by(n); if (!e) return null; try { return utf8(await readZipEntry(b, e)); } catch (x) { res.warnings.push(x.message); return null; } };
    const isOdf = !!by('meta.xml') && !!by('mimetype');
    res.kind = names.some((n) => n.startsWith('word/')) ? 'docx' : names.some((n) => n.startsWith('xl/')) ? 'xlsx' : names.some((n) => n.startsWith('ppt/')) ? 'pptx' : isOdf ? 'odf' : 'zip';
    if (typeof DecompressionStream !== 'function') res.warnings.push('Je browser kan geen zip-onderdelen uitpakken (DecompressionStream ontbreekt). Probeer een recente Chrome, Edge, Firefox of Safari.');
    const add = (t, v) => { v = cleanStr(v || ''); if (v) res.tags.push({ g: 'XML', t, v: v.slice(0, 2000) }); };
    if (isOdf) {
      const meta = await read('meta.xml');
      if (meta) {
        add('Title', xmlText(meta, 'dc:title')); add('Creator', xmlText(meta, 'dc:creator')); add('InitialCreator', xmlText(meta, 'meta:initial-creator'));
        add('CreateDate', isoToExif(xmlText(meta, 'meta:creation-date'))); add('ModifyDate', isoToExif(xmlText(meta, 'dc:date'))); add('Generator', xmlText(meta, 'meta:generator'));
        add('EditingCycles', xmlText(meta, 'meta:editing-cycles')); add('EditingDuration', xmlText(meta, 'meta:editing-duration')); add('PrintDate', isoToExif(xmlText(meta, 'meta:print-date')));
      }
    }
    const core = await read('docProps/core.xml');
    if (core) {
      add('Title', xmlText(core, 'dc:title')); add('Subject', xmlText(core, 'dc:subject')); add('Creator', xmlText(core, 'dc:creator')); add('Keywords', xmlText(core, 'cp:keywords'));
      add('Description', xmlText(core, 'dc:description')); add('LastModifiedBy', xmlText(core, 'cp:lastModifiedBy')); add('RevisionNumber', xmlText(core, 'cp:revision'));
      add('LastPrinted', isoToExif(xmlText(core, 'cp:lastPrinted'))); add('CreateDate', isoToExif(xmlText(core, 'dcterms:created'))); add('ModifyDate', isoToExif(xmlText(core, 'dcterms:modified'))); add('Category', xmlText(core, 'cp:category'));
    }
    const app = await read('docProps/app.xml');
    if (app) {
      add('Template', xmlText(app, 'Template'));
      const tt = xmlText(app, 'TotalTime'); if (tt && /^\d+$/.test(tt)) add('TotalEditTime', tt + ' min' + (+tt >= 60 ? ' (' + Math.floor(tt / 60) + ' u ' + (tt % 60) + ' min)' : ''));
      ['Pages', 'Words', 'Characters', 'Application', 'DocSecurity', 'Lines', 'Paragraphs', 'Slides', 'Notes', 'HiddenSlides', 'Company', 'Manager', 'AppVersion', 'HyperlinkBase'].forEach((t) => add(t, xmlText(app, t)));
    }
    const custom = await read('docProps/custom.xml');
    if (custom) { const re = /<property[^>]*\sname="([^"]*)"[^>]*>([\s\S]*?)<\/property>/g; let m; let g = 0; while ((m = re.exec(custom)) && g++ < 200) add(cleanStr(decodeXml(m[1])).replace(/\s+/g, ''), m[2].replace(/<[^>]*>/g, '')); }
    // Wie heeft er gewerkt? Wijzigingen bijhouden, opmerkingen en people.xml.
    const people = new Set();
    const collect = (x) => { if (!x) return 0; const re = /\s(?:w:author|w15:author|authorId|author)="([^"]{1,120})"/g; let m; let g = 0; while ((m = re.exec(x)) && g++ < 5000) people.add(cleanStr(decodeXml(m[1]))); return g; };
    if (res.kind === 'docx') {
      const doc = await read('word/document.xml');
      if (doc) {
        const ins = (doc.match(/<w:ins\s/g) || []).length, del = (doc.match(/<w:del\s/g) || []).length;
        if (ins || del) { res.tags.push({ g: 'Document', t: 'TrackedChanges', v: ins + ' invoegingen, ' + del + ' verwijderingen' }); res.flags.push({ sev: 'middel', title: 'Wijzigingen bijhouden staat nog in het document', text: 'Verwijderde tekst is niet weg: wie het document opent, kan de oude tekst en de namen van de bewerkers terugzien.', fix: 'Accepteer of weiger alle wijzigingen (Controleren > Accepteren) en controleer met Document inspecteren.' }); }
        collect(doc);
      }
      collect(await read('word/comments.xml')); collect(await read('word/people.xml'));
    }
    for (const n of names.filter((x) => /^(xl\/comments\d*\.xml|ppt\/commentAuthors\.xml|xl\/persons\/person\.xml)$/.test(x)).slice(0, 10)) {
      const x = await read(n); if (!x) continue; collect(x);
      const res2 = [/<author>([^<]{1,120})<\/author>/g, /<(?:p:cmAuthor|person)\b[^>]*?\s(?:name|displayName)="([^"]{1,120})"/g];
      res2.forEach((re) => { let m; let g = 0; while ((m = re.exec(x)) && g++ < 500) { const v = cleanStr(decodeXml(m[1])); if (v) people.add(v); } });
    }
    res.people = Array.from(people).filter(Boolean).slice(0, 50);
    if (res.people.length) res.tags.push({ g: 'Document', t: 'Authors', v: res.people.join(', ') });
    const has = (re) => names.filter((n) => re.test(n));
    const vba = has(/vbaProject\.bin$/i);
    if (vba.length) res.flags.push({ sev: 'hoog', title: 'Macro\'s (' + vba.join(', ') + ')', text: 'Het bestand bevat VBA-macro\'s. Macro\'s uit e-mail en downloads zijn een van de meest gebruikte manieren om binnen te komen.', fix: 'Laat macro\'s uit staan (beleid: macro\'s van internet blokkeren). Analyseer ze met olevba in een sandbox.' });
    const cm = has(/(^word\/comments\.xml$|^xl\/comments\d*\.xml$|^xl\/threadedComments\/|^ppt\/comments\/)/);
    if (cm.length) res.flags.push({ sev: 'middel', title: 'Opmerkingen (' + cm.length + ' onderdeel' + (cm.length > 1 ? 'en' : '') + ')', text: 'Opmerkingen bevatten vaak interne discussie en namen. Die gaan mee als je het bestand deelt.', fix: 'Verwijder opmerkingen voor je deelt (Document inspecteren).' });
    const emb = has(/\/embeddings\//);
    if (emb.length) res.flags.push({ sev: 'middel', title: 'Ingesloten objecten (' + emb.length + ')', text: 'Er zitten andere bestanden in (bijv. een Excel-blad in Word). Die hebben hun eigen metadata en kunnen meer laten zien dan zichtbaar is.', fix: 'Pak ze uit en controleer ze apart, of plak alleen een afbeelding.' });
    const ext = has(/externalLinks?\//i);
    if (ext.length) res.flags.push({ sev: 'middel', title: 'Externe koppelingen (' + ext.length + ')', text: 'Koppelingen naar andere bestanden of netwerkpaden. Die verraden mappen en servernamen, en kunnen bij openen een verbinding maken.', fix: 'Verbreek de koppelingen (Gegevens > Koppelingen bewerken).' });
    const cx = has(/^customXml\//);
    if (cx.length) res.flags.push({ sev: 'info', title: 'customXml (' + cx.length + ' onderdelen)', text: 'Extra XML, vaak van SharePoint of een documentbeheersysteem. Kan site-adressen en interne ID\'s bevatten.', fix: 'Kijk erin met: unzip -p bestand.docx \'customXml/*\'.' });
    const tpl = res.tags.find((t) => t.t === 'Template' && /\\Users\\|\/Users\/|\/home\/|\\\\/.test(t.v));
    if (tpl) res.flags.push({ sev: 'middel', title: 'Pad in de sjabloonnaam', text: 'Het sjabloon verwijst naar ' + tpl.v + '. Daarin staan vaak een gebruikersnaam of servernaam.', fix: 'Koppel het document los van het sjabloon of sla het op vanuit een schoon sjabloon.' });
    const th = names.find((n) => /^docProps\/thumbnail\.(jpeg|jpg|png)$|^Thumbnails\/thumbnail\.png$/.test(n));
    if (th) { try { const tb = await readZipEntry(b, by(th), 2 * 1024 * 1024); res.thumb = { bytes: tb, mime: /png$/.test(th) ? 'image/png' : 'image/jpeg', length: tb.length }; res.tags.push({ g: 'ZIP', t: 'Thumbnail', v: th + ' (' + tb.length + ' bytes)' }); } catch (e) { res.warnings.push(e.message); } }
    return res;
  }

  // =====================================================================
  //  Strings en analyse van een heel bestand
  // =====================================================================
  function extractStrings(input, min, max, wide) {
    const b = toU8(input); min = Math.max(2, min || 6); max = max || 500; const out = [];
    let start = -1;
    for (let i = 0; i <= b.length && out.length < max; i++) {
      const c = i < b.length ? b[i] : 0; const pr = c >= 0x20 && c < 0x7f || c === 9;
      if (pr) { if (start < 0) start = i; }
      else { if (start >= 0 && i - start >= min) out.push({ off: start, text: latin1(b, start, Math.min(i, start + 200)) + (i - start > 200 ? '…' : '') }); start = -1; }
    }
    if (wide) {
      start = -1;
      for (let i = 0; i + 1 <= b.length && out.length < max; i += 2) {
        const c = i + 1 < b.length ? b[i] : 0; const ok = i + 1 < b.length && b[i + 1] === 0 && c >= 0x20 && c < 0x7f;
        if (ok) { if (start < 0) start = i; }
        else { if (start >= 0 && (i - start) / 2 >= min) out.push({ off: start, text: utf16(b, start, i, true).slice(0, 200), wide: true }); start = -1; }
      }
      out.sort((x, y) => x.off - y.off);
    }
    return out;
  }
  const parseExifDate = (v) => {
    const m = /^(\d{4})[:-](\d{2})[:-](\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*(Z|[+-]\d{2}:?\d{2})?/.exec(String(v || '').trim());
    if (!m || m[1] === '0000') return null;
    let tz = null; if (m[7]) tz = m[7] === 'Z' ? 0 : (m[7][0] === '-' ? -1 : 1) * (parseInt(m[7].slice(1, 3), 10) * 60 + parseInt(m[7].slice(-2), 10));
    const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) - (tz || 0) * 60000;
    return { y: +m[1], text: m[1] + '-' + m[2] + '-' + m[3] + ' ' + m[4] + ':' + m[5] + ':' + (m[6] || '00'), tz, ms };
  };
  const tzText = (tz) => (tz == null ? 'onbekend' : tz === 0 ? 'UTC' : 'UTC' + (tz > 0 ? '+' : '-') + String(Math.floor(Math.abs(tz) / 60)).padStart(2, '0') + ':' + String(Math.abs(tz) % 60).padStart(2, '0'));
  const DATE_LABELS = {
    'ExifIFD:DateTimeOriginal': ['Opname (DateTimeOriginal)', 'ExifIFD:OffsetTimeOriginal', 'create'],
    'ExifIFD:CreateDate': ['Gedigitaliseerd (CreateDate)', 'ExifIFD:OffsetTimeDigitized', 'create2'],
    'IFD0:ModifyDate': ['Laatst bewerkt (ModifyDate)', 'ExifIFD:OffsetTime', 'modify'],
    'Composite:GPSDateTime': ['GPS-tijd (altijd UTC)', null, 'gps'],
    'PDF:CreateDate': ['Pdf gemaakt', null, 'create'], 'PDF:ModifyDate': ['Pdf gewijzigd', null, 'modify'],
    'XML:CreateDate': ['Document gemaakt', null, 'create'], 'XML:ModifyDate': ['Document opgeslagen', null, 'modify'], 'XML:LastPrinted': ['Laatst afgedrukt', null, 'other'], 'XML:PrintDate': ['Laatst afgedrukt', null, 'other'],
    'PNG:ModifyDate': ['PNG gewijzigd (tIME, UTC)', null, 'modify'], 'PNG:CreationTime': ['PNG gemaakt (tekstveld)', null, 'create'],
    'XMP-xmp:CreateDate': ['XMP gemaakt', null, 'other'], 'XMP-xmp:ModifyDate': ['XMP gewijzigd', null, 'other'], 'XMP-xmp:MetadataDate': ['XMP metadata bijgewerkt', null, 'other'], 'XMP-photoshop:DateCreated': ['Photoshop: gemaakt', null, 'other'],
  };
  /** Zet de datums op een tijdlijn en zoekt tegenstrijdigheden. */
  function timelineOf(tags) {
    const get = (k) => { const i = k.indexOf(':'); const t = tags.find((x) => x.g === k.slice(0, i) && x.t === k.slice(i + 1)); return t ? t.v : null; };
    const items = [];
    Object.keys(DATE_LABELS).forEach((k) => {
      const v = get(k); if (!v) return;
      const [label, offKey, role] = DATE_LABELS[k];
      let raw = v; const off = offKey ? get(offKey) : null;
      if (off && !/(Z|[+-]\d{2}:?\d{2})$/.test(raw)) raw += off;
      const d = parseExifDate(raw); if (!d) return;
      items.push({ key: k, label, role, text: d.text, tz: d.tz, ms: d.ms, utc: k === 'Composite:GPSDateTime' || k === 'PNG:ModifyDate' });
    });
    items.sort((a, b) => a.ms - b.ms);
    const warnings = [];
    const groupOf = (k) => k.split(':')[0];
    const fam = (k) => (/^(ExifIFD|IFD0)$/.test(groupOf(k)) ? 'EXIF' : groupOf(k));
    const fams = new Set(items.map((i) => fam(i.key)));
    fams.forEach((f) => {
      const c = items.find((i) => fam(i.key) === f && i.role === 'create') || items.find((i) => fam(i.key) === f && i.role === 'create2');
      const mo = items.find((i) => fam(i.key) === f && i.role === 'modify');
      if (c && mo && (c.tz == null) === (mo.tz == null) && mo.ms < c.ms - 60000) warnings.push(mo.label + ' (' + mo.text + ') ligt vóór ' + c.label.charAt(0).toLowerCase() + c.label.slice(1) + ' (' + c.text + '). Dat kan niet bij een normaal verloop: de klok stond verkeerd, de tijden zijn met de hand aangepast, of het bestand is uit een ander bestand samengesteld.');
    });
    const zones = new Set(items.filter((i) => !i.utc && i.tz != null).map((i) => i.tz));
    if (zones.size > 1) warnings.push('De tijden staan in verschillende tijdzones (' + Array.from(zones).map(tzText).join(', ') + '). Het bestand is dus op verschillende plekken of apparaten bewerkt, of een programma heeft de tijdzone anders opgeslagen.');
    const dto = items.find((i) => i.key === 'ExifIFD:DateTimeOriginal'); const gps = items.find((i) => i.key === 'Composite:GPSDateTime');
    if (dto && gps) {
      if (dto.tz == null) { const naive = parseExifDate(get('ExifIFD:DateTimeOriginal')); const diff = Math.round((naive.ms - gps.ms) / 900000) * 15; if (Math.abs(diff) <= 14 * 60) warnings.push('De opnametijd heeft geen tijdzone, maar de GPS-tijd (UTC) wel. Uit het verschil volgt tijdzone ' + tzText(diff) + '.'); }
      else if (Math.abs(dto.ms - gps.ms) > 5 * 60000) warnings.push('Opnametijd en GPS-tijd verschillen ' + Math.round(Math.abs(dto.ms - gps.ms) / 60000) + ' minuten. De klok van de camera liep niet gelijk, of een van de twee is aangepast.');
    }
    return { items, warnings };
  }
  /** Wat verraadt dit bestand over de maker? Per punt: wat, waarom het telt en wat je ermee doet. */
  function privacyOf(res) {
    const tags = res.tags || []; const out = [];
    const pick = (names, groups) => tags.filter((t) => names.includes(t.t) && (!groups || groups.some((g) => t.g === g || t.g.startsWith(g))));
    const uniq = (list) => Array.from(new Set(list.map((t) => t.v))).filter(Boolean);
    if (res.gps && res.gps.lat != null) {
      const { lat, lon, alt } = res.gps;
      out.push({ sev: 'hoog', key: 'gps', title: 'Locatie: ' + lat.toFixed(6) + ', ' + lon.toFixed(6) + (alt != null ? ' (hoogte ' + alt.toFixed(1) + ' m)' : ''), text: 'De GPS-gegevens wijzen de plek aan waar dit is gemaakt, tot op enkele meters. Bij een foto van thuis is dat je adres. Op de kaart: https://www.openstreetmap.org/?mlat=' + lat.toFixed(6) + '&mlon=' + lon.toFixed(6) + '#map=18/' + lat.toFixed(5) + '/' + lon.toFixed(5) + ' (kopieer zelf: deze tool maakt geen verbinding).', fix: 'Wis de locatie voor je deelt (zie Metadata wissen) of zet locatie-tags uit in de camera-app. Sociale media halen dit meestal weg, mail en chatbijlagen niet.' });
    }
    const dev = uniq(pick(['Make', 'Model', 'LensMake', 'LensModel', 'HostComputer'], ['IFD0', 'ExifIFD', 'XMP']));
    const ser = pick(['SerialNumber', 'LensSerialNumber', 'InternalSerialNumber', 'BodySerialNumber', 'OwnerName', 'ImageUniqueID'], ['IFD0', 'ExifIFD', 'XMP']);
    if (dev.length || ser.length) out.push({ sev: ser.length ? 'middel' : 'laag', key: 'device', title: 'Apparaat: ' + dev.join(' / ') + (ser.length ? ' (' + ser.map((t) => (t.t === 'SerialNumber' ? 'BodySerialNumber' : t.t) + ' ' + t.v).join(', ') + ')' : ''), text: ser.length ? 'Met het serienummer van camera of lens koppel je foto\'s van hetzelfde toestel aan elkaar, ook als ze op verschillende sites staan. Rechercheurs en stalkers gebruiken dit allebei.' : 'Het merk en model zegt welk toestel is gebruikt. Op zich weinig, maar samen met tijden en plek een vingerafdruk.', fix: 'Wis de EXIF-gegevens voor je publiceert.' });
    const sw = uniq(pick(['Software', 'ProcessingSoftware', 'CreatorTool', 'Producer', 'Creator', 'Application', 'AppVersion', 'Generator', 'HistorySoftwareAgent', 'SoftwareAgent'], ['IFD0', 'PDF', 'XMP', 'XML', 'PNG']).filter((t) => !(t.g === 'XML' && t.t === 'Creator') && !(t.g.startsWith('XMP-dc'))));
    if (sw.length) out.push({ sev: 'laag', key: 'software', title: 'Software: ' + sw.slice(0, 6).join(', '), text: 'Laat zien welke programma\'s (en versies) de maker gebruikt. Een aanvaller zoekt hiermee verouderde software; voor jou is het een spoor naar de werkwijze.', fix: 'Houd software bij. Laat bij publicaties de producer- en versievelden leeg.' });
    const who = uniq(pick(['Artist', 'Copyright', 'XPAuthor', 'Author', 'Creator', 'Rights', 'LastModifiedBy', 'Company', 'Manager', 'OwnerName', 'InitialCreator', 'By-line', 'CopyrightNotice', 'Writer-Editor', 'Authors'], ['IFD0', 'ExifIFD', 'PDF', 'XMP-dc', 'XML', 'PNG', 'IPTC', 'Document']).filter((t) => !(t.g === 'PDF' && t.t === 'Creator')));
    if (who.length) out.push({ sev: 'middel', key: 'author', title: 'Namen: ' + who.slice(0, 8).join(', '), text: 'Namen van auteur, laatste bewerker en bedrijf zijn goud voor OSINT: je leidt er gebruikersnamen en e-mailadressen uit af, en ze zijn een opstap voor phishing.', fix: 'Vul bij een klantlevering een functionele auteur in en verwijder persoonlijke gegevens (Word: Document inspecteren).' });
    const lmb = tags.find((t) => t.t === 'LastModifiedBy');
    if (lmb) out.push({ sev: 'middel', key: 'lastmod', title: 'Laatst bewerkt door: ' + lmb.v, text: 'Wie het bestand het laatst opsloeg. Vaak een andere persoon dan de auteur: dat verraadt wie er aan werkte.', fix: 'Verwijder persoonlijke gegevens voor je deelt.' });
    const place = uniq(pick(['City', 'Province-State', 'Country-PrimaryLocationName', 'Location', 'Sublocation'], ['IPTC', 'XMP']));
    if (place.length) out.push({ sev: 'middel', key: 'place', title: 'Plaatsnamen: ' + place.join(', '), text: 'Ingevulde plaatsnamen zijn minder precies dan GPS, maar zeggen wel waar het werk gemaakt is.', fix: 'Wis IPTC- en XMP-plaatsvelden.' });
    const tl = res.timeline || timelineOf(tags);
    if (tl.items.length) {
      const zones = Array.from(new Set(tl.items.filter((i) => i.tz != null && !i.utc).map((i) => tzText(i.tz))));
      out.push({ sev: 'info', key: 'time', title: 'Tijden: ' + tl.items.length + ' datum' + (tl.items.length > 1 ? 's' : '') + (zones.length ? ', tijdzone ' + zones.join(' en ') : ''), text: 'Wanneer er gewerkt is, en in welk deel van de wereld (tijdzone). Een patroon van tijden zegt iets over werkuren en reizen.', fix: 'Bij gevoelige publicaties: wis de datums of zet ze op de publicatiedatum.' });
    }
    const et = tags.find((t) => t.t === 'TotalEditTime' || t.t === 'EditingDuration');
    if (et) out.push({ sev: 'info', key: 'edit', title: 'Bewerkingstijd: ' + et.v, text: 'Hoe lang er aan het document is gewerkt. Een korte tijd bij een lang document wijst op kopiëren uit een ander bestand.', fix: 'Geen actie nodig, maar weet dat het meegaat.' });
    if (res.thumb) out.push({ sev: 'middel', key: 'thumb', title: 'Ingebedde miniatuur (' + res.thumb.length + ' bytes)', text: 'Een kleine voorbeeldafbeelding in het bestand. Na bijsnijden of wegpoetsen laat die soms nog het origineel zien.', fix: 'Wis de metadata; dan gaat de miniatuur mee.' });
    const cm = tags.filter((t) => (t.t === 'Comment' && t.g === 'File') || t.t === 'UserComment' || t.t === 'XPComment' || t.t === 'ImageDescription' || t.t === 'Description' || t.t === 'Caption-Abstract');
    if (cm.length) out.push({ sev: 'laag', key: 'comment', title: 'Commentaar en beschrijving: ' + cm.map((t) => t.v).join(' | ').slice(0, 160), text: 'Vrije tekst die makers of programma\'s in het bestand zetten. Lees het: er staat soms meer in dan bedoeld.', fix: 'Wis commentaarvelden voor publicatie.' });
    return out;
  }
  /** Analyseert een heel bestand: type, metadata per formaat, privacy en tijdlijn. */
  async function analyze(input, name) {
    const b = toU8(input);
    const m = magic(b);
    let res;
    if (m.id === 'jpeg') res = parseJpeg(b);
    else if (m.id === 'png') res = parsePng(b);
    else if (m.id === 'pdf') res = parsePdf(b);
    else if (['docx', 'xlsx', 'pptx', 'odf', 'zip', 'epub', 'jar', 'apk'].includes(m.id)) res = await parseOoxml(b);
    else if (m.id === 'tiff') { res = { kind: 'tiff', warnings: [], flags: [] }; const ex = parseExif(b); Object.assign(res, { tags: ex.tags, gps: ex.gps, thumb: ex.thumb }); res.warnings.push(...ex.warnings); }
    else res = { kind: 'other', tags: [], warnings: [], flags: [], gps: null, thumb: null };
    res.flags = res.flags || [];
    if (res.pending && res.pending.length) {
      for (const pd of res.pending.slice(0, 50)) {
        try {
          const out = await inflate(pd.data, 'deflate', 2 * 1024 * 1024);
          if (pd.enc === 'xmp') { res.xmpText = utf8(out); res.tags.push(...parseXmp(res.xmpText)); }
          else res.tags.push({ g: pd.g, t: pd.t || 'Text', v: cleanStr(pd.enc === 'utf8' ? utf8(out) : latin1(out)).slice(0, 4000) });
        } catch (e) { res.tags.push({ g: pd.g, t: pd.t || 'Text', v: '(gecomprimeerd, niet uit te pakken: ' + e.message + ')' }); }
      }
      delete res.pending;
    }
    const file = [{ g: 'File', t: 'FileName', v: String(name || 'bestand') }, { g: 'File', t: 'FileSize', v: fmtBytes(b.length) }, { g: 'File', t: 'FileType', v: m.name }];
    res.tags = file.concat(res.tags);
    res.name = String(name || 'bestand'); res.size = b.length; res.magic = m; res.mismatch = extMismatch(name, m);
    if (res.kind === 'other') res.strings = extractStrings(b, 6, 20);
    res.timeline = timelineOf(res.tags);
    res.privacy = privacyOf(res);
    return res;
  }
  function toExiftoolText(res) {
    return res.tags.map((t) => ('[' + t.g + ']').padEnd(16) + ' ' + t.t.padEnd(32) + ': ' + String(t.v).replace(/\s*\n\s*/g, ' ')).join('\n');
  }
  function toJson(res) {
    const o = { SourceFile: res.name };
    res.tags.forEach((t) => { const k = t.g + ':' + t.t; if (o[k] == null) o[k] = t.v; else if (Array.isArray(o[k])) o[k].push(t.v); else o[k] = [o[k], t.v]; });
    return JSON.stringify([o], null, 2);
  }

  // =====================================================================
  //  Demo's (fictief, in code gebouwd)
  // =====================================================================
  const BASE_JPEG_B64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCSz0/p8tFFFOpVlzGODrz9ktT/2Q==';
  function b64bytes(s) {
    if (typeof atob === 'function') { const bin = atob(s); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
    return toU8(Buffer.from(s, 'base64'));
  }
  const concat = (list) => { const n = list.reduce((s, x) => s + x.length, 0); const o = new Uint8Array(n); let p = 0; list.forEach((x) => { o.set(x, p); p += x.length; }); return o; };
  /** Schrijft een klein TIFF/EXIF-blok (little-endian). spec: { ifd0, exif, gps, ifd1, thumb }. Waarden: [tag, type, waarde]. */
  function buildTiff(spec) {
    const enc = (type, v) => {
      if (type === 2) { const s = String(v) + '\0'; return toU8(s); }
      if (type === 7) return toU8(v);
      const size = T_SIZE[type]; const arr = Array.isArray(v) ? v : [v]; const out = new Uint8Array(size * arr.length); const dv = new DataView(out.buffer);
      arr.forEach((x, i) => { const o = i * size; if (type === 1) out[o] = x; else if (type === 3) dv.setUint16(o, x, true); else if (type === 4) dv.setUint32(o, x, true); else if (type === 5) { dv.setUint32(o, x[0], true); dv.setUint32(o + 4, x[1], true); } });
      return out;
    };
    const ifds = { ifd0: (spec.ifd0 || []).slice(), exif: (spec.exif || []).slice(), gps: (spec.gps || []).slice(), ifd1: (spec.ifd1 || []).slice() };
    if (ifds.exif.length) ifds.ifd0.push([0x8769, 4, 0]);
    if (ifds.gps.length) ifds.ifd0.push([0x8825, 4, 0]);
    if (spec.thumb) ifds.ifd1.push([0x0201, 4, 0], [0x0202, 4, spec.thumb.length]);
    const order = ['ifd0', 'exif', 'gps', 'ifd1'].filter((k) => ifds[k].length);
    const encd = {}; const offs = {}; let off = 8;
    order.forEach((k) => {
      ifds[k].sort((a, b) => a[0] - b[0]);
      encd[k] = ifds[k].map(([tag, type, v]) => ({ tag, type, data: enc(type, v), count: type === 2 ? String(v).length + 1 : type === 7 ? toU8(v).length : (Array.isArray(v) ? v.length : 1) }));
      offs[k] = off; off += 2 + encd[k].length * 12 + 4;
      encd[k].forEach((e) => { if (e.data.length > 4) { e.off = off; off += e.data.length + (e.data.length & 1); } });
    });
    const thumbOff = off; if (spec.thumb) off += spec.thumb.length;
    const out = new Uint8Array(off); const dv = new DataView(out.buffer);
    out.set([0x49, 0x49, 0x2a, 0x00]); dv.setUint32(4, offs.ifd0, true);
    order.forEach((k) => {
      let p = offs[k]; dv.setUint16(p, encd[k].length, true); p += 2;
      encd[k].forEach((e) => {
        if (e.tag === 0x8769) e.data = enc(4, offs.exif); if (e.tag === 0x8825) e.data = enc(4, offs.gps); if (e.tag === 0x0201) e.data = enc(4, thumbOff);
        dv.setUint16(p, e.tag, true); dv.setUint16(p + 2, e.type, true); dv.setUint32(p + 4, e.count, true);
        if (e.data.length <= 4) out.set(e.data, p + 8); else { dv.setUint32(p + 8, e.off, true); out.set(e.data, e.off); }
        p += 12;
      });
      dv.setUint32(p, k === 'ifd0' && offs.ifd1 ? offs.ifd1 : 0, true);
    });
    if (spec.thumb) out.set(spec.thumb, thumbOff);
    return out;
  }
  const seg = (marker, payload) => { const len = payload.length + 2; return concat([new Uint8Array([0xff, marker, len >> 8, len & 255]), payload]); };
  /** De voorbeeldfoto: een 8x8-JPEG met fictieve camera, tijden, GPS (omgeving Amsterdam), XMP en commentaar. */
  function demoJpeg() {
    const base = b64bytes(BASE_JPEG_B64);
    const deg = (x) => { const d = Math.floor(x), mf = (x - d) * 60, m = Math.floor(mf), s = Math.round((mf - m) * 60 * 100); return [[d, 1], [m, 1], [s, 100]]; };
    const tiff = buildTiff({
      ifd0: [[0x010f, 2, 'NineMinds Optics'], [0x0110, 2, 'Demo-Cam X100'], [0x0112, 3, 1], [0x011a, 5, [[72, 1]]], [0x011b, 5, [[72, 1]]], [0x0128, 3, 2], [0x0131, 2, 'Fotobewerker 3.1 (fictief)'], [0x0132, 2, '2026:06:13 22:10:05'], [0x013b, 2, 'J. de Vries (fictief)'], [0x8298, 2, '(c) 2026 Voorbeeldstudio BV']],
      exif: [[0x829a, 5, [[1, 250]]], [0x829d, 5, [[28, 10]]], [0x8827, 3, 200], [0x9000, 7, '0232'], [0x9003, 2, '2026:06:14 09:41:22'], [0x9004, 2, '2026:06:14 09:41:22'], [0x9010, 2, '+00:00'], [0x9011, 2, '+02:00'], [0x9012, 2, '+02:00'], [0x920a, 5, [[350, 10]]], [0x9286, 7, 'ASCII\0\0\0Terras bij de gracht, voor de klant'], [0xa431, 2, 'NM-0004217'], [0xa434, 2, 'NM 35mm f/2.8 Demo'], [0xa435, 2, 'LNS-88213']],
      gps: [[0x0000, 1, [2, 3, 0, 0]], [0x0001, 2, 'N'], [0x0002, 5, deg(52.3731)], [0x0003, 2, 'E'], [0x0004, 5, deg(4.8922)], [0x0005, 1, [0]], [0x0006, 5, [[32, 10]]], [0x0007, 5, [[7, 1], [41, 1], [22, 1]]], [0x001d, 2, '2026:06:14']],
      ifd1: [[0x0103, 3, 6]], thumb: base,
    });
    const app1 = seg(0xe1, concat([toU8('Exif\0\0'), tiff]));
    const xmp = '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmp:CreatorTool="Fotobewerker 3.1 (fictief)" xmp:CreateDate="2026-06-14T09:41:22+02:00" xmp:ModifyDate="2026-06-13T22:10:05Z"><dc:creator><rdf:Seq><rdf:li>J. de Vries (fictief)</rdf:li></rdf:Seq></dc:creator><dc:rights><rdf:Alt><rdf:li xml:lang="x-default">(c) 2026 Voorbeeldstudio BV</rdf:li></rdf:Alt></dc:rights></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>';
    const app1x = seg(0xe1, concat([toU8(XMP_NS), new TextEncoder().encode(xmp)]));
    const com = seg(0xfe, toU8('Demobestand van de NineMinds Cyber Dojo (alles fictief)'));
    return concat([base.subarray(0, 20), app1, app1x, com, base.subarray(20)]);
  }
  function adler32(b) { let a = 1, s = 0; for (let i = 0; i < b.length; i++) { a = (a + b[i]) % 65521; s = (s + a) % 65521; } return ((s << 16) | a) >>> 0; }
  function pngChunk(type, data) {
    const t = toU8(type); const len = new Uint8Array(4); new DataView(len.buffer).setUint32(0, data.length);
    const body = concat([t, data]); const crc = new Uint8Array(4); new DataView(crc.buffer).setUint32(0, crc32(body, 0, body.length));
    return concat([len, body, crc]);
  }
  /** Het hex-demobestand: "vakantiefoto.jpg" dat eigenlijk een PNG is, met tekst na IEND. */
  function demoHex() {
    const w = 4, h = 4; const raw = new Uint8Array(h * (1 + w * 3));
    for (let y = 0; y < h; y++) { raw[y * (1 + w * 3)] = 0; for (let x = 0; x < w; x++) { const o = y * (1 + w * 3) + 1 + x * 3; raw[o] = 30 + x * 50; raw[o + 1] = 60 + y * 40; raw[o + 2] = 140; } }
    const zl = concat([new Uint8Array([0x78, 0x01, 0x01, raw.length & 255, raw.length >> 8, ~raw.length & 255, (~raw.length >> 8) & 255]), raw, (() => { const a = new Uint8Array(4); new DataView(a.buffer).setUint32(0, adler32(raw)); return a; })()]);
    const ihdr = new Uint8Array(13); const dv = new DataView(ihdr.buffer); dv.setUint32(0, w); dv.setUint32(4, h); ihdr[8] = 8; ihdr[9] = 2;
    const tail = toU8('\n--- notitie (fictief) ---\nOefenvlag: NM{data-na-IEND-gevonden}\nDeze tekst staat na het einde van de afbeelding. Een fotoviewer laat hem niet zien.\n');
    return concat([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pngChunk('IHDR', ihdr), pngChunk('tEXt', toU8('Software\0Schermknipper 2.0 (fictief)')), pngChunk('IDAT', zl), pngChunk('IEND', new Uint8Array(0)), tail]);
  }

  // =====================================================================
  //  Hex: patronen, zoeken, entropie, inspectie
  // =====================================================================
  /** Maakt een zoekpatroon. mode: 'hex' (met ?? als jokerteken), 'ascii' of 'utf16'. */
  function parsePattern(str, mode) {
    const s = String(str || '');
    if (mode === 'ascii' || mode === 'utf16') {
      if (!s) return { error: 'Typ tekst om te zoeken.' };
      const u = mode === 'ascii' ? new TextEncoder().encode(s) : (() => { const a = new Uint8Array(s.length * 2); for (let i = 0; i < s.length; i++) { a[i * 2] = s.charCodeAt(i) & 255; a[i * 2 + 1] = s.charCodeAt(i) >> 8; } return a; })();
      return { bytes: u, mask: new Uint8Array(u.length).fill(1) };
    }
    const t = s.replace(/0x/gi, '').replace(/[\s,]+/g, '');
    if (!t) return { error: 'Typ hex-bytes, bijvoorbeeld 50 4B ?? 04.' };
    if (t.length % 2) return { error: 'Oneven aantal hex-tekens: elke byte is twee tekens.' };
    const bytes = new Uint8Array(t.length / 2), mask = new Uint8Array(t.length / 2);
    for (let i = 0; i < t.length; i += 2) {
      const p = t.substr(i, 2);
      if (p === '??') { mask[i / 2] = 0; continue; }
      if (!/^[0-9a-fA-F]{2}$/.test(p)) return { error: '"' + p + '" is geen hex-byte (gebruik 0-9, A-F of ??).' };
      bytes[i / 2] = parseInt(p, 16); mask[i / 2] = 1;
    }
    if (!mask.some((x) => x)) return { error: 'Alleen jokertekens: geef minstens één echte byte.' };
    return { bytes, mask };
  }
  /** Zoekt een patroon vanaf `from` (vooruit of achteruit). Geeft de offset of -1. */
  function findPattern(input, pat, from, backwards) {
    const b = toU8(input); if (!pat || !pat.bytes || !pat.bytes.length) return -1;
    const n = pat.bytes.length; const a = pat.mask.indexOf(1); const fb = pat.bytes[a];
    const match = (i) => { for (let j = 0; j < n; j++) if (pat.mask[j] && b[i + j] !== pat.bytes[j]) return false; return true; };
    if (!backwards) {
      for (let i = Math.max(0, from | 0); i + n <= b.length; i++) { const k = b.indexOf(fb, i + a); if (k < 0) return -1; i = k - a; if (i + n > b.length) return -1; if (i >= 0 && match(i)) return i; }
      return -1;
    }
    for (let i = Math.min(from | 0, b.length - n); i >= 0; i--) { const k = b.lastIndexOf(fb, i + a); if (k < 0) return -1; i = k - a; if (i < 0) return -1; if (match(i)) return i; }
    return -1;
  }
  function findAll(input, pat, max) {
    const b = toU8(input); const out = []; let i = 0; max = max || 10000;
    while (out.length < max) { const k = findPattern(b, pat, i, false); if (k < 0) break; out.push(k); i = k + 1; }
    return out;
  }
  /** Shannon-entropie per blok (0 = altijd dezelfde byte, 8 = volkomen willekeurig). */
  function entropyBlocks(input, size) {
    const b = toU8(input); size = Math.max(16, size || 256); const n = Math.ceil(b.length / size); const out = new Float64Array(n); const cnt = new Uint32Array(256);
    const L = new Float64Array(size + 1); for (let c = 1; c <= size; c++) { const p = c / size; L[c] = -p * Math.log2(p); }
    for (let k = 0; k < n; k++) {
      cnt.fill(0); const s = k * size, e = Math.min(b.length, s + size), len = e - s;
      for (let i = s; i < e; i++) cnt[b[i]]++;
      let h = 0;
      if (len === size) { for (let c = 0; c < 256; c++) h += L[cnt[c]]; }
      else for (let c = 0; c < 256; c++) if (cnt[c]) { const p = cnt[c] / len; h -= p * Math.log2(p); }
      out[k] = h;
    }
    return Array.from(out);
  }
  /** De waarde op een offset op alle gangbare manieren gelezen. */
  function inspect(input, off) {
    const b = toU8(input); const rows = [];
    if (!(off >= 0 && off < b.length)) return rows;
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const has = (n) => off + n <= b.length;
    const two = (fn) => [fn(true), fn(false)];
    const fmtF = (x) => (Number.isFinite(x) ? (Math.abs(x) > 1e-4 && Math.abs(x) < 1e15 || x === 0 ? String(+x.toPrecision(9)) : x.toExponential(6)) : String(x));
    rows.push(['int8 / uint8', String(dv.getInt8(off)), String(b[off])]);
    rows.push(['int16', ...(has(2) ? two((le) => String(dv.getInt16(off, le))) : ['—', '—'])]);
    rows.push(['uint16', ...(has(2) ? two((le) => String(dv.getUint16(off, le))) : ['—', '—'])]);
    rows.push(['int32', ...(has(4) ? two((le) => String(dv.getInt32(off, le))) : ['—', '—'])]);
    rows.push(['uint32', ...(has(4) ? two((le) => String(dv.getUint32(off, le))) : ['—', '—'])]);
    rows.push(['int64', ...(has(8) && dv.getBigInt64 ? two((le) => dv.getBigInt64(off, le).toString()) : ['—', '—'])]);
    rows.push(['uint64', ...(has(8) && dv.getBigUint64 ? two((le) => dv.getBigUint64(off, le).toString()) : ['—', '—'])]);
    rows.push(['float32', ...(has(4) ? two((le) => fmtF(dv.getFloat32(off, le))) : ['—', '—'])]);
    rows.push(['float64', ...(has(8) ? two((le) => fmtF(dv.getFloat64(off, le))) : ['—', '—'])]);
    const unix = (le) => { const v = dv.getUint32(off, le); const d = new Date(v * 1000); return v && d.getUTCFullYear() < 2107 ? d.toISOString().replace('T', ' ').replace('.000Z', ' UTC') : 'geen datum'; };
    rows.push(['Unix-tijd (32-bit)', ...(has(4) ? two(unix) : ['—', '—'])]);
    const ft = (le) => { const v = dv.getBigUint64(off, le); const ms = Number(v / 10000n) - 11644473600000; const d = new Date(ms); return v && ms > 0 && d.getUTCFullYear() < 2200 ? d.toISOString().replace('T', ' ').replace('Z', ' UTC') : 'geen datum'; };
    rows.push(['Windows FILETIME', ...(has(8) && dv.getBigUint64 ? two(ft) : ['—', '—'])]);
    rows.push(['bits', b[off].toString(2).padStart(8, '0'), '']);
    rows.push(['teken', b[off] >= 32 && b[off] < 127 ? JSON.stringify(String.fromCharCode(b[off])) : b[off] < 32 ? 'stuurteken ' + b[off] : 'niet-ASCII', '']);
    return rows;
  }
  const SIGS = [
    ['PNG', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]], ['JPEG', [0xff, 0xd8, 0xff, null]], ['ZIP (lokale kop)', toU8('PK\x03\x04')], ['PDF', toU8('%PDF-')], ['GIF', toU8('GIF89a')], ['GIF', toU8('GIF87a')],
    ['7-Zip', [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]], ['RAR', toU8('Rar!\x1a\x07')], ['gzip', [0x1f, 0x8b, 0x08]], ['ELF', [0x7f, 0x45, 0x4c, 0x46]], ['SQLite', toU8('SQLite format 3\0')], ['IEND (einde PNG)', toU8('IEND')], ['PE-kop', toU8('PE\0\0')],
  ];
  /** Bekende handtekeningen verderop in het bestand (zoals binwalk). */
  function scanSignatures(input, max) {
    const b = toU8(input); const out = []; max = max || 60;
    SIGS.forEach(([name, sig]) => {
      const bytes = Uint8Array.from(sig.map ? Array.from(sig, (x) => (x == null ? 0 : x)) : sig); const mask = Uint8Array.from(Array.from(sig, (x) => (x == null ? 0 : 1)));
      const pat = { bytes, mask }; let i = name === 'IEND (einde PNG)' || name === 'PE-kop' ? 0 : 1; let n = 0;
      while (n++ < 20 && out.length < max * 3) { const k = findPattern(b, pat, i, false); if (k < 0) break; out.push({ off: k, name }); i = k + 1; }
    });
    out.sort((x, y) => x.off - y.off);
    return out.filter((x) => x.name !== 'JPEG' || b[x.off + 3] >= 0xc0).slice(0, max);
  }
  function parseOffset(s, max) {
    const t = String(s || '').trim().replace(/_/g, '');
    let v = NaN;
    if (/^(0x|\$|#)[0-9a-f]+$/i.test(t)) v = parseInt(t.replace(/^(0x|\$|#)/i, ''), 16);
    else if (/^[0-9a-f]+h$/i.test(t)) v = parseInt(t.slice(0, -1), 16);
    else if (/^\d+$/.test(t)) v = parseInt(t, 10);
    else if (/^[0-9a-f]+$/i.test(t)) v = parseInt(t, 16);
    if (!Number.isFinite(v)) return { error: 'Geen geldige offset. Gebruik 0x1F0 (hex) of 496 (decimaal).' };
    if (max != null && (v < 0 || v >= max)) return { error: 'Offset ' + hexOff(v) + ' ligt buiten het bestand (0 tot ' + hexOff(Math.max(0, max - 1)) + ').' };
    return { value: v };
  }

  Object.assign(HD, { filesToU8: toU8, magic, extMismatch, exeDetails, trailingData, parseExif, parseXmp, parseJpeg, stripJpeg, parsePng, parsePdf, parseZip, readZipEntry, parseOoxml, analyzeFile: analyze, timelineOf, privacyOf, toExiftoolText, toJson, extractStrings, buildTiff, demoJpeg, demoHex, parsePattern, findPattern, findAll, entropyBlocks, inspect, scanSignatures, parseOffset, crc32: (b) => { const u = toU8(b); return crc32(u, 0, u.length); } });

  if (!CS.registerLab) return;

  // =====================================================================
  //  Gedeelde UI
  // =====================================================================
  function shell(title, bodyNode) {
    const box = el('div', { class: 'lab' });
    box.append(el('div', { class: 'lab-head' }, el('span', { class: 'title', html: title })), el('div', { class: 'lab-body' }, bodyNode));
    return box;
  }
  const copy = (txt, btn) => { if (CS.copyText) CS.copyText(txt, btn); };
  const icon = (n, s) => (CS.icon ? CS.icon(n, s || 16) : null);
  const verdict = (ok, text) => el('span', { class: 'hq-verdict ' + (ok === true ? 'ok' : ok === false ? 'no' : 'mid') }, [icon(ok === true ? 'check' : ok === false ? 'cross' : 'chevron', 15), el('span', { text })]);
  const SEV_LABEL = { hoog: 'Hoog', middel: 'Middel', laag: 'Laag', info: 'Info' };
  const sevTag = (s) => el('span', { class: 'hq-sev s-' + s, text: SEV_LABEL[s] || s });
  function checkList(items) {
    const ul = el('ul', { class: 'hq-checks' });
    items.forEach((x) => ul.append(el('li', {}, [el('div', {}, sevTag(x.sev)), el('div', {}, [
      el('strong', { text: x.title }), x.text ? el('p', { text: x.text }) : null,
      x.fix ? el('p', {}, [el('strong', { text: 'Advies: ' }), el('span', { text: x.fix })]) : null,
    ])])));
    return ul;
  }
  function cmdBlock(cmd, note) {
    const pre = el('pre', { class: 'sqlquery hq-cmd hq-code', text: cmd });
    const btn = el('button', { type: 'button', class: 'btn small', text: 'Kopieer', onclick: () => copy(cmd, btn) });
    return el('div', {}, [el('div', { class: 'hq-cmdrow' }, [pre, btn]), note ? el('p', { class: 'found-note', style: 'margin:-4px 0 10px', text: note }) : null]);
  }
  function download(name, bytes, type) {
    const url = URL.createObjectURL(new Blob([bytes], { type: type || 'application/octet-stream' }));
    const a = el('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  /** Bestand kiezen met een knop of door te slepen. Leest lokaal met FileReader. */
  function filePicker(opts) {
    const status = el('p', { class: 'found-note', role: 'status', 'aria-live': 'polite', style: 'margin:6px 0 0' });
    const input = el('input', { type: 'file', class: 'sr-only', 'aria-label': opts.label || 'Kies een bestand', tabindex: '-1' });
    const zone = el('div', { style: 'border:1px dashed var(--border-strong);padding:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;background:var(--surface)' });
    const pick = el('button', { type: 'button', class: 'btn small primary', onclick: () => input.click() }, [icon('upload'), el('span', { text: 'Kies een bestand' })]);
    zone.append(pick, el('span', { style: 'color:var(--muted);font-size:.86rem', text: 'of sleep het hierheen. Maximaal ' + fmtBytes(opts.limit) + '. Het bestand blijft op je computer.' }), input, ...(opts.extra || []));
    const take = (file) => {
      if (!file) return;
      if (file.size > opts.limit) { status.textContent = file.name + ' is ' + fmtBytes(file.size) + '. Dat is groter dan ' + fmtBytes(opts.limit) + ': kies een kleiner bestand of knip er een stuk uit (bijv. met dd).'; return; }
      status.textContent = file.name + ' wordt gelezen…';
      const fr = new FileReader();
      fr.onload = () => { status.textContent = ''; opts.onBytes(new Uint8Array(fr.result), file.name); };
      fr.onerror = () => { status.textContent = 'Lezen mislukt: ' + (fr.error ? fr.error.message : 'onbekende fout') + '.'; };
      fr.readAsArrayBuffer(file);
    };
    input.addEventListener('change', () => { take(input.files && input.files[0]); input.value = ''; });
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.style.borderColor = 'var(--text)'; });
    zone.addEventListener('dragleave', () => { zone.style.borderColor = ''; });
    zone.addEventListener('drop', (e) => { e.preventDefault(); zone.style.borderColor = ''; take(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); });
    return { node: el('div', {}, [zone, status]), status };
  }

  // =====================================================================
  //  LAB: exifview
  // =====================================================================
  CS.registerLab('exifview', function (container) {
    const wrap = el('div', { class: 'lab-pad' });
    const out = el('div', {});
    let urls = []; let current = null; let token = 0;
    const freeUrls = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };
    const demoBtn = el('button', { type: 'button', class: 'btn small', text: 'Voorbeeldfoto laden', onclick: () => load(demoJpeg(), 'demo-terras.jpg') });
    const picker = filePicker({ limit: LIMIT_META, label: 'Bestand voor metadata', extra: [demoBtn], onBytes: (b, n) => load(b, n) });
    wrap.append(el('p', { style: 'margin-top:0', text: 'Kies een foto (JPEG, PNG), pdf of Office-bestand. Je ziet wat er in de metadata staat en wat dat over de maker verraadt. Alles gebeurt in je browser.' }), picker.node, out);

    async function load(bytes, name) {
      const my = ++token;
      out.innerHTML = ''; out.append(el('p', { class: 'found-note', text: 'Bezig met lezen…' }));
      let res;
      try { res = await analyze(bytes, name); } catch (e) { if (my !== token) return; out.innerHTML = ''; out.append(el('div', { class: 'callout warn', text: 'Dit bestand kon niet gelezen worden: ' + e.message })); return; }
      if (my !== token) return;
      current = { bytes, name, res };
      render(res, bytes);
    }

    function section(title, kids) { return el('div', { style: 'margin-top:26px' }, [el('h3', { style: 'margin:0 0 6px;font-size:1.05rem', text: title }), ...kids]); }

    function render(res, bytes) {
      freeUrls(); out.innerHTML = '';
      const kindNames = { jpeg: 'JPEG', png: 'PNG', pdf: 'PDF', docx: 'Word (docx)', xlsx: 'Excel (xlsx)', pptx: 'PowerPoint (pptx)', odf: 'OpenDocument', zip: 'ZIP', tiff: 'TIFF', other: 'overig' };
      const head = el('div', { class: 'hq-grade', style: 'flex-wrap:wrap' }, [
        el('div', {}, [el('strong', { text: res.name }), el('div', { class: 'found-note', text: fmtBytes(res.size) + ' · herkend als ' + res.magic.name + ' · ' + res.tags.length + ' velden' })]),
      ]);
      out.append(head);
      if (res.mismatch) out.append(el('div', { class: 'callout warn', text: res.mismatch }));
      if (res.magic.id === 'jpeg' || res.magic.id === 'png') {
        const u = URL.createObjectURL(new Blob([bytes], { type: res.magic.id === 'png' ? 'image/png' : 'image/jpeg' })); urls.push(u);
        head.prepend(el('img', { src: u, alt: 'Voorbeeld van ' + res.name, style: 'width:72px;height:72px;object-fit:cover;border:1px solid var(--border);image-rendering:pixelated' }));
      }
      // Privacy-samenvatting
      const pv = res.privacy;
      const high = pv.filter((x) => x.sev === 'hoog' || x.sev === 'middel').length;
      out.append(section('Wat verraadt dit bestand?', [
        pv.length ? verdict(high ? false : null, high ? high + ' punt' + (high > 1 ? 'en' : '') + ' om op te letten voor je dit deelt' : 'Weinig persoonlijke gegevens, wel wat context') : verdict(true, 'Geen herleidbare metadata gevonden'),
        pv.length ? checkList(pv) : el('p', { class: 'found-note', text: 'Er staan geen locatie, apparaat, namen of tijden in die we herkennen. Controleer bij twijfel de volledige lijst hieronder.' }),
      ]));
      // Tijdlijn
      const tl = res.timeline;
      if (tl.items.length) {
        const tb = el('tbody'); tl.items.forEach((i) => tb.append(el('tr', {}, [el('td', { class: 'num', text: i.text }), el('td', { text: tzText(i.tz) }), el('td', { text: i.label }), el('td', { class: 'num', text: i.key })])));
        out.append(section('Tijdlijn', [
          el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, ['Tijd', 'Tijdzone', 'Wat', 'Veld'].map((h) => el('th', { text: h })))), tb])),
          ...tl.warnings.map((w) => el('div', { class: 'callout warn', text: w })),
          tl.items.length > 1 && !tl.warnings.length ? el('p', { class: 'found-note', text: 'De tijden zijn met elkaar in lijn.' }) : null,
        ]));
      }
      if (res.thumb) {
        const u = URL.createObjectURL(new Blob([res.thumb.bytes], { type: res.thumb.mime })); urls.push(u);
        out.append(section('Ingebedde miniatuur', [el('p', { class: 'found-note', text: 'Deze voorbeeldafbeelding zit in de metadata. Vergelijk hem met de foto zelf: is er iets weggesneden of weggepoetst?' }), el('img', { src: u, alt: 'Ingebedde miniatuur uit de metadata', style: 'width:96px;height:auto;border:1px solid var(--border);image-rendering:pixelated' })]));
      }
      if (res.flags.length) out.append(section(res.kind === 'pdf' ? 'Actieve inhoud (zoals pdfid)' : 'Inhoud om te controleren', [checkList(res.flags), el('p', { class: 'found-note', text: 'Deze tool voert niets uit: hij telt alleen namen en onderdelen. Een treffer is een reden om beter te kijken, geen bewijs van kwaad.' })]));
      const warn = res.warnings.filter((w, i, a) => a.indexOf(w) === i);
      if (warn.length) out.append(section('Opvallend aan de structuur', [el('ul', { style: 'margin:6px 0;padding-left:18px' }, warn.slice(0, 20).map((w) => el('li', { text: w })))]));
      if (res.strings && res.strings.length) out.append(section('Leesbare tekst (eerste 20)', [el('p', { class: 'found-note', text: 'Voor dit type lezen we geen metadata. Dit zijn de eerste leesbare stukken tekst, zoals "strings" ze toont.' }), el('pre', { class: 'sqlquery hq-code', style: 'max-height:240px;overflow:auto', text: res.strings.map((s) => hexOff(s.off) + '  ' + s.text).join('\n') })]));
      // Tabel
      const filter = el('input', { type: 'text', placeholder: 'Filter op groep, tag of waarde (bijv. gps)', 'aria-label': 'Filter de metadata', spellcheck: 'false' });
      const tbody = el('tbody');
      const fill = () => {
        const q = filter.value.trim().toLowerCase(); tbody.innerHTML = '';
        res.tags.filter((t) => !q || (t.g + ' ' + t.t + ' ' + t.v).toLowerCase().includes(q)).forEach((t) => tbody.append(el('tr', {}, [el('td', { class: 'num', text: t.g }), el('td', { class: 'num', text: t.t }), el('td', { style: 'word-break:break-word', text: String(t.v) })])));
      };
      filter.addEventListener('input', fill); fill();
      const cpT = el('button', { type: 'button', class: 'btn small', onclick: () => copy(toExiftoolText(res), cpT) }, [icon('copy'), el('span', { text: 'Kopieer als tekst' })]);
      const cpJ = el('button', { type: 'button', class: 'btn small', onclick: () => copy(toJson(res), cpJ) }, [icon('copy'), el('span', { text: 'Kopieer als JSON' })]);
      out.append(section('Alle metadata (zoals exiftool -a -G1 -s)', [filter, el('div', { class: 'hq-links', style: 'margin-top:8px' }, [cpT, cpJ]), el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table hq-exif' }, [el('thead', {}, el('tr', {}, [el('th', { text: 'Groep' }), el('th', { text: 'Tag' }), el('th', { text: 'Waarde' })])), tbody]))]));
      if (res.xmpText) out.append(el('details', { style: 'margin-top:12px' }, [el('summary', { text: 'XMP als tekst (' + res.xmpText.length + ' tekens)' }), el('pre', { class: 'sqlquery hq-code', style: 'max-height:260px;overflow:auto;white-space:pre-wrap', text: res.xmpText.slice(0, 100000) })]));
      if (res.magic.id === 'jpeg') out.append(stripPanel(bytes, res.name));
      out.append(howto(res));
    }

    function stripPanel(bytes, name) {
      const k0 = el('input', { type: 'checkbox', checked: true }); const k1 = el('input', { type: 'checkbox', checked: true });
      const result = el('div', {});
      const run = el('button', { type: 'button', class: 'btn small primary', text: 'Maak schone kopie', onclick: async () => {
        result.innerHTML = '';
        let s; try { s = stripJpeg(bytes, { keepApp0: k0.checked, keepIcc: k1.checked }); } catch (e) { result.append(el('div', { class: 'callout warn', text: e.message })); return; }
        const outName = name.replace(/(\.[^.]*)?$/, '-schoon.jpg');
        const check = await analyze(s.bytes, outName);
        const left = check.tags.filter((t) => !/^(File|JFIF|ICC_Profile)$/.test(t.g));
        const url = URL.createObjectURL(new Blob([s.bytes], { type: 'image/jpeg' })); urls.push(url);
        result.append(
          el('p', { text: 'Verwijderd: ' + (s.removed.length ? s.removed.map((r) => r.name + ' (' + r.length + ' bytes)').join(', ') : 'niets, er was geen metadata') + '. Van ' + fmtBytes(s.before) + ' naar ' + fmtBytes(s.after) + '. De beelddata is niet aangeraakt.' }),
          el('a', { class: 'btn small', href: url, download: outName }, [icon('download'), el('span', { text: 'Download ' + outName })]),
          el('h4', { style: 'margin:16px 0 4px', text: 'Controle van de kopie' }),
          el('div', { class: 'hq-exifcheck' }, [
            check.gps ? verdict(false, 'Er staat nog GPS in de kopie') : verdict(true, 'Geen GPS-gegevens meer'), el('br'),
            left.length ? verdict(false, left.length + ' metadatavelden over: ' + left.slice(0, 6).map((t) => t.g + ':' + t.t).join(', ')) : verdict(true, 'Geen EXIF, XMP, IPTC of commentaar meer'), el('br'),
            check.thumb ? verdict(false, 'Miniatuur nog aanwezig') : verdict(true, 'Geen miniatuur meer'),
          ]),
          el('p', { class: 'found-note', text: 'Wat overblijft: ' + check.tags.filter((t) => /^(JFIF|ICC_Profile)$/.test(t.g)).map((t) => t.g + ':' + t.t).join(', ') + '. JFIF en het kleurprofiel zeggen niets over de maker (een ICC-profiel kan wel het merk van het scherm of de camera noemen).' }),
        );
      } });
      return section('Metadata wissen (JPEG)', [
        el('p', { style: 'margin:0 0 8px', text: 'Maakt een kopie zonder EXIF (met GPS en miniatuur), XMP, IPTC en commentaar. Het origineel blijft onaangeroerd: als bewijs moet het precies zo blijven.' }),
        el('label', { class: 'hq-check' }, [k0, el('span', { text: 'JFIF-blok (APP0) bewaren' })]),
        el('label', { class: 'hq-check' }, [k1, el('span', { text: 'Kleurprofiel (ICC) bewaren, zodat kleuren gelijk blijven' })]),
        run, result,
      ]);
    }

    function howto(res) {
      const f = res.magic.id === 'pdf' ? 'document.pdf' : ['docx', 'xlsx', 'pptx'].includes(res.magic.id) ? 'rapport.' + res.magic.id : 'foto.jpg';
      const extra = res.magic.id === 'pdf' ? [cmdBlock('exiftool -a -G1 -s -PDF:all -XMP:all ' + f, 'Alleen de pdf-velden. Let op PDF:IncrementalUpdates in jouw resultaat hierboven: met exiftool -PDF-update:all= zet je een eerdere versie terug.'), cmdBlock('pdfid.py ' + f, 'Telt /JavaScript, /OpenAction, /Launch en verstopte namen, net als de lijst hierboven.')]
        : ['docx', 'xlsx', 'pptx'].includes(res.magic.id) ? [cmdBlock('exiftool -a -G1 -s -XML:all ' + f), cmdBlock('unzip -l ' + f + '\nunzip -p ' + f + ' docProps/core.xml', 'Een Office-bestand is een zip. Zo zie je zelf welke onderdelen erin zitten.')] : [];
      return section('Zo doe je dit met ExifTool', [
        el('p', { style: 'margin:0 0 8px', text: 'ExifTool (Phil Harvey) leest en schrijft metadata in honderden formaten. Werk altijd op een kopie en leg eerst de hash van het origineel vast, zodat je kunt aantonen dat je bewijs niet veranderd is.' }),
        cmdBlock('sha256sum ' + f + '\nexiftool -a -G1 -s ' + f, '-a toont ook dubbele tags, -G1 de groep (IFD0, ExifIFD, GPS, XMP-dc …), -s de korte tagnamen. Dit is het formaat van de tabel hierboven.'),
        cmdBlock('exiftool -gps:all -c "%.6f" ' + f, 'Alleen de GPS-velden, met coördinaten als decimale graden.'),
        cmdBlock('exiftool -b -ThumbnailImage ' + f + ' > miniatuur.jpg', 'Haal de ingebedde miniatuur eruit.'),
        cmdBlock('exiftool -all= -o schoon.jpg ' + f, 'Wis alle metadata in een nieuw bestand. Zonder -o overschrijft ExifTool het origineel (en bewaart het als ' + f + '_original). Op een kopie werken houdt je bewijs heel.'),
        cmdBlock('exiftool -r -csv -FileName -Make -Model -GPSPosition -DateTimeOriginal map/ > overzicht.csv', 'Een hele map in één overzicht, handig bij een OSINT-onderzoek of een klantcontrole.'),
        ...extra,
        el('p', {}, [el('a', { href: '#/hq/arsenaal/exiftool', text: 'Meer over ExifTool in het arsenaal' })]),
      ]);
    }

    container.append(shell('<b>Metadata lezen</b> in ExifTool-stijl', wrap));
    load(demoJpeg(), 'demo-terras.jpg');
    void current;
  });

  // =====================================================================
  //  LAB: hexedit
  // =====================================================================
  CS.registerLab('hexedit', function (container) {
    const RH = 20; const VIS = 18;
    let buf = new Uint8Array(0), orig = new Uint8Array(0), name = '';
    let cur = 0, nib = 0, pane = 'hex';
    let undo = [], redo = [];
    let hits = [], hitIdx = -1, hitLen = 0;
    let bpr = 16;
    const wrap = el('div', { class: 'lab-pad' });
    const demoBtn = el('button', { type: 'button', class: 'btn small', text: 'Oefenbestand laden', onclick: () => load(demoHex(), 'vakantiefoto.jpg', true) });
    const picker = filePicker({ limit: LIMIT_HEX, label: 'Bestand voor de hex-editor', extra: [demoBtn], onBytes: (b, n) => load(b, n, false) });
    const task = el('div', { class: 'callout tip' });
    const title = el('div', { class: 'found-note', style: 'margin:12px 0 6px' });

    // Werkbalk
    const gotoIn = el('input', { type: 'text', placeholder: '0x1F0 of 496', 'aria-label': 'Ga naar offset', spellcheck: 'false', style: 'width:130px' });
    const searchIn = el('input', { type: 'text', placeholder: '50 4B ?? 04 of tekst', 'aria-label': 'Zoeken', spellcheck: 'false', style: 'flex:1 1 200px;width:auto;min-width:0' });
    const mode = el('select', { 'aria-label': 'Zoeken als', style: 'width:auto;flex:0 1 auto' }, [el('option', { value: 'hex', text: 'Hex (?? = joker)' }), el('option', { value: 'ascii', text: 'Tekst (ASCII/UTF-8)' }), el('option', { value: 'utf16', text: 'Tekst (UTF-16LE)' })]);
    const findMsg = el('span', { class: 'found-note', role: 'status', 'aria-live': 'polite' });
    const undoBtn = el('button', { type: 'button', class: 'btn small', text: 'Ongedaan maken', title: 'Ctrl+Z', onclick: () => doUndo() });
    const redoBtn = el('button', { type: 'button', class: 'btn small', text: 'Opnieuw', title: 'Ctrl+Y', onclick: () => doRedo() });
    const saveBtn = el('button', { type: 'button', class: 'btn small primary', onclick: () => download(name + '.patched', buf) }, [icon('download'), el('span', { text: 'Opslaan als kopie' })]);
    const paneBtn = el('button', { type: 'button', class: 'btn small', 'aria-pressed': 'false', onclick: () => { pane = pane === 'hex' ? 'ascii' : 'hex'; nib = 0; paint(); } });
    const tb1 = el('div', { class: 'hq-links', style: 'margin-top:0;align-items:center' }, [
      gotoIn, el('button', { type: 'button', class: 'btn small', text: 'Ga', onclick: () => goto() }), paneBtn, undoBtn, redoBtn, saveBtn,
    ]);
    const tb2 = el('div', { class: 'hq-links', style: 'align-items:center' }, [searchIn, mode, el('button', { type: 'button', class: 'btn small', text: 'Vorige', onclick: () => step(-1) }), el('button', { type: 'button', class: 'btn small', text: 'Volgende', onclick: () => step(1) }), findMsg]);
    gotoIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); goto(); } });
    searchIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); search(e.shiftKey ? -1 : 1); } });
    searchIn.addEventListener('input', () => { hits = []; hitIdx = -1; findMsg.textContent = ''; });
    mode.addEventListener('change', () => { hits = []; hitIdx = -1; findMsg.textContent = ''; });

    // Raster (virtueel gescrold)
    const view = el('div', { class: 'hq-hexview', tabindex: '0', role: 'application', 'aria-label': 'Hex-raster. Pijltjes verplaatsen de cursor, typ hex-tekens om te overschrijven. Ctrl+G ga naar, Ctrl+F zoeken, Ctrl+Z ongedaan maken.', style: 'position:relative;height:' + (RH * VIS + 2) + 'px;overflow:auto;border:1px solid var(--border-strong);background:var(--bg);font-family:var(--mono);font-size:.8rem;outline-offset:2px;margin-top:10px' });
    const spacer = el('div', { style: 'position:relative;width:100%' });
    const rows = el('div', { style: 'position:absolute;left:0;top:0;right:0' });
    spacer.append(rows); view.append(spacer);
    const pos = el('div', { class: 'found-note', role: 'status', 'aria-live': 'polite', style: 'margin:6px 0 0' });

    // Panelen
    const insBody = el('tbody');
    const insp = el('div', {}, [el('h4', { style: 'margin:0 0 4px', text: 'Inspectie op de cursor' }), el('div', { class: 'hq-scroll' }, el('table', { class: 'hq-table' }, [el('thead', {}, el('tr', {}, [el('th', { text: 'Als' }), el('th', { text: 'Little-endian' }), el('th', { text: 'Big-endian' })])), insBody]))]);
    const info = el('div', {});
    const changes = el('div', {});
    const panels = el('div', { class: 'hq-cols', style: 'margin-top:18px' }, [insp, info]);
    const minLen = el('input', { type: 'number', min: '3', max: '64', value: '6', 'aria-label': 'Minimale lengte van strings', style: 'width:80px' });
    const strBox = el('div', { style: 'max-height:240px;overflow:auto;border:1px solid var(--border);margin-top:6px' });
    minLen.addEventListener('change', () => drawStrings());
    const strSec = el('div', { style: 'margin-top:18px' }, [el('h4', { style: 'margin:0 0 4px', text: 'Strings' }), el('label', { class: 'hq-check', style: 'align-items:center' }, [el('span', { text: 'Minimale lengte' }), minLen]), strBox]);

    wrap.append(el('p', { style: 'margin-top:0', text: 'Bekijk en bewerk een bestand byte voor byte, zoals hexedit of ImHex. Je werkt op een kopie in het geheugen; het origineel verandert niet.' }), picker.node, task, title, tb1, tb2, view, pos, panels, changes, strSec, terminal());
    container.append(shell('<b>Hex-editor</b> met inspectie, zoeken en magic bytes', wrap));

    function load(bytes, n, isDemo) {
      orig = toU8(bytes).slice(); buf = orig.slice(); name = n; mods = 0; cur = 0; nib = 0; undo = []; redo = []; hits = []; hitIdx = -1; findMsg.textContent = '';
      task.style.display = isDemo ? '' : 'none';
      task.textContent = isDemo ? 'Opdracht: dit bestand heet vakantiefoto.jpg. Wat is het eigenlijk, en wat zit er na het einde van de afbeelding? Kijk naar de eerste bytes, het paneel "Wat is dit bestand" en de strings. Tip: zoek op het hex-patroon 49 45 4E 44 (IEND).' : '';
      title.textContent = name + ' · ' + fmtBytes(buf.length);
      view.scrollTop = 0; layout(); analyzeInfo(); drawStrings(); paint();
    }
    function layout() {
      bpr = view.clientWidth && view.clientWidth < 600 ? 8 : 16;
      const total = Math.max(1, Math.ceil(buf.length / bpr));
      spacer.style.height = total * RH + 'px';
    }
    const isMod = (i) => buf[i] !== orig[i];
    function paint() {
      const first = Math.max(0, Math.floor(view.scrollTop / RH) - 2);
      const n = Math.ceil((view.clientHeight || RH * VIS) / RH) + 4;
      rows.style.top = first * RH + 'px'; rows.innerHTML = '';
      const hs = hitIdx >= 0 ? hits[hitIdx] : -1;
      for (let r = first; r < first + n; r++) {
        const base = r * bpr; if (base >= buf.length && !(base === 0)) break;
        const row = el('div', { style: 'display:flex;height:' + RH + 'px;line-height:' + RH + 'px;white-space:pre' });
        row.append(el('span', { style: 'color:var(--muted);padding:0 10px 0 6px;flex:none', text: base.toString(16).padStart(8, '0') }));
        const hx = el('span', { style: 'flex:none' }), as = el('span', { style: 'flex:none;padding-left:12px;border-left:1px solid var(--border)' });
        for (let i = 0; i < bpr; i++) {
          const o = base + i;
          if (o >= buf.length) { hx.append(el('span', { style: 'display:inline-block;width:3ch', text: '  ' })); continue; }
          const v = buf[o]; let st = 'display:inline-block;width:3ch;text-align:center;cursor:pointer;';
          let sa = 'display:inline-block;width:1ch;cursor:pointer;';
          const inHit = hs >= 0 && o >= hs && o < hs + hitLen;
          if (inHit) { st += 'background:var(--surface-2);box-shadow:inset 0 -2px 0 var(--text);'; sa += 'background:var(--surface-2);box-shadow:inset 0 -2px 0 var(--text);'; }
          if (isMod(o)) { st += 'font-weight:700;text-decoration:underline;'; sa += 'font-weight:700;text-decoration:underline;'; }
          if (o === cur) {
            if (pane === 'hex') { st += 'background:var(--text);color:var(--bg);'; sa += 'outline:1px solid var(--text);'; } else { sa += 'background:var(--text);color:var(--bg);'; st += 'outline:1px solid var(--text);outline-offset:-1px;'; }
          }
          if (i === 8 && bpr === 16) st += 'margin-left:1ch;';
          const hxText = o === cur && pane === 'hex' && nib === 1 ? hex2(v)[0] + '_' : hex2(v);
          hx.append(el('span', { style: st, 'data-o': String(o), 'data-p': 'hex', 'data-mod': isMod(o) ? '1' : null, text: hxText }));
          as.append(el('span', { style: sa, 'data-o': String(o), 'data-p': 'ascii', text: v >= 32 && v < 127 ? String.fromCharCode(v) : '.' }));
        }
        row.append(hx, as); rows.append(row);
      }
      paneBtn.textContent = 'Typ in: ' + (pane === 'hex' ? 'hex' : 'tekst'); paneBtn.setAttribute('aria-pressed', String(pane === 'ascii'));
      undoBtn.disabled = !undo.length; redoBtn.disabled = !redo.length;
      pos.textContent = buf.length ? 'Offset ' + hexOff(cur) + ' (' + cur + ') · waarde ' + hex2(buf[cur]).toUpperCase() + ' (' + buf[cur] + ')' + (isMod(cur) ? ' · gewijzigd, was ' + hex2(orig[cur]).toUpperCase() : '') + ' · ' + countMods() + ' byte(s) gewijzigd' : 'Leeg bestand.';
      drawInspect();
    }
    let mods = 0;
    const countMods = () => mods;
    function setB(o, v) { const was = buf[o] !== orig[o]; buf[o] = v; mods += (buf[o] !== orig[o] ? 1 : 0) - (was ? 1 : 0); }
    let raf = 0;
    view.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paint(); }); });
    if (typeof ResizeObserver === 'function') { let w = 0; new ResizeObserver(() => { if (view.clientWidth !== w) { w = view.clientWidth; const b = bpr; layout(); if (b !== bpr) ensure(); paint(); } }).observe(view); }
    view.addEventListener('click', (e) => {
      const t = e.target.closest && e.target.closest('[data-o]'); if (!t) return;
      cur = +t.getAttribute('data-o'); pane = t.getAttribute('data-p'); nib = 0; view.focus(); paint();
    });
    function ensure() {
      const r = Math.floor(cur / bpr); const top = r * RH;
      if (top < view.scrollTop) view.scrollTop = top;
      else if (top + RH > view.scrollTop + view.clientHeight) view.scrollTop = top + RH - view.clientHeight;
    }
    function move(to) { if (!buf.length) return; cur = Math.max(0, Math.min(buf.length - 1, to)); nib = 0; ensure(); paint(); }
    function write(off, val, merge) {
      if (off >= buf.length) return;
      const top = undo[undo.length - 1];
      if (merge && top && top.off === off) top.after = val; else undo.push({ off, before: buf[off], after: val });
      if (undo.length > 5000) undo.shift();
      setB(off, val); redo = [];
      afterEdit();
    }
    let infoTimer = 0;
    function afterEdit() { clearTimeout(infoTimer); infoTimer = setTimeout(() => { analyzeInfo(true); drawChanges(); }, 250); }
    function doUndo() { const u = undo.pop(); if (!u) return; setB(u.off, u.before); redo.push(u); cur = u.off; nib = 0; ensure(); paint(); afterEdit(); }
    function doRedo() { const u = redo.pop(); if (!u) return; setB(u.off, u.after); undo.push(u); cur = u.off; nib = 0; ensure(); paint(); afterEdit(); }
    view.addEventListener('keydown', (e) => {
      if (!buf.length) return;
      const k = e.key; const ctrl = e.ctrlKey || e.metaKey; const page = Math.max(1, Math.floor(view.clientHeight / RH) - 1) * bpr;
      let handled = true;
      if (ctrl && (k === 'z' || k === 'Z') && !e.shiftKey) doUndo();
      else if (ctrl && (k === 'y' || k === 'Y' || ((k === 'z' || k === 'Z') && e.shiftKey))) doRedo();
      else if (ctrl && (k === 'g' || k === 'G')) { gotoIn.focus(); gotoIn.select(); }
      else if (ctrl && (k === 'f' || k === 'F')) { searchIn.focus(); searchIn.select(); }
      else if (ctrl && k === 'Home') move(0);
      else if (ctrl && k === 'End') move(buf.length - 1);
      else if (ctrl) handled = false;
      else if (k === 'ArrowLeft') { if (pane === 'hex' && nib === 1) { nib = 0; paint(); } else move(cur - 1); }
      else if (k === 'ArrowRight') move(cur + 1);
      else if (k === 'ArrowUp') move(cur - bpr);
      else if (k === 'ArrowDown') move(cur + bpr);
      else if (k === 'PageUp') move(cur - page);
      else if (k === 'PageDown') move(cur + page);
      else if (k === 'Home') move(cur - (cur % bpr));
      else if (k === 'End') move(cur - (cur % bpr) + bpr - 1);
      else if (pane === 'hex' && /^[0-9a-fA-F]$/.test(k)) {
        const h = parseInt(k, 16);
        if (nib === 0) { write(cur, (h << 4) | (buf[cur] & 0x0f), false); nib = 1; paint(); }
        else { write(cur, (buf[cur] & 0xf0) | h, true); nib = 0; if (cur < buf.length - 1) cur++; ensure(); paint(); }
      } else if (pane === 'ascii' && k.length === 1 && k.charCodeAt(0) >= 32 && k.charCodeAt(0) < 127) { write(cur, k.charCodeAt(0), false); if (cur < buf.length - 1) cur++; ensure(); paint(); }
      else handled = false;
      if (handled) { e.preventDefault(); e.stopPropagation(); }
    });
    function goto() {
      const r = parseOffset(gotoIn.value, buf.length);
      if (r.error) { pos.textContent = r.error; return; }
      move(r.value); view.focus();
    }
    function search(dir) {
      const p = parsePattern(searchIn.value, mode.value);
      if (p.error) { findMsg.textContent = p.error; return; }
      if (!hits.length) { hits = findAll(buf, p, 10000); hitLen = p.bytes.length; hitIdx = -1; }
      if (!hits.length) { findMsg.textContent = 'Niet gevonden.'; paint(); return; }
      if (hitIdx < 0) { hitIdx = dir > 0 ? hits.findIndex((h) => h >= cur) : (() => { let i = -1; hits.forEach((h, j) => { if (h <= cur) i = j; }); return i; })(); if (hitIdx < 0) hitIdx = dir > 0 ? 0 : hits.length - 1; }
      else hitIdx = (hitIdx + dir + hits.length) % hits.length;
      findMsg.textContent = 'Treffer ' + (hitIdx + 1) + ' van ' + hits.length + (hits.length >= 10000 ? '+' : '') + ' op ' + hexOff(hits[hitIdx]);
      cur = hits[hitIdx]; nib = 0; ensure(); paint();
    }
    function step(dir) { search(dir); }
    function drawInspect() {
      insBody.innerHTML = '';
      inspect(buf, cur).forEach((r) => insBody.append(el('tr', {}, [el('td', { text: r[0] }), el('td', { class: 'num', text: r[1] }), el('td', { class: 'num', text: r[2] })])));
    }
    function analyzeInfo(light) {
      info.innerHTML = '';
      const m = magic(buf); const mm = extMismatch(name, m);
      const first = Array.from(buf.subarray(0, 8)).map((x) => hex2(x).toUpperCase()).join(' ');
      info.append(el('h4', { style: 'margin:0 0 4px', text: 'Wat is dit bestand?' }),
        el('p', { style: 'margin:0' }, [el('strong', { text: m.name }), el('span', { class: 'found-note', text: ' · eerste bytes ' + first })]));
      if (mm) info.append(el('div', { class: 'callout warn', text: mm }));
      const ex = exeDetails(buf); if (ex.length) info.append(el('ul', { style: 'margin:6px 0;padding-left:18px' }, ex.map(([k, v]) => el('li', {}, [el('strong', { text: k + ': ' }), el('span', { text: v })]))));
      const tr = trailingData(buf);
      if (tr) info.append(el('div', { class: 'callout warn' }, [el('span', { text: 'Na het einde (' + tr.marker + ') staan nog ' + tr.length + ' bytes, vanaf ' + hexOff(tr.offset) + '. ' }), el('button', { type: 'button', class: 'btn small', text: 'Ga erheen', onclick: () => { move(tr.offset); view.focus(); } })]));
      const sigs = scanSignatures(buf, 30).filter((s) => s.off > 0);
      if (sigs.length) info.append(el('p', { style: 'margin:8px 0 2px', text: 'Handtekeningen verderop (zoals binwalk):' }), el('div', { class: 'chip-row', style: 'margin:4px 0' }, sigs.map((s) => el('button', { type: 'button', class: 'chip', text: hexOff(s.off) + ' ' + s.name, onclick: () => { move(s.off); view.focus(); } }))));
      if (!light) { info.append(entropyChart()); }
      else if (lastChart) info.append(lastChart);
    }
    let lastChart = null;
    function entropyChart() {
      const ent = entropyBlocks(buf, 256);
      const W = 600, H = 90; const n = ent.length; const bars = Math.min(n, 300); const per = n / bars || 1;
      const vals = []; for (let i = 0; i < bars; i++) { let mx = 0; for (let j = Math.floor(i * per); j < Math.max(Math.floor(i * per) + 1, Math.floor((i + 1) * per)) && j < n; j++) mx = Math.max(mx, ent[j]); vals.push(mx); }
      const avg = ent.length ? ent.reduce((s, x) => s + x, 0) / ent.length : 0; const mx = ent.length ? Math.max(...ent.slice(0, 100000)) : 0;
      const ns = 'http://www.w3.org/2000/svg'; const mk = (t, a) => { const x = document.createElementNS(ns, t); Object.keys(a).forEach((k) => x.setAttribute(k, a[k])); return x; };
      const svg = mk('svg', { viewBox: '0 0 ' + W + ' ' + (H + 14), role: 'img', 'aria-label': 'Entropie per blok van ' + Math.round(256 * per) + ' bytes: gemiddeld ' + avg.toFixed(2) + ', hoogste ' + mx.toFixed(2) + ' bits per byte. Hoge entropie betekent gecomprimeerd of versleuteld.', style: 'width:100%;height:auto;display:block;cursor:pointer;color:var(--text)' });
      const bw = W / Math.max(1, bars);
      vals.forEach((v, i) => svg.append(mk('rect', { x: (i * bw).toFixed(2), y: (H - (v / 8) * H).toFixed(2), width: Math.max(0.6, bw - 0.4).toFixed(2), height: ((v / 8) * H).toFixed(2), fill: 'currentColor', opacity: v > 7.2 ? '1' : '0.45' })));
      const y72 = H - (7.2 / 8) * H;
      svg.append(mk('line', { x1: 0, x2: W, y1: y72, y2: y72, stroke: 'currentColor', 'stroke-dasharray': '4 3', 'stroke-width': 1 }));
      const lab = mk('text', { x: W - 4, y: y72 - 3, 'text-anchor': 'end', 'font-size': 10, fill: 'currentColor' }); lab.textContent = '7,2: gecomprimeerd of versleuteld'; svg.append(lab);
      const l2 = mk('text', { x: 0, y: H + 12, 'font-size': 10, fill: 'currentColor' }); l2.textContent = '0x0'; svg.append(l2);
      const l3 = mk('text', { x: W, y: H + 12, 'font-size': 10, fill: 'currentColor', 'text-anchor': 'end' }); l3.textContent = hexOff(buf.length); svg.append(l3);
      svg.addEventListener('click', (e) => { const r = svg.getBoundingClientRect(); const f = (e.clientX - r.left) / r.width; move(Math.floor(f * buf.length / 256) * 256); view.focus(); });
      lastChart = el('div', { style: 'margin-top:10px' }, [el('p', { style: 'margin:0 0 4px', text: 'Entropie (klik om erheen te gaan). Gemiddeld ' + avg.toFixed(2).replace('.', ',') + ' bits per byte: ' + (avg > 7.2 ? 'vrijwel alles is gecomprimeerd of versleuteld.' : avg > 5.5 ? 'een mix van code, data en compressie.' : 'veel tekst, nullen of herhaling.') }), svg]);
      return lastChart;
    }
    function drawStrings() {
      strBox.innerHTML = '';
      const min = Math.max(3, Math.min(64, parseInt(minLen.value, 10) || 6));
      const list = extractStrings(buf, min, 400, true);
      if (!list.length) { strBox.append(el('p', { class: 'found-note', style: 'padding:8px', text: 'Geen strings van ' + min + ' tekens of langer.' })); return; }
      list.forEach((s) => strBox.append(el('button', { type: 'button', style: 'display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--border);background:var(--bg);color:var(--text);font:inherit;font-family:var(--mono);font-size:.78rem;padding:4px 8px;cursor:pointer;white-space:pre-wrap;word-break:break-all', onclick: () => { move(s.off); view.focus(); } }, [el('span', { style: 'color:var(--muted)', text: hexOff(s.off) + (s.wide ? ' u16 ' : '  ') }), el('span', { text: s.text })])));
      if (list.length >= 400) strBox.append(el('p', { class: 'found-note', style: 'padding:8px', text: 'Eerste 400 getoond.' }));
    }
    function drawChanges() {
      changes.innerHTML = '';
      const list = []; for (let i = 0; i < buf.length && list.length < 200; i++) if (buf[i] !== orig[i]) list.push(i);
      if (!list.length) return;
      changes.append(el('h4', { style: 'margin:18px 0 4px', text: 'Wijzigingen (zoals cmp -l)' }), el('pre', { class: 'sqlquery hq-code', style: 'max-height:180px;overflow:auto', text: 'offset      was  nu\n' + list.map((i) => hexOff(i) + '  ' + hex2(orig[i]).toUpperCase() + '   ' + hex2(buf[i]).toUpperCase()).join('\n') }));
    }
    function terminal() {
      return el('div', { style: 'margin-top:26px' }, [
        el('h3', { style: 'margin:0 0 6px;font-size:1.05rem', text: 'Zo doe je dit in de terminal' }),
        el('p', { style: 'margin:0 0 8px', text: 'Werk altijd op een kopie (cp bestand werk.bin) en leg vooraf de hash vast met sha256sum.' }),
        cmdBlock('xxd bestand | less\nxxd -s 0x1F0 -l 64 bestand', 'Hex-dump: offset, hex en ASCII, net als hierboven. -s begint bij een offset, -l is het aantal bytes.'),
        cmdBlock('xxd bestand > dump.txt\n# bewerk de hex in dump.txt met je teksteditor\nxxd -r dump.txt > bestand.patched', 'xxd -r zet een (bewerkte) dump terug om naar bytes.'),
        cmdBlock('hexedit werk.bin', 'Tab wisselt tussen hex en ASCII. Ctrl+S zoekt vooruit, Ctrl+R achteruit. Enter gaat naar een offset. Ctrl+X slaat op en sluit af, Ctrl+C sluit af zonder opslaan. hexedit overschrijft standaard, net als deze editor.'),
        cmdBlock('dd if=bestand of=stuk.bin bs=1 skip=$((0x1F0)) count=512', 'Knip een bereik uit: skip is de start-offset, count het aantal bytes. Zo haal je data na IEND of EOF eruit.'),
        cmdBlock("printf '\\x89PNG' | dd of=werk.bin bs=1 seek=0 conv=notrunc", 'Herstel een paar bytes (bijvoorbeeld een kapotte magic) zonder de rest van het bestand te raken.'),
        cmdBlock('cmp -l origineel werk.bin | head', 'Vergelijk twee bestanden byte voor byte. Let op: cmp telt offsets vanaf 1 (decimaal) en toont de bytes octaal.'),
        cmdBlock('file bestand\nstrings -n 8 bestand\nbinwalk bestand', 'file herkent het type aan de magic bytes, strings toont leesbare tekst, binwalk zoekt bestanden die erin verstopt zitten.'),
        el('p', {}, [el('a', { href: '#/hq/arsenaal/hexedit', text: 'Meer over hexedit, xxd en ImHex in het arsenaal' })]),
      ]);
    }
    load(demoHex(), 'vakantiefoto.jpg', true);
  });
})();
