import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { deepseekJson, PROMPTS } from "@/lib/deepseek";
import { geocode, scoreTourismPoi, searchPoi, type AmapPoi } from "@/lib/amap";
import type {
  DurationType,
  InstagrammableLevel,
  Itinerary,
  PreferenceTag,
  Spot,
} from "@/lib/types";
import { DURATION_TO_DAYS, PREFERENCE_LABEL } from "@/lib/types";

/**
 * 携带相关度得分的 POI 结果。低于阈值视为「弱匹配」，不能用它的名字/照片去覆盖 AI 输出。
 */
type ScoredPoi = {
  poi: AmapPoi;
  score: number;
  source: "city-strict" | "city-loose" | "global" | "geocode";
};

const STRONG_MATCH_THRESHOLD = 8;
const ACCEPTABLE_MATCH_THRESHOLD = 0;

/**
 * 把用户输入的「北京石景山区」「杭州市西湖区」之类的精细位置归一化成 AMap 能识别的城市。
 * AMap 的 region 参数对带 "区"/"县" 后缀的字符串经常匹配不到（返回空或乱串到别的省）。
 */
function normalizeCity(city: string): string {
  for (const m of ["北京", "上海", "天津", "重庆", "香港", "澳门"]) {
    if (city.startsWith(m)) return m;
  }
  const shiIdx = city.indexOf("市");
  if (shiIdx > 0) return city.slice(0, shiIdx + 1);
  const provIdx = city.search(/[省自治区]/);
  if (provIdx > 0 && city.length > provIdx + 1) {
    return city.slice(provIdx + 1);
  }
  return city;
}

async function searchAndScore(
  rawName: string,
  region: string | undefined,
  citylimit: boolean,
  categoryHint: string | undefined,
  source: ScoredPoi["source"],
): Promise<ScoredPoi | null> {
  try {
    const r = await searchPoi(rawName, region, citylimit);
    const candidates = r.pois.filter((p) => p.location);
    if (candidates.length === 0) return null;
    const scored = candidates
      .map((poi) => ({ poi, score: scoreTourismPoi(poi, rawName, categoryHint), source }))
      .sort((a, b) => b.score - a.score);
    return scored[0];
  } catch {
    return null;
  }
}

/**
 * 4 级 POI 解析：城内严格 → 城内宽松 → 全国 → 地理编码兜底。
 * 每一步都按旅游相关度评分，挑得分最高的；强匹配立刻返回，弱匹配最后才用。
 * 返回值带 `confident` 标志：confident=false 时调用方需把它当成「只能用坐标」的弱匹配，
 * 不要拿这家便利店/副食店的名字和照片覆盖 AI 给的景点名。
 */
async function resolveSpot(
  rawName: string,
  city: string,
  categoryHint?: string,
): Promise<{ poi: AmapPoi; confident: boolean } | null> {
  const attempts: ScoredPoi[] = [];
  const normalizedCity = normalizeCity(city);
  // 同时尝试用户原始 city 和归一化 city；归一化在前一般命中率更高
  const cityCandidates = [normalizedCity, city].filter(
    (v, i, arr) => v && arr.indexOf(v) === i,
  );

  for (const region of cityCandidates) {
    const s = await searchAndScore(rawName, region, true, categoryHint, "city-strict");
    if (s) attempts.push(s);
    if (s && s.score >= STRONG_MATCH_THRESHOLD) {
      return { poi: s.poi, confident: true };
    }
  }

  for (const region of cityCandidates) {
    const s = await searchAndScore(rawName, region, false, categoryHint, "city-loose");
    if (s) attempts.push(s);
    if (s && s.score >= STRONG_MATCH_THRESHOLD) {
      return { poi: s.poi, confident: true };
    }
  }

  // 全国搜索（用归一化 city 作为前缀，避免「北京石景山区八大处」这种怪查询）
  const globalQuery = `${normalizedCity}${rawName}`;
  const s3 = await searchAndScore(
    globalQuery,
    undefined,
    false,
    categoryHint,
    "global",
  );
  if (s3) attempts.push(s3);
  if (s3 && s3.score >= STRONG_MATCH_THRESHOLD) {
    return { poi: s3.poi, confident: true };
  }

  // 没有强匹配 → 取得分最高但可接受的弱匹配（只用坐标，名字照片不用）
  const best = attempts.sort((a, b) => b.score - a.score)[0];
  if (best && best.score >= ACCEPTABLE_MATCH_THRESHOLD) {
    return { poi: best.poi, confident: false };
  }

  // 地理编码兜底：完全拿不到合适 POI 时，至少能在地图上标个点
  try {
    const g = await geocode(`${normalizedCity}${rawName}`, normalizedCity);
    if (g?.location) {
      return {
        poi: {
          id: "",
          name: rawName,
          address: g.formatted_address,
          location: g.location,
          cityname: g.city,
        } as AmapPoi,
        confident: false,
      };
    }
  } catch {}
  return null;
}

export const runtime = "nodejs";
export const maxDuration = 60;

type Body = {
  city: string;
  durationType: DurationType;
  preferences: PreferenceTag[];
};

type AIPhotoTip = {
  spot?: string;
  outfit?: string;
  timing?: string;
  text?: string;
};

type AIResponse = {
  title: string;
  summary?: string;
  days: {
    title?: string;
    notes?: string;
    spots: {
      name: string;
      category?: string;
      visitDuration?: number;
      petFriendly?: "yes" | "no" | "conditional" | "unknown";
      petNote?: string;
      instagrammable?: InstagrammableLevel;
      vibeTags?: string[];
      photoTips?: string[];
      photoTipsRich?: AIPhotoTip[];
      visitTips: string[];
    }[];
  }[];
};

/**
 * 过滤掉明显是 AMap brand/logo 类的「假照片」URL，并把 http 升级到 https。
 * 部分 AMap POI 会回退到一张统一的 type 默认配图，URL 里通常带 default/logo/icon 字样。
 */
function cleanPhotoUrls(raw: any[] | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of raw) {
    let u = (p?.url ?? p) as string;
    if (!u || typeof u !== "string") continue;
    u = u.replace(/^http:/, "https:").trim();
    if (!/^https?:\/\//.test(u)) continue;
    if (/default|placeholder|nophoto|logo\.(png|jpg)/i.test(u)) continue;
    if (seen.has(u)) continue;
    seen.add(u);
    out.push(u);
  }
  return out.slice(0, 8);
}

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const { city, durationType, preferences } = body;
  if (!city || !durationType) {
    return NextResponse.json(
      { error: "city/durationType required" },
      { status: 400 },
    );
  }

  try {
    const prefLabels = (preferences ?? []).map(
      (p) => PREFERENCE_LABEL[p] ?? p,
    );
    const { system, user } = PROMPTS.generateItinerary(
      city,
      durationType,
      prefLabels,
    );

    const ai = await deepseekJson<AIResponse>(
      [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      // 升温让拍照机位/氛围标签更有差异性，避免每个景点都给相同套路
      { temperature: 0.9 },
    );

    const expectedDays = DURATION_TO_DAYS[durationType];
    const rawDays = (ai.days ?? []).slice(0, expectedDays);

    const days = await Promise.all(
      rawDays.map(async (d) => {
        const spots = await Promise.all(
          (d.spots ?? []).map(async (s): Promise<Spot | null> => {
            try {
              const resolved = await resolveSpot(s.name, city, s.category);
              if (!resolved) return null;
              const { poi, confident } = resolved;
              if (!poi.location) return null;
              const [lng, lat] = String(poi.location).split(",").map(Number);
              if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;

              // 关键修复：弱匹配（如「八大处」匹到便利店）时，
              // 完全不要 POI 的名字/照片/地址，避免把无关图片塞给用户
              const photos = confident ? cleanPhotoUrls(poi.photos) : [];
              const resolvedName = confident && poi.name ? poi.name : s.name;
              const resolvedAddress = confident
                ? poi.address ||
                  `${(poi as any).pname ?? ""}${(poi as any).cityname ?? ""}${(poi as any).adname ?? ""}` ||
                  city
                : city;

              const richTips = (s.photoTipsRich ?? []).slice(0, 6).map((t) => ({
                spot: t.spot,
                outfit: t.outfit,
                timing: t.timing,
                text:
                  t.text ??
                  [t.spot, t.outfit, t.timing].filter(Boolean).join(" · "),
              }));
              const flatTips =
                s.photoTips ?? richTips.map((t) => t.text).filter(Boolean);

              return {
                id: nanoid(8),
                name: resolvedName,
                address: resolvedAddress,
                location: { lng, lat },
                amapId: confident ? poi.id : undefined,
                visitDuration: s.visitDuration ?? 90,
                photoTips: flatTips,
                photoTipsRich: richTips,
                visitTips: s.visitTips ?? [],
                photos,
                category: s.category,
                petFriendly: s.petFriendly,
                petNote: s.petNote,
                instagrammable: s.instagrammable,
                vibeTags: (s.vibeTags ?? []).slice(0, 3),
              };
            } catch {
              return null;
            }
          }),
        );
        return {
          title: d.title,
          notes: d.notes,
          spots: spots.filter(Boolean) as Spot[],
        };
      }),
    );

    // 跨景点照片去重：同一张图只允许出现在第一个使用它的景点，
    // 之后的景点宁可空（走占位 UI）也不能误用别的景点的图。
    const usedPhotos = new Set<string>();
    for (const d of days) {
      for (const sp of d.spots) {
        if (!sp.photos?.length) continue;
        const unique: string[] = [];
        for (const u of sp.photos) {
          if (usedPhotos.has(u)) continue;
          unique.push(u);
          usedPhotos.add(u);
        }
        sp.photos = unique;
      }
    }

    const itinerary: Itinerary = {
      id: nanoid(10),
      title: ai.title || `${city}行程`,
      city,
      durationType,
      preferences: preferences ?? [],
      days,
      summary: ai.summary,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    return NextResponse.json({ itinerary });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "AI 生成失败" },
      { status: 500 },
    );
  }
}
