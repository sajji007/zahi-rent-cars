// Drives the real app on the emulator through the WebView debugging port (debug build only).
const list = await (await fetch('http://localhost:9222/json')).json(), ws = new WebSocket(list.find(x => x.type === 'page').webSocketDebuggerUrl); const lim = (p, s, w) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout: ' + w)), s * 1000))]);
await lim(new Promise((r, no) => { ws.onopen = r; ws.onerror = e => no(new Error('ws ' + e.message)); }), 10, 'connect');
let n = 0; const wait = {}; ws.onmessage = m => { const d = JSON.parse(m.data); wait[d.id]?.(d); };
const js = async e => { const r = await lim(new Promise(k => { wait[++n] = k; ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression: e, awaitPromise: true, returnByValue: true } })); }), 60, e.slice(0, 80)); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
const until = async (e, s = 100) => { for (let i = 0; i < s * 2; i++) { if (await js(e).catch(() => false)) return; await new Promise(r => setTimeout(r, 500)); } throw new Error('never: ' + e + '\n' + await js('document.body.innerText')); };
const api = (p, b) => js(`zahiFetch('/api${p}',${b ? `{method:'POST',headers:{'x-zahi':'1','Content-Type':'application/json'},body:${JSON.stringify(JSON.stringify(b))}}` : '{}'}).then(async r=>[r.status,await r.json()])`), ok = r => { if (r[0] !== 200) throw new Error(JSON.stringify(r)); return r[1]; };
try {
  console.log(await js('navigator.userAgent'));
  if (process.argv[2] === 'first') {
    await until(`!!document.querySelector('#ph')`); const t = Date.now(); await js(`document.querySelector('#ph').click()`); await until(`!!document.querySelector('[name=business_name]')`); console.log('first open ms', Date.now() - t);
    await js(`(()=>{const f=document.querySelector('[data-form=setup]');for(const [k,v] of Object.entries({business_name:'Emulator Test',name:'Malik',phone:'03001110001',password:'password1'}))f[k].value=v;f.querySelector('button.go').click()})()`); await until(`location.pathname==='/vehicles'`);
    const v = ok(await api('/vehicles', { reg_no: 'LEA-1', make: 'Toyota', model: 'Corolla', category: 'car', transmission: 'manual', fuel: 'petrol', daily_rate: 5000, odometer: 100 })), c = ok(await api('/customers', { name: 'Ali', phone: '03211111111', cnic: '3120112345671' })), h = x => new Date(Date.now() + x * 36e5).toISOString();
    ok(await api('/bookings', { key: 'smoke-test-1', vehicle_id: v.id, customer_id: c.id, start_at: h(1), end_at: h(49), advance: 2000 })); await js(`document.querySelector('nav.bottom a[href="/"]').click()`); await until(`document.querySelector('#main').innerText.includes('LEA-1')`);
  } else { const t = Date.now(); await until(`!!document.querySelector('.stats')`); console.log('reopen ms', Date.now() - t); const b = ok(await api('/bookings')); if (b.length !== 1 || b[0].rent !== 10000 || b[0].paid !== 2000) throw new Error('data lost ' + JSON.stringify(b)); }
  console.log('PASS', process.argv[2]); process.exit(0);
} catch (e) { console.error('FAIL', e.message); process.exit(1); }
