# Let an AI assistant query the graph over MCP (optional)

Relate can serve a store as MCP tools. These commands come from Relate's docs (https://relatedb.ai/docs/guides/serve/mcp/). They need the Relate CLI, which this repo does not install for you:

```sh
curl -sSfL https://relatedb.ai/install.sh | bash
```

Serve the committed store read-only over stdio (for a desktop MCP client):

```sh
relate serve --mcp stdio --database ./data/freeroute.rl --read-only
```

Or over HTTP on localhost:

```sh
relate serve --mcp 8000 --database ./data/freeroute.rl --read-only
```

The HTTP server listens on `127.0.0.1:8000` and writes its token to `./data/freeroute.rl.auth-token` (git-ignored). A read-only server lists the `read_cypher` and `get_schema` tools.

Then ask your assistant something like: "Using read_cypher, which models can I use for vision without a card?" It can run the same queries as the page, for example `queries/02-no-card-by-capability.cypher`.
