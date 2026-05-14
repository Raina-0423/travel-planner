import { NextRequest, NextResponse } from "next/server";
import { searchPoi } from "@/lib/amap";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const keywords = searchParams.get("keywords")?.trim();
  const city = searchParams.get("city")?.trim() || undefined;
  if (!keywords) {
    return NextResponse.json({ pois: [] });
  }
  try {
    const data = await searchPoi(keywords, city, !!city);
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "amap error", pois: [] },
      { status: 500 },
    );
  }
}
