/**
 * Market simulation for the Archia team demo (ADR-0034).
 *
 * Archia is B2B, so an audience cannot try it themselves. This shows how the market is expected to work with simple rule-based
 * bots: 24 fictitious companies publish loan requests, 8 fictitious lender bots apply fixed criteria and price offers with a
 * formula, and each company takes the cheapest offer. No AI, no network, nothing written to the platform: the whole run is
 * planned up front from a seed and played back on a clock, so it is cheap, repeatable and works offline.
 *
 * The rules mirror the real product: matching on amount, industry and minimum score (marketplace criteria), offers stay
 * anonymous until the company pays the CHF 190 unlock fee, lenders pay a success fee of 0.75 % (min 2,000, cap 7,500) after payout.
 */

export type SimCompany = {
  id: string; name: string; founded: number; city: string; industry: string;
  revenue: number; ebitdaMargin: number; score: number; amount: number; termMonths: number; purpose: string;
};
export type SimLender = {
  id: string; name: string; kind: string; amountMin: number; amountMax: number; industries: string[] | null;
  minScore: number; baseRate: number; appetite: number;
};

export const UNLOCK_FEE = 190;
export const successFee = (amount: number) => Math.min(7500, Math.max(2000, amount * 0.0075));

const c = (id: string, name: string, founded: number, city: string, industry: string, revenue: number, ebitdaMargin: number, score: number, amount: number, termMonths: number, purpose: string): SimCompany =>
  ({ id, name, founded, city, industry, revenue, ebitdaMargin, score, amount, termMonths, purpose });

/** All fictitious. */
export const COMPANIES: SimCompany[] = [
  c("alpina", "Alpina Robotics AG", 2018, "Zürich", "manufacturing", 4_800_000, 18.2, 82, 500_000, 36, "New assembly robots"),
  c("helvetica", "Helvetica Präzision AG", 1998, "Winterthur", "manufacturing", 7_200_000, 12.4, 76, 750_000, 60, "CNC machine replacement"),
  c("novara", "Novara Digital GmbH", 2021, "Zug", "software", 2_100_000, 24.1, 88, 250_000, 36, "Hire four engineers"),
  c("riviera", "Riviera Foods AG", 2012, "Lausanne", "retail", 3_600_000, 9.8, 64, 400_000, 48, "Cold storage"),
  c("aare", "Aare Logistics AG", 2009, "Bern", "logistics", 5_400_000, 14.2, 79, 1_200_000, 60, "Electric delivery trucks"),
  c("lago", "Lago Gastro GmbH", 2013, "Lugano", "hospitality", 1_900_000, 7.2, 57, 180_000, 36, "Restaurant renovation"),
  c("zuger", "Zuger Cloud Services AG", 2017, "Zug", "software", 3_800_000, 19.5, 84, 700_000, 36, "Data centre capacity"),
  c("bergblick", "Bergblick Bau AG", 2006, "Chur", "construction", 8_300_000, 8.4, 66, 1_500_000, 48, "Construction machinery"),
  c("sonnenhof", "Sonnenhof Bäckerei GmbH", 2005, "Luzern", "retail", 2_400_000, 10.5, 69, 150_000, 48, "Second oven line"),
  c("medtech", "Aare Medtech AG", 2018, "Aarau", "healthcare", 3_300_000, 16.8, 77, 600_000, 48, "Clean-room expansion"),
  c("engadin", "Engadin Hotels AG", 1999, "St. Moritz", "hospitality", 6_500_000, 6.1, 52, 1_800_000, 60, "Spa refurbishment"),
  c("seeland", "Seeland Logistik AG", 2012, "Biel/Bienne", "logistics", 6_100_000, 11.0, 71, 900_000, 60, "Warehouse extension"),
  c("zuerichsee", "Zürichsee Software GmbH", 2019, "Rapperswil-Jona", "software", 1_400_000, 21.0, 73, 200_000, 36, "Product development"),
  c("thurgauer", "Thurgauer Obst AG", 2001, "Weinfelden", "retail", 4_100_000, 9.1, 68, 350_000, 60, "Cooling warehouse"),
  c("leman", "Léman Transports SA", 2009, "Lausanne", "logistics", 7_800_000, 10.2, 70, 1_100_000, 60, "Fleet renewal"),
  c("fribourg", "Fribourg Print GmbH", 2010, "Fribourg", "services", 1_600_000, 5.4, 54, 160_000, 36, "Printing press"),
  c("rheintal", "Rheintal Elektro GmbH", 2016, "Altstätten", "construction", 2_700_000, 12.9, 72, 220_000, 36, "Working capital"),
  c("metallbau", "Muster Metallbau AG", 2014, "St. Gallen", "manufacturing", 3_900_000, 13.5, 75, 450_000, 60, "Laser cutting line"),
  c("jura", "Jura Uhrenteile SA", 2003, "La Chaux-de-Fonds", "manufacturing", 5_000_000, 15.3, 80, 800_000, 60, "Precision tooling"),
  c("holzbau", "Muster Holzbau GmbH", 2011, "Herisau", "construction", 2_200_000, 9.6, 63, 300_000, 48, "Timber workshop"),
  c("basilea", "Basilea Pharma Logistik AG", 2015, "Basel", "logistics", 4_400_000, 12.0, 74, 650_000, 48, "Temperature-controlled fleet"),
  c("valais", "Valais Vins SA", 2008, "Sion", "retail", 2_900_000, 11.8, 67, 280_000, 48, "Cellar equipment"),
  c("glarner", "Glarner Textil AG", 1996, "Glarus", "manufacturing", 3_100_000, 7.9, 59, 380_000, 60, "Weaving machines"),
  c("emmental", "Emmental Agro GmbH", 2007, "Burgdorf", "retail", 2_000_000, 8.8, 61, 240_000, 48, "Farm shop and storage"),
];

const l = (id: string, name: string, kind: string, amountMin: number, amountMax: number, industries: string[] | null, minScore: number, baseRate: number, appetite: number): SimLender =>
  ({ id, name, kind, amountMin, amountMax, industries, minScore, baseRate, appetite });

/** All fictitious. Criteria work like the lender criteria in the marketplace: amount range, industries, minimum score. */
export const LENDERS: SimLender[] = [
  l("rbz", "Regionalbank Zürich", "Regional bank", 100_000, 1_000_000, null, 60, 3.6, 0.75),
  l("kbb", "Kantonalbank Bern", "Cantonal bank", 200_000, 2_000_000, ["manufacturing", "software", "construction", "logistics"], 70, 3.3, 0.7),
  l("hdp", "Helvetia Debt Partners", "Private debt fund", 100_000, 3_000_000, null, 55, 5.2, 0.8),
  l("oss", "Ostschweiz Sparkasse", "Savings bank", 50_000, 800_000, ["retail", "construction", "hospitality", "services"], 62, 3.8, 0.65),
  l("lcp", "Léman Crédit PME", "Non-bank lender", 100_000, 1_500_000, ["retail", "logistics", "hospitality", "services", "healthcare"], 58, 4.6, 0.7),
  l("amf", "Alpen Mezzanine Fund", "Private debt fund", 750_000, 5_000_000, null, 65, 5.8, 0.6),
  l("zgb", "Zentralschweizer Gewerbebank", "Regional bank", 100_000, 1_200_000, ["retail", "hospitality", "construction", "services", "manufacturing"], 60, 3.9, 0.6),
  l("scp", "Swiss SME Credit Pool", "Online lender", 50_000, 400_000, null, 50, 5.6, 0.85),
];

export const companyById = Object.fromEntries(COMPANIES.map((x) => [x.id, x]));
export const lenderById = Object.fromEntries(LENDERS.map((x) => [x.id, x]));
export const demand = COMPANIES.reduce((s, x) => s + x.amount, 0);

/** The lender bot's rule: does this request fit my criteria? */
export const matches = (ld: SimLender, co: SimCompany) =>
  co.amount >= ld.amountMin && co.amount <= ld.amountMax && co.score >= ld.minScore && (!ld.industries || ld.industries.includes(co.industry));

export type SimEvent =
  | { t: number; type: "request"; co: string }
  | { t: number; type: "matched"; co: string; lenders: string[] }
  | { t: number; type: "offer"; co: string; lender: string; rate: number }
  | { t: number; type: "pass"; co: string; lender: string }
  | { t: number; type: "unlock"; co: string }
  | { t: number; type: "select"; co: string; lender: string; rate: number }
  | { t: number; type: "funded"; co: string; lender: string; amount: number; fee: number }
  | { t: number; type: "nooffer"; co: string };

/** Small seeded generator (mulberry32), so a run with the same seed always plays the same way. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const SPACING = 2000; // ms between two companies publishing (a whole run lasts about a minute)
export const DECIDE = 6000; // ms after publishing when the company decides

/** Plans the whole run. Times are milliseconds from the start. */
export function plan(seed: number): SimEvent[] {
  const r = rng(seed);
  const ev: SimEvent[] = [];
  COMPANIES.forEach((co, i) => {
    const t0 = i * SPACING + (i ? Math.round(r() * 1200) : 0);
    ev.push({ t: t0, type: "request", co: co.id });
    const fit = LENDERS.filter((ld) => matches(ld, co));
    ev.push({ t: t0 + 800, type: "matched", co: co.id, lenders: fit.map((x) => x.id) });
    const offers: { lender: string; rate: number }[] = [];
    for (const ld of fit) {
      const at = t0 + 1200 + Math.round(r() * 4000); // every answer arrives before the company decides
      if (r() > ld.appetite) { ev.push({ t: at, type: "pass", co: co.id, lender: ld.id }); continue; }
      // The pricing bot: base rate, plus a risk spread for a lower score, plus a term spread, plus a little noise.
      const raw = ld.baseRate + (80 - co.score) * 0.05 + ((co.termMonths - 48) / 12) * 0.07 + (r() - 0.5) * 0.6;
      const rate = Math.max(2, Math.round(raw * 20) / 20);
      offers.push({ lender: ld.id, rate });
      ev.push({ t: at, type: "offer", co: co.id, lender: ld.id, rate });
    }
    if (!offers.length) { ev.push({ t: t0 + DECIDE, type: "nooffer", co: co.id }); return; }
    const best = offers.reduce((a, b) => (b.rate < a.rate ? b : a));
    ev.push({ t: t0 + DECIDE, type: "unlock", co: co.id });
    ev.push({ t: t0 + DECIDE + 800, type: "select", co: co.id, lender: best.lender, rate: best.rate });
    ev.push({ t: t0 + DECIDE + 2200, type: "funded", co: co.id, lender: best.lender, amount: co.amount, fee: successFee(co.amount) });
  });
  return ev.sort((a, b) => a.t - b.t);
}

/** Figures for the results page, from the events played so far. */
export function summarize(events: SimEvent[]) {
  const per: Record<string, { offers: { lender: string; rate: number }[]; selected?: { lender: string; rate: number }; funded?: number; closed: boolean }> = {};
  let requested = 0, decidedVolume = 0, secured = 0, offers = 0, unlocks = 0, fees = 0, interestSaved = 0;
  for (const e of events) {
    const p = (per[e.co] ??= { offers: [], closed: false });
    if (e.type === "request") requested += companyById[e.co].amount;
    if (e.type === "offer") { p.offers.push({ lender: e.lender, rate: e.rate }); offers++; }
    if (e.type === "unlock") unlocks++;
    if (e.type === "select") p.selected = { lender: e.lender, rate: e.rate };
    if (e.type === "nooffer") { p.closed = true; decidedVolume += companyById[e.co].amount; }
    if (e.type === "funded") {
      p.funded = e.amount; p.closed = true; secured += e.amount; decidedVolume += e.amount; fees += e.fee;
      const worst = Math.max(...p.offers.map((o) => o.rate));
      interestSaved += e.amount * (worst - p.selected!.rate) / 100;
    }
  }
  const decided = Object.values(per).filter((p) => p.closed);
  const selected = Object.values(per).filter((p) => p.selected);
  return {
    per, requested, secured, offers, requests: Object.keys(per).length,
    avgOffers: decided.length ? decided.reduce((s, p) => s + p.offers.length, 0) / decided.length : 0,
    // Only requests that are decided count, so the share does not dip while offers are still coming in.
    fundedShare: decidedVolume ? secured / decidedVolume : 0,
    withOffers: Object.values(per).filter((p) => p.offers.length).length,
    avgSelectedRate: selected.length ? selected.reduce((s, p) => s + p.selected!.rate, 0) / selected.length : 0,
    unlockRevenue: unlocks * UNLOCK_FEE, successFees: fees, interestSaved,
  };
}

// ---- Playback store: lives outside React so the run keeps going while the operator switches tabs. ----

export type Status = "idle" | "running" | "paused" | "finished";
type State = { seed: number; status: Status; elapsed: number; startedAt: number; events: SimEvent[]; end: number };
const fresh = (seed: number): State => { const events = plan(seed); return { seed, status: "idle", elapsed: -1, startedAt: Date.now(), events, end: events[events.length - 1].t + 1500 }; }; // -1: nothing played yet

let state = fresh(20261209);
let timer: ReturnType<typeof setInterval> | null = null;
const subs = new Set<() => void>();
const emit = (next: Partial<State>) => { state = { ...state, ...next }; subs.forEach((f) => f()); };
const TICK = 200;

function run() {
  if (timer) return;
  timer = setInterval(() => {
    const elapsed = Math.min(state.end, state.elapsed + TICK);
    emit({ elapsed, status: elapsed >= state.end ? "finished" : "running" });
    if (elapsed >= state.end) stop();
  }, TICK);
}
function stop() { if (timer) clearInterval(timer); timer = null; }

export const sim = {
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  get: () => state,
  start() { if (state.status === "finished") state = fresh(state.seed); const elapsed = Math.max(0, state.elapsed); emit({ status: "running", elapsed, startedAt: Date.now() - elapsed }); run(); },
  pause() { stop(); emit({ status: "paused" }); },
  resume() { emit({ status: "running" }); run(); },
  reset() { stop(); state = fresh(state.seed); subs.forEach((f) => f()); },
  /** A new seed gives a different but equally plausible market. */
  runAgain() { stop(); state = fresh((state.seed * 48271) % 2147483647); sim.start(); },
};
