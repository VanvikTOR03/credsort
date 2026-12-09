import Link from "next/link";
import { redirect } from "next/navigation";
import { currentSession } from "@/lib/server/session";
import { Icon } from "@/components/Icon";
import { PublicHeader, SiteFooter } from "@/components/PublicChrome";

const HOME: Record<string, string> = { SME: "/sme", LENDER: "/lender", PLATFORM: "/admin", FIDUCIARY: "/fiduciary" };
export const dynamic = "force-dynamic";

/**
 * Landing page for visitors; a signed-in user goes straight to their own home.
 * One message (loans made simple and transparent), one primary action (Get started), Sign in top right.
 * Wording follows the legal review: "indicative", "matching lenders", no "best rate" promises (UWG).
 */
export default async function Index() {
  const s = await currentSession();
  if (s?.org) redirect(s.actingFor ? "/sme" : HOME[s.org.type] ?? "/login");

  return (
    <div className="landing">
      <PublicHeader over />

      <section className="hero" aria-labelledby="hero-title">
        <div className="container">
          <div>
            <span className="eyebrow"><i />For Swiss companies (AG and GmbH)</span>
            <h1 id="hero-title">Business loans, made <em>simple</em> and <em>transparent</em>.</h1>
            <p className="lead">One profile reaches the lenders that fit your company. Compare indicative offers side by side and decide in your own time.</p>
            <div className="cta">
              <Link href="/signup" className="btn light lg">Get started for free<Icon name="arrow" className="arrow" /></Link>
              <Link href="/#how" className="btn ghost lg">How it works</Link>
            </div>
            <div className="assure">
              <span><Icon name="check" />Free profile and comparison</span>
              <span><Icon name="check" />Data hosted in Switzerland</span>
              <span><Icon name="check" />You decide who sees what</span>
            </div>
          </div>
          <aside className="glass" aria-label="Example of a loan request">
            <span className="t-over">Example</span>
            <div className="co">
              <span className="tile sm"><Icon name="building" /></span>
              <div><b>Muster Metallbau AG</b><div className="t-foot">CHF 500'000 · 3 years · Expansion</div></div>
            </div>
            <div className="stack-s">
              {[["2.6 – 3.1 %", "Regional bank"], ["2.9 – 3.4 %", "Cantonal bank"], ["3.2 – 3.8 %", "Digital lender"]].map(([r, w]) => (
                <div className="offer-mini" key={w}><span className="lock"><Icon name="lock" /></span><span className="t-foot">{w}</span><b>{r}</b></div>
              ))}
            </div>
            <span className="t-cap">Indicative offers. Lender names appear when you choose to continue.</span>
          </aside>
        </div>
        <span className="photo-credit">Photo: <a href="https://unsplash.com/photos/4yBogrmcEmM" target="_blank" rel="noreferrer">Explore with Joshua, Unsplash</a></span>
      </section>

      <section className="lband" id="how" aria-labelledby="how-title">
        <div className="container">
          <div className="band-head">
            <span className="kicker">How it works</span>
            <h2 id="how-title">Three steps instead of three bank meetings.</h2>
          </div>
          <div className="steps3">
            <div className="step3"><span className="n">1</span><h3>Create your profile</h3><p>Find your company in the commercial register and connect your accounting, or upload an export. About ten minutes.</p></div>
            <div className="step3"><span className="n">2</span><h3>Matching lenders review</h3><p>Only lenders whose criteria fit your request see it, with the same figures, calculated the same way. Your name stays hidden.</p></div>
            <div className="step3"><span className="n">3</span><h3>Compare and choose</h3><p>Indicative offers arrive side by side. You decide which lender to talk to. Archia never lends and never holds your money.</p></div>
          </div>
        </div>
      </section>

      <section className="lband tint" aria-label="What a rate difference means">
        <div className="container">
          <div className="example">
            <div className="big">CHF 3'000<small>a year</small></div>
            <div>
              <h2 className="h-display" style={{ fontSize: "clamp(24px, 2.4vw, 30px)" }}>Small differences in rate add up.</h2>
              <p className="muted" style={{ marginTop: 10, fontSize: 17 }}>On a loan of CHF 300'000, one percentage point less interest is CHF 3'000 a year. Comparing offers makes that difference visible.</p>
              <p className="t-cap" style={{ marginTop: 10 }}>Example for illustration, not a promise of a rate.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="lband" aria-labelledby="who-title">
        <div className="container">
          <div className="band-head"><span className="kicker">Built for both sides</span><h2 id="who-title">Clear for companies. Ready to use for lenders.</h2></div>
          <div className="split">
            <div className="aud" id="companies">
              <span className="tile lg"><Icon name="building" /></span>
              <h3>For companies</h3>
              <ul className="ticks">
                <li><Icon name="check" />One profile instead of a separate dossier for every bank</li>
                <li><Icon name="check" />See before you apply whether lenders fit, without your house bank knowing</li>
                <li><Icon name="check" />A free dashboard with your key figures and an industry comparison</li>
              </ul>
              <div><Link href="/signup" className="btn">Create a free profile<Icon name="arrow" className="arrow" /></Link></div>
            </div>
            <div className="aud dark" id="lenders">
              <span className="tile lg" style={{ background: "rgba(255,255,255,.14)" }}><Icon name="bank" /></span>
              <h3>For lenders</h3>
              <ul className="ticks">
                <li><Icon name="check" />Set your criteria once and see only requests that match</li>
                <li><Icon name="check" />Standardised profiles with a data-quality grade, exportable to Excel or CSV</li>
                <li><Icon name="check" />Archia asks companies for missing documents, so you don't have to</li>
              </ul>
              <div><Link href="/signup?type=lender" className="btn light">Join as a lender<Icon name="arrow" className="arrow" /></Link></div>
            </div>
          </div>
        </div>
      </section>

      <section className="lband tint" aria-labelledby="trust-title">
        <div className="container">
          <div className="band-head"><span className="kicker">Trust</span><h2 id="trust-title">Your data, your decision.</h2></div>
          <div className="trust">
            <div><span className="tile sm"><Icon name="shield" /></span><b>Hosted in Switzerland</b><p>Your figures are processed and stored in Switzerland.</p></div>
            <div><span className="tile sm"><Icon name="eyeoff" /></span><b>Anonymous until you choose</b><p>Lenders see your figures, not your name, until you decide to continue.</p></div>
            <div><span className="tile sm"><Icon name="franc" /></span><b>No money through Archia</b><p>Loans go directly from the lender to your company.</p></div>
            <div><span className="tile sm"><Icon name="handshake" /></span><b>Lenders decide</b><p>Archia prepares and compares. The credit decision stays with the lender.</p></div>
          </div>
        </div>
      </section>

      <section className="lband">
        <div className="container">
          <div className="cta-band">
            <div><h2>See what lenders could offer your company.</h2><p>Creating a profile and comparing offers is free. No obligation.</p></div>
            <Link href="/signup" className="btn light lg">Get started<Icon name="arrow" className="arrow" /></Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
