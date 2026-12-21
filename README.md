# Firstlook

Firstlook is a historical operations dashboard for comparing service usage and investigating deterioration. It provides a working responsive morning brief, filtered KPIs, service comparison, trends, and data quality disclosures using the supplied JSON.

**Live dashboard:** https://firstlook.amansagar0307.workers.dev/

## Run locally

Use Node.js 22.19 or later and npm. Run `npm ci --include=dev` once, then `npm run dev` (or `npm run dev:vinext`). The development server prints the localhost URL, normally port 5173. The same server runs the UI and API through the Cloudflare Vite plugin. No database, migrations, seeds, environment variables, or Cloudflare account credentials are required for local development.

For this machine's older default Node version, the verified temporary command is `npm exec --yes --package=node@22 -c 'npm run dev:vinext -- --host 127.0.0.1 --port 4173 --strictPort'`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local development with Vite and the Cloudflare plugin |
| `npm run dev:vinext` | Alias for the same local development server |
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

The production Worker was deployed from the validated build of commit `c351602` using Cloudflare's authenticated API and Static Assets upload session. Only the Worker and its assets were provisioned. For future CLI deployments, authenticate to the correct Cloudflare account and run `npm run deploy` after checks pass. The connected account's credentials were not stored in the repository.

Codex audited the supplied data, compared hosting approaches, and implemented the backend with tests for user review.

Backend verification (Task 02) passed 19 unit tests, lint, typecheck, production build, and nine local Workers HTTP scenarios. To repeat the HTTP checks, build the app, start `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`, then run `npm run test:workers` in a second terminal.

## Frontend and local readiness

The dashboard uses React, Tailwind CSS, Lucide icons, shadcn Base UI Select and Calendar/Popover date controls, Recharts, PanelUI Web Stat and compact Table, Panelo Base UI Input, and an adapted Opensource UI segmented theme switch. Only the needed PanelUI subpaths are imported from the installed package. MIT license notices for copied source are preserved in `components/panelo-ui` and `components/opensource-ui`. No paid template is included. Black-and-white light/dark themes pair priority evidence with the trend chart and rank services by error rate by default. Browser verification covered desktop, tablet and mobile widths, Search investigation, service search, date filtering, reset and color theme switching. The dependency audit reported zero vulnerabilities after updating the transitive fflate dependency to 0.7.5. The build emits dependency sourcemap and dynamic-import warnings.

Production verification confirmed HTTP 200 for the page and API, full reference totals, Search date-filtered totals, HTTP 400 for an invalid service, and browser rendering and investigation behavior at desktop and mobile widths.

## Submission draft

- Built a decision-first operations dashboard that uses historical service data to highlight deterioration, compare service metrics, and disclose data quality limitations.
- Used Codex to audit the data, plan the architecture, implement the backend and dashboard, and verify calculations and runtime behavior. Reviewed the work in checkpoints and changed hosting from Vercel to Cloudflare Workers.
- With more time, confirm the ambiguous service identity and negative cost accounting policy with the data owner.
