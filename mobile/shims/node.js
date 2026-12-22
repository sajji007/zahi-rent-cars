export default { join: (...a) => a.join('/'), dirname: () => '/', readFileSync() { throw new Error('no files here'); } };
export const fileURLToPath = () => '/', promisify = f => (...a) => new Promise((ok, no) => f(...a, (e, r) => e ? no(e) : ok(r)));
