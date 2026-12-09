"use client";
import Link from "next/link";
import React from "react";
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
