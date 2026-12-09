import type { Metadata } from "next";
import { PublicHeader, SiteFooter } from "@/components/PublicChrome";

export const metadata: Metadata = { title: "Privacy Policy" };

const S: [string, string][] = [["who", "Who we are"], ["what", "What we collect"], ["why", "Why we use it"], ["lenders", "What lenders see"], ["where", "Where it is stored"], ["keep", "How long we keep it"], ["rights", "Your rights"], ["contact", "Contact"]];

/** Plain-language privacy policy (Swiss revDSG). Prototype text: to be reviewed by counsel before launch. */
export default function Privacy() {
  return (
    <>
      <PublicHeader />
      <main className="legal">
        <h1>Privacy Policy</h1>
        <p className="meta">Draft for the prototype · Last updated 9 December 2026</p>
        <nav className="toc" aria-label="On this page">{S.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>

        <h2 id="who">Who we are</h2>
        <p>Archia runs an online marketplace that connects Swiss companies looking for a loan with banks and other lenders. Archia does not lend money itself and no loan money passes through Archia. We are responsible for the personal data described here under the Swiss Federal Act on Data Protection (revDSG).</p>

        <h2 id="what">What we collect</h2>
        <ul>
          <li>Account data: your name, business email and a hashed password.</li>
          <li>Company data from the commercial register: name, UID, legal form, registered office, founding year.</li>
          <li>Financial data you choose to share: figures from your accounting software, uploaded files or annual reports.</li>
          <li>Your loan request: amount, term, purpose and collateral.</li>
          <li>Usage data needed to run the service securely, such as sign-in times and an audit log of who accessed what.</li>
        </ul>

        <h2 id="why">Why we use it</h2>
        <p>We use your data to build a standardised company profile, to check which lenders' criteria your request fits, to show you indicative offers and to keep the platform secure. If you agree, an AI assistant helps read uploaded documents; it explains results but does not decide on them.</p>

        <h2 id="lenders">What lenders see</h2>
        <p>Lenders whose criteria match your request see your figures without your company name. Your name and contact details are only shared with a lender after you decide to continue with that lender. You can see and change what is shared at any time under Privacy in your account.</p>

        <h2 id="where">Where it is stored</h2>
        <p>Your data is stored and processed in Switzerland. Service providers who help us operate the platform are bound by contract to the same standard.</p>

        <h2 id="keep">How long we keep it</h2>
        <p>We keep your data while your account is open. When you delete your account, we delete or anonymise your data, except where the law requires us to keep records for longer (for example accounting records for ten years).</p>

        <h2 id="rights">Your rights</h2>
        <p>You can ask what data we hold about you, have it corrected or deleted, export it in a common format and withdraw your consent at any time. Withdrawing consent does not affect processing that already took place.</p>

        <h2 id="contact">Contact</h2>
        <p>Questions about privacy: privacy@archia.example. This is a student prototype (HSG FinTech); the address is a placeholder.</p>
      </main>
      <SiteFooter />
    </>
  );
}
