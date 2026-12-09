"use client";
import React, { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";
import { fold, ineligible, type RegistryCompany } from "@/lib/registry";

/** Highlights the typed part of a name, so the user sees why a result matched. */
function Mark({ text, q }: { text: string; q: string }) {
  const i = fold(text).indexOf(fold(q));
  if (!q || i < 0) return <>{text}</>;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

/**
 * Type-ahead search in the commercial register, like a location field: suggestions appear as you type.
 * WAI-ARIA combobox: arrow keys move through the list, Enter picks, Escape closes. Ineligible companies stay visible with the reason.
 */
export function CompanySearch({ onPick, autoFocus }: { onPick: (c: RegistryCompany) => void; autoFocus?: boolean }) {
  const [q, setQ] = useState(""), [res, setRes] = useState<RegistryCompany[]>([]), [open, setOpen] = useState(false);
  const [active, setActive] = useState(0), [busy, setBusy] = useState(false), [searched, setSearched] = useState(false);
  const id = useId(), box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setRes([]); setSearched(false); return; }
    let live = true; setBusy(true);
    const t = setTimeout(async () => {
      const r = await fetch(`/api/registry?q=${encodeURIComponent(term)}`).then((x) => x.json()).catch(() => ({ results: [] }));
      if (!live) return;
      setRes(r.results ?? []); setActive(0); setBusy(false); setSearched(true); setOpen(true);
    }, 140);
    return () => { live = false; clearTimeout(t); };
  }, [q]);

  useEffect(() => {
    const off = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", off); return () => document.removeEventListener("mousedown", off);
  }, []);

  function pick(c: RegistryCompany) { onPick(c); setOpen(false); }
  function key(e: React.KeyboardEvent) {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { setOpen(true); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, res.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { if (open && res[active]) { e.preventDefault(); pick(res[active]); } }
    else if (e.key === "Escape") setOpen(false);
  }
  const show = open && q.trim().length >= 2 && searched;

  return (
    <div className="combo" ref={box}>
      <label className="lbl" htmlFor={`${id}-in`}>Company name or UID</label>
      <div className="in-wrap lead">
        <Icon name="search" className="in-ic" />
        <input id={`${id}-in`} className="in" value={q} autoFocus={autoFocus} autoComplete="off" spellCheck={false} placeholder="e.g. Muster Metallbau or CHE-412.587.903"
          role="combobox" aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={show && res[active] ? `${id}-o${active}` : undefined}
          onChange={(e) => setQ(e.target.value)} onFocus={() => setOpen(true)} onKeyDown={key} />
        {busy && <span className="in-btn" aria-hidden="true"><span className="spinner" style={{ width: 15, height: 15 }} /></span>}
      </div>
      {show && (
        <ul className="combo-list" id={`${id}-list`} role="listbox" aria-label="Companies in the commercial register">
          {res.length === 0 && <li className="combo-empty">No company found for "{q.trim()}". Check the spelling, try the UID, or enter the details yourself below.</li>}
          {res.map((c, i) => {
            const why = ineligible(c);
            return (
              <li key={c.uid} id={`${id}-o${i}`} role="option" aria-selected={i === active} className="combo-opt"
                onMouseEnter={() => setActive(i)} onMouseDown={(e) => { e.preventDefault(); pick(c); }}>
                <span className="ic"><Icon name="building" /></span>
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span className="nm"><Mark text={c.name} q={q.trim()} /></span>
                  <span className="meta" style={{ display: "block" }}>{c.uid} · {c.seat} · {c.legalForm}</span>
                </span>
                {why && <span className="pill orange">{c.status !== "ACTIVE" ? "In liquidation" : "Not eligible"}</span>}
              </li>
            );
          })}
          <li className="combo-foot" aria-hidden="true"><Icon name="shield" />Commercial register (Zefix), demo data</li>
        </ul>
      )}
    </div>
  );
}
