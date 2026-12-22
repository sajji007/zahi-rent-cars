import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { openDb } from './db.js';
import { openStorage } from './storage.js';
import { createApp } from './app.js';
import { backup } from './backup.js';

const demo = process.argv.includes('--demo');
if (demo && process.env.NODE_ENV === 'production') { console.error('Demo data is not allowed in production.'); process.exit(1); }
const dir = path.resolve(process.env.DATA_DIR || (demo ? 'data-demo' : 'data')), port = Number(process.env.PORT || (demo ? 4280 : 4270));
fs.mkdirSync(dir, { recursive: true });
const url = demo ? undefined : process.env.DATABASE_URL;
const db = await openDb({ url, dir: path.join(dir, 'db') }), store = openStorage(path.join(dir, 'files'));
if (demo) await (await import('./demo.js')).seedDemo(db, store);

let setupCode = process.env.SETUP_CODE;
if (!setupCode) { const f = path.join(dir, 'setup-code.txt'); if (!fs.existsSync(f)) fs.writeFileSync(f, String(crypto.randomInt(10000000, 99999999)), { mode: 0o600 }); setupCode = fs.readFileSync(f, 'utf8').trim(); }
const app = createApp({ db, store, dir, setupCode, demo });
const server = app.listen(port, process.env.HOST || '0.0.0.0', async err => {
  if (err) { console.error(err.code === 'EADDRINUSE' ? `Port ${port} is busy. Zahi Rent Cars may already be running: http://localhost:${port}` : err); process.exit(1); }
  const lan = Object.values(os.networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal).map(i => `http://${i.address}:${port}`);
  console.log(`\n  ZAHI RENT CARS ${demo ? '(TEST DATA)' : ''} is running\n\n  On this computer:  http://localhost:${port}\n  Phone, same WiFi:  ${lan.join('  or  ') || '-'}\n`);
  if (!await db.one(`select 1 from users where role='owner' limit 1`)) console.log(`  First time: open the address above and make the owner account.\n  SETUP CODE:  ${setupCode}\n`);
  if (demo) console.log('  Test logins (password for all: test12345)\n  Owner 03000000001 | Manager 03000000002 | Staff 03000000003\n');
});
// One automatic backup a day, made by the running server because the embedded database allows a single user.
async function daily() {
  const out = path.join(dir, 'backups'), today = 'zahi-rent-cars-' + new Date().toISOString().slice(0, 10);
  if (fs.existsSync(out) && fs.readdirSync(out).some(f => f.startsWith(today))) return;
  try { console.log('Backup saved:', await backup(db, dir)); } catch (e) { console.error('Backup FAILED:', e.message); }
}
if (!demo) { setTimeout(daily, 60000).unref(); setInterval(daily, 3600000).unref(); }
let closing = false;
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { if (closing) return; closing = true; server.close(); server.closeAllConnections(); db.close().finally(() => process.exit(0)); });
