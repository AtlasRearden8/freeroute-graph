// Shared helpers used by the Node scripts and the browser app.

/** Split a .cypher script into statements: drop // comment lines, split on ';' at line end. */
export function splitStatements(text) {
  const body = text
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
  return body
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Pick the $params a query uses from a pool of values. */
export function paramsFor(query, pool) {
  const out = {};
  for (const [k, v] of Object.entries(pool)) {
    if (new RegExp('\\$' + k + '\\b').test(query)) out[k] = v;
  }
  return out;
}
