/* Business card scan for the "Share Your Info" form - shared by every agent's share.html.
   Takes one photo of a business card, reads any QR code and the printed words, and fills
   in name, phone and email for the person to check. Nothing is sent until they press Send,
   and the photo itself never leaves the phone. */
(function (root) {
'use strict';

/* ---------- Turning text into contact details (no browser needed; tested in tests/) ---------- */

const COMPANY = /\b(inc|llc|llp|pllc|ltd|corp|co|company|group|realty|real estate|properties|property|bank|mortgage|insurance|agency|associates|partners|services|solutions|studio|construction|builders?|homes?|team|law|firm|church|school|university|college|hospital|clinic|dental|restaurant|cafe|marine|plumbing|electric|roofing|landscaping|design|marketing|consulting|technologies|systems|industries|international|brokers?|brokerage|title|inspections?|contracting|contractors|rentals|management|county|city of|department)\b/i;
const BRAND = /\b(keller ?williams|sotheby'?s|coldwell banker|re\/?max|century 21|berkshire hathaway|compass|exp realty|better homes|weichert|engel|corcoran|redfin)\b/i;
const JOB = /\b(realtor|agent|broker|manager|director|president|owner|founder|ceo|cfo|coo|cto|vp|vice|officer|sales|consultant|advisor|adviser|attorney|lawyer|engineer|designer|developer|architect|accountant|cpa|specialist|representative|associate|assistant|coordinator|supervisor|inspector|contractor|technician|nurse|doctor|therapist|photographer|stylist|chef|pastor|teacher|professor|analyst|leader|executive|originator|lender|administrator|partner|nmls|licensed|license|at law)\b/i;
const STREET = /\b(street|st|avenue|ave|road|rd|drive|dr|lane|ln|blvd|boulevard|suite|ste|highway|hwy|court|ct|circle|way|parkway|pkwy|po box|p\.o\. box|floor|unit)\b\.?/i;
const SLOGAN = /\b(your|our|the|we|you|with|for|and|scan|visit|follow|call|connect|www|since|serving|trusted|to|of|in|is)\b/i;

function formatPhone(raw) {
  const ext = (raw.match(/(?:ext\.?|x)\s*(\d{1,6})\s*$/i) || [])[1];
  let base = ext ? raw.replace(/(?:ext\.?|x)\s*\d{1,6}\s*$/i, '') : raw;
  let d = base.replace(/\D/g, '');
  if (d.length === 11 && d[0] === '1') d = d.slice(1);
  if (d.length === 10) return '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) + (ext ? ' x' + ext : '');
  return /^\s*\+/.test(base) && d.length >= 8 && d.length <= 15 ? '+' + d : '';
}

function findEmail(text) {
  // Readers often put a space beside the @ or a dot. Repair only around those marks.
  const t = text.replace(/ *@ */g, '@').replace(/\b([\w-]+)\. (?=[\w.-]+@)/g, '$1.').replace(/(@[\w.-]*\.) +(?=[a-z0-9-]+\.[a-z])/g, '$1').replace(/(@[\w.-]*[\w-])(?: *[.,] *| +)(com|net|org|edu|gov|biz|info|us|co|io|realtor|homes)\b/gi, '$1.$2');
  const m = t.match(/[A-Z0-9][A-Z0-9._%+'-]*@(?:[A-Z0-9-]+\.)+[A-Z]{2,}/i);
  return m ? m[0].toLowerCase() : '';
}

function findPhone(lines) {
  const found = [];
  lines.forEach((l, i) => {
    const re = /(?:\+?1[\s.\-]*)?\(?\d{3}\)?[\s.\-\/|]*\d{3}[\s.\-]*\d{4}(?!\d)(?:\s*(?:ext\.?|x)\s*\d{1,6})?|\+\d[\d\s().\-]{7,17}\d/gi;
    let m, from = 0;
    while ((m = re.exec(l))) {
      if (/\d/.test(l[m.index - 1] || '')) continue;
      const value = formatPhone(m[0]);
      if (!value) continue;
      const before = l.slice(from, m.index).trim(), after = l.slice(re.lastIndex).trim();
      // A label may come before the number ("Cell 252...") or after it ("252... cell").
      const label = /[a-z]/i.test(before) ? before : (/^\W*[a-z]/i.test(after) ? after.slice(0, 12) : '');
      from = re.lastIndex;
      let score = 5 - i * 0.01;
      if (/\b(c|m|cell|mobile|mob|text)\b/i.test(label)) score += 4;
      else if (/\b(d|direct)\b/i.test(label)) score += 2;
      else if (/\b(f|fax|facsimile)\b/i.test(label)) score -= 20;
      else if (/\b(o|office|main|toll)\b/i.test(label)) score -= 1;
      if (/^\((?:800|833|844|855|866|877|888)\)/.test(value)) score -= 2;
      found.push({ value, score });
    }
  });
  found.sort((a, b) => b.score - a.score);
  return found.length && found[0].score > 0 ? found[0].value : '';
}

function cleanName(s) {
  s = s.replace(/[|_~*•·<>=“”"{}\[\]\\]/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/\s*,\s*(realtor|broker|cpa|esq|md|dds|phd|jd|mba|gri|abr|crs|rn|pe|aia)\b.*$/i, '');
  // "Jane Sample, CCIM": what follows the comma is letters or a title, unless it's a state ("Morehead City, NC").
  const part = s.match(/^(\S+ .*?)\s*,\s*(.*)$/);
  if (part) s = /^(A[KLRZ]|C[AOT]|DE|FL|GA|HI|I[ADLN]|K[SY]|LA|M[EINOST]|N[CDEHJMVY]|O[HKR]|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY]|north carolina|south carolina|virginia)\b/i.test(part[2]) ? '' : part[1];
  s = s.replace(/^[^A-Za-zÀ-ÿ]+|[^A-Za-zÀ-ÿ.]+$/g, '');
  if (s === s.toUpperCase() || s === s.toLowerCase()) {
    s = s.toLowerCase().replace(/(^|[\s.'’-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase())
      .replace(/\bMc([a-z])/g, (m, b) => 'Mc' + b.toUpperCase()).replace(/\b(Ii|Iii|Iv)\b/g, x => x.toUpperCase());
  }
  return s;
}

// lines: [{text, height, confidence}] - height is how tall the print is; names are usually large.
function findName(lines, email) {
  const user = email.split('@')[0].toLowerCase().replace(/[^a-z]/g, '');
  const domain = (email.split('@')[1] || '').split('.')[0].replace(/[^a-z]/g, '');
  const tallest = Math.max(1, ...lines.map(l => l.height || 1));
  let best = null;
  lines.forEach((l, i) => {
    if (/[@\d]|www|\.com|https?:/i.test(l.text)) return;
    const name = cleanName(l.text), words = name.split(' ').filter(Boolean);
    if (words.length < 2 || words.length > 5 || !words.every(w => /^[A-Za-zÀ-ÿ.'’-]+$/.test(w))) return;
    if (words.filter(w => w.replace(/[^A-Za-zÀ-ÿ]/g, '').length >= 2).length < 1 || name.length < 5) return;
    if (!words.every(w => /^[A-ZÀ-Þ]/.test(w) || /^(de|la|van|von|der|del|di|da|bin|al)$/i.test(w))) return;
    const plain = words.map(w => w.toLowerCase().replace(/[^a-z]/g, ''));
    const first = plain[0], last = plain[plain.length - 1];
    let s = 3 * (l.height || 1) / tallest - i * 0.05 + ((l.confidence == null ? 80 : l.confidence) - 80) / 40;
    if (COMPANY.test(name) || BRAND.test(name)) s -= 4;
    if (JOB.test(name)) s -= 4;
    if (STREET.test(name)) s -= 2;
    if (SLOGAN.test(name)) s -= 3;
    if (user && last.length > 2 && user.includes(last)) s += 4;
    if (user && first.length > 1 && user.includes(first)) s += 3;
    if (domain && plain.join('').length > 5 && domain.includes(plain.join(''))) s -= 1.5;
    if (!best || s > best.s) best = { s, name };
  });
  // First and last name on separate lines ("Nic, the REALTOR" over "DIXON"), when the email backs it up.
  for (let i = 1; user && i < lines.length; i++) {
    const last = cleanName(lines[i].text), first = cleanName(lines[i - 1].text.split(/[,\s]/)[0] || '');
    if (!/^[A-Z][A-Za-zÀ-ÿ'’-]{2,}$/.test(last) || !/^[A-Z][A-Za-zÀ-ÿ'’-]+$/.test(first)) continue;
    if (COMPANY.test(last + ' ' + first) || JOB.test(last + ' ' + first) || SLOGAN.test(first)) continue;
    const low = w => w.toLowerCase().replace(/[^a-z]/g, '');
    const s = 3 * (lines[i].height || 1) / tallest + (user.includes(low(last)) ? 4 : 0) + ((user + domain).includes(low(first)) ? 2 : 0) - 1;
    if (s > 4 && (!best || s > best.s)) best = { s, name: first + ' ' + last };
  }
  return best && best.s > 0 ? best.name : '';
}

// Small print often loses one of two matching letters ("tilman@"). If the email plainly holds
// the person's last name apart from that, use the spelling from the large print.
function mendEmail(email, name) {
  const last = name.toLowerCase().split(' ').pop().replace(/[^a-z]/g, ''), once = last.replace(/(.)\1+/g, '$1');
  const [user, domain] = email.split('@');
  return domain && last !== once && once.length > 3 && !user.includes(last) && user.includes(once) ? user.replace(once, last) + '@' + domain : email;
}

function parseCardText(lines) {
  lines = lines.map(l => typeof l === 'string' ? { text: l } : l).filter(l => l.text && l.text.trim());
  const read = findEmail(lines.map(l => l.text).join('\n'));
  const name = findName(lines, read), email = mendEmail(read, name);
  let company = '';
  lines.forEach(l => {
    if (!company && (COMPANY.test(l.text) || BRAND.test(l.text)) && !JOB.test(l.text) && !/[@\d]|www|\.com/i.test(l.text) &&
        (l.confidence == null || l.confidence > 85) && /^[A-Z0-9]/.test(l.text) && cleanName(l.text) !== name) company = l.text.replace(/[^\w&.,'’ -]/g, '').trim();
  });
  return { name, phone: findPhone(lines.map(l => l.text)), email, company };
}

function parseQR(text) {
  text = String(text || '').trim();
  const out = { name: '', phone: '', email: '', company: '', url: '' };
  const un = s => s.replace(/\\n/gi, ' ').replace(/\\([,;:\\])/g, '$1').trim();
  let m;
  if (/^BEGIN:VCARD/i.test(text)) {
    const phones = [];
    let n = '';
    text.replace(/\r?\n[ \t]/g, '').split(/\r\n|\r|\n/).forEach(row => {
      const k = row.indexOf(':'); if (k < 0) return;
      const key = row.slice(0, k).toUpperCase(), prop = key.split(';')[0].replace(/^.*\./, '');
      let v = row.slice(k + 1);
      if (/QUOTED-PRINTABLE/.test(key)) try { v = decodeURIComponent(v.replace(/=([0-9A-F]{2})/gi, '%$1')); } catch (e) {}
      if (!v.trim()) return;
      if (prop === 'FN') out.name = un(v);
      if (prop === 'N') { const p = v.split(/(?<!\\);/).map(un); n = [p[1], p[2], p[0]].filter(Boolean).join(' '); }
      if (prop === 'TEL') phones.push({ v: v.replace(/^tel:/i, ''), s: /FAX/.test(key) ? -1 : /CELL|MOBILE/.test(key) ? 2 : 1 });
      if (prop === 'EMAIL' && !out.email) out.email = findEmail(un(v));
      if (prop === 'ORG' && !out.company) out.company = un(v.replace(/;+$/, '').replace(/;/g, ', '));
      if (prop === 'URL' && !out.url && /^https?:\/\//i.test(un(v))) out.url = un(v);
    });
    out.name = out.name || n;
    phones.sort((a, b) => b.s - a.s);
    if (phones.length && phones[0].s > 0) out.phone = formatPhone(phones[0].v) || phones[0].v.trim();
  } else if (/^MECARD:/i.test(text)) {
    text.slice(7).split(/(?<!\\);/).forEach(f => {
      const k = f.indexOf(':'), key = f.slice(0, k).toUpperCase(), v = un(f.slice(k + 1));
      if (key === 'N') out.name = v.split(',').map(s => s.trim()).reverse().filter(Boolean).join(' ');
      if (key === 'TEL' && !out.phone) out.phone = formatPhone(v) || v;
      if (key === 'EMAIL' && !out.email) out.email = findEmail(v);
      if (key === 'ORG') out.company = v;
      if (key === 'URL' && /^https?:\/\//i.test(v)) out.url = v;
    });
  } else if ((m = text.match(/^(?:tel|sms|smsto):([^?;:]+)/i))) out.phone = formatPhone(m[1]) || m[1];
  else if ((m = text.match(/^mailto:([^?]+)/i))) { try { out.email = findEmail(decodeURIComponent(m[1])); } catch (e) { out.email = findEmail(m[1]); } }
  else if (/^https?:\/\/\S+$/i.test(text)) out.url = text;
  else if (/^www\.\S+$/i.test(text)) out.url = 'https://' + text;
  return out;
}

const api = { parseCardText, parseQR, formatPhone };
if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

/* ---------- Reading the photo ---------- */

const HERE = new URL('.', document.currentScript.src).href, V = HERE + 'vendor/';
const loadScript = src => new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = src; s.onload = ok;
  s.onerror = () => { s.remove(); no(new Error('Could not load ' + src)); }; document.head.appendChild(s);
});
let qrReady, ocrReady;
function readyQR() {
  return qrReady || (qrReady = loadScript(V + 'zxing-reader.js').then(() => {
    root.ZXingWASM.prepareZXingModule({ overrides: { locateFile: p => V + p } });
  }).catch(e => { qrReady = null; throw e; }));
}
function readyOCR() {
  return ocrReady || (ocrReady = loadScript(V + 'tesseract.min.js').then(() => root.Tesseract.createWorker('eng', 1, {
    workerPath: V + 'worker.min.js', corePath: V + 'tesseract-core-simd-lstm.wasm.js', langPath: V.replace(/\/$/, '')
  })).then(async w => { await w.setParameters({ tessedit_pageseg_mode: '11', user_defined_dpi: '300' }); return w; })
    .catch(e => { ocrReady = null; throw e; }));
}

async function toCanvas(file, max) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
function shrink(src, max) {
  const k = Math.min(1, max / Math.max(src.width, src.height)), c = document.createElement('canvas');
  c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c;
}
// Cuts out the area holding the lines already read, sized so the reader sees large print.
function closeUp(src, lines, k) {
  const sure = lines.filter(l => l.confidence > 60 || l.text.includes('@')), use = sure.length ? sure : lines, pad = 60 * k;
  const x = Math.max(0, Math.min(...use.map(l => l.x)) * k - pad), y = Math.max(0, Math.min(...use.map(l => l.y)) * k - pad);
  const w = Math.min(src.width, Math.max(...use.map(l => l.x1)) * k + pad) - x, h = Math.min(src.height, Math.max(...use.map(l => l.y1)) * k + pad) - y;
  const z = Math.min(2, 2400 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * z); c.height = Math.round(h * z);
  c.getContext('2d').drawImage(src, x, y, w, h, 0, 0, c.width, c.height); return c;
}
function rotate(src, deg) {
  const c = document.createElement('canvas'), side = deg % 180 !== 0;
  c.width = side ? src.height : src.width; c.height = side ? src.width : src.height;
  const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(deg * Math.PI / 180);
  x.drawImage(src, -src.width / 2, -src.height / 2); return c;
}
// Evens out shadows, and turns light print on a dark card into dark on light, by comparing
// each spot with the average brightness around it.
function flatten(src) {
  const w = src.width, h = src.height, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.drawImage(src, 0, 0);
  const im = x.getImageData(0, 0, w, h), p = im.data, g = new Float32Array(w * h), sum = new Float64Array((w + 1) * (h + 1));
  for (let i = 0; i < g.length; i++) g[i] = .3 * p[i * 4] + .59 * p[i * 4 + 1] + .11 * p[i * 4 + 2];
  for (let y = 0; y < h; y++) { let r = 0; for (let i = 0; i < w; i++) { r += g[y * w + i]; sum[(y + 1) * (w + 1) + i + 1] = sum[y * (w + 1) + i + 1] + r; } }
  const R = Math.round(Math.max(w, h) / 14);
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
    const a = Math.max(0, i - R), b = Math.min(w, i + R + 1), t = Math.max(0, y - R), u = Math.min(h, y + R + 1);
    const mean = (sum[u * (w + 1) + b] - sum[t * (w + 1) + b] - sum[u * (w + 1) + a] + sum[t * (w + 1) + a]) / ((b - a) * (u - t));
    const k = y * w + i, v = Math.max(0, 255 - Math.abs(g[k] - mean) * 3);
    p[k * 4] = p[k * 4 + 1] = p[k * 4 + 2] = v; p[k * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}

// Takes the picture as shown, not the raw file, so "which way is up" matches what the reader sees.
async function readQR(canvas) {
  const picture = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  await readyQR();
  const r = await root.ZXingWASM.readBarcodes(picture, { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 4 });
  return r.filter(q => q.isValid && q.text).map(q => ({ text: q.text, turn: (360 - Math.round((q.orientation || 0) / 90) * 90) % 360 }));
}
async function ocr(canvas) {
  const w = await readyOCR();
  const { data } = await w.recognize(canvas, {}, { text: true, blocks: true });
  const lines = [];
  (data.blocks || []).forEach(b => b.paragraphs.forEach(p => p.lines.forEach(l => {
    // Leave out specks the reader mistook for letters.
    const words = l.words.filter(q => q.confidence > 35);
    if (!words.length) return;
    lines.push({ text: words.map(q => q.text).join(' '), confidence: words.reduce((s, q) => s + q.confidence, 0) / words.length,
      height: Math.max(...words.map(q => q.bbox.y1 - q.bbox.y0)), x: Math.min(...words.map(q => q.bbox.x0)), y: l.bbox.y0, x1: Math.max(...words.map(q => q.bbox.x1)), y1: l.bbox.y1 });
  })));
  return lines.sort((a, b) => a.y - b.y);
}
const strength = r => (r.phone ? 3 : 0) + (r.email ? 3 : 0) + (r.name ? 2 : 0);

async function readCard(file) {
  const got = { name: '', phone: '', email: '', company: '', url: '' };
  const fill = r => Object.keys(got).forEach(k => { if (!got[k] && r[k]) got[k] = r[k]; });
  let worked = false, failure, turn = null;
  const full = await toCanvas(file, 4000);
  try { (await readQR(full)).forEach(q => { fill(parseQR(q.text)); turn = q.turn; }); worked = true; } catch (e) { failure = e; }
  if (got.name && got.phone && got.email) return got;
  try {
    const photo = shrink(full, 2000);
    let best = null;
    const attempt = async (deg, even) => {
      const turned = deg ? rotate(photo, deg) : photo, lines = await ocr(even ? flatten(turned) : turned), r = parseCardText(lines);
      if (!best || strength(r) > strength(best.r)) best = { r, lines, deg, even };
      return strength(best.r) >= 6;
    };
    // Find which way up the card is, first as photographed, then with the light evened out.
    // A QR code already shows which way is up, which saves most of the tries.
    const tries = turn === null ? [[0, 0], [90, 0], [270, 0], [0, 1], [90, 1], [270, 1], [180, 0], [180, 1]] : [[turn, 0], [turn, 1]];
    for (const [deg, even] of tries) if (await attempt(deg, even)) break;
    // Then look closer at just the printed part, at full sharpness.
    if (strength(best.r)) {
      const near = closeUp(best.deg ? rotate(full, best.deg) : full, best.lines, full.width / photo.width);
      const r = parseCardText(await ocr(best.even ? flatten(near) : near));
      if (strength(r) >= strength(best.r)) best.r = { ...r, company: r.company || best.r.company };
    }
    // A name with no phone or email beside it is usually just a logo or a slogan.
    if (!best.r.phone && !best.r.email) best.r.name = '';
    fill(best.r); worked = true;
  } catch (e) { failure = failure || e; }
  if (!worked || (failure && !strength(got) && !got.url)) throw failure;
  return got;
}
api.readCard = readCard;
root.CardScan = api;

/* ---------- The button on the form ---------- */

const form = document.getElementById('f');
if (!form) return;
const el = (tag, props) => Object.assign(document.createElement(tag), props);
const css = el('style', { textContent: '.scan{margin:0 0 20px}.scan p{margin:10px 0 0;font-size:15px}.scan .hint{font-size:13px;color:#5b6475}.scan .btn,.scan .type{margin-top:10px}.scan .over{width:auto;min-height:44px;margin:8px auto 0;padding:8px 16px;border:0;background:none;color:inherit;text-decoration:underline;font-size:15px}.scan [hidden]{display:none}.read{border-color:#c89668!important;background:#fff8ee!important}' });
const box = el('div', { className: 'scan' });
const pick = el('input', { type: 'file', accept: 'image/*', hidden: true }); pick.setAttribute('capture', 'environment');
const go = el('button', { type: 'button', className: 'gold', textContent: 'Have a Card? Take a Picture' });
const type = el('button', { type: 'button', className: 'type', textContent: 'No Card? Enter Your Info' });
const over = el('button', { type: 'button', className: 'over', textContent: 'Start Over', hidden: true });
const msg = el('p', { className: 'hint', textContent: 'A picture of your business card or its QR code fills in the form for you.' });
msg.setAttribute('aria-live', 'polite');
const link = el('a', { className: 'btn', target: '_blank', rel: 'noopener noreferrer', textContent: 'Open the Page From Their QR Code', hidden: true });
box.append(pick, go, type, msg, link, over); document.head.append(css); form.before(box);

const FIELDS = ['name', 'phone', 'email'], field = id => document.getElementById(id);
let mine = {}, myNote = '', sides = [];
// Take back what an earlier photo filled in, so two people's details never mix. Typed text stays.
function clearMine() {
  FIELDS.forEach(id => { if (mine[id] && field(id).value === mine[id]) field(id).value = ''; field(id).classList.remove('read'); });
  if (myNote) field('note').value = field('note').value.replace(myNote, '').trim();
  mine = {}; myNote = ''; link.hidden = true; link.removeAttribute('href');
}
FIELDS.forEach(id => field(id).addEventListener('input', () => field(id).classList.remove('read')));
// No card: go straight to the first empty line. On their own phone, tapping it can offer their saved details.
over.addEventListener('click', () => {
  clearMine(); sides = []; over.hidden = true; type.hidden = false;
  go.textContent = 'Have a Card? Take a Picture'; msg.textContent = 'A picture of your business card or its QR code fills in the form for you.';
});
// Puts together what was read from each side of one card. The side with more contact details decides the name.
function combine(list) {
  const r = { name: '', phone: '', email: '', company: '', url: '' };
  [...list].sort((a, b) => strength(b) - strength(a)).forEach(q => Object.keys(r).forEach(k => { if (!r[k]) r[k] = q[k]; }));
  return r;
}
type.addEventListener('click', () => {
  const next = FIELDS.map(field).find(f => !f.value.trim()) || field('name');
  msg.textContent = 'Just three quick lines. If your phone offers your saved info, tap it to fill them in.';
  next.focus({ preventScroll: true }); msg.scrollIntoView({ block: 'start' });
});
go.addEventListener('click', () => {
  readyQR().catch(() => {}); readyOCR().catch(() => {}); // get ready while the camera is open
  pick.value = ''; pick.click();
});
pick.addEventListener('change', async () => {
  const file = pick.files[0]; if (!file) return;
  const send = document.getElementById('go');
  type.hidden = over.hidden = true; go.disabled = send.disabled = true; go.textContent = 'Reading the card...';
  msg.textContent = 'This can take a few seconds.';
  try {
    const side = await readCard(file);
    if (strength(side) || side.url) sides.push(side);
    const r = combine(sides); clearMine();
    FIELDS.forEach(id => { if (r[id] && !field(id).value.trim()) { field(id).value = mine[id] = r[id]; field(id).classList.add('read'); } });
    const extra = [r.company, r.url].filter(Boolean).join(', ');
    if (extra) { myNote = 'From their card: ' + extra; field('note').value = [field('note').value.trim(), myNote].filter(Boolean).join('\n'); }
    if (r.url) { link.href = r.url; link.hidden = false; }
    const missing = FIELDS.filter(id => !field(id).value.trim());
    if (!missing.length) msg.textContent = 'Got it. Please check every line, especially the phone number, then press Send.';
    else if (missing.length < 3) msg.textContent = 'Got part of it. Please check what’s filled in and add the ' + missing.join(' and ') + '. If it’s on the other side, take a picture of that too.';
    else if (r.url) msg.textContent = 'Got the QR code. It opens a website and doesn’t hold a name, phone or email. Now take a picture of the side with the phone and email, or type them below.';
    else msg.textContent = 'We couldn’t read that one. Try again in good light with the card filling the picture, or type it in below.';
  } catch (e) {
    console.error(e);
    msg.textContent = 'We couldn’t read the card on this phone. Please type it in below.';
  } finally { go.disabled = send.disabled = false; go.textContent = sides.length ? 'Add the Other Side of the Card' : 'Try Another Picture'; over.hidden = !sides.length; type.hidden = FIELDS.every(id => field(id).value.trim()); }
});
form.addEventListener('reset', () => { mine = {}; myNote = ''; sides = []; });
})(typeof window !== 'undefined' ? window : globalThis);
