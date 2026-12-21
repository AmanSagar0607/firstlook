import { describe, expect, it } from "vitest";
import raw from "../service-usage.json";
import { dashboard, findings, normalize, summarize, type Observation } from "../lib/dashboard";

const sample: Observation = {
  date: "2026-10-01", service: "search", region: "ap-southeast-1",
  requests: 1000, errors: 10, p95_ms: 100, cost_usd: 1,
};

describe("independent dataset references", () => {
  const expected = [
    ["auth-api", 4753407, 9808, 1083.92, 97],
    ["ledger", 1856519, 3743, 1636.14, 156],
    ["media-resize", 1478782, 12276, 2031.76, 425],
    ["notifications", 10581698, 33476, 933.72, 63],
    ["payments-api", 2450938, 10091, 2427.94, 179.5],
    ["reports", 318140, 3109, 1447.1, 963.5],
    ["search", 6930654, 79002, 3314.21, 259.5],
    ["web-gateway", 15859181, 16013, 3838.46, 44],
  ] as const;

  it.each(expected)("matches audited totals for %s", (service, requests, errors, cost, medianDailyP95) => {
    const filtered = dashboard(service);
    expect(filtered.summary).toMatchObject({ requests, errors, cost });
    expect(filtered.summary.errorRate).toBeCloseTo(errors / requests * 100, 10);
    expect(filtered.byService[0]).toMatchObject({ medianDailyP95, trafficShare: 100, errorShare: 100 });
    expect(filtered.observations.every(row => row.service === service)).toBe(true);
  });

  it("keeps the source intact, reports actual anomalies, and sorts observations", () => {
    const snapshot = JSON.stringify(raw);
    const result = normalize(raw);
    expect(JSON.stringify(raw)).toBe(snapshot);
    expect(raw).toHaveLength(241);
    expect(result.issues.map(issue => issue.reason)).toEqual(expect.arrayContaining([
      "Exact duplicate", "Invalid or ambiguous observation identity", "Unavailable or negative cost",
      "Missing or invalid latency", "Out-of-order observation",
    ]));
    expect(result.observations.map(row => row.date)).toEqual(result.observations.map(row => row.date).sort());
    expect(result.issues.find(issue => issue.reason === "Unavailable or negative cost")?.raw)
      .toMatchObject({ cost_usd: -130.28 });
  });

  it("keeps missing chart values null and separates source issues from selected coverage", () => {
    const gap = dashboard("web-gateway", "2026-10-19", "2026-10-19");
    expect(gap.trends[0]).toMatchObject({ requests: null, errors: null, cost: null, p95_ms: null });
    expect(gap.quality).toMatchObject({ expected: 1, issueScope: "source-dataset" });
    expect(gap.quality.missing).toHaveLength(1);
    expect(dashboard().trends.every(day => day.p95_ms === null)).toBe(true);
  });
});

describe("metric integrity", () => {
  it("rejects bad identities and preserves usable fields of malformed observations", () => {
    const result = normalize([null, [], { ...sample, date: "2026-02-30" },
      { ...sample, region: "unknown" }, { ...sample, requests: 10, errors: 11, p95_ms: -1 }]);
    expect(result.observations).toEqual([{ ...sample, requests: 10, errors: null, p95_ms: null }]);
    expect(summarize(result.observations)).toMatchObject({ requests: 10, errors: null, errorRate: null, cost: 1 });
  });

  it("uses paired denominators for error rate and cost efficiency", () => {
    const result = summarize([sample, { ...sample, requests: 9000, errors: null, cost_usd: null }]);
    expect(result).toMatchObject({ requests: 10000, errors: 10, errorRate: 1, costPerMillionRequests: 1000 });
    expect(summarize([{ ...sample, requests: 0, errors: 0 }])).toMatchObject({
      requests: 0, errors: 0, errorRate: null, costPerMillionRequests: null,
    });
  });
});

describe("comparison rules", () => {
  const days = Array.from({ length: 14 }, (_, index) => `2026-10-${String(index + 1).padStart(2, "0")}`);
  const stable = days.map(date => ({ ...sample, date, p95_ms: 1000 }));

  it("does not flag stable high latency", () => {
    expect(findings(stable, days, ["search"]).items).toEqual([]);
  });

  it("detects traffic and cost deterioration without service-specific logic", () => {
    const rows = stable.map((row, index) => ({
      ...row, service: "ledger" as const, region: "ap-south-1",
      requests: index < 7 ? 1000 : 2000, errors: index < 7 ? 10 : 20, cost_usd: index < 7 ? 1 : 3,
    }));
    expect(findings(rows, days, ["ledger"]).items[0]).toMatchObject({
      service: "ledger", traffic: { changePercent: 100 }, costEfficiency: { changePercent: 50 },
      latency: null, errorRate: null,
    });
  });

  it("suppresses incomplete comparisons and discloses cost-only missingness", () => {
    const rows = stable.map((row, index) => ({ ...row, cost_usd: index === 0 ? null : index < 7 ? 1 : 10 }));
    const result = findings(rows, days, ["search"]);
    expect(result.incomplete).toEqual(["search"]);
    expect(result.items).toEqual([]);
    expect(findings(stable.slice(1), days, ["search"]).incomplete).toEqual(["search"]);
  });
});
