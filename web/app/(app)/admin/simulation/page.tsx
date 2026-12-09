"use client";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { SimControls, SimNote, SimTabs, Stat, scoreTone } from "@/components/Simulation";
import { COMPANIES, LENDERS, demand } from "@/lib/simulation";
import { fold, INDUSTRIES } from "@/lib/registry";
import { chf } from "@/lib/format";

const INDUSTRY = Object.fromEntries(INDUSTRIES);

export default function MarketOverview() {
  const [q, setQ] = useState("");
  const rows = COMPANIES.filter((c) => !q || fold(`${c.name} ${c.city} ${INDUSTRY[c.industry]}`).includes(fold(q)));
  return (
    <div className="sim">
      <SimTabs />
      <div className="title-row"><h1>Market overview</h1><SimControls reset={false} /></div>
      <div className="sim-stats three">
        <Stat label="Registered SMEs" value={COMPANIES.length} icon="building" />
        <Stat label="Active lenders" value={LENDERS.length} icon="bank" />
        <Stat label="Financing demand" value={chf(demand, { compact: true })} icon="loan" />
      </div>

      <section className="card sim-panel">
        <div className="sim-panel-head">
          <h2>Registered companies</h2>
          <span className="pill">Synthetic data</span>
          <label className="sim-search"><span className="sr-only">Search companies</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search companies" /><Icon name="search" /></label>
        </div>
        <div className="sim-table-wrap">
          <table className="sim-table">
            <thead><tr><th>Company</th><th>Founded</th><th>Location</th><th className="num">Revenue</th><th className="num">EBITDA margin</th><th className="num">Loan request</th><th>Score</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td><b>{c.name}</b><div className="t-foot">{INDUSTRY[c.industry]}</div></td>
                  <td>{c.founded}</td><td>{c.city}</td>
                  <td className="num">{chf(c.revenue, { compact: true })}</td>
                  <td className="num">{c.ebitdaMargin.toFixed(1)}%</td>
                  <td className="num">{chf(c.amount, { compact: true })}</td>
                  <td><span className={`score ${scoreTone(c.score)}`}>{c.score}</span></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={7} className="muted">No company matches “{q}”.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card sim-panel">
        <div className="sim-panel-head"><h2>Lenders and their criteria</h2><span className="pill">Synthetic data</span></div>
        <div className="sim-table-wrap">
          <table className="sim-table">
            <thead><tr><th>Lender</th><th>Type</th><th className="num">Loan size</th><th>Industries</th><th>Minimum score</th></tr></thead>
            <tbody>
              {LENDERS.map((l) => (
                <tr key={l.id}>
                  <td><b>{l.name}</b></td><td>{l.kind}</td>
                  <td className="num">{chf(l.amountMin, { compact: true })} – {chf(l.amountMax, { compact: true })}</td>
                  <td>{l.industries ? l.industries.map((i) => INDUSTRY[i]).join(", ") : "All"}</td>
                  <td>{l.minScore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <SimNote />
    </div>
  );
}
