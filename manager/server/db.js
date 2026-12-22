// One database interface, two drivers: real PostgreSQL (DATABASE_URL) or embedded PostgreSQL (PGlite) for a single PC.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));

export async function openDb({ url, dir }) {
  let db;
  if (url) {
    const { default: pg } = await import('pg');
    pg.types.setTypeParser(20, Number);
    const pool = new pg.Pool({ connectionString: url, max: 10 });
    const wrap = c => ({ q: async (s, p) => (await c.query(s, p)).rows, exec: s => c.query(s) });
    db = { ...wrap(pool), kind: 'postgres', close: () => pool.end(),
      async tx(fn) {
        const c = await pool.connect();
        try { await c.query('begin'); const r = await fn(wrap(c)); await c.query('commit'); return r; }
        catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
      } };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    if (dir) fs.mkdirSync(path.dirname(dir), { recursive: true });
    const lite = await PGlite.create(dir ? { dataDir: dir } : {});
    const wrap = c => ({ q: async (s, p) => (await c.query(s, p)).rows, exec: s => c.exec(s) });
    db = { ...wrap(lite), kind: 'embedded', lite, close: () => lite.close(), tx: fn => lite.transaction(t => fn(wrap(t))) };
  }
  db.one = async (s, p) => (await db.q(s, p))[0];
  await migrate(db);
  return db;
}

async function migrate(db) {
  await db.exec('create table if not exists schema_migrations(name text primary key, applied_at timestamptz not null default now())');
  const done = new Set((await db.q('select name from schema_migrations')).map(r => r.name));
  for (const f of fs.readdirSync(path.join(here, 'migrations')).filter(f => f.endsWith('.sql')).sort()) {
    if (done.has(f)) continue;
    await db.tx(async t => { await t.exec(fs.readFileSync(path.join(here, 'migrations', f), 'utf8')); await t.q('insert into schema_migrations(name) values($1)', [f]); });
  }
}
