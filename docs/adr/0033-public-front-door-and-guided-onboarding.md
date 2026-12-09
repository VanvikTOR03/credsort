# ADR-0033: Public landing page and guided, register-backed onboarding

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-12-09 |
| **Deciders** | Product team (meeting of 9 Dec 2026) |
| **Owner** | Web app |
| **Related** | [ADR-0018](0018-web-app-and-bff.md), [ADR-0020](0020-kyb-outsourced-via-port.md), [ADR-0025](0025-financial-data-pipeline.md), [Design](../design/README.md) |

## Context

The product is renamed Archia. Visitors used to land on a sign-in form with no explanation of the service. Sign-up was one long form, and the company typed its legal name, UID and legal form by hand, which is slow and error-prone. The loan request mixed sliders, a fixed set of data sources and the consent on one screen. The sign-up journey is the centre of the live demo.

## Decision

We will:

1. Serve a minimal public **landing page** at `/` for visitors: headline, one line of text, one Sign up button, Sign in top right. Signed-in users are redirected to their home as before.
2. Run company sign-up as a **three-step wizard** (find company, confirm details, create login) and the loan request as a **four-step wizard** (amount and term, purpose, financial figures, review), built from shared components (`components/Flow.tsx`). Each step has its own URL.
3. Look companies up in the **commercial register** through a BFF route, `GET /api/registry?q=`. In the prototype it answers from a fictitious list (`lib/registry.ts`); in production it calls Zefix with the same response shape. Eligibility (AG or GmbH, two closed financial years, active) is checked and explained at this step.
4. Offer **any financial data source** in the loan request (accounting software, Excel/CSV, annual report PDF, accountant, sample data). In the prototype all of them run the synthetic import through the real accounting pipeline, and the screen says so.
5. Add public **Privacy Policy** and **Terms of Use** pages, linked (underlined, new tab) from the sign-up consent.

## Alternatives considered

| Option | Why not |
|---|---|
| Keep sign-in as the entry page | Visitors don't learn what the service is or why to trust it |
| Call Zefix live already | Needs network during the demo and returns real companies; we want fictitious data only |
| Hide sources we cannot connect yet | The business model (v5) wants "any source, even Excel"; the demo must show the intended experience |
| Save loan drafts only in the browser | The marketplace already supports drafts without an assessment, so "Save and exit" stores a real draft |

## Consequences

**Positive:** a clear entry point with one action; fewer typing errors in company data; constraints are explained instead of failing at submit; one flow pattern for future wizards (lender onboarding, document requests).

**Negative / trade-offs:** the simulated sources could be mistaken for real integrations, so every simulated screen carries a note. The hero photo loads from Unsplash's CDN until it is saved locally. The identity service does not yet enforce one organisation per UID; production needs that check (with a claim flow for an already registered company).

## Compliance

`npm run build` type-checks the routes; the end-to-end tests still create companies through `/v1/organizations`. Review rule: new user-facing text uses "indicative", "matching lenders", "preliminary assessment".

## Revisit when

Zefix access is set up (replace the demo list); a second real accounting connector exists (replace the simulation for that source); the eligibility rules change after the open business-model decisions.
