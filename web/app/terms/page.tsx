import type { Metadata } from "next";
import { PublicHeader } from "@/components/PublicChrome";
import { BackLink } from "@/components/ui";

export const metadata: Metadata = { title: "Terms of Use" };

const S: [string, string][] = [["service", "The service"], ["eligibility", "Who can use it"], ["offers", "Offers and decisions"], ["fees", "Fees"], ["duties", "Your duties"], ["liability", "Liability"], ["law", "Applicable law"]];

/** Plain-language terms of use. Prototype text: to be reviewed by counsel before launch. */
export default function Terms() {
  return (
    <>
      <PublicHeader />
      <main className="legal">
        <BackLink fallback="/" />
        <h1>Terms of Use</h1>
        <p className="meta">Draft for the prototype · Last updated 9 December 2026</p>
        <nav className="toc" aria-label="On this page">{S.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>

        <h2 id="service">The service</h2>
        <p>Archia is a marketplace. It prepares a standardised profile of your company, shows your request to lenders whose criteria it matches and displays their indicative offers side by side. Archia is not a bank, does not give credit and does not give financial advice.</p>

        <h2 id="eligibility">Who can use it</h2>
        <p>Companies registered in Switzerland as an AG or GmbH with at least two closed financial years can request financing. Lenders must be authorised to lend in Switzerland and are verified before they see requests.</p>

        <h2 id="offers">Offers and decisions</h2>
        <p>Offers shown on Archia are indicative. They are not binding until you and the lender sign a loan agreement directly with each other. The credit decision always lies with the lender. Assessments shown by Archia are preliminary and based on the data you provided.</p>

        <h2 id="fees">Fees</h2>
        <p>Creating a profile and comparing offers is free for companies. Fees, where they apply, are shown before you commit to anything. Lenders pay according to their separate agreement with Archia.</p>

        <h2 id="duties">Your duties</h2>
        <p>You confirm that the data you provide is correct and complete to the best of your knowledge, and that you are authorised to act for the company. Do not share your login with others; invite colleagues or your accountant instead.</p>

        <h2 id="liability">Liability</h2>
        <p>Archia is liable for intent and gross negligence. We are not liable for decisions of lenders or for the terms of loan agreements concluded between you and a lender.</p>

        <h2 id="law">Applicable law</h2>
        <p>Swiss law applies. Place of jurisdiction is St. Gallen, Switzerland. This is a student prototype (HSG FinTech) and the text is a draft.</p>
      </main>
    </>
  );
}
