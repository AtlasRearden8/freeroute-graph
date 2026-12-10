# FreeRoute Graph

**Which free AI APIs can I actually use, and what's the catch?** FreeRoute Graph puts free AI offers into a graph (providers, models, offers, limits and signup requirements) and answers questions about them with Cypher, using **[Relate](https://relatedb.ai)**, Neo4j's embedded graph database, running inside your browser.

**Live demo:** https://atlasrearden8.github.io/freeroute-graph/ (runs entirely in your browser)

Every offer carries the official page it came from and the date it was checked, so every answer shows its source. Built for the Relate by Neo4j hackathon.

## Try it in two minutes

1. **No install:** open the [live demo](https://atlasrearden8.github.io/freeroute-graph/) and click any question. Relate's WebAssembly build answers it inside your browser tab.
2. **On your machine:** `npm install && npm run dev` (Node.js 18 or newer), then `npm test` to check the committed store and the browser engine agree.
3. **Inspect the persistent store:** `npm run cypher -- "MATCH (o:Offer) RETURN o.name, o.kind, o.status"` runs any Cypher against `data/freeroute.rl`, read-only.

No account, API key or paid service is needed anywhere.

## Use case

Students, solo founders and hobbyists on a $0 budget want to call an AI model without handing over a card. The free offers exist, but the catch (a card on file, a daily cap, prepaid credits, a programme that quietly ended) is spread across dozens of provider pages. FreeRoute Graph answers "where can I run this model without paying, and what's the catch?" in one place, and shows the page behind every answer.

![FreeRoute Graph: pick a model and see every free offer for it, with its catch (card, caps, credits), the source page and the check date. Below, the graph of how the model connects.](docs/screenshot.png)

## Run it (one command)

Node.js 18 or newer:

```sh
npm install && npm run dev
```

Open the address Vite prints (usually http://localhost:5173). The page loads Relate's WebAssembly build, builds the graph in the tab and shows the first answer. Nothing runs on a server and you need no account or API key.

Other commands:

| Command | What it does |
|---|---|
| `npm test` | Opens the committed store `data/freeroute.rl`, loads the WASM build, runs all 11 queries on both and checks they agree |
| `npm run queries` | Prints every query's answer from the committed store |
| `npm run cypher -- "<query>"` | Runs your own Cypher against the committed store, read-only |
| `npm run build:store` | Rebuilds `data/freeroute.rl` from `data/seed.cypher` |
| `npm run build` | Builds the static site into `dist/` |

## What you can ask

| # | Question | File |
|---|---|---|
| 1 | Where can I run this model without paying? | `queries/01-no-card-routes.cypher` |
| 2 | Which free models can do this task (chat, code, vision, embeddings, tool use, speech)? | `queries/02-no-card-by-capability.cypher` |
| 3 | Which offers need a card, a paid plan or prepaid credits? | `queries/03-card-required.cypher` |
| 4 | How many free requests a day can each model get? | `queries/04-daily-budget.cypher` |
| 5 | If a model's free cap runs out, what shares its capabilities? | `queries/05-fallback.cypher` |
| 6 | Which facts are more than 30 days old? (pick any "today" to test) | `queries/06-stale-facts.cypher` |
| 7 | Which providers have no way in without paying? | `queries/07-card-only-providers.cypher` |
| 8 | What can a solo founder with no website, VC or money use? | `queries/08-solo-founder.cypher` |
| 9 | Which single offer opens the most models? | `queries/09-widest-offer.cypher` |
| 10 | Show your work: every fact behind one offer, with its source | `queries/10-show-your-work.cypher` |
| 11 | Match what I need: vector search plus graph traversal in one statement | `queries/11-capability-match.cypher` |

The page also has a graph view of any model or offer, and a box to run your own Cypher against the whole graph.

## How it uses Relate, and why

**Mode:** single file (`data/freeroute.rl`) for the persistent store, plus in memory in the browser.

**Why this mode:** the single file is the graph a judge can open and inspect, and it travels with the repo. The browser copy means anyone can try every question with no install, no server and no key. Relate's WASM build can't open `.rl` files, so the page rebuilds the identical graph from `data/seed.cypher`, and `npm test` proves both give the same answers.

**What the graph models:** free AI offers as relationships. The catch is usually a relationship too: an offer that `REQUIRES` a card, `HAS_LIMIT` a daily cap, or `COVERS` only some models. See [The graph](#the-graph).

- **In the browser:** `web/src/relate.ts` loads `@relate/relate-wasm`, creates an in-memory database and replays `data/seed.cypher`. Every button runs one of the `.cypher` files above with `RelateDb.execute`, and the page shows Relate's own execution time.
- **Persistent store:** `data/freeroute.rl` is a single-file Relate store built from the same seed with `@relate/relate` (Node) or the Relate CLI (`scripts/build-store.sh`). It is committed so you can open it directly. Relate's WASM build opens only `:memory:` and `opfs://` stores, not `.rl` files, so the page rebuilds the identical graph from the seed; `npm test` proves the store and the browser engine give the same answer to every query.
- **Hybrid retrieval:** a `VECTOR INDEX` over each model's capability vector. Query 11 finds the closest models with `SEARCH ... SCORE AS score` and then walks the graph to free offers and their sources, in one Cypher statement.
- **MCP (optional):** `docs/mcp-demo.md` shows `relate serve --mcp` over the committed store so an AI assistant can query it.

## Where the data lives

- `data/seed.cypher`: the whole graph as readable Cypher, the single source of truth.
- `data/freeroute.rl`: the persistent Relate store built from it (`npm run build:store`). Open it with `npm run cypher`, `npm run queries`, the Relate CLI or the MCP server.
- In the browser: an in-memory Relate database, rebuilt from the seed each time the page loads. Nothing is saved or sent anywhere.
- `data/sources.md`: every provider page read, with the date and what it did or didn't confirm.

## The graph

```
(Provider)-[:SERVES {model_id}]->(Model)-[:CAN {source_url}]->(Capability)
(Offer)-[:FROM]->(Provider)
(Offer)-[:COVERS]->(Model)
(Offer)-[:HAS_LIMIT]->(Limit {kind, value, unit, model?})
(Offer)-[:REQUIRES]->(Requirement {kind, pay})
```

`Offer` properties: `name`, `kind` (`free_tier`, `credit_program`, `trial`, `paid_tier`, `retired`), `status`, `url`, `source_url`, `verified_on`, `page_updated`, `notes`.

Current data: 9 providers, 19 models, 11 offers, 25 limits, 110 relationships, all read from official pages on 2026-12-01. See [`data/sources.md`](data/sources.md) for every page, what it said and what it didn't confirm.

## Keeping it honest

- An offer only goes in after its official page has been read; the page and date are stored on the node.
- A capability is stored only when a page states it.
- Unknowns stay unknown. If a page doesn't give a number, there is no `Limit` node, and the offer's `notes` say so.
- Retired offers stay in the graph with `status: 'retired'` and never appear as a route.
- No personal data, keys or account details are stored.

Free tiers change often. Check the linked page before you rely on an answer.

## Project layout

```
data/seed.cypher          the graph, as Cypher
data/freeroute.rl         the persistent Relate store built from it
data/sources.md           every page read, with dates and gaps
queries/*.cypher          the 11 questions
scripts/                  build-store, run-queries, cypher, test
web/                      the page (index.html, src/*.ts)
docs/ai-use.md            tools and AI use statement
docs/mcp-demo.md          optional MCP server
.github/workflows/pages.yml  free GitHub Pages deploy
```

## Built for the hackathon

All of this project was written for the Relate by Neo4j hackathon, starting on 2026-12-01; no earlier code is reused. It uses these open-source packages: Relate (`@relate/relate`, `@relate/relate-wasm`), TypeScript and Vite. How AI was used is in [`docs/ai-use.md`](docs/ai-use.md).

## Licence

Apache-2.0. Relate is also Apache-2.0.
