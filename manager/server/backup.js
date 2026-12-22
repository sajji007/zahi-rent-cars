// Embedded database: full snapshot + files. PostgreSQL servers: pg_dump + files (see docs/BACKUP.md).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export async function backup(db, dir, keep = 14) {
  const out = path.join(dir, 'backups'); fs.mkdirSync(out, { recursive: true });
  const name = 'zahi-rent-cars-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19), dest = path.join(out, name), tmp = dest + '.tmp';
  fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp);
  if (db.kind === 'embedded') fs.writeFileSync(path.join(tmp, 'database.tar.gz'), Buffer.from(await (await db.lite.dumpDataDir('gzip')).arrayBuffer()));
  else { const r = spawnSync('pg_dump', ['--format=custom', '--file', path.join(tmp, 'database.dump'), process.env.DATABASE_URL]); if (r.status !== 0) throw new Error('pg_dump failed: ' + (r.stderr || r.error)); }
  fs.cpSync(path.join(dir, 'files'), path.join(tmp, 'files'), { recursive: true });
  fs.renameSync(tmp, dest);
  const all = fs.readdirSync(out).filter(f => /^zahi-rent-cars-[\dT-]+$/.test(f)).sort();
  for (const f of all.slice(0, -keep)) fs.rmSync(path.join(out, f), { recursive: true, force: true });
  return name;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { openDb } = await import('./db.js');
  const dir = path.resolve(process.env.DATA_DIR || 'data');
  if (!process.env.DATABASE_URL) { console.log('Close the server first, or use the "Backup now" button in the admin panel.'); }
  const db = await openDb({ url: process.env.DATABASE_URL, dir: path.join(dir, 'db') });
  console.log('Saved backup', await backup(db, dir)); await db.close();
}
