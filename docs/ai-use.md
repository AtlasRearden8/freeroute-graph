# Tools and AI use

This statement covers the Relate capabilities, third-party tools and AI tools the project uses, as the hackathon rules ask.

## Relate capabilities used

- **WebAssembly build** (`@relate/relate-wasm` 1.5.0): the web page runs Relate in the browser tab, loads the graph and answers every question with Cypher. No server.
- **Persistent single-file store** (`data/freeroute.rl`): built from `data/seed.cypher` with the Node binding (`@relate/relate` 1.5.0) by `npm run build:store`, or with the Relate CLI by `scripts/build-store.sh`.
- **Read-only opening of the store**: `npm run queries`, `npm run cypher` and `npm test` open the committed store read-only.
- **Cypher**: `MERGE`, `UNWIND`, pattern predicates, list comprehensions, `all()`, `UNION`, dates and durations.
- **Vector index and `SEARCH`**: `CREATE VECTOR INDEX` over a small capability vector on each model, and query 11 combines `SEARCH ... SCORE AS` with graph traversal in one statement.
- **MCP** (documented, optional): `docs/mcp-demo.md` shows `relate serve --mcp` over the same store.

## Third-party tools

All code is new, written for this hackathon from 2026-12-01. Open-source packages used: Relate (`@relate/relate`, `@relate/relate-wasm`, Apache-2.0), TypeScript and Vite. Fonts: Bluu Next by Jean-Baptiste Morizot, Velvetyne (SIL Open Font License, licence in `web/src/fonts/OFL-BluuNext.txt`) and Hanken Grotesk (SIL Open Font License, from the Fontsource npm package).

- Node.js to build and test the store; TypeScript and Vite for the web page.
- GitHub Actions and GitHub Pages for free hosting.
- No other runtime libraries. The graph view is hand-written SVG.

## AI use

- **Claude (Anthropic)** helped plan the project and wrote most of the code, the Cypher queries, the seed data and the docs, working from my plan and under my review.
- The seed data came from official provider pages. Claude read each page (fetched on 2026-12-01) and reported what it said; every offer stores the page it came from and the date it was read. Gaps are listed in `data/sources.md` instead of filled in.
- No AI model is called at runtime. The app makes no network calls besides loading its own files.

## Demo video

- **Footage**: screen recordings of the live site, captured with Playwright driving Chrome, and title cards I designed in HTML with the same Bluu Next and Hanken Grotesk fonts. Cut and mixed with ffmpeg. Claude wrote the recording and editing scripts.
- **Narration**: my own voice, generated with an ElevenLabs Professional Voice Clone trained on my own recordings. The script was written with Claude.
- No music, stock footage or third-party graphics.
