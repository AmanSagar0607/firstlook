# Firstlook — Task 03 design specification

Latest revision: monochrome light/dark console. Desktop groups the KPI strip, inverse priority finding and adjacent trend visualization, followed by compact sortable service comparison with relative error-rate bars. Mobile stacks the finding, KPIs, trends and table. PanelUI Web Stat and Table, Panelo Base UI Input, and the MIT-licensed Opensource UI segmented toggle implement the core interface. Existing API contracts and historical evidence are preserved.

Status: Proposed design for user review. Implementation starts in Task 04 after approval. Values in wireframes are independently verified examples from the supplied historical dataset. The application must source all values from the API.

## Product experience

The operations lead needs a justified investigation in ten minutes. The first viewport prioritizes the highest-ranked finding and its evidence. Overall metrics establish context. A service table and an interactive trend panel support comparison and investigation. Data coverage stays visible beside the metrics.

### Desktop wireframe (1440 × 900)

```text
┌──────────────────────────────────────────────────────────────────────────────────┐
│ firstlook.                                        Historical data · Oct 30, 2026 │
├──────────────────────────────────────────────────────────────────────────────────┤
│ Morning brief                           [Oct 1 – Oct 30 ▾] [All services ▾]      │
│ What needs your attention?                                     [Reset filters]  │
│ ┌──────────────────────────────────────────────────────────────────────────────┐ │
│ │ ATTENTION REQUIRED · Search                                 [Investigate →] │ │
│ │ Latency increased and error rate more than tripled                          │ │
│ │ 264 → 1,102 ms  (+317%)       0.84% → 2.70% (+1.85 pp)                      │ │
│ │ Median daily p95             Weighted error rate                            │ │
│ │ Oct 24–30 compared with Oct 17–23 · 7/7 days each                            │ │
│ └──────────────────────────────────────────────────────────────────────────────┘ │
│ ┌───────────────────────┬─────────────────────────┬───────────────────────────┐ │
│ │ Total requests        │ Weighted error rate     │ Validated recorded cost   │ │
│ │ 44,229,319            │ 0.379%                  │ $16,713.25                │ │
│ │ 239/240 observations  │ 167,518 failed requests │ 238/240 observations      │ │
│ └───────────────────────┴─────────────────────────┴───────────────────────────┘ │
│ Trends                           [Requests] [Error rate] [Cost] [Latency*]      │
│ ┌──────────────────────────────────────────────────────────────────────────────┐ │
│ │ Units ↑               actual 30-day chronological series                   │ │
│ │       │                     ── line with visible gaps                       │ │
│ │       └──────────────────────────────────────────────────────→ Date         │ │
│ └──────────────────────────────────────────────────────────────────────────────┘ │
│ Service performance (8)                                  [Search services]      │
│ Service / region        Requests       Error rate       Latest p95      Cost    │
│ Search                  ...            ...              ...             ...     │
│ Remaining 7 services, sortable columns, individual investigate actions          │
│ Data quality · 239/240 request observations                    [View details ▾]  │
└──────────────────────────────────────────────────────────────────────────────────┘
```

Latency is available only when a service is selected. Default trend tab is Error rate to connect the priority finding with the chart. On Investigate, select the service and display the metric most material to the finding: latency first when present, otherwise error rate, requests, or cost as applicable. For cost-efficiency findings display the daily cost-per-million-requests metric using the API trend field, not a dollar cost proxy.

### Mobile wireframe (390 × 844)

```text
┌────────────────────────────────┐
│ firstlook.         Historical │
│ Morning brief                  │
│ Oct 1–30, 2026                 │
│ [All services ▾] [Dates ▾]     │
│ [Reset filters]                │
│ ┌────────────────────────────┐ │
│ │ Attention required · Search│ │
│ │ Latency +317%              │ │
│ │ 264 → 1,102 ms             │ │
│ │ Error rate 0.84 → 2.70%     │ │
│ │ Oct 24–30 vs Oct 17–23      │ │
│ │ [Investigate Search →]      │ │
│ └────────────────────────────┘ │
│ Requests       44,229,319      │
│ Error rate         0.379%      │
│ Recorded cost    $16,713.25    │
│ Trends                        │
│ [Metric selector ▾]            │
│ [Responsive chart]             │
│ Service performance            │
│ [Search services]              │
│ [Table scrolls right →]        │
│ Data quality [View details ▾]   │
└────────────────────────────────┘
```

## Visual system

Calm operational interface, compact spacing and crisp typography. Use a centered 1280px maximum content area, 24–32px desktop gutters, 16px mobile gutters, no sidebar. One subtle border divides sections. Reserve orange/red for attention and deterioration. Use text and symbols alongside color. No decorative imagery is needed for this evidence-driven screen.

| Token | Value / rule |
| --- | --- |
| Canvas | #FAFAFA |
| Surface | #FFFFFF |
| Text | #18181B |
| Secondary text | #52525B |
| Muted text | #71717A |
| Border | #E4E4E7 |
| Interactive | #27272A |
| Attention | #9A3412 text on #FFF7ED |
| Deterioration | #B91C1C text on #FEF2F2 |
| Focus ring | #2563EB, 2px with offset |
| Typography | Geist Sans or system fallback; Geist Mono or system monospace for labels where useful |
| Sizes | 28px page title, 18px section headings, 26–30px KPI, 14px body/table, 12px secondary labels |
| Spacing | 4/8/12/16/24/32px; 40px controls; 48px minimum mobile touch targets when feasible |
| Radius | 8px surfaces, 6px controls, no heavy shadows |
| Motion | 150ms state transitions, reduced-motion respect, no count-up numbers |

Use CSS semantic variables and Tailwind utilities. Avoid external font fetches at runtime; system fallback is acceptable. Tabular numbers, thousands separators, USD units, percentage points (pp) for absolute changes, and explicit date labels. Keep full precision in API values. Format weighted rate to three decimals for headline, two to three for evidence, and costs to cents.

## Component choices

| Area | Design choice |
| --- | --- |
| Priority finding | Original alert section with compact evidence, explicit comparison period and investigate button |
| KPIs | PanelUI Web KPI Group reference: three aligned columns in one bordered strip; stacked rows below small breakpoint |
| Controls | shadcn/Base UI Select, Button, Input, Collapsible; native date fields with labels inside date panel |
| Service table | Panelo Records Table reference; use an eight-row semantic table with sticky service column on mobile, sorting and table-only search |
| Trend panel | Recharts line/area chart, one metric at a time; time axis and units; missing values remain gaps |
| Coverage | Expanding quality report with scoped counts and global source issue list |
| Icons | Lucide React, consistent 16–20px strokes |
| States | Skeleton, inline retryable error, empty range, insufficient comparison, no result for table search |

Panelo installation research on 2026-12-21:

- User provided `@panelo/tables-2-base` and `@panelo-pro/dashboard-pages-3-base`. Panelo's home page confirms that the `-base` suffix selects the Base UI edition. Confirm the free item resolves before installation. Reference: https://www.paneloui.com/
- Public registry pattern: `https://www.paneloui.com/r/{name}.json`. Review generated files, dependencies and item license before copying. Reference: https://www.paneloui.com/components/tables-2
- Pro Overview Analytics Dashboard requires a licensed account and private registry token. Panelo's license explicitly prohibits redistribution of Pro source in a public repository. Use the layout as inspiration for an original dashboard; do not install paid source into this public take-home. Free components are MIT-licensed. Reference: https://www.paneloui.com/legal/licence
- Do not install entire template or unrelated table features such as live presence, drag reorder, bulk selection, saved views or pagination. Eight rows fit one table. Reuse individual free components where justified, after Task 04 approval.
- No registry commands have been run during the design checkpoint. shadcn is not yet initialized in this repository.

### PanelUI Web (separate library)

The supplied https://panelui.dev/docs/web/ link refers to PanelUI's browser-specific React components, separate from its Expo package and from Panelo UI. It supports shadcn theme tokens and Tailwind 4. The [KPI Group](https://panelui.dev/docs/web/components/kpi) is a useful reference for the compact metric strip; [Stat](https://panelui.dev/docs/web/components/stat) is an alternative for individual metrics. Prefer copying just the free component source when needed, preserving attribution and checking compatibility. The documented KPI registry command is `npx shadcn@latest add https://panelui.dev/r/web/kpi.json`. No additional chart engine or animation package is required. Keep the planned Recharts trend panel.

## API-to-interface mapping

| UI | API field |
| --- | --- |
| Report period and filter options | `period`, `services` |
| Priority finding | `findings.items[0]`, `findings.previous/current` |
| Trend evidence | `latency`, `errorRate`, `traffic`, `costEfficiency` signals on finding |
| KPI strip | `summary.requests/errorRate/cost`, `summary.errors`, `summary.coverage` |
| Service table | `byService` requests, errorRate, latestLatency, cost, and optionally region from matching observations |
| Trend chart | `trends` date, requests, errorRate, cost, costPerMillionRequests, p95_ms, coverage |
| Quality | `quality.expected`, `quality.missing`, global `quality.issues/rawCount/acceptedCount` |

Use a type-only import of `DashboardResponse`. Keep the raw dataset and analytics module server-side. Filter controls fetch the selected scope. Browser search/sort affects displayed table only, without changing KPIs. No duplicate aggregation in the browser. Coverage denominators for a daily all-service trend are expected services per day, with the selected service denominator equal to one.

```mermaid
flowchart TD
    A[Open historical Morning Brief] --> B[Load dashboard API]
    B --> C{Response}
    C -->|Valid data| D[Priority finding and metric context]
    C -->|No observations| E[Empty range and reset]
    C -->|Request failure| F[Error and retry]
    D --> G[Investigate or choose service/date]
    G --> B
    D --> H[Inspect chart and table]
    H --> I[Open data quality details]
```

## Acceptance for Task 04 and 05

- Desktop and mobile layouts preserve finding → KPIs → trends → comparison → quality hierarchy.
- Keyboard access, labels, focus, readable contrast, no fake navigation. Table uses semantic headers and accessible sort indication. Chart offers summary text and accessible daily values.
- Show reporting dates and distinguish incomplete data from no detected findings. Use “No findings above thresholds” when comparison is valid and complete; show limitation when `incomplete` has entries. No current-health or root-cause claims.
- Investigate, service filter, date filter, reset, metric control, table search/sort and quality disclosure work. Avoid stale responses after filter changes.
- On empty range show an explicit empty state with reset and null values. On loading preserve structure. On error provide retry. Null displays as “Unavailable”/dash with accessible label, never zero.
- Verify actual API-driven rendering and all eight service rows, chronological chart gaps, keyboard interactions and mobile overflow after frontend integration.

## Review notes

Task 03 validates design against the live-tested backend contract and historical evidence. Calculated WCAG contrast ratios for the specified foreground/background pairs are 17.72:1 primary text, 7.41:1 secondary, 4.63:1 muted on canvas, 6.88:1 attention, 5.91:1 deterioration, and 5.17:1 focus ring on white. These are token-level calculations; actual rendered contrast and keyboard behavior require browser testing. Visual implementation, browser testing and component installation belong to subsequent tasks. No frontend source or dependencies changed in this checkpoint.
