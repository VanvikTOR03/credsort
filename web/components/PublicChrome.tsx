import Link from "next/link";
import React from "react";
import { Icon, Logo } from "./Icon";

/** Header for public pages: the logo on the left; Sign in (the only pill), About us and Documentation on the right. */
export function PublicHeader({ over }: { over?: boolean }) {
  return (
    <header className={`pubbar ${over ? "over" : ""}`}>
      <div className="container">
        <Logo light={over} />
        <nav className="right" aria-label="Main">
          <Link href="/login" className="signin-pill">Sign in</Link>
          <Link href="/about" className="pub-link">About us</Link>
          <Link href="/documentation" className="pub-link">Documentation</Link>
        </nav>
      </div>
    </header>
  );
}

/** Sign-in layout: the brand panel with the Alps on the left (hidden on small screens), the form on the right. */
export function AuthSplit({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-split">
      <aside className="auth-visual" aria-label="Archia">
        <Logo light size="md" />
        <div>
          <h2>Business loans, simple and transparent.</h2>
          <p>One profile. Offers from matching lenders, side by side.</p>
        </div>
        <span />
      </aside>
      {/* Back on the sign-in pages always goes to the landing page, however the page was opened. */}
      <main className="auth-side"><Link href="/" className="back auth-back"><Icon name="back" />Back</Link>{children}</main>
    </div>
  );
}
