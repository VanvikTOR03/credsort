"""Background on fictional demo companies, added to the assistant's context so its coaching can be specific (demo only).

Facts about the business, not figures: the financial numbers still come only from the verified assessment. Keyed by the
organization's legal name; any other company gets no extra context. Nothing here is a real company.
"""
from __future__ import annotations

import unicodedata

DEMO_COMPANIES = {
    "muller backerei gmbh": {
        "name": "Müller Bäckerei GmbH",
        "about": "Fictional family bakery in St. Gallen, founded 1987, run by the second generation of the Müller family.",
        "business": "Three own shops in St. Gallen, plus daily wholesale deliveries of bread and pastries to cafés, hotels and a care home. "
                    "Bakes overnight; the shops sell bread, Gipfeli, St. Galler Biber and seasonal pastries.",
        "people": "Around 20 staff: bakers and confectioners on night shifts, shop staff and two apprentices.",
        "cost_drivers": "Flour, butter and other ingredients; wages; energy for the ovens; shop rents.",
        "seasonality": "Busiest before Christmas and Easter, quieter in the summer holidays.",
        "financing_so_far": "A bank loan for the current oven line; the family takes a yearly payout from the profit.",
        "plans": "Replace the old gas ovens with an energy-efficient electric oven line and open a fourth shop near the train station.",
        "customers_pay": "Shop customers pay immediately; wholesale customers are invoiced monthly with 30 days to pay.",
    },
}


def _key(name: str) -> str:
    return unicodedata.normalize("NFKD", name or "").encode("ascii", "ignore").decode().lower().strip()


def company_context(org_name: str) -> dict | None:
    return DEMO_COMPANIES.get(_key(org_name))
