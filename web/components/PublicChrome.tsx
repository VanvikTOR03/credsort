import Link from "next/link";
import React from "react";
import { Logo } from "./Icon";

/** Header for public pages: the logo on the left, Sign in on the right. */
export function PublicHeader({ over }: { over?: boolean }) {
  return (
    <header className={`pubbar ${over ? "over" : ""}`}>
      <div className="container">
        <Logo light={over} />
        <div className="right"><Link href="/login" className="signin-pill">Sign in</Link></div>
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
      <main className="auth-side">{children}</main>
    </div>
  );
}
