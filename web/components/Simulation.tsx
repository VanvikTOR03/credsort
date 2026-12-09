"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useSyncExternalStore } from "react";
import { Icon } from "./Icon";
import { sim, type Status } from "@/lib/simulation";

export const useSim = () => useSyncExternalStore(sim.subscribe, sim.get, sim.get);

const TABS = [
  { href: "/admin/simulation", label: "Market overview" },
  { href: "/admin/simulation/live", label: "Live simulation" },
  { href: "/admin/simulation/results", label: "Results" },
];
export function SimTabs() {
  const path = usePathname();
  return (
    <nav className="sim-tabs" aria-label="Simulation">
      {TABS.map((t) => <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined}>{t.label}</Link>)}
    </nav>
  );
}

const STATUS: Record<Status, [string, string]> = { idle: ["Ready", ""], running: ["Running", "green"], paused: ["Paused", "orange"], finished: ["Finished", "blue"] };
export function StatusPill({ status }: { status: Status }) {
  const [label, tone] = STATUS[status];
  return <span className={`pill ${tone} sim-status`} role="status">{status === "running" && <span className="sim-dot" />}{label}</span>;
}

/** Start, pause, resume and reset, shown the same way on every tab. */
export function SimControls({ reset = true }: { reset?: boolean }) {
  const s = useSim();
  const router = useRouter();
  const path = usePathname();
  const start = () => { sim.start(); if (path !== "/admin/simulation/live") router.push("/admin/simulation/live"); };
  return (
    <div className="hstack sim-controls">
      <StatusPill status={s.status} />
      {s.status === "running" ? <button className="btn secondary" onClick={sim.pause}><Icon name="pause" />Pause</button>
        : s.status === "paused" ? <button className="btn secondary" onClick={sim.resume}><Icon name="play" />Resume</button>
        : <button className="btn" onClick={start}><Icon name="play" />{s.status === "finished" ? "Start again" : "Start simulation"}</button>}
      {reset && s.status !== "idle" && <button className="btn secondary" onClick={sim.reset}><Icon name="refresh" />Reset</button>}
    </div>
  );
}

export function Stat({ label, value, sub, icon, tone }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon: string; tone?: "ok" }) {
  return (
    <div className="card sim-stat">
      <div className="sim-stat-head"><span>{label}</span><span className="sim-ic"><Icon name={icon} /></span></div>
      <div className={`sim-stat-v ${tone ?? ""}`}>{value}</div>
      {sub && <div className="sim-stat-sub">{sub}</div>}
    </div>
  );
}

export const scoreTone = (s: number) => (s >= 70 ? "ok" : s >= 55 ? "warn" : "bad");
export const clock = (ms: number) => new Date(ms).toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
export const rate = (r: number) => `${r.toFixed(2)}%`;

export function SimNote() {
  return <p className="t-foot sim-note"><Icon name="info" />Simulated market: fictitious companies and lenders run by simple rule-based bots in your browser. Nothing is written to the platform.</p>;
}
