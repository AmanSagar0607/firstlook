"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, Activity, AlertTriangle, CalendarDays, ChevronDown, Database, Search, RefreshCw } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, ReferenceArea, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import type { DashboardResponse } from "../lib/dashboard";
import { Stat } from "panelui-web/stat";
import { Table } from "panelui-web/table";
import { Input } from "../components/panelo-ui/ui/input";
import { SegmentedToggleButton } from "../components/opensource-ui/segmented-toggle-button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../components/ui/select";
import { DatePicker } from "../components/ui/date-picker";
import { ServiceMap } from "./service-map";
import { DashboardDock } from "../components/opensource-ui/dashboard-dock";

const integer = (v: number | null) => v === null ? "—" : v.toLocaleString("en-US");
const percent = (v: number | null) => v === null ? "—" : v.toFixed(3) + "%";
const money = (v: number | null) => v === null ? "—" : v.toLocaleString("en-US", { style: "currency", currency: "USD" });
const dateLabel = (v: string | null) => v ? new Date(v + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) : "—";
const labels: Record<string, string> = { "auth-api": "Authentication", "payments-api": "Payments", search: "Search", notifications: "Notifications", reports: "Reports", "media-resize": "Media Resize", "web-gateway": "Web Gateway", ledger: "Ledger" };
const metrics = { requests: "Requests", errorRate: "Error rate", cost: "Recorded cost", p95_ms: "Latency", costPerMillionRequests: "Cost / million requests" } as const;
type Metric = keyof typeof metrics;
type Sort = "service" | "requests" | "errorRate" | "cost" | "latency" | "delta" | "errorDelta" | "days";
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
  const [overview, setOverview] = useState<DashboardResponse | null>(null);
  const [service, setService] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [metric, setMetric] = useState<Metric>("p95_ms");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("delta");
  const [ascending, setAscending] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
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
        if (!controller.signal.aborted) {
          setData(next);
          if (!service) setOverview(next);
        }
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
    setService(""); setFrom(""); setTo(""); setMetric("p95_ms"); setQuery("");
  }
  function backToServices() {
    setService("");
    setMetric("p95_ms");
  }
  function investigate(id: string, nextMetric: Metric = "p95_ms") {
    setService(id); setMetric(nextMetric);
  }
  function changeSort(column: Sort) {
    setAscending(sort === column ? !ascending : column === "service");
    setSort(column);
  }
  const comparison = service ? overview ?? data : data;
  const rows = (comparison?.byService ?? []).map(row => {
    const signal = comparison?.findings.items.find(item => item.service === row.service);
    return { ...row, latency: signal?.latency?.current ?? null, delta: signal?.latency?.changePercent ?? null,
      errorDelta: signal?.errorRate?.changePoints ?? null, days: row.coverage.requests };
  }).filter(row => (row.service + " " + labels[row.service]).toLowerCase().includes(query.toLowerCase())).sort((a,b) => {
    if (sort === "service") return (ascending ? 1 : -1) * a.service.localeCompare(b.service);
    const av = a[sort], bv = b[sort];
    if (av === null) return bv === null ? 0 : 1;
    if (bv === null) return -1;
    return (ascending ? 1 : -1) * (av - bv);
  });
  const finding = data?.findings.items[0];
  const period = data?.findings.status === "compared" ? data.findings : null;
  const summary = data?.summary;
  const expected = data?.quality.expected ?? 0;
  const missingNote = data?.quality.missing.map(row => `${labels[row.service] ?? row.service}, ${dateLabel(row.date)}`).join("; ");
  const costExclusions = data?.observations.filter(row => row.cost_usd === null)
    .map(row => `${labels[row.service] ?? row.service}, ${dateLabel(row.date)}`).join("; ");
  const empty = data?.observations.length === 0;
  const latencyService = service || (finding?.latency ? finding.service : "");
  const activeMetric = metric === "p95_ms" && !latencyService ? "errorRate" : metric;
  const availableMetrics = (Object.keys(metrics) as Metric[]).filter(key => key !== "p95_ms" || latencyService);
  const chartRows = data?.trends.map(day => {
    if (activeMetric !== "p95_ms") return day;
    const readings = Object.fromEntries(data.observations.filter(row => row.date === day.date).map(row => [row.service, row.p95_ms]));
    return { ...day, ...readings, p95_ms: readings[latencyService] ?? null };
  }) ?? [];
  const windows = period && finding?.latency && activeMetric === "p95_ms" ? [
    { ...period.previous, name: "Previous", value: finding.latency.previous },
    { ...period.current, name: "Recent", value: finding.latency.current },
  ] : [];


  return (
    <>
      <header className="topbar"><div className="header-inner"><a className="brand" href="/" aria-label="Firstlook home"><Activity size={21}/><span>firstlook.</span></a><div className="header-tools"><span className="historical"><span className="status-dot"/> Historical data <span className="header-divider">·</span> Oct 2026</span><SegmentedToggleButton options={["Light", "Dark"]} selectedIndex={theme === "dark" ? 1 : 0} onChange={index => setTheme(index === 1 ? "dark" : "light")} aria-label="Color theme"/></div></div></header>
      <main className="shell">
        <div className="page-heading"><div><h1>Morning brief</h1><p className="subtle">Service usage and reliability</p></div>
          <div className="filters">
            <div className="field"><label htmlFor="service">Service</label><Select value={service} onValueChange={value => setService(value ?? "")} items={[{value:"",label:"All services"}, ...(data?.services ?? Object.keys(labels)).map(id => ({value:id,label:labels[id] ?? id}))]}><SelectTrigger id="service" className="filter-trigger"><SelectValue/></SelectTrigger><SelectContent className="filter-options"><SelectItem value="">All services</SelectItem>{(data?.services ?? Object.keys(labels)).map(id => <SelectItem key={id} value={id}>{labels[id] ?? id}</SelectItem>)}</SelectContent></Select></div>
            <div className="field"><label htmlFor="from">From</label><DatePicker id="from" value={from || overview?.period.from || ""} onChange={setFrom}/></div>
            <div className="field"><label htmlFor="to">To</label><DatePicker id="to" value={to || overview?.period.to || ""} onChange={setTo}/></div>
            <button className="reset" onClick={reset} aria-label="Reset filters"><RefreshCw size={15}/> Reset filters</button>
            {service && <button className="button" onClick={backToServices}>Back to all services</button>}
          </div>
        </div>
        <div className="scope"><CalendarDays size={15}/> {data?.period.from ? `${dateLabel(data.period.from)} – ${dateLabel(data.period.to)}, 2026` : "Historical reporting period"} <span>·</span> {service ? labels[service] : "All services"} {loading && <span role="status">Updating…</span>}</div>
        {error ? <section className="notice error" role="alert"><AlertTriangle size={20}/><div><strong>Morning Brief could not load</strong><p>{error}</p></div><button className="button" onClick={() => setRetry(v => v + 1)}>Retry loading data</button></section> : !data ? <div className="content" aria-busy="true"><div className="skeleton kpis"/><div className="skeleton finding"/><div className="skeleton trends"/><div className="skeleton services"/></div> : empty ? <section className="panel empty"><Database size={25}/><h2>No data for {labels[service] ?? "all services"} in {from || overview?.period.from || "the start"} – {to || overview?.period.to || "the end"}</h2><p>Choose a different reporting period or reset filters.</p><button className="button" onClick={service ? backToServices : reset}>{service ? "Back to all services" : "Reset filters"}</button></section> : (
          <div className={loading ? "content is-loading" : "content"} aria-busy={loading}>
            <section className={finding ? "finding" : "finding notice"} aria-label="Priority finding">
              <div className="finding-top"><span className="attention"><AlertTriangle size={15}/>{finding ? "Needs attention" : "Comparison summary"}</span>{finding && <span className="tag">{labels[finding.service]}</span>}</div>
              {finding ? <><div className="finding-main"><div><h2>{labels[finding.service]} {finding.latency && finding.errorRate ? "latency and error rate deteriorated" : finding.latency ? "latency increased" : finding.errorRate ? "error rate increased" : finding.traffic ? "traffic changed" : "cost efficiency declined"}</h2><p>{finding.suggestedInvestigation}</p></div><button className="button primary" onClick={() => service ? backToServices() : investigate(finding.service, finding.latency ? "p95_ms" : finding.errorRate ? "errorRate" : finding.traffic ? "requests" : "costPerMillionRequests")}>{service ? "Back to all services" : `Investigate ${labels[finding.service]}`} <ArrowUpRight size={16}/></button></div>
                <div className="finding-evidence">{finding.latency && <div><small>MEDIAN DAILY P95</small><strong>{integer(finding.latency.previous)} <span>→</span> {integer(finding.latency.current)} ms</strong><span className="change">+{finding.latency.changePercent.toFixed(0)}%</span></div>}{finding.errorRate && <div><small>WEIGHTED ERROR RATE</small><strong>{finding.errorRate.previous.toFixed(2)}% <span>→</span> {finding.errorRate.current.toFixed(2)}%</strong><span className="change">+{finding.errorRate.changePoints.toFixed(2)} pp</span></div>}{finding.traffic && <div><small>REQUESTS</small><strong>{integer(finding.traffic.previous)} → {integer(finding.traffic.current)}</strong><span>{finding.traffic.changePercent.toFixed(1)}%</span></div>}{finding.costEfficiency && <div><small>COST / MILLION REQUESTS</small><strong>{money(finding.costEfficiency.previous)} → {money(finding.costEfficiency.current)}</strong><span className="change">+{finding.costEfficiency.changePercent.toFixed(1)}%</span></div>}</div>
                {period && <p className="comparison">{dateLabel(period.current.from)}–{dateLabel(period.current.to)} vs {dateLabel(period.previous.from)}–{dateLabel(period.previous.to)} · Complete metric windows</p>}</> : <><h2>{data.findings.status === "insufficient-period" ? "Insufficient comparison period" : "No findings above thresholds"}</h2><p> {data.findings.status === "insufficient-period" ? "Select at least 14 days to compare two seven-day windows." : "No supported change exceeded the configured thresholds."}</p></>}
              {service && !finding && <button className="button" onClick={backToServices}>Back to all services</button>}
              {!!data.findings.incomplete.length && <p className="comparison">Incomplete comparisons: {data.findings.incomplete.map(id => labels[id]).join(", ")}</p>}
            </section>
            <section className="kpis" aria-label="Summary metrics">
              <MetricStat label="Total requests" value={integer(summary!.requests)} description={`${summary!.coverage.requests}/${expected} observations${missingNote ? " · Missing: " + missingNote : ""}`}/>
              <MetricStat label="Weighted error rate" value={percent(summary!.errorRate)} description={`${integer(summary!.errors)} failed requests`}/>
              <MetricStat label="Validated recorded cost" value={money(summary!.cost)} description={`${summary!.coverage.cost}/${expected} observations${missingNote ? " · Missing: " + missingNote : ""}${costExclusions ? " · Cost excluded: " + costExclusions : ""}`}/>
            </section>
            <ServiceMap data={data} labels={labels} selected={service} onSelect={id => investigate(id)} onReset={backToServices}/>
            <section id="service-performance" className="panel services"><div className="section-header"><div><h2>Service performance <span className="count">{comparison?.byService.length}</span></h2><p>{comparison?.period.from && comparison.period.to ? `${dateLabel(comparison.period.from)} – ${dateLabel(comparison.period.to)}` : "Reporting period"} · n/a means no comparison value was reported.</p></div><label className="search-field"><Search size={16}/><Input aria-label="Search services" placeholder="Search services" value={query} onChange={e => setQuery(e.target.value)}/></label></div><div className="table-scroll"><Table density="compact" striped><Table.Header><Table.Row>{([["service","Service"],["delta","p95 change"],["latency","Recent median p95"],["errorRate","Error rate"],["errorDelta","Error change"],["requests","Requests"],["cost","Recorded cost"],["days","Days seen"]] as const).map(([key,label]) => <Table.Head key={key} aria-sort={sort === key ? ascending ? "ascending" : "descending" : "none"}><button onClick={() => changeSort(key)}>{label}{sort === key && (ascending ? <ArrowUp size={13}/> : <ArrowDown size={13}/>)}</button></Table.Head>)}</Table.Row></Table.Header><Table.Body>{rows.map(row => <Table.Row key={row.service} aria-current={service === row.service || undefined}><Table.Cell><button className="service-link" aria-pressed={service === row.service} onClick={() => investigate(row.service)}>{labels[row.service]}</button></Table.Cell><Table.Cell>{row.delta === null ? "n/a" : <span className="change-value">+{row.delta.toFixed(0)}%</span>}</Table.Cell><Table.Cell>{row.latency === null ? "n/a" : integer(row.latency) + " ms"}</Table.Cell><Table.Cell>{percent(row.errorRate)}</Table.Cell><Table.Cell>{row.errorDelta === null ? "n/a" : <span className="change-value">+{row.errorDelta.toFixed(2)} pp</span>}</Table.Cell><Table.Cell>{integer(row.requests)}</Table.Cell><Table.Cell>{money(row.cost)}</Table.Cell><Table.Cell>{row.days}/{comparison?.trends.length}</Table.Cell></Table.Row>)}</Table.Body></Table>{!rows.length && <p className="no-results" role="status">No services match</p>}</div></section>
            <section id="performance-trends" className="panel trends"><div className="section-header"><div><h2>Performance trends</h2><p>Daily observations · {service ? labels[service] : "All services"}</p></div><div className="metric-tabs" aria-label="Chart metric">{availableMetrics.map(key => <button key={key} aria-pressed={activeMetric === key} onClick={() => setMetric(key)} className={activeMetric === key ? "selected" : ""}>{metrics[key]}</button>)}</div></div>
              <div className="chart" role="img" aria-label={metrics[activeMetric] + " over the selected reporting period"}><ResponsiveContainer width="100%" height="100%"><LineChart accessibilityLayer data={chartRows} margin={{ top: 15, right: 14, bottom: 5, left: 8 }}><CartesianGrid stroke="var(--grid-color)" vertical={false}/><XAxis dataKey="date" tickFormatter={dateLabel} tick={{ fontSize: 11, fill: "var(--muted-color)" }} tickLine={false} axisLine={false} minTickGap={24}/><YAxis tickFormatter={value => activeMetric === "requests" && value >= 1000 ? (value / 1000).toFixed(0) + "k" : activeMetric === "errorRate" ? value + "%" : activeMetric === "cost" || activeMetric === "costPerMillionRequests" ? "$" + value : activeMetric === "p95_ms" ? value + " ms" : String(value)} tick={{ fontSize: 11, fill: "var(--muted-color)" }} tickLine={false} axisLine={false} width={58}/>{windows.map(window => <ReferenceArea key={window.name} x1={window.from} x2={window.to} fill={window.name === "Recent" ? "var(--comparison-amber)" : "var(--muted-color)"} fillOpacity={0.15} label={{ value: window.name, position: "insideTop", fill: "var(--text-color)", fontSize: 11 }}/>)}<Tooltip filterNull={false} contentStyle={{ background: "var(--surface-color)", borderColor: "var(--border-color)", color: "var(--text-color)", borderRadius: 6 }} labelStyle={{ color: "var(--text-color)" }} labelFormatter={value => dateLabel(String(value))} formatter={(value, name) => [typeof value === "number" ? formatMetric(activeMetric, value) : "Missing", name === activeMetric ? metrics[activeMetric] : name]}/>{!service && activeMetric === "p95_ms" && data.services.filter(id => id !== latencyService).map(id => <Line key={id} dataKey={id} name={labels[id]} stroke="var(--muted-color)" strokeOpacity={0.35} dot={false} connectNulls={false} isAnimationActive={false}/>)}{windows.map(window => <ReferenceLine key={window.name} segment={[{ x: window.from, y: window.value }, { x: window.to, y: window.value }]} stroke="var(--text-color)" strokeDasharray="4 4" label={{ value: integer(window.value) + " ms", position: "top", fill: "var(--text-color)", fontSize: 11 }}/>)}<Line dataKey={activeMetric} type="linear" stroke="var(--chart-color)" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false}/></LineChart></ResponsiveContainer></div>
              <p className="chart-note">Missing values appear as gaps. Partial daily totals reflect available observations.</p>
              <details className="daily"><summary>View daily values</summary><div className="table-scroll"><table><thead><tr><th>Date</th><th>{metrics[activeMetric]}</th></tr></thead><tbody>{chartRows.map(row => <tr key={row.date}><td>{dateLabel(row.date)}</td><td>{formatMetric(activeMetric, row[activeMetric])}</td></tr>)}</tbody></table></div></details>
            </section>
            <section className="panel quality"><details><summary aria-label="Show data quality details"><div className="quality-title"><Database size={19}/><div><h2>Data quality</h2><p>{summary!.coverage.requests}/{expected} request observations · {data.quality.issues.length} source issue flags</p></div></div><ChevronDown size={18}/></summary><div className="quality-body"><p>Selected period coverage: requests {summary!.coverage.requests}/{expected}, errors {summary!.coverage.errors}/{expected}, cost {summary!.coverage.cost}/{expected}, latency {summary!.coverage.latency}/{expected}.</p><p>Source data: {data.quality.acceptedCount} accepted of {data.quality.rawCount} raw observations. Source issues below apply to the entire dataset.</p>{data.quality.missing.map(row => <p key={row.date + row.service}>Missing observation — {row.service}, {dateLabel(row.date)}</p>)}<ul>{data.quality.issues.map((issue, index) => <li key={index}>{issue.reason} · source row {issue.index + 1}</li>)}</ul><p>Negative costs excluded pending clarification. Ambiguous service identity quarantined. Missing values retained.</p></div></details></section>
          </div>
        )}
        <footer>firstlook. <span>Historical service intelligence · Data through October 2026</span></footer>
        {data && !error && !empty && <DashboardDock canGoBack={Boolean(service)} onBack={backToServices}/>}
      </main>
    </>
  );
}
