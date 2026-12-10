#!/usr/bin/env python
"""Demo lender bots: four fictional lenders that answer new loan requests by themselves, so a live demo gets offers in under half a minute.

Plain rules, no AI and no external calls. Every few seconds each bot reads its matches through the same lender API a person uses.
For each request it matches and has not answered yet, it puts in one offer once its delay has passed since publication:
  - amount and term as requested
  - rate inside the illustrative band for the request's assessment category (the same bands as web/lib/loan.ts), with a small
    surcharge for industries with thinner margins
Each bot has its own criteria (industries, amounts, minimum category), so which lenders answer depends on the company.

Started by scripts/dev_up.py after seeding; run on its own with: python scripts/demo_lenders.py
"""
from __future__ import annotations

import datetime as dt
import sys
import time
from decimal import ROUND_HALF_EVEN, Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import seed as S  # noqa: E402  (reuses the seed's dev tokens and API helpers)

# Illustrative rate bands per assessment category, in percent (same as web/lib/loan.ts).
BANDS = {"A": ("2.2", "3.0"), "B": ("2.6", "3.4"), "C": ("3.2", "4.4"), "D": ("4.2", "6.0")}
THIN_MARGIN = {"retail", "hospitality"}  # small surcharge, still inside the band
ALL = ["manufacturing", "construction", "hospitality", "retail", "software", "healthcare", "logistics", "services"]

# (email, contact, lender, criteria, offer style). "pos" places the rate in the band: 0 = bottom, 1 = top. Delays in seconds.
BOTS = [
    ("bot@saentis-gewerbebank.demo", "Säntis Gewerbebank (demo bot)", "Säntis Gewerbebank",
     {"industries": ALL, "amount_min": "50000", "amount_max": "1500000", "min_assessment_category": "C"},
     dict(delay=20, pos="0.30", fees="0", repayment="ANNUITY", collateral=None)),
    ("bot@vierwaldstaetter-kmu.demo", "Vierwaldstätter KMU-Bank (demo bot)", "Vierwaldstätter KMU-Bank",
     {"industries": ["retail", "hospitality", "construction", "manufacturing", "services"], "amount_min": "50000", "amount_max": "1000000",
      "min_assessment_category": "B"},
     dict(delay=22, pos="0.15", fees="750", repayment="LINEAR", collateral="Pledge of the financed equipment")),
    ("bot@rhein-capital.demo", "Rhein Capital Partners (demo bot)", "Rhein Capital Partners",
     {"industries": ALL, "amount_min": "100000", "amount_max": "3000000", "min_assessment_category": "C"},
     dict(delay=24, pos="0.70", fees="1500", repayment="BULLET", collateral=None)),
    ("bot@bodensee-kredit.demo", "Bodensee Kredit AG (demo bot)", "Bodensee Kredit AG",
     {"industries": ["manufacturing", "construction", "logistics", "software", "healthcare"], "amount_min": "100000", "amount_max": "2000000",
      "min_assessment_category": "C"},
     dict(delay=26, pos="0.45", fees="500", repayment="ANNUITY", collateral=None)),
]
MAX_AGE = dt.timedelta(hours=6)  # requests published earlier (for example the seeded one) are left to people
POLL = 3.0


def rate_for(category: str, industry: str, pos: str) -> str:
    lo, hi = (Decimal(x) for x in BANDS.get(category, BANDS["C"]))
    rate = lo + (hi - lo) * Decimal(pos) + (Decimal("0.10") if industry in THIN_MARGIN else 0)
    rate = min(hi, (rate * 20).quantize(Decimal(1), rounding=ROUND_HALF_EVEN) / 20)  # steps of 0.05 %
    return format(rate.quantize(Decimal("0.01")), "f")


def setup() -> None:
    for email, name, org, _, _ in BOTS:
        S.onboard(email, name, dict(type="LENDER", legal_name=org))
    admin = S.login(*S.PLATFORM)
    names = {b[2] for b in BOTS}
    for o in S.call("GET", "identity", "/v1/admin/organizations?kyb_status=PENDING", headers=admin).json():
        if o["legal_name"] in names:  # verify the bots only, never a company that signs up during the demo
            S.call("POST", "identity", f"/v1/admin/organizations/{o['id']}/verify", headers=admin)
    for email, name, _, criteria, _ in BOTS:
        h = S.login(email, name)
        if S.call("GET", "marketplace", "/v1/lender/criteria", headers=h).json().get("criteria") != criteria:
            S.call("PUT", "marketplace", "/v1/lender/criteria", json={"criteria": criteria}, headers=h)


def tick(answered: set) -> None:
    now = dt.datetime.now(dt.timezone.utc)
    for email, name, org, _, style in BOTS:
        h = S.login(email, name)
        for m in S.call("GET", "marketplace", "/v1/lender/matches", headers=h).json()["items"]:
            key = (org, m["application_id"])
            age = now - dt.datetime.fromisoformat(m["published_at"])
            if m["my_offer"] or key in answered or age > MAX_AGE or age.total_seconds() < style["delay"]:
                continue
            f = m["fields"]
            terms = {"amount": str(f["requested_amount"]), "term_months": int(f["term_months"]), "fees": style["fees"], "repayment": style["repayment"],
                     "rate": rate_for(f.get("assessment_category", "C"), str(f.get("industry", "")).lower(), style["pos"]),
                     "valid_until": str(dt.date.today() + dt.timedelta(days=30))}
            if style["collateral"]:
                terms["collateral"] = style["collateral"]
            r = S.call("POST", "marketplace", f"/v1/lender/applications/{m['application_id']}/offers", headers=h, json=terms, ok=(200, 201, 404, 409, 422))
            answered.add(key)  # one try per request, even if it was refused
            print(f"{org}: offer {terms['rate']} % on {f.get('company_name') or m['application_id']} -> {r.status_code}", flush=True)


def main() -> None:
    setup()
    print(f"demo lender bots ready: {', '.join(b[2] for b in BOTS)}", flush=True)
    answered: set = set()
    while True:
        try:
            tick(answered)
        except (Exception, SystemExit) as exc:  # a hiccup (a service restarting) must not stop the bots
            print(f"bots: {exc}", flush=True)
        time.sleep(POLL)


if __name__ == "__main__":
    main()
