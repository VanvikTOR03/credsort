import type { Metadata } from "next";
import { PublicHeader } from "@/components/PublicChrome";
import { BackLink } from "@/components/ui";

export const metadata: Metadata = { title: "About us" };

/** About us: one paragraph on who we are. */
export default function About() {
  return (
    <>
      <PublicHeader />
      <main className="legal">
        <BackLink fallback="/" />
        <h1>About us</h1>
        <p className="lead-p">
          Archia is a Swiss marketplace for business loans, built by a student team in the FinTech Certificate Programme at the
          University of St. Gallen (HSG). Swiss SMEs usually ask one or two banks for credit with little idea what rate to expect,
          while lenders spend time on applications that never fit their book. Archia turns a company&apos;s accounting data into one
          standardised profile, shares it with the lenders whose criteria match, and lets the company compare their offers side by
          side by total cost. Signing up is free; a company pays a one-off CHF 190 per request to unlock the lender names, and
          lenders pay a success fee only when a loan is paid out. Archia never handles loan money.
        </p>
      </main>
    </>
  );
}
