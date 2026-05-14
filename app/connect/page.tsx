"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MapPin, Navigation2, Sparkles, X } from "lucide-react";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CityAutoComplete } from "@/components/map/CityAutoComplete";
import { PoiSearch } from "@/components/map/PoiSearch";
import { AmapView, type RouteOverlay } from "@/components/map/AmapView";
import { RouteCompare, pickForPreference } from "@/components/transport/RouteCompare";
import { LoadingDots, TravelLoader } from "@/components/ui/LoadingAnimation";
import { useItineraryStore, newId } from "@/lib/store";
import type { AmapPoi } from "@/lib/amap";
import {
  buildMultiRouteUrl,
  openAmapUrl,
  toAmapMode,
} from "@/lib/amap-uri";
import type { RoutePreference, RouteSegment, Spot } from "@/lib/types";

type AmapResp = {
  driving: any;
  walking: any;
  transit: any;
  metroTransit: any;
};

export default function ConnectPage() {
  return (
    <Suspense
      fallback={
        <Page>
          <PageHeader title="景点串联" />
        </Page>
      }
    >
      <ConnectInner />
    </Suspense>
  );
}

function ConnectInner() {
  const sp = useSearchParams();
  const fromId = sp.get("from");
  const dayIdx = Number(sp.get("day") ?? 0);
  const itinerary = useItineraryStore(
    (s) => (fromId ? s.itineraries[fromId] : null),
  );
  const hydrated = useItineraryStore((s) => s.hydrated);

  const [city, setCity] = useState("");
  const [spots, setSpots] = useState<Spot[]>([]);
  const [rationale, setRationale] = useState<string>("");
  const [segments, setSegments] = useState<RouteSegment[]>([]);
  const [loading, setLoading] = useState(false);
  const [routingLoading, setRoutingLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activePref, setActivePref] = useState<RoutePreference>("time");

  useEffect(() => {
    if (hydrated && itinerary) {
      setCity(itinerary.city);
      const day = itinerary.days[dayIdx];
      if (day) setSpots(day.spots);
    }
  }, [hydrated, itinerary, dayIdx]);

  const handleSelect = (poi: AmapPoi) => {
    if (!poi.location) return;
    const [lng, lat] = poi.location.split(",").map(Number);
    setSpots((cur) => [
      ...cur,
      {
        id: newId(),
        name: poi.name,
        address:
          poi.address ||
          `${poi.pname ?? ""}${poi.cityname ?? ""}${poi.adname ?? ""}`,
        location: { lng, lat },
        amapId: poi.id,
        visitDuration: 90,
        photoTips: [],
        visitTips: [],
        photos: (poi.photos ?? []).map((p) => p.url).slice(0, 3),
      },
    ]);
  };

  const removeSpot = (id: string) =>
    setSpots((cur) => cur.filter((s) => s.id !== id));

  const handlePlan = async () => {
    if (spots.length < 2) {
      setError("请至少添加 2 个景点");
      return;
    }
    setError(null);
    setLoading(true);
    setSegments([]);
    setRationale("");
    try {
      const aiPromise = fetch("/api/ai/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ city, spots }),
      }).then((r) => r.json());

      const ai = await aiPromise;
      if (ai.error) throw new Error(ai.error);
      const ordered: Spot[] = ai.ordered ?? spots;
      setSpots(ordered);
      setRationale(ai.rationale ?? "");

      setRoutingLoading(true);
      const segPromises: Promise<RouteSegment>[] = [];
      for (let i = 0; i < ordered.length - 1; i++) {
        const a = ordered[i];
        const b = ordered[i + 1];
        const p = fetch("/api/amap/route", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            origin: `${a.location.lng},${a.location.lat}`,
            destination: `${b.location.lng},${b.location.lat}`,
            city,
          }),
        })
          .then((r) => r.json() as Promise<AmapResp>)
          .then((data) => {
            const modes: RouteSegment["modes"] = [];
            if (data.driving)
              modes.push({ ...data.driving, mode: "driving" });
            if (data.walking && data.walking.distance < 2500)
              modes.push({ ...data.walking, mode: "walking" });
            if (data.transit) modes.push({ ...data.transit, mode: "transit" });
            if (
              data.metroTransit &&
              data.metroTransit.summary !== data.transit?.summary
            )
              modes.push({ ...data.metroTransit, mode: "transit" });
            return { from: a, to: b, modes };
          });
        segPromises.push(p);
      }
      const segs = await Promise.all(segPromises);
      setSegments(segs);
    } catch (e: any) {
      setError(e.message ?? "规划失败");
    } finally {
      setLoading(false);
      setRoutingLoading(false);
    }
  };

  const totalDuration = useMemo(
    () => spots.reduce((n, s) => n + s.visitDuration, 0),
    [spots],
  );

  /**
   * 根据当前偏好为每段挑选交通方式，得到地图渲染所需的多段轨迹。
   * 这里把 amap 返回的真实 polyline 传给 AmapView，没有 polyline 时退化为两点直线。
   */
  const mapRoutes: RouteOverlay[] = useMemo(() => {
    if (segments.length === 0) return [];
    return segments
      .map((seg) => {
        const picked = pickForPreference(seg, activePref);
        if (!picked) return null;
        return {
          polyline: picked.mode.polyline,
          mode: picked.styleKey,
          from: [seg.from.location.lng, seg.from.location.lat] as [number, number],
          to: [seg.to.location.lng, seg.to.location.lat] as [number, number],
        };
      })
      .filter(Boolean) as RouteOverlay[];
  }, [segments, activePref]);

  return (
    <Page>
      <PageHeader
        title="景点串联"
        subtitle="多景点智能路线规划"
        back={fromId ? `/plan/${fromId}` : "/"}
      />
      <div className="flex flex-col gap-4 px-4">
        {!fromId && (
          <section className="flex flex-col gap-2">
            <label className="text-sm font-medium">所在城市</label>
            <CityAutoComplete value={city} onChange={setCity} />
          </section>
        )}

        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">想去的景点</label>
            <span className="text-[11px] text-muted-foreground">
              共 {spots.length} 个 · 预计游览 {Math.round(totalDuration / 60)} 小时
            </span>
          </div>
          {spots.length > 0 && (
            <div className="flex flex-col gap-2">
              {spots.map((s, i) => (
                <Card key={s.id} className="flex items-center gap-2 p-2.5">
                  <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{s.name}</div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      <MapPin className="mr-0.5 inline-block size-3" />
                      {s.address}
                    </div>
                  </div>
                  <button
                    onClick={() => removeSpot(s.id)}
                    className="flex size-8 items-center justify-center rounded-full hover:bg-accent"
                  >
                    <X className="size-4 text-muted-foreground" />
                  </button>
                </Card>
              ))}
            </div>
          )}
          {city ? (
            <PoiSearch
              city={city}
              onSelect={handleSelect}
              placeholder="添加景点（如：西湖、雷峰塔）"
            />
          ) : (
            <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              请先选择城市
            </p>
          )}
        </section>

        {spots.length >= 2 && (
          <div className="flex flex-col gap-1.5">
            <AmapView
              spots={spots}
              height={220}
              routes={mapRoutes.length ? mapRoutes : undefined}
            />
            {mapRoutes.length > 0 && <MapLegend routes={mapRoutes} />}
          </div>
        )}

        {error && (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}

        <Button
          size="lg"
          onClick={handlePlan}
          disabled={loading || spots.length < 2}
        >
          {loading ? (
            <>
              <LoadingDots size={5} />
              {routingLoading ? "查询交通中…" : "AI 排序中…"}
            </>
          ) : (
            <>
              <Sparkles className="size-4" />
              AI 串联最优路线
            </>
          )}
        </Button>

        {loading && (
          <TravelLoader
            text={routingLoading ? "高德地图查询最优交通…" : "DeepSeek 思考排序中…"}
          />
        )}

        {rationale && (
          <Card className="bg-accent/40 p-3 text-xs text-accent-foreground">
            💡 {rationale}
          </Card>
        )}

        {segments.length > 0 && (
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">三种偏好对比</h2>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  // 用当前偏好下每段挑选的交通方式取多数派作为整路线的 mode
                  const picks = segments
                    .map((s) => pickForPreference(s, activePref))
                    .filter(Boolean) as NonNullable<
                    ReturnType<typeof pickForPreference>
                  >[];
                  const modeCount: Record<string, number> = {};
                  for (const p of picks) {
                    modeCount[p.styleKey] =
                      (modeCount[p.styleKey] ?? 0) + 1;
                  }
                  const topMode = (Object.entries(modeCount).sort(
                    (a, b) => b[1] - a[1],
                  )[0]?.[0] ?? "driving") as
                    | "driving"
                    | "transit"
                    | "walking"
                    | "metro";
                  const url = buildMultiRouteUrl(
                    spots.map((s) => ({
                      location: s.location,
                      name: s.name,
                    })),
                    toAmapMode(topMode),
                  );
                  if (url) openAmapUrl(url);
                }}
              >
                <Navigation2 className="size-3.5" />
                高德导航整条路线
              </Button>
            </div>
            <RouteCompare
              segments={segments}
              value={activePref}
              onValueChange={setActivePref}
            />
          </section>
        )}
      </div>
    </Page>
  );
}

const LEGEND_STYLE: Record<
  RouteOverlay["mode"],
  { label: string; color: string; dash: string }
> = {
  driving: { label: "驾车", color: "#0ea5e9", dash: "solid" },
  taxi: { label: "打车", color: "#f59e0b", dash: "solid" },
  walking: { label: "步行", color: "#10b981", dash: "dotted" },
  transit: { label: "公交", color: "#a855f7", dash: "solid" },
  metro: { label: "地铁", color: "#6366f1", dash: "dashed" },
  cycling: { label: "骑行", color: "#14b8a6", dash: "dashed" },
};

function MapLegend({ routes }: { routes: RouteOverlay[] }) {
  const usedModes = Array.from(new Set(routes.map((r) => r.mode)));
  if (!usedModes.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/60 px-2 py-1.5 text-[10px]">
      <span className="text-muted-foreground">轨迹图例：</span>
      {usedModes.map((m) => {
        const s = LEGEND_STYLE[m];
        return (
          <span key={m} className="inline-flex items-center gap-1">
            <svg width="18" height="6" aria-hidden>
              <line
                x1="0"
                y1="3"
                x2="18"
                y2="3"
                stroke={s.color}
                strokeWidth="3"
                strokeDasharray={
                  s.dash === "dashed" ? "4,3" : s.dash === "dotted" ? "1,2" : ""
                }
                strokeLinecap="round"
              />
            </svg>
            <span className="font-medium" style={{ color: s.color }}>
              {s.label}
            </span>
          </span>
        );
      })}
    </div>
  );
}
