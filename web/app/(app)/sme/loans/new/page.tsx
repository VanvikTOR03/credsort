"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, invalidate, newKey, useApi } from "@/lib/client/api";
import { ErrorNote, Meter, goBack } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { BackButton, FlowCard, FlowPage, NextButton, Option, WheelField } from "@/components/Flow";
import { useSession, useToast } from "@/components/Providers";
import { chf, date } from "@/lib/format";
import { monthlyAnnuity } from "@/lib/loan";
import { datasetFor } from "@/lib/registry";
import { DIRECT, PLUGINS, chosenSource, rememberSource, type ChosenSource, type Source } from "@/lib/client/sources";

/*
 * Loan request: four short steps (amount and term, purpose, financial data, review). Focus mode: no navigation, only
 * "Save and exit", which stores a draft the company can continue from Loans. Every step can be revisited from the review.
 */

const MIN = 10_000, MAX = 5_000_000;
const TERMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((y) => ({ value: y, label: `${y} ${y === 1 ? "year" : "years"}` }));
const PURPOSES: { name: string; icon: string; desc: string }[] = [
  { name: "Machinery", icon: "bolt", desc: "Machines and equipment" },
  { name: "Working capital", icon: "refresh", desc: "Bridge payments and stock" },
  { name: "Vehicles", icon: "send", desc: "Company cars and trucks" },
  { name: "Expansion", icon: "trend", desc: "Growth, new sites" },
  { name: "Refinancing", icon: "loan", desc: "Replace an existing loan" },
  { name: "Property", icon: "building", desc: "Buy or renovate premises" },
  { name: "Inventory", icon: "grid", desc: "Goods and materials" },
  { name: "Succession", icon: "handshake", desc: "Take over a company" },
];

const grouped = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, "'");

function Page() {
  const router = useRouter(), toast = useToast(), q = useSearchParams(), { session } = useSession();
  const org = session!.actingFor?.id ?? session!.org.id;
  const draftId = q.get("draft"), first = q.get("first") === "1";
  const step = Math.min(4, Math.max(1, Number(q.get("step") ?? 1) || 1));

  const assess = useApi<any[]>("intelligence", "/v1/assessments", { refresh: 3000 });
  const conns = useApi<any[]>("accounting", "/v1/connections", { refresh: 3000 });
  const jobs = useApi<any[]>("accounting", "/v1/import-jobs", { refresh: 2000 });

  const [raw, setRaw] = useState(""), [years, setYears] = useState(5), [purpose, setPurpose] = useState("");
  const [pick, setPick] = useState<Source | null>(null), [plugins, setPlugins] = useState(false), [podUrl, setPodUrl] = useState(""), [file, setFile] = useState<File | null>(null), [aiOk, setAiOk] = useState(false), [accEmail, setAccEmail] = useState("");
  const [connecting, setConnecting] = useState(false), [chosen, setChosen] = useState<ChosenSource | null>(null), [changing, setChanging] = useState(false);
  const [agree, setAgree] = useState(false), [err, setErr] = useState<any>(null), [busy, setBusy] = useState(false), [saving, setSaving] = useState(false);
  const [idem] = useState(newKey), [loaded, setLoaded] = useState(!draftId), fileRef = useRef<HTMLInputElement>(null), [over, setOver] = useState(false);

  useEffect(() => { setChosen(chosenSource(org)); }, [org]);
  useEffect(() => {
    if (!draftId) return;
    api("marketplace", `/v1/applications/${draftId}`).then((a) => {
      setRaw(String(Math.round(Number(a.amount)))); setYears(Math.round(a.term_months / 12) || 1);
      if (a.purpose) setPurpose(a.purpose);
    }).catch(() => {}).finally(() => setLoaded(true));
  }, [draftId]);

  const amount = Number(raw || 0);
  const amountErr = !raw ? "" : amount < MIN ? `The minimum is ${chf(MIN)}.` : amount > MAX ? `For more than ${chf(MAX)}, please contact us.` : "";
  const ok1 = !!raw && !amountErr, ok2 = !!purpose;
  const hasData = !!assess.data?.length;
  const running = jobs.data?.find((j) => ["QUEUED", "RUNNING"].includes(j.status));
  const importing = connecting || !!running || (!!conns.data?.length && !hasData && !assess.loading);
  const monthly = useMemo(() => (ok1 ? monthlyAnnuity(amount, 3.0, years * 12) : 0), [amount, years, ok1]);
  const latest = conns.data?.[0];
  const sourceName = chosen?.name ?? (latest?.source_type === "BEXIO" ? "bexio" : "Sample data");

  // Back and Continue change the URL, so browser Back and a reload keep the user on the same step.
  const go = (n: number) => {
    const p = new URLSearchParams(); if (draftId) p.set("draft", draftId); if (first) p.set("first", "1"); if (n > 1) p.set("step", String(n));
    router.push(`/sme/loans/new${p.toString() ? `?${p}` : ""}`);
  };
  useEffect(() => { if (loaded && step > 1 && !ok1) go(1); else if (loaded && step > 2 && !ok2) go(2); }, [loaded, step]); // eslint-disable-line react-hooks/exhaustive-deps

  const body = () => ({ amount: String(amount), term_months: years * 12, purpose: purpose || null, ...(hasData ? { assessment_id: assess.data![0].id } : {}) });

  async function saveAndExit() {
    if (!ok1) { router.push("/sme"); return; }
    setSaving(true);
    try {
      if (draftId) await api("marketplace", `/v1/applications/${draftId}`, { method: "PATCH", body: body() });
      else await api("marketplace", "/v1/applications", { method: "POST", body: body() });
      invalidate(); toast("Draft saved. Continue any time under Loans."); router.push("/sme");
    } catch (e: any) { toast(e.detail ?? "Could not save the draft", "error"); setSaving(false); }
  }

  /** Simulated connection: every source runs the synthetic import through the real accounting pipeline. */
  async function connect(src: Source, detail?: string) {
    setConnecting(true);
    try {
      await new Promise((r) => setTimeout(r, 900)); // the time a real OAuth hand-off or upload would take
      const c = await api("accounting", "/v1/connections", { method: "POST", body: { source_type: "SYNTHETIC", dataset: datasetFor(session!.actingFor?.name ?? session!.org.name) } });
      await api("accounting", "/v1/import-jobs", { method: "POST", body: { connection_id: c.id } });
      const ch = { key: src.key, name: src.name, detail }; rememberSource(org, ch); setChosen(ch); setChanging(false); setPick(null); setPlugins(false); setFile(null);
      invalidate(); toast(src.kind === "person" ? "Request sent. In this demo your accountant answers right away." : `${src.name}: importing your figures`);
    } catch (e: any) { toast(e.detail ?? "Could not connect", "error"); }
    finally { setConnecting(false); }
  }

  async function submit() {
    setErr(null); setBusy(true);
    try {
      let id = draftId;
      if (id) await api("marketplace", `/v1/applications/${id}`, { method: "PATCH", body: body() });
      else id = (await api("marketplace", "/v1/applications", { method: "POST", body: body() })).id;
      await api("marketplace", `/v1/applications/${id}/publication`, { method: "POST", body: {}, idem });
      invalidate(); router.push(`/sme/loans/${id}`);
    } catch (e: any) { setErr(e); setBusy(false); }
  }

  const header = <button type="button" className="btn secondary sm" onClick={saveAndExit} disabled={saving}>{saving && <span className="spinner" />}Save and exit</button>;
  if (!loaded) return <FlowPage right={header}><span className="spinner" /></FlowPage>;
  const label = first ? "Your first loan request" : "Loan request";

  return (
    <FlowPage right={header}>
      {step === 1 && (
        <FlowCard label={label} step={1} total={4} title="How much financing do you need?" lede="An estimate is fine. You can change it until you send the request." onSubmit={() => ok1 && go(2)}
          actions={<><BackButton onClick={() => goBack(router, "/sme/loans")} /><NextButton disabled={!ok1} /></>}>
          <div>
            <label className="lbl" htmlFor="amt">Amount</label>
            <div className={`money ${amountErr ? "err" : ""}`}>
              <span className="cur">CHF</span>
              <input id="amt" inputMode="numeric" autoComplete="off" placeholder="250'000" value={grouped(raw)} autoFocus aria-invalid={!!amountErr} aria-describedby="amt-hint"
                onChange={(e) => setRaw(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 8))} />
            </div>
            <p id="amt-hint" className={`hint ${amountErr ? "err" : ""}`}>{amountErr || `Between ${chf(MIN)} and ${chf(MAX)}.`}</p>
          </div>
          <div>
            <label className="lbl" htmlFor="term">Term</label>
            <WheelField id="term" label="Term" value={years} options={TERMS} onChange={setYears} />
          </div>
          {ok1 && <div className="note"><Icon name="info" /><div>About <b>{chf(monthly)}</b> a month over {years} {years === 1 ? "year" : "years"}, at an illustrative 3.0% a year. Real offers depend on your figures and the lender.</div></div>}
        </FlowCard>
      )}

      {step === 2 && (
        <FlowCard label={label} step={2} total={4} title="What is the financing for?" lede="Lenders specialise. The purpose helps us show your request to the right ones." onSubmit={() => ok2 && go(3)} wide
          actions={<><BackButton onClick={() => router.back()} /><NextButton disabled={!ok2} /></>}>
          <div className="opts" role="radiogroup" aria-label="Purpose" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))" }}>
            {PURPOSES.map((p) => <Option key={p.name} checked={purpose === p.name} onSelect={() => setPurpose(p.name)} icon={p.icon} name={p.name} desc={p.desc} />)}
          </div>
        </FlowCard>
      )}

      {step === 3 && (
        <FlowCard label={label} step={3} total={4} title="Add your financial figures" wide
          lede="Lenders compare companies on the same figures: revenue, profit, debt and cash. Choose where yours come from."
          actions={<><BackButton onClick={() => router.back()} /><NextButton type="button" disabled={!hasData || importing} onClick={() => go(4)} /></>}>
          {hasData && !changing && !importing ? (
            <div className="stack-s">
              <div className="picked">
                <span className="ic"><Icon name="check" /></span>
                <div className="grow"><div className="nm">{sourceName}{chosen?.detail ? ` · ${chosen.detail}` : ""}</div><div className="meta">Figures up to {date(latest?.last_period_end)} imported</div></div>
                <button type="button" className="inline-link" onClick={() => setChanging(true)}>Use another source</button>
              </div>
              <span className="source-note"><Icon name="check" />Your figures are ready.</span>
            </div>
          ) : importing ? (
            <div className="stack-s" aria-live="polite">
              <div className="hstack spread"><b>{connecting ? `Connecting ${pick?.name ?? ""}…` : "Importing your figures…"}</b><span className="t-foot num">{running?.progress ?? 10}%</span></div>
              <Meter value={connecting ? 5 : running?.progress ?? 10} label="Import progress" />
              <p className="t-foot">This takes a few seconds. We check the figures and calculate your preliminary assessment.</p>
            </div>
          ) : (
            <>
              <div className="opts" role="radiogroup" aria-label="Source of your figures" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(148px, 1fr))" }}>
                <Option checked={plugins} onSelect={() => { setPlugins(true); setPick(null); setFile(null); }} icon="plug" name="Accounting software" desc="bexio, Abacus, Banana and more" />
                {DIRECT.map((s) => <Option key={s.key} checked={pick?.key === s.key} onSelect={() => { setPlugins(false); setPick(s); setFile(null); }} icon={s.icon} name={s.name} desc={s.desc} />)}
              </div>
              {plugins && (
                <div className="stack-s" style={{ animation: "rise .25s var(--ease) both" }}>
                  <span className="lbl">Choose your accounting software</span>
                  <div className="opts" role="radiogroup" aria-label="Accounting software" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(148px, 1fr))" }}>
                    {PLUGINS.map((s) => <Option key={s.key} checked={pick?.key === s.key} onSelect={() => setPick(s)} name={s.name} desc={s.desc} />)}
                  </div>
                </div>
              )}
              {pick && (
                <div className="stack" key={pick.key} style={{ animation: "rise .25s var(--ease) both" }}>
                  {pick.kind === "software" && (
                    <div className="note"><Icon name="lock" /><div style={{ flex: 1 }}>You sign in at {pick.key === "other" ? "your provider" : pick.name} and allow read-only access to your bookkeeping. Archia never sees your password.</div></div>
                  )}
                  {pick.kind === "file" && (
                    <>
                      <label className={`dropzone ${over ? "over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
                        onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); }}>
                        <Icon name="upload" />
                        <b>{file ? file.name : pick.key === "pdf" ? "Drop your annual report here" : "Drop your Excel or CSV file here"}</b>
                        <span className="t-foot">{file ? `${Math.max(1, Math.round(file.size / 1024))} KB · click to choose another file` : <>or <span className="inline-link">choose a file</span> ({pick.accept})</>}</span>
                        <input ref={fileRef} type="file" accept={pick.accept} hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                      </label>
                      {pick.key === "pdf" && <label className="check"><input type="checkbox" checked={aiOk} onChange={(e) => setAiOk(e.target.checked)} /><span>Let Archia's AI read the figures from the document. You check them before anything is shared.</span></label>}
                      {pick.key === "excel" && <p className="t-foot">Two closed financial years, balance sheet and income statement. Any layout works; you confirm the figures afterwards.</p>}
                    </>
                  )}
                  {pick.kind === "pod" && (
                    <div className="stack-s">
                      <div>
                        <label className="lbl" htmlFor="pod">Your pod address</label>
                        <input id="pod" className="in" type="url" value={podUrl} onChange={(e) => setPodUrl(e.target.value)} placeholder="https://yourcompany.solidcommunity.net/" />
                      </div>
                      <div className="note"><Icon name="lock" /><div style={{ flex: 1 }}>You sign in at your pod provider and give Archia read access to your financial statements only. The data stays in your pod and you can revoke access at any time.</div></div>
                    </div>
                  )}
                  {pick.kind === "person" && (
                    <div>
                      <label className="lbl" htmlFor="acc">Your accountant's email</label>
                      <input id="acc" className="in" type="email" value={accEmail} onChange={(e) => setAccEmail(e.target.value)} placeholder="name@treuhand.ch" />
                      <p className="hint">They get a link to upload or connect your figures. You can continue as soon as they have.</p>
                    </div>
                  )}
                  {pick.kind === "sample" && <div className="note"><Icon name="info" /><div>Loads the figures of a fictitious manufacturing company, so you can try every step.</div></div>}
                  <div className="hstack" style={{ justifyContent: "flex-end", gap: 10 }}>
                    {changing && <button type="button" className="btn secondary" onClick={() => { setChanging(false); setPick(null); setPlugins(false); }}>Cancel</button>}
                    <button type="button" className="btn"
                      disabled={(pick.kind === "file" && (!file || (pick.key === "pdf" && !aiOk))) || (pick.kind === "person" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(accEmail)) || (pick.kind === "pod" && !/^https?:\/\/[^\s.]+\.[^\s]+$/.test(podUrl.trim()))}
                      onClick={() => connect(pick, pick.kind === "file" ? file?.name : pick.kind === "person" ? accEmail : pick.kind === "pod" ? podUrl.trim() : undefined)}>
                      {pick.kind === "software" ? `Connect ${pick.key === "other" ? "software" : pick.name}` : pick.kind === "file" ? "Import file" : pick.kind === "person" ? "Send request" : pick.kind === "pod" ? "Connect pod" : "Load sample data"}
                    </button>
                  </div>
                </div>
              )}
              {changing && !pick && !plugins && <div><button type="button" className="inline-link" onClick={() => setChanging(false)}>Keep {sourceName}</button></div>}
              <p className="t-cap">Prototype: connections and uploads are simulated and load sample figures.</p>
            </>
          )}
        </FlowCard>
      )}

      {step === 4 && (
        <FlowCard label={label} step={4} total={4} title="Check and send" lede="Matching lenders see your company and your full profile, so they can make an offer."
          onSubmit={() => hasData && agree && !busy && submit()}
          actions={<><BackButton onClick={() => router.back()} /><NextButton disabled={!hasData || !agree} busy={busy}>Request offers</NextButton></>}>
          <div className="summary">
            <div><span className="k">Amount</span><span className="v num">{chf(amount)}</span><button type="button" className="inline-link" onClick={() => go(1)}>Edit</button></div>
            <div><span className="k">Term</span><span className="v">{years} {years === 1 ? "year" : "years"}</span><button type="button" className="inline-link" onClick={() => go(1)}>Edit</button></div>
            <div><span className="k">Purpose</span><span className="v">{purpose}</span><button type="button" className="inline-link" onClick={() => go(2)}>Edit</button></div>
            <div><span className="k">Figures</span><span className="v">{hasData ? sourceName : "Missing"}</span><button type="button" className="inline-link" onClick={() => go(3)}>{hasData ? "Edit" : "Add"}</button></div>
          </div>
          <div className="note"><Icon name="info" /><div>About <b>{chf(monthly)}</b> a month at an illustrative 3.0% a year. Lenders send indicative offers, usually within a few days.</div></div>
          <label className="check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>Share my company profile and all figures with matching lenders. <a href="/privacy#lenders" target="_blank" rel="noopener">What lenders see</a></span></label>
          <ErrorNote error={err} />
        </FlowCard>
      )}
    </FlowPage>
  );
}
export default function NewLoan() { return <Suspense><Page /></Suspense>; }
