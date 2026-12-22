import { Buffer } from 'buffer';
import { sha256 } from '@noble/hashes/sha2.js';
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { utf8ToBytes } from '@noble/hashes/utils.js';
const by = v => typeof v === 'string' ? utf8ToBytes(v) : v;
export default {
  createHash: () => { let d; return { update(v) { d = by(v); return this; }, digest: () => Buffer.from(sha256(d)).toString('hex') }; },
  randomBytes: n => Buffer.from(crypto.getRandomValues(new Uint8Array(n))),
  scrypt: (p, s, n, cb) => scryptAsync(by(p), by(s), { N: 16384, r: 8, p: 1, dkLen: n }).then(r => cb(null, Buffer.from(r)), cb),
  timingSafeEqual: (a, b) => { if (a.length !== b.length) throw new RangeError('length'); let x = 0; for (let i = 0; i < a.length; i++) x |= a[i] ^ b[i]; return x === 0; },
};
