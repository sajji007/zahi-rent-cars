import crypto from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(crypto.scrypt);
export class Fail extends Error { constructor(status, en, ur) { super(en); this.status = status; this.en = en; this.ur = ur; } }
export const fail = (s, en, ur) => { throw new Fail(s, en, ur); };
export const sha = s => crypto.createHash('sha256').update(s).digest('hex');
export const token = () => crypto.randomBytes(32).toString('hex');
export async function hashPass(p) { const s = crypto.randomBytes(16); return s.toString('hex') + ':' + (await scrypt(p, s, 64)).toString('hex'); }
export async function checkPass(p, h) { const [s, k] = h.split(':'); if (!k) return false; return crypto.timingSafeEqual(await scrypt(p, Buffer.from(s, 'hex'), 64), Buffer.from(k, 'hex')); }
export function phone(v) {
  const d = String(v ?? '').replace(/[^\d]/g, '').replace(/^(0092|92)(?=3\d{9}$)/, '0');
  if (!/^03\d{9}$/.test(d)) fail(400, 'Enter a Pakistani mobile number, like 03001234567', 'پاکستانی موبائل نمبر لکھیں، جیسے 03001234567');
  return d;
}
export const str = (v, max, en, ur, min = 1) => {
  const s = String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim();
  if (s.length < min) fail(400, `${en} is required`, `${ur} لکھنا ضروری ہے`);
  if (s.length > max) fail(400, `${en} is too long (max ${max})`, `${ur} بہت لمبا ہے (زیادہ سے زیادہ ${max})`);
  return s;
};
export const int = (v, min, max, en, ur, opt = false) => {
  if (opt && (v === '' || v == null)) return null;
  const n = Number(v);
  if (v === '' || v == null || !Number.isInteger(n) || n < min || n > max) fail(400, `${en}: enter a number from ${min} to ${max}`, `${ur}: ${min} سے ${max} کے درمیان لکھیں`);
  return n;
};
export const oneOf = (v, list, en, ur) => list.includes(v) ? v : fail(400, `Choose ${en}`, `${ur} منتخب کریں`);
export const bool = v => v === true || v === 'true' || v === 'on' || v === 1;
export const hasPhone = s => /(?:\+?92|0)?[\s-]*3[\s-]*(?:\d[\s-]*){9}/.test(s);

const hits = new Map();
setInterval(() => { const n = Date.now(); for (const [k, v] of hits) if (v.until < n) hits.delete(k); }, 60000).unref?.();
export function limit(key, max, seconds) {
  const n = Date.now(), k = `${key}`; let h = hits.get(k);
  if (!h || h.until < n) hits.set(k, h = { c: 0, until: n + seconds * 1000 });
  if (++h.c > max * Number(process.env.RATE_FACTOR || 1)) fail(429, 'Too many attempts. Wait a little and try again.', 'بہت زیادہ کوششیں ہو گئیں۔ تھوڑی دیر بعد دوبارہ کریں۔');
}
export const clearLimit = key => hits.delete(key);
