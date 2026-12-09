"use client";
import { AppMark, Icon } from "@/components/Icon";
import { SimControls, SimNote, SimTabs, Stat, clock, rate, useSim } from "@/components/Simulation";
import { UNLOCK_FEE, companyById, lenderById, type SimEvent } from "@/lib/simulation";
import { chf } from "@/lib/format";

const short = (id: string) => companyById[id].name.replace(/ (AG|GmbH|SA)$/, "");
const HOLD = 1500; // ms a finished request stays in focus before the next one takes over

type Line = { title: string; sub?: string; tone?: "ok" | "muted" };
function describe(e: SimEvent): Line | null {
  const co = companyById[e.co];
  switch (e.type) {
    case "request": return { title: `${short(e.co)} requests ${chf(co.amount)}`, sub: `${co.purpose} · ${co.termMonths / 12} years` };
    case "matched": return e.lenders.length ? { title: `Matching engine finds ${e.lenders.length} lender${e.lenders.length > 1 ? "s" : ""} for ${short(e.co)}`, sub: "Lenders see the full company profile" }
      : { title: `No lender criteria fit ${short(e.co)}`, tone: "muted" };
    case "offer": return { title: `${lenderById[e.lender].name} submits an offer`, sub: `${rate(e.rate)} to ${short(e.co)} · lender name hidden until unlock` };
    case "unlock": return { title: `${short(e.co)} pays ${chf(UNLOCK_FEE)} to unlock lender names` };
    case "select": return { title: `${short(e.co)} selects ${lenderById[e.lender].name}`, sub: `${rate(e.rate)} · awaiting payout`, tone: "ok" };
    case "funded": return { title: `Payout confirmed for ${short(e.co)}`, sub: `${chf(e.amount)} · lender success fee ${chf(e.fee)}` };
    case "nooffer": return { title: `${short(e.co)} receives no offers`, sub: "Request closes without a loan", tone: "muted" };
    default: return null;
  }
}

// Geometry of the interaction diagram (px). Fixed sizes keep the connector lines exact.
const H = 340, SME_H = 76, SME_GAP = 14, L_H = 60, L_GAP = 10, MAX_L = 5;
const ys = (n: number, h: number, gap: number) => Array.from({ length: n }, (_, i) => (H - (n * h + (n - 1) * gap)) / 2 + i * (h + gap) + h / 2);

export default function Live() {
  const s = useSim();
  const played = s.events.filter((e) => e.t <= s.elapsed);
  const requested = played.filter((e) => e.type === "request").map((e) => e.co);
  const closedAt: Record<string, number> = {};
  for (const e of played) if (e.type === "funded" || e.type === "nooffer") closedAt[e.co] = e.t;
  const focus = requested.find((co) => closedAt[co] === undefined || closedAt[co] + HOLD > s.elapsed) ?? requested[requested.length - 1];

  const mine = played.filter((e) => e.co === focus);
  const matched = (mine.find((e) => e.type === "matched") as Extract<SimEvent, { type: "matched" }> | undefined)?.lenders;
  const offers = mine.filter((e): e is Extract<SimEvent, { type: "offer" }> => e.type === "offer");
  const passed = new Set(mine.filter((e) => e.type === "pass").map((e) => (e as Extract<SimEvent, { type: "pass" }>).lender));
  const selected = mine.find((e): e is Extract<SimEvent, { type: "select" }> => e.type === "select");
  const funded = mine.some((e) => e.type === "funded");
  const best = offers.length ? Math.min(...offers.map((o) => o.rate)) : null;

  const i = focus ? requested.indexOf(focus) : 0;
  const from = Math.max(0, Math.min(i, requested.length - 3));
  const smes = requested.slice(from, from + 3); // the company in focus and its neighbours
  const lenders = (matched ?? []).slice(0, MAX_L);
  const smeY = ys(smes.length, SME_H, SME_GAP), lY = ys(lenders.length, L_H, L_GAP);

  const feed = played.filter((e) => e.type !== "pass").slice(-6).reverse();
  const badge = !focus ? null : funded ? "Loan paid out" : selected ? "Offer selected" : mine.some((e) => e.type === "nooffer") ? "No offers" : mine.some((e) => e.type === "unlock") ? "Lender names unlocked" : offers.length ? "Collecting offers" : "Matching";

  return (
    <div className="sim">
      <SimTabs />
      <div className="title-row"><h1>Live market simulation</h1><SimControls /></div>

      {!focus ? (
        <div className="card sim-empty">
          <span className="sim-ic lg"><Icon name="play" /></span>
          <h2>Start the simulation</h2>
          <p className="muted">24 company bots publish loan requests one after another. 8 lender bots check them against their criteria, price offers, and each company picks the cheapest one.</p>
          <SimControls reset={false} />
        </div>
      ) : (<>
        <div className="sim-stats three">
          <Stat label="Active request" value={chf(companyById[focus].amount)} sub={companyById[focus].name} icon="loan" />
          <Stat label="Offers received" value={offers.length} sub={matched ? `${matched.length} matching lender${matched.length === 1 ? "" : "s"}` : "Matching"} icon="doc" />
          <Stat label="Best annual rate" value={best !== null ? rate(best) : "–"} sub={selected ? "Selected" : undefined} icon="trend" tone={best !== null ? "ok" : undefined} />
        </div>

        <div className="sim-live">
          <section className="card sim-panel">
            <div className="sim-panel-head"><h2>Bot interactions</h2>{badge && <span className={`pill ${selected ? "accent-soft" : ""}`}>{badge}</span>}</div>
            <div className="sim-graph" style={{ height: H }}>
              <div className="sim-col" aria-label="Company bots">
                {smes.map((co) => (
                  <div key={co} className={`sim-node sme ${co === focus ? "on" : ""}`} style={{ height: SME_H }}>
                    <span className="sim-ic"><Icon name="building" /></span>
                    <div><b title={companyById[co].name}>{companyById[co].name}</b><span>{chf(companyById[co].amount)}</span></div>
                  </div>
                ))}
              </div>
              <svg className="sim-wire" width="36" height={H} aria-hidden="true">
                {smeY.map((y, k) => <line key={k} x1="0" y1={y} x2="36" y2={H / 2} className={smes[k] === focus ? "on" : ""} />)}
              </svg>
              <div className="sim-engine"><AppMark size={44} /><b>Matching engine</b><span>Rules, no AI</span></div>
              <svg className="sim-wire" width="36" height={H} aria-hidden="true">
                {lY.map((y, k) => { const id = lenders[k]; const cls = selected?.lender === id ? "ok" : offers.some((o) => o.lender === id) ? "on" : passed.has(id) ? "off" : "wait"; return <line key={id} x1="0" y1={H / 2} x2="36" y2={y} className={cls} />; })}
              </svg>
              <div className="sim-col" aria-label="Lender bots">
                {!matched && <div className="sim-node wait" style={{ height: L_H }}><span className="spinner" />Checking lender criteria</div>}
                {matched && !matched.length && <div className="sim-node wait" style={{ height: L_H }}>No lender fits this request</div>}
                {lenders.map((id) => {
                  const o = offers.find((x) => x.lender === id);
                  const sel = selected?.lender === id;
                  return (
                    <div key={id} className={`sim-node lender ${sel ? "sel" : ""} ${passed.has(id) ? "passed" : ""}`} style={{ height: L_H }}>
                      <span className="sim-ic"><Icon name="bank" /></span>
                      <div><b title={lenderById[id].name}>{lenderById[id].name}</b><span>{o ? `${rate(o.rate)}${sel ? " · Selected" : ""}` : passed.has(id) ? "Passed" : "Reviewing"}</span></div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="sim-legend"><span>Company bots</span>{matched && matched.length > MAX_L && <span>+{matched.length - MAX_L} more lenders</span>}<span>Lender bots</span></div>
          </section>

          <section className="card sim-panel">
            <div className="sim-panel-head"><h2>Live activity</h2></div>
            <ol className="sim-feed" aria-live="polite">
              {feed.map((e, k) => { const d = describe(e); if (!d) return null; return (
                <li key={`${e.t}-${e.type}-${k}`} className={d.tone ?? ""}>
                  <time>{clock(s.startedAt + e.t)}</time><b>{d.title}</b>{d.sub && <span>{d.sub}</span>}
                </li>); })}
            </ol>
          </section>
        </div>
      </>)}
      <SimNote />
    </div>
  );
}
