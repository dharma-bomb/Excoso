{
/* ===== helpers ===== */
const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtD = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? `${m[3]} ${MON[m[2] - 1]} ${m[1]}` : String(s || ''); };
const num = v => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; };
const PR = id => PRODUCTS.find(p => p.id === id) || PRODUCTS[0];
const hex = v => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v || '') ? v : '#ffffff';
const img = v => typeof v === 'string' && (/^data:image\/(png|jpe?g);base64,/i.test(v) || /^https:\/\/res\.cloudinary\.com\/[\w\-./%]+$/.test(v)) ? v : '';
const VIEWS = { paperbag: ['Front view', 'Side (gusset) view'], umbrella: ['Open view', 'Closed view'], duffel: ['Front view', 'End view'], lanyard: ['Front', 'Reverse'], mug: ['Front (handle right)', 'Back (handle left)'], diary: ['Front cover', 'Back cover'] };
const views = id => VIEWS[id] || ['Front view', 'Back view'];
const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/* measurement values: decimals or fractions like 27 5/8 */
const parseM = v => { const s = String(v ?? '').trim(); const m = /^(\d+(?:\.\d+)?)?\s*[- ]?\s*(\d+)\/(\d+)$/.exec(s); if (m && +m[3]) return (m[1] ? +m[1] : 0) + m[2] / m[3]; const n = parseFloat(s.replace(/,/g, '')); return isFinite(n) ? n : NaN; };
const r8 = n => Math.round(n * 8) / 8, r1 = n => Math.round(n * 10) / 10;
const gcd = (a, b) => b ? gcd(b, a % b) : a;
function fmtM(v, u, frac) {
  const n = parseM(v); if (!isFinite(n)) return String(v ?? '');
  if (u === 'inch' && frac) { let w = Math.floor(n + 1e-9), e = Math.round((n - w) * 8); if (e === 8) { w++; e = 0; } if (!e) return String(w); const g = gcd(e, 8); return (w ? w + ' ' : '') + `${e / g}/${8 / g}`; }
  return String(Math.round(n * 100) / 100);
}
const stor = (n, u, frac) => u === 'inch' ? (frac ? fmtM(r8(n), 'inch', true) : String(r8(n))) : String(r1(n));
const uSym = u => u === 'inch' ? '"' : ' ' + u;
const conv = (v, from, to, frac) => { const f = { cm: 1, inch: 2.54, mm: 0.1 }; const n = parseM(v); if (!isFinite(n) || from === to) return v; return stor(n * f[from] / f[to], to, frac); };

/* ===== settings (brand) ===== */
const DEF_SET = { company: 'Excoso', tagline: 'Wear your code', addr: '', phone: '', email: '', web: 'excoso.in', logo: '', prefix: 'EXC', unit: 'inch', frac: true, at: 0, v: 2 };
let settings = { ...DEF_SET }, packs = {}, cur = null;
const logoData = () => settings.logo === 'none' ? '' : img(settings.logo) || DEFAULT_LOGO;
function migrate() {
  if ((settings.v || 0) >= 2) return;
  if (/expert/i.test(settings.company || '') || !settings.company) Object.assign(settings, { company: 'Excoso', tagline: 'Wear your code', addr: '', phone: '', email: '', web: 'excoso.in', prefix: 'EXC' });
  if (!img(settings.logo)) settings.logo = '';
  Object.assign(settings, { unit: settings.unit || 'inch', frac: settings.frac ?? true, v: 2 });
}

/* ===== storage: Firebase (shared by the team) + this-device cache ===== */
const LSK = 'excoso-techpack-v1';
let me = null, prof = null, unsub = [], cloudOk = true, loaded = false, libDraw = null, team = {};
// Permanent owner-admins: always let in as admin (must match OWNERS in firestore.rules)
const OWNERS = ['dharman@expertcorporatesolutions.com'];
const isOwner = () => !!me && OWNERS.includes((me.email || '').toLowerCase());
const isAdmin = () => prof?.role === 'admin';
const ACOL = () => db.collection('techpack_activity'), ICOL = () => db.collection('techpack_invites');
const tpLabel = t => t ? `${t.info?.style || PR(t.product).name}${t.info?.tpNo ? ' · ' + t.info.tpNo : ''}` : '';
function logAct(action, t, detail = '') {
  if (!me || !prof || !['admin', 'executive'].includes(prof.role)) return Promise.resolve();
  return ACOL().add({ uid: me.uid, name: prof.name || me.email, email: me.email, action, tpId: t?.id || '', tpName: tpLabel(t), detail: String(detail || '').slice(0, 300), ts: Date.now() }).catch(() => { });
}
/* section-level edit tracking, logged in batches */
const SECN = { info: 'Overview', spec: 'Specs', xspec: 'Specs', col: 'Flat sketch', img: 'Flat sketch', meas: 'Size chart', unit: 'Size chart', base: 'Size chart', frac: 'Size chart', dual: 'Size chart', sizes: 'Size chart', chartImgs: 'Size chart', brand: 'Artwork', details: 'Details', bom: 'BOM', cons: 'Construction', pack: 'Packaging', qty: 'Colourways / size breakup', notes: 'Notes & approval', appr: 'Notes & approval', revs: 'Notes & approval' };
const SECID = { 's-info': 'Overview', 's-spec': 'Specs', 's-col': 'Flat sketch', 's-bom': 'BOM', 's-cw': 'Colourways', 's-brand': 'Artwork', 's-cons': 'Construction', 's-det': 'Details', 's-pack': 'Packaging', 's-size': 'Size breakup & chart', 's-notes': 'Notes & approval' };
let edits = {}, editT = null;
function noteEdit(sec) { if (!cur || !sec) return; (edits[cur.id] ||= { t: cur, s: new Set() }).s.add(sec); edits[cur.id].t = cur; clearTimeout(editT); editT = setTimeout(flushEdits, 120000); }
function flushEdits() { clearTimeout(editT); Object.values(edits).forEach(e => logAct('edit', e.t, 'Edited ' + [...e.s].join(', '))); edits = {}; }
let beatT = null;
function heartbeat() { if (!me || !prof) return; if (document.visibilityState === 'visible') UCOL().doc(me.uid).set({ lastSeen: Date.now(), lastPack: tpLabel(cur && !cur.sample ? cur : null) }, { merge: true }).catch(() => { }); }
const owner = () => ({ ownerUid: me.uid, ownerName: prof?.name || me.email, ownerEmail: me.email });
const UCOL = () => db.collection('techpack_users');
function lsLoad() { try { const d = JSON.parse(localStorage.getItem(LSK) || '{}'); packs = d.packs || {}; Object.assign(settings, d.settings || {}); } catch (e) { } migrate(); }
function lsSave() { try { localStorage.setItem(LSK, JSON.stringify({ packs, settings })); } catch (e) { } }
const COL = () => db.collection('techpacks');
const clean = o => JSON.parse(JSON.stringify(o));
let profUnsub = null;
function listen() {
  unsub.forEach(u => u()); unsub = [];
  packs = {};
  const q = isAdmin() ? COL() : COL().where('ownerUid', '==', me.uid);
  unsub.push(q.onSnapshot(snap => {
    snap.docChanges().forEach(ch => {
      const id = ch.doc.id, x = ch.doc.data();
      if (ch.type === 'removed') { delete packs[id]; return; }
      if (!x?.id) return;
      packs[id] = x;
      if (loaded && cur && cur.id === id && (x.updated || 0) > (cur.updated || 0) && x.updatedBy !== me?.email) {
        if (dirty) toast(`${x.updatedBy || 'A teammate'} is also editing this tech pack`);
        else { cur = fix(clean(x)); last = JSON.stringify(cur); renderAll(); toast(`Updated by ${x.updatedBy || 'a teammate'}`); }
      }
    });
    lsSave(); cloudOk = true;
    if (!loaded) { loaded = true; firstLoad(); }
    libDraw?.(); status();
  }, e => { cloudOk = false; status(); toast('Could not load tech packs: ' + e.message); if (!loaded) { loaded = true; firstLoad(); } }));
  if (isAdmin()) unsub.push(UCOL().onSnapshot(sn => { team = {}; sn.forEach(d => team[d.id] = { uid: d.id, ...d.data() }); libDraw?.(); teamDraw?.(); }, () => { }));
  unsub.push(db.collection('techpack_settings').doc('main').onSnapshot(d => { const x = d.data(); if (x && (x.at || 0) > (settings.at || 0)) { Object.assign(settings, x); lsSave(); brandHead(); if (loaded) schedulePreview(300); } }, () => { }));
}
let saveT = null, dirty = false;
function save() { dirty = true; status(); clearTimeout(saveT); saveT = setTimeout(writeCur, 900); }
function writeCur() {
  clearTimeout(saveT);
  if (!cur.ownerUid) Object.assign(cur, owner());
  cur.updated = Date.now(); cur.updatedBy = me?.email || ''; delete cur.sample; packs[cur.id] = cur; lsSave();
  const id = cur.id; if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id);
  COL().doc(id).set(clean(cur)).then(() => { cloudOk = true; if (cur.id === id) dirty = false; status(); })
    .catch(e => { cloudOk = false; dirty = false; status(); toast(/size|exceed|too large/i.test(e.message) ? 'Too large to save: remove some images' : 'Save failed: ' + e.message); });
}
function saveSettings() { if (!isAdmin()) return; settings.at = Date.now(); lsSave(); const s2 = clean(settings); db.collection('techpack_settings').doc('main').set(s2).catch(e => toast('Could not save brand settings: ' + e.message)); }
const list = () => Object.values(packs).sort((a, b) => (b.updated || 0) - (a.updated || 0));
function status() {
  const el = $('#status'); if (!el) return;
  el.innerHTML = dirty ? 'Saving…' : cur?.sample ? '<span class="tag">Sample — edit to start</span>' : cloudOk ? '<b>✓</b> Saved for the team' : '<span style="color:#b42318">Not saved — check your connection</span>';
}
function delPack(id) { delete packs[id]; lsSave(); COL().doc(id).delete().catch(e => toast('Delete failed: ' + e.message)); }
function downloadBlob(blob, name) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }

/* ===== images: Cloudinary upload + data cache for the PDF ===== */
const IMGC = {};
async function toCloud(dataUrl, sub) {
  if (typeof CLOUDINARY_CONFIG === 'undefined' || !CLOUDINARY_CONFIG.cloudName || CLOUDINARY_CONFIG.cloudName === 'YOUR_CLOUD_NAME') return dataUrl;
  const blob = await (await fetch(dataUrl)).blob(), fd = new FormData();
  fd.append('file', blob, 'image.' + (blob.type.includes('png') ? 'png' : 'jpg'));
  fd.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);
  fd.append('folder', [CLOUDINARY_CONFIG.folderRoot, 'techpacks', sub].filter(Boolean).join('/'));
  const r = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/image/upload`, { method: 'POST', body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.secure_url) throw new Error(j?.error?.message || 'Image upload failed');
  IMGC[j.secure_url] = dataUrl; return j.secure_url;
}
function toData(url) {
  return new Promise(res => {
    if (IMGC[url]) return res(IMGC[url]);
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { try { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'), png = /\.png(\?|$)/i.test(url); if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(im, 0, 0); IMGC[url] = c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.9); } catch (e) { } res(IMGC[url]); };
    im.onerror = () => res(null); im.src = url;
  });
}
const preload = t => Promise.all([settings.logo, t.img.f, t.img.b, ...t.brand.map(b => b.img), ...t.details.map(d => d.img), ...t.bom.map(b => b.img), ...(t.chartImgs || []).map(c => c.img)].filter(u => typeof u === 'string' && u.startsWith('https://')).map(toData));

/* ===== model ===== */
function productParts(p, unit, frac = settings.frac ?? true) {
  const sizes = [...p.sizes], base = p.base || (sizes.includes('M') ? 'M' : sizes[0]), bi = Math.max(0, sizes.indexOf(base));
  const cv = (x, nc) => unit === 'inch' && !nc ? r8(x / 2.54) : unit === 'mm' && !nc ? r1(x * 10) : r1(x);
  const st = (n, nc) => nc ? String(n) : stor(n, unit, frac);
  const meas = p.poms.map(x => { const nc = NOCONV.test(x.n), m = cv(x.m, nc), g = cv(x.g, nc); return { n: x.n, t: st(cv(x.t, nc) || (unit === 'inch' && x.t ? 0.125 : x.t), nc), g: st(g, nc), v: Object.fromEntries(sizes.map((s, i) => [s, st(sizes.length === 1 ? m : m + (i - bi) * g, nc)])) }; });
  return { product: p.id, spec: Object.fromEntries(p.fields.map(f => [f.k, f.v])), xspec: [], sizes, base, unit, meas, bom: p.bom.map(b => ({ ...b, color: '', supplier: '', cost: '' })), cons: p.cons, pack: { ...p.pack } };
}
function nextNo() {
  const ini = (prof?.name || '').split(/\s+/).filter(Boolean).map(w => w[0]).join('').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3), y = new Date().getFullYear(), pre = (settings.prefix || 'TP') + '-' + y + '-' + (ini ? ini + '-' : '');
  const n = Object.values(packs).map(t => t.info?.tpNo || '').filter(s => s.startsWith(pre)).map(s => parseInt(s.slice(pre.length)) || 0);
  return pre + String((n.length ? Math.max(...n) : 0) + 1).padStart(3, '0');
}
function newDet(t, cat) {
  const pr = DPRE[cat] || DPRE.Other, src = pr[0].map(k => getP(t, k)).find(v => v);
  const d = { cat, title: '', spec: src || pr[1] || '', loc: pr[2] || '', hex: '#ffffff', colName: '', notes: '', img: '', pv: '', px: null, py: null };
  if (cat === 'Fabric' && t.spec.gsm) d.spec += ', ' + t.spec.gsm + ' GSM';
  if (['Tipping', 'Neckline', 'Collar design', 'Cuff / hem'].includes(cat)) { d.hex = hex(t.col.acc); d.colName = t.col.accName || ''; }
  if (['Fabric', 'Texture / finish'].includes(cat)) { d.hex = hex(t.col.body); d.colName = t.col.bodyName || ''; }
  if (pr[3] && TOPSET.includes(t.product)) [d.pv, d.px, d.py] = pr[3];
  return d;
}
const newBrand = (place, method) => ({ place, other: '', method, w: '', h: '', dx: '', dy: '', pos: '', colors: '', cols: [], pms: '', notes: '', img: '', iw: 0, ih: 0, cost: '' });
function newTP(pid) {
  const p = PR(pid), pp = productParts(p, settings.unit || 'inch');
  return {
    id: uid(), created: Date.now(), updated: Date.now(), ...pp,
    info: { tpNo: nextNo(), style: '', styleNo: '', client: '', season: '', po: '', date: today(), delivery: '', rev: 'R0', status: 'Draft', prepared: '', merch: '', vendor: '', desc: '' },
    col: { body: '#ffffff', bodyName: 'White', bodyPms: '', acc: '#12304e', accName: 'Navy', accPms: '', alt: false },
    img: { f: '', b: '' }, frac: settings.frac ?? true, dual: false, brand: [], details: [],
    qty: [newCW({ col: { acc: '#12304e', accName: 'Navy' } }, pp.sizes, { name: 'White', hex: '#ffffff' })], chartImgs: [],
    cost: { cmt: '', pack: '', freight: '', ovh: '10', margin: '20', cur: '₹', show: false },
    notes: '', appr: { prep: '', check: '', client: '' }, revs: [{ r: 'R0', date: today(), desc: 'First issue' }]
  };
}
function sample() {
  const t = newTP('tee');
  Object.assign(t.info, { style: 'Pegasus crew tee', styleNo: 'EXC-TS-101', client: 'Northwind Systems', season: 'Annual day 2027', po: 'PO-4471', prepared: 'Prabu M', merch: 'Sales team', vendor: 'Tiruppur unit 2', status: 'Sampling', desc: 'Unisex crew neck tee with embroidered left-chest logo and screen-printed back.' });
  Object.assign(t.col, { body: '#ffffff', bodyName: 'Optic white', bodyPms: '11-0601 TCX', acc: '#12304e', accName: 'Navy rib', accPms: '19-4027 TCX' });
  const L = DEFAULT_LOGO;
  t.brand = [
    { ...newBrand('Left chest', 'Embroidery'), w: '3', h: '3', pos: '7" below HPS, 4" from centre front', colors: '1', cols: [{ hex: '#12304e', name: 'Navy — Madeira 1167' }], notes: 'Flat embroidery, approx. 8,000 stitches', img: L, iw: 543, ih: 560, cost: '18' },
    { ...newBrand('Back centre', 'Screen print'), w: '10', h: '10 3/8', dy: '0.5', pos: '4" below back neck seam, centred', colors: '1', cols: [{ hex: '#12304e', name: 'Navy — PMS 289 C' }], notes: 'Soft-hand plastisol, 1 flash', img: L, iw: 543, ih: 560, cost: '14' }
  ];
  t.details = ['Fabric', 'Neckline', 'Stitch type', 'Main label', 'Size label'].map(c => newDet(t, c));
  t.details[1].notes = 'Rib must lie flat, no puckering at shoulder join. Neck stretch min 62 cm.';
  t.qty = [newCW(t, t.sizes, { name: 'Optic white', hex: '#ffffff', pms: '11-0601 TCX', trim: '#12304e', trimName: 'Navy rib', trimPms: '19-4027 TCX', q: { XS: '10', S: '40', M: '80', L: '90', XL: '50', '2XL': '20', '3XL': '10' } }),
    newCW(t, t.sizes, { name: 'Navy', hex: '#1f2a44', pms: '19-4027 TCX', trim: '#ffffff', trimName: 'White rib', trimPms: '11-0601 TCX', parts: [{ part: 'Sewing thread', hex: '#1f2a44', name: 'Navy', pms: 'Coats 1234' }], q: { XS: '10', S: '30', M: '60', L: '70', XL: '40', '2XL': '20', '3XL': '10' } })];
  t.info.totalQty = '540';
  t.bom.forEach((b, i) => b.cost = ['72', '6', '2', '4', '1', '1', '3', '1.5'][i] || '');
  t.cost = { cmt: '28', pack: '4', freight: '6', ovh: '10', margin: '20', cur: '₹', show: false };
  t.sample = true;
  return t;
}
function newCW(t, sizes, o = {}) { return { name: '', hex: '#cccccc', pms: '', trim: hex(t.col?.acc || '#12304e'), trimName: t.col?.accName || '', trimPms: '', parts: [], q: Object.fromEntries(sizes.map(s => [s, ''])), ...o }; }
const totQ = t => num(t.info?.totalQty) || calc(t).qty;
function fix(t) {
  const d = newTP(t.product || 'tee');
  for (const k of Object.keys(d)) if (t[k] == null) t[k] = d[k];
  for (const k of ['info', 'col', 'img', 'cost', 'appr', 'pack']) t[k] = { ...d[k], ...t[k] };
  if (!t.unit) t.unit = 'cm';
  t.brand = t.brand.map(b => ({ ...newBrand(b.place, b.method), ...b, cols: Array.isArray(b.cols) ? b.cols : [] }));
  t.qty = (Array.isArray(t.qty) ? t.qty : []).map(q => ({ ...newCW(t, t.sizes || []), trim: hex(t.col?.acc), ...q, parts: Array.isArray(q.parts) ? q.parts : [], q: q.q || {} }));
  t.chartImgs = Array.isArray(t.chartImgs) ? t.chartImgs : [];
  t.bom = (t.bom || []).map(b => ({ img: '', ...b }));
  t.details = (Array.isArray(t.details) ? t.details : []).map(d => ({ ...newDet(t, d.cat || 'Other'), pv: '', px: null, py: null, ...d }));
  return t;
}
function switchProduct(pid) {
  const p = PR(pid), pp = productParts(p, cur.unit || 'inch', cur.frac);
  Object.assign(cur, pp);
  cur.qty.forEach(q => q.q = Object.fromEntries(pp.sizes.map(s => [s, q.q?.[s] ?? ''])));
  cur.brand.forEach(b => { if (!p.place[b.place] && b.place !== 'Other') { b.other = b.place; b.place = 'Other'; } });
  cur.img = { f: '', b: '' };
  commit(true);
}

/* ===== undo ===== */
let undo = [], last = '', undoT = null;
function snapUndo() { const s = JSON.stringify(cur); if (s !== last) { if (last) undo.push(last); if (undo.length > 40) undo.shift(); last = s; } }
function doUndo() { clearTimeout(undoT); snapUndo(); if (!undo.length) return toast('Nothing to undo'); const s = undo.pop(); last = s; cur = JSON.parse(s); renderAll(); save(); toast('Undone'); }

/* ===== change pipeline ===== */
let pvT = null;
function commit(full) {
  if (full) renderEditor(); else refreshSketch();
  clearTimeout(undoT); undoT = setTimeout(snapUndo, 600);
  schedulePreview(full ? 60 : 700);
  updateCalc(); save(); renderBar();
}
const schedulePreview = ms => { clearTimeout(pvT); pvT = setTimeout(renderPreview, ms); };
function setP(o, path, v) { const k = path.split('.'); let x = o; for (let i = 0; i < k.length - 1; i++) { if (x[k[i]] == null) x[k[i]] = {}; x = x[k[i]]; } x[k.at(-1)] = v; }
function getP(o, path) { return path.split('.').reduce((x, k) => x?.[k], o); }

/* ===== sketch geometry: callouts, true-scale artwork ===== */
const VB = [-22, -22, 344, 370], VBD = [6, -8, 288, 326];
function dimsOf(t) {
  const p = PR(t.product), D = DIMS[t.product]; if (!D) return [];
  return D.d.map((d, i) => ({ L: LET[i], name: p.poms[d[0]]?.n, view: d[1], c: d.slice(2) })).filter(d => d.name);
}
const rowOf = (t, name) => t.meas.find(m => m.n === name);
const baseV = (t, row) => row?.v?.[t.base] ?? row?.v?.[t.sizes[0]];
function scaleF(t) { const D = DIMS[t.product]; if (!D?.s) return 0; const v = parseM(baseV(t, rowOf(t, PR(t.product).poms[D.s[0]]?.n))); return v > 0 ? D.s[1] / v : 0; }
function artBoxes(t, view) {
  const p = PR(t.product), f = scaleF(t), out = [];
  t.brand.forEach((b, i) => {
    const pl = p.place[b.place]; if (!pl || pl[0] !== view) return;
    const W = parseM(b.w), H = parseM(b.h);
    let w = f && W > 0 ? W * f : pl[3];
    let h = f && H > 0 ? H * f : (b.iw && b.ih ? w * b.ih / b.iw : w * 0.7);
    if (!(f && W > 0) && f && H > 0 && b.iw) w = h * b.iw / b.ih;
    const cx = pl[1] + (f ? (parseM(b.dx) || 0) * f : 0), cy = pl[2] + (f ? (parseM(b.dy) || 0) * f : 0);
    out.push({ i, b, x: cx - w / 2, y: cy - h / 2, w, h });
  });
  return out;
}
const DC = '#d9480f', NV = '#12304e';
function arrow(x1, y1, x2, y2, col, sw = 1) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, a = 5.5, b = 2.6;
  const head = (x, y, s) => `<polygon points="${x},${y} ${x - s * ux * a - uy * b},${y - s * uy * a + ux * b} ${x - s * ux * a + uy * b},${y - s * uy * a - ux * b}" fill="${col}"/>`;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${sw}"/>${head(x2, y2, 1)}${head(x1, y1, -1)}`;
}
function pill(x, y, txt, col, fs = 8.5) {
  const w = txt.length * fs * 0.56 + 9, h = fs + 6;
  return `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="#fff" stroke="${col}" stroke-width="1"/><text x="${x}" y="${y + fs * 0.35}" font-family="helvetica" font-size="${fs}" font-weight="bold" fill="${col}" text-anchor="middle">${esc(txt)}</text>`;
}
function sketchSVG(t, view, o = {}) {
  const p = PR(t.product);
  let s = p.sk(hex(o.col?.body || t.col.body), hex(o.col?.acc || t.col.acc), view === 'b', t).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  if (o.art) for (const a of artBoxes(t, view)) {
    const im = img(a.b.img);
    if (im && !o.pdf) s += `<image href="${im}" x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" preserveAspectRatio="xMidYMid meet"/>`;
    if (!im) s += `<rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" fill="${DC}" fill-opacity=".08" stroke="${DC}" stroke-width=".9" stroke-dasharray="3 2"/>`;
    if (o.artDims && parseM(a.b.w) > 0) s += arrow(a.x, a.y - 5, a.x + a.w, a.y - 5, DC, .7) + `<text x="${a.x + a.w / 2}" y="${a.y - 8}" font-family="helvetica" font-size="7" font-weight="bold" fill="${DC}" text-anchor="middle">${esc(fmtM(a.b.w, t.unit, t.frac) + uSym(t.unit))}</text>`;
    if (o.artDims && parseM(a.b.h) > 0) s += arrow(a.x + a.w + 5, a.y, a.x + a.w + 5, a.y + a.h, DC, .7) + `<text x="${a.x + a.w + 8}" y="${a.y + a.h / 2 + 2.5}" font-family="helvetica" font-size="7" font-weight="bold" fill="${DC}">${esc(fmtM(a.b.h, t.unit, t.frac) + uSym(t.unit))}</text>`;
    s += `<circle cx="${a.x - 2}" cy="${a.y - 2}" r="5.5" fill="${NV}"/><text x="${a.x - 2}" y="${a.y + 1}" font-family="helvetica" font-size="7.5" font-weight="bold" fill="#fff" text-anchor="middle">${a.i + 1}</text>`;
  }
  if (o.pins) t.details.forEach((d, i) => {
    if (d.pv !== view || !isFinite(d.px) || d.px == null) return;
    const on = o.hi === i;
    s += `<circle cx="${d.px}" cy="${d.py}" r="${on ? 9 : 7.5}" fill="${on ? DC : '#fff'}" stroke="${DC}" stroke-width="1.3"/><text x="${d.px}" y="${d.py + 2.3}" font-family="helvetica" font-size="${on ? 7 : 6.3}" font-weight="bold" fill="${on ? '#fff' : DC}" text-anchor="middle">D${i + 1}</text>`;
  });
  if (o.dims) for (const d of dimsOf(t)) {
    if (d.view !== view) continue;
    const [x1, y1, x2, y2] = d.c, v = baseV(t, rowOf(t, d.name));
    s += arrow(x1, y1, x2, y2, DC, 1.1) + pill((x1 + x2) / 2, (y1 + y2) / 2, `${d.L}  ${v !== undefined && v !== '' ? fmtM(v, t.unit, t.frac) + uSym(t.unit) : ''}`.trim(), DC);
  }
  const vb = o.dims ? VB : VBD;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}"${o.pdf ? '' : ` width="${vb[2]}" height="${vb[3]}"`}>${s}</svg>`;
}
function sketchBox(t, v, o) { const own = img(t.img[v]); return own ? `<img src="${own}" alt="" style="max-width:100%;max-height:340px">` : sketchSVG(t, v, o); }
function refreshSketch() {
  cur.qty.forEach((q, i) => { const e = $('#skc-' + i); if (e) e.innerHTML = sketchBox(cur, 'f', { col: { body: q.hex, acc: q.trim }, art: 1 }); });
  for (const v of ['f', 'b']) {
    const a = $('#ske-' + v); if (a) a.innerHTML = sketchBox(cur, v, { pins: 1 });
    const b = $('#ska-' + v); if (b) b.innerHTML = sketchBox(cur, v, { art: 1, artDims: 1 });
    const c = $('#skm-' + v); if (c) c.innerHTML = sketchBox(cur, v, { dims: 1 });
  }
  cur.details.forEach((d, i) => { const e = $('#skp-' + i); if (e) e.innerHTML = d.pv ? sketchSVG(cur, d.pv, { pins: 1, hi: i }) : '<p class="note" style="padding:30px 8px;text-align:center">Choose Front or Back, then click the sketch to pin this detail.</p>'; });
}

/* ===== UI bits ===== */
const id = k => 'k-' + k.replace(/[^\w]/g, '-');
function fld(k, l, o = {}) {
  const v = getP(cur, k) ?? '';
  let c;
  if (o.ta) c = `<textarea id="${id(k)}" data-k="${k}" rows="${o.ta}" placeholder="${esc(o.ph || '')}">${esc(v)}</textarea>`;
  else if (o.sel) c = `<select id="${id(k)}" data-k="${k}"${o.re ? ' data-re="1"' : ''}>${o.sel.map(x => { const [val, lab] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(val)}"${val == v ? ' selected' : ''}>${esc(lab)}</option>`; }).join('')}</select>`;
  else {
    const i = `<input id="${id(k)}" data-k="${k}" type="${o.t || 'text'}" value="${esc(v)}" placeholder="${esc(o.ph || '')}"${o.im ? ` inputmode="${o.im}"` : ''}>`;
    c = o.opts?.length ? `<div class="combo">${i}<button type="button" class="cb" aria-label="Choose ${esc(l)}" data-o="${esc(JSON.stringify(o.opts))}">▾</button></div>` : i;
  }
  return `<label class="f${o.w ? ' w' : ''}"><span>${esc(l)}</span>${c}${o.hint ? `<em class="note">${esc(o.hint)}</em>` : ''}</label>`;
}
const cell = (k, cls = '', ph = '', im = '') => `<td class="${cls}"><input id="${id(k)}" data-k="${k}" value="${esc(getP(cur, k) ?? '')}" placeholder="${esc(ph)}"${im ? ` inputmode="${im}"` : ''} aria-label="${esc(ph || k)}"></td>`;
const xb = (act, i, lbl, j) => `<button type="button" class="x" data-a="${act}" data-i="${i}"${j != null ? ` data-j="${j}"` : ''} aria-label="${esc(lbl)}">×</button>`;
const fileBtn = (act, i, lbl) => `<label class="btn sm file">${lbl}<input type="file" accept="image/*" data-up="${act}" data-i="${i}"></label>`;
function miniSk(pid) { return PR(pid).sk('#ffffff', '#cdd6e2', false, { col: { alt: true } }); }

function renderBar() {
  $('#pbar').innerHTML = PRODUCTS.map(p => `<button type="button" class="pc${p.id === cur.product ? ' on' : ''}" data-p="${p.id}" aria-pressed="${p.id === cur.product}">${miniSk(p.id)}${esc(p.name)}</button>`).join('');
}

/* ===== editor ===== */
const SECS = [['s-info', 'Overview'], ['s-spec', 'Specs'], ['s-col', 'Flat sketch'], ['s-bom', 'BOM'], ['s-cw', 'Colourways'], ['s-brand', 'Artwork'], ['s-cons', 'Construction'], ['s-det', 'Details'], ['s-pack', 'Packaging'], ['s-size', 'Size breakup & chart'], ['s-notes', 'Approval']];
const cropBtn = (tg, l = 'Crop') => `<button type="button" class="btn sm" data-a="crop" data-t="${tg}">${l}</button>`;
function renderEditor() {
  const p = PR(cur.product), t = cur, sz = t.sizes, U = t.unit;
  const placeOpts = [...Object.keys(p.place), 'Other'];
  const letters = Object.fromEntries(dimsOf(t).map(d => [d.name, d.L]));
  const vw = views(t.product);
  let h = `<nav class="nav scroll" aria-label="Sections">${SECS.map(([a, b]) => `<a href="#${a}" data-go="${a}">${b}</a>`).join('')}</nav>`;
  h += `<p class="tip">The PDF follows this order: <b>Flat sketch → BOM → Colourways → Artwork → Construction → Size breakup & chart</b>. Click a section title to fold it.</p>`;
  if (t.sample) h += `<p class="note" style="margin:14px 0 0"><span class="tag">Sample content</span> A filled-in example. Edit it, or press New to start fresh.</p>`;

  h += `<section class="sec" id="s-info"><h2>${esc(p.name)} tech pack</h2><p class="h">Basic details shown on <b>every page header</b> of the PDF.</p><div class="g">
    ${fld('info.tpNo', 'Tech pack no')}${fld('info.style', 'Style name', { ph: 'e.g. Pegasus crew tee' })}${fld('info.styleNo', 'Style / article no')}
    ${fld('info.client', 'Client / brand')}${fld('info.season', 'Season / event')}${fld('info.po', 'PO / order ref')}
    <label class="f hl-f"><span>Total order quantity (pcs)</span><input id="k-info-totalQty" data-k="info.totalQty" inputmode="numeric" value="${esc(t.info.totalQty || '')}" placeholder="e.g. 1500"></label>
    ${fld('info.date', 'Issue date', { t: 'date' })}${fld('info.delivery', 'Delivery date', { t: 'date' })}${fld('info.status', 'Status', { sel: STATUS })}
    ${fld('info.rev', 'Revision')}${fld('info.prepared', 'Prepared by')}${fld('info.merch', 'Merchandiser')}
    ${fld('info.vendor', 'Factory / vendor')}${fld('info.desc', 'Product description', { ta: 2, w: 1 })}</div></section>`;

  h += `<section class="sec" id="s-spec"><h2>Product specs</h2><p class="h">Press <b>▾</b> for ready options for a ${esc(p.name.toLowerCase())}, or type your own.</p><div class="g">
    ${p.fields.map(f => fld('spec.' + f.k, f.l, { opts: f.o })).join('')}</div>
    ${t.xspec.map((x, i) => `<div class="row" style="margin-top:10px"><div style="flex:1">${fld(`xspec.${i}.l`, 'Spec name')}</div><div style="flex:2">${fld(`xspec.${i}.v`, 'Value')}</div>${xb('xspec', i, 'Remove spec')}</div>`).join('')}
    <div class="row" style="margin-top:12px"><button type="button" class="btn sm" data-a="addX">+ Add custom spec</button></div></section>`;

  h += `<section class="sec" id="s-col"><h2>Flat sketch</h2><p class="h"><b>PDF page 1.</b> The flat sketch in your main colours, with design-detail pins. Upload your own sketch or photo to replace it.</p>
    <div class="g">
      <label class="f"><span>Main / body colour</span><div class="swr"><input type="color" data-k="col.body" id="k-col-body" value="${hex(t.col.body)}" aria-label="Body colour"><input data-k="col.bodyName" id="k-col-bodyName" value="${esc(t.col.bodyName)}" placeholder="Colour name"></div></label>
      ${fld('col.bodyPms', 'Pantone / colour code', { ph: 'e.g. 19-4027 TCX' })}
      <label class="f"><span>Trim / accent colour</span><div class="swr"><input type="color" data-k="col.acc" id="k-col-acc" value="${hex(t.col.acc)}" aria-label="Trim colour"><input data-k="col.accName" id="k-col-accName" value="${esc(t.col.accName)}" placeholder="Colour name"></div></label>
      ${fld('col.accPms', 'Trim Pantone / code')}
      ${t.product === 'umbrella' ? `<label class="f row" style="flex-direction:row;align-items:center"><input type="checkbox" data-k="col.alt" id="k-col-alt"${t.col.alt ? ' checked' : ''}><span>Alternate panel colours</span></label>` : ''}
    </div>
    <div class="sk2">${['f', 'b'].map((v, i) => `<div class="skc" data-drop="sk:${v}"><div class="lbl">${vw[i]}</div><div class="skw" id="ske-${v}"></div>
      <div class="row" style="justify-content:center;margin-top:8px">${fileBtn('sk', v, t.img[v] ? 'Replace image' : 'Upload own')}${t.img[v] ? cropBtn('sk:' + v) + `<button type="button" class="btn sm dan" data-a="rmSk" data-i="${v}">Use auto sketch</button>` : ''}</div></div>`).join('')}</div></section>`;

  h += `<section class="sec" id="s-bom"><h2>Bill of materials</h2><p class="h"><b>PDF page 2.</b> Fabrics, trims, labels and packing items per piece. <b>Add a photo</b> to any item: click its image box, or click the row and paste.</p>
    <div class="scroll"><table class="ed bomt"><thead><tr><th>Image</th><th>Item</th><th>Description</th><th>Colour</th><th>Supplier</th><th>Qty</th><th>Unit</th><th></th></tr></thead><tbody>
    ${t.bom.map((b, i) => `<tr data-drop="bom:${i}"><td><div class="bimg">${img(b.img) ? `<img src="${img(b.img)}" alt="">` : '<span>+ Photo</span>'}<input type="file" accept="image/*" data-up="bom" data-i="${i}" aria-label="Photo for ${esc(b.item || 'item')}"></div>${img(b.img) ? `<div class="bact">${cropBtn('bom:' + i)}<button type="button" class="x" data-a="rmBimg" data-i="${i}" aria-label="Remove photo">×</button></div>` : ''}</td>${cell(`bom.${i}.item`, '', 'Item')}${cell(`bom.${i}.desc`, 'pom', 'Description')}${cell(`bom.${i}.color`, '', 'Colour')}${cell(`bom.${i}.supplier`, '', 'Supplier')}${cell(`bom.${i}.qty`, 'n', 'Qty', 'decimal')}${cell(`bom.${i}.unit`, 'n', 'Unit')}<td>${xb('bom', i, 'Remove item')}</td></tr>`).join('')}
    </tbody></table></div><div class="row" style="margin-top:12px"><button type="button" class="btn sm" data-a="addBom">+ Add material</button></div></section>`;

  h += `<section class="sec" id="s-cw"><h2>Colourways</h2><p class="h"><b>One PDF page per colourway.</b> Each page shows the sketch in that colourway with its colour list. Add as many as you need.</p>
    ${t.qty.map((q, i) => `<div class="card"><h4><span class="num">${i + 1}</span>${esc(q.name || 'Colourway ' + (i + 1))}${xb('qty', i, 'Remove colourway')}</h4>
      <div class="cwg"><div class="cwsk" id="skc-${i}"></div><div><div class="g">
      ${fld(`qty.${i}.name`, 'Colourway name', { ph: 'e.g. Navy / White' })}
      <label class="f"><span>Body colour</span><div class="swr"><input type="color" data-k="qty.${i}.hex" id="k-qty-${i}-hex" value="${hex(q.hex)}" aria-label="Body colour">${`<input data-k="qty.${i}.pms" id="k-qty-${i}-pms" value="${esc(q.pms || '')}" placeholder="Pantone / code">`}</div></label>
      <label class="f"><span>Trim colour</span><div class="swr"><input type="color" data-k="qty.${i}.trim" id="k-qty-${i}-trim" value="${hex(q.trim || t.col.acc)}" aria-label="Trim colour"><input data-k="qty.${i}.trimName" id="k-qty-${i}-trimName" value="${esc(q.trimName || '')}" placeholder="Trim name"></div></label>
      ${fld(`qty.${i}.trimPms`, 'Trim Pantone / code')}</div>
      <div class="f w" style="margin-top:14px"><span>Other parts (thread, buttons, zip, print…)</span>
      ${(q.parts || []).map((pt, j) => `<div class="row prt"><input data-k="qty.${i}.parts.${j}.part" id="k-qty-${i}-parts-${j}-part" value="${esc(pt.part)}" placeholder="Part, e.g. Buttons" style="flex:1.2"><input type="color" data-k="qty.${i}.parts.${j}.hex" id="k-qty-${i}-parts-${j}-hex" value="${hex(pt.hex)}" aria-label="Colour"><input data-k="qty.${i}.parts.${j}.name" id="k-qty-${i}-parts-${j}-name" value="${esc(pt.name)}" placeholder="Colour name" style="flex:1"><input data-k="qty.${i}.parts.${j}.pms" id="k-qty-${i}-parts-${j}-pms" value="${esc(pt.pms)}" placeholder="Pantone / code" style="flex:1">${xb('part', i, 'Remove part', j)}</div>`).join('')}
      <div><button type="button" class="btn sm" data-a="addPart" data-i="${i}">+ Part</button></div></div></div></div></div>`).join('') || '<p class="note">No colourways yet.</p>'}
    <button type="button" class="btn sm pri" data-a="addQ">+ Add colourway</button></section>`;

  const f = scaleF(t);
  h += `<section class="sec" id="s-brand"><h2>Artwork placement & details</h2><p class="h">Upload each design and give its <b>width and height</b>. It is drawn on the product at true scale${f ? '' : ' (approximate for this product)'}, with its size marked.</p>
    <div class="sk2">${['f', 'b'].map((v, i) => `<div class="skc"><div class="lbl">${vw[i]}</div><div class="skw" id="ska-${v}"></div></div>`).join('')}</div>
    ${t.brand.map((b, i) => `<div class="card" data-drop="art:${i}"><h4><span class="num">${i + 1}</span>${esc(b.place === 'Other' ? (b.other || 'Other placement') : b.place)}${b.method ? ` · <span style="font-weight:500">${esc(b.method)}</span>` : ''}${xb('brand', i, 'Remove artwork')}</h4>
      <div class="up" style="margin-bottom:12px"><div class="th">${img(b.img) ? `<img src="${img(b.img)}" alt="">` : 'No artwork'}</div>${fileBtn('art', i, img(b.img) ? 'Replace artwork' : 'Upload artwork')}${img(b.img) ? cropBtn('art:' + i) + `<button type="button" class="btn sm dan" data-a="rmArt" data-i="${i}">Remove</button>` : ''}<span class="note">Upload, drag in, or click this card and paste (Ctrl+V).</span></div>
      <div class="g">
      ${fld(`brand.${i}.place`, 'Placement', { sel: placeOpts, re: 1 })}
      ${b.place === 'Other' ? fld(`brand.${i}.other`, 'Placement name') : ''}
      ${fld(`brand.${i}.method`, 'Method', { opts: p.methods.concat(METHODS_ALL.filter(m => !p.methods.includes(m))) })}
      ${fld(`brand.${i}.w`, `Artwork width (${U})`, { im: 'decimal', ph: U === 'inch' ? 'e.g. 3 1/2' : '' })}${fld(`brand.${i}.h`, `Artwork height (${U})`, { im: 'decimal' })}
      ${f ? fld(`brand.${i}.dx`, `Move right + / left − (${U})`, { im: 'decimal', ph: '0' }) + fld(`brand.${i}.dy`, `Move down + / up − (${U})`, { im: 'decimal', ph: '0' }) : ''}
      ${fld(`brand.${i}.pos`, 'Position on product', { w: 1, ph: U === 'inch' ? 'e.g. 3" below HPS, 4" from centre front' : 'e.g. 7 cm below HPS, 10 cm from centre front', opts: ['Centred, 3" below collar seam', '7" below HPS, 4" from centre front', '4" below back neck seam, centred', '2" above hem, 3" from side seam', 'Centred on panel', 'Centred on pocket'] })}
      ${fld(`brand.${i}.colors`, 'No. of colours', { im: 'numeric' })}${fld(`brand.${i}.pms`, 'Ink / thread references', { ph: 'Pantone, Madeira, etc.' })}
      <div class="f w"><span>Artwork colours</span><div class="chips">${b.cols.map((c, j) => `<div class="chip"><input type="color" data-k="brand.${i}.cols.${j}.hex" id="k-brand-${i}-cols-${j}-hex" value="${hex(c.hex)}" aria-label="Colour"><input data-k="brand.${i}.cols.${j}.name" id="k-brand-${i}-cols-${j}-name" value="${esc(c.name)}" placeholder="Name / Pantone">${xb('bcol', i, 'Remove colour', j)}</div>`).join('')}<button type="button" class="btn sm" data-a="addCol" data-i="${i}">+ Colour</button></div></div>
    </div></div>`).join('') || '<p class="note">No artwork added yet.</p>'}
    <button type="button" class="btn sm" data-a="addB">+ Add artwork / placement</button></section>`;

  h += `<section class="sec" id="s-cons"><h2>Construction details</h2><p class="h"><b>One point per line.</b> Each line becomes a numbered instruction. The design details and packaging below print on the same page.</p>${fld('cons', 'Construction details', { ta: 8, w: 1 })}</section>`;

  const dsetName = DSET[t.product] ? t.product : (p.cat === 'Bags' ? '_bag' : '_other');
  h += `<section class="sec" id="s-det"><h2>Design details</h2><p class="h">A close-up for every detail: buttons, stitches, fabric, texture, collar, tipping, trims, labels… Upload, drag in, or <b>copy any image and press Ctrl+V</b>. Click the small sketch to pin where the detail is.</p>
    <div class="row" style="margin-bottom:12px"><button type="button" class="btn sm pri" data-a="addDset" data-c="${dsetName}">Add standard details for ${esc(p.name)}</button></div>
    <div class="chips" style="margin-bottom:16px">${Object.keys(DCAT).map(c => `<button type="button" class="btn sm" data-a="addD" data-c="${esc(c)}">+ ${esc(c)}</button>`).join('')}</div>
    ${t.details.map((d, i) => `<div class="card det" data-drop="det:${i}"><h4><span class="num o">D${i + 1}</span>${esc(d.cat)}${d.title ? ` · <span style="font-weight:500">${esc(d.title)}</span>` : ''}${xb('det', i, 'Remove detail')}</h4>
      <div class="dg"><div><div class="drop">${img(d.img) ? `<img src="${img(d.img)}" alt="">` : '<span>Click to upload<br>or paste image (Ctrl+V)</span>'}<input type="file" accept="image/*" data-up="det" data-i="${i}" aria-label="Upload image for D${i + 1}"></div>${img(d.img) ? `<div class="row" style="margin-top:6px">${cropBtn('det:' + i)}<button type="button" class="btn sm dan" data-a="rmDimg" data-i="${i}">Remove image</button></div>` : ''}</div>
      <div><div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="note">Pin on sketch</span><select data-k="details.${i}.pv" id="k-details-${i}-pv" data-re="1" class="mini">${[['', 'No pin'], ['f', views(t.product)[0]], ['b', views(t.product)[1]]].map(([v, l]) => `<option value="${v}"${d.pv === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div><div class="pinsk" id="skp-${i}" data-pin="${i}"></div></div></div>
      <div class="g" style="margin-top:12px">${fld(`details.${i}.cat`, 'Detail type', { sel: Object.keys(DCAT), re: 1 })}${fld(`details.${i}.title`, 'Title', { ph: 'e.g. Navy tipping on collar' })}
      ${fld(`details.${i}.spec`, 'Specification', { opts: DCAT[d.cat] || [], w: 1 })}${fld(`details.${i}.loc`, 'Location on product', { opts: DLOC })}
      <label class="f"><span>Colour</span><div class="swr"><input type="color" data-k="details.${i}.hex" id="k-details-${i}-hex" value="${hex(d.hex)}" aria-label="Colour"><input data-k="details.${i}.colName" id="k-details-${i}-colName" value="${esc(d.colName)}" placeholder="Name / Pantone"></div></label>
      ${fld(`details.${i}.notes`, 'How it should look — size, stitches per inch…', { ta: 2, w: 1 })}</div></div>`).join('') || '<p class="note">No details yet. Use the buttons above.</p>'}
  </section>`;

  h += `<section class="sec" id="s-pack"><h2>Labels & packaging</h2><p class="h">How each piece is <b>labelled, packed and shipped</b>.</p><div class="g">
    ${fld('pack.main', 'Main / brand label')}${fld('pack.size', 'Size label')}${fld('pack.care', 'Care label')}${fld('pack.tag', 'Hang tag')}
    ${fld('pack.poly', 'Individual packing')}${fld('pack.carton', 'Outer carton')}${fld('pack.per', 'Pieces per carton')}${fld('pack.note', 'Packing notes', { ta: 2, w: 1 })}</div></section>`;

  h += `<section class="sec" id="s-size"><h2>Size breakup & size chart</h2><p class="h"><b>Last PDF page.</b> Quantity per colourway and size, the measurement chart and any size chart images. Type inches as decimals or fractions, like <b>27 5/8</b>.</p>
    <div class="g" style="margin-bottom:14px"><label class="f hl-f"><span>Total order quantity (pcs)</span><input data-k="info.totalQty" id="k-info-totalQty2" inputmode="numeric" value="${esc(t.info.totalQty || '')}" placeholder="e.g. 1500"></label><div class="f"><span>Size breakup adds up to</span><div class="qchk" id="qchk"></div></div></div>
    <h3>Size breakup</h3>
    <div class="scroll"><table class="ed"><thead><tr><th>Colourway</th>${sz.map(s => `<th class="c">${esc(s)}</th>`).join('')}<th class="c">Total</th></tr></thead><tbody>
    ${t.qty.map((q, i) => `<tr><td class="cwn"><i style="background:${hex(q.hex)}"></i>${esc(q.name || 'Colourway ' + (i + 1))}</td>${sz.map(s => cell(`qty.${i}.q.${s}`, 'n', s, 'numeric')).join('')}<td class="tot" data-qt="${i}"></td></tr>`).join('')}
    <tr><td><b>Total</b></td>${sz.map((s, j) => `<td class="tot" data-qs="${j}"></td>`).join('')}<td class="tot" data-qall></td></tr>
    </tbody></table></div>
    <h3>Measurements</h3>
    <div class="g" style="margin-bottom:12px">${fld('unit', 'Unit', { sel: [['inch', 'Inch'], ['cm', 'Centimetre'], ['mm', 'Millimetre']], re: 1 })}
      ${U === 'inch' ? fld('frac', 'Show inches as', { sel: [['1', 'Fractions (27 5/8)'], ['', 'Decimals (27.63)']], re: 1 }) : ''}
      <label class="f"><span>Sizes (comma separated)</span><input id="k-sizes" data-sizes="1" value="${esc(sz.join(', '))}"></label>
      ${sz.length > 1 ? fld('base', 'Base (sample) size', { sel: sz, re: 1 }) : ''}
      <label class="f row" style="flex-direction:row;align-items:center;align-self:end;min-height:44px"><input type="checkbox" data-k="dual" id="k-dual"${t.dual ? ' checked' : ''}><span>Also show ${U === 'cm' ? 'inch' : 'cm'} in PDF</span></label></div>
    <div class="sk2">${['f', 'b'].map((v, i) => `<div class="skc"><div class="lbl">${vw[i]} — points of measure</div><div class="skw" id="skm-${v}"></div></div>`).join('')}</div>
    <div class="scroll"><table class="ed"><thead><tr><th>Ref</th><th>Point of measure</th><th>Tol ±</th>${sz.map(s => `<th class="c${s === t.base && sz.length > 1 ? ' bs' : ''}">${esc(s)}</th>`).join('')}${sz.length > 1 ? '<th>Grade</th>' : ''}<th></th></tr></thead><tbody>
    ${t.meas.map((m, i) => `<tr><td class="ref">${letters[m.n] ? `<b>${letters[m.n]}</b>` : ''}</td>${cell(`meas.${i}.n`, 'pom', 'Point of measure')}${cell(`meas.${i}.t`, 'n', '±', 'decimal')}${sz.map(s => cell(`meas.${i}.v.${s}`, 'n' + (s === t.base && sz.length > 1 ? ' bs' : ''), s, 'decimal')).join('')}${sz.length > 1 ? cell(`meas.${i}.g`, 'n', 'grade', 'decimal') : ''}<td>${xb('meas', i, 'Remove row')}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="row" style="margin-top:12px"><button type="button" class="btn sm" data-a="addM">+ Add measurement</button>${sz.length > 1 ? '<button type="button" class="btn sm" data-a="grade">Auto-grade from base size</button>' : ''}<button type="button" class="btn sm ghost" data-a="resetM">Reset to defaults</button></div>
    <h3>Size chart images</h3><p class="note" style="margin:0 0 10px">Add a size chart, how-to-measure guide or spec photo. Upload, or click here and paste.</p>
    <div class="charts" data-drop="chart:new">${t.chartImgs.map((c, i) => `<div class="chimg" data-drop="chart:${i}"><div class="drop sm">${img(c.img) ? `<img src="${img(c.img)}" alt="">` : '<span>Click to upload</span>'}<input type="file" accept="image/*" data-up="chart" data-i="${i}" aria-label="Size chart image"></div>
      <input data-k="chartImgs.${i}.cap" id="k-chartImgs-${i}-cap" value="${esc(c.cap || '')}" placeholder="Caption, e.g. How to measure"><div class="row">${img(c.img) ? cropBtn('chart:' + i) : ''}<button type="button" class="btn sm dan" data-a="chart" data-i="${i}">Remove</button></div></div>`).join('')}
      <label class="btn sm file addch">+ Add size chart image<input type="file" accept="image/*" data-up="chart" data-i="new"></label></div></section>`;

  h += `<section class="sec" id="s-notes"><h2>Notes & approval</h2><p class="h">Special instructions, <b>sign-off names</b> and revision history.</p><div class="g">
    ${fld('notes', 'General notes / special instructions', { ta: 4, w: 1 })}
    ${fld('appr.prep', 'Prepared by (sign-off)')}${fld('appr.check', 'Checked by')}${fld('appr.client', 'Client approval')}</div>
    <h3>Revision history</h3>
    <div class="scroll"><table class="ed"><thead><tr><th>Rev</th><th>Date</th><th>Change</th><th></th></tr></thead><tbody>
    ${t.revs.map((r, i) => `<tr>${cell(`revs.${i}.r`, 'n', 'Rev')}<td><input type="date" data-k="revs.${i}.date" id="k-revs-${i}-date" value="${esc(r.date)}" aria-label="Date"></td>${cell(`revs.${i}.desc`, 'pom', 'What changed')}<td>${xb('revs', i, 'Remove revision')}</td></tr>`).join('')}
    </tbody></table></div><div class="row" style="margin-top:12px"><button type="button" class="btn sm" data-a="addR">+ Add revision</button></div>
    <div class="row" style="margin-top:30px;padding-top:18px;border-top:1px solid var(--line)"><button type="button" class="btn pri" data-a="pdf">Download PDF</button><button type="button" class="btn" data-a="dup">Duplicate this tech pack</button></div></section>`;

  const ed = $('#ed'), y = window.scrollY;
  ed.innerHTML = h; applyFold(); window.scrollTo(0, y);
  refreshSketch(); updateCalc(); watchNav();
}

/* ===== folding sections + active section in the menu ===== */
const FK = 'excoso-techpack-fold';
const folded = () => { try { return new Set(JSON.parse(localStorage.getItem(FK) || '[]')); } catch (e) { return new Set(); } };
function applyFold() { const f = folded(); $$('#ed .sec').forEach(s => s.classList.toggle('col', f.has(s.id))); }
function toggleFold(sec, open) { const f = folded(); const c = open === undefined ? !sec.classList.contains('col') : !open; sec.classList.toggle('col', c); c ? f.add(sec.id) : f.delete(sec.id); try { localStorage.setItem(FK, JSON.stringify([...f])); } catch (e) { } }
let navObs = null;
function watchNav() {
  navObs?.disconnect();
  navObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$('#ed .nav a').forEach(a => a.classList.toggle('on', a.dataset.go === e.target.id)); }), { rootMargin: '-140px 0px -65% 0px' });
  $$('#ed .sec').forEach(s => navObs.observe(s));
}

/* ===== calc ===== */
function calc(t) {
  const mat = t.bom.reduce((s, b) => s + num(b.qty) * num(b.cost), 0), br = t.brand.reduce((s, b) => s + num(b.cost), 0);
  const base = mat + br + num(t.cost.cmt) + num(t.cost.pack) + num(t.cost.freight), ovh = base * num(t.cost.ovh) / 100, unit = base + ovh, price = unit * (1 + num(t.cost.margin) / 100);
  const qty = t.qty.reduce((s, q) => s + t.sizes.reduce((a, z) => a + num(q.q?.[z]), 0), 0);
  return { mat, br, base, ovh, unit, price, qty, order: price * qty };
}
const money = (n, c) => `${c || '₹'} ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
function updateCalc() {
  const qc = $('#qchk'); if (qc) { const sum = calc(cur).qty, tq = num(cur.info.totalQty); qc.innerHTML = `<b>${sum.toLocaleString('en-IN')} pcs</b>${tq ? (sum === tq ? ' <span class="ok">✓ matches the total</span>' : ` <span class="warn">${sum < tq ? (tq - sum).toLocaleString('en-IN') + ' still to assign' : (sum - tq).toLocaleString('en-IN') + ' more than the total'}</span>`) : ''}`; }
  $$('#k-info-totalQty,#k-info-totalQty2').forEach(e => { if (e !== document.activeElement && e.value !== (cur.info.totalQty || '')) e.value = cur.info.totalQty || ''; });
  const t = cur, c = calc(t), cu = t.cost.cur, el = $('#calc');
  if (el) el.innerHTML = [['Materials / pc', money(c.mat, cu)], ['Branding / pc', money(c.br, cu)], ['Overhead / pc', money(c.ovh, cu)], ['Cost / pc', money(c.unit, cu)], ['Selling price / pc', money(c.price, cu), 1], ['Order value', money(c.order, cu), 1]].map(([a, b, x]) => `<div${x ? ' class="big"' : ''}><span>${a}</span><b>${b}</b></div>`).join('');
  t.qty.forEach((q, i) => { const e = document.querySelector(`[data-qt="${i}"]`); if (e) e.textContent = t.sizes.reduce((a, z) => a + num(q.q?.[z]), 0).toLocaleString('en-IN'); });
  t.sizes.forEach((s, j) => { const e = document.querySelector(`[data-qs="${j}"]`); if (e) e.textContent = t.qty.reduce((a, q) => a + num(q.q?.[s]), 0).toLocaleString('en-IN'); });
  const a = document.querySelector('[data-qall]'); if (a) a.textContent = c.qty.toLocaleString('en-IN');
}

/* ===== vector PDF ===== */
const C = { navy: [18, 48, 78], acc: [217, 72, 15], ink: [28, 28, 34], grey: [105, 108, 118], line: [208, 213, 222], tint: [231, 237, 245], soft: [246, 247, 250], base: [255, 236, 224] };
const T = s => String(s ?? '').replace(/₹/g, 'Rs.').replace(/[″“”]/g, '"').replace(/[′‘’]/g, "'").replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF€–—•…™]/g, '');
const rgb = h => { h = hex(h).slice(1); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const libsOK = () => !!(window.jspdf?.jsPDF && window.jspdf.jsPDF.API.autoTable && (window.jspdf.jsPDF.API.svg || window.svg2pdf));
function fitImg(doc, data, x, y, w, h) {
  data = data && !data.startsWith('data:') ? IMGC[data] : data; if (!data) return null;
  try { const p = doc.getImageProperties(data), s = Math.min(w / p.width, h / p.height), iw = p.width * s, ih = p.height * s; doc.addImage(data, /png/i.test(data.slice(0, 20)) ? 'PNG' : 'JPEG', x + (w - iw) / 2, y + (h - ih) / 2, iw, ih, undefined, 'FAST'); return [x + (w - iw) / 2, y + (h - ih) / 2, iw, ih]; } catch (e) { return null; }
}
function dimLine(doc, x1, y1, x2, y2) {
  doc.setDrawColor(...C.acc); doc.setFillColor(...C.acc); doc.setLineWidth(0.25); doc.line(x1, y1, x2, y2);
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, a = 1.6, b = 0.8;
  doc.triangle(x2, y2, x2 - ux * a - uy * b, y2 - uy * a + ux * b, x2 - ux * a + uy * b, y2 - uy * a - ux * b, 'F');
  doc.triangle(x1, y1, x1 + ux * a - uy * b, y1 + uy * a + ux * b, x1 + ux * a + uy * b, y1 + uy * a - ux * b, 'F');
}
async function buildPDF(t) {
  await preload(t);
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const P = PR(t.product), I = t.info, sz = t.sizes, U = t.unit, cu = T(t.cost.cur), c = calc(t);
  const M = 12, W = 210, CW = 186, TOP = 34, BOT = 281;
  let y = TOP;
  const font = (st, s, col = C.ink) => { doc.setFont('helvetica', st); doc.setFontSize(s); doc.setTextColor(...col); };
  const need = h => { if (y + h > BOT) { doc.addPage(); y = TOP; } };
  const h3 = (txt, sub, room = 24) => { need(room); doc.setFillColor(...C.acc); doc.rect(M, y - 2.7, 2.5, 2.5, 'F'); font('bold', 11, C.navy); doc.text(T(txt), M + 4.5, y); if (sub) { const w = doc.getTextWidth(T(txt)); font('normal', 8, C.grey); doc.text(T(sub), M + 7 + w, y); } y += 3.5; };
  const tbl = o => { doc.autoTable({ startY: y, margin: { left: M, right: M, top: TOP, bottom: 297 - BOT }, theme: 'grid', rowPageBreak: 'avoid', styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.5, lineColor: C.line, lineWidth: 0.2, textColor: C.ink, valign: 'middle', overflow: 'linebreak' }, headStyles: { fillColor: C.tint, textColor: C.navy, fontStyle: 'bold', fontSize: 7.8 }, ...o }); y = doc.lastAutoTable.finalY + 7; };
  const kv = rows => tbl({ body: rows.map(r => r.length === 2 ? [T(r[0][0]), T(r[0][1]), T(r[1][0]), T(r[1][1])] : [T(r[0][0]), { content: T(r[0][1]), colSpan: 3 }]), columnStyles: { 0: { fontStyle: 'bold', fillColor: C.soft, textColor: C.grey, cellWidth: 31 }, 2: { fontStyle: 'bold', fillColor: C.soft, textColor: C.grey, cellWidth: 31 } } });
  const pairs = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(a.slice(i, i + 2)); if (o.length && o.at(-1).length === 1) o.at(-1).push(['', '']); return o; };
  const mv = v => fmtM(v, U, t.frac);
  const second = v => { const n = parseM(v); if (!isFinite(n) || U === 'mm') return ''; return U === 'inch' ? String(r1(n * 2.54)) : fmtM(r8(n / 2.54), 'inch', true); };
  const secU = U === 'inch' ? 'cm' : 'inch';

  async function sketch(view, x, yy, w, h, o) {
    doc.setDrawColor(...C.line); doc.setLineWidth(0.25); doc.roundedRect(x, yy, w, h, 1.5, 1.5, 'S');
    font('bold', 7, C.grey); doc.text(T(views(t.product)[view === 'f' ? 0 : 1] + (o.lbl || '')), x + 2.5, yy + 4.2);
    const ix = x + 2, iy = yy + 6, iw = w - 4, ih = h - 8, own = img(t.img[view]);
    if (own) { fitImg(doc, own, ix, iy, iw, ih); return; }
    const vb = o.dims ? VB : VBD, sc = Math.min(iw / vb[2], ih / vb[3]), dw = vb[2] * sc, dh = vb[3] * sc, dx = ix + (iw - dw) / 2, dy = iy + (ih - dh) / 2;
    const host = $('#svgh'); host.innerHTML = sketchSVG(t, view, { ...o, pdf: 1 });
    const el = host.firstElementChild;
    if (doc.svg) await doc.svg(el, { x: dx, y: dy, width: dw, height: dh }); else await window.svg2pdf.svg2pdf(el, doc, { x: dx, y: dy, width: dw, height: dh });
    host.innerHTML = '';
    if (o.art) for (const a of artBoxes(t, view)) if (img(a.b.img)) fitImg(doc, a.b.img, dx + (a.x - vb[0]) * sc, dy + (a.y - vb[1]) * sc, a.w * sc, a.h * sc);
  }

  const page = () => { if (y > TOP + 1) { doc.addPage(); y = TOP; } };
  const tq = totQ(t), sumQ = c.qty;
  const swatchRow = items => {
    let sx = M;
    for (const [hx, l, n, pm] of items) {
      const lab = T(`${l}: ${n || '-'}`); font('bold', 7.5); const w1 = doc.getTextWidth(lab); font('normal', 6.8); const w2 = doc.getTextWidth(T(pm || ''));
      const w = 8 + Math.max(w1, w2) + 6; if (sx + w > M + CW) { sx = M; y += 10; }
      doc.setFillColor(...rgb(hx)); doc.setDrawColor(...C.line); doc.roundedRect(sx, y, 6, 6, 1, 1, 'FD');
      font('bold', 7.5); doc.text(lab, sx + 8, y + 2.6); if (pm) { font('normal', 6.8, C.grey); doc.text(T(pm), sx + 8, y + 5.6); }
      sx += w;
    }
    y += 12;
  };
  const bw = (CW - 5) / 2, bh = bw * VBD[3] / VBD[2] * 0.95 + 8;

  /* 1. FLAT SKETCH (with overview + specs) */
  h3('Overview');
  kv([...pairs([['Product', P.name], ['Style name', I.style], ['Style / article no', I.styleNo], ['Client / brand', I.client], ['Season / event', I.season], ['PO / order ref', I.po], ['Total order quantity', tq ? tq.toLocaleString('en-IN') + ' pcs' : ''], ['Status', I.status], ['Issue date', fmtD(I.date)], ['Delivery date', fmtD(I.delivery)], ['Prepared by', I.prepared], ['Merchandiser', I.merch], ['Factory / vendor', I.vendor], ['Revision', I.rev]]), ...(I.desc ? [[['Description', I.desc]]] : [])]);
  h3('Flat sketch', t.details.some(d => d.pv) ? 'D = design detail (see construction page)' : '', bh + 22);
  await sketch('f', M, y, bw, bh, { pins: 1 }); await sketch('b', M + bw + 5, y, bw, bh, { pins: 1 });
  y += bh + 4;
  swatchRow([[t.col.body, 'Main', t.col.bodyName, t.col.bodyPms], [t.col.acc, 'Trim', t.col.accName, t.col.accPms]]);
  const specs = [...P.fields.map(f => [f.l, t.spec[f.k]]), ...t.xspec.filter(x => x.l || x.v).map(x => [x.l, x.v])].filter(r => r[1]);
  if (specs.length) { h3('Product specifications'); kv(pairs(specs)); }

  /* 2. BILL OF MATERIALS */
  if (t.bom.length) {
    page(); h3('Bill of materials', 'per piece');
    const hasImg = t.bom.some(b => img(b.img));
    tbl({ head: [['#', ...(hasImg ? ['Image'] : []), 'Item', 'Description', 'Colour', 'Supplier', 'Qty / pc', 'Unit']],
      body: t.bom.map((b, i) => [i + 1, ...(hasImg ? [''] : []), T(b.item), T(b.desc), T(b.color), T(b.supplier), T(b.qty), T(b.unit)]),
      columnStyles: { 0: { cellWidth: 7, halign: 'center' }, ...(hasImg ? { 1: { cellWidth: 26 } } : {}), [hasImg ? 2 : 1]: { fontStyle: 'bold' }, [hasImg ? 6 : 5]: { halign: 'center' }, [hasImg ? 7 : 6]: { halign: 'center' } },
      didParseCell: d => { if (hasImg && d.section === 'body' && img(t.bom[d.row.index]?.img)) d.cell.styles.minCellHeight = 20; },
      didDrawCell: d => { if (hasImg && d.section === 'body' && d.column.index === 1) { const im = img(t.bom[d.row.index]?.img); if (im) fitImg(doc, im, d.cell.x + 1, d.cell.y + 1, d.cell.width - 2, d.cell.height - 2); } } });
  }

  /* 3. COLOURWAYS: one page each */
  const cws = t.qty.filter(q => q.name || q.hex);
  for (const [i, q] of cws.entries()) {
    page();
    const qn = sz.reduce((a2, s2) => a2 + num(q.q?.[s2]), 0);
    h3(`Colourway ${i + 1} of ${cws.length}: ${q.name || 'Unnamed'}`, qn ? `${qn.toLocaleString('en-IN')} pcs` : '');
    const ch = bh * 0.92;
    await sketch('f', M, y, bw, ch, { col: { body: q.hex, acc: q.trim }, art: 1 }); await sketch('b', M + bw + 5, y, bw, ch, { col: { body: q.hex, acc: q.trim }, art: 1 });
    y += ch + 6;
    h3('Colour list');
    const rows = [['Body', q.hex, q.name, q.pms], ['Trim / rib', q.trim, q.trimName, q.trimPms], ...(q.parts || []).filter(p2 => p2.part || p2.name).map(p2 => [p2.part, p2.hex, p2.name, p2.pms]), ...t.brand.flatMap((b, j) => b.cols.map(cc => [`Artwork ${j + 1} (${b.place === 'Other' ? b.other : b.place})`, cc.hex, cc.name, '']))];
    tbl({ head: [['Part', 'Colour', 'Colour name', 'Pantone / code']], body: rows.map(r => [T(r[0]), '', T(r[2]), T(r[3])]), columnStyles: { 0: { fontStyle: 'bold', cellWidth: 52 }, 1: { cellWidth: 20 } }, styles: { minCellHeight: 7 },
      didDrawCell: d => { if (d.section === 'body' && d.column.index === 1) { doc.setFillColor(...rgb(rows[d.row.index][1])); doc.setDrawColor(...C.line); doc.roundedRect(d.cell.x + 2, d.cell.y + 1.2, d.cell.width - 4, d.cell.height - 2.4, .8, .8, 'FD'); } } });
  }

  /* 4. ARTWORK PLACEMENT & DETAILS */
  if (t.brand.length) {
    page();
    h3('Artwork placement', `artwork drawn to scale · sizes in ${U === 'inch' ? 'inches' : U}`, bh + 22);
    await sketch('f', M, y, bw, bh, { art: 1, artDims: 1 }); await sketch('b', M + bw + 5, y, bw, bh, { art: 1, artDims: 1 });
    y += bh + 8;
    h3('Artwork details', '', 74);
    for (const [i, b] of t.brand.entries()) {
      const X = M + 78, VW = CW - 80, LW = 31;
      const rows = [['Placement', b.place === 'Other' ? b.other : b.place], ['Method', b.method], ['Artwork size', (b.w || b.h) ? `${mv(b.w) || '-'} x ${mv(b.h) || '-'}${uSym(U)} (W x H)${t.dual && second(b.w) ? `  ·  ${second(b.w)} x ${second(b.h)} ${secU}` : ''}` : ''], ['Position', b.pos], ['No. of colours', b.colors], ['Ink / thread refs', b.pms]].filter(r => r[1]);
      font('normal', 8.3);
      const lines = rows.map(r => doc.splitTextToSize(T(r[1]), VW - LW));
      let hh = 12 + lines.reduce((s2, l) => s2 + l.length * 3.6 + 1.6, 0) + (b.cols.length ? 4 + Math.ceil(b.cols.length / 2) * 6 : 0);
      hh = Math.max(hh, 62);
      need(hh + 4);
      doc.setDrawColor(...C.line); doc.setLineWidth(0.25); doc.roundedRect(M, y, CW, hh, 2, 2, 'S');
      doc.setFillColor(...C.navy); doc.circle(M + 6, y + 6.5, 3.2, 'F'); font('bold', 8.5, [255, 255, 255]); doc.text(String(i + 1), M + 6, y + 7.6, { align: 'center' });
      font('bold', 10, C.navy); doc.text(T(`${b.place === 'Other' ? b.other || 'Artwork' : b.place}${b.method ? ' - ' + b.method : ''}`), M + 11.5, y + 7.8);
      const ax = M + 6, ay = y + 14, aw = 58, ah = hh - 26;
      doc.setFillColor(...C.soft); doc.roundedRect(ax - 2, ay - 2, aw + 12, ah + 12, 1.5, 1.5, 'F');
      const im = img(b.img);
      let r = null;
      if (im) r = fitImg(doc, im, ax, ay, aw, ah);
      else { doc.setDrawColor(...C.grey); doc.setLineDashPattern([1.2, 1], 0); doc.rect(ax, ay, aw, ah); doc.setLineDashPattern([], 0); font('normal', 8, C.grey); doc.text('Artwork to be supplied', ax + aw / 2, ay + ah / 2, { align: 'center' }); r = [ax, ay, aw, ah]; }
      if (r) {
        const [rx, ry, rw, rh] = r;
        if (b.w) { dimLine(doc, rx, ry + rh + 3.5, rx + rw, ry + rh + 3.5); font('bold', 7.5, C.acc); doc.setFillColor(...C.soft); const lb = T(mv(b.w) + uSym(U)); const lw = doc.getTextWidth(lb) + 2; doc.rect(rx + rw / 2 - lw / 2, ry + rh + 1.6, lw, 3.8, 'F'); doc.text(lb, rx + rw / 2, ry + rh + 4.5, { align: 'center' }); }
        if (b.h) { dimLine(doc, rx + rw + 3.5, ry, rx + rw + 3.5, ry + rh); font('bold', 7.5, C.acc); doc.text(T(mv(b.h) + uSym(U)), rx + rw + 5, ry + rh / 2 + 1); }
      }
      let ty = y + 14;
      rows.forEach((rw2, k) => { font('bold', 7.3, C.grey); doc.text(T(rw2[0]), X, ty); font('normal', 8.3); doc.text(lines[k], X + LW, ty); ty += lines[k].length * 3.6 + 1.6; });
      if (b.cols.length) {
        font('bold', 7.3, C.grey); doc.text('Artwork colours', X, ty + 1); const cx = X + LW, cy = ty - 2.2;
        b.cols.forEach((cc, k) => { const col = k % 2, rr = Math.floor(k / 2); const px = cx + col * ((VW - LW) / 2), py = cy + rr * 6; doc.setFillColor(...rgb(cc.hex)); doc.setDrawColor(...C.line); doc.roundedRect(px, py, 4.5, 4.5, .8, .8, 'FD'); font('normal', 8); doc.text(doc.splitTextToSize(T(cc.name || cc.hex), (VW - LW) / 2 - 7)[0] || '', px + 6, py + 3.4); });
      }
      y += hh + 5;
    }
  }

  /* 5. CONSTRUCTION DETAILS (+ design details, labels & packaging) */
  const cons = String(t.cons || '').split('\n').map(s2 => s2.trim()).filter(Boolean);
  const pk = t.pack, pkr = [['Main / brand label', pk.main], ['Size label', pk.size], ['Care label', pk.care], ['Hang tag', pk.tag], ['Individual packing', pk.poly], ['Outer carton', pk.carton], ['Pieces per carton', pk.per]].filter(r => r[1]);
  if (cons.length || t.details.length || pkr.length || pk.note) {
    page();
    if (cons.length) { h3('Construction details'); tbl({ body: cons.map((s2, i) => [i + 1, T(s2)]), columnStyles: { 0: { cellWidth: 7, halign: 'center', textColor: C.grey } } }); }
    if (t.details.length) {
      const cw = (CW - 5) / 2, LW = 25, VW = cw - 8 - LW, IH = 52;
      const rowsOf = d => [['Specification', d.spec], ['Location', d.loc], ['Colour', d.colName || (d.hex && d.hex !== '#ffffff' ? d.hex : '')], ['How it looks', d.notes]].filter(r => r[1]);
      const hOf = d => { font('normal', 8); return 12 + (img(d.img) ? IH + 4 : 0) + rowsOf(d).reduce((a2, r) => a2 + doc.splitTextToSize(T(r[1]), VW).length * 3.5 + 1.8, 0) + 3; };
      h3('Design details', 'close-ups and specifications', 90);
      for (let i = 0; i < t.details.length; i += 2) {
        const pair = t.details.slice(i, i + 2), rh = Math.max(...pair.map(hOf));
        need(rh + 2);
        pair.forEach((d, j) => {
          const x = M + j * (cw + 5), k = i + j; let yy = y;
          doc.setDrawColor(...C.line); doc.setLineWidth(0.25); doc.roundedRect(x, yy, cw, rh, 2, 2, 'S');
          doc.setFillColor(...C.acc); doc.roundedRect(x + 3, yy + 3, 9, 5, 2.5, 2.5, 'F'); font('bold', 7.5, [255, 255, 255]); doc.text(`D${k + 1}`, x + 7.5, yy + 6.6, { align: 'center' });
          font('bold', 9.5, C.navy); doc.text(doc.splitTextToSize(T(d.cat + (d.title ? ' - ' + d.title : '')), cw - 18)[0], x + 14, yy + 6.8);
          yy += 11;
          if (img(d.img)) { doc.setFillColor(...C.soft); doc.rect(x + 3, yy, cw - 6, IH, 'F'); fitImg(doc, d.img, x + 4, yy + 1, cw - 8, IH - 2); yy += IH + 4; }
          rowsOf(d).forEach(([a2, b2]) => {
            font('bold', 7, C.grey); doc.text(a2, x + 4, yy + 2.6);
            let tx = x + 4 + LW;
            if (a2 === 'Colour') { doc.setFillColor(...rgb(d.hex)); doc.setDrawColor(...C.line); doc.rect(tx, yy, 3.4, 3.4, 'FD'); tx += 5; }
            font('normal', 8); const ln = doc.splitTextToSize(T(b2), VW - (a2 === 'Colour' ? 5 : 0)); doc.text(ln, tx, yy + 2.6); yy += ln.length * 3.5 + 1.8;
          });
        });
        y += rh + 5;
      }
      y += 2;
    }
    if (pkr.length || pk.note) { h3('Labels & packaging'); kv([...pairs(pkr), ...(pk.note ? [[['Packing notes', pk.note]]] : [])]); }
  }

  /* 6. SIZE BREAKUP & SIZE CHART */
  page();
  h3('Size breakup', `total order ${tq ? tq.toLocaleString('en-IN') + ' pcs' : '-'}${tq && sumQ !== tq ? ` · breakup adds up to ${sumQ.toLocaleString('en-IN')}` : ''}`);
  tbl({ head: [['Colourway', ...sz, 'Total']], body: [...t.qty.map(q => [T(q.name), ...sz.map(s2 => T(q.q?.[s2] || '')), sz.reduce((a2, s2) => a2 + num(q.q?.[s2]), 0).toLocaleString('en-IN')]), ['Total', ...sz.map(s2 => t.qty.reduce((a2, q) => a2 + num(q.q?.[s2]), 0).toLocaleString('en-IN')), sumQ.toLocaleString('en-IN')]],
    styles: { halign: 'center' }, columnStyles: { 0: { halign: 'left', cellPadding: { left: 7, top: 1.5, bottom: 1.5, right: 1.5 }, cellWidth: 42 } },
    didParseCell: d => { if (d.section === 'body' && d.row.index === t.qty.length) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fillColor = C.tint; } },
    didDrawCell: d => { if (d.section === 'body' && d.column.index === 0 && d.row.index < t.qty.length) { doc.setFillColor(...rgb(t.qty[d.row.index].hex)); doc.setDrawColor(...C.line); doc.rect(d.cell.x + 1.8, d.cell.y + d.cell.height / 2 - 1.6, 3.2, 3.2, 'FD'); } } });
  const dm = dimsOf(t), Lm = Object.fromEntries(dm.map(d => [d.name, d.L]));
  if (t.meas.length) {
    const hasB = dm.some(d => d.view === 'b'), dh2 = (hasB ? bw : CW * 0.62) * VB[3] / VB[2] + 4;
    h3('Points of measure', `highlighted at base size ${sz.length > 1 ? t.base : ''} · all values in ${U === 'inch' ? 'inches' : U}`, dh2 + 14);
    if (hasB) { await sketch('f', M, y, bw, dh2, { dims: 1 }); await sketch('b', M + bw + 5, y, bw, dh2, { dims: 1 }); }
    else { const w = CW * 0.62; await sketch('f', M + (CW - w) / 2, y, w, dh2, { dims: 1 }); }
    y += dh2 + 6;
    h3('Size chart', `${U === 'inch' ? 'inches' : U}${t.dual ? ` (${secU} below each value)` : ''} · tolerance ±`);
    const bi = sz.indexOf(t.base);
    tbl({
      head: [['Ref', 'Point of measure', 'Tol ±', ...sz]],
      body: t.meas.map(m => [Lm[m.n] || '', T(m.n), mv(m.t), ...sz.map(s2 => { const v = m.v?.[s2]; return t.dual && second(v) ? `${mv(v)}\n${second(v)}` : mv(v); })]),
      styles: { fontSize: 8.5, halign: 'center', cellPadding: 1.8 },
      columnStyles: { 0: { cellWidth: 10, fontStyle: 'bold', textColor: C.acc }, 1: { halign: 'left', cellWidth: Math.max(56, 120 - sz.length * 8) } },
      didParseCell: d => { if (sz.length > 1 && d.column.index === bi + 3) { d.cell.styles.fillColor = d.section === 'head' ? [255, 214, 190] : C.base; d.cell.styles.fontStyle = 'bold'; } }
    });
  }
  for (const ci of t.chartImgs.filter(x => img(x.img))) {
    const data = IMGC[ci.img] || ci.img; let ar = 0.7;
    try { const pp = doc.getImageProperties(data); ar = pp.height / pp.width; } catch (e) { }
    const ih = Math.min(CW * ar, 170);
    need(ih + 14); if (ci.cap) { h3(ci.cap, '', ih + 14); }
    fitImg(doc, ci.img, M, y, CW, ih); y += ih + 6;
  }

  /* approval */
  if (t.notes) { h3('Notes & special instructions'); tbl({ body: [[T(t.notes)]] }); }
  const rv = t.revs.filter(r => r.r || r.desc);
  if (rv.length) { h3('Revision history'); tbl({ head: [['Rev', 'Date', 'Change']], body: rv.map(r => [T(r.r), fmtD(r.date), T(r.desc)]), columnStyles: { 0: { cellWidth: 16 }, 1: { cellWidth: 30 } } }); }
  h3('Approval', '', 34);
  const gw = (CW - 8) / 3;
  [['Prepared by', t.appr.prep], ['Checked by', t.appr.check], ['Client approval', t.appr.client]].forEach(([a2, b2], i) => {
    const x = M + i * (gw + 4); doc.setDrawColor(...C.line); doc.setLineWidth(0.25); doc.roundedRect(x, y, gw, 24, 1.5, 1.5, 'S');
    font('bold', 8, C.navy); doc.text(a2, x + 3, y + 5); doc.setDrawColor(170, 170, 178); doc.line(x + 3, y + 17.5, x + gw - 3, y + 17.5);
    font('normal', 7.3, C.grey); doc.text(T(`${b2 || 'Name'}  ·  Signature & date`), x + 3, y + 21.5);
  });

  /* header + footer on every page */
  const n = doc.getNumberOfPages(), logo = logoData();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    if (logo) fitImg(doc, logo, M, 6.5, 22, 21);
    const tx = logo ? M + 27 : M;
    font('bold', 17, C.navy); doc.text('TECH PACK', tx, 14.5);
    font('bold', 9.5); doc.text(T([P.name, I.style].filter(Boolean).join('  ·  ')), tx, 20);
    font('normal', 8, C.grey); doc.text(T([I.client, I.season].filter(Boolean).join('  ·  ')), tx, 24.5);
    const bx = W - M - 62, rows = [['Tech pack no', I.tpNo], ['Style no', I.styleNo || '-'], ['Rev · Date', `${I.rev} · ${fmtD(I.date)}`], ['Status', I.status]];
    rows.forEach(([a, b], k) => { const ry = 6.5 + k * 5.2; doc.setDrawColor(...C.line); doc.setLineWidth(0.2); doc.setFillColor(...C.tint); doc.rect(bx, ry, 22, 5.2, 'FD'); doc.rect(bx + 22, ry, 40, 5.2, 'S'); font('bold', 6.8, C.navy); doc.text(a, bx + 1.5, ry + 3.6); font('normal', 7.3); doc.text(T(b), bx + 23.5, ry + 3.6); });
    doc.setDrawColor(...C.navy); doc.setLineWidth(0.6); doc.line(M, 29.5, W - M, 29.5);
    doc.setDrawColor(...C.line); doc.setLineWidth(0.2); doc.line(M, 287, W - M, 287);
    font('normal', 7, C.grey);
    doc.text(T([settings.company, settings.tagline, settings.phone, settings.email, settings.web].filter(Boolean).join('  ·  ')), M, 291.5);
    doc.text(`Page ${i} of ${n}`, W - M, 291.5, { align: 'right' });
  }
  doc.setProperties({ title: fileName(t).replace(/\.pdf$/, ''), subject: 'Tech pack', author: settings.company, creator: 'Tech pack studio' });
  return doc;
}
const fileName = t => [t.info.tpNo, t.info.style || PR(t.product).name, t.info.rev].filter(Boolean).join(' ').replace(/[^\w\s.-]+/g, '').replace(/\s+/g, ' ').trim() + '.pdf';

/* ===== preview: the real PDF, drawn with pdf.js ===== */
let gen = 0, tries = 0;
async function renderPreview() {
  const g = ++gen, box = $('#pages');
  if (!libsOK() || !window.pdfjsLib) { if (tries++ < 80) setTimeout(() => g === gen && renderPreview(), 400); else box.innerHTML = '<p class="note">The PDF engine could not load. Check your connection and reload.</p>'; return; }
  $('#pvs').textContent = 'Updating…';
  try {
    const doc = await buildPDF(cur); if (g !== gen) return;
    const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    const pdf = await lib.getDocument({ data: doc.output('arraybuffer'), isEvalSupported: false }).promise; if (g !== gen) return;
    const w = Math.min(820, (box.clientWidth || 600)), dpr = Math.min(2, devicePixelRatio || 1), frag = document.createDocumentFragment();
    for (let i = 1; i <= pdf.numPages; i++) {
      const pg = await pdf.getPage(i), v1 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: w / v1.width * dpr });
      const cv = document.createElement('canvas'); cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height); cv.style.width = w + 'px'; cv.style.height = (vp.height / dpr) + 'px'; cv.className = 'sc';
      await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      if (g !== gen) return; frag.appendChild(cv);
    }
    box.replaceChildren(frag); $('#pvs').textContent = `${pdf.numPages} pages · A4`; pdf.destroy();
  } catch (e) { console.error(e); if (g === gen) { $('#pvs').textContent = ''; box.innerHTML = `<p class="note">Preview error: ${esc(e?.message || e)}</p>`; } }
}

let busy = false;
async function exportPDF() {
  if (busy) return;
  if (!libsOK()) return toast('PDF engine is still loading. Try again in a moment.');
  busy = true; modal('Creating your PDF', '<p>Building a sharp vector PDF…</p><div class="bar"><i style="width:60%"></i></div>', []);
  try { const doc = await buildPDF(cur); closeModal(); downloadBlob(doc.output('blob'), fileName(cur)); toast('PDF downloaded'); logAct('pdf', cur, 'Downloaded PDF'); }
  catch (e) { closeModal(); modal('Could not create the PDF', `<p>${esc(e?.message || String(e))}</p>`, [['OK', 'pri']]); }
  finally { busy = false; }
}

/* ===== dialogs / toast ===== */
function modal(title, body, acts, wide) {
  const d = $('#dlg'); d.className = 'dlg' + (wide ? ' wide' : '');
  d.innerHTML = `<h3>${title}</h3>${body}${acts.length ? `<div class="acts">${acts.map(([l, c], i) => `<button type="button" class="btn ${c || ''}" data-m="${i}">${l}</button>`).join('')}</div>` : ''}`;
  $('#ovl').hidden = false;
  modal.res?.(-1);
  return new Promise(res => { modal.res = res; d.onclick = e => { const b = e.target.closest('[data-m]'); if (b) { const r = modal.res; modal.res = null; closeModal(); r?.(+b.dataset.m); } }; });
}
function closeModal() { $('#ovl').hidden = true; $('#dlg').onclick = null; const r = modal.res; modal.res = null; r?.(-1); }
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }

function openPicker() {
  modal('New tech pack', `<p>Choose the product type.</p><div class="pick">${PRODUCTS.map(p => `<button type="button" class="pc" data-pick="${p.id}">${miniSk(p.id)}${esc(p.name)}<span class="note" style="font-weight:500">${esc(p.cat)}</span></button>`).join('')}</div>`, [['Cancel']], true);
  const d = $('#dlg'), prev = d.onclick;
  d.onclick = e => { const b = e.target.closest('[data-pick]'); if (!b) return prev?.(e); closeModal(); startNew(b.dataset.pick); };
}
function startNew(pid) { flush(); flushEdits(); setTimeout(() => logAct('create', cur, 'New ' + PR(pid).name), 1500); cur = Object.assign(newTP(pid), owner()); cur.info.prepared = prof?.name || ''; undo = []; last = JSON.stringify(cur); renderAll(); save(); window.scrollTo(0, 0); toast(PR(pid).name + ' tech pack created'); }
function flush() { if (dirty) writeCur(); }

function openLib() {
  flush();
  const draw = libDraw = (q = $('#libq')?.value || '') => { if (!$('#libl')) { libDraw = null; return; }
    const who = $('#libw')?.value || '';
    const l = list().filter(t => (!q || JSON.stringify([t.info, PR(t.product).name, t.ownerName]).toLowerCase().includes(q.toLowerCase())) && (!who || (who === '-' ? !t.ownerUid : t.ownerUid === who)));
    const people = Object.values(team).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    const ownSel = t => isAdmin() ? `<select class="mini" data-own="${t.id}" aria-label="Owner">${t.ownerUid && !team[t.ownerUid] ? `<option value="${esc(t.ownerUid)}" selected>${esc(t.ownerName || 'Unknown')}</option>` : ''}${t.ownerUid ? '' : '<option value="" selected>Unassigned</option>'}${people.map(p => `<option value="${esc(p.uid)}"${p.uid === t.ownerUid ? ' selected' : ''}>${esc(p.name || p.email)}</option>`).join('')}</select>` : '';
    $('#libl').innerHTML = l.map(t => `<div class="li${t.id === cur.id ? ' cur' : ''}">${miniSk(t.product)}<div class="t"><b>${esc(t.info.style || 'Untitled')} · ${esc(PR(t.product).name)}</b><span>${esc(t.info.tpNo)}${t.info.client ? ' · ' + esc(t.info.client) : ''} · ${esc(t.info.status)} · edited ${new Date(t.updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}${t.updatedBy ? ' by ' + esc(t.updatedBy.split('@')[0]) : ''}</span>${isAdmin() ? `<span class="own">Owner: <b>${esc(t.ownerName || 'Unassigned')}</b></span>` : ''}</div>
      ${ownSel(t)}<button type="button" class="btn sm" data-open="${t.id}">Open</button><button type="button" class="btn sm ghost" data-dup="${t.id}">Copy</button><button type="button" class="x" data-del="${t.id}" aria-label="Delete">×</button></div>`).join('') || '<p class="note">No saved tech packs yet.</p>';
  };
  const people = Object.values(team).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  modal(isAdmin() ? 'All tech packs' : 'My tech packs', `<div class="row" style="margin-bottom:12px"><input id="libq" placeholder="Search by style, client, number${isAdmin() ? ', employee' : ''}…" style="flex:1">${isAdmin() ? `<select id="libw" class="mini" style="min-height:44px" aria-label="Employee"><option value="">All employees</option>${people.map(p => `<option value="${esc(p.uid)}">${esc(p.name || p.email)}</option>`).join('')}<option value="-">Unassigned</option></select>` : ''}<button type="button" class="btn sm" data-exp>Backup (JSON)</button><label class="btn sm file">Restore<input type="file" accept=".json,application/json" id="imp"></label></div><div class="lib" id="libl"></div>`, [['Close']], true);
  draw('');
  $('#libq').oninput = e => draw(e.target.value);
  if ($('#libw')) $('#libw').onchange = () => draw();
  $('#libl').onchange = e => { const sel = e.target.closest('[data-own]'); if (!sel) return; const p = team[sel.value], t = packs[sel.dataset.own]; if (!p || !t) return;
    const o = { ownerUid: p.uid, ownerName: p.name || p.email, ownerEmail: p.email }; Object.assign(t, o); if (cur.id === t.id) Object.assign(cur, o);
    COL().doc(t.id).set(o, { merge: true }).then(() => { toast(`Assigned to ${o.ownerName}`); logAct('assign', t, 'Assigned to ' + o.ownerName); }, x => toast('Could not reassign: ' + x.message)); draw(); };
  $('#imp').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); const arr = Array.isArray(d.packs) ? d.packs : Object.values(d.packs || {}); let n = 0; arr.forEach(t => { if (t?.id && t.product) { packs[t.id] = fix(t); if (!isAdmin() || !t.ownerUid) Object.assign(packs[t.id], owner()); packs[t.id].updated = Date.now(); packs[t.id].updatedBy = me?.email || ''; COL().doc(t.id).set(clean(packs[t.id])).catch(x => toast('Restore failed: ' + x.message)); n++; } }); lsSave(); draw(''); toast(`${n} tech pack${n === 1 ? '' : 's'} restored`); logAct('restore', null, `Restored ${n} tech pack(s) from backup`); } catch (x) { toast('That file is not a tech pack backup'); } };
  $('#dlg').onclick = async e => {
    if (e.target.closest('[data-m]')) { closeModal(); return; }
    const o = e.target.closest('[data-open]'), dp = e.target.closest('[data-dup]'), dl = e.target.closest('[data-del]'), ex = e.target.closest('[data-exp]');
    if (o) { flushEdits(); cur = fix(JSON.parse(JSON.stringify(packs[o.dataset.open]))); logAct('open', cur, cur.ownerUid !== me.uid ? 'Owner: ' + (cur.ownerName || '') : ''); undo = []; last = JSON.stringify(cur); closeModal(); renderAll(); window.scrollTo(0, 0); }
    if (dp) { duplicate(packs[dp.dataset.dup]); closeModal(); }
    if (dl) {
      const t = packs[dl.dataset.del];
      if (dl.dataset.sure) { logAct('delete', t, 'Deleted tech pack'); delPack(t.id); if (t.id === cur.id) { const l = list(); cur = l.length ? fix(JSON.parse(JSON.stringify(l[0]))) : newTP('tee'); renderAll(); } draw($('#libq').value); toast('Deleted'); }
      else { dl.dataset.sure = 1; dl.textContent = 'Delete?'; Object.assign(dl.style, { width: 'auto', fontSize: '13px', padding: '0 8px', color: '#b42318' }); }
    }
    if (ex) { downloadBlob(new Blob([JSON.stringify({ packs: list(), settings }, null, 1)], { type: 'application/json' }), 'excoso-tech-packs-backup.json'); toast('Backup saved'); }
  };
}
function duplicate(src) {
  flush();
  const t = JSON.parse(JSON.stringify(src)); t.id = uid(); t.created = t.updated = Date.now(); delete t.sample;
  t.info.tpNo = nextNo(); t.info.style = (t.info.style || 'Untitled') + ' (copy)'; t.info.date = today(); Object.assign(t, owner());
  cur = fix(t); undo = []; last = JSON.stringify(cur); renderAll(); save(); window.scrollTo(0, 0); toast('Copy created'); setTimeout(() => logAct('copy', cur, 'Copied from ' + tpLabel(src)), 1500);
}
let teamDraw = null;
const ago = ts => { if (!ts) return 'never'; const m = Math.round((Date.now() - ts) / 60000); if (m < 3) return 'online now'; if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); if (h < 24) return h + ' h ago'; const d = Math.round(h / 24); return d < 30 ? d + ' days ago' : new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
const online = p => p.lastSeen && Date.now() - p.lastSeen < 180000;
const ROLES = [['executive', 'Executive'], ['admin', 'Tech pack admin'], ['removed', 'Remove access']];
let invites = {};
function openTeam() {
  const draw = teamDraw = () => {
    const el = $('#teaml'); if (!el) { teamDraw = null; return; }
    const cnt = uid => Object.values(packs).filter(t => t.ownerUid === uid).length;
    const ppl = Object.values(team).sort((a, b) => (a.role === 'removed') - (b.role === 'removed') || (a.name || '').localeCompare(b.name || ''));
    const pend = Object.values(invites).filter(v => !ppl.some(p => (p.email || '').toLowerCase() === v.email));
    el.innerHTML = ppl.map(p => `<div class="li${p.role === 'removed' ? ' off' : ''}"><div class="av">${esc((p.name || p.email || '?').trim()[0].toUpperCase())}${online(p) ? '<i class="dot"></i>' : ''}</div><div class="t"><b>${esc(p.name || '—')}${p.uid === me.uid ? ' (you)' : ''}</b><span>${esc(p.email)} · ${cnt(p.uid)} tech pack${cnt(p.uid) === 1 ? '' : 's'} · <span class="${online(p) ? 'on' : ''}">${p.role === 'removed' ? 'access removed' : ago(p.lastSeen)}</span>${p.lastPack && online(p) ? ` · working on <b>${esc(p.lastPack)}</b>` : ''}</span></div>
      <select class="mini" data-role="${esc(p.uid)}"${p.uid === me.uid ? ' disabled title="You cannot change your own role"' : ''} aria-label="Role">${ROLES.map(([v, l]) => `<option value="${v}"${(p.role || 'executive') === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
      <button type="button" class="btn sm" data-see="${esc(p.uid)}">Work</button><button type="button" class="btn sm ghost" data-act="${esc(p.uid)}">Activity</button></div>`).join('') +
      (pend.length ? `<h4 class="subh">Invited — waiting for first sign-in</h4>` + pend.map(v => `<div class="li"><div class="av inv">${esc((v.name || v.email)[0].toUpperCase())}</div><div class="t"><b>${esc(v.name || v.email)}</b><span>${esc(v.email)} · ${v.role === 'admin' ? 'Tech pack admin' : 'Executive'}</span></div><button type="button" class="btn sm dan" data-uninv="${esc(v.email)}">Cancel invite</button></div>`).join('') : '');
  };
  modal('Team', `<p><b class="hlt">Executives</b> see only their own tech packs. <b class="hlt">Tech pack admins</b> see everyone's work, add members and see all activity.</p>
    <form class="addm" id="addm"><h4 class="subh" style="margin-top:0">Add a member</h4><div class="g">
      <label class="f"><span>Name</span><input id="amName" required placeholder="e.g. Ravi Kumar"></label>
      <label class="f"><span>Email</span><input id="amEmail" type="email" required placeholder="name@excoso.in"></label>
      <label class="f"><span>Role</span><select id="amRole"><option value="executive">Executive</option><option value="admin">Tech pack admin</option></select></label>
      <label class="f"><span>Temporary password</span><input id="amPass" type="text" minlength="6" placeholder="min 6 characters" autocomplete="off"><em class="note">Leave empty if they already have an Excoso login.</em></label>
    </div><div class="row" style="margin-top:12px"><button class="btn pri sm" id="amBtn">Add member</button><span class="note" id="amMsg"></span></div></form>
    <h4 class="subh">Members</h4><div class="lib" id="teaml"></div>`, [['Close']], true);
  draw();
  ICOL().get().then(sn => { invites = {}; sn.forEach(d => invites[d.id] = { email: d.id, ...d.data() }); draw(); }).catch(() => { });
  $('#addm').onsubmit = async e => {
    e.preventDefault();
    const name = $('#amName').value.trim(), email = $('#amEmail').value.trim().toLowerCase(), role = $('#amRole').value, pw = $('#amPass').value, msg = $('#amMsg'), btn = $('#amBtn');
    if (Object.values(team).some(p => (p.email || '').toLowerCase() === email && p.role !== 'removed')) { msg.textContent = 'This person is already a member.'; return; }
    btn.disabled = true; msg.textContent = 'Adding…';
    try {
      const old = Object.values(team).find(p => (p.email || '').toLowerCase() === email);
      if (old) { await UCOL().doc(old.uid).set({ role, name }, { merge: true }); }
      else {
        await ICOL().doc(email).set({ email, name, role, by: me.email, at: Date.now() });
        invites[email] = { email, name, role };
        if (pw) {
          try {
            const sec = firebase.apps.find(a => a.name === 'adder') || firebase.initializeApp(firebaseConfig, 'adder');
            const cr = await sec.auth().createUserWithEmailAndPassword(email, pw);
            await UCOL().doc(cr.user.uid).set({ email, name, role, created: Date.now(), addedBy: me.email });
            await sec.auth().signOut();
          } catch (x) { if (!/email-already-in-use/.test(x.code || '')) throw x; }
        }
      }
      logAct('member', null, `Added ${name} (${email}) as ${role === 'admin' ? 'admin' : 'executive'}`);
      msg.innerHTML = `<b class="hlt">${esc(name)} added.</b> ${pw ? `Send them excoso.in/techpack/ with their email and the password <b>${esc(pw)}</b>.` : 'They sign in at excoso.in/techpack/ with their existing login.'}`;
      $('#amName').value = $('#amEmail').value = $('#amPass').value = ''; draw();
    } catch (x) { msg.textContent = 'Could not add: ' + (x.code === 'auth/weak-password' ? 'password must be at least 6 characters.' : x.message); }
    finally { btn.disabled = false; }
  };
  $('#teaml').onchange = e => {
    const s2 = e.target.closest('[data-role]'); if (!s2) return; const p = team[s2.dataset.role];
    UCOL().doc(s2.dataset.role).set({ role: s2.value }, { merge: true }).then(() => { toast(s2.value === 'removed' ? 'Access removed' : 'Role updated'); logAct('role', null, `${p?.name || p?.email}: ${s2.value === 'removed' ? 'access removed' : 'role set to ' + s2.value}`); }, x => toast('Could not update role: ' + x.message));
  };
  const prev = $('#dlg').onclick;
  $('#dlg').onclick = e => {
    const v = e.target.closest('[data-see]'), ac = e.target.closest('[data-act]'), un = e.target.closest('[data-uninv]');
    if (v) { closeModal(); openLib(); const w = $('#libw'); if (w) { w.value = v.dataset.see; libDraw?.(); } return; }
    if (ac) { closeModal(); openActivity(ac.dataset.act); return; }
    if (un) { ICOL().doc(un.dataset.uninv).delete().then(() => { delete invites[un.dataset.uninv]; draw(); toast('Invite cancelled'); }, x => toast(x.message)); return; }
    prev?.(e);
  };
}

/* ===== activity log (admins) ===== */
const ACTN = { login: ['Signed in', '#1f8a4c'], logout: ['Signed out', '#6c6c78'], create: ['Created', '#12304e'], open: ['Opened', '#6c6c78'], edit: ['Edited', '#2563eb'], pdf: ['Downloaded PDF', '#d9480f'], delete: ['Deleted', '#b42318'], copy: ['Copied', '#12304e'], assign: ['Reassigned', '#7a4b00'], restore: ['Restored', '#7a4b00'], member: ['Team', '#7a4b00'], role: ['Team', '#7a4b00'] };
let actRows = [];
async function openActivity(uidF = '') {
  const ppl = Object.values(team).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  modal('Team activity', `<div class="row" style="margin-bottom:12px"><select id="acW" class="mini" style="min-height:44px"><option value="">Everyone</option>${ppl.map(p => `<option value="${esc(p.uid)}"${p.uid === uidF ? ' selected' : ''}>${esc(p.name || p.email)}</option>`).join('')}</select>
    <select id="acA" class="mini" style="min-height:44px"><option value="">All actions</option>${[['login', 'Sign-ins'], ['create', 'Created'], ['edit', 'Edits'], ['pdf', 'PDF downloads'], ['open', 'Opened'], ['delete', 'Deleted'], ['team', 'Team changes']].map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
    <select id="acD" class="mini" style="min-height:44px"><option value="1">Today</option><option value="7" selected>Last 7 days</option><option value="30">Last 30 days</option><option value="0">All</option></select>
    <button type="button" class="btn sm" id="acR">Refresh</button></div>
    <div class="acsum" id="acS"></div><div id="acL" class="acl"><p class="note">Loading…</p></div>`, [['Close']], true);
  const draw = () => {
    const w = $('#acW').value, a = $('#acA').value, dd = +$('#acD').value, since = dd ? (dd === 1 ? new Date(new Date().setHours(0, 0, 0, 0)).getTime() : Date.now() - dd * 864e5) : 0;
    const rows = actRows.filter(r => (!w || r.uid === w) && (!a || (a === 'team' ? ['member', 'role', 'assign', 'restore'].includes(r.action) : r.action === a)) && r.ts >= since);
    const by = {}; rows.forEach(r => { const b2 = by[r.uid] ||= { name: r.name, n: 0, pdf: 0, edit: 0, packs: new Set() }; b2.n++; if (r.action === 'pdf') b2.pdf++; if (r.action === 'edit') b2.edit++; if (r.tpId) b2.packs.add(r.tpId); });
    $('#acS').innerHTML = (w ? [team[w]].filter(Boolean) : ppl).filter(p => p.role !== 'removed').map(p => { const b2 = by[p.uid] || { n: 0, pdf: 0, edit: 0, packs: new Set() }; return `<div><b>${esc(p.name || p.email)}</b><span class="${online(p) ? 'on' : ''}">${ago(p.lastSeen)}</span><em>${b2.packs.size} tech packs · ${b2.edit} edits · ${b2.pdf} PDFs</em></div>`; }).join('');
    let day = '';
    $('#acL').innerHTML = rows.slice(0, 400).map(r => { const d = new Date(r.ts), dk = d.toDateString(), [lab, col] = ACTN[r.action] || [r.action, '#6c6c78']; const hd = dk !== day ? `<h4 class="subh">${dk === new Date().toDateString() ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</h4>` : ''; day = dk;
      return `${hd}<div class="ar"><time>${d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</time><b>${esc(r.name)}</b><span class="tagA" style="color:${col};border-color:${col}33;background:${col}12">${esc(lab)}</span>${r.tpName ? `<a href="#${esc(r.tpId)}" data-goto="${esc(r.tpId)}">${esc(r.tpName)}</a>` : ''}<span class="note">${esc(r.detail)}</span></div>`; }).join('') || '<p class="note">No activity for this filter.</p>';
  };
  const load = async () => { try { const sn = await ACOL().orderBy('ts', 'desc').limit(1000).get(); actRows = []; sn.forEach(d => actRows.push(d.data())); actRows.sort((x, y) => (y.ts || 0) - (x.ts || 0)); draw(); } catch (x) { $('#acL').innerHTML = `<p class="note">Could not load activity: ${esc(x.message)}</p>`; } };
  ['#acW', '#acA', '#acD'].forEach(q => $(q).onchange = draw); $('#acR').onclick = load;
  const prev = $('#dlg').onclick;
  $('#dlg').onclick = e => { const g = e.target.closest('[data-goto]'); if (!g) return prev?.(e); e.preventDefault(); const t = packs[g.dataset.goto]; if (!t) return toast('That tech pack no longer exists'); closeModal(); flushEdits(); cur = fix(clean(t)); undo = []; last = JSON.stringify(cur); renderAll(); window.scrollTo(0, 0); };
  load();
}
function askName(u) {
  return new Promise(res => {
    modal('Welcome to Tech pack studio', `<p>What's your name? It shows on your tech packs and to your admin.</p><label class="f"><span>Your name</span><input id="pfName" value="${esc((u.email || '').split('@')[0])}" autocomplete="name"></label>`, [['Continue', 'pri']]).then(() => res(($('#pfName')?.value || '').trim() || u.email));
    const i = $('#pfName'); i.focus(); i.select();
    const d = $('#dlg'), prev = d.onclick; d.onclick = e => { if (e.target.closest('[data-m]')) { const v = $('#pfName').value.trim() || u.email; modal.res = null; closeModal(); res(v); } else prev?.(e); };
  });
}
async function loadProfile(u) {
  const ref = UCOL().doc(u.uid);
  const step = async (what, p) => { try { return await p; } catch (x) { throw Object.assign(new Error(`${what}: ${x.code || x.message}`), { code: x.code === 'permission-denied' ? 'denied' : x.code }); } };
  let d = await step('Reading your profile', ref.get());
  if (isOwner() && (!d.exists || d.data().role !== 'admin')) {
    await step('Setting up owner profile', ref.set({ email: u.email, name: d.exists ? d.data().name || 'Dharman' : 'Dharman', role: 'admin', created: d.exists ? d.data().created || Date.now() : Date.now() }, { merge: true }));
    d = await step('Reading your profile', ref.get());
  }
  if (!d.exists) {
    const inv = await step('Checking your invite', ICOL().doc((u.email || '').toLowerCase()).get());
    if (!inv?.exists) throw Object.assign(new Error('noaccess'), { code: 'noaccess' });
    const iv = inv.data(), name = iv.name || await askName(u);
    await step('Creating your profile', ref.set({ email: u.email, name, role: String(iv.role || '').toLowerCase().trim(), created: Date.now() })); d = await step('Reading your profile', ref.get());
  }
  prof = d.data();
  if (!['admin', 'executive'].includes(prof.role)) throw Object.assign(new Error('noaccess'), { code: 'noaccess' });
  if (prof.email !== u.email) ref.set({ email: u.email }, { merge: true }).catch(() => { });
}
function roleHead() {
  $('#who').innerHTML = `${esc(prof?.name || me?.email || '')} <span class="role${isAdmin() ? ' adm' : ''}">${isAdmin() ? 'Admin' : 'Executive'}</span>`;
  $('#who').title = me?.email || '';
  $('#bTeam').hidden = !isAdmin(); $('#bSet').hidden = !isAdmin(); $('#bAct').hidden = !isAdmin();
  $('#bLib').lastElementChild.textContent = isAdmin() ? 'All tech packs' : 'My tech packs';
}
function openSettings() {
  const s = settings, f = (k, l, o = '') => `<label class="f"><span>${l}</span><input data-s="${k}" value="${esc(s[k])}" ${o}></label>`, L = logoData();
  modal('Brand & company details', `<p>Your logo and details appear on the header and footer of every PDF page.</p>
    <div class="f" style="margin-bottom:12px"><span style="font-size:13px;font-weight:600">Logo</span><div class="up"><div class="th" style="width:110px;height:90px">${L ? `<img src="${L}" alt="">` : 'No logo'}</div><label class="btn sm file">Upload logo<input type="file" accept="image/*" id="logoIn"></label>${settings.logo ? '<button type="button" class="btn sm" id="logoRs">Use Excoso logo</button>' : ''}${settings.logo !== 'none' ? '<button type="button" class="btn sm dan" id="logoRm">No logo</button>' : ''}</div></div>
    <div class="g">${f('company', 'Brand / company name')}${f('tagline', 'Tagline')}${f('phone', 'Phone')}${f('email', 'Email')}${f('web', 'Website')}${f('prefix', 'Tech pack no prefix')}</div>
    <div class="g" style="margin-top:12px"><label class="f"><span>Default unit for new tech packs</span><select data-s="unit">${[['inch', 'Inch'], ['cm', 'Centimetre']].map(([v, l]) => `<option value="${v}"${s.unit === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>`, [['Done', 'pri']]);
  $$('[data-s]', $('#dlg')).forEach(i => i.oninput = () => { settings[i.dataset.s] = i.value; $('#coName').textContent = settings.company; saveSettings(); schedulePreview(500); });
  const reset = v => { settings.logo = v; saveSettings(); brandHead(); renderPreview(); openSettings(); };
  $('#logoIn').onchange = async e => { const fl = e.target.files[0]; if (!fl) return; try { const d = (await readImg(fl, 600, 'image/png', true)).data; toast('Uploading logo…'); reset(await toCloud(d, 'brand').catch(() => d)); } catch (x) { toast('Could not read that image'); } };
  $('#logoRs') && ($('#logoRs').onclick = () => reset(''));
  $('#logoRm') && ($('#logoRm').onclick = () => reset('none'));
}
function readImg(file, max, type, trim) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => {
      const im = new Image();
      im.onload = () => {
        let sw = im.naturalWidth || max, sh = im.naturalHeight || max;
        const c0 = document.createElement('canvas'); c0.width = sw; c0.height = sh; const g0 = c0.getContext('2d'); g0.drawImage(im, 0, 0, sw, sh);
        let bx = 0, by = 0, bw = sw, bh = sh;
        if (trim) try {
          const d = g0.getImageData(0, 0, sw, sh).data; let x0 = sw, y0 = sh, x1 = -1, y1 = -1;
          for (let y = 0; y < sh; y += 2) for (let x = 0; x < sw; x += 2) { const k = (y * sw + x) * 4; if (d[k + 3] > 16 && (d[k] < 235 || d[k + 1] < 235 || d[k + 2] < 235)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
          if (x1 > x0 && y1 > y0) { const p = Math.round(Math.max(x1 - x0, y1 - y0) * 0.02); bx = Math.max(0, x0 - p); by = Math.max(0, y0 - p); bw = Math.min(sw, x1 + p + 2) - bx; bh = Math.min(sh, y1 + p + 2) - by; }
        } catch (e) { }
        const sc = Math.min(1, max / Math.max(bw, bh)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(bw * sc)); cv.height = Math.max(1, Math.round(bh * sc));
        const g = cv.getContext('2d'); if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); }
        g.drawImage(c0, bx, by, bw, bh, 0, 0, cv.width, cv.height);
        res({ data: cv.toDataURL(type, 0.88), w: cv.width, h: cv.height });
      };
      im.onerror = rej; im.src = fr.result;
    };
    fr.onerror = rej; fr.readAsDataURL(file);
  });
}

/* ===== events ===== */
function bind() {
  const ed = $('#ed');
  ed.addEventListener('input', e => {
    const el = e.target, k = el.dataset.k;
    if (!k || el.dataset.re) return;
    noteEdit(SECN[k.split('.')[0]]);
    setP(cur, k, el.type === 'checkbox' ? el.checked : el.value);
    commit(false);
  });
  ed.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.sizes || el.dataset.re || el.dataset.up) noteEdit(SECID[el.closest('.sec')?.id]);
    if (el.dataset.sizes) {
      const sz = [...new Set(el.value.split(',').map(s => s.trim()).filter(Boolean))];
      if (!sz.length) return renderEditor();
      cur.sizes = sz; if (!sz.includes(cur.base)) cur.base = sz.includes('M') ? 'M' : sz[Math.floor(sz.length / 2)];
      cur.meas.forEach(m => m.v = Object.fromEntries(sz.map(s => [s, m.v?.[s] ?? ''])));
      cur.qty.forEach(q => q.q = Object.fromEntries(sz.map(s => [s, q.q?.[s] ?? ''])));
      return commit(true);
    }
    if (el.dataset.re) {
      const k = el.dataset.k, old = getP(cur, k);
      if (k === 'unit' && old !== el.value) {
        const cv = v => conv(v, old, el.value, cur.frac);
        cur.meas.forEach(m => { if (NOCONV.test(m.n)) return; m.t = cv(m.t); m.g = cv(m.g); for (const s in m.v) m.v[s] = cv(m.v[s]); });
        cur.brand.forEach(b => { b.w = cv(b.w); b.h = cv(b.h); b.dx = cv(b.dx); b.dy = cv(b.dy); });
      }
      if (k === 'frac') { cur.frac = !!el.value; const rf = v => { const n = parseM(v); return isFinite(n) && String(v).trim() !== '' ? stor(n, 'inch', cur.frac) : v; }; cur.meas.forEach(m => { if (NOCONV.test(m.n)) return; m.t = rf(m.t); m.g = rf(m.g); for (const s in m.v) m.v[s] = rf(m.v[s]); }); cur.brand.forEach(b => { b.w = rf(b.w); b.h = rf(b.h); b.dx = rf(b.dx); b.dy = rf(b.dy); }); return commit(true); }
      setP(cur, k, el.value);
      const m = /^details\.(\d+)\.pv$/.exec(k); if (m && el.value) { const d = cur.details[+m[1]]; if (d.px == null) { d.px = 150; d.py = 150; } }
      return commit(true);
    }
    if (el.dataset.up) upload(el);
  });
  ed.addEventListener('click', e => {
    const pin = e.target.closest('[data-pin]');
    if (pin) { const i = +pin.dataset.pin, d = cur.details[i], sv = pin.querySelector('svg'); if (d && d.pv && sv) { const pt = sv.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(sv.getScreenCTM().inverse()); d.px = Math.round(q.x); d.py = Math.round(q.y); commit(false); } return; }
    const hd = e.target.closest('.sec > h2'); if (hd) { toggleFold(hd.parentElement); return; }
    const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); const sec = document.getElementById(g.dataset.go); if (sec) { toggleFold(sec, true); sec.scrollIntoView({ behavior: 'smooth' }); } return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, i = +b.dataset.i, p = PR(cur.product), t = cur;
    if (!['pdf', 'dup'].includes(a)) noteEdit(SECID[b.closest('.sec')?.id]);
    const blankSizes = () => Object.fromEntries(t.sizes.map(s => [s, '']));
    const arr = { meas: t.meas, brand: t.brand, bom: t.bom, qty: t.qty, revs: t.revs, xspec: t.xspec, chart: t.chartImgs }[a];
    if (arr) { arr.splice(i, 1); return commit(true); }
    if (a === 'det') { t.details.splice(i, 1); return commit(true); }
    if (a === 'addD') { t.details.push(newDet(t, b.dataset.c)); commit(true); return scrollToCard(t.details.length - 1); }
    if (a === 'addDset') { const have = t.details.map(d => d.cat), add = (DSET[b.dataset.c] || []).filter(c => !have.includes(c)); add.forEach(c => t.details.push(newDet(t, c))); toast(add.length ? `${add.length} details added — add photos to each` : 'Standard details already added'); return commit(true); }
    if (a === 'rmDimg') t.details[i].img = '';
    if (a === 'bcol') { t.brand[i].cols.splice(+b.dataset.j, 1); return commit(true); }
    if (a === 'addCol') t.brand[i].cols.push({ hex: '#12304e', name: '' });
    if (a === 'addX') t.xspec.push({ l: '', v: '' });
    if (a === 'addM') t.meas.push({ n: '', t: t.unit === 'inch' ? '1/4' : '0.5', g: '0', v: blankSizes() });
    if (a === 'grade') { const bi = t.sizes.indexOf(t.base); t.meas.forEach(m => { const bv = parseM(m.v[t.base]); if (!isFinite(bv)) return; t.sizes.forEach((s, j) => { m.v[s] = NOCONV.test(m.n) ? String(r1(bv + (j - bi) * (parseM(m.g) || 0))) : stor(bv + (j - bi) * (parseM(m.g) || 0), t.unit, t.frac); }); }); toast('Sizes graded from ' + t.base); }
    if (a === 'resetM') { const pp = productParts(p, t.unit, t.frac); Object.assign(t, { sizes: pp.sizes, base: pp.base, meas: pp.meas }); t.qty.forEach(q => q.q = Object.fromEntries(t.sizes.map(s => [s, q.q?.[s] ?? '']))); }
    if (a === 'addB') { const used = t.brand.map(x => x.place), pl = Object.keys(p.place).find(k => !used.includes(k)) || 'Other'; t.brand.push(newBrand(pl, p.methods[0])); }
    if (a === 'rmArt') Object.assign(t.brand[i], { img: '', iw: 0, ih: 0 });
    if (a === 'rmSk') t.img[b.dataset.i] = '';
    if (a === 'addBom') t.bom.push({ item: '', desc: '', qty: '1', unit: 'pc', color: '', supplier: '', cost: '' });
    if (a === 'addQ') t.qty.push(newCW(t, t.sizes, { name: 'Colourway ' + (t.qty.length + 1) }));
    if (a === 'addPart') (t.qty[i].parts ||= []).push({ part: '', hex: '#cccccc', name: '', pms: '' });
    if (a === 'part') { t.qty[i].parts.splice(+b.dataset.j, 1); return commit(true); }
    if (a === 'rmBimg') t.bom[i].img = '';
    if (a === 'crop') return recrop(b.dataset.t);
    if (a === 'addR') { const n = t.revs.length; t.revs.push({ r: 'R' + n, date: today(), desc: '' }); t.info.rev = 'R' + n; }
    if (a === 'pdf') return exportPDF();
    if (a === 'dup') return duplicate(cur);
    commit(true);
  });
  $('#pbar').addEventListener('click', async e => {
    const b = e.target.closest('[data-p]'); if (!b || b.dataset.p === cur.product) return;
    const n = PR(b.dataset.p).name;
    const r = await modal(`Switch to ${esc(n)}?`, `<p>Start a new ${esc(n)} tech pack, or change this one. Changing resets specs, measurements, materials and construction to ${esc(n)} defaults; overview, colours, artwork, quantities and notes stay.</p>`, [['Cancel'], ['Change this one'], ['New ' + esc(n), 'pri']]);
    if (r === 2) startNew(b.dataset.p);
    if (r === 1) { snapUndo(); switchProduct(b.dataset.p); toast('Changed to ' + n); }
  });
  $('#bPdf').onclick = exportPDF; $('#bLib').onclick = openLib; $('#bNew').onclick = openPicker; $('#bSet').onclick = openSettings; $('#bTeam').onclick = openTeam; $('#bAct').onclick = () => openActivity(); $('#bUndo').onclick = doUndo;
  $('#ovl').addEventListener('click', e => { if (e.target.id === 'ovl' && !busy) closeModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('#menu').hidden) closeMenu(); else if (!$('#ovl').hidden && !busy) closeModal(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) { e.preventDefault(); doUndo(); }
  });
  document.addEventListener('click', e => { const b = e.target.closest('.cb'); if (b) { openMenu(b); return; } if (!e.target.closest('#menu')) closeMenu(); });
  addEventListener('scroll', e => { if (!e.target.closest?.('#menu')) closeMenu(); }, true);
  let rw = innerWidth; addEventListener('resize', () => { closeMenu(); if (Math.abs(innerWidth - rw) > 40) { rw = innerWidth; schedulePreview(300); } });
  $('#tE').onclick = () => { document.body.classList.remove('pvmode'); $('#tE').classList.add('on'); $('#tP').classList.remove('on'); };
  $('#tP').onclick = () => { document.body.classList.add('pvmode'); $('#tP').classList.add('on'); $('#tE').classList.remove('on'); renderPreview(); window.scrollTo(0, 0); };
}
function openMenu(b) {
  const m = $('#menu'), inp = b.previousElementSibling, opts = JSON.parse(b.dataset.o || '[]'), r = b.parentElement.getBoundingClientRect();
  m.innerHTML = opts.map(o => `<button type="button"${o === inp.value ? ' class="on"' : ''}>${esc(o)}</button>`).join('');
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - Math.max(r.width, 240) - 8)) + 'px'; m.style.width = Math.max(r.width, 240) + 'px';
  const below = innerHeight - r.bottom > 260; m.style.top = below ? r.bottom + 4 + 'px' : ''; m.style.bottom = below ? '' : (innerHeight - r.top + 4) + 'px';
  m.hidden = false;
  m.onclick = ev => { const x = ev.target.closest('button'); if (!x) return; inp.value = x.textContent; inp.dispatchEvent(new Event('input', { bubbles: true })); closeMenu(); inp.focus(); };
}
function closeMenu() { const m = $('#menu'); if (m && !m.hidden) { m.hidden = true; m.innerHTML = ''; } }
function scrollToCard(i) { setTimeout(() => document.querySelector(`.det[data-drop="det:${i}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); }
let target = null;
const KIND = { sk: ['Flat sketch', 1100, 'image/jpeg', false, 'sketches'], art: ['Artwork', 900, 'image/png', true, 'artwork'], det: ['Details', 800, 'image/jpeg', false, 'details'], bom: ['BOM', 600, 'image/jpeg', false, 'bom'], chart: ['Size chart', 1400, 'image/jpeg', false, 'size-charts'] };
const fileURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
async function putImg(tg, f, noCrop) {
  let [k, i] = tg.split(':');
  const K = KIND[k]; if (!K) return;
  noteEdit(K[0]);
  if (!noCrop) {
    const src = await fileURL(f).catch(() => null); if (!src) return toast('Could not read that image');
    const out = await cropDialog(src); if (out == null) return;
    if (out !== src) f = await (await fetch(out)).blob();
  }
  let r;
  try { r = await readImg(f, K[1], K[2], K[3]); } catch (e) { return toast('Could not read that image'); }
  if (k === 'chart' && i === 'new') { cur.chartImgs.push({ img: '', cap: '' }); i = String(cur.chartImgs.length - 1); }
  const pid = cur.id, get = () => k === 'sk' ? [cur.img, i] : k === 'art' ? [cur.brand[+i], 'img'] : k === 'det' ? [cur.details[+i], 'img'] : k === 'bom' ? [cur.bom[+i], 'img'] : [cur.chartImgs[+i], 'img'];
  const [o, key] = get(); if (!o) return;
  o[key] = r.data;
  if (k === 'art') { Object.assign(o, { iw: r.w, ih: r.h }); if (!o.h && parseM(o.w) > 0) o.h = stor(parseM(o.w) * r.h / r.w, cur.unit, cur.frac); }
  commit(true); toast('Uploading image…');
  try {
    const url = await toCloud(r.data, K[4]);
    if (cur.id !== pid) return;
    const [o2, key2] = get(); if (o2 && o2[key2] === r.data) { o2[key2] = url; save(); }
    toast(k === 'det' ? `Image added to D${+i + 1}` : 'Image added');
  } catch (e) { toast('Upload failed, image kept in this tech pack: ' + e.message); }
}
async function recrop(tg) {
  const [k, i] = tg.split(':'), o = k === 'sk' ? cur.img[i] : k === 'art' ? cur.brand[+i]?.img : k === 'det' ? cur.details[+i]?.img : k === 'bom' ? cur.bom[+i]?.img : cur.chartImgs[+i]?.img;
  const src = img(o); if (!src) return;
  const out = await cropDialog(src.startsWith('data:') ? src : (await toData(src)) || src, true); if (out == null || out === src) return;
  putImg(tg, await (await fetch(out)).blob(), true);
}
/* crop dialog: drag the box to move, drag a corner to resize */
function cropDialog(src, again) {
  return new Promise(res => {
    const AR = [['free', 'Free'], ['1', 'Square'], ['1.3333', '4:3'], ['0.75', '3:4'], ['1.7778', '16:9']];
    modal(again ? 'Crop image' : 'Crop image before adding', `<p>Drag the box to move it, drag a corner to resize. Or use the full image.</p>
      <div class="crop"><div class="cwrap" id="cwrap"><img id="cimg" alt=""><div class="cbox" id="cbox"><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i></div></div></div>
      <div class="row ars" style="margin-top:12px"><span class="note">Shape</span>${AR.map(([v, l]) => `<button type="button" class="btn sm${v === 'free' ? ' on' : ''}" data-ar="${v}">${l}</button>`).join('')}</div>`, [['Cancel'], ['Use full image'], ['Crop & use', 'pri']], true)
      .then(r => {
        if (r === 1) return res(src);
        if (r !== 2 || !st.W) return res(null);
        try {
          const im = $('#cimg'), fx = im.naturalWidth / st.W, fy = im.naturalHeight / st.H, c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(st.w * fx)); c.height = Math.max(1, Math.round(st.h * fy));
          c.getContext('2d').drawImage(im, st.x * fx, st.y * fy, st.w * fx, st.h * fy, 0, 0, c.width, c.height);
          res(c.toDataURL('image/png'));
        } catch (e) { toast('Could not crop this image, using it uncropped'); res(src); }
      });
    const st = { x: 0, y: 0, w: 0, h: 0, W: 0, H: 0, ar: 0 }, im = $('#cimg'), box = $('#cbox');
    const draw = () => Object.assign(box.style, { left: st.x + 'px', top: st.y + 'px', width: st.w + 'px', height: st.h + 'px' });
    const reset = () => { const m = 0.06; if (st.ar) { let w = st.W * (1 - 2 * m), h = w / st.ar; if (h > st.H * (1 - 2 * m)) { h = st.H * (1 - 2 * m); w = h * st.ar; } Object.assign(st, { w, h, x: (st.W - w) / 2, y: (st.H - h) / 2 }); } else Object.assign(st, { x: st.W * m, y: st.H * m, w: st.W * (1 - 2 * m), h: st.H * (1 - 2 * m) }); draw(); };
    if (!src.startsWith('data:')) im.crossOrigin = 'anonymous';
    im.onload = () => { st.W = im.clientWidth; st.H = im.clientHeight; reset(); };
    im.src = src;
    $$('[data-ar]', $('#dlg')).forEach(b => b.onclick = () => { $$('[data-ar]', $('#dlg')).forEach(x => x.classList.toggle('on', x === b)); st.ar = b.dataset.ar === 'free' ? 0 : +b.dataset.ar; reset(); });
    let drag = null;
    box.onpointerdown = e => { e.preventDefault(); box.setPointerCapture(e.pointerId); drag = { h: e.target.dataset.h || 'move', sx: e.clientX, sy: e.clientY, o: { ...st } }; };
    box.onpointermove = e => {
      if (!drag) return;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy, o = drag.o, MIN = 24, cl = (v, a, b) => Math.max(a, Math.min(b, v));
      if (drag.h === 'move') { st.x = cl(o.x + dx, 0, st.W - o.w); st.y = cl(o.y + dy, 0, st.H - o.h); }
      else {
        let x1 = o.x, y1 = o.y, x2 = o.x + o.w, y2 = o.y + o.h;
        if (drag.h.includes('w')) x1 = cl(o.x + dx, 0, x2 - MIN); else x2 = cl(x2 + dx, x1 + MIN, st.W);
        if (drag.h.includes('n')) y1 = cl(o.y + dy, 0, y2 - MIN); else y2 = cl(y2 + dy, y1 + MIN, st.H);
        let w = x2 - x1, h = y2 - y1;
        if (st.ar) { h = w / st.ar; if (drag.h.includes('n')) y1 = y2 - h; else y2 = y1 + h; if (y1 < 0 || y2 > st.H) { h = drag.h.includes('n') ? y2 : st.H - y1; w = h * st.ar; if (drag.h.includes('w')) x1 = x2 - w; if (drag.h.includes('n')) y1 = y2 - h; } }
        Object.assign(st, { x: x1, y: y1, w, h });
      }
      draw();
    };
    box.onpointerup = () => { drag = null; };
  });
}
function bindPaste() {
  const mark = e => { const c = e.target.closest?.('[data-drop]'); if (!c) return; target = c.dataset.drop; $$('[data-drop].act').forEach(x => x.classList.remove('act')); c.classList.add('act'); };
  document.addEventListener('pointerdown', mark, true); document.addEventListener('focusin', mark, true);
  document.addEventListener('paste', e => {
    if (!$('#ovl').hidden) return;
    const items = [...(e.clipboardData?.items || [])], fi = items.find(x => x.kind === 'file' && x.type.startsWith('image/'));
    if (!fi) return;
    const a = document.activeElement, txt = items.some(x => x.type === 'text/plain'), field = a && /INPUT|TEXTAREA/.test(a.tagName) && !/color|file|checkbox/.test(a.type || '');
    if (txt && field) return;
    e.preventDefault();
    const f = fi.getAsFile(); if (!f) return;
    let tg = target && document.querySelector(`[data-drop="${target}"]`) ? target : null;
    if (!tg) { cur.details.push({ ...newDet(cur, 'Other'), title: 'Pasted image' }); tg = 'det:' + (cur.details.length - 1); target = tg; scrollToCard(cur.details.length - 1); }
    putImg(tg, f);
  });
  document.addEventListener('dragover', e => { if (e.target.closest?.('[data-drop]')) e.preventDefault(); });
  document.addEventListener('drop', e => { const c = e.target.closest?.('[data-drop]'); if (!c) return; e.preventDefault(); const f = [...(e.dataTransfer?.files || [])].find(x => x.type.startsWith('image/')); if (f) putImg(c.dataset.drop, f); });
}
async function upload(el) {
  const f = el.files[0]; if (!f) return;
  try {
    await putImg(el.dataset.up + ':' + el.dataset.i, f); return;
    if (el.dataset.up === 'art') { const r = await readImg(f, 900, 'image/png', true), b = cur.brand[+el.dataset.i]; Object.assign(b, { img: r.data, iw: r.w, ih: r.h }); if (!b.h && parseM(b.w) > 0) b.h = stor(parseM(b.w) * r.h / r.w, cur.unit, cur.frac); }
    commit(true);
  } catch (e) { toast('Could not read that image'); }
}

/* ===== boot ===== */
function brandHead() { const L = logoData(), h = $('#hLogo'); if (L) { h.src = L; h.hidden = false; } else h.hidden = true; $('#coName').textContent = settings.company; }
function renderAll() { if (!cur) return; if (!cur.sample && location.hash.slice(1) !== cur.id) history.replaceState(null, '', '#' + cur.id); renderBar(); renderEditor(); renderPreview(); status(); brandHead(); }
function firstLoad() { const want = location.hash.slice(1), l = list(); cur = packs[want] ? fix(clean(packs[want])) : l.length ? fix(clean(l[0])) : Object.assign(sample(), owner(), { info: { ...sample().info, prepared: prof?.name || '' } }); last = JSON.stringify(cur); renderAll(); }
let outMsg = '';
function signOutWith(m) { outMsg = m; auth.signOut(); }
function start() {
  lsLoad(); brandHead(); bind(); bindPaste();
  const lg = $('#login'), err = $('#lgErr');
  if (typeof firebaseReady === 'undefined' || !firebaseReady || !auth) { err.textContent = 'Firebase is not configured. See js/firebase-config.js.'; return; }
  $('#lgForm').onsubmit = async e => {
    e.preventDefault(); err.textContent = ''; $('#lgBtn').disabled = true;
    try { await auth.signInWithEmailAndPassword($('#lgEmail').value.trim(), $('#lgPass').value); }
    catch (x) { err.textContent = /password|credential|user-not-found/i.test(x.code || '') ? 'Incorrect email or password.' : (x.message || 'Could not sign in.'); }
    finally { $('#lgBtn').disabled = false; }
  };
  let manual = false;
  $('#lgForm').addEventListener('submit', () => { manual = true; }, true);
  $('#bOut').onclick = async () => { wasIn = false; flush(); flushEdits(); await new Promise(r => setTimeout(r, 20)); await Promise.race([logAct('logout'), new Promise(r => setTimeout(r, 1500))]); sessionStorage.removeItem('tp-in'); await auth.signOut(); location.hash = ''; };
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushEdits(); else heartbeat(); });
  addEventListener('pagehide', flushEdits);
  let wasIn = false;
  auth.onAuthStateChanged(u => {
    if (!u && wasIn && !outMsg && !$('#lgErr').textContent) outMsg = 'You were signed out. Please sign in again.';
    wasIn = !!u;
    me = u;
    if (u) {
      lg.hidden = true;
      $('#noacc')?.remove();
      loadProfile(u).then(() => {
        roleHead(); listen();
        if (manual || !sessionStorage.getItem('tp-in')) { logAct('login', null, manual ? 'Signed in' : 'Opened the app'); sessionStorage.setItem('tp-in', '1'); manual = false; }
        profUnsub?.(); profUnsub = UCOL().doc(u.uid).onSnapshot(d => { const p = d.data(); if (!p || p.role === undefined || d.metadata?.hasPendingWrites) return; if (p && isOwner() && p.role !== 'admin') p.role = 'admin'; if (p && !['admin', 'executive'].includes(p.role)) { console.warn('profile role', p.role); signOutWith(`Your access to Tech pack studio was removed (role: ${p.role || 'none'}). Ask your tech pack admin.`); return; } if (p && p.role !== prof?.role) { prof = p; flush(); roleHead(); loaded = false; listen(); toast(isAdmin() ? 'You are now a tech pack admin' : 'Your role changed to executive'); } else if (p) { prof = p; roleHead(); } }, () => { });
        setTimeout(heartbeat, 3000); clearInterval(beatT); beatT = setInterval(heartbeat, 120000);
      }).catch(e => {
        console.error(e);
        lg.hidden = false;
        signOutWith(e.code === 'noaccess' ? `${u.email} isn't a member of Tech pack studio yet. Ask your tech pack admin to add you.` : `Couldn't sign you in. ${e.message}. Send this message to your admin.`);
      });
    }
    else { if (outMsg) { $('#lgErr').textContent = outMsg; outMsg = ''; } clearInterval(beatT); profUnsub?.(); profUnsub = null; unsub.forEach(f => f()); unsub = []; loaded = false; cur = null; prof = null; team = {}; packs = {}; lsSave(); lg.hidden = false; $('#ed').innerHTML = ''; $('#pages').innerHTML = ''; }
  });
}
start();
}
