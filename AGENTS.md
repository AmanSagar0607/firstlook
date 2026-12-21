# Firstlook — Engineering Instructions

## Mission

Build a decision-first operations intelligence dashboard that helps operations leads identify what needs attention.

## Operating rules

- Read the relevant project documentation before implementation.
- Load only skills relevant to the current task.
- Prioritize working functionality over architectural complexity.
- Use existing components and dependencies.
- Never fabricate metrics or hardcode operational findings.
- Preserve raw data and explicitly handle data quality issues.
- Keep business logic separate from UI components.
- Use deterministic, explainable analytics.
- Follow the established design system.
- Implement in small, independently verifiable steps.
- Test critical business logic before adding optional features.
- Avoid unnecessary file changes, repeated analysis and verbose explanations.
- Do not introduce authentication, databases or external services without approval.
- Report completed work, verification results and remaining blockers concisely.

## Code quality, documentation and updates

- Use strict TypeScript, descriptive names, small focused functions and explicit shared contracts. Avoid unexplained constants, unsafe casts and unnecessary abstractions.
- Write comments for non-obvious reasoning, data policies and tradeoffs; avoid comments that merely repeat the code.
- Keep validation and analytics independently testable. Verify meaningful behavior, boundary cases and failure paths.
- Document why major technologies and implementation approaches were chosen, including relevant alternatives and limitations, so the author can explain the work.
- Keep the README and a concise decision/collaboration log accurate as implementation changes. Record actual user decisions and verification results only.
- Use Mermaid diagrams to explain architecture, data flow and important interactions. Update affected diagrams whenever those flows change.
- With every implementation update, concisely report what changed, why, verification results and remaining blockers; include or reference the relevant Mermaid diagram. Do not create redundant diagrams for routine changes.
- Make small, focused Git commits at verified milestones, with clear messages explaining the change and its purpose. Inspect staged changes for secrets and unrelated files before committing. Do not push without authorization.

## Definition of done

- Runs with one documented command.
- Meets the assignment's core requirements.
- Displays accurate, actionable metrics.
- Handles malformed and missing data transparently.
- Includes meaningful tests.
- Contains no secrets or employer-owned code.
- Every architectural decision is explainable.
