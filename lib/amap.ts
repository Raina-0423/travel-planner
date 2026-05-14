const AMAP_BASE = "https://restapi.amap.com/v3";
const AMAP_V5 = "https://restapi.amap.com/v5";

function getKey() {
  const key = process.env.AMAP_WEB_KEY;
  if (!key) throw new Error("AMAP_WEB_KEY is not set");
  return key;
}

async function amapGet<T = any>(path: string, params: Record<string, any>) {
  const key = getKey();
  const url = new URL(path);
  url.searchParams.set("key", key);
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    url.searchParams.set(k, String(v));
  }
  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) throw new Error(`Amap HTTP ${res.status}`);
  return (await res.json()) as T;
}

export type AmapPoi = {
  id: string;
  name: string;
  address: string;
  location: string;
  cityname?: string;
  adname?: string;
  type?: string;
  photos?: { title?: string; url: string }[];
  pname?: string;
};

/**
 * 给一条 POI 搜索结果按「旅游相关度」打分。
 * 解决 bug：搜索「八大处」+ city="北京石景山区" 时 AMap 默认会把 "八大处副食(陵园小区店)"
 * 当作 TOP1 返回，导致景点名、地址、配图被一家便利店覆盖。
 *
 * 规则：
 * - 风景名胜 / 博物馆 / 公园 等强信号 → 大幅加分
 * - 购物 / 生活服务 / 商务住宅 → 大幅减分
 * - 餐饮：只有 AI 显式提示是餐厅/咖啡馆时才加分，否则惩罚
 * - 名字与查询完全相同 / 是查询的扩展 → 加分
 * - 名字里出现「副食/超市/便利店/小卖部」等典型反信号 → 减分
 */
export function scoreTourismPoi(
  poi: AmapPoi,
  queryName: string,
  categoryHint?: string,
): number {
  let score = 0;
  const type = poi.type ?? "";
  const name = poi.name ?? "";
  const cat = categoryHint ?? "";
  const wantsFood = /餐厅|餐馆|餐饮|饭店|火锅|烧烤|小吃|食堂/.test(cat);
  const wantsCafe = /咖啡|cafe|甜品|茶馆|酒吧/i.test(cat);
  const wantsShopping = /商场|购物|商城|百货|奥莱/.test(cat);

  if (/^风景名胜/.test(type)) score += 25;
  else if (
    /(博物馆|文化场馆|科教文化|展览馆|纪念馆|寺庙|道观|公园广场|主题公园|游乐园|动物园|植物园|度假|风景区|景区|名胜|遗址)/.test(
      type,
    )
  )
    score += 18;
  else if (/^住宿服务\/(度假|景区)/.test(type)) score += 8;

  if (/^购物服务/.test(type)) score += wantsShopping ? 10 : -30;
  if (/^餐饮服务/.test(type)) score += wantsFood || wantsCafe ? 18 : -20;
  if (/^生活服务/.test(type)) score -= 18;
  if (/^商务住宅/.test(type)) score -= 25;
  if (/^公司企业/.test(type)) score -= 22;
  if (/^金融保险/.test(type)) score -= 20;
  if (/^医疗保健/.test(type)) score -= 15;
  if (/^汽车服务/.test(type)) score -= 18;
  if (/^交通设施服务/.test(type)) score -= 10;
  if (/^地名地址信息/.test(type)) score -= 8;

  if (name === queryName) score += 12;
  else if (name.startsWith(queryName) || queryName.startsWith(name)) score += 7;
  else if (name.includes(queryName)) score += 4;

  if (/副食|便利店|超市|小卖部|杂货|社区/.test(name)) score -= 18;
  if (/售票处|停车场|入口|出口|检票/.test(name)) score -= 12;
  if (/\(.*店\)$/.test(name) && !wantsFood && !wantsCafe && !wantsShopping) {
    score -= 8;
  }

  if ((poi.photos ?? []).length >= 3) score += 2;

  return score;
}

export async function searchPoi(
  keywords: string,
  city?: string,
  citylimit = true,
) {
  const params: Record<string, any> = {
    keywords,
    page_size: 10,
    page_num: 1,
    show_fields: "photos,business",
  };
  if (city) {
    params.region = city;
    params.city_limit = citylimit ? "true" : "false";
  }
  const data = await amapGet<any>(`${AMAP_V5}/place/text`, params);
  if (data.status !== "1") {
    return { pois: [] as AmapPoi[] };
  }
  return { pois: (data.pois ?? []) as AmapPoi[] };
}

export async function geocode(address: string, city?: string) {
  const data = await amapGet<any>(`${AMAP_BASE}/geocode/geo`, {
    address,
    city,
  });
  if (data.status !== "1" || !data.geocodes?.length) return null;
  const g = data.geocodes[0];
  return {
    location: g.location as string,
    formatted_address: g.formatted_address as string,
    city: g.city as string,
    adcode: g.adcode as string,
  };
}

export type AmapPath = {
  distance: number;
  duration: number;
  cost: number;
  summary: string;
  polyline?: string;
  steps?: string[];
};

/**
 * AMap v5 direction APIs 不在 path 层级直接返回 polyline，
 * 而是把折线挂在每个 step 上。这里统一聚合一下。
 */
function concatStepPolylines(steps: any[] | undefined): string {
  if (!steps?.length) return "";
  return steps
    .map((s) => (typeof s.polyline === "string" ? s.polyline : ""))
    .filter(Boolean)
    .join(";");
}

export async function drivingRoute(
  origin: string,
  destination: string,
): Promise<AmapPath | null> {
  const data = await amapGet<any>(`${AMAP_V5}/direction/driving`, {
    origin,
    destination,
    show_fields: "cost,polyline,navi",
  });
  if (data.status !== "1" || !data.route?.paths?.length) return null;
  const p = data.route.paths[0];
  const taxiCost = Number(data.route.taxi_cost ?? 0);
  const polyline = (typeof p.polyline === "string" && p.polyline)
    ? p.polyline
    : concatStepPolylines(p.steps);
  return {
    distance: Number(p.distance ?? 0),
    duration: Number(p.cost?.duration ?? p.duration ?? 0),
    cost: taxiCost,
    summary: `驾车 ${(Number(p.distance ?? 0) / 1000).toFixed(1)} km`,
    polyline,
    steps: (p.steps ?? []).map((s: any) => s.instruction).filter(Boolean),
  };
}

export async function walkingRoute(
  origin: string,
  destination: string,
): Promise<AmapPath | null> {
  const data = await amapGet<any>(`${AMAP_V5}/direction/walking`, {
    origin,
    destination,
    show_fields: "cost,polyline",
  });
  if (data.status !== "1" || !data.route?.paths?.length) return null;
  const p = data.route.paths[0];
  const polyline = (typeof p.polyline === "string" && p.polyline)
    ? p.polyline
    : concatStepPolylines(p.steps);
  return {
    distance: Number(p.distance ?? 0),
    duration: Number(p.cost?.duration ?? 0),
    cost: 0,
    summary: `步行 ${(Number(p.distance ?? 0) / 1000).toFixed(1)} km`,
    polyline,
  };
}

function parseTransit(t: any): { steps: string[]; polylines: string[]; hasMetro: boolean } {
  const polylines: string[] = [];
  const steps: string[] = [];
  let hasMetro = false;
  for (const seg of t.segments ?? []) {
    if (seg.walking?.polyline) polylines.push(seg.walking.polyline);
    if (seg.walking?.distance && Number(seg.walking.distance) > 50) {
      steps.push(`步行 ${seg.walking.distance} 米`);
    }
    const buslines = seg.bus?.buslines ?? seg.buslines ?? [];
    if (buslines.length) {
      const bl = buslines[0];
      if (bl.polyline) polylines.push(bl.polyline);
      const dep = bl.departure_stop?.name ?? "";
      const arr = bl.arrival_stop?.name ?? "";
      const via = bl.via_num ? `（${bl.via_num} 站）` : "";
      steps.push(`乘 ${bl.name} ${dep} → ${arr}${via}`);
      const type = bl.type ?? "";
      if (
        type.includes("地铁") ||
        bl.name?.includes("地铁") ||
        bl.name?.includes("号线") ||
        type.toLowerCase().includes("subway")
      ) {
        hasMetro = true;
      }
    }
    if (seg.taxi?.distance) {
      steps.push(`打车 ${seg.taxi.distance} 米`);
    }
  }
  return { polylines, steps, hasMetro };
}

async function transitV5(
  origin: string,
  destination: string,
  city: string,
  strategy: number,
): Promise<AmapPath | null> {
  const data = await amapGet<any>(`${AMAP_V5}/direction/transit/integrated`, {
    origin,
    destination,
    city1: city,
    city2: city,
    strategy,
    show_fields: "cost,polyline,navi",
  });
  if (data.status !== "1" || !data.route?.transits?.length) return null;
  const t = data.route.transits[0];
  const { steps, polylines, hasMetro } = parseTransit(t);
  return {
    distance: Number(t.distance ?? 0),
    duration: Number(t.cost?.duration ?? t.duration ?? 0),
    cost: Number(t.cost?.transit_fee ?? t.transit_fee ?? 0),
    summary: hasMetro ? "公交（含地铁）" : "公交",
    polyline: polylines.join(";"),
    steps,
  };
}

async function transitV3(
  origin: string,
  destination: string,
  city: string,
  strategy: number,
): Promise<AmapPath | null> {
  const data = await amapGet<any>(`${AMAP_BASE}/direction/transit/integrated`, {
    origin,
    destination,
    city,
    cityd: city,
    strategy,
    extensions: "all",
  });
  if (data.status !== "1" || !data.route?.transits?.length) return null;
  const t = data.route.transits[0];
  const { steps, polylines, hasMetro } = parseTransit(t);
  return {
    distance: Number(t.distance ?? 0),
    duration: Number(t.duration ?? 0),
    cost: Number(t.cost ?? 0),
    summary: hasMetro ? "公交（含地铁）" : "公交",
    polyline: polylines.join(";"),
    steps,
  };
}

export async function transitRoute(
  origin: string,
  destination: string,
  city: string,
  strategy: number = 0,
): Promise<AmapPath | null> {
  try {
    const v5 = await transitV5(origin, destination, city, strategy);
    if (v5 && (v5.steps?.length ?? 0) > 0) return v5;
  } catch {}
  try {
    return await transitV3(origin, destination, city, strategy);
  } catch {
    return null;
  }
}

export function hasMetro(path: AmapPath | null) {
  if (!path) return false;
  if (path.summary?.includes("地铁")) return true;
  return (path.steps ?? []).some(
    (s) => s.includes("地铁") || /\d+号线/.test(s),
  );
}
