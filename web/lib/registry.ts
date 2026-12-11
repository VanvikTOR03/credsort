/**
 * Demo commercial register. Stands in for Zefix (the Swiss Central Business Name Index) during the prototype demo:
 * every company here is fictitious. In production, /api/registry calls the Zefix REST API (free) behind the same shape.
 *
 * A few entries are deliberately ineligible so the sign-up can show why (constraints with an explanation, not a silent block):
 * a sole proprietorship (Archia serves AG and GmbH only), a company younger than two closed financial years, one in liquidation.
 */
export type RegistryCompany = {
  name: string; uid: string; legalForm: "AG" | "GmbH" | "Einzelunternehmen"; seat: string; canton: string; founded: number;
  status: "ACTIVE" | "LIQUIDATION"; industry: string; employees: number;
  /** Synthetic accounting data set the demo import uses for this company (default: muster). */
  dataset?: "muster" | "alpina" | "pixelwerk" | "baeckerei";
  /** What the company does, in words (more specific than the industry). */
  activity?: string;
  /** Operating address, as the register lists it (fictional). */
  address?: { street: string; number: string; postalCode: string; city: string; municipality: string };
};

export const REGISTRY: RegistryCompany[] = [
  // Live demo company: sign up as this bakery in front of an audience. Its figures land in category B and the assistant knows its story.
  { name: "Müller Bäckerei GmbH", uid: "CHE-318.462.957", legalForm: "GmbH", seat: "St. Gallen", canton: "SG", founded: 1987, status: "ACTIVE", industry: "retail", employees: 25, dataset: "baeckerei",
    activity: "Bakery and confectionery", address: { street: "Bäckergasse", number: "12", postalCode: "9000", city: "St. Gallen", municipality: "St. Gallen" } },
  { name: "Muster Metallbau AG", uid: "CHE-412.587.903", legalForm: "AG", seat: "St. Gallen", canton: "SG", founded: 2014, status: "ACTIVE", industry: "manufacturing", employees: 25 },
  { name: "Muster Holzbau GmbH", uid: "CHE-356.104.228", legalForm: "GmbH", seat: "Herisau", canton: "AR", founded: 2011, status: "ACTIVE", industry: "construction", employees: 25 },
  { name: "Bergblick Bau AG", uid: "CHE-281.640.517", legalForm: "AG", seat: "Chur", canton: "GR", founded: 2006, status: "ACTIVE", industry: "construction", employees: 100 },
  { name: "Seeland Logistik AG", uid: "CHE-475.019.336", legalForm: "AG", seat: "Biel/Bienne", canton: "BE", founded: 2012, status: "ACTIVE", industry: "logistics", employees: 100 },
  { name: "Helvetica Präzision AG", uid: "CHE-139.772.648", legalForm: "AG", seat: "Winterthur", canton: "ZH", founded: 1998, status: "ACTIVE", industry: "manufacturing", employees: 100 },
  { name: "Rheintal Elektro GmbH", uid: "CHE-308.215.794", legalForm: "GmbH", seat: "Altstätten", canton: "SG", founded: 2016, status: "ACTIVE", industry: "construction", employees: 25 },
  { name: "Lago Gastro GmbH", uid: "CHE-226.903.481", legalForm: "GmbH", seat: "Lugano", canton: "TI", founded: 2013, status: "ACTIVE", industry: "hospitality", employees: 25 },
  { name: "Sonnenhof Bäckerei GmbH", uid: "CHE-194.380.256", legalForm: "GmbH", seat: "Luzern", canton: "LU", founded: 2005, status: "ACTIVE", industry: "retail", employees: 25 },
  { name: "Aare Medtech AG", uid: "CHE-450.661.209", legalForm: "AG", seat: "Aarau", canton: "AG", founded: 2018, status: "ACTIVE", industry: "healthcare", employees: 25 },
  { name: "Zürichsee Software GmbH", uid: "CHE-367.128.540", legalForm: "GmbH", seat: "Rapperswil-Jona", canton: "SG", founded: 2019, status: "ACTIVE", industry: "software", employees: 5 },
  { name: "Thurgauer Obst AG", uid: "CHE-213.574.886", legalForm: "AG", seat: "Weinfelden", canton: "TG", founded: 2001, status: "ACTIVE", industry: "retail", employees: 25 },
  { name: "Léman Transports SA", uid: "CHE-498.230.117", legalForm: "AG", seat: "Lausanne", canton: "VD", founded: 2009, status: "ACTIVE", industry: "logistics", employees: 100 },
  { name: "Müller Schreinerei", uid: "CHE-172.846.039", legalForm: "Einzelunternehmen", seat: "Wil", canton: "SG", founded: 2015, status: "ACTIVE", industry: "construction", employees: 5 },
  { name: "Muster Start GmbH", uid: "CHE-439.751.602", legalForm: "GmbH", seat: "Zug", canton: "ZG", founded: 2025, status: "ACTIVE", industry: "software", employees: 5 },
  { name: "Alpstein Hotel AG in Liquidation", uid: "CHE-260.418.375", legalForm: "AG", seat: "Appenzell", canton: "AI", founded: 1994, status: "LIQUIDATION", industry: "hospitality", employees: 25 },
];

/** Accent- and case-insensitive key, so "zurich" finds "Zürichsee" and "praezision" is not needed. */
export const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function searchRegistry(q: string, limit = 6): RegistryCompany[] {
  const k = fold(q), digits = q.replace(/\D/g, "");
  if (k.length < 2 && digits.length < 3) return [];
  return REGISTRY
    .filter((c) => fold(c.name).includes(k) || (digits.length >= 3 && c.uid.replace(/\D/g, "").includes(digits)))
    .sort((a, b) => Number(!fold(a.name).startsWith(k)) - Number(!fold(b.name).startsWith(k)) || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** The register entry for a company name (accent- and case-insensitive). */
export const registryEntry = (name: string) => REGISTRY.find((c) => fold(c.name) === fold(name));

/** Demo import: the synthetic data set for a company name from the register (accent-insensitive), else the manufacturer. */
export const datasetFor = (name: string) => REGISTRY.find((c) => fold(c.name) === fold(name))?.dataset ?? "muster";

export const CURRENT_YEAR = 2026;
/** Eligibility from the business model (v5): AG or GmbH, at least two closed financial years, active. Returns the reason if not. */
export function ineligible(c: Pick<RegistryCompany, "legalForm" | "founded" | "status">): string | null {
  if (c.status !== "ACTIVE") return "This company is in liquidation, so it cannot apply.";
  if (c.legalForm !== "AG" && c.legalForm !== "GmbH") return "Archia currently serves companies registered as AG or GmbH. Sole proprietorships are planned for later.";
  if (c.founded > CURRENT_YEAR - 2) return "Lenders need at least two closed financial years. You can create a profile now and apply once your second year is closed.";
  return null;
}

export const LEGAL_FORM_LABEL: Record<string, string> = { AG: "Aktiengesellschaft (AG)", GmbH: "GmbH", Einzelunternehmen: "Sole proprietorship" };
export const INDUSTRIES: [string, string][] = [["manufacturing", "Manufacturing"], ["construction", "Construction"], ["hospitality", "Hospitality"], ["retail", "Retail"], ["software", "Software and IT"], ["healthcare", "Healthcare"], ["logistics", "Logistics"], ["services", "Other services"]];
export const CANTONS = "AG AI AR BE BL BS FR GE GL GR JU LU NE NW OW SG SH SO SZ TG TI UR VD VS ZG ZH".split(" ");
export const SIZES: { value: number; label: string }[] = [{ value: 5, label: "1–9" }, { value: 25, label: "10–49" }, { value: 100, label: "50–249" }, { value: 300, label: "250+" }];
