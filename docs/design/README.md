# Archia: brand, UX principles and the sign-up journey

State: 9 December 2026. CredSort is now called **Archia** (decided in the team meeting of 9 Dec 2026). This document records how the web app looks, why the screens behave the way they do, and the journey we show in the live demo.

> **Naming.** Everything a user sees says *Archia*. Internal identifiers keep the old name on purpose, so nothing breaks: the repository, Python package `credsort-common`, service names, database names, OpenAPI titles, demo email domains (`*.demo`, `credsort.demo`) and storage keys. Renaming those is a separate, mechanical change with no user value.

## 1. Brand (Corporate Identity, Dec 2026)

**Night blue with a lavender arc.** Serious, modern, connecting. The arc is the bridge between companies and lenders.

| Token | Hex | Used for |
|---|---|---|
| Primary | `#2D277F` | Buttons, links, focus ring, selected states, the wordmark |
| Arc (lavender) | `#9B76FA` | The logo arc, kickers, progress-bar gradient, focus glow |
| Deep | `#1A1650` | Body text (ink), dark surfaces, photo overlays |
| Light | `#F3F0FF` | Tinted fills, selected option cards, notes |
| Neutral | `#64748B` | Secondary text |

Status colours are the only other hues: green good, amber warning, red problem. They are never used for decoration.

**Type.** Manrope ExtraBold for titles and large numbers, Inter Regular for everything else. Both are self-hosted at build time with `next/font` (no request to Google at runtime).

**Logo.** The `Archia` wordmark in Manrope ExtraBold with the lavender arc above it, traced from the Corporate Identity sheet: it starts just right of the apex of the "A" and ends over the final "a". Use it as is; do not redraw the arc (the path in `Arc` is in em units and scales with the text). White version on dark surfaces. The app icon (favicon, `web/app/icon.svg`) is the white "A" under the arc on a primary rounded square. One component renders it everywhere: `Logo` in `web/components/Icon.tsx`.

**Gradients** (title 135° Deep → Primary → Arc; chapter radial) belong to slides. They are not used in the app; screens stay white and calm.

**Photography.** The landing page and sign-in use one photo of the Matterhorn at dusk (Unsplash, "Explore with Joshua", free Unsplash licence; attribution not required). A night-blue overlay keeps the headline readable (WCAG contrast) and ties the photo to the palette. Until the image is saved into `web/public`, it loads from Unsplash's CDN; without network the hero falls back to the Deep colour, so the demo still works offline.

## 2. UX principles (Norman, user-centred design)

How Don Norman's principles show up in concrete decisions:

| Principle | What we do | Where |
|---|---|---|
| **Visibility** | Every step says where you are ("2 of 3") and shows a segmented progress bar. Sign in is always top right. Every page except the landing page and each role's home has **Back** at the top (the previous page, or the parent page if opened directly). | Sign-up, loan request, landing header |
| **Feedback** | Selected cards get a filled border and a check mark; buttons show a spinner while working; an import shows a live progress bar; toasts confirm saves. | `Option`, `NextButton`, data step |
| **Constraints** | Continue stays disabled until the step is valid, with a hint that says what is missing. Inputs only accept what fits: the amount takes digits and formats itself (`250'000`), the UID formats itself (`CHE-123.456.789`). Ineligible companies are shown with the reason, not hidden. | All flows |
| **Mapping** | Back on the left, Continue on the right, in the same place on every step. Browser Back goes one step back, because each step has its own URL. | `FlowCard` |
| **Consistency** | One card, one header and one set of buttons for every flow; one wordmark; one set of tokens. | `components/Flow.tsx`, `globals.css` |
| **Affordance and signifiers** | Links are underlined (terms, privacy, "Edit"); option cards lift on hover; the drop zone has a dashed border. | Everywhere |
| **Error prevention and recovery** | Register lookup instead of typing; inline validation; "Save and exit" keeps a draft; terms open in a new tab so the form is not lost; sign-up progress survives a reload. | Sign-up, loan request |
| **Recognition over recall** | Type a few letters, pick the company from the list; the register fills legal form, seat and founding year; industry and size are suggested. | Sign-up step 1 and 2 |
| **Conceptual model** | Sign-up and loan request follow the real order of work: company, login, then amount, purpose, figures, send. The review step says plainly that matching lenders see the company and its full profile. | Sign-up, loan request |

Also: one primary action per screen; plain language (no jargon without explanation); targets at least 44 px high; keyboard and screen-reader support (WAI-ARIA combobox, radiogroups, `aria-live` progress); visible focus ring.

**Wording (legal review).** "Indicative offers", "matching lenders", "preliminary assessment", "indicative rate range". No "best rate" or "fair rate" promises (UWG). Example figures are labelled as examples.

## 3. The demo journey

```mermaid
flowchart LR
  L[Landing page] -->|Sign up| S1[1 Find your company]
  S1 --> S2[2 About your company]
  S2 --> S3[3 Create your account]
  S3 --> R1[Loan 1: amount and term]
  R1 --> R2[2: purpose]
  R2 --> R3[3: financial figures]
  R3 --> R4[4: check and send]
  R4 --> D[Loan request page: waiting for offers]
```

| Screen | Route | What the audience sees |
|---|---|---|
| **Landing** | `/` | Matterhorn photo, "Business loans, made simple and transparent", one line of text, one **Sign up** button. Logo left; top right **Sign in** (the only pill), then **About us** and **Documentation** as plain links underlined on hover. Nothing else. Signed-in users skip it. |
| **About us** | `/about` | One paragraph: who we are and what Archia does. |
| **Documentation** | `/documentation` | The two diagrams from the GitHub README: how it works, and the architecture. |
| **Sign-up 1 · Find your company** | `/signup` | Type "Muster": a dropdown lists companies from the commercial register (demo data) with UID, seat and legal form, like an address field. Arrow keys and Enter work. "Enter company details manually" as a fallback. |
| **Sign-up 2 · About your company** | `/signup?step=2` | Register facts read-only (legal form, UID, seat, founded, status); industry and size prefilled and editable. |
| **Sign-up 3 · Create your account** | `/signup?step=3` | First and last name, business email, password with show/hide, optional invitation code, and "I accept the <u>Terms of Use</u> and the <u>Privacy Policy</u>" with both underlined and opening in a new tab. |
| **Loan 1 · Amount and term** | `/sme/loans/new` | One text box for the amount (CHF 10'000 to 5'000'000, formatted while typing), a Term field showing the chosen years that opens an iOS-style scroll wheel (1 to 10 years) with Done, illustrative monthly instalment. |
| **Loan 2 · Purpose** | `?step=2` | Eight purpose cards with icons. |
| **Loan 3 · Financial figures** | `?step=3` | Choose a source: **Accounting software** (one choice that opens the plug-ins: bexio, Abacus, Banana, other software), Excel or CSV upload, annual report PDF (with AI consent), **Solid Pod** (pod address, read access you can revoke), ask your accountant, or sample data. |
| **Loan 4 · Check and send** | `?step=4` | Summary with Edit links per row; consent to share the company profile and all figures with matching lenders (companies must disclose everything to apply); Request offers. |

Lenders and accountants sign up on a single card (`/signup?type=lender`, `/signup?type=accountant`).

### Demo company register

`web/lib/registry.ts` holds 15 **fictitious** companies (no real names or UIDs) and stands in for Zefix. `GET /api/registry?q=` searches it, accent- and case-insensitive, by name or UID. Good demo searches:

| Type | Shows |
|---|---|
| `Muster` | Muster Metallbau AG (the demo company), Muster Holzbau GmbH, Muster Start GmbH |
| `Müller` | A sole proprietorship, marked *Not eligible* with the reason |
| `Muster Start` | Founded 2025: fewer than two closed financial years |
| `Alpstein` | In liquidation |
| `zurich` | Finds "Zürichsee Software GmbH" (accents ignored) |

The same company can be signed up more than once (the prototype does not enforce one organisation per UID), so rehearsals can reuse Muster Metallbau AG with a new email each time.

### What is simulated in the prototype

- **Company register:** the demo list above. Production: the Zefix REST API behind the same `/api/registry` shape.
- **Data sources:** every option in loan step 3 runs the same synthetic import ("muster" dataset) through the real accounting pipeline after a short pause. A note on the screen says so. The chosen source name is remembered in the browser and shown on the Finances page as "(simulated)". The real bexio OAuth adapter still exists in the accounting service ([ADR-0025](../adr/0025-financial-data-pipeline.md)).
- **Accountant request:** no email is sent; the accountant "answers" immediately.
- **Legal pages:** plain-language drafts for the prototype, to be reviewed by counsel.
- **Market simulation:** the Archia team's **Simulation** tab plays a whole market with rule-based bots (see below). It does not touch the services.

### Market simulation (Archia team demo)

Sign in → **Demo** → **Team** → **Archia Operations** → **Simulation**. Archia is B2B, so instead of letting the audience try it, we show how the market is expected to work ([ADR-0034](../adr/0034-market-simulation-for-the-demo.md)).

| Tab | What it shows |
|---|---|
| **Market overview** | 24 fictitious companies (searchable) and 8 fictitious lenders with their criteria. **Start simulation** opens the live view. |
| **Live simulation** | A company requests a loan, the matching engine finds lenders whose criteria fit, the lenders pass or send an offer, the company pays CHF 190 to unlock the names, picks the cheapest offer, the payout is confirmed. Diagram for the request in focus, live feed with timestamps, Pause and Reset. A run lasts about one minute (a new request every 2 seconds). |
| **Results** | Financing requested and secured, average offers per request, funded share, offer comparison per company, first-year interest saved, what companies and lenders paid and Archia's revenue. **Run again** plays a different market (new seed). |

The run keeps going while you switch tabs. The bots are simple rules (amount range, industries, minimum score, an appetite per lender, a pricing formula), not AI; the formula and numbers are illustrative assumptions, not market data.

## 4. Files

| Area | Files |
|---|---|
| Tokens, components, page styles | `web/app/globals.css` |
| Fonts, metadata, favicon | `web/app/layout.tsx`, `web/app/icon.svg` |
| Wordmark and app icon | `web/components/Icon.tsx` (`Logo`, `Arc`, `AppMark`) |
| Landing, About us, Documentation, legal pages, public header, sign-in layout | `web/app/page.tsx`, `web/app/about`, `web/app/documentation`, `web/app/privacy`, `web/app/terms`, `web/components/PublicChrome.tsx` |
| Flow building blocks | `web/components/Flow.tsx` |
| Sign-up and register search | `web/app/signup/page.tsx`, `web/components/CompanySearch.tsx`, `web/lib/registry.ts`, `web/app/api/registry/route.ts` |
| Loan request | `web/app/(app)/sme/loans/new/page.tsx`, `web/lib/client/sources.ts` |
| Market simulation | `web/lib/simulation.ts` (bots, plan, results), `web/components/Simulation.tsx`, `web/app/(app)/admin/simulation/` |

## 5. Open points

From the meeting of 9 Dec 2026, still to decide: the role of the CHF 190 fee (pay to apply or pay to unlock), minimum revenue, fiduciary incentive, lender subscription price, how much of Solid pods / TEE to show beyond the pitch, and whether *Archia* is final. The minimum loan is CHF 10'000 (team decision, 10 Dec 2026). The minimum amount in the loan request (`MIN` in the loan page) and the eligibility rules (`ineligible()` in `lib/registry.ts`) are one-line changes once decided.
