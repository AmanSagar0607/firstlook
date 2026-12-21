# Firstlook

Firstlook is a historical operations dashboard for comparing service usage and investigating deterioration. Phase 1 delivers the backend. The dashboard interface is scheduled after backend review.

## Run locally

Use Node.js 22.19 or later and npm. Run `npm ci` once, then `npm run dev`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local development with Vite and the Cloudflare plugin |
| `npm run build` | Build the Worker and Static Assets |
| `npm run preview` | Run the built Worker locally with workerd |
| `npm test` | Test data policies, metrics, findings, and the route contract |
| `npm run test:workers` | Verify nine HTTP scenarios against the local production preview on port 4173 |
| `npm run lint` and `npm run typecheck` | Check the backend source |
| `npm run deploy` | Publish to Cloudflare after verification and explicit approval |

## API and data policies

`GET /api/dashboard?service=search&from=2026-10-24&to=2026-10-30` returns reporting dates, the service roster, filtered observations, totals, service summaries, trends, findings, and quality. Each parameter is optional. Dates are inclusive and intersect the observed period. Invalid dates, unknown services or parameters, repeated parameters, and reversed ranges return HTTP 400 with an error message. A valid range outside the dataset returns HTTP 200 with empty observations and null metrics.

The original JSON is bundled into the server module. Exact duplicates count once. Ambiguous service names, unexpected regions, and conflicting records for the same key are quarantined. Missing or invalid metrics are null. Negative cost may be a credit and is excluded from validated recorded cost. Quality issues preserve the original rows and cover the source dataset. Missing days and coverage counts apply to the requested scope. Overall error rate uses paired requests and errors. Costs are summed in cents. Daily p95 is provided for a selected service and is not aggregated across services.

Findings compare the last two seven-day periods in scope. Latency uses median daily p95 and triggers at a 50% increase. Error rate triggers at both a 50% relative increase and a 0.2 percentage point increase. Traffic changes trigger at a 30% change in either direction. Cost efficiency triggers at a 25% increase in cost per million requests, calculated using matching valid cost and request observations. Each comparison requires complete metric coverage in both windows. Service summaries include median daily p95 and request/error contributions relative to the filtered scope. Signals support investigation and do not establish a cause.

## Hosting

One Cloudflare Worker runs the App Router and API, while Workers Static Assets serves generated browser assets. Cloudflare's current default for a new project is vinext. OpenNext adapts the output of an existing Next.js build and is the fallback if a required feature proves incompatible. Firstlook had no existing Next.js dependencies to migrate. The initial Worker targets the Free plan with no storage, cache, or AI services and sampled Workers logs. Dynamic requests still count against Workers plan limits.

```mermaid
flowchart LR
    Browser -->|CSS and JavaScript| Assets[Workers Static Assets]
    Browser -->|Page and API requests| Worker[Cloudflare Worker]
    Dataset[Bundled source JSON] --> Validation[Normalize and report quality]
    Validation --> Analytics[Calculate metrics and findings]
    Analytics --> Worker
```

The backend uses Web APIs and a build-time JSON import. It requires no runtime filesystem access or account credentials for local checks. See [Cloudflare's Next.js guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/) and [Static Assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).

Codex audited the supplied data, compared hosting approaches, and implemented the backend with tests for user review.

Backend verification (Task 02) passed 19 unit tests, lint, typecheck, production build, and nine local Workers HTTP scenarios. To repeat the HTTP checks, build the app, start `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`, then run `npm run test:workers` in a second terminal.
