import { NextResponse } from "next/server";
import cloudbeds from "../../../lib/cloudbeds.js";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(cloudbeds.getPublicConfig(), {
    status: 200,
    headers: { "Cache-Control": "no-store" }
  });
}
