# ADR-0034: Market simulation with rule-based bots for the demo

| | |
|---|---|
| **Status** | Accepted |
| **Date** | 2026-12-09 |
| **Deciders** | Product team |
| **Owner** | Web app |
| **Related** | [ADR-0021](0021-matching-neutrality.md), [ADR-0032](0032-unlock-payment-and-identity-check.md), [ADR-0033](0033-public-front-door-and-guided-onboarding.md), [Design](../design/README.md), [Use case A5](../architecture/02-use-case-and-screens.md) |

## Context

Archia is B2B, so an audience cannot try it themselves during a pitch. The Master Plan (§15) asks for a demo with several fictional companies and simulated lenders, with simulated parts clearly marked. The walkthrough with three seeded companies shows one loan at a time, but not how a market of many companies and lenders is expected to behave: how many offers a company gets, how far rates spread, how much is funded and what Archia earns.

## Decision

We will add a **market simulation** for the Archia team (platform operator) under **Simulation** (`/admin/simulation`), with three tabs:

1. **Market overview**: 24 fictitious companies (founding year, location, revenue, EBITDA margin, loan request, score) and 8 fictitious lenders with their criteria. One button starts the run.
2. **Live simulation**: company bots publish loan requests one after another; the matching engine finds the lenders whose criteria fit; lender bots pass or send an offer; the company pays the CHF 190 unlock, takes the cheapest offer, and the payout is confirmed. A diagram shows the request in focus; a feed shows every step with a timestamp. Pause, resume and reset.
3. **Results**: financing requested and secured, average offers per request, funded share, an offer comparison per company, first-year interest saved, and what each side paid (unlock fees, lender success fees, Archia revenue).

The bots are **simple rules, not AI agents**, so the run is cheap and works offline:

- **Matching:** amount within the lender's range, industry in its list (or all), score at least its minimum. The same kind of criteria lenders set in the marketplace.
- **Lender decision:** each lender has an appetite (the chance it makes an offer).
- **Pricing:** base rate + 0.05 points per score point below 80 + 0.07 points per year of term above four + up to ±0.3 points of noise, rounded to 0.05.
- **Company decision:** the lowest rate wins.
- **Fees:** the demo price book: CHF 190 unlock per company, lender success fee 0.75 % (min CHF 2,000, cap CHF 7,500).

The whole run is planned up front from a seed and played back on a clock in the browser (`web/lib/simulation.ts`). The same seed always gives the same run; **Run again** picks a new seed. Nothing is written to the services or databases, so the real demo data stays clean.

## Alternatives considered

| Option | Why not |
|---|---|
| LLM agents for companies and lenders | Slow and costly to run locally, not repeatable, and adds nothing the rules cannot show |
| Bots that call the real APIs | Fills the databases with hundreds of records, needs a running backend and a reset after each rehearsal, and a failure mid-pitch is hard to recover |
| Slides or a video | Not interactive; the team cannot pause and explain a step or answer "what if we run it again" |

## Consequences

**Positive:** the audience sees the whole market working in about one minute; numbers are plausible and repeatable; runs offline with no backend load; every screen says the market is simulated.

**Negative / trade-offs:** the simulation does not exercise the real services, so it proves the concept, not the code (the walkthrough and end-to-end tests do that). The pricing formula and appetites are illustrative assumptions, not market data; results must not be quoted as forecasts. The rules live in the web app and can drift from the marketplace's real matching; change both together.

## Compliance

`npm run typecheck`. Every simulation screen carries the note "Simulated market: fictitious companies and lenders follow simple fixed rules". The screens say "companies" and "lenders", not "bots".

## Revisit when

Real offer data exists (replace the pricing formula with observed spreads); the fee model changes (update `UNLOCK_FEE` and `successFee`); the team wants the simulation to drive the real services for a load test.
