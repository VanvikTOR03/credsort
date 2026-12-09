import Link from "next/link";
import { redirect } from "next/navigation";
import { currentSession } from "@/lib/server/session";
import { PublicHeader } from "@/components/PublicChrome";
import { Icon } from "@/components/Icon";

const HOME: Record<string, string> = { SME: "/sme", LENDER: "/lender", PLATFORM: "/admin", FIDUCIARY: "/fiduciary" };
export const dynamic = "force-dynamic";

/** Landing page for visitors: one message and one action (Sign up). Signed-in users go straight to their own home. */
export default async function Index() {
  const s = await currentSession();
  if (s?.org) redirect(s.actingFor ? "/sme" : HOME[s.org.type] ?? "/login");

  return (
    <div className="landing">
      <PublicHeader over />
      <section className="hero" aria-labelledby="hero-title">
        <div className="container">
          <h1 id="hero-title">Business loans, made <em>simple</em> and <em>transparent</em>.</h1>
          <p className="lead">One profile. Offers from matching lenders, side by side.</p>
          <div className="cta"><Link href="/signup" className="btn light lg">Sign up<Icon name="arrow" className="arrow" /></Link></div>
        </div>
      </section>
    </div>
  );
}
