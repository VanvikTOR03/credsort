import type { Metadata } from "next";
import { PublicHeader } from "@/components/PublicChrome";
import { BackLink } from "@/components/ui";

export const metadata: Metadata = { title: "Documentation" };

const FLOW = [
  "Connect accounting",
  "Score and profile",
  "Request offers: full profile shared",
  "Matching lenders send offers",
  "Pay CHF 190 to unlock names, compare, choose",
  "Lender confirms payout",
  "14-day window to report a problem",
];
const SERVICES = ["Identity", "Accounting", "Intelligence", "Marketplace", "Billing", "Advisory", "Notification", "Audit"];
const ON_BROKER = new Set(["Accounting", "Intelligence", "Marketplace", "Billing", "Notification", "Audit"]);

/** Documentation: the two diagrams from the GitHub README (how it works, architecture). */
export default function Documentation() {
  return (
    <>
      <PublicHeader />
      <main className="legal docs">
        <BackLink fallback="/" />
        <h1>Documentation</h1>

        <h2>How it works</h2>
        <ol className="dg-flow" aria-label="How it works">
          {FLOW.map((s) => <li key={s}>{s}</li>)}
        </ol>

        <h2>Architecture</h2>
        <div className="dg-arch" role="img" aria-label="Browser to the web app and BFF, which calls eight services. Services exchange events through a message broker; Accounting connects to the bexio API.">
          <div className="dg-node">Browser</div>
          <div className="dg-down" aria-hidden="true" />
          <div className="dg-node strong">Web app + BFF (Next.js)</div>
          <div className="dg-down" aria-hidden="true" />
          <div className="dg-services">
            {SERVICES.map((s) => <div key={s} className={`dg-node ${ON_BROKER.has(s) ? "ev" : ""}`}>{s}</div>)}
          </div>
          <div className="dg-row">
            <div className="dg-node store">Message broker<small>events</small></div>
            <div className="dg-node store">bexio API<small>from Accounting</small></div>
          </div>
          <p className="dg-key"><span className="dot" />Exchanges events through the message broker</p>
        </div>
      </main>
    </>
  );
}
