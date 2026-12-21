# Firstlook design system

## Context and goals

Help operations leads move from a historical service overview to an evidence-based investigation. The policy dashboard reference informed the central entity, branching paths and evidence inspector. Firstlook edges represent observed service-to-region membership. The interface must label that relationship and must distinguish historical evidence from live conditions.

## Tokens and foundations

Use local Geist at 16px/24px and Geist Mono for metric values and region labels. Dense labels use 10–13px and section headings use 16.8px. Use the semantic surface, text, border, focus and attention tokens in `app/operations-map.css`. The light canvas uses the warm paper surface and dark mode uses the black base surface. The map must use theme-aligned surfaces, nodes and readable text in both light and dark modes. Use 4–18px spacing steps, 10–12px radii, and 200ms state transitions. Reduced motion must preserve all information.

## Component rules

| Component | Behavior and states |
| --- | --- |
| Theme and filters | Controls must have visible labels and work with keyboard, pointer and touch. Theme buttons must expose pressed state. Filters must show loading, error with retry, and empty states. |
| Service map | The portfolio core shows scoped requests. Region labels group services. Nodes show weighted error rate and must expose selection and focus. Click, tap, Enter or Space selects a service. Narrow screens show the same groups as a vertical list. |
| Evidence inspector | A finding must show the observed change and comparison dates. Incomplete periods must show the limitation. |
| Metrics, trends and table | Null metrics must display as unavailable or gaps. Sort buttons must expose direction. The table should scroll internally on narrow screens. |

## Accessibility and acceptance

- Normal text must meet 4.5:1 contrast. Focus indicators must meet 3:1 against adjacent colors.
- Tab must reach each service node and Enter and Space must select it. Node names must include the service and its rate or unavailable state.
- At 390px, services must stay within the viewport. Long names should wrap when needed and must remain available in the accessible label.

## Content and anti-patterns

Use concrete labels such as “Weighted error rate” and “Region unavailable.” The UI must avoid invented dependencies, health claims, decorative motion and unlabeled status colors. Use the existing API as the source of map data.

## QA checklist

The Morning Brief keeps the portfolio comparison in place while a service is selected. The table uses the latest all-services response and labels its reporting period. Dates in the filter control the selected charts and metrics. The UI displays comparison medians and deltas only where the API supplied them.

```mermaid
flowchart LR
  A[Morning Brief] -->|Select service| B[Same page with scoped metrics and chart]
  B -->|Back to all services| A
  A --> C[Portfolio comparison]
  B --> C
```

- [x] Verify page width at 390px in the default dark theme.
- [x] Select Search and verify scoped requests and the latency chart.
- [ ] Check the light theme on phone and exercise reset from the map.
- [ ] Verify keyboard focus and reduced motion.
- [x] Run lint, typecheck, tests and the Workers build.
