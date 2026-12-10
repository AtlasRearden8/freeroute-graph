// Runs one Cypher statement against the committed Relate store, read-only,
// so you can inspect data/freeroute.rl without the web page.
// Usage: npm run cypher -- "MATCH (o:Offer) RETURN o.name, o.status LIMIT 5"
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Database } = require('@relate/relate');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const query = process.argv.slice(2).join(' ').trim()
  || 'MATCH (n) RETURN labels(n)[0] AS label, count(*) AS n ORDER BY label';

const conn = Database.open(path.join(root, 'data', 'freeroute.rl'), { readOnly: true }).connect();
try {
  const rows = conn.query(query, {}).rows;
  const flat = (v) => (Array.isArray(v) ? v.join('; ') : typeof v === 'bigint' ? Number(v) : v?.toString && v.constructor?.name?.startsWith('Cypher') ? v.toString() : v);
  console.table(rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, flat(v)]))));
  console.log(`${rows.length} rows from data/freeroute.rl (opened read-only)`);
} catch (err) {
  console.error(`Query failed: ${err.message}`);
  process.exit(1);
}
