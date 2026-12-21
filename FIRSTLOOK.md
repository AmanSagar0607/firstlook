# firstlook.

> Know what needs your attention.

**Category:** Decision-first operations intelligence  
**Status:** Proposed MVP for the ID8NXT Full-Stack Engineer take-home  
**Repository:** `firstlook`  
**Principle:** Decisions before dashboards.

## 1. Assignment and constraints

An operations lead has 30 days of usage data for eight services and ten minutes each morning. Build the page they open first. The assignment calls for a small API serving the data, a page displaying it, two or three actionable numbers, and a service filter. Notice and explain data rough edges. Optional extensions include date range and search, automatic findings, and a data-handling test.

Use Codex as the coding agent: ask it to read the brief and propose a plan, challenge its assumptions, review changes and verify results. Aim for roughly 60 minutes; core functionality takes precedence over extensions. Partial work is acceptable if the stopping point is explained. Provide a public repository and optionally a working deployment, one-command startup, clear documentation, and an honest account of agent usage and future improvements. Do not include secrets or employer-owned code. Be able to explain every part of the submission.

Dataset: https://hiring.id8devhub.com/datasets/service-usage.json

## 2. Product discovery

The problem is not displaying telemetry. It is reducing the time between opening a dashboard and deciding what to investigate. The proposed persona is an operations lead responsible for reliability, performance and spending, with limited time and imperfect data. This persona is inferred from the brief, not validated through interviews.

**Job to be done:** When I start my working day, I want to understand what changed, what needs attention and why, so I can prioritize investigations.

User questions: Is everything okay? What changed? Which service needs attention? What evidence supports that finding? Can I trust the numbers?

North star: time to identify a justified next investigation. Proposed UX target: identify the top finding in ten seconds, compare services within one minute, investigate within five minutes. These are design goals, not measured outcomes.

We considered a traditional analytics dashboard, a monitoring console and a decision-first morning brief. Choose the morning brief because it best matches the limited-time user journey while remaining feasible. Differentiation comes from correct analytics, evidence-backed findings, transparent data quality and intentional design, not feature count. Competitor design references: Vercel Observability (simplicity), Linear (hierarchy and density), Datadog (service investigation), Grafana (time-series comparison). These are inspiration, not requirements or claims of feature parity.

## 3. Scope and acceptance criteria

| Priority | Requirement | Acceptance criteria |
|---|---|---|
| P0 | Local dataset and small API | API returns validated observations or derived dashboard data; UI consumes API |
| P0 | Morning brief | Reporting period, actionable summary and clear hierarchy |
| P0 | Three KPIs | Requests, weighted error rate, validated recorded cost; correct under filters |
| P0 | Service filter | All services and individual services; consistent results across UI |
| P0 | Service comparison | Service name, requests, error rate, latest reported latency and cost |
| P0 | Data integrity | Preserve source; handle duplicates, nulls, ambiguous identities and negative costs explicitly |
| P0 | Startup | Document a single run command after dependency installation |
| P1 | Automatic findings | Calculated from data, with comparison periods and supporting evidence |
| P1 | Sparklines | Chronological trends; gaps are not zeroes |
| P1 | Date range and search | Inclusive dates; search narrows service table, with behavior clearly labeled |
| P1 | Quality report | Issues, handling and metric coverage visible |
| P1 | Tests | Critical validation and aggregation behavior verified |
| P2 | Detail drawer, dark mode, URL filters | Only if core is complete and time remains |

No authentication, database, external AI calls, live ingestion, separate backend service, Docker or complex infrastructure. No unsupported claims of uptime, SLA breaches, root cause, affected individual users or real-time health.

## 4. Dataset contract

Verified against the supplied JSON attachment: 241 raw rows, 30 days (2026-10-01 through 2026-10-30), four regions, eight intended services and nine raw service strings. Expected grain is one observation per date, service and region; 240 expected service-days for this dataset.

```ts
interface RawServiceRecord {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number;
}
interface ValidatedServiceRecord extends Omit<RawServiceRecord, 'cost_usd'> {
  cost_usd: number | null;
  qualityFlags: string[];
}
```

Runtime input is unknown until validated. Date must be a real ISO calendar date; requests/errors must be nonnegative integers with errors <= requests; latency must be finite and nonnegative or null; cost must be finite, with negative values flagged. Preserve original records and issue details. Use UTC/date-only comparisons, not local timezone conversions.

| Service | Display label | Region |
|---|---|---|
| auth-api | Authentication | ap-south-1 |
| payments-api | Payments | ap-south-1 |
| search | Search | ap-southeast-1 |
| notifications | Notifications | ap-south-1 |
| reports | Reports | eu-west-1 |
| media-resize | Media Resize | us-east-1 |
| web-gateway | Web Gateway | ap-south-1 |
| ledger | Ledger | ap-south-1 |

### Data quality policy

| Observation | Handling |
|---|---|
| Oct 5 media-resize null latency | Preserve null; other metrics remain usable |
| Oct 9 search cost -$130.28 | Preserve raw value, exclude from validated cost pending clarification; may be a legitimate credit |
| Oct 12 payments-api exact duplicate | Retain one copy |
| Oct 15 auth-api null latency | Preserve null |
| Oct 19 Payments-API ambiguous identifier | Quarantine; do not silently lowercase or reassign |
| Oct 19 web-gateway missing observation | Report missing coverage, not zero activity |
| Oct 25–26 out-of-order records | Sort chronologically |

The ambiguous Oct 19 row has 588,035 requests, 737 errors, 46 ms latency and $147.03 cost; it resembles web-gateway but cannot be proven to belong to it. The normal payments-api row exists on that date. Quarantine and negative-cost exclusion are proposed conservative policies, not confirmed business rules. Conflicting non-identical duplicate keys should be flagged rather than arbitrarily merged.

Expected accepted rows: 239. Request/error coverage 239/240 (99.58%), cost 238/240 (99.17%), latency 237/240 (98.75%). Accepted/raw ratio is 239/241, distinct from expected coverage. Missingness must be visible in charts and summaries.

## 5. Metrics and verified reference values

- Requests = sum of accepted requests.
- Errors = sum of accepted errors.
- Weighted error rate = sum(errors) / sum(requests) × 100, never average service rates.
- Validated recorded cost = sum of accepted nonnegative cost values; not necessarily net billed cost.
- Cost per million requests = valid cost / requests from the same cost-valid rows × 1,000,000.
- Latest p95 = latest valid daily p95 with its observation date; median daily p95 is a descriptive statistic, not an aggregate request-level percentile.
- Traffic/error share = service total / corresponding overall total × 100.
- Relative change = (current - baseline) / baseline × 100; error rate absolute change is in percentage points.
- Zero denominator or insufficient coverage returns null, not a fabricated zero. Round only for display. Sum money in cents where practical.

Recomputed from the supplied attachment using the policy above:

| Metric | Expected |
|---|---:|
| Requests | 44,229,319 |
| Errors | 167,518 |
| Weighted error rate | 0.37875% (approximately) |
| Validated recorded cost | $16,713.25 |

| Service | Requests | Errors | Validated cost USD | Median daily p95 ms |
|---|---:|---:|---:|---:|
| auth-api | 4,753,407 | 9,808 | 1083.92 | 97 |
| ledger | 1,856,519 | 3,743 | 1636.14 | 156 |
| media-resize | 1,478,782 | 12,276 | 2031.76 | 425 |
| notifications | 10,581,698 | 33,476 | 933.72 | 63 |
| payments-api | 2,450,938 | 10,091 | 2427.94 | 179.5 |
| reports | 318,140 | 3,109 | 1447.10 | 963.5 |
| search | 6,930,654 | 79,002 | 3314.21 | 259.5 |
| web-gateway | 15,859,181 | 16,013 | 3838.46 | 44 |

## 6. Insight engine

Anchor the default report to the latest dataset date, not today's date. Compare the latest seven calendar days against the preceding seven calendar days, per service. Use matched weekday windows to reduce weekly seasonality. For the full dataset these are Oct 24–30 and Oct 17–23. If a selected range cannot contain both windows, show insufficient comparison data rather than silently expanding the range. Proposed minimum coverage: six valid days in each seven-day window for latency/reliability; require complete windows for traffic totals or explicitly use matched days. For cost efficiency use matched cost-valid observations and disclose coverage.

Proposed configurable heuristics (not SLAs): latency median increases >=50%; weighted error rate increases >=50% relative and >=0.2 percentage points absolute; traffic changes >=30%; cost per million requests increases >=25%. Avoid division by zero; suppress findings when evidence is insufficient. Prioritize combined reliability and latency deterioration, then operational impact (failed requests), then other changes; deterministic tie-break by service ID. Show the evidence, windows, and suggested investigation, not a claimed diagnosis. Do not hardcode Search or any finding.

Verified Search comparison:

| Metric | Oct 17–23 | Oct 24–30 |
|---|---:|---:|
| Requests | 1,605,568 | 1,564,182 |
| Errors | 13,495 | 42,156 |
| Weighted error rate | 0.841% | 2.695% |
| Median daily p95 | 264 ms | 1,102 ms |

Search latency rises about 317%, error rate more than triples, and traffic falls about 2.6%. Oct 20 p95 is 225 ms; Oct 30 is 1,389 ms. Search contributes about 15.7% of traffic and 47.2% of errors across the full period. Suggest reviewing deployments, dependencies and infrastructure changes around Oct 21, without asserting causation. Reports has high typical latency; compare against its own baseline rather than label it unhealthy based on absolute latency. Weekend traffic reductions recur across services.

## 7. UX and design direction

Brand: **firstlook.** Tagline: Know what needs your attention. Calm, precise, minimal, product-led. Naming and trademark availability have not been checked.

Single primary page: Morning Brief. Top bar with wordmark and historical reporting date; compact date/service controls; priority finding with evidence and a service-filter action; three KPI cards; service table with sparklines; expandable data quality details. Optional focused service chart below or in a drawer. No fake navigation or nonfunctional buttons.

Suggested desktop wireframe:

```text
firstlook.                         Historical data · Oct 30
Morning brief                      [Date range] [All services]
What needs your attention
[Priority finding | Evidence | Investigate service]
[Total requests] [Weighted error rate] [Recorded cost]
Service performance                         [Search services]
Service | Requests | Error rate | Latest p95 | Trend | Cost
...
[Data quality · Coverage · View issues]
```

Design tokens: canvas #FAFAFA, surface #FFFFFF, text #18181B, attention #F97316, critical #DC2626. Use accessible darker foreground variants where needed. Geist Sans and Geist Mono (or local/system fallback); tabular numerals, compact spacing, restrained borders, semantic color with text labels, no gradients or decorative charts. Responsive layout, keyboard-accessible controls, visible focus, readable contrast, chart text alternatives. Loading, error, empty and insufficient-data states must be deliberate. Search filters table only unless explicitly labeled otherwise; date/service filters affect all relevant metrics and findings. Clear filters easily.

## 8. Technical architecture

Proposed stack: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Lucide, Recharts, Zod, Vitest, local JSON, Vercel optional. Reuse existing dependencies; avoid installing all UI components. No external runtime API needed. Keep raw data immutable, validate at server boundary, derive analytics with pure functions, expose a small API and render the response in UI. A single endpoint is sufficient.

Suggested structure (adapt to existing repo):

```text
firstlook/
  AGENTS.md
  FIRSTLOOK.md
  README.md
  data/service-usage.json
  app/page.tsx
  app/api/dashboard/route.ts
  components/dashboard/
  lib/data/validate.ts
  lib/analytics/metrics.ts
  lib/analytics/insights.ts
  lib/analytics/types.ts
  tests/
```

Proposed GET /api/dashboard?service=search&from=2026-10-01&to=2026-10-30. Omitted filters default to all services/full dataset. Validate unknown service and invalid/inverted dates (400); valid empty range returns an empty result with null rates. Response includes reporting period, service options, summary, service summaries, time series, findings and quality/coverage. Keep global quality issues distinguishable from filtered metric coverage. Use consistent typed contracts and avoid duplicated client/server calculations. No invented production security or scalability claims.

### Hosting decision

Cloudflare Workers replaces the earlier Vercel proposal. Use vinext for the Next.js App Router and API, and Workers Static Assets for browser assets. OpenNext remains a fallback if a required Next.js feature fails compatibility checks. Keep the dataset bundled server-side and validate with a local workerd production preview. See [README.md](README.md) for commands and the deployment approval gate. This design requires no D1, R2, KV, Workers AI, or Pages.

## 9. Skills and agent workflow

Reuse existing NoSlopSkills where available: Aman Sagar Product Engineer, Product Requirements, Aman Sagar Design Rules, Backend Data Integrity, Evidence First Debugging, Release Readiness. Proposed specialized skills (not yet created): Analytics Engineering, Dashboard Design Engineering, Rapid MVP Engineering, Business Logic Testing. Load only relevant skills per task; do not assume they are installed. If needed use project-local `.agents/skills/<name>/SKILL.md`. Avoid spending the implementation window building a skill framework.

AGENTS.md operating rules: read this context and original brief; inspect existing repo first; propose a concise plan before editing; prioritize working vertical slices; use actual data; never hardcode findings; keep analytics separate from UI; preserve source; avoid unnecessary dependencies and broad rewrites; verify critical behavior; report changed files, tests, blockers and tradeoffs concisely. No fabricated results or claims of completed work.

## 10. Timebox and verification

- 0–5 min: inspect repo, brief, data, propose plan.
- 5–15 min: validation, metrics, API and reference checks.
- 15–35 min: dashboard, KPIs, service filter, table, responsive layout.
- 35–45 min: deterministic findings and quality report; optional sparklines/date range.
- 45–55 min: tests, typecheck, lint, build and manual browser checks.
- 55–60 min: README, clean git status, public repo/deployment if feasible.

If behind schedule, drop P2 then optional P1 features. Keep the core working. Test exact duplicate removal, ambiguous row quarantine, null latency, negative cost, sorting, weighted rate, zero denominator, filtered totals, missing day coverage, Search detection and no false alert on stable high latency. Assert full dataset reference totals. Verify API error/empty states and UI filter behavior. Run actual project scripts (e.g. npm test, npm run lint, npm run build); record real results, not assumed passes. Check git diff and secrets before publication.

## 11. README and submission

README: product purpose, screenshot if available, prerequisites, install and one-command startup (e.g. `npm install` then `npm run dev`), API contract, data decisions, insight formulas/thresholds, tests, known limitations and one next improvement. Use the actual package manager/scripts in the repository. Public repo must include data only if assignment permits redistribution; otherwise document retrieval. Deployment is optional. Do not commit credentials.

Submission draft (adapt only after implementation): Firstlook is a decision-first operational dashboard that turns historical service telemetry into actionable metrics and evidence-backed findings. It makes data quality limitations explicit so an operations lead can prioritize investigations confidently.

Agent usage: describe what Codex was asked to do, what you changed or rejected, and what you verified, based on actual work. Future improvement: confirm service identities and billing semantics with the data owner and introduce configurable service-specific objectives or better historical baselines. Choose one improvement grounded in the finished implementation. Declare own work and ability to explain it only if true.

## 12. Current status and open decisions

Product discovery, proposed name, initial UX, scope and data audit are documented. Reference totals have been recomputed from the uploaded JSON. No implementation, tests, deployment, repository inspection or skill installation has been performed in preparing this file. The cleaning policies, detection thresholds, visual design, API shape and timebox are proposed decisions; validate with the brief and adjust as needed. The original assignment wording takes precedence over this context. Do not treat this document as proof of shipped functionality.

## 13. First Codex prompt

Read FIRSTLOOK.md and the original assignment brief. Inspect the existing repository and dataset. Use only relevant available skills. Propose a concise 60-minute implementation plan, identify assumptions and any conflicts with the brief, and prioritize the smallest working API-to-UI vertical slice. Verify the dataset reference values independently. Do not edit files yet; wait for my approval of the plan.
