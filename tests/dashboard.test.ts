import { describe, expect, it } from "vitest";
import { GET } from "../app/api/dashboard/route";
import { dashboard, normalize, summarize } from "../lib/dashboard";

describe("dashboard backend", () => {
  it("reproduces independently audited totals and flags the missing observation", () => {
    const result = dashboard();
    expect(result.observations).toHaveLength(239);
    expect(result.summary).toMatchObject({ requests: 44229319, errors: 167518, cost: 16713.25,
      coverage: { requests: 239, errors: 239, cost: 238, latency: 237 } });
    expect(result.summary.errorRate).toBeCloseTo(0.3787488, 6);
    expect(result.quality.missing).toEqual([{ date: "2026-10-19", service: "web-gateway" }]);
  });

  it("preserves independent fields and quarantines conflicting identities", () => {
    const row = { date: "2026-10-01", service: "search", region: "ap-southeast-1",
      requests: 10, errors: 1, p95_ms: null, cost_usd: -5 };
    const result = normalize([row, row, { ...row, service: "Search" }]);
    expect(result.observations).toHaveLength(1);
    expect(result.observations[0]).toMatchObject({ requests: 10, p95_ms: null, cost_usd: null });
    expect(result.issues.map(issue => issue.reason)).toContain("Exact duplicate");
    expect(normalize([row, { ...row, errors: 2 }]).observations).toEqual([]);
    expect(summarize([])).toMatchObject({ requests: null, errors: null, errorRate: null, cost: null });
    const weighted = normalize([row, { ...row, date: "2026-10-02", requests: 90, errors: 0 }]);
    expect(summarize(weighted.observations).errorRate).toBe(1);
  });

  it("finds deterioration from the observations and respects comparison boundaries", () => {
    expect(dashboard().findings.items[0]).toMatchObject({
      service: "search", latency: { previous: 264, current: 1102 }, failedRequests: 42156,
    });
    expect(dashboard("search", "2026-10-24").findings.status).toBe("insufficient-period");
  });

  it("validates query parameters, supports inclusive filters, and returns empty results", async () => {
    const get = (query: string) => GET(new Request("https://firstlook.test/api/dashboard?" + query));
    for (const query of ["service=Search", "from=2026-02-30", "from=2026-10-02&to=2026-10-01", "service=search&service=ledger", "foo=1"]) {
      expect(get(query).status).toBe(400);
    }
    const result = await get("service=search&from=2026-10-30&to=2026-10-30").json() as ReturnType<typeof dashboard>;
    expect(result.observations).toHaveLength(1);
    expect(result.trends[0]).toMatchObject({ date: "2026-10-30", p95_ms: 1389 });
    expect(await get("from=2027-01-01").json()).toMatchObject({ observations: [] });
  });
});
