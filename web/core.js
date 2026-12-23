export const S = { boot: null, lang: 'en' };
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem('zc2.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('zc2.' + k, JSON.stringify(v)); } catch {} } };
export { ls };
S.lang = ls.get('lang', 'en');
export const L = (en, ur) => S.lang === 'ur' ? ur : en;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const $ = (s, e = document) => e.querySelector(s);
export const num = n => `<span class="ltr">${Number(n ?? 0).toLocaleString('en-US')}</span>`;
export const money = n => `<span class="ltr">Rs ${Number(n ?? 0).toLocaleString('en-US')}</span>`;
export const date = (d, time) => d ? new Date(d).toLocaleString(S.lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...(time ? { hour: 'numeric', minute: '2-digit', hour12: true } : {}) }) : '';
export const city = (o, p = 'city') => esc(L(o[p + '_en'], o[p + '_ur']) ?? '');
const W = {
  car: ['Car', 'کار'], suv: ['Big car (SUV)', 'بڑی گاڑی (SUV)'], van: ['Van, Hiace', 'وین، ہائی ایس'], coaster: ['Coaster, bus', 'کوسٹر، بس'], pickup: ['Pickup, loader', 'پک اپ، لوڈر'], rickshaw: ['Rickshaw', 'رکشہ'],
  oneway: ['One way', 'صرف جانا'], return: ['Go and come back', 'جانا اور واپسی'], local: ['Within the city', 'شہر کے اندر'], open: ['Waiting for prices', 'قیمتوں کا انتظار'], booked: ['Booked', 'بک ہو گئی'], started: ['On the way', 'سفر جاری'], done: ['Completed', 'مکمل'], cancelled: ['Cancelled', 'منسوخ'], expired: ['Time passed', 'وقت گزر گیا'],
  draft: ['Not finished', 'نامکمل'], pending: ['Being checked', 'جانچ جاری'], approved: ['Approved', 'منظور'], rejected: ['Not approved', 'منظور نہیں'], blocked: ['Closed', 'بند'], closed: ['Closed', 'نمٹ گئی'],
  cnic_front: ['CNIC front', 'شناختی کارڈ (سامنے)'], cnic_back: ['CNIC back', 'شناختی کارڈ (پیچھے)'], licence: ['Driving licence', 'ڈرائیونگ لائسنس'], registration: ['Registration book or card', 'رجسٹریشن بک یا کارڈ'], vehicle: ['Vehicle', 'گاڑی'],
  family: ['Family trip', 'فیملی سفر'], wedding: ['Wedding', 'شادی'], airport: ['Airport', 'ایئرپورٹ'], hospital: ['Hospital', 'ہسپتال'], office: ['Office or work', 'دفتر یا کام'], tour: ['Tour, picnic', 'سیر، پکنک'],
  empty: ['Empty', 'خالی'], quarter: ['Quarter', 'چوتھائی'], half: ['Half', 'آدھا'], most: ['Three quarters', 'پونا'], full: ['Full', 'پورا'], driver: ['Driver photo', 'ڈرائیور کی تصویر'],
  money: ['Asked for more money', 'زیادہ پیسے مانگے'], behaviour: ['Bad behaviour', 'بدتمیزی'], unsafe: ['Unsafe driving', 'خطرناک ڈرائیونگ'], late: ['Late or did not come', 'دیر سے آیا یا نہیں آیا'], wrong_car: ['Different vehicle came', 'دوسری گاڑی آئی'], damage: ['Damage to vehicle', 'گاڑی کا نقصان'], other: ['Other', 'کوئی اور'], admin: ['Admin', 'ایڈمن'], user: ['User', 'صارف'] };
export const w = k => W[k] ? L(...W[k]) : esc(k);
export const STAT = { open: 'wait', pending: 'wait', draft: 'wait', booked: 'gold', started: 'gold', done: 'ok', approved: 'ok', rejected: 'bad', blocked: 'bad' };
export const tag = (k, cls) => `<span class="tag ${cls ?? STAT[k] ?? ''}">${w(k)}</span>`;
const P = { list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', cal: '<path d="M4 6h16v14H4zM4 10.500h16M8 3v5M16 3v5"/>', more: '<path d="M5 7h14M5 12h14M5 17h14"/>', home: '<path d="M3 11 12 4l9 7M6 9.5V20h12V9.5"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>', heart: '<path d="M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z"/>', phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4c0 1-1 1.5-2 1.5C10.500 20 4 13.500 3.500 6 3.500 5 4 4 5 4z"/>', share: '<path d="M12 15V4M8 7.500 12 4l4 3.500M5 12v8h14v-8"/>', scale: '<path d="M8 4v16M16 4v16M3 8h5M16 8h5M3 14h5M16 14h5"/>', flag: '<path d="M5 21V4h13l-3 4.500L18 13H5"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', car: '<path d="M3 16v-4l3-1 2-4h8l3 4 2 1v4zM7 19v-3M17 19v-3"/>', cog: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', pin: '<path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>' };
export const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;

export class ApiError extends Error { constructor(status, e) { super(e?.[S.lang] ?? L('No connection. Check your internet.', 'رابطہ نہیں ہو سکا۔ انٹرنیٹ چیک کریں۔')); this.status = status; } }
export async function api(path, { method = 'GET', body, raw, headers = {} } = {}) {
  let r;
  try { r = await fetch('/api' + path, { method, credentials: 'same-origin', headers: { ...(method !== 'GET' ? { 'x-zahi': '1' } : {}), ...(raw ? { 'Content-Type': 'application/octet-stream' } : body ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: raw ?? (body ? JSON.stringify(body) : undefined) }); }
  catch { throw new ApiError(0); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(r.status, j?.error);
  return j;
}
export const local = d => { d = new Date(d); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
export const post = (p, body = {}) => api(p, { method: 'POST', body });
let tt; export function toast(m, bad) { const t = $('#toast'); t.textContent = m; t.className = 'on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => t.className = '', 3800); }
export const uid = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
export const media = f => '/media/' + encodeURIComponent(f);
export const formData = f => { const o = Object.fromEntries(new FormData(f)); for (const c of f.querySelectorAll('input[type=checkbox]')) o[c.name] = c.checked; for (const k in o) if (o[k] instanceof File) delete o[k]; return o; };
export const opts = (list, val, first) => (first !== undefined ? `<option value="">${first}</option>` : '') + list.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(val ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('');
export const enumOpts = (ks, val, first) => opts(ks.map(k => [k, w(k)]), val, first);
export const fld = (label, html, hint, cls = '') => `<label class="f ${cls}"><span>${label}</span>${html}${hint ? `<small>${hint}</small>` : ''}</label>`;
export const inp = (name, val = '', attr = '') => `<input name="${name}" value="${esc(val)}" ${attr}>`;
export const digits = 'inputmode="numeric" dir="ltr"';
export const empty = (t, btn = '') => `<div class="empty"><p>${t}</p>${btn}</div>`;

export const on = {}, submit = {}, routes = [];
export const route = (re, fn) => routes.push([re, fn]);
export function dialog(html) { const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); }
export const closeDialog = () => $('#dlg').open && $('#dlg').close();
on.close = closeDialog;
let asked;
export const ask = (text, { input, yes = L('Yes', 'جی ہاں'), bad } = {}) => new Promise(res => {
  asked = res; dialog(`<form class="stack" data-form="ask"><h2>${text}</h2>${input ? `<textarea name="v" required minlength="3" aria-label="${text}"></textarea>` : ''}<div class="row"><button class="btn ${bad ? 'bad' : 'go'} grow">${yes}</button><button type="button" class="btn" data-do="close">${L('Cancel', 'رہنے دیں')}</button></div></form>`);
  $('#dlg').addEventListener('close', () => { asked?.(null); asked = null; }, { once: true });
});
submit.ask = f => { const r = asked; asked = null; const v = f.v ? f.v.value.trim() : true; closeDialog(); r?.(v); };

let seq = 0, leave = [];
export const onLeave = f => leave.push(f);
export async function go(url, replace) { if (url !== location.pathname + location.search) history[replace ? 'replaceState' : 'pushState']({}, '', url); await render(); }
export let shell = { draw() {} };
export async function render(keep) {
  const me = ++seq, y = scrollY; for (const f of leave.splice(0)) f(); closeDialog();
  const path = location.pathname, q = new URLSearchParams(location.search); let html;
  shell.draw();
  const main = $('#main'), hit = routes.map(([re, fn]) => [re.exec(path), fn]).find(([m]) => m);
  try { html = hit ? await hit[1](...hit[0].slice(1), q) : empty(L('This page does not exist.', 'یہ صفحہ موجود نہیں۔'), `<a class="btn go" href="/">${L('Home', 'مرکزی صفحہ')}</a>`); }
  catch (e) { if (!(e instanceof ApiError)) console.error(e); html = e.status === 401 ? null : empty(esc(e instanceof ApiError ? e.message : L('This page could not open.', 'یہ صفحہ نہیں کھل سکا۔')), `<button class="btn" data-do="again">${L('Try again', 'دوبارہ کوشش کریں')}</button>`); if (e.status === 401) return go('/login?next=' + encodeURIComponent(path), true); }
  if (me !== seq || html == null) return;
  main.innerHTML = `<div class="wrap">${html}</div>`; const full = $('[data-full]', main); if (full) main.prepend(full);
  scrollTo(0, keep ? y : 0); after.splice(0).forEach(f => f());
}
const after = []; export const then = f => after.push(f);
on.again = () => render();
export async function reboot() { S.boot = await api('/boot');  }
export const needLogin = () => { if (S.boot.me) return false; go('/login?next=' + encodeURIComponent(location.pathname)); return true; };

async function run(fn, el, ev) {
  const b = el.matches('form') ? el.querySelector('button:not([type=button])') : el.matches('button') ? el : null; if (b?.disabled) return; if (b) b.disabled = true;
  try { await fn(el, ev); } catch (e) { if (e.status === 401) needLogin(); if (!(e instanceof ApiError)) console.error(e); toast(e instanceof ApiError || e.show ? e.message : L('Something went wrong', 'کوئی خرابی آ گئی'), true); } finally { if (b) b.disabled = false; }
}
document.addEventListener('click', ev => {
  const d = ev.target.closest('[data-do]'); if (d && !d.matches('select,input')) { ev.preventDefault(); return run(on[d.dataset.do], d, ev); }
  const a = ev.target.closest('a[href^="/"]'); if (a && !a.target && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) { ev.preventDefault(); go(a.getAttribute('href')); }
});
document.addEventListener('submit', ev => { const f = ev.target.closest('[data-form]'); if (f) { ev.preventDefault(); run(submit[f.dataset.form], f, ev); } });
document.addEventListener('change', ev => { const d = ev.target.closest('[data-do]'); if (d?.matches('select,input')) run(on[d.dataset.do], d, ev); });
addEventListener('popstate', () => render());

import { scryptAsync } from '@noble/hashes/scrypt.js';
// The password never leaves the phone. A slow one-way result of it is sent instead.
export const secret = async (phone, pw) => { const p = String(phone).replace(/\D/g, '').replace(/^(0092|92)(?=3\d{9}$)/, '0'); if (String(pw).length < 8) throw Object.assign(new Error(L('Password must be at least 8 letters', 'پاس ورڈ کم از کم 8 حروف کا ہو')), { show: true }); return [...await scryptAsync(new TextEncoder().encode(pw), new TextEncoder().encode('zahi-rent:' + p), { N: 16384, r: 8, p: 1, dkLen: 32 })].map(b => b.toString(16).padStart(2, '0')).join(''); };
export const cityOpts = (val, first) => opts(S.boot.cities.map(c => [c.id, L(c.en, c.ur)]), val, first);
