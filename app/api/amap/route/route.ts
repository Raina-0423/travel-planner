import { NextRequest, NextResponse } from "next/server";
import {
  drivingRoute,
  hasMetro,
  transitRoute,
  walkingRoute,
} from "@/lib/amap";

export const runtime = "nodejs";

type Body = {
  origin: string;
  destination: string;
  city: string;
};

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const { origin, destination, city } = body;
  if (!origin || !destination) {
    return NextResponse.json({ error: "origin/destination required" }, { status: 400 });
  }

  try {
    const [driving, walking, transitFast, transitMetro] = await Promise.all([
      drivingRoute(origin, destination).catch(() => null),
      walkingRoute(origin, destination).catch(() => null),
      transitRoute(origin, destination, city || "北京", 0).catch(() => null),
      transitRoute(origin, destination, city || "北京", 1).catch(() => null),
    ]);

    const transit = transitFast;
    const metroTransit =
      transitMetro && hasMetro(transitMetro) ? transitMetro : transit;

    return NextResponse.json({
      driving,
      walking,
      transit,
      metroTransit,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "amap error" },
      { status: 500 },
    );
  }
}
