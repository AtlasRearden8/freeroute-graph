// End-to-end check, no browser needed:
// 1. opens the committed store data/freeroute.rl with Relate's Node binding,
// 2. loads Relate's WebAssembly build (the one the page uses) and replays data/seed.cypher,
// 3. runs every query in queries/ plus the graph-view queries on both,
// 4. fails if any query errors or if the store and the WASM graph disagree.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { splitStatements, paramsFor } from '../lib/cypher.mjs';
import { DEMO_PARAMS } from '../lib/params.mjs';

const require = createRequire(import.meta.url);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { Database } = require('@relate/relate');
const wasmDir = path.join(root, 'node_modules', '@relate', 'relate-wasm');
const { default: init, RelateDb } = await import(pathToFileURL(path.join(wasmDir, 'relate.js')).href);

let failures = 0;
const fail = (msg) => { failures++; console.error('FAIL', msg); };
const ok = (msg) => console.log('ok  ', msg);

// --- store (native) ---
const storePath = path.join(root, 'data', 'freeroute.rl');
if (!fs.existsSync(storePath)) fail('data/freeroute.rl is missing: run npm run build:store');
const native = Database.open(storePath, { readOnly: true }).connect();

// --- browser engine (WASM) ---
await init({ module_or_path: fs.readFileSync(path.join(wasmDir, 'relate_bg.wasm')) });
const wasm = new RelateDb();
const seed = fs.readFileSync(path.join(root, 'data', 'seed.cypher'), 'utf8');
for (const s of splitStatements(seed)) {
  const env = JSON.parse(wasm.execute(s, null));
  if (env.error) fail(`WASM seed statement failed: ${env.error}`);
}
ok('WASM build loaded the seed');

// Normalise values so native typed classes and WASM JSON compare equal.
const norm = (v) => JSON.parse(JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? Number(x) : x?.toString && x.constructor?.name?.startsWith('Cypher') ? x.toString() : x)));
const sortRows = (rows) => rows.map((r) => JSON.stringify(norm(r))).sort();

function both(name, query, params) {
  let a, b;
  try { a = native.query(query, params).rows; } catch (e) { fail(`${name} (store): ${e.message}`); return; }
  const env = JSON.parse(wasm.execute(query, JSON.stringify(params)));
  if (env.error) { fail(`${name} (WASM): ${env.error}`); return; }
  b = env.rows;
  if (JSON.stringify(sortRows(a)) !== JSON.stringify(sortRows(b))) {
    fail(`${name}: store and WASM disagree\n  store: ${JSON.stringify(sortRows(a)).slice(0, 300)}\n  wasm:  ${JSON.stringify(sortRows(b)).slice(0, 300)}`);
    return;
  }
  ok(`${name}: ${a.length} rows, store and browser engine agree`);
  return a;
}

both('graph counts', 'MATCH (n) RETURN labels(n)[0] AS label, count(*) AS n', {});
both('relationship counts', 'MATCH ()-[r]->() RETURN type(r) AS type, count(*) AS n', {});

const results = {};
for (const file of fs.readdirSync(path.join(root, 'queries')).filter((f) => f.endsWith('.cypher')).sort()) {
  const q = fs.readFileSync(path.join(root, 'queries', file), 'utf8');
  results[file] = both(file, q, paramsFor(q, DEMO_PARAMS));
}

// Graph-view queries used by the page
const gq = fs.readFileSync(path.join(root, 'web', 'src', 'graph-queries.ts'), 'utf8');
const pick = (n) => gq.split(`export const ${n} = \``)[1].split('`;')[0];
both('graph view: model', pick('MODEL_NEIGHBOURHOOD'), { name: DEMO_PARAMS.model });
both('graph view: offer', pick('OFFER_NEIGHBOURHOOD'), { name: DEMO_PARAMS.offer });
both('graph view: pay offers', pick('PAY_OFFERS'), {});
both('hero: routes for a model', pick('MODEL_ROUTES'), { name: DEMO_PARAMS.model });

// Data honesty checks
const unsourced = native.query("MATCH (o:Offer) WHERE o.source_url IS NULL OR o.verified_on IS NULL RETURN o.name AS n").rows;
unsourced.length ? fail(`offers without source or date: ${unsourced.map((r) => r.n)}`) : ok('every offer has source_url and verified_on');
const capNoSrc = native.query('MATCH ()-[e:CAN]->() WHERE e.source_url IS NULL RETURN count(e) AS n').rows[0].n;
capNoSrc ? fail(`${capNoSrc} capability edges without a source`) : ok('every capability edge has a source');

// A few expected answers (from the official pages read on 2026-12-01)
const expect = (cond, msg) => (cond ? ok(msg) : fail(msg));
expect(results['03-card-required.cypher']?.some((r) => r.offer === 'Cerebras Free Trial'), 'Cerebras trial is flagged as needing payment');
expect(!results['08-solo-founder.cypher']?.some((r) => r.provider === 'GitHub Models'), 'retired GitHub Models offer is excluded');
expect(results['07-card-only-providers.cypher']?.some((r) => r.provider === 'Mistral'), 'Mistral shows as pay-only for API use');
const stale = native.query(fs.readFileSync(path.join(root, 'queries', '06-stale-facts.cypher'), 'utf8'), { today: '2027-02-01' }).rows;
expect(stale.length === 11, `stale-facts query flags all 11 offers when today is 2027-02-01 (got ${stale.length})`);

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
