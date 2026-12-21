import source from "../service-usage.json";

const regions = {
  "auth-api": "ap-south-1", "payments-api": "ap-south-1",
  search: "ap-southeast-1", notifications: "ap-south-1",
  reports: "eu-west-1", "media-resize": "us-east-1",
  "web-gateway": "ap-south-1", ledger: "ap-south-1",
} as const;
export const services = Object.keys(regions) as (keyof typeof regions)[];
export type Service = (typeof services)[number];
export type Observation = {
  date: string; service: Service; region: string;
  requests: number | null; errors: number | null; p95_ms: number | null;
  cost_usd: number | null;
};

export function isService(value: string): value is Service {
  return Object.hasOwn(regions, value);
}

export function isDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function number(value: unknown, integer = false): number | null {
  return typeof value === "number" && value >= 0
    && (integer ? Number.isSafeInteger(value) : Number.isFinite(value)) ? value : null;
}

export function normalize(input: readonly unknown[]) {
  const issues: { index: number; reason: string; raw: unknown }[] = [];
  const grouped = new Map<string, { row: Observation; index: number; raw: unknown; signature: string }[]>();
  let previous = "";
  input.forEach((raw, index) => {
    const issue = (reason: string) => issues.push({ index, reason, raw });
    if (!raw || typeof raw !== "object") { issue("Invalid record"); return; }
    const r = raw as Record<string, unknown>;
    if (!isDate(r.date) || typeof r.service !== "string" || !isService(r.service)
      || r.region !== regions[r.service]) { issue("Invalid or ambiguous observation identity"); return; }
    if (r.date < previous) issue("Out-of-order observation");
    previous = r.date;
    const requests = number(r.requests, true);
    const reportedErrors = number(r.errors, true);
    const errors = requests !== null && reportedErrors !== null && reportedErrors <= requests ? reportedErrors : null;
    const row = { date: r.date, service: r.service, region: regions[r.service], requests, errors,
      p95_ms: number(r.p95_ms), cost_usd: number(r.cost_usd) };
    const key = row.date + "/" + row.service;
    const signature = JSON.stringify(Object.entries(r).sort(([a], [b]) => a.localeCompare(b)));
    const group = grouped.get(key) ?? [];
    if (group.some(item => item.signature === signature)) { issue("Exact duplicate"); return; }
    if (requests === null || errors === null) issue("Invalid request or error count");
    if (row.p95_ms === null) issue("Missing or invalid latency");
    if (row.cost_usd === null) issue("Unavailable or negative cost");
    group.push({ row, index, raw, signature });
    grouped.set(key, group);
  });
  const observations = [...grouped.values()].flatMap(group => {
    if (group.length === 1) return [group[0].row];
    for (const { index, raw } of group) issues.push({ index, raw, reason: "Conflicting observation" });
    return [];
  }).sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service));
  return { observations, issues };
}

export function summarize(rows: readonly Observation[]) {
  const paired = rows.filter(r => r.requests !== null && r.errors !== null);
  const pairedRequests = paired.reduce((sum, r) => sum + (r.requests ?? 0), 0);
  const errors = paired.reduce((sum, r) => sum + (r.errors ?? 0), 0);
  const costs = rows.flatMap(r => r.cost_usd === null ? [] : [Math.round(r.cost_usd * 100)]);
  const costPaired = rows.filter(r => r.cost_usd !== null && r.requests !== null);
  const costRequests = costPaired.reduce((sum, r) => sum + (r.requests ?? 0), 0);
  const costCents = costPaired.reduce((sum, r) => sum + Math.round((r.cost_usd ?? 0) * 100), 0);
  return {
    requests: rows.some(r => r.requests !== null) ? rows.reduce((sum, r) => sum + (r.requests ?? 0), 0) : null,
    errors: paired.length ? errors : null,
    errorRate: pairedRequests ? errors / pairedRequests * 100 : null,
    cost: costs.length ? costs.reduce((sum, cents) => sum + cents, 0) / 100 : null,
    costPerMillionRequests: costRequests ? costCents / 100 / costRequests * 1_000_000 : null,
    coverage: { requests: rows.filter(r => r.requests !== null).length, errors: paired.length,
      cost: costs.length, latency: rows.filter(r => r.p95_ms !== null).length },
  };
}

const dataset = normalize(source);

export function dashboard(service?: Service, start?: string, end?: string) {
  const { observations, issues } = dataset;
  const datasetStart = observations[0]?.date;
  const datasetEnd = observations.at(-1)?.date;
  const from = datasetStart && start && start > datasetStart ? start : datasetStart;
  const to = datasetEnd && end && end < datasetEnd ? end : datasetEnd;
  const selected = service ? [service] : services;
  const days: string[] = [];
  if (from && to) {
    for (const day = new Date(from); day.toISOString().slice(0, 10) <= to; day.setUTCDate(day.getUTCDate() + 1)) {
      days.push(day.toISOString().slice(0, 10));
    }
  }
  const rows = observations.filter(r => (!service || r.service === service)
    && (!from || r.date >= from) && (!to || r.date <= to));
  const summary = summarize(rows);
  return {
    period: { from: days[0] ?? null, to: days.at(-1) ?? null },
    services, observations: rows, summary, findings: findings(rows, days, selected),
    byService: selected.map(id => {
      const records = rows.filter(r => r.service === id);
      const latest = records.findLast(r => r.p95_ms !== null);
      const metrics = summarize(records);
      return { service: id, ...metrics, medianDailyP95: medianLatency(records),
        trafficShare: summary.requests && metrics.requests !== null ? metrics.requests / summary.requests * 100 : null,
        errorShare: summary.errors && metrics.errors !== null ? metrics.errors / summary.errors * 100 : null,
        latestLatency: latest ? { date: latest.date, ms: latest.p95_ms } : null };
    }),
    trends: days.map(date => {
      const daily = rows.filter(r => r.date === date);
      return { date, ...summarize(daily), p95_ms: service ? daily[0]?.p95_ms ?? null : null };
    }),
    quality: { issues, issueScope: "source-dataset", rawCount: source.length,
      acceptedCount: observations.length, expected: days.length * selected.length,
      missing: days.flatMap(date => selected.filter(id => !rows.some(r => r.date === date && r.service === id))
        .map(id => ({ date, service: id }))) },
  };
}

function medianLatency(rows: Observation[]) {
  const values = rows.flatMap(row => row.p95_ms === null ? [] : [row.p95_ms]).sort((a,b) => a-b);
  if (!values.length) return null;
  return (values[Math.floor((values.length - 1) / 2)] + values[Math.floor(values.length / 2)]) / 2;
}

export const FINDING_THRESHOLDS = {
  latency: 0.5, errorRate: 0.5, errorRatePoints: 0.2, traffic: 0.3, costEfficiency: 0.25,
};

function change(previous: number | null, current: number | null, threshold: number, absolute = false) {
  if (previous === null || previous <= 0 || current === null) return null;
  const relative = (current - previous) / previous;
  return (absolute ? Math.abs(relative) : relative) >= threshold
    ? { previous, current, changePercent: relative * 100 } : null;
}

export function findings(rows: Observation[], days: string[], selected: Service[]) {
  if (days.length < 14) return { status: "insufficient-period" as const, items: [], incomplete: [] };
  const previous = { from: days.at(-14)!, to: days.at(-8)! };
  const current = { from: days.at(-7)!, to: days.at(-1)! };
  const incomplete: Service[] = [];
  const items = selected.flatMap(service => {
    const select = (window: typeof previous) => rows.filter(r => r.service === service && r.date >= window.from && r.date <= window.to);
    const before = select(previous);
    const after = select(current);
    const a = summarize(before);
    const b = summarize(after);
    const oldLatency = a.coverage.latency === 7 ? medianLatency(before) : null;
    const newLatency = b.coverage.latency === 7 ? medianLatency(after) : null;
    if (a.coverage.errors < 7 || b.coverage.errors < 7 || oldLatency === null || newLatency === null ||
      a.coverage.cost < 7 || b.coverage.cost < 7) incomplete.push(service);
    const latency = change(oldLatency, newLatency, FINDING_THRESHOLDS.latency);
    const errorRate = a.coverage.errors === 7 && b.coverage.errors === 7 && a.errorRate !== null &&
      a.errorRate > 0 && b.errorRate !== null && b.errorRate >= a.errorRate * (1 + FINDING_THRESHOLDS.errorRate) && b.errorRate - a.errorRate >= FINDING_THRESHOLDS.errorRatePoints
      ? { previous: a.errorRate, current: b.errorRate, changePoints: b.errorRate - a.errorRate } : null;
    const completeTraffic = a.coverage.requests === 7 && b.coverage.requests === 7;
    const traffic = completeTraffic ? change(a.requests, b.requests, FINDING_THRESHOLDS.traffic, true) : null;
    const costEfficiency = completeTraffic && a.coverage.cost === 7 && b.coverage.cost === 7
      ? change(a.costPerMillionRequests, b.costPerMillionRequests, FINDING_THRESHOLDS.costEfficiency) : null;
    if (!latency && !errorRate && !traffic && !costEfficiency) return [];
    return [{ service, latency, errorRate, traffic, costEfficiency, failedRequests: b.errors,
      priority: latency && errorRate ? 3 : latency || errorRate ? 2 : 1,
      suggestedInvestigation: "Review deployments, dependency changes, and infrastructure changes during the comparison period." }];
  }).sort((a,b) => b.priority - a.priority || (b.failedRequests ?? 0) - (a.failedRequests ?? 0) || a.service.localeCompare(b.service));
  return { status: "compared" as const, previous, current, incomplete, items };
}

export type DashboardResponse = ReturnType<typeof dashboard>;
