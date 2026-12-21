import assert from "node:assert/strict";

// Run against the local production preview on port 4173.
const endpoint = "http://127.0.0.1:4173/api/dashboard";

async function get(query, status) {
  const response = await fetch(endpoint + query, { signal: AbortSignal.timeout(5000) });
  assert.equal(response.status, status, query);
  return response.json();
}

const all = await get("", 200);
assert.equal(all.summary.requests, 44_229_319);
assert.equal(all.summary.errors, 167_518);
assert.equal(all.summary.cost, 16_713.25);
assert.equal(all.findings.items[0].service, "search");

const search = await get("?service=search&from=2026-10-24&to=2026-10-30", 200);
assert.equal(search.summary.requests, 1_564_182);
assert.equal(search.summary.errors, 42_156);
assert.equal(search.observations.length, 7);

const missing = await get("?service=web-gateway&from=2026-10-19&to=2026-10-19", 200);
assert.equal(missing.summary.requests, null);
assert.equal(missing.quality.missing.length, 1);

const empty = await get("?from=2027-01-01", 200);
assert.equal(empty.observations.length, 0);

for (const query of [
  "?service=Search", "?from=2026-02-30", "?from=2026-10-30&to=2026-10-01",
  "?service=search&service=ledger", "?foo=x",
]) {
  await get(query, 400);
}

console.log("9 local Workers HTTP scenarios passed.");
