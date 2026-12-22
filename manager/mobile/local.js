// Runs the whole system inside the phone: PostgreSQL (PGlite) + the same API code + pictures in IndexedDB.
import { dispatch } from 'express';
import { createApp } from '../server/app.js';
import { sniff } from './sniff.js';
import MIGRATIONS from 'virtual:migrations';
const DB = 'zahi-rent', LS = globalThis.localStorage, sidKey = 'zr.sid', native = globalThis.ZahiNative;
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('zahi-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const files = async (m, fn) => { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction('f', m), r = fn(t.objectStore('f')); t.oncomplete = () => { d.close(); ok(r?.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }); };
const store = {
  async put(buf) { const mime = sniff(buf); if (!mime) return null; const file = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); await files('readwrite', s => s.put(new Uint8Array(buf), file)); return { file, mime }; },
  async get(f) { return files('readonly', s => s.get(f)); }, async remove(f) { await files('readwrite', s => s.delete(f)); },
};
const wrap = c => ({ q: async (s, p) => (await c.query(s, p)).rows, exec: s => c.exec(s) });
let app, lite, save, tail = Promise.resolve();
async function open(load) {
  const { PGlite, IdbFs } = await import('/pglite/index.js');
  // PGlite would save after every single query. Saving is held back and done once per request, when no query is running.
  const fs = new class extends IdbFs { hold = false; async syncToFs(x) { if (!this.hold) return super.syncToFs(x); } }(DB);
  lite = await PGlite.create({ fs, ...(load ? { loadDataDir: load } : {}) }); fs.hold = true; save = async () => { fs.hold = false; try { await lite.syncToFs(); } finally { fs.hold = true; } };
  const db = { ...wrap(lite), kind: 'phone', tx: fn => lite.transaction(t => fn(wrap(t))) }; db.one = async (s, p) => (await db.q(s, p))[0];
  await db.exec('create table if not exists schema_migrations(name text primary key, applied_at timestamptz not null default now())');
  const done = new Set((await db.q('select name from schema_migrations')).map(r => r.name));
  for (const [n, sql] of MIGRATIONS) if (!done.has(n)) await db.tx(async t => { await t.exec(sql); await t.q('insert into schema_migrations(name) values($1)', [n]); });
  await save(); app = createApp({ db, store, dir: '', setupCode: 'phone' });
}
// One request at a time. A change is written to the phone's storage before the screen says "saved".
function serve(url, o = {}) {
  const run = async () => {
    const method = o.method ?? 'GET', raw = o.body instanceof Blob ? await o.body.arrayBuffer() : o.body, sid = LS.getItem(sidKey), r = await dispatch(app, { method, url, raw, headers: { ...o.headers, ...(sid ? { cookie: 'zrent=' + sid } : {}) } });
    for (const c of r.cookies) { const v = /^zrent=([^;]*)/.exec(c)?.[1]; if (v) LS.setItem(sidKey, v); else LS.removeItem(sidKey); }
    if (method !== 'GET') await save(); return new Response(r.body, { status: r.status, headers: r.headers });
  };
  const p = tail.then(run); tail = p.catch(() => {}); return p;
}
const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
async function saveFile(blob, name, mime) {
  if (native) { const CH = 3 * 262144; native.fileStart(name, mime); for (let i = 0; i < blob.size; i += CH) native.filePart(await b64(blob.slice(i, i + CH))); const ok = await new Promise(r => { globalThis.zahiSaved = r; native.fileEnd(); }); if (!ok) throw Object.assign(new Error(T('The file was not saved.', 'فائل محفوظ نہیں ہوئی۔')), { show: true }); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
// Backup file: "ZRB1", index length, index, database, pictures.
async function makeBackup() {
  const db = await lite.dumpDataDir('gzip'), names = await files('readonly', s => s.getAllKeys()), parts = [db], index = { v: 1, at: new Date().toISOString(), db: db.size, files: [] };
  for (const n of names) { const d = await files('readonly', s => s.get(n)); index.files.push([n, d.byteLength]); parts.push(new Blob([d])); }
  const j = new TextEncoder().encode(JSON.stringify(index)), len = new Uint8Array(4); new DataView(len.buffer).setUint32(0, j.length); return new Blob(['ZRB1', len, j, ...parts]);
}
async function readBackup(blob) {
  const bad = () => { throw new Error('bad'); }, h = new Uint8Array(await blob.slice(0, 8).arrayBuffer()); if (new TextDecoder().decode(h.subarray(0, 4)) !== 'ZRB1') bad();
  const n = new DataView(h.buffer).getUint32(4), index = JSON.parse(await blob.slice(8, 8 + n).text()); let at = 8 + n; if (at + index.db + index.files.reduce((a, f) => a + f[1], 0) !== blob.size) bad();
  const db = blob.slice(at, at += index.db, 'application/x-gzip'), pics = index.files.map(([k, z]) => [k, blob.slice(at, at += z)]); return { db, pics };
}
const drop = n => new Promise((ok, no) => { const r = indexedDB.deleteDatabase(n); r.onsuccess = () => ok(); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); });
const wipe = async () => { if (lite) { await lite.close(); lite = null; } await drop('/pglite/' + DB); await drop('zahi-files'); for (const k of Object.keys(LS)) if (k.startsWith('zr.') && k !== 'zr.lang' && k !== 'zr.mode') LS.removeItem(k); };

globalThis.zahiBackup = async () => { const p = tail.then(async () => saveFile(await makeBackup(), `zahi-rent-backup-${new Date().toISOString().slice(0, 10)}.zrb`, 'application/octet-stream')); tail = p.catch(() => {}); return p; };
globalThis.zahiWipe = async () => { await tail; await wipe(); location.replace('/'); };
async function restore(file) {
  const { PGlite } = await import('/pglite/index.js'), b = await readBackup(file);
  const probe = await PGlite.create({ loadDataDir: b.db }); await probe.query('select count(*) from bookings'); await probe.close();   // prove it opens before touching anything
  await wipe(); await open(b.db); for (const [k, d] of b.pics) { const u = new Uint8Array(await d.arrayBuffer()); await files('readwrite', s => s.put(u, k)); } await save(); LS.setItem('zr.backup', String(Date.now()));
}

/* pictures and files that the pages show through /api addresses */
const pics = new Map(), pic = async i => { if (!pics.has(i)) pics.set(i, serve('/api/docs/' + i).then(async r => r.ok ? { url: URL.createObjectURL(await r.clone().blob()), type: r.headers.get('content-type') } : null)); return pics.get(i); };
const fix = async el => { const m = /^\/api\/docs\/(\d+)$/.exec(el.getAttribute('src') ?? ''); if (m) { el.removeAttribute('src'); const p = await pic(m[1]); if (p) el.src = p.url; } };
new MutationObserver(l => { for (const r of l) for (const n of r.addedNodes) if (n.nodeType === 1) { if (n.matches('img')) fix(n); n.querySelectorAll('img').forEach(fix); } }).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('click', async e => {
  const a = e.target.closest('a[href^="/api/"]'); if (!a) return; e.preventDefault(); e.stopPropagation(); const h = a.getAttribute('href'), m = /^\/api\/docs\/(\d+)$/.exec(h);
  if (m) { const p = await pic(m[1]); if (!p) return; if (p.type.startsWith('image/')) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:#000d;z-index:100;display:grid;place-items:center;padding:12px'; d.innerHTML = `<img src="${p.url}" alt="" style="max-height:94vh">`; d.onclick = () => d.remove(); document.body.append(d); } else saveFile(await (await fetch(p.url)).blob(), 'document.pdf', p.type); }
  else { const r = await serve(h); if (r.ok) saveFile(await r.blob(), h.includes('.csv') ? 'trips.csv' : 'file', 'text/csv'); }
}, true);

/* first screen: this phone, or the shop laptop */
const T = (en, ur) => LS.getItem('zr.lang') === '"en"' ? en : ur, page = h => { document.documentElement.dir = T('ltr', 'rtl'); document.querySelector('#app').innerHTML = `<div class="wrap" style="max-width:460px;padding-top:44px"><div class="stack">${h}</div></div>`; }, $ = s => document.querySelector(s);
const busy = t => page(`<div class="empty"><img src="/icon-192.png" alt="" style="width:84px;border-radius:18px"><p>${t}</p></div>`);
const LAN = /^(10\.\d+|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d+\.\d+(:\d{2,5})?$/;
function choose(msg = '') {
  const last = LS.getItem('zr.laptop') ?? '';
  page(`<div class="row between"><h1>Zahi Rent Cars</h1><button class="btn sm" id="lg">${T('اردو', 'EN')}</button></div>${msg ? `<p class="note bad">${msg}</p>` : ''}<div class="panel stack"><h2>${T('Use this phone only', 'صرف اسی فون پر چلائیں')}</h2><p class="soft">${T('All data stays in this phone. No internet or laptop needed.', 'سارا ڈیٹا اسی فون میں رہے گا۔ انٹرنیٹ یا لیپ ٹاپ کی ضرورت نہیں۔')}</p><button class="btn go" id="ph">${T('Start', 'شروع کریں')}</button><label class="btn" style="position:relative">${T('Bring back a backup file', 'بیک اپ فائل واپس لائیں')}<input type="file" id="bk" style="position:absolute;opacity:0;width:1px;height:1px;min-height:0"></label></div>
  <form class="panel stack" id="lp"><h2>${T('Connect to the shop laptop', 'دکان کے لیپ ٹاپ سے جوڑیں')}</h2><p class="soft">${T('If Zahi Rent Cars runs on a laptop on the same WiFi. The address is in its black window.', 'اگر اسی وائی فائی پر لیپ ٹاپ میں زاہی رینٹ کارز چل رہا ہے۔ ایڈریس اُس کی کالی ونڈو میں لکھا ہے۔')}</p><input id="ad" dir="ltr" placeholder="192.168.1.5:4270" value="${last.replace(/[^\d.:]/g, '')}" required aria-label="${T('Address', 'ایڈریس')}"><button class="btn">${T('Connect', 'جوڑیں')}</button></form>`);
  $('#lg').onclick = () => { LS.setItem('zr.lang', T('"ur"', '"en"')); choose(); }; $('#ph').onclick = () => { LS.setItem('zr.mode', 'phone'); start(); };
  $('#lp').onsubmit = e => { e.preventDefault(); const a = $('#ad').value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, ''); if (!LAN.test(a)) return choose(T('Write the address like 192.168.1.5:4270', 'ایڈریس اس طرح لکھیں: 192.168.1.5:4270')); LS.setItem('zr.laptop', a); LS.setItem('zr.mode', 'laptop'); location.replace('http://' + (a.includes(':') ? a : a + ':4270')); };
  $('#bk').onchange = async e => { const f = e.target.files[0]; if (!f) return; const has = (await indexedDB.databases?.() ?? []).some(d => d.name === '/pglite/' + DB); if (has && !confirm(T('This replaces everything now on this phone. Go on?', 'اس سے فون کا موجودہ سارا ڈیٹا بدل جائے گا۔ جاری رکھیں؟'))) return choose(); busy(T('Bringing back your data...', 'آپ کا ڈیٹا واپس آ رہا ہے...')); try { await restore(f); LS.setItem('zr.mode', 'phone'); location.replace('/'); } catch (x) { console.error(x); choose(T('This backup file could not be opened. Nothing was changed.', 'یہ بیک اپ فائل نہیں کھل سکی۔')); } };
}
async function start() {
  busy(T('Opening... The first time can take a minute.', 'کھل رہا ہے... پہلی دفعہ ایک منٹ لگ سکتا ہے۔'));
  try { navigator.storage?.persist?.(); await open(); globalThis.zahiFetch = serve; await import('/app.js'); }
  catch (e) { console.error(e); page(`<div class="empty"><p>${T('The app could not open. Update "Android System WebView" and Chrome in the Play Store, then try again. Your data was not deleted.', 'ایپ نہیں کھل سکی۔ پلے سٹور سے "Android System WebView" اور کروم اپ ڈیٹ کریں، پھر دوبارہ کوشش کریں۔ آپ کا ڈیٹا ختم نہیں ہوا۔')}</p><p class="soft small" dir="ltr">${String(e.message ?? e).replace(/[<&]/g, '').slice(0, 200)}</p><button class="btn go" id="rl">${T('Try again', 'دوبارہ کوشش کریں')}</button></div>`); $("#rl").onclick = () => location.reload(); }
}
const q = new URLSearchParams(location.search), mode = LS.getItem('zr.mode');
if (q.has('choose') || !mode) { history.replaceState({}, '', '/'); choose(q.get('choose') === 'fail' ? T('The laptop did not answer. Check that it is on, the program is running and both use the same WiFi.', 'لیپ ٹاپ نے جواب نہیں دیا۔ دیکھیں کہ لیپ ٹاپ اور پروگرام چل رہا ہے اور دونوں ایک ہی وائی فائی پر ہیں۔') : ''); }
else if (mode === 'laptop') { const a = LS.getItem('zr.laptop'); location.replace('http://' + (a.includes(':') ? a : a + ':4270')); }
else start();
