// Opens the committed Relate store read-only and runs every query in queries/.
// Usage: node scripts/run-queries.mjs [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { paramsFor } from '../lib/cypher.mjs';
import { DEMO_PARAMS } from '../lib/params.mjs';

const require = createRequire(import.meta.url);
const { Database } = require('@relate/relate');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const asJson = process.argv.includes('--json');

const db = Database.open(path.join(root, 'data', 'freeroute.rl'), { readOnly: true });
const conn = db.connect();
const out = {};
let failed = 0;
for (const file of fs.readdirSync(path.join(root, 'queries')).filter((f) => f.endsWith('.cypher')).sort()) {
  const q = fs.readFileSync(path.join(root, 'queries', file), 'utf8');
  const params = paramsFor(q, DEMO_PARAMS);
  try {
    const rows = conn.query(q, params).rows;
    out[file] = rows;
    if (!asJson) {
      console.log(`\n== ${file}  ${JSON.stringify(params)}  (${rows.length} rows)`);
      console.table(rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Array.isArray(v) ? v.join('; ') : v]))));
    }
  } catch (err) {
    failed++;
    console.error(`\n!! ${file} failed: ${err.message}`);
  }
}
if (asJson) console.log(JSON.stringify(out, null, 2));
if (failed) process.exit(1);
