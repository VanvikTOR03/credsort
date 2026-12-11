"use client";
import { useEffect, useState } from "react";
import { api, invalidate, useApi } from "@/lib/client/api";
import { Button, Card, ErrorNote, PageHeader, Seg, Skeleton } from "@/components/ui";
import { Tile } from "@/components/Icon";
import { useToast } from "@/components/Providers";
import { INDUSTRIES } from "@/lib/registry";

const CATS = [{ value: "A", label: "A" }, { value: "B", label: "B" }, { value: "C", label: "C" }, { value: "D", label: "D" }];
const CAT_WORD: Record<string, string> = { A: "Only the strongest companies", B: "Solid companies and better", C: "Includes companies to watch", D: "Every category" };
// Ratios a lender thinks of in percent are shown in percent and stored as fractions (0.25); the others are multiples (×).
const LIMITS: { key: string; label: string; kind: "min" | "max"; unit: "%" | "×"; hint: string }[] = [
  { key: "equity_ratio", label: "Equity ratio", kind: "min", unit: "%", hint: "at least, e.g. 25" },
  { key: "ebitda_margin", label: "EBITDA margin", kind: "min", unit: "%", hint: "at least, e.g. 8" },
  { key: "dscr", label: "Debt service coverage", kind: "min", unit: "×", hint: "at least, 1.2 is common" },
  { key: "debt_to_ebitda", label: "Debt / EBITDA", kind: "max", unit: "×", hint: "at most, e.g. 4" },
];
const WEIGHTS = [{ key: "assessment_score", label: "Overall score" }, { key: "equity_ratio", label: "Equity ratio" }, { key: "ebitda_margin", label: "EBITDA margin" }, { key: "debt_to_ebitda", label: "Debt / EBITDA" }, { key: "revenue_growth", label: "Revenue growth" }];
const LEVEL = ["Ignore", "Low", "Some", "Medium", "High", "Top"];

const grouped = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, "'");
const toShown = (unit: string, v: any) => (v === undefined || v === null || v === "" ? "" : unit === "%" ? String(parseFloat((Number(v) * 100).toFixed(4))) : String(v));
const toStored = (unit: string, v: string) => (unit === "%" ? String(parseFloat((Number(v) / 100).toFixed(6))) : v);

export default function Criteria() {
  const toast = useToast();
  const cur = useApi<{ version: number; criteria: any }>("marketplace", "/v1/lender/criteria");
  const [c, setC] = useState<any>(null), [err, setErr] = useState<any>(null), [busy, setBusy] = useState(false), [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!cur.data || c) return;
    const k = cur.data.criteria ?? {};
    const lim: Record<string, string> = {};
    for (const l of LIMITS) lim[l.key] = toShown(l.unit, k[l.kind]?.[l.key]);
    setC({ industries: k.industries ?? [], amount_min: k.amount_min ? String(Math.round(Number(k.amount_min))) : "", amount_max: k.amount_max ? String(Math.round(Number(k.amount_max))) : "",
      min_assessment_category: k.min_assessment_category ?? "C", limits: lim, weights: k.weights ?? {} });
  }, [cur.data, c]);
  if (!c) return <div className="stack-l"><PageHeader title="Criteria" /><Skeleton h={260} r={20} /></div>;
  const set = (patch: any) => { setC({ ...c, ...patch }); setDirty(true); };

  async function save() {
    setErr(null); setBusy(true);
    const clean: any = { min_assessment_category: c.min_assessment_category };
    if (c.industries.length) clean.industries = c.industries;
    if (c.amount_min) clean.amount_min = c.amount_min;
    if (c.amount_max) clean.amount_max = c.amount_max;
    for (const l of LIMITS) { const v = c.limits[l.key]; if (v !== "" && !Number.isNaN(Number(v))) clean[l.kind] = { ...(clean[l.kind] ?? {}), [l.key]: toStored(l.unit, v) }; }
    const w = Object.fromEntries(Object.entries(c.weights ?? {}).filter(([, v]) => Number(v) > 0)); if (Object.keys(w).length) clean.weights = w;
    try { await api("marketplace", "/v1/lender/criteria", { method: "PUT", body: { criteria: clean } }); invalidate(); setDirty(false); toast("Criteria saved. Matches update now."); }
    catch (e: any) { setErr(e); } finally { setBusy(false); }
  }

  const all = !c.industries.length;
  return (
    <div className="stack-l crit">
      <PageHeader title="Criteria" subtitle={<span>Which loan requests you see. Version {cur.data?.version ?? 0}{dirty ? " · unsaved changes" : ""}</span>} />
      <div className="crit-grid">
        <Card className="crit-card">
          <div className="crit-h"><Tile name="loan" size="sm" /><div><div className="t-head">Loan size</div><div className="t-foot">Requests outside this range are not shown.</div></div></div>
          <div className="crit-two">
            <label className="of-field"><span className="lbl">From</span><span className="affix"><span className="pre">CHF</span><input inputMode="numeric" value={grouped(c.amount_min)} placeholder="Any" onChange={(e) => set({ amount_min: e.target.value.replace(/\D/g, "").slice(0, 9) })} /></span></label>
            <label className="of-field"><span className="lbl">To</span><span className="affix"><span className="pre">CHF</span><input inputMode="numeric" value={grouped(c.amount_max)} placeholder="No limit" onChange={(e) => set({ amount_max: e.target.value.replace(/\D/g, "").slice(0, 9) })} /></span></label>
          </div>
        </Card>

        <Card className="crit-card">
          <div className="crit-h"><Tile name="gauge" size="sm" /><div><div className="t-head">Lowest category you accept</div><div className="t-foot">{CAT_WORD[c.min_assessment_category]}. A is strongest.</div></div></div>
          <Seg full label="Lowest category" options={CATS} value={c.min_assessment_category} onChange={(v) => set({ min_assessment_category: v })} />
        </Card>

        <Card className="crit-card crit-wide">
          <div className="crit-h"><Tile name="building" size="sm" /><div><div className="t-head">Industries</div><div className="t-foot">{all ? "None selected: you see every industry." : `${c.industries.length} selected.`}</div></div>
            {!all && <button type="button" className="link-btn" onClick={() => set({ industries: [] })}>Clear</button>}</div>
          <div className="crit-chips">{INDUSTRIES.map(([v, label]) => {
            const on = c.industries.includes(v);
            return <button key={v} type="button" className="chip" aria-pressed={on} onClick={() => set({ industries: on ? c.industries.filter((x: string) => x !== v) : [...c.industries, v] })}>{label}</button>;
          })}</div>
        </Card>

        <Card className="crit-card crit-wide">
          <div className="crit-h"><Tile name="sliders" size="sm" /><div><div className="t-head">Financial limits</div><div className="t-foot">Leave empty for no limit.</div></div></div>
          <div className="crit-four">{LIMITS.map((l) => (
            <label key={l.key} className="of-field"><span className="lbl">{l.label}</span>
              <span className="affix"><input inputMode="decimal" value={c.limits[l.key]} placeholder="Any" onChange={(e) => set({ limits: { ...c.limits, [l.key]: e.target.value.replace(",", ".").replace(/[^\d.]/g, "") } })} /><span className="post">{l.unit}</span></span>
              <span className="crit-hint">{l.hint}</span></label>
          ))}</div>
        </Card>

        <Card className="crit-card crit-wide">
          <div className="crit-h"><Tile name="star" size="sm" /><div><div className="t-head">What matters most</div><div className="t-foot">Orders your matches. It never hides a request.</div></div></div>
          <div className="crit-weights">{WEIGHTS.map((w) => { const v = Number(c.weights?.[w.key] ?? 0); return (
            <div key={w.key} className="crit-w">
              <div className="hstack spread"><span>{w.label}</span><span className={`crit-lvl ${v ? "on" : ""}`}>{LEVEL[v]}</span></div>
              <input type="range" min={0} max={5} step={1} value={v} style={{ "--p": `${v * 20}%` } as any} onChange={(e) => set({ weights: { ...c.weights, [w.key]: Number(e.target.value) } })} aria-label={w.label} />
            </div>); })}</div>
        </Card>
      </div>
      <ErrorNote error={err} />
      <div className="crit-bar"><Button loading={busy} disabled={!dirty} onClick={save}>Save criteria</Button></div>
    </div>
  );
}
