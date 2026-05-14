/**
 * 高德地图 URI 跳转辅助。
 *
 * 高德开放的 URI Scheme（uri.amap.com）允许从第三方页面唤起：
 *   - 移动端：直接拉起「高德地图 App」并把起点/终点/途经点回写到导航面板
 *   - 桌面/未安装 App：自动 fallback 到高德 Web 版地图
 *
 * 文档：https://lbs.amap.com/api/uri-api/guide/mobile-web/route
 *
 * 注：
 * - mode=car/bus/walk/ride 对应「驾车/公交/步行/骑行」
 * - via 参数（途经点）仅在移动端 App 内生效，Web 版会忽略；不过我们仍然带上以最大化使用率
 * - callnative=1 表示优先唤起 App
 * - 坐标系：我们存的就是高德坐标（gcj02），所以 coordinate=gaode
 */

type LatLng = { lng: number; lat: number };

type NavMode = "car" | "bus" | "walk" | "ride";

const SRC = "xingji-travel-planner";

/**
 * 把内部 RouteSegment 的 mode 字段翻译成高德 URI 期望的 mode。
 */
export function toAmapMode(
  mode: "driving" | "transit" | "walking" | "taxi" | "metro" | "cycling",
): NavMode {
  switch (mode) {
    case "driving":
    case "taxi":
      return "car";
    case "transit":
    case "metro":
      return "bus";
    case "walking":
      return "walk";
    case "cycling":
      return "ride";
    default:
      return "car";
  }
}

/**
 * 把点序列化为高德 URI 期望的 "lng,lat,name" 字符串。
 *
 * 高德 URI 文档示例：from=116.478346,39.997361,巴沟村
 * - 中间用「半角逗号」分隔 lng / lat / name，**逗号必须保留为字面量**，不能 %2C
 * - name 含中文需要做单字符的 URL encode；逗号自身不要被编码
 *
 * 所以我们不使用 URLSearchParams（它会一并把 "," 编成 %2C）。改成手动拼字符串，
 * 只对 name 用 encodeURIComponent。
 */
function fmtPoint(p: LatLng, name: string): string {
  // 名字里如果出现半角逗号会破坏分隔，用中点替换
  const safeName = name.replace(/[,]/g, "·").slice(0, 32);
  return `${p.lng.toFixed(6)},${p.lat.toFixed(6)},${encodeURIComponent(safeName)}`;
}

/** 与 fmtPoint 配套：构造 query string 但保留 from/to/via 的字面逗号 */
function buildQuery(parts: Record<string, string | undefined>): string {
  const out: string[] = [];
  for (const [k, v] of Object.entries(parts)) {
    if (v == null || v === "") continue;
    if (k === "from" || k === "to" || k === "via") {
      // value 已经在 fmtPoint 里对 name 做过 encode，并保留了逗号字面量
      out.push(`${k}=${v}`);
    } else {
      out.push(`${k}=${encodeURIComponent(v)}`);
    }
  }
  return out.join("&");
}

/**
 * 单段导航：从 from 到 to。Web 版直接打开导航面板。
 */
export function buildNavigationUrl(
  from: LatLng | null,
  to: { location: LatLng; name: string },
  mode: NavMode = "car",
): string {
  const qs = buildQuery({
    from: from ? fmtPoint(from, "我的位置") : undefined,
    to: fmtPoint(to.location, to.name),
    mode,
    policy: "1",
    src: SRC,
    coordinate: "gaode",
    callnative: "1",
  });
  return `https://uri.amap.com/navigation?${qs}`;
}

/**
 * 多途经点路线规划：from→via1→via2→...→to。
 * 移动端 App 内可识别 via 参数（最多 16 个）；Web 版只会用 from/to。
 */
export function buildMultiRouteUrl(
  points: { location: LatLng; name: string }[],
  mode: NavMode = "car",
): string | null {
  if (points.length < 2) return null;
  const from = points[0];
  const to = points[points.length - 1];
  // 高德 via 最多 16 个途经点，超出部分截断
  const via = points.slice(1, -1).slice(0, 16);

  const qs = buildQuery({
    from: fmtPoint(from.location, from.name),
    to: fmtPoint(to.location, to.name),
    via:
      via.length > 0
        ? via.map((p) => fmtPoint(p.location, p.name)).join(";")
        : undefined,
    mode,
    policy: "1",
    src: SRC,
    coordinate: "gaode",
    callnative: "1",
  });
  return `https://uri.amap.com/navigation?${qs}`;
}

/**
 * 单点地标查看（不规划路线，直接在高德地图里打开该点的 marker，
 * 用户可点击"到这去"自己规划）。
 */
export function buildMarkerUrl(spot: {
  location: LatLng;
  name: string;
}): string {
  const lng = spot.location.lng.toFixed(6);
  const lat = spot.location.lat.toFixed(6);
  const name = encodeURIComponent(spot.name.replace(/[,]/g, "·").slice(0, 32));
  return `https://uri.amap.com/marker?position=${lng},${lat}&name=${name}&src=${SRC}&coordinate=gaode&callnative=1`;
}

/**
 * 安全地打开外链。避免 popup 被拦截（同步行为 + noopener）。
 */
export function openAmapUrl(url: string) {
  if (typeof window === "undefined") return;
  window.open(url, "_blank", "noopener,noreferrer");
}
