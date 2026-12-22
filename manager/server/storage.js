import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
export function sniff(b) {
  if (!Buffer.isBuffer(b) || b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (b.subarray(0, 5).toString() === '%PDF-') return 'application/pdf';
  return null;
}
// Every picture and document is locked with AES-256-GCM before it touches the disk.
export function openStorage(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const keyFile = path.join(dir, 'document.key');
  if (!process.env.DOCUMENT_KEY && !fs.existsSync(keyFile)) fs.writeFileSync(keyFile, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  const key = Buffer.from((process.env.DOCUMENT_KEY || fs.readFileSync(keyFile, 'utf8')).trim(), 'hex');
  if (key.length !== 32) throw new Error('DOCUMENT_KEY must be 64 hex characters');
  const at = f => path.join(dir, path.basename(f));
  return {
    put(buf) { const mime = sniff(buf); if (!mime) return null; const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv), body = Buffer.concat([c.update(buf), c.final()]), file = crypto.randomUUID() + '.bin'; fs.writeFileSync(at(file), Buffer.concat([iv, c.getAuthTag(), body]), { mode: 0o600 }); return { file, mime }; },
    get(f) { const b = fs.readFileSync(at(f)), d = crypto.createDecipheriv('aes-256-gcm', key, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]); },
    remove(f) { fs.rmSync(at(f), { force: true }); },
  };
}
