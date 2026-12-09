import Link from "next/link";
import React from "react";
import { Logo } from "./Icon";

/** Header for public pages: brand left, sections in the middle, Sign in and the one primary action (Get started) top right. */
export function PublicHeader({ over }: { over?: boolean }) {
  return (
    <header className={`pubbar ${over ? "over" : ""}`}>
      <div className="container">
        <Logo light={over} />
        <nav className="pubnav" aria-label="Sections">
          <Link href="/#how">How it works</Link>
          <Link href="/#companies">For companies</Link>
          <Link href="/#lenders">For lenders</Link>
        </nav>
        <div className="right">
          <Link href="/login" className="link-strong">Sign in</Link>
          <Link href="/signup" className={`btn sm ${over ? "light" : ""}`}>Get started</Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="container">
        <div className="hstack" style={{ gap: 16 }}><Logo size="xs" /><span>© 2026 Archia · Prototype (HSG FinTech)</span></div>
        <nav aria-label="Legal">
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms of use</Link>
          <Link href="/login">Sign in</Link>
        </nav>
      </div>
    </footer>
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
          <p>One profile. Matching lenders. Indicative offers side by side.</p>
        </div>
        <span className="t-cap" style={{ color: "rgba(255,255,255,.6)" }}>Photo: Explore with Joshua, Unsplash</span>
      </aside>
      <main className="auth-side">{children}</main>
    </div>
  );
}
