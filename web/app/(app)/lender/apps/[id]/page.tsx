"use client";
import { Suspense, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { api, invalidate, newKey, useApi } from "@/lib/client/api";
import { Button, Card, ErrorNote, List, PageHeader, Row, Section, Seg, Skeleton, Success } from "@/components/ui";
import { BackButton, NextButton } from "@/components/Flow";
import { RangeBar } from "@/components/RangeBar";
import { chf, pct } from "@/lib/format";
import { fairRange, fairTag, fmtRange, monthlyAnnuity } from "@/lib/loan";

function show(field: string, v: any) {
  if (["company_name", "purpose", "collateral"].includes(field)) return String(v);
  if (["requested_amount", "revenue", "working_capital"].includes(field)) return chf(v);
  if (["revenue_growth", "ebitda_margin", "net_profit_margin", "equity_ratio"].includes(field)) return pct(v);
  if (["current_ratio", "debt_to_ebitda", "dscr"].includes(field)) return `${Number(v).toFixed(2)}×`;
  if (field === "term_months") return `${v} months`;
  return typeof v === "string" && !/\d/.test(v) ? v.charAt(0).toUpperCase() + v.slice(1).toLowerCase() : String(v);
}
const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const grouped = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, "'");
const TERMS = [12, 24, 36, 48, 60, 72, 84, 96, 120];
const REPAY = [{ value: "ANNUITY", label: "Equal payments" }, { value: "LINEAR", label: "Equal principal" }, { value: "BULLET", label: "At the end" }];

function LenderApp() {
  const { id } = useParams<{ id: string }>(), router = useRouter(), q = useSearchParams();
  const a = useApi<any>("marketplace", `/v1/lender/applications/${id}`, { refresh: 15000 });
  const offering = q.get("offer") === "1"; // the form is its own step, so the browser's Back and the Back button both return to the company
  const [err, setErr] = useState<any>(null), [sent, setSent] = useState(false), [busy, setBusy] = useState(false);
  const [f, setF] = useState<{ amount: string; rate: string; term_months: number; fees: string; repayment: string; collateral: string; valid_until: string } | null>(null);
  const d = a.data;

  if (a.loading) return <div className="stack-l"><PageHeader title="Company" /><Skeleton h={220} r={20} /></div>;
  if (!d) return <div className="stack-l"><PageHeader title="Company" /><ErrorNote error={a.error} retry={a.reload} /></div>;
  const name = d.fields.company_name ?? "this company";
  const range = fairRange(d.fields.assessment_category);
  const form = f ?? { amount: String(Math.round(Number(d.fields.requested_amount ?? 0)) || ""), rate: range ? ((range[0] + range[1]) / 2).toFixed(2) : "3.50",
    term_months: Number(d.fields.term_months) || 60, fees: "0", repayment: "ANNUITY", collateral: "", valid_until: inDays(30) };
  const set = (patch: Partial<typeof form>) => setF({ ...form, ...patch });

  async function submitOffer() {
    setErr(null); setBusy(true);
    try {
      await api("marketplace", `/v1/lender/applications/${id}/offers`, { method: "POST", idem: newKey(), body: {
        amount: form.amount, rate: form.rate, term_months: form.term_months, fees: form.fees || "0", repayment: form.repayment, collateral: form.collateral.trim() || null, valid_until: form.valid_until } });
      invalidate(); setSent(true); router.replace(`/lender/apps/${id}`);
    } catch (e: any) { setErr(e); } finally { setBusy(false); }
  }

  if (offering && !d.my_offer && !sent) {
    const amount = Number(form.amount) || 0, rate = Number(form.rate), tag = rate > 0 ? fairTag(rate, range) : null;
    const monthly = amount && rate >= 0 && form.repayment === "ANNUITY" ? monthlyAnnuity(amount, rate, form.term_months) : null;
    const valid = amount > 0 && rate > 0 && rate <= 30 && !!form.valid_until;
    return (
      <div className="stack-l offer-page">
        <PageHeader title="Your offer" subtitle={<span>To <b>{name}</b> · requested {d.fields.requested_amount ? chf(d.fields.requested_amount) : "n/a"} over {d.fields.term_months ?? "?"} months</span>} />
        <Card className="offer-form">
          <form onSubmit={(e) => { e.preventDefault(); if (valid && !busy) submitOffer(); }}>
            <div className="of-grid">
              <label className="of-field of-wide">
                <span className="lbl">Amount</span>
                <span className="affix big"><span className="pre">CHF</span>
                  <input inputMode="numeric" value={grouped(form.amount)} onChange={(e) => set({ amount: e.target.value.replace(/\D/g, "").slice(0, 9) })} aria-label="Amount in CHF" /></span>
              </label>
              <label className="of-field">
                <span className="lbl">Interest rate</span>
                <span className="affix"><input inputMode="decimal" value={form.rate} onChange={(e) => set({ rate: e.target.value.replace(",", ".").replace(/[^\d.]/g, "") })} aria-label="Interest rate, percent a year" /><span className="post">% a year</span></span>
              </label>
              <label className="of-field">
                <span className="lbl">Term</span>
                <select className="in" value={form.term_months} onChange={(e) => set({ term_months: Number(e.target.value) })}>
                  {[...new Set([...TERMS, form.term_months])].sort((x, y) => x - y).map((t) => <option key={t} value={t}>{t} months{t % 12 === 0 ? ` (${t / 12} ${t === 12 ? "year" : "years"})` : ""}</option>)}
                </select>
              </label>
              {range && (
                <div className="of-field of-wide of-range">
                  <div className="hstack spread"><span className="lbl" style={{ margin: 0 }}>Indicative range for category {d.fields.assessment_category}: {fmtRange(range)}</span>
                    {tag && <span className={`fair ${tag.cls}`}>{tag.label}</span>}</div>
                  <RangeBar range={range} value={rate > 0 ? rate : undefined} tone={tag?.cls} />
                </div>
              )}
              <div className="of-field of-wide">
                <span className="lbl">Repayment</span>
                <Seg full label="Repayment" options={REPAY} value={form.repayment} onChange={(v) => set({ repayment: v })} />
              </div>
              <label className="of-field">
                <span className="lbl">Your fees</span>
                <span className="affix"><span className="pre">CHF</span><input inputMode="numeric" value={grouped(form.fees)} onChange={(e) => set({ fees: e.target.value.replace(/\D/g, "").slice(0, 7) })} aria-label="Fees in CHF" /></span>
              </label>
              <label className="of-field">
                <span className="lbl">Valid until</span>
                <input className="in" type="date" min={inDays(1)} max={inDays(60)} value={form.valid_until} onChange={(e) => set({ valid_until: e.target.value })} />
              </label>
              <label className="of-field of-wide">
                <span className="lbl">Security <span className="opt-tag">optional</span></span>
                <input className="in" value={form.collateral} maxLength={300} placeholder="e.g. pledge of the financed machines" onChange={(e) => set({ collateral: e.target.value })} />
              </label>
            </div>
            {monthly !== null && <div className="of-sum">About <b>{chf(Math.round(monthly))}</b> a month over {form.term_months} months{Number(form.fees) ? `, plus ${chf(Number(form.fees))} fees` : ""}.</div>}
            <p className="t-foot" style={{ marginTop: 14 }}>An offer cannot be changed once sent. You can withdraw it while the company has not chosen it.</p>
            <ErrorNote error={err} />
            <div className="flow-actions of-actions">
              <BackButton onClick={() => router.back()} />
              <NextButton disabled={!valid} busy={busy}>Send offer</NextButton>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  const fields = Object.entries(d.fields as Record<string, unknown>);
  return (
    <div className="stack-l">
      <PageHeader title={name} subtitle={`${d.fields.requested_amount ? chf(d.fields.requested_amount) + " · " : ""}${d.fields.industry ?? ""} · figures as of ${d.as_of}`} />
      {sent && <Card><Success title="Offer sent"><Button onClick={() => router.push("/lender/offers")}>View my offers</Button></Success></Card>}
      {!sent && (
        <div className="hstack">
          <div className="grow">{d.my_offer ? <Button block variant="secondary" href="/lender/offers">You already made an offer</Button> : <Button block onClick={() => { setF(null); router.push(`/lender/apps/${id}?offer=1`); }}>Make an offer</Button>}</div>
        </div>
      )}
      <div className="two-col">
        <Section title="Company profile">
          <List>{fields.map(([k, v]) => <Row key={k} noicon title={d.labels[k] ?? k} value={<b style={{ color: "var(--label)" }}>{show(k, v)}</b>} />)}</List>
        </Section>
        <div className="stack-l">
          {d.match && (
            <Section title="Why it matches">
              <List>{d.match.explanation.map((e: any, i: number) => <Row key={i} icon={e.met ? "check" : "x"} tone={e.met ? "ok" : "bad"} title={e.criterion} value={<span className="num">{e.actual}</span>} />)}</List>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Page() { return <Suspense><LenderApp /></Suspense>; }
