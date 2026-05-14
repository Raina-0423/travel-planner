import { NextRequest, NextResponse } from "next/server";
import { deepseekJson, PROMPTS } from "@/lib/deepseek";
import type { Spot } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

type Body = {
  city: string;
  spots: Spot[];
};

type AIOut = {
  rationale?: string;
  ordered: {
    name: string;
    visitDuration?: number;
    photoTips: string[];
    visitTips: string[];
  }[];
};

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const { city, spots } = body;
  if (!spots?.length) {
    return NextResponse.json({ error: "spots required" }, { status: 400 });
  }

  try {
    const { system, user } = PROMPTS.connectSpots(
      city,
      spots.map((s) => s.name),
    );
    const ai = await deepseekJson<AIOut>([
      { role: "system", content: system },
      { role: "user", content: user },
    ]);

    const enriched = (ai.ordered ?? []).map((o) => {
      const matched = spots.find(
        (s) => s.name === o.name || s.name.includes(o.name) || o.name.includes(s.name),
      );
      if (!matched) return null;
      return {
        ...matched,
        visitDuration: o.visitDuration ?? matched.visitDuration ?? 90,
        photoTips: o.photoTips ?? matched.photoTips ?? [],
        visitTips: o.visitTips ?? matched.visitTips ?? [],
      };
    }).filter(Boolean) as Spot[];

    const used = new Set(enriched.map((s) => s.id));
    for (const s of spots) {
      if (!used.has(s.id)) enriched.push(s);
    }

    return NextResponse.json({
      rationale: ai.rationale ?? "",
      ordered: enriched,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "AI 串联失败" },
      { status: 500 },
    );
  }
}
