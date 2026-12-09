import { NextRequest, NextResponse } from "next/server";
import { searchRegistry } from "@/lib/registry";

/**
 * Company search for sign-up. Prototype: answers from the fictitious demo register (lib/registry.ts).
 * Production: forward to the Zefix REST API (company name or UID search) and map the answer to the same shape.
 */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  return NextResponse.json({ source: "demo-register", results: searchRegistry(q) });
}
