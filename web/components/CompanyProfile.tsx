"use client";
import { useEffect, useState } from "react";
import { useApi } from "@/lib/client/api";
import { INDUSTRIES, registryEntry } from "@/lib/registry";
import { Tile } from "./Icon";
import { Button, Card, Field, Sheet } from "./ui";

type Address = { street: string; number: string; postalCode: string; city: string; municipality: string };
const CANTONS: Record<string, string> = {
  AG: "Aargau", AI: "Appenzell Innerrhoden", AR: "Appenzell Ausserrhoden", BE: "Bern", BL: "Basel-Landschaft", BS: "Basel-Stadt", FR: "Fribourg", GE: "Geneva",
  GL: "Glarus", GR: "Graubünden", JU: "Jura", LU: "Lucerne", NE: "Neuchâtel", NW: "Nidwalden", OW: "Obwalden", SG: "St. Gallen", SH: "Schaffhausen",
  SO: "Solothurn", SZ: "Schwyz", TG: "Thurgau", TI: "Ticino", UR: "Uri", VD: "Vaud", VS: "Valais", ZG: "Zug", ZH: "Zurich",
};
const EMPTY: Address = { street: "", number: "", postalCode: "", city: "", municipality: "" };
const FIELDS: [keyof Address, string][] = [["street", "Street"], ["number", "House number"], ["postalCode", "Postal code"], ["city", "City / locality"], ["municipality", "Municipality"]];

/**
 * Company identity and location on the SME home. Identity comes from the account and the commercial register (demo register).
 * The address can be corrected here; in the prototype that correction is kept in this browser only.
 */
export function CompanyProfile({ orgId, name }: { orgId: string; name: string }) {
  const org = useApi<any>("identity", "/v1/organizations/current");
  const reg = registryEntry(name);
  const key = `archia-address:${orgId}`;
  const [addr, setAddr] = useState<Address>(EMPTY);
  const [edit, setEdit] = useState<Address | null>(null);
  useEffect(() => {
    try { setAddr(JSON.parse(localStorage.getItem(key) ?? "null") ?? reg?.address ?? { ...EMPTY, city: reg?.seat ?? "", municipality: reg?.seat ?? "" }); } catch { setAddr(reg?.address ?? EMPTY); }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const o = org.data?.id === orgId ? org.data : null; // acting for a client: the account data is the fiduciary's, so use the register only
  const canton = o?.canton ?? reg?.canton;
  const industry = reg?.activity ?? INDUSTRIES.find(([v]) => v === (o?.industry ?? reg?.industry))?.[1];
  const seat = reg?.seat ?? addr.city;
  const v = (x?: string | null) => x || "Not on file";

  function save() { if (!edit) return; localStorage.setItem(key, JSON.stringify(edit)); setAddr(edit); setEdit(null); }

  return (
    <Card className="company enter" style={{ "--i": 3 } as any}>
      <div className="hstack spread" style={{ alignItems: "flex-start" }}>
        <div className="hstack" style={{ gap: 14 }}>
          <Tile name="home" />
          <div><div className="t-title">Company profile</div><div className="t-foot">Company identity and location</div></div>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setEdit(addr)}>Edit</Button>
      </div>
      <dl className="cp-grid">
        <div><dt>Company</dt><dd>{name}</dd></div>
        <div><dt>UID</dt><dd>{v(o?.uid ?? reg?.uid)}</dd></div>
        <div><dt>Industry</dt><dd>{v(industry)}</dd></div>
        <div><dt>Legal form</dt><dd>{v(o?.legal_form ?? reg?.legalForm)}</dd></div>
      </dl>
      <div className="cp-band">Physical address</div>
      <dl className="cp-grid">
        <div><dt>Street</dt><dd>{v(addr.street)}</dd></div>
        <div><dt>House number</dt><dd>{v(addr.number)}</dd></div>
        <div><dt>Postal code</dt><dd>{v(addr.postalCode)}</dd></div>
        <div><dt>City / locality</dt><dd>{v(addr.city)}</dd></div>
        <div><dt>Municipality</dt><dd>{v(addr.municipality)}</dd></div>
        <div><dt>Canton</dt><dd>{canton ? `${CANTONS[canton] ?? canton} (${canton})` : "Not on file"}</dd></div>
        <div><dt>Country</dt><dd>Switzerland</dd></div>
        {reg?.founded && <div><dt>Founded</dt><dd>{reg.founded}</dd></div>}
      </dl>
      <div className="cp-band">Registered office / legal seat</div>
      <p className="cp-seat">{seat ? `${seat}, Switzerland · ${seat === addr.city ? "same as operating site" : "separate from operating site"}` : "Not on file"}</p>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title="Edit address">
        {edit && (
          <div className="stack">
            {FIELDS.map(([k, label]) => (
              <Field key={k} label={label}><input value={edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></Field>
            ))}
            <p className="t-foot">Prototype: the address is saved in this browser only.</p>
            <Button block onClick={save}>Save</Button>
          </div>
        )}
      </Sheet>
    </Card>
  );
}
