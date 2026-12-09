/**
 * Where a company's financial figures can come from. In the prototype every source is simulated: choosing one runs the same
 * synthetic import ("muster" dataset) through the real accounting pipeline. The choice is remembered in the browser so the
 * app can show which source the company picked. Production: each entry becomes a connector behind the accounting service's
 * source-adapter port (ADR-0025); bexio already has a real OAuth adapter there.
 */
export type SourceKind = "software" | "file" | "pod" | "person" | "sample";
export type Source = { key: string; name: string; desc: string; icon: string; kind: SourceKind; accept?: string };

export const SOURCES: Source[] = [
  { key: "bexio", name: "bexio", desc: "Connect your bexio account", icon: "plug", kind: "software" },
  { key: "abacus", name: "Abacus", desc: "Connect Abacus or AbaNinja", icon: "plug", kind: "software" },
  { key: "banana", name: "Banana Accounting", desc: "Connect Banana", icon: "plug", kind: "software" },
  { key: "other", name: "Other software", desc: "Sage, Run my Accounts, Klara and more", icon: "plug", kind: "software" },
  { key: "excel", name: "Excel or CSV", desc: "Upload a balance sheet and income statement", icon: "upload", kind: "file", accept: ".xlsx,.xls,.csv" },
  { key: "pdf", name: "Annual report (PDF)", desc: "We read the figures for you", icon: "doc", kind: "file", accept: ".pdf" },
  { key: "solid", name: "Solid Pod", desc: "Share figures from your own data pod", icon: "pod", kind: "pod" },
  { key: "accountant", name: "Ask your accountant", desc: "We send them a secure request", icon: "people", kind: "person" },
  { key: "sample", name: "Sample data", desc: "Try Archia with a sample company", icon: "spark", kind: "sample" },
];

/** Accounting software plug-ins sit behind one "Accounting software" choice; the rest are shown directly. */
export const PLUGINS = SOURCES.filter((s) => s.kind === "software");
export const DIRECT = SOURCES.filter((s) => s.kind !== "software");

const KEY = "archia.source";
export type ChosenSource = { key: string; name: string; detail?: string };
export function rememberSource(org: string, s: ChosenSource) { try { localStorage.setItem(`${KEY}.${org}`, JSON.stringify(s)); } catch { /* private mode */ } }
export function chosenSource(org: string): ChosenSource | null { try { return JSON.parse(localStorage.getItem(`${KEY}.${org}`) ?? "null"); } catch { return null; } }
