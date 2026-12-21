# Firstlook — submission and interview notes

## Submission

- Repository: https://github.com/AmanSagar0607/firstlook
- Live link: https://firstlook.amansagar0307.workers.dev/
- What did you build? Firstlook is an operations dashboard that turns 30 days of service usage into a prioritized morning brief. It highlights deterioration, lets the lead investigate individual services, and makes metric coverage and data quality visible.
- How did you use the coding agent? I directed Codex through dataset discovery, backend implementation, testing, design, and deployment checkpoints. I supplied the product requirements, selected Cloudflare Workers, reviewed component choices, and requested revisions to the UI and verification.
- What would you change with more time? I would confirm data identity and accounting semantics with the owner before introducing configurable service-specific baselines.
- Own-work declaration: personally review the implementation and confirm that you understand it, have followed the assignment's coding-agent rules, and have included no secrets or employer material.

## Explain the implementation

```mermaid
flowchart LR
  JSON[Bundled original JSON] --> Validation[Normalize and report issues]
  Validation --> Analytics[Pure metric and finding functions]
  Analytics --> API[Dashboard GET route]
  API --> Browser[Filterable React dashboard]
  Assets[Workers Static Assets] --> Browser
```

1. Why this dashboard? Ten minutes each morning is an attention constraint. Show strongest supported finding, totals, trends, and comparisons so the lead can choose an investigation.
2. Why one API? A 241-row immutable dataset is small; one GET response keeps metrics, observations and findings consistent. `app/api/dashboard/route.ts` validates service and inclusive dates. Invalid input returns 400; valid empty scope returns 200 with null metrics.
3. Why no database? There is no live ingest or write workflow in the assignment. Bundled JSON avoids runtime network dependencies and ensures reproducible results.
4. Why weighted error rate? Divide total valid failed requests by matching valid requests, then multiply by 100. Averaging per-service percentages would incorrectly give small and large services equal weight.
5. How did you handle bad data? Count exact duplicate once. Quarantine ambiguous casing because lowercasing creates a conflicting service/day and reassignment is unsupported. Preserve null latency and count other valid fields. Exclude negative cost from validated spending because it could be a credit. Sort dates, report missing days separately, and retain original source values in the issue report.
6. How are findings generated? Compare two seven-day calendar windows ending on the selected data's latest date. Compare median daily p95, weighted error rate, traffic and cost per million. Require complete metric coverage, guard zero denominators, use documented thresholds, prioritize combined reliability and latency deterioration, and show evidence. No runtime AI or hardcoded Search alert.
7. What does Search show? Oct 17–23 vs Oct 24–30: median daily p95 264 → 1,102 ms (+317.4%); weighted error rate 0.841% → 2.695% (+1.855 percentage points). 42,156 failed requests in last week. This indicates an investigation priority, not a proven cause.
8. Why do you avoid overall p95? Daily p95 percentiles cannot be combined into a request-level percentile without raw latency distributions. The median of daily p95 is explicitly labeled descriptive.
9. Why Cloudflare Workers and vinext? Cloudflare supports the App Router-compatible API and Vite runtime. One Worker handles dynamic requests and Static Assets serves built frontend resources. No D1, R2, KV or external model service.
10. How did you verify it? Vitest checks full reference totals, all eight services, malformed values, coverage, weighted denominators and comparison thresholds; HTTP smoke tests exercise actual local workerd; TypeScript, ESLint and production build verify code and packaging. Browser tests verify filters, search, layout and production API responses.

## Know the key files

- `service-usage.json`: untouched source dataset.
- `lib/dashboard.ts`: data validation, normalization, summaries, deterministic findings.
- `app/api/dashboard/route.ts`: validates query parameters and returns typed dashboard data.
- `app/dashboard.tsx`: rendering, client interaction and fetch cancellation when filters change.
- `tests/`: analytics, API and local Worker checks.
- `cloudflare.config.ts`: Worker entrypoint, assets binding and sampled observability.
- `README.md`: run commands, policy and verified deployment details.

## Facts to remember

241 raw rows; 239 accepted; 240 expected service-days. Requests 44,229,319; errors 167,518; weighted rate 0.3787488%; validated recorded cost $16,713.25. Coverage: requests/errors 239/240, cost 238/240, latency 237/240.

Use these notes to study the code and explain decisions in your own words. Do not claim you personally wrote or verified something that Codex did for you.
