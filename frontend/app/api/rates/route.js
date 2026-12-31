import { NextResponse } from "next/server";
import cloudbeds from "../../../lib/cloudbeds.js";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const result = await cloudbeds.fetchRates({
      start: searchParams.get("start"),
      end: searchParams.get("end"),
      roomId: searchParams.get("roomId"),
      mock: searchParams.get("mock")
    });
    return NextResponse.json(result.body, {
      status: result.status,
      headers: { "Cache-Control": "no-store" }
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Internal server error", detail: err?.message || String(err) },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
