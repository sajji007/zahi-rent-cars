// The few parts of Express that server/app.js uses, so the same API code runs inside the phone.
import { Buffer } from 'buffer';
const rx = p => { const k = []; return [new RegExp('^' + p.replace(/\/\{\*any\}/, '/.*').replace(/:(\w+)/g, (_, n) => { k.push(n); return '([^/]+)'; }) + '$'), k]; };
class Router {
  stack = []; disable() {} set() {}
  use(p, ...f) { if (typeof p !== 'string') { f.unshift(p); p = ''; } for (const h of f) this.stack.push({ prefix: p, h }); return this; }
  async run(req, res, path, err) {
    for (const l of this.stack) {
      let sub = path;
      if (l.m) { if (err || l.m !== req.method) continue; const m = l.re.exec(path); if (!m) continue; req.params = Object.fromEntries(l.k.map((k, i) => [k, decodeURIComponent(m[i + 1])])); }
      else if (l.prefix) { if (!path.startsWith(l.prefix + '/') && path !== l.prefix) continue; sub = path.slice(l.prefix.length) || '/'; }
      for (const h of l.m ? l.fns : [l.h]) {
        if (h instanceof Router) { if (err) break; const r = await h.run(req, res, sub); if (r === true) return true; err = r || undefined; continue; }
        if ((h.length === 4) !== !!err) { if (err) break; continue; }
        let next = false, e; req.path = sub; const done = x => { next = true; e = x; };
        try { await (err ? h(err, req, res, done) : h(req, res, done)); } catch (x) { next = true; e = x; }
        if (!next) return true; err = e; if (err) break;
      }
    }
    return err || false;
  }
}
for (const m of ['get', 'post', 'put', 'delete']) Router.prototype[m] = function (p, ...fns) { const [re, k] = rx(p); this.stack.push({ m: m.toUpperCase(), re, k, fns }); return this; };
const express = () => new Router(); express.Router = () => new Router(); express.static = () => (q, r, n) => n();
express.json = () => (req, res, next) => { if (typeof req.raw === 'string' && req.raw) { try { req.body = JSON.parse(req.raw); } catch { throw Object.assign(new Error('bad json'), { status: 400 }); } } next(); };
express.raw = ({ limit }) => (req, res, next) => { if (req.raw && typeof req.raw !== 'string') { if (req.raw.byteLength > parseInt(limit) * 1048576) throw Object.assign(new Error('big'), { status: 413 }); req.body = Buffer.from(req.raw); } next(); };
export default express;
export async function dispatch(app, { method, url, headers, raw }) {
  const u = new URL(url, 'http://phone'), h = Object.fromEntries(Object.entries(headers ?? {}).map(([k, v]) => [k.toLowerCase(), v])), out = { status: 200, headers: {}, cookies: [], body: null };
  const req = { method, raw, headers: h, get: k => h[k.toLowerCase()], ip: 'phone', secure: false, params: {}, query: Object.fromEntries(u.searchParams) };
  const res = { headersSent: false, status(s) { out.status = s; return res; }, set(k, v) { if (typeof k === 'object') for (const x in k) out.headers[x.toLowerCase()] = k[x]; else out.headers[k.toLowerCase()] = v; return res; }, append(k, v) { out.cookies.push(v); return res; }, type() { return res; }, json(b) { res.set('content-type', 'application/json'); return res.send(JSON.stringify(b)); }, send(b) { out.body = b; res.headersSent = true; return res; } };
  await app.run(req, res, u.pathname); return out;
}
