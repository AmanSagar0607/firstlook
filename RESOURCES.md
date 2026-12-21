# Firstlook resources and stack decision

Research date: 2026-12-21. Documentation research only; no components installed, code evaluated, or application implemented. Recommendations are specific to Firstlook. Available page text was inspected; visual rendering and accessibility have not been tested. Unreadable sites are explicitly marked.

## Selected technology stack

| Concern | Decision | Reason |
|---|---|---|
| Application and API | Next.js App Router, TypeScript | One application with a GET route handler; no separate backend process |
| Styling | Tailwind CSS | Consistent responsive layout and project design tokens |
| UI primitives | shadcn/ui | Use a small coherent set of locally owned components; avoid combining competing UI systems |
| Charts | Recharts | Required stack; time-series charts with explicit missing observations |
| Validation | Zod | Validate unknown dataset input and API query parameters at the server boundary |
| Icons | Lucide React | One consistent icon family |
| Data | Immutable local copy of official JSON | Reproducible historical analysis without runtime dependency on the source host |
| Business logic | Pure TypeScript modules | Test validation, aggregation, coverage and findings independently of rendering |
| Tests | Vitest | Focus on data policy, reference totals, filtering and finding thresholds |
| Package manager | npm with committed lockfile | Familiar installation and reproducible dependency resolution |
| Quality checks | TypeScript, ESLint, tests, production build | Verify contracts, logic and integration |
| Hosting | Vercel optional, decide later | No hosting dependency for local operation |

Use compatible stable dependency versions together when implementation begins; none are pinned by this research. The repository currently contains documentation, so shadcn/ui is not already installed. Adding its minimal primitives is a proposed choice; if following the brief's 'if already available' literally, use semantic HTML and Tailwind instead. This does not change the rest of the stack.

Server flow: local raw JSON -> Zod validation -> explicit cleaning policy and issue report -> pure analytics -> GET /api/dashboard -> interactive dashboard. Keep data access and analytics on the server. Use client components for filters and charts. Native React state and URL search parameters are sufficient initially; add a fetching/state library only for a demonstrated need.

Product scope: a complete working historical operations dashboard, including real API integration, functional filters, evidence-backed findings, responsive behavior, quality disclosures, and loading/error/empty states. Authentication, databases, live ingestion and external AI remain outside the approved scope. Product quality does not require adding those services.

## Best components for Firstlook

| Product need | Recommended component/reference | Intended behavior |
|---|---|---|
| Priority finding | Custom semantic section using shadcn Alert/Badge/Button primitives | Service, deterioration, evidence windows, coverage and working investigate action; no social-card dependencies |
| KPI strip | Simple Tailwind layout, optional shadcn Card | Requests, weighted error rate, validated recorded cost with coverage; stable tabular numerals |
| Service filter | [shadcn Select](https://ui.shadcn.com/docs/components/select) | All services plus eight services; update all relevant API-driven sections |
| Service comparison | [shadcn Table](https://ui.shadcn.com/docs/components/table) | Eight readable rows; right-aligned numbers, clear units and dated latest latency; no pagination needed |
| Trend investigation | [shadcn Chart](https://ui.shadcn.com/docs/components/chart) with Recharts | Aligned latency and error-rate charts with separate units; show gaps; tooltip with date/value/coverage |
| Chart metric selection | shadcn Tabs or Toggle Group | Switch useful measures with explicit axis units; avoid mixing money, latency and requests on one scale |
| Data quality details | shadcn Collapsible or Accordion | Visible issue count and coverage; expand handling decisions and affected observations |
| Loading, error, empty | Skeleton, Alert, semantic empty section | Stable layout, actionable retry, distinguish empty results from failed requests |
| Optional date selection | Native date inputs first; shadcn Popover/Calendar if justified | Inclusive dates, validation, clear reset; complete keyboard flow |
| Optional service details | Sheet on desktop/mobile if needed | Focus management and close behavior; only after the main investigation flow works |
| Icons | [Lucide](https://lucide.dev/icons/) | Small consistent set for attention, filters, trends, calendar and expansion; pair meaning with text |

The official shadcn Chart documentation confirms Recharts composition. Match installed versions to current component code. The basic Table is sufficient for eight services; a data-grid engine is unnecessary initially.

## Highest-value secondary references

- [ReUI filters](https://reui.io/components/filters): reference for compact filter controls and active-filter presentation. Adapt only what the service/date workflow needs.
- [ReUI components](https://reui.io/components): React/Tailwind/shadcn examples for tables, alerts, empty states and controls. Select individual examples after checking dependencies and licensing.
- [Panelo overview](https://www.paneloui.com/components/dashboard-pages-3): dashboard composition reference. This specific template is marked Pro and requires a purchase; it is not a planned dependency. Replace sales content and decorative chart treatments with operational evidence.
- [Panelo records table](https://www.paneloui.com/components/tables-2): table interaction reference. Saved views, drag reordering and export exceed this project's initial needs. Check individual access terms before reuse.
- [Watermelon UI](https://ui.watermelon.sh/home): secondary React/Tailwind component catalog; do not mix multiple styling systems into the core interface.

## Complete supplied resource catalog

Repeated URLs were consolidated. 'Secondary' means potentially useful inspiration, not approved installation. A library's marketing description is not proof of accessibility, performance or license suitability for every component.

| Resource | Finding and Firstlook recommendation |
|---|---|
| [Rankflow Tweet Card](https://ui.rankflow.in/docs/components/tweet-card) | Unavailable through research tool; retain link without claiming component verification. A tweet card has no identified product need here. |
| [Magic UI Tweet Card](https://magicui.design/docs/components/tweet-card) | Verified social-post component using React Tweet; unsuitable for operational findings. |
| [SmoothUI](https://smoothui.dev/) | Animated React/shadcn components; optional restrained interaction reference after core functionality. |
| [Ori UI](https://oriui.app/) | Site explicitly targets Svelte 5/SvelteKit; inspiration only for this Next.js project. |
| [Aceternity UI](https://ui.aceternity.com/) | React/Tailwind/Motion library positioned around landing pages; low priority for this data-dense workflow. |
| [Origin UI NG](https://www.originui-ng.com/) | Angular/Zoneless components, explicitly unaffiliated with original Origin UI; do not install in React. |
| [Watermelon UI](https://ui.watermelon.sh/) | React component source; secondary controls/layout reference. Root and /home entries consolidated. |
| [Skiper UI](https://skiper-ui.com/) | Uncommon shadcn components with free/pro offerings; secondary interaction inspiration, no planned dependency. |
| [Magic UI](https://magicui.design/) | Animated React/TypeScript/Tailwind components; no need for number animations, marquees or effects in the morning brief. |
| [Chakra UI](https://chakra-ui.com/) | Alternative React component system; capable but not selected alongside shadcn/Tailwind. |
| [Ant Design](https://ant.design/) | Alternative React product UI system; do not introduce a second foundation for this small dashboard. |
| [shadcn/ui](https://ui.shadcn.com/docs/components) | Preferred primitive source; select only needed components. |
| [ReUI](https://reui.io/) / [components](https://reui.io/components) | Preferred secondary product-pattern resource. |
| [Cult UI](https://www.cult-ui.com/) | Animated shadcn components; secondary, with no core dependency planned. |
| [PanelUI](https://panelui.dev/) | Separate Expo and [React web catalog](https://panelui.dev/docs/web). Web KPI Group and Stat are relevant; evaluate only needed source components once frontend development is approved. |
| [Animate UI](https://animate-ui.com/) | Animated primitives for React UI systems; defer unless an interaction has a clear usability benefit. |
| [Liqui Design](https://liqui.design/) | Liquid-glass React components; visual treatment conflicts with Firstlook's restrained, readable evidence presentation. |
| [Opensource UI](https://opensourceui.in/) | React/Next.js copy-paste components; secondary source, inspect individual component fit. |
| [21st](https://21st.dev/) | Component/template discovery catalog; useful for finding patterns, verify original source and component dependencies before reuse. |
| [heyclicky](https://www.heyclicky.com/) | Site currently presents an AI desktop buddy product, not a dashboard component library. Branding inspiration only. |
| [Inspora](https://www.inspora.design/) | Curated visual design archive; use product/interface references, not component code. |
| [The Internet Designs](https://theinternetdesigns.com/) | Inspiration archive with dashboard/interface categories; useful for hierarchy research. |
| [Recent](https://recent.design/) | Design inspiration archive; secondary typography/layout exploration. |
| [beUI](https://beui.dev/) | Animated React components and charts; secondary, preserve Recharts as the project's chart foundation. |
| [Bencho](https://bencho.dev/) | Interactive React examples include filter chips and composed charts; interaction inspiration only initially. Duplicate entry consolidated. |
| [Panelo UI](https://www.paneloui.com/components) | Useful dashboard/table references; distinguish free access from individual Pro templates. |
| [UI Archives](https://uiarchives.com/) | Unavailable through research tool; retained, unverified. |
| [Negativ UI](https://ui.negativ.in/) | Unavailable through research tool; retained, unverified. |
| [Vector UI](https://www.vector-ui.com/) | Unavailable through research tool; retained, unverified. |

## Icons

| Resource | Decision |
|---|---|
| [Streamline](https://www.streamlinehq.com/) | Alternative icon catalog with free and other offerings; check selected asset terms. No additional icon system needed. |
| [Tabler Icons](https://tabler.io/icons) | Strong alternative outline family; use only if replacing Lucide consistently. Correct name is Tabler. |
| [HeroUI](https://heroui.com/) | React component library, not the Heroicons icon set. Alternative UI foundation, not selected. |
| [Heroicons](https://heroicons.com/) | SVG icons with React/Vue libraries; suitable alternative, but retain one family. |
| [Lucide](https://lucide.dev/icons/) | Selected for consistent operational interface icons. |

## Portfolios and other supplied links

- [palakonweb](https://palakonweb.in/): page returned no readable text; visual work was not verified. Repeated under 'Claude chats' in the supplied list, but it is the same URL, not an inspectable Claude conversation.
- [Matthew Hamilton work](https://www.matthewhamilton.dev/work): unavailable through research tool; retained for future visual review.
- [Prathm projects](https://prathm.me/projects): unavailable through research tool; retained for future visual review.

## Product design guardrails

[no-slop-ui](https://github.com/LeoStehlik/no-slop-ui) — UI review reference for clear actions, scannable tables and responsive layouts. Applied its hierarchy and clipping checks during local review; no external skill installed.

Use one visual system: calm neutral surfaces, strong typography, compact spacing, tabular numbers and restrained semantic color. Prioritize a readable finding, useful comparison and inspectable chart over decorative effects. Every visible control must work. Show historical dates, units, definitions and missing coverage. Pair chart evidence with text and a table; hover must not be the only way to understand a finding. Verify keyboard operation, contrast, responsive layouts and actual API behavior during implementation.

Before copying a component, check its license/access terms, React/Tailwind compatibility, transitive dependencies, keyboard behavior and reduced-motion support. No purchases, registry setup or package installation were performed during this research.
