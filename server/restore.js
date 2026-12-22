// node server/restore.js <backup-folder-name>   (stop the server first)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export async function restore(dir, name) {
  const src = path.join(dir, 'backups', path.basename(name)), file = path.join(src, 'database.tar.gz');
  if (!fs.existsSync(file)) throw new Error('Backup not found: ' + file);
  const { PGlite } = await import('@electric-sql/pglite');
  const stamp = Date.now(), fresh = path.join(dir, 'db-restoring-' + stamp);
  const db = await PGlite.create({ dataDir: fresh, loadDataDir: new Blob([fs.readFileSync(file)], { type: 'application/x-gzip' }) });
  await db.query('select count(*) from users'); await db.close();           // prove it opens before touching current data
  for (const d of ['db', 'files']) if (fs.existsSync(path.join(dir, d))) fs.renameSync(path.join(dir, d), path.join(dir, `${d}-before-restore-${stamp}`));
  fs.renameSync(fresh, path.join(dir, 'db'));
  fs.cpSync(path.join(src, 'files'), path.join(dir, 'files'), { recursive: true });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.env.DATA_DIR || 'data');
  if (!process.argv[2]) { console.log('Available backups:\n' + (fs.existsSync(path.join(dir, 'backups')) ? fs.readdirSync(path.join(dir, 'backups')).join('\n') : 'none')); process.exit(1); }
  await restore(dir, process.argv[2]); console.log('Restored. The previous data was kept beside it.');
}
