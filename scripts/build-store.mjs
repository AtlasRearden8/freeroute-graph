// Builds the persistent Relate store (data/freeroute.rl) from data/seed.cypher
// using Relate's Node.js binding (@relate/relate). Same result as:
//   relate query --database data/freeroute.rl --mode table < data/seed.cypher
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { splitStatements } from '../lib/cypher.mjs';

const require = createRequire(import.meta.url);
const { Database } = require('@relate/relate');

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const storePath = path.join(root, 'data', 'freeroute.rl');
const seed = fs.readFileSync(path.join(root, 'data', 'seed.cypher'), 'utf8');

for (const f of fs.readdirSync(path.join(root, 'data'))) {
  if (f.startsWith('freeroute.rl')) fs.rmSync(path.join(root, 'data', f), { recursive: true, force: true });
}

const db = Database.open(storePath);
const conn = db.connect();
const statements = splitStatements(seed);
for (const [i, stmt] of statements.entries()) {
  try {
    conn.query(stmt);
  } catch (err) {
    console.error(`Statement ${i + 1} failed:\n${stmt}\n\n${err.message}`);
    process.exit(1);
  }
}
const counts = conn.query(
  'MATCH (n) RETURN labels(n)[0] AS label, count(*) AS n ORDER BY label'
).rows;
const rels = conn.query('MATCH ()-[r]->() RETURN count(r) AS n').rows[0].n;
db.checkpoint();
db.close?.();
console.log(`Built ${path.relative(root, storePath)} from ${statements.length} statements.`);
for (const { label, n } of counts) console.log(`  ${label.padEnd(12)} ${n}`);
console.log(`  relationships ${rels}`);
