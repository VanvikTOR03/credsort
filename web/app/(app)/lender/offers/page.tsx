"use client";
import { useState } from "react";
import { api, invalidate, useApi } from "@/lib/client/api";
import { Button, Card, Empty, ErrorNote, ListSkeleton, PageHeader, Pill, Section, Sheet } from "@/components/ui";
import { Icon, Tile } from "@/components/Icon";
import { useToast } from "@/components/Providers";
import { OFFER_STATUS, REPAYMENT } from "@/lib/labels";
import { chf, date, ratePct } from "@/lib/format";

type Act = "payout" | "cancel" | "withdraw";

export default function LenderOffers() {
  const toast = useToast();
  const offers = useApi<any[]>("marketplace", "/v1/lender/offers", { refresh: 10000 });
  const matches = useApi<{ items: { application_id: string; fields: Record<string, any> }[] }>("marketplace", "/v1/lender/matches");
  const [open, setOpen] = useState<any>(null), [act, setAct] = useState<Act | null>(null), [err, setErr] = useState<any>(null), [busy, setBusy] = useState(false);
  const visible = (o: any) => matches.data?.items.find((m) => m.application_id === o.application_id);
  const company = (o: any) => visible(o)?.fields.company_name ?? (matches.data ? "Request no longer in your matches" : "…");

  async function run() {
    if (!act || !open) return; setErr(null); setBusy(true);
    const path = { payout: "confirm-payout", cancel: "cancel-loan", withdraw: "withdraw" }[act];
    try {
      await api("marketplace", `/v1/lender/offers/${open.id}/${path}`, { method: "POST" });
      invalidate(); setAct(null); setOpen(null); toast({ payout: "Payout confirmed", cancel: "Loan cancelled", withdraw: "Offer withdrawn" }[act]);
    } catch (e: any) { setErr(e); } finally { setBusy(false); }
  }
  const close = () => { setOpen(null); setAct(null); setErr(null); };

  const groups = [
    { title: "Waiting for you", items: (offers.data ?? []).filter((o) => o.status === "SELECTED") },
    { title: "Open offers", items: (offers.data ?? []).filter((o) => o.status === "SUBMITTED") },
    { title: "Completed", items: (offers.data ?? []).filter((o) => !["SELECTED", "SUBMITTED"].includes(o.status)) },
  ].filter((g) => g.items.length);

  return (
    <div className="stack-l">
      <PageHeader title="Offers" />
      {offers.loading ? <ListSkeleton rows={2} /> : !groups.length ? <Card><Empty icon="loan" color="orange" title="No offers yet" action={<Button href="/lender">See matches</Button>} /></Card> : groups.map((g) => (
        <Section key={g.title} title={g.title}>
          <div className="lo-list">{g.items.map((o) => { const st = OFFER_STATUS[o.status] ?? { label: o.status, tone: undefined };
            return (
              <button key={o.id} type="button" className="card lift lo-card enter" onClick={() => setOpen(o)} aria-label={`Offer to ${company(o)}, details`}>
                <span className="avatar">{visible(o) ? company(o).charAt(0) : "?"}</span>
                <span className="lo-main">
                  <span className="t-head">{company(o)}</span>
                  <span className="t-foot">{chf(o.amount)} · {o.term_months} months · sent {date(o.created_at)}</span>
                </span>
                <span className="lo-rate num">{ratePct(o.rate)}</span>
                <Pill tone={st.tone}>{st.label}</Pill>
                <Icon name="chevron" className="chev" />
              </button>); })}</div>
          {g.title === "Waiting for you" && <p className="t-foot" style={{ marginTop: 8 }}>The company chose these offers. Open one to confirm the payout once the money is paid.</p>}
        </Section>
      ))}

      <Sheet open={!!open} onClose={close} onBack={act ? () => { setAct(null); setErr(null); } : undefined} title={act === "payout" ? "Confirm the payout?" : act === "cancel" ? "Cancel this loan?" : act === "withdraw" ? "Withdraw this offer?" : open ? (visible(open) ? `Offer to ${company(open)}` : "Your offer") : ""}>
        {open && !act && (
          <div className="stack">
            <div className="hstack spread"><span className="lo-big num">{ratePct(open.rate)}</span><Pill tone={(OFFER_STATUS[open.status] ?? {}).tone}>{(OFFER_STATUS[open.status] ?? { label: open.status }).label}</Pill></div>
            <dl className="kv">
              <dt>Company</dt><dd>{company(open)}</dd>
              <dt>Amount</dt><dd>{chf(open.amount)}</dd>
              <dt>Term</dt><dd>{open.term_months} months</dd>
              <dt>Repayment</dt><dd>{REPAYMENT[open.repayment] ?? open.repayment}</dd>
              <dt>Your fees</dt><dd>{chf(open.fees)}</dd>
              <dt>Security</dt><dd>{open.collateral || "None"}</dd>
              <dt>Interest over the term</dt><dd>{chf(open.cost?.interest)}</dd>
              <dt>Archia fee if funded</dt><dd>{open.credsort_fee?.amount != null ? chf(open.credsort_fee.amount) : "n/a"}</dd>
              <dt>Sent</dt><dd>{date(open.created_at)}</dd>
              <dt>Valid until</dt><dd>{date(open.valid_until)}</dd>
            </dl>
            {open.status === "SELECTED" && <div className="banner info"><Tile name="check" size="sm" /><div>The company chose your offer. Once you have paid out, confirm it here. They then have 14 days to raise a problem.</div></div>}
            <div className="lo-actions">
              {visible(open) && <Button variant="secondary" href={`/lender/apps/${open.application_id}`}>View company</Button>}
              {open.status === "SUBMITTED" && <Button variant="danger" onClick={() => setAct("withdraw")}>Withdraw offer</Button>}
              {open.status === "SELECTED" && <><Button variant="secondary" onClick={() => setAct("cancel")}>Cancel loan</Button><Button onClick={() => setAct("payout")}>Confirm payout</Button></>}
            </div>
          </div>
        )}
        {open && act && (
          <div className="stack">
            <p>{act === "payout" ? `Only confirm after ${chf(open.amount)} has actually been paid to the company. Archia never handles loan money.` : act === "cancel" ? "The company is told, and no fee is due for this loan." : "The company will no longer see this offer."}</p>
            <ErrorNote error={err} />
            <Button block loading={busy} variant={act === "payout" ? undefined : "danger"} onClick={run}>{act === "payout" ? "Yes, money was paid out" : act === "cancel" ? "Cancel loan" : "Withdraw"}</Button>
            <Button block variant="plain" onClick={() => setAct(null)}>Back</Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
