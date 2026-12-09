"use client";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { SimNote, SimTabs, Stat, StatusPill, rate, useSim } from "@/components/Simulation";
import { UNLOCK_FEE, companyById, lenderById, sim, summarize } from "@/lib/simulation";
import { chf } from "@/lib/format";

export default function Results() {
  const s = useSim();
  const r = summarize(s.events.filter((e) => e.t <= s.elapsed));
  const funded = Object.entries(r.per).filter(([, p]) => p.funded && p.offers.length);
  // Default: the company whose offers were furthest apart, which shows best why comparing matters.
  const spread = (id: string) => { const o = r.per[id].offers.map((x) => x.rate); return Math.max(...o) - Math.min(...o); };
  const fallback = funded.map(([id]) => id).sort((a, b) => spread(b) - spread(a))[0];
  const [pick, setPick] = useState<string | null>(null);
  const id = pick && r.per[pick]?.funded ? pick : fallback;
  const p = id ? r.per[id] : null;
  const sorted = p ? [...p.offers].sort((a, b) => b.rate - a.rate) : [];
  const worst = sorted[0]?.rate ?? 0;
  const co = id ? companyById[id] : null;

  return (
    <div className="sim">
      <SimTabs />
      <div className="title-row"><h1>Simulation results</h1>
        <div className="hstack sim-controls"><StatusPill status={s.status} /><button className="btn secondary" onClick={sim.runAgain}><Icon name="refresh" />Run again</button></div>
      </div>
      {!r.requests ? (
        <div className="card sim-empty"><span className="sim-ic lg"><Icon name="chart" /></span><h2>No results yet</h2>
          <p className="muted">Start the simulation. Results fill in live while the market runs, and are final when the run is finished.</p>
          <button className="btn" onClick={sim.runAgain}><Icon name="play" />Start simulation</button></div>
      ) : (<>
        <div className="sim-stats four">
          <Stat label="Financing requested" value={chf(r.requested, { compact: true })} sub={`${r.requests} request${r.requests === 1 ? "" : "s"}`} icon="loan" />
          <Stat label="Financing secured" value={chf(r.secured, { compact: true })} icon="check" tone="ok" />
          <Stat label="Average offers per request" value={r.avgOffers.toFixed(1)} icon="doc" />
          <Stat label="Funded share" value={`${(r.fundedShare * 100).toFixed(1)}%`} sub="of decided requests, by volume" icon="chart" />
        </div>

        <div className="sim-live">
          <section className="card sim-panel">
            <div className="sim-panel-head"><h2>Offer comparison</h2>
              {funded.length > 1 && <label className="sim-select"><span className="sr-only">Company</span>
                <select value={id ?? ""} onChange={(e) => setPick(e.target.value)}>{funded.map(([k]) => <option key={k} value={k}>{companyById[k].name}</option>)}</select></label>}
            </div>
            {!p || !co ? <p className="muted">The first loan is not paid out yet.</p> : (<>
              <div className="sim-cmp-head"><b>{co.name}</b><span>{chf(co.amount)} · {co.termMonths / 12} years</span></div>
              <div className="sim-bars">
                {sorted.map((o) => { const sel = p.selected?.lender === o.lender; return (
                  <div key={o.lender} className={`sim-bar ${sel ? "sel" : ""}`}>
                    <span className="n">{lenderById[o.lender].name}{sel && <em> · selected</em>}</span>
                    <span className="track"><span style={{ width: `${(o.rate / (worst * 1.15)) * 100}%` }} /></span>
                    <span className="v">{rate(o.rate)}</span>
                  </div>); })}
              </div>
              {sorted.length > 1 && p.selected && <div className="note ok"><Icon name="trend" />{(worst - p.selected.rate).toFixed(2)} percentage points below the highest offer</div>}
            </>)}
          </section>

          <section className="card sim-panel">
            <div className="sim-panel-head"><h2>Simulation metrics</h2></div>
            <div className="card sim-feature">
              <div className="sim-stat-head"><span>First-year interest saved across all loans</span><span className="sim-ic"><Icon name="franc" /></span></div>
              <div className="sim-stat-v ok">{chf(r.interestSaved)}</div>
              <div className="sim-stat-sub">Selected offer vs the highest offer each company received · before fees</div>
            </div>
            <dl className="sim-dl">
              <div><dt>Requests with offers</dt><dd>{r.withOffers} of {r.requests}</dd></div>
              <div><dt>Average selected rate</dt><dd>{r.avgSelectedRate ? rate(r.avgSelectedRate) : "–"}</dd></div>
              <div><dt>Companies paid to unlock ({chf(UNLOCK_FEE)} each)</dt><dd>{chf(r.unlockRevenue)}</dd></div>
              <div><dt>Lenders paid in success fees (0.75%, min 2,000, cap 7,500)</dt><dd>{chf(r.successFees)}</dd></div>
              <div className="total"><dt>Archia revenue</dt><dd>{chf(r.unlockRevenue + r.successFees)}</dd></div>
            </dl>
          </section>
        </div>
      </>)}
      <SimNote />
    </div>
  );
}
