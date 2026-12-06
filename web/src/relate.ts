// Loads Relate's WebAssembly build and fills an in-memory graph from data/seed.cypher,
// the same script that builds the committed store data/freeroute.rl.
// (Relate's WASM build opens only :memory: or opfs:// stores, not .rl files, so the page
// replays the seed instead of downloading the store.)
import init, { RelateDb } from '@relate/relate-wasm';
import wasmUrl from '@relate/relate-wasm/relate_bg.wasm?url';
import seed from '../../data/seed.cypher?raw';
import { splitStatements } from '../../lib/cypher.mjs';

export interface Envelope {
  columns: string[];
  rows: Record<string, unknown>[];
  error: string | null;
  execute_ms?: number;
  elapsed_ms?: number;
}

export class Graph {
  private constructor(private db: RelateDb, public loadMs: number, public statements: number) {}

  static async load(): Promise<Graph> {
    const t0 = performance.now();
    await init({ module_or_path: wasmUrl });
    const db = new RelateDb();
    const stmts = splitStatements(seed);
    for (const s of stmts) {
      const env = JSON.parse(db.execute(s, null)) as Envelope;
      if (env.error) throw new Error(`Seed statement failed: ${env.error}\n${s}`);
    }
    return new Graph(db, performance.now() - t0, stmts.length);
  }

  run(query: string, params: Record<string, unknown> = {}): Envelope {
    const env = JSON.parse(this.db.execute(query, JSON.stringify(params))) as Envelope;
    return env;
  }

  /** Convenience: one column of strings. */
  list(query: string, column: string): string[] {
    const env = this.run(query);
    if (env.error) throw new Error(env.error);
    return env.rows.map((r) => String(r[column]));
  }
}
