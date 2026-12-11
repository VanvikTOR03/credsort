#!/usr/bin/env python
"""Demo lender bots: four fictional lenders that answer new loan requests by themselves, so a live demo gets offers in under half a minute.

Plain rules, no AI and no external calls. Every few seconds each bot reads its matches through the same lender API a person uses.
When a new request appears, the bots that match it get random times to answer: the first after 30-38 seconds, the last after
74-82 seconds, the others spread between with uneven gaps, so offers trickle in like real ones. Each puts in one offer:
  - amount and term as requested
  - rate inside the illustrative band for the request's assessment category (the same bands as web/lib/loan.ts), with a small
    surcharge for industries with thinner margins. One bot per request, chosen at random, offers clearly ABOVE the band, so the demo
    shows how the app flags an overpriced offer
Each bot has its own criteria (industries, amounts, minimum category), so which lenders answer depends on the company.

Started by scripts/dev_up.py after seeding; run on its own with: python scripts/demo_lenders.py
"""
from __future__ import annotations

import datetime as dt
import random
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

# (email, contact, lender, criteria, offer style). "pos" places the rate in the band: 0 = bottom, 1 = top.
BOTS = [
    ("bot@saentis-gewerbebank.demo", "Säntis Gewerbebank (demo bot)", "Säntis Gewerbebank",
     {"industries": ALL, "amount_min": "50000", "amount_max": "1500000", "min_assessment_category": "C"},
     dict(pos="0.30", fees="0", repayment="ANNUITY", collateral=None)),
    ("bot@vierwaldstaetter-kmu.demo", "Vierwaldstätter KMU-Bank (demo bot)", "Vierwaldstätter KMU-Bank",
     {"industries": ["retail", "hospitality", "construction", "manufacturing", "services"], "amount_min": "50000", "amount_max": "1000000",
      "min_assessment_category": "B"},
     dict(pos="0.15", fees="750", repayment="LINEAR", collateral="Pledge of the financed equipment")),
    ("bot@rhein-capital.demo", "Rhein Capital Partners (demo bot)", "Rhein Capital Partners",
     {"industries": ALL, "amount_min": "100000", "amount_max": "3000000", "min_assessment_category": "C"},
     dict(pos="0.70", fees="1500", repayment="BULLET", collateral=None)),
    ("bot@bodensee-kredit.demo", "Bodensee Kredit AG (demo bot)", "Bodensee Kredit AG",
     {"industries": ["manufacturing", "construction", "logistics", "software", "healthcare"], "amount_min": "100000", "amount_max": "2000000",
      "min_assessment_category": "C"},
     dict(pos="0.45", fees="500", repayment="ANNUITY", collateral=None)),
]
MAX_AGE = dt.timedelta(hours=6)  # requests published earlier (for example the seeded one) are left to people
POLL = 2.0
SETTLE = 6  # seconds to wait after publication before planning, so every matching lender already sees the request
FIRST, LAST = (30, 38), (74, 82)  # seconds after publication. Never before 30 s; the last plus polling (bot 2 s, app 4 s) stays under 90 s


def schedule(n: int) -> list[float]:
    """n answer times in seconds: first and last in their windows, the rest spread between them with uneven gaps.
    Each middle offer sits near its even share of the gap (plus or minus a fifth of it), so two never land in the same moment."""
    first, last = random.uniform(*FIRST), random.uniform(*LAST)
    if n == 1:
        return [first]
    step = (last - first) / (n - 1)
    middle = [first + k * step + random.uniform(-0.2, 0.2) * step for k in range(1, n - 1)]
    return [first, *middle, last]


def rate_for(category: str, industry: str, pos: str, high: bool = False) -> str:
    lo, hi = (Decimal(x) for x in BANDS.get(category, BANDS["C"]))
    if high:  # the one overpriced offer per request: clearly above the band, so the app flags it ("Above indicative range")
        rate = hi + Decimal(str(round(random.uniform(0.9, 1.4), 2)))
        return format(((rate * 20).quantize(Decimal(1), rounding=ROUND_HALF_EVEN) / 20).quantize(Decimal("0.01")), "f")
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


def tick(answered: set, plan: dict) -> None:
    now = dt.datetime.now(dt.timezone.utc)
    seen = []  # (bot, headers, match) for every open match of every bot
    for bot in BOTS:
        h = S.login(bot[0], bot[1])
        for m in S.call("GET", "marketplace", "/v1/lender/matches", headers=h).json()["items"]:
            if not m["my_offer"] and (bot[2], m["application_id"]) not in answered and now - dt.datetime.fromisoformat(m["published_at"]) <= MAX_AGE:
                seen.append((bot, h, m))
    age = {m["application_id"]: (now - dt.datetime.fromisoformat(m["published_at"])).total_seconds() for _, _, m in seen}
    for app in {a for a in age if age[a] >= SETTLE} - plan.keys():  # a new request: give each matching bot a random time, in random order
        bots = [b[2] for b, _, m in seen if m["application_id"] == app]
        random.shuffle(bots)
        late = max(0.0, age[app] - SETTLE - 2)  # found late (the bots restarted): the same spacing, counted from now
        plan[app] = {"due": {b: t + late for b, t in zip(bots, schedule(len(bots)))}, "high": random.choice(bots)}  # one of them, at random, overprices
    for (email, name, org, _, style), h, m in seen:
        key = (org, m["application_id"])
        if m["application_id"] not in plan:
            continue  # still settling: every matching lender gets access within a few seconds of publication
        due = plan[m["application_id"]]["due"].get(org)
        if due is None:  # a lender that got access after the plan was made: its own slot, still inside the window
            a = age[m["application_id"]]
            due = plan[m["application_id"]]["due"][org] = max(FIRST[0], min(LAST[1], a + random.uniform(6, 14)), a + 2)
        if (now - dt.datetime.fromisoformat(m["published_at"])).total_seconds() < due:
            continue
        f = m["fields"]
        terms = {"amount": str(f["requested_amount"]), "term_months": int(f["term_months"]), "fees": style["fees"], "repayment": style["repayment"],
                 "rate": rate_for(f.get("assessment_category", "C"), str(f.get("industry", "")).lower(), style["pos"], org == plan[m["application_id"]]["high"]),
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
    plan: dict = {}  # application id -> {"due": {lender: seconds after publication}, "high": lender that overprices}
    while True:
        try:
            tick(answered, plan)
        except (Exception, SystemExit) as exc:  # a hiccup (a service restarting) must not stop the bots
            print(f"bots: {exc}", flush=True)
        time.sleep(POLL)


if __name__ == "__main__":
    main()
