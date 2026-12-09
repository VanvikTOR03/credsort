"use client";
import Link from "next/link";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon, Logo } from "./Icon";

/**
 * Building blocks for focused, step-by-step flows (sign-up, loan request).
 * Design principles (Norman, user-centred design):
 *  - Visibility: every step says where you are ("2 of 3") and shows a progress bar.
 *  - Mapping: Back sits left, Continue right, in the same place on every step; browser Back goes one step back.
 *  - Constraints: Continue is disabled until the step is valid, and a hint says what is missing.
 *  - Feedback: selected options get a filled border and a check mark; busy buttons show a spinner.
 *  - Consistency: the same card, header and buttons in every flow.
 */

export function FlowHeader({ right }: { right?: React.ReactNode }) {
  return (
    <header className="pubbar">
      <div className="container"><Logo /><div className="right">{right}</div></div>
    </header>
  );
}

export function FlowPage({ right, children }: { right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flow">
      <FlowHeader right={right} />
      <main className="flow-main">{children}</main>
    </div>
  );
}

export function FlowCard({ label, step, total, title, lede, children, actions, wide, onSubmit }:
  { label: string; step?: number; total?: number; title: string; lede?: React.ReactNode; children: React.ReactNode; actions: React.ReactNode; wide?: boolean; onSubmit?: () => void }) {
  const body = (
    <>
      <div className="flow-meta"><span>{label}</span>{step && total ? <span className="count">{step} of {total}</span> : null}</div>
      {step && total ? (
        <div className="progress" role="progressbar" aria-label={`${label} progress`} aria-valuemin={1} aria-valuemax={total} aria-valuenow={step}>
          {Array.from({ length: total }, (_, i) => <i key={i} className={i < step ? "on" : ""} />)}
        </div>
      ) : null}
      <h1>{title}</h1>
      {lede && <p className="lede">{lede}</p>}
      <div className="flow-body" key={`${label}-${step}`}>{children}</div>
      <div className="flow-actions">{actions}</div>
    </>
  );
  // A form, so Enter on the last field moves on (when the step is valid).
  if (onSubmit) return <form className={`flow-card ${wide ? "wide" : ""}`} noValidate onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>{body}</form>;
  return <section className={`flow-card ${wide ? "wide" : ""}`}>{body}</section>;
}

export function BackButton({ onClick, href, label = "Back" }: { onClick?: () => void; href?: string; label?: string }) {
  const inner = <><Icon name="back" />{label}</>;
  if (href) return <Link href={href} className="btn secondary">{inner}</Link>;
  return <button type="button" className="btn secondary" onClick={onClick}>{inner}</button>;
}

export function NextButton({ disabled, busy, children = "Continue", type = "submit", onClick }: { disabled?: boolean; busy?: boolean; children?: React.ReactNode; type?: "submit" | "button"; onClick?: () => void }) {
  return (
    <button type={type} className="btn" disabled={disabled || busy} onClick={onClick}>
      {busy ? <span className="spinner" /> : null}{children}{!busy && <Icon name="arrow" className="arrow" />}
    </button>
  );
}

/** A large, tappable radio option. Use inside an element with role="radiogroup". */
export function Option({ checked, onSelect, icon, name, desc, row, disabled }: { checked: boolean; onSelect: () => void; icon?: string; name: string; desc?: string; row?: boolean; disabled?: boolean }) {
  return (
    <button type="button" role="radio" aria-checked={checked} className={`opt ${row ? "row-opt" : ""}`} onClick={onSelect} disabled={disabled}
      onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); onSelect(); } }}>
      {icon && <span className="ic"><Icon name={icon} /></span>}
      <span style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
        <span className="name">{name}</span>
        {desc && <span className="desc">{desc}</span>}
      </span>
      <span className="tick" aria-hidden="true"><Icon name="check" /></span>
    </button>
  );
}

/** Small radio chips (term, size brackets). */
export function Choices<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="choice-row" role="radiogroup" aria-label={label}>
      {options.map((o) => <button key={String(o.value)} type="button" role="radio" aria-checked={value === o.value} className="choice" onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  );
}

/** iOS-style wheel picker: scroll (or drag, arrow keys, click) to pick one value; the row in the middle band is selected. */
export function Wheel<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const ROW = 40;
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(() => Math.max(0, options.findIndex((o) => o.value === value)) * ROW);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  useLayoutEffect(() => { if (box.current) box.current.scrollTop = idx * ROW; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function onScroll() {
    const top = box.current?.scrollTop ?? 0;
    setPos(top);
    const i = Math.min(options.length - 1, Math.max(0, Math.round(top / ROW)));
    if (options[i].value !== value) onChange(options[i].value);
  }
  const go = (i: number) => box.current?.scrollTo({ top: Math.min(options.length - 1, Math.max(0, i)) * ROW, behavior: "smooth" });

  return (
    <div className="wheel" style={{ "--row": `${ROW}px` } as React.CSSProperties}>
      <div className="wheel-band" aria-hidden="true" />
      <div ref={box} className="wheel-scroll" onScroll={onScroll} tabIndex={0} role="spinbutton" aria-label={label}
        aria-valuenow={idx} aria-valuemin={0} aria-valuemax={options.length - 1} aria-valuetext={options[idx]?.label}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); go(idx + 1); }
          if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); go(idx - 1); }
          if (e.key === "Home") { e.preventDefault(); go(0); }
          if (e.key === "End") { e.preventDefault(); go(options.length - 1); }
        }}>
        {options.map((o, i) => {
          const d = Math.max(-3, Math.min(3, (i * ROW - pos) / ROW));
          return (
            <div key={String(o.value)} className={`wheel-item ${i === idx ? "on" : ""}`} onClick={() => go(i)}
              style={{ transform: `rotateX(${-d * 18}deg)`, opacity: 1 - Math.abs(d) * 0.28 }}>{o.label}</div>
          );
        })}
      </div>
    </div>
  );
}

/** A field that shows the chosen value; clicking it opens the wheel below to change it, Done (or a click outside) closes it. */
export function WheelField<T extends string | number>({ id, value, options, onChange, label }: { id: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); field.current?.focus(); } };
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  const current = options.find((o) => o.value === value)?.label ?? "";
  return (
    <div className="wheel-field" ref={wrap}>
      <button ref={field} id={id} type="button" className={`in wheel-trigger ${open ? "open" : ""}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{current}</span><Icon name="chevron" className="wheel-chev" />
      </button>
      {open && (
        <div className="wheel-pop" role="dialog" aria-label={label}>
          <Wheel label={label} value={value} options={options} onChange={onChange} />
          <button type="button" className="btn sm" onClick={() => { setOpen(false); field.current?.focus(); }}>Done</button>
        </div>
      )}
    </div>
  );
}
