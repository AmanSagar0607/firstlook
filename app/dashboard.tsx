"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, Activity, AlertTriangle, CalendarDays, ChevronDown, Database, Search, RefreshCw } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DashboardResponse } from "../lib/dashboard";
import { Stat } from "panelui-web/stat";
import { Table } from "panelui-web/table";
import { Input } from "../components/panelo-ui/ui/input";
import { SegmentedToggleButton } from "../components/opensource-ui/segmented-toggle-button";
import { ServiceMap } from "./service-map";
import { DashboardDock } from "../components/opensource-ui/dashboard-dock";

const integer = (v: number | null) => v === null ? "—" : v.toLocaleString("en-US");
const percent = (v: number | null) => v === null ? "—" : v.toFixed(3) + "%";
const money = (v: number | null) => v === null ? "—" : v.toLocaleString("en-US", { style: "currency", currency: "USD" });
const dateLabel = (v: string | null) => v ? new Date(v + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) : "—";
const labels: Record<string, string> = { "auth-api": "Authentication", "payments-api": "Payments", search: "Search", notifications: "Notifications", reports: "Reports", "media-resize": "Media Resize", "web-gateway": "Web Gateway", ledger: "Ledger" };
const metrics = { requests: "Requests", errorRate: "Error rate", cost: "Recorded cost", p95_ms: "Latency", costPerMillionRequests: "Cost / million requests" } as const;
type Metric = keyof typeof metrics;
type Sort = "service" | "requests" | "errorRate" | "cost" | "latency";
const formatMetric = (metric: Metric, value: number | null) => metric === "errorRate" ? percent(value) : metric === "cost" || metric === "costPerMillionRequests" ? money(value) : metric === "p95_ms" && value !== null ? integer(value) + " ms" : integer(value);

function MetricStat({ label, value, description }: { label: string; value: string; description: string }) {
  return <Stat className="metric-stat"><Stat.Content>
    <Stat.Label>{label}</Stat.Label>
    <Stat.Value className="metric-value">{value}</Stat.Value>
    <Stat.Description className="metric-description">{description}</Stat.Description>
  </Stat.Content></Stat>;
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [service, setService] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [metric, setMetric] = useState<Metric>("errorRate");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("errorRate");
  const [ascending, setAscending] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (service) params.set("service", service);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/dashboard?" + params, { signal: controller.signal });
        if (!response.ok) throw new Error("Unable to load this reporting period. Check the selected dates.");
        const next: DashboardResponse = await response.json();
        if (!controller.signal.aborted) setData(next);
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load dashboard.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [service, from, to, retry]);

  function reset() {
    setService(""); setFrom(""); setTo(""); setMetric("errorRate"); setQuery("");
  }
  function backToServices() {
    setService("");
    setMetric("errorRate");
  }
  function investigate(id: string, nextMetric: Metric = "p95_ms") {
    setService(id); setMetric(nextMetric);
  }
  function changeSort(column: Sort) {
    setAscending(sort === column ? !ascending : column === "service");
    setSort(column);
  }
  const rows = (data?.byService ?? []).filter(row => (row.service + " " + labels[row.service]).toLowerCase().includes(query.toLowerCase())).sort((a, b) => {
    if (sort === "service") return (ascending ? 1 : -1) * a.service.localeCompare(b.service);
    const av = sort === "latency" ? a.latestLatency?.ms ?? null : a[sort];
    const bv = sort === "latency" ? b.latestLatency?.ms ?? null : b[sort];
    if (av === null) return bv === null ? 0 : 1;
    if (bv === null) return -1;
    return (ascending ? 1 : -1) * (av - bv);
  });
  const finding = data?.findings.items[0];
  const period = data?.findings.status === "compared" ? data.findings : null;
  const summary = data?.summary;
  const expected = data?.quality.expected ?? 0;
  const empty = data?.observations.length === 0;
  const availableMetrics = (Object.keys(metrics) as Metric[]).filter(key => key !== "p95_ms" || service);

  return (
    <>
      <header className="topbar"><div className="header-inner"><a className="brand" href="/" aria-label="Firstlook home"><Activity size={21}/><span>firstlook.</span></a><div className="header-tools"><span className="historical"><span className="status-dot"/> Historical data <span className="header-divider">·</span> Oct 2026</span><SegmentedToggleButton options={["Light", "Dark"]} selectedIndex={theme === "dark" ? 1 : 0} onChange={index => setTheme(index === 1 ? "dark" : "light")} aria-label="Color theme"/></div></div></header>
      <main className="shell">
        <div className="page-heading"><div><h1>Morning brief</h1><p className="subtle">Service usage and reliability</p></div>
          <div className="filters">
            <div className="field"><label htmlFor="service">Service</label><div className="select-wrap"><select id="service" value={service} onChange={event => { setService(event.target.value); if (!event.target.value && metric === "p95_ms") setMetric("errorRate"); }}><option value="">All services</option>{(data?.services ?? Object.keys(labels)).map(id => <option key={id} value={id}>{labels[id] ?? id}</option>)}</select><ChevronDown size={15}/></div></div>
            <div className="field"><label htmlFor="from">From</label><input id="from" type="date" value={from || ""} onChange={event => setFrom(event.target.value)} placeholder="Start date"/></div>
            <div className="field"><label htmlFor="to">To</label><input id="to" type="date" value={to || ""} onChange={event => setTo(event.target.value)}/></div>
            <button className="reset" onClick={reset} aria-label="Reset filters"><RefreshCw size={15}/> Reset</button>
          </div>
        </div>
        <div className="scope"><CalendarDays size={15}/> {data?.period.from ? `${dateLabel(data.period.from)} – ${dateLabel(data.period.to)}, 2026` : "Historical reporting period"} <span>·</span> {service ? labels[service] : "All services"} {loading && <span role="status">Updating…</span>}</div>
        {error ? <section className="notice error" role="alert"><AlertTriangle size={20}/><div><strong>Dashboard unavailable</strong><p>{error}</p></div><button className="button" onClick={() => setRetry(v => v + 1)}>Retry</button></section> : !data ? <section className="panel loading" role="status">Loading service observations…</section> : empty ? <section className="panel empty"><Database size={25}/><h2>No observations in this range</h2><p>Choose a different reporting period or reset filters.</p><button className="button" onClick={reset}>Reset filters</button></section> : (
          <div className={loading ? "content is-loading" : "content"} aria-busy={loading}>
            <section className={finding ? "finding" : "finding notice"} aria-label="Priority finding">
              <div className="finding-top"><span className="attention"><AlertTriangle size={15}/>{finding ? "Needs attention" : "Comparison summary"}</span>{finding && <span className="tag">{labels[finding.service]}</span>}</div>
              {finding ? <><div className="finding-main"><div><h2>{labels[finding.service]} {finding.latency && finding.errorRate ? "latency and error rate deteriorated" : finding.latency ? "latency increased" : finding.errorRate ? "error rate increased" : finding.traffic ? "traffic changed" : "cost efficiency declined"}</h2><p>{finding.suggestedInvestigation}</p></div><button className="button primary" onClick={() => investigate(finding.service, finding.latency ? "p95_ms" : finding.errorRate ? "errorRate" : finding.traffic ? "requests" : "costPerMillionRequests")}>Investigate <ArrowUpRight size={16}/></button></div>
                <div className="finding-evidence">{finding.latency && <div><small>MEDIAN DAILY P95</small><strong>{integer(finding.latency.previous)} <span>→</span> {integer(finding.latency.current)} ms</strong><span className="change">+{finding.latency.changePercent.toFixed(0)}%</span></div>}{finding.errorRate && <div><small>WEIGHTED ERROR RATE</small><strong>{finding.errorRate.previous.toFixed(2)}% <span>→</span> {finding.errorRate.current.toFixed(2)}%</strong><span className="change">+{finding.errorRate.changePoints.toFixed(2)} pp</span></div>}{finding.traffic && <div><small>REQUESTS</small><strong>{integer(finding.traffic.previous)} → {integer(finding.traffic.current)}</strong><span>{finding.traffic.changePercent.toFixed(1)}%</span></div>}{finding.costEfficiency && <div><small>COST / MILLION REQUESTS</small><strong>{money(finding.costEfficiency.previous)} → {money(finding.costEfficiency.current)}</strong><span className="change">+{finding.costEfficiency.changePercent.toFixed(1)}%</span></div>}</div>
                {period && <p className="comparison">{dateLabel(period.current.from)}–{dateLabel(period.current.to)} vs {dateLabel(period.previous.from)}–{dateLabel(period.previous.to)} · Complete metric windows</p>}</> : <><h2>{data.findings.status === "insufficient-period" ? "Insufficient comparison period" : "No findings above thresholds"}</h2><p> {data.findings.status === "insufficient-period" ? "Select at least 14 days to compare two seven-day windows." : "No supported change exceeded the configured thresholds."}</p></>}
              {!!data.findings.incomplete.length && <p className="comparison">Incomplete comparisons: {data.findings.incomplete.map(id => labels[id]).join(", ")}</p>}
            </section>
            <section className="kpis" aria-label="Summary metrics">
              <MetricStat label="Total requests" value={integer(summary!.requests)} description={`${summary!.coverage.requests}/${expected} observations`}/>
              <MetricStat label="Weighted error rate" value={percent(summary!.errorRate)} description={`${integer(summary!.errors)} failed requests`}/>
              <MetricStat label="Validated recorded cost" value={money(summary!.cost)} description={`${summary!.coverage.cost}/${expected} observations`}/>
            </section>
            <ServiceMap data={data} labels={labels} selected={service} onSelect={id => investigate(id)} onReset={backToServices}/>
            <section id="service-performance" className="panel services"><div className="section-header"><div><h2>Service performance <span className="count">{data.byService.length}</span></h2><p>Compare services in the selected period.</p></div><label className="search-field"><Search size={16}/><Input aria-label="Search services" placeholder="Search services" value={query} onChange={e => setQuery(e.target.value)}/></label></div><div className="table-scroll"><Table density="compact" striped><Table.Header><Table.Row>{([["service","Service"],["requests","Requests"],["errorRate","Error rate"],["latency","Latest p95"],["cost","Recorded cost"]] as const).map(([key,label]) => <Table.Head key={key} aria-sort={sort === key ? ascending ? "ascending" : "descending" : "none"}><button onClick={() => changeSort(key)}>{label}{sort === key && (ascending ? <ArrowUp size={13}/> : <ArrowDown size={13}/>)}</button></Table.Head>)}<Table.Head><span className="sr-only">Investigate</span></Table.Head></Table.Row></Table.Header><Table.Body>{rows.map(row => <Table.Row key={row.service}><Table.Cell><strong>{labels[row.service]}</strong><small>{row.service}</small></Table.Cell><Table.Cell>{integer(row.requests)}</Table.Cell><Table.Cell><div className="rate-cell"><span>{percent(row.errorRate)}</span><span className="rate-track" aria-hidden="true"><span style={{ width: (row.errorRate === null ? 0 : Math.min(100, row.errorRate / Math.max(0.001, ...data.byService.map(r => r.errorRate ?? 0)) * 100)) + "%" }}/></span></div></Table.Cell><Table.Cell>{row.latestLatency ? integer(row.latestLatency.ms) + " ms" : "—"}<small>{row.latestLatency ? dateLabel(row.latestLatency.date) : "Unavailable"}</small></Table.Cell><Table.Cell>{money(row.cost)}</Table.Cell><Table.Cell><button className="icon-button" aria-label={`Investigate ${labels[row.service]}`} onClick={() => investigate(row.service)}><ArrowUpRight size={17}/></button></Table.Cell></Table.Row>)}</Table.Body></Table>{!rows.length && <p className="no-results">No services match your search.</p>}</div></section>
            <section id="performance-trends" className="panel trends"><div className="section-header"><div><h2>Performance trends</h2><p>Daily observations · {service ? labels[service] : "All services"}</p></div><div className="metric-tabs" aria-label="Chart metric">{availableMetrics.map(key => <button key={key} aria-pressed={metric === key} onClick={() => setMetric(key)} className={metric === key ? "selected" : ""}>{metrics[key]}</button>)}</div></div>
              <div className="chart" role="img" aria-label={metrics[metric] + " over the selected reporting period"}><ResponsiveContainer width="100%" height="100%"><LineChart data={data.trends} margin={{ top: 15, right: 14, bottom: 5, left: 8 }}><CartesianGrid stroke="var(--grid-color)" vertical={false}/><XAxis dataKey="date" tickFormatter={dateLabel} tick={{ fontSize: 11, fill: "var(--muted-color)" }} tickLine={false} axisLine={false} minTickGap={24}/><YAxis tickFormatter={value => metric === "requests" && value >= 1000 ? (value / 1000).toFixed(0) + "k" : metric === "errorRate" ? value + "%" : metric === "cost" || metric === "costPerMillionRequests" ? "$" + value : String(value)} tick={{ fontSize: 11, fill: "var(--muted-color)" }} tickLine={false} axisLine={false} width={58}/><Tooltip contentStyle={{ background: "var(--surface-color)", borderColor: "var(--border-color)", color: "var(--text-color)", borderRadius: 6 }} labelStyle={{ color: "var(--text-color)" }} labelFormatter={value => dateLabel(String(value))} formatter={value => [formatMetric(metric, typeof value === "number" ? value : null), metrics[metric]]}/><Line dataKey={metric} type="linear" stroke="var(--chart-color)" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false}/></LineChart></ResponsiveContainer></div>
              <p className="chart-note">Missing values appear as gaps. Partial daily totals reflect available observations.</p>
              <details className="daily"><summary>View daily values</summary><div className="table-scroll"><table><thead><tr><th>Date</th><th>{metrics[metric]}</th></tr></thead><tbody>{data.trends.map(row => <tr key={row.date}><td>{dateLabel(row.date)}</td><td>{formatMetric(metric, row[metric])}</td></tr>)}</tbody></table></div></details>
            </section>
            <section className="panel quality"><details><summary><div className="quality-title"><Database size={19}/><div><h2>Data quality</h2><p>{summary!.coverage.requests}/{expected} request observations · {data.quality.issues.length} source issue flags</p></div></div><ChevronDown size={18}/></summary><div className="quality-body"><p>Selected period coverage: requests {summary!.coverage.requests}/{expected}, errors {summary!.coverage.errors}/{expected}, cost {summary!.coverage.cost}/{expected}, latency {summary!.coverage.latency}/{expected}.</p><p>Source data: {data.quality.acceptedCount} accepted of {data.quality.rawCount} raw observations. Source issues below apply to the entire dataset.</p>{data.quality.missing.map(row => <p key={row.date + row.service}>Missing observation — {row.service}, {dateLabel(row.date)}</p>)}<ul>{data.quality.issues.map((issue, index) => <li key={index}>{issue.reason} · source row {issue.index + 1}</li>)}</ul><p>Negative costs excluded pending clarification. Ambiguous service identity quarantined. Missing values retained.</p></div></details></section>
          </div>
        )}
        <footer>firstlook. <span>Historical service intelligence · Data through October 2026</span></footer>
        {data && !error && !empty && <DashboardDock canGoBack={Boolean(service)} onBack={backToServices}/>}
      </main>
    </>
  );
}
