"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/Icon";
import { BackButton, Choices, FlowCard, FlowPage, NextButton, Option } from "@/components/Flow";
import { CompanySearch } from "@/components/CompanySearch";
import { CANTONS, CURRENT_YEAR, INDUSTRIES, LEGAL_FORM_LABEL, SIZES, ineligible, type RegistryCompany } from "@/lib/registry";

/*
 * Sign-up. Companies: three short steps, one topic each (find your company, confirm details, create your login).
 * Lenders and accountants: one card. The progress survives a reload (sessionStorage) and browser Back goes one step back.
 */

type Kind = "company" | "lender" | "accountant";
const UID_RE = /^CHE-\d{3}\.\d{3}\.\d{3}$/;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const KEY = "archia.signup";

type State = {
  company: RegistryCompany | null; manual: boolean;
  m: { name: string; uid: string; legalForm: "AG" | "GmbH" | "Other" | ""; canton: string; founded: string };
  industry: string; employees: number; first: string; last: string; email: string; password: string; code: string; showCode: boolean; terms: boolean;
};
const EMPTY: State = { company: null, manual: false, m: { name: "", uid: "", legalForm: "", canton: "", founded: "" }, industry: "", employees: 0, first: "", last: "", email: "", password: "", code: "", showCode: false, terms: false };

/** Formats a UID while typing: CHE-123.456.789 (constraint: only digits go in, the punctuation is added for you). */
function formatUid(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 9);
  return d ? `CHE-${d.slice(0, 3)}${d.length > 3 ? "." + d.slice(3, 6) : ""}${d.length > 6 ? "." + d.slice(6) : ""}` : "";
}

function SignInLink() { return <span className="t-foot">Already registered? <Link href="/login" className="link-strong">Sign in</Link></span>; }

function Terms({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>I accept the <a href="/terms" target="_blank" rel="noopener">Terms of Use</a> and the <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>.</span>
    </label>
  );
}

function Password({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [show, setShow] = useState(false);
  const ok = value.length >= 10;
  return (
    <div>
      <label className="lbl" htmlFor="pw">Password</label>
      <div className="in-wrap">
        <input id="pw" className="in" type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="new-password" aria-describedby="pw-hint" />
        <button type="button" className="in-btn" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}><Icon name={show ? "eyeoff" : "eye"} /></button>
      </div>
      <p id="pw-hint" className="hint" style={ok ? { color: "var(--green)" } : undefined}>{ok ? "✓ " : ""}At least 10 characters</p>
    </div>
  );
}

function CompanyWizard() {
  const router = useRouter(), q = useSearchParams();
  const step = Math.min(3, Math.max(1, Number(q.get("step") ?? 1) || 1));
  const [s, setS] = useState<State>(EMPTY), [loaded, setLoaded] = useState(false);
  const [inviter, setInviter] = useState<string | null>(null), [codeErr, setCodeErr] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const set = (p: Partial<State>) => setS((x) => ({ ...x, ...p }));
  const setM = (p: Partial<State["m"]>) => setS((x) => ({ ...x, m: { ...x.m, ...p } }));

  // Restore progress (reload, or coming back from the terms page), then keep saving it. The password is never stored.
  useEffect(() => {
    try { const raw = sessionStorage.getItem(KEY); if (raw) setS({ ...EMPTY, ...JSON.parse(raw), password: "" }); } catch { /* ignore */ }
    const code = q.get("code"); if (code) setS((x) => ({ ...x, code, showCode: true }));
    setLoaded(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (loaded) sessionStorage.setItem(KEY, JSON.stringify({ ...s, password: "" })); }, [s, loaded]);

  useEffect(() => {
    const code = s.code.trim(); setInviter(null); setCodeErr("");
    if (code.length < 4) return;
    let live = true;
    const t = setTimeout(async () => {
      const r = await fetch(`/api/auth/invite?code=${encodeURIComponent(code)}`); const j = await r.json().catch(() => ({}));
      if (live) r.ok ? setInviter(j.name) : setCodeErr(j.detail ?? "Unknown code");
    }, 350);
    return () => { live = false; clearTimeout(t); };
  }, [s.code]);

  // The facts that sign-up uses, from the register or typed in by hand.
  const facts = s.company
    ? { name: s.company.name, uid: s.company.uid, legalForm: s.company.legalForm as string, canton: s.company.canton, seat: s.company.seat, founded: s.company.founded, status: s.company.status }
    : { name: s.m.name.trim(), uid: s.m.uid, legalForm: s.m.legalForm, canton: s.m.canton, seat: "", founded: Number(s.m.founded) || 0, status: "ACTIVE" as const };
  const reason = s.company ? ineligible(s.company)
    : s.m.legalForm === "Other" ? ineligible({ legalForm: "Einzelunternehmen", founded: 2000, status: "ACTIVE" })
    : s.m.founded.length === 4 && Number(s.m.founded) > CURRENT_YEAR - 2 ? ineligible({ legalForm: "AG", founded: Number(s.m.founded), status: "ACTIVE" }) : null;

  const manualOk = s.m.name.trim().length > 1 && UID_RE.test(s.m.uid) && (s.m.legalForm === "AG" || s.m.legalForm === "GmbH") && !!s.m.canton && /^(18|19|20)\d\d$/.test(s.m.founded);
  const ok1 = !reason && (s.company ? true : s.manual && manualOk);
  const ok2 = !!s.industry && s.employees > 0;
  const ok3 = s.first.trim().length > 0 && s.last.trim().length > 0 && EMAIL_RE.test(s.email) && s.password.length >= 10 && s.terms && !codeErr;

  // Guard: a step can only be reached when the steps before it are done.
  useEffect(() => { if (loaded && step > 1 && !ok1) router.replace("/signup"); else if (loaded && step > 2 && !ok2) router.replace("/signup?step=2"); }, [loaded, step]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (n: number) => router.push(n === 1 ? "/signup" : `/signup?step=${n}`);

  function pick(c: RegistryCompany) {
    // Prefill from the register (recognition over recall): industry and size are a suggestion the user can change on the next step.
    set({ company: c, manual: false, industry: s.company?.uid === c.uid && s.industry ? s.industry : c.industry, employees: s.company?.uid === c.uid && s.employees ? s.employees : c.employees });
  }

  async function submit() {
    setBusy(true); setErr("");
    const body = {
      type: "SME", legal_name: facts.name, uid: facts.uid, legal_form: facts.legalForm, industry: s.industry, canton: facts.canton, employees: s.employees,
      name: `${s.first.trim()} ${s.last.trim()}`, email: s.email.trim(), password: s.password, referral_code: s.code.trim().toUpperCase() || null, terms: s.terms,
    };
    const r = await fetch("/api/auth/signup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (r.ok) { sessionStorage.removeItem(KEY); location.href = "/sme/loans/new?first=1"; return; }
    const j = await r.json().catch(() => ({}));
    setErr(j.code === "email_taken" ? "An account with this email already exists. Sign in instead, or use another email." : j.detail ?? "Could not create the account. Please try again.");
    setBusy(false);
  }

  if (!loaded) return null;

  if (step === 1) return (
    <FlowCard label="Create account" step={1} total={3} title="Find your company" lede="We look it up in the Swiss commercial register, so you don't have to type the details." onSubmit={() => ok1 && go(2)}
      actions={<><BackButton href="/" label="Cancel" /><NextButton disabled={!ok1} /></>}>
      {!s.company && !s.manual && <CompanySearch onPick={pick} autoFocus />}
      {s.company && (
        <div className="stack-s">
          <div className="picked">
            <span className="ic"><Icon name="building" /></span>
            <div className="grow"><div className="nm">{s.company.name}</div><div className="meta">{s.company.uid} · {s.company.seat}</div></div>
            <button type="button" className="inline-link" onClick={() => set({ company: null })}>Change</button>
          </div>
          <span className="source-note"><Icon name="check" />Found in the commercial register (Zefix, demo data)</span>
        </div>
      )}
      {reason && <div className="note warn" role="alert"><Icon name="warning" /><div>{reason}</div></div>}
      {s.manual && (
        <div className="stack">
          <div><label className="lbl" htmlFor="mn">Registered company name</label><input id="mn" className="in" value={s.m.name} onChange={(e) => setM({ name: e.target.value })} autoComplete="organization" autoFocus /></div>
          <div className="cols-2">
            <div>
              <label className="lbl" htmlFor="mu">UID</label>
              <input id="mu" className={`in ${s.m.uid.length === 15 && !UID_RE.test(s.m.uid) ? "err" : ""}`} value={s.m.uid} onChange={(e) => setM({ uid: formatUid(e.target.value) })} placeholder="CHE-123.456.789" inputMode="numeric" />
            </div>
            <div><label className="lbl" htmlFor="mf">Founded (year)</label><input id="mf" className="in" value={s.m.founded} onChange={(e) => setM({ founded: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="2014" inputMode="numeric" /></div>
          </div>
          <div>
            <span className="lbl">Legal form</span>
            <div className="opts c3" role="radiogroup" aria-label="Legal form">
              <Option checked={s.m.legalForm === "AG"} onSelect={() => setM({ legalForm: "AG" })} icon="building" name="AG" />
              <Option checked={s.m.legalForm === "GmbH"} onSelect={() => setM({ legalForm: "GmbH" })} icon="building" name="GmbH" />
              <Option checked={s.m.legalForm === "Other"} onSelect={() => setM({ legalForm: "Other" })} icon="more" name="Other" />
            </div>
          </div>
          <div><label className="lbl" htmlFor="mc">Canton of the registered office</label><select id="mc" className="in" value={s.m.canton} onChange={(e) => setM({ canton: e.target.value })}><option value="">Choose…</option>{CANTONS.map((c) => <option key={c}>{c}</option>)}</select></div>
        </div>
      )}
      <div>
        {s.manual
          ? <button type="button" className="inline-link" onClick={() => set({ manual: false })}>Search the commercial register instead</button>
          : !s.company && <button type="button" className="inline-link" onClick={() => set({ manual: true })}>Enter company details manually</button>}
      </div>
    </FlowCard>
  );

  if (step === 2) return (
    <FlowCard label="Create account" step={2} total={3} title="Tell us about your company" lede="Lenders use industry and size to decide whether your request fits them." onSubmit={() => ok2 && go(3)}
      actions={<><BackButton onClick={() => router.back()} /><NextButton disabled={!ok2} /></>}>
      <div className="facts" aria-label="From the commercial register">
        <div><div className="k">Company</div><div className="v">{facts.name}</div></div>
        <div><div className="k">Legal form</div><div className="v">{LEGAL_FORM_LABEL[facts.legalForm] ?? facts.legalForm}</div></div>
        <div><div className="k">UID</div><div className="v num">{facts.uid}</div></div>
        <div><div className="k">Registered office</div><div className="v">{facts.seat ? `${facts.seat}, ` : ""}{facts.canton}</div></div>
        <div><div className="k">Founded</div><div className="v num">{facts.founded}</div></div>
        <div><div className="k">Status</div><div className="v"><span className="pill green">Active</span></div></div>
      </div>
      {s.company && <span className="source-note" style={{ marginTop: -8 }}><Icon name="check" />From the commercial register. Wrong? <button type="button" className="inline-link" onClick={() => go(1)}>Pick another company</button></span>}
      <div>
        <label className="lbl" htmlFor="ind">Industry</label>
        <select id="ind" className="in" value={s.industry} onChange={(e) => set({ industry: e.target.value })}><option value="">Choose…</option>{INDUSTRIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
      <div>
        <span className="lbl" id="emp-l">Employees</span>
        <Choices label="Employees" value={s.employees} options={SIZES} onChange={(v) => set({ employees: v })} />
      </div>
    </FlowCard>
  );

  return (
    <FlowCard label="Create account" step={3} total={3} title="Create your account" lede={<>You will sign in with this email. Creating a profile is free.</>} onSubmit={() => ok3 && !busy && submit()}
      actions={<><BackButton onClick={() => router.back()} /><NextButton disabled={!ok3} busy={busy}>Create account</NextButton></>}>
      <div className="cols-2">
        <div><label className="lbl" htmlFor="fn">First name</label><input id="fn" className="in" value={s.first} onChange={(e) => set({ first: e.target.value })} autoComplete="given-name" autoFocus /></div>
        <div><label className="lbl" htmlFor="ln">Last name</label><input id="ln" className="in" value={s.last} onChange={(e) => set({ last: e.target.value })} autoComplete="family-name" /></div>
      </div>
      <div>
        <label className="lbl" htmlFor="em">Business email</label>
        <input id="em" className={`in ${s.email && !EMAIL_RE.test(s.email) ? "err" : ""}`} type="email" value={s.email} onChange={(e) => set({ email: e.target.value })} autoComplete="username" placeholder="name@company.ch" />
        {s.email && !EMAIL_RE.test(s.email) && <p className="hint err">Enter an email like name@company.ch</p>}
      </div>
      <Password value={s.password} onChange={(v) => set({ password: v })} />
      {s.showCode ? (
        <div>
          <label className="lbl" htmlFor="inv">Invitation code (optional)</label>
          <input id="inv" className={`in ${codeErr ? "err" : ""}`} value={s.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} placeholder="CS-XXXXXX" />
          {inviter && <p className="hint" style={{ color: "var(--green)" }}>✓ Invited by {inviter}</p>}
          {codeErr && <p className="hint err">{codeErr}</p>}
        </div>
      ) : <div><button type="button" className="inline-link" onClick={() => set({ showCode: true })}>I have an invitation code</button></div>}
      <Terms checked={s.terms} onChange={(v) => set({ terms: v })} />
      {err && <div className="note warn" role="alert"><Icon name="warning" /><div>{err}</div></div>}
    </FlowCard>
  );
}

const ORG_TITLE: Record<Exclude<Kind, "company">, string> = { lender: "Create a lender account", accountant: "Create an accountant account" };
const ORG_NAME: Record<Exclude<Kind, "company">, string> = { lender: "Institution name", accountant: "Firm name" };

function OrgSignup({ kind }: { kind: Exclude<Kind, "company"> }) {
  const [f, setF] = useState({ legal_name: "", uid: "", first: "", last: "", email: "", password: "", terms: false });
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setF((x) => ({ ...x, [k]: v }));
  const ok = f.legal_name.trim().length > 1 && UID_RE.test(f.uid) && f.first.trim() && f.last.trim() && EMAIL_RE.test(f.email) && f.password.length >= 10 && f.terms;

  async function submit() {
    setBusy(true); setErr("");
    const body = { type: kind === "lender" ? "LENDER" : "FIDUCIARY", legal_name: f.legal_name.trim(), uid: f.uid, name: `${f.first.trim()} ${f.last.trim()}`, email: f.email.trim(), password: f.password, terms: f.terms };
    const r = await fetch("/api/auth/signup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (r.ok) { location.href = "/"; return; }
    const j = await r.json().catch(() => ({}));
    setErr(j.code === "email_taken" ? "An account with this email already exists." : j.detail ?? "Could not create the account."); setBusy(false);
  }

  return (
    <FlowCard label={kind === "lender" ? "For lenders" : "For accountants"} title={ORG_TITLE[kind]}
      lede={kind === "lender" ? "We verify every institution before it sees requests. This usually takes one working day." : "Manage your clients' profiles and loan requests in one place."}
      onSubmit={() => ok && !busy && submit()}
      actions={<><BackButton href="/login" label="Cancel" /><NextButton disabled={!ok} busy={busy}>Create account</NextButton></>}>
      <div className="cols-2">
        <div><label className="lbl" htmlFor="cn">{ORG_NAME[kind]}</label><input id="cn" className="in" value={f.legal_name} onChange={(e) => set("legal_name", e.target.value)} autoComplete="organization" autoFocus /></div>
        <div><label className="lbl" htmlFor="uid">UID</label><input id="uid" className="in" value={f.uid} onChange={(e) => set("uid", formatUid(e.target.value))} placeholder="CHE-123.456.789" inputMode="numeric" /></div>
        <div><label className="lbl" htmlFor="fn">First name</label><input id="fn" className="in" value={f.first} onChange={(e) => set("first", e.target.value)} autoComplete="given-name" /></div>
        <div><label className="lbl" htmlFor="ln">Last name</label><input id="ln" className="in" value={f.last} onChange={(e) => set("last", e.target.value)} autoComplete="family-name" /></div>
      </div>
      <div><label className="lbl" htmlFor="em">Work email</label><input id="em" className="in" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} autoComplete="username" /></div>
      <Password value={f.password} onChange={(v) => set("password", v)} />
      <Terms checked={f.terms} onChange={(v) => set("terms", v)} />
      {err && <div className="note warn" role="alert"><Icon name="warning" /><div>{err}</div></div>}
      <p className="t-foot">Signing up a company? <Link href="/signup" className="inline-link">Create a company account</Link></p>
    </FlowCard>
  );
}

function Router() {
  const q = useSearchParams();
  const kind = (["lender", "accountant"].includes(q.get("type") ?? "") ? q.get("type") : "company") as Kind;
  return <FlowPage right={<SignInLink />}>{kind === "company" ? <CompanyWizard /> : <OrgSignup kind={kind} />}</FlowPage>;
}
export default function Signup() { return <Suspense><Router /></Suspense>; }
