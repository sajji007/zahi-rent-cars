import { handle, migrate } from './api.js';
const wrap = d => ({ q: async (s, p = []) => (await d.prepare(s).bind(...p).all()).results, batch: l => l.length ? d.batch(l.map(([s, p]) => d.prepare(s).bind(...p))) : null });
let ready;
export default {
  async fetch(req, env) {
    const db = wrap(env.DB); ready ??= migrate(db).catch(e => { ready = null; throw e; }); await ready;
    return handle(req, { db, files: { put: (k, b) => env.FILES.put(k, b), get: k => env.FILES.get(k, 'arrayBuffer'), del: k => env.FILES.delete(k) } });
  },
};
