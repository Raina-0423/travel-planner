"use client";

import { useEffect, useRef, useState } from "react";
import { Locate, MapPin, Navigation } from "lucide-react";
import { loadAMap } from "@/lib/amap-loader";
import type { Spot } from "@/lib/types";
import { cn } from "@/lib/utils";

export type RouteOverlay = {
  /** AMap polyline string: "lng,lat;lng,lat;..." (segments separated by ";;" optional) */
  polyline?: string;
  mode: "driving" | "transit" | "walking" | "taxi" | "metro" | "cycling";
  /** Optional straight-line fallback start/end for when polyline is missing */
  from?: [number, number];
  to?: [number, number];
};

type Props = {
  spots: Spot[];
  height?: number | string;
  showPath?: boolean;
  className?: string;
  themeColor?: string;
  /** When provided, draws one polyline per segment using mode-specific style instead of a single straight line */
  routes?: RouteOverlay[];
};

const ROUTE_STYLE: Record<
  RouteOverlay["mode"],
  { color: string; weight: number; dash: "solid" | "dashed" | "dotted"; arrow: boolean }
> = {
  driving: { color: "#0ea5e9", weight: 6, dash: "solid", arrow: true },
  taxi: { color: "#f59e0b", weight: 6, dash: "solid", arrow: true },
  walking: { color: "#10b981", weight: 5, dash: "dotted", arrow: false },
  transit: { color: "#a855f7", weight: 6, dash: "solid", arrow: true },
  metro: { color: "#6366f1", weight: 6, dash: "dashed", arrow: true },
  cycling: { color: "#14b8a6", weight: 5, dash: "dashed", arrow: false },
};

/**
 * AMap Polyline 的 strokeStyle 只接受 "solid" | "dashed"。
 * 想做「点状」效果要走 dashed + 短小的 dasharray。
 */
function strokeStyleFor(d: "solid" | "dashed" | "dotted"): "solid" | "dashed" {
  return d === "solid" ? "solid" : "dashed";
}

function dashArray(d: "solid" | "dashed" | "dotted"): number[] {
  if (d === "dashed") return [12, 8];
  if (d === "dotted") return [2, 6];
  return [];
}

/** Parse AMap polyline string. Supports multi-leg via ";;" separator. */
function parsePolyline(raw: string): [number, number][][] {
  if (!raw) return [];
  const legs = raw.includes(";;") ? raw.split(";;") : [raw];
  return legs
    .map((leg) =>
      leg
        .split(";")
        .map((pt) => pt.split(",").map(Number) as [number, number])
        .filter(([lng, lat]) => Number.isFinite(lng) && Number.isFinite(lat)),
    )
    .filter((arr) => arr.length >= 2);
}

const PALETTE = [
  "#10b981",
  "#0ea5e9",
  "#f97316",
  "#a855f7",
  "#ef4444",
  "#eab308",
  "#14b8a6",
  "#3b82f6",
];

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[
      c
    ]!),
  );
}

function buildPinSvg(color: string, index: number) {
  return `<svg width="40" height="50" viewBox="0 0 40 50" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 0C9 0 0 9 0 20c0 14 20 30 20 30s20-16 20-30c0-11-9-20-20-20z" fill="${color}" stroke="#fff" stroke-width="2"/>
    <circle cx="20" cy="20" r="11" fill="#fff"/>
    <text x="20" y="25" text-anchor="middle" font-family="-apple-system,SF Pro,Segoe UI,sans-serif" font-size="14" font-weight="800" fill="${color}">${index}</text>
  </svg>`;
}

function buildBubble(spot: Spot, index: number, color: string) {
  const thumb = (spot.photos ?? []).filter(Boolean)[0];
  return `<div style="
      display:flex;
      align-items:center;
      gap:6px;
      background:#111827;
      color:#fff;
      padding:4px 8px 4px 4px;
      border-radius:10px;
      font-size:11px;
      font-weight:600;
      white-space:nowrap;
      box-shadow:0 3px 8px rgba(0,0,0,0.3);
      line-height:1.2;
      pointer-events:none;
    ">
    ${
      thumb
        ? `<img src="${thumb}" style="width:22px;height:22px;border-radius:6px;object-fit:cover;flex-shrink:0;" />`
        : `<span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:6px;background:${color};color:#fff;font-size:11px;font-weight:800;">${index}</span>`
    }
    <span>${escapeHtml(spot.name)}</span>
    </div>
    <div style="
      position:absolute;
      left:50%;
      bottom:-5px;
      transform:translateX(-50%);
      width:0;
      height:0;
      border-left:5px solid transparent;
      border-right:5px solid transparent;
      border-top:5px solid #111827;
    "></div>`;
}

type Mode = "spots" | "me";

export function AmapView({
  spots,
  height = 240,
  showPath = true,
  className,
  themeColor = "#10b981",
  routes,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const overlaysRef = useRef<any[]>([]);
  const myMarkerRef = useRef<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>("spots");
  const [myLocation, setMyLocation] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadAMap()
      .then((AMap) => {
        if (cancelled || !containerRef.current) return;
        if (!mapRef.current) {
          mapRef.current = new AMap.Map(containerRef.current, {
            zoom: 12,
            viewMode: "2D",
            mapStyle: "amap://styles/whitesmallscreen",
            features: ["bg", "road", "building", "point"],
          });
        }
        setReady(true);
      })
      .catch((e) => setError(String(e?.message ?? e)));
    return () => {
      cancelled = true;
    };
  }, []);

  const renderSpots = () => {
    const AMap = (typeof window !== "undefined" ? window.AMap : null) as any;
    const map = mapRef.current;
    if (!AMap || !map) return;

    overlaysRef.current.forEach((o) => map.remove(o));
    overlaysRef.current = [];

    const valid = spots.filter(
      (s) => s.location && Number.isFinite(s.location.lng) && Number.isFinite(s.location.lat) && s.location.lng !== 0,
    );
    if (!valid.length) return;

    const path: [number, number][] = [];
    valid.forEach((spot, idx) => {
      const color = PALETTE[idx % PALETTE.length];
      const pos: [number, number] = [spot.location.lng, spot.location.lat];
      path.push(pos);

      const pinSvg = buildPinSvg(color, idx + 1);
      const icon = new AMap.Icon({
        size: new AMap.Size(40, 50),
        image: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(pinSvg)}`,
        imageSize: new AMap.Size(40, 50),
      });

      const marker = new AMap.Marker({
        position: pos,
        icon,
        offset: new AMap.Pixel(-20, -50),
        anchor: "bottom-center",
        zIndex: 100 + idx,
        autoRotation: false,
        clickable: false,
      });

      const labelMarker = new AMap.Marker({
        position: pos,
        offset: new AMap.Pixel(-60, -88),
        zIndex: 200 + idx,
        content: buildBubble(spot, idx + 1, color),
        clickable: false,
        bubble: true,
      });

      map.add(marker);
      map.add(labelMarker);
      overlaysRef.current.push(marker, labelMarker);
    });

    if (showPath && routes && routes.length > 0) {
      // 多段轨迹模式：每段独立颜色/样式
      routes.forEach((r, i) => {
        const style = ROUTE_STYLE[r.mode] ?? ROUTE_STYLE.driving;
        const legs = r.polyline ? parsePolyline(r.polyline) : [];
        const fallbackPath: [number, number][] | null =
          r.from && r.to ? [r.from, r.to] : null;
        const drawList: [number, number][][] =
          legs.length > 0 ? legs : fallbackPath ? [fallbackPath] : [];
        if (drawList.length === 0) return;

        drawList.forEach((legPath) => {
          // 白色描边底层让所有模式在地图深色背景下更清晰
          const shadow = new AMap.Polyline({
            path: legPath,
            strokeColor: "#ffffff",
            strokeWeight: style.weight + 4,
            strokeOpacity: 0.9,
            lineJoin: "round",
            lineCap: "round",
            zIndex: 50 + i,
          });
          const line = new AMap.Polyline({
            path: legPath,
            strokeColor: style.color,
            strokeWeight: style.weight,
            strokeOpacity: 0.95,
            strokeStyle: strokeStyleFor(style.dash),
            strokeDasharray: dashArray(style.dash),
            lineJoin: "round",
            lineCap: "round",
            showDir: style.arrow,
            zIndex: 60 + i,
          });
          map.add(shadow);
          map.add(line);
          overlaysRef.current.push(shadow, line);
        });
      });
    } else if (showPath && path.length >= 2) {
      // 兜底：未提供 routes 时退化为单条主题色折线
      const shadow = new AMap.Polyline({
        path,
        strokeColor: "#ffffff",
        strokeWeight: 9,
        strokeOpacity: 0.85,
      });
      const line = new AMap.Polyline({
        path,
        strokeColor: themeColor,
        strokeWeight: 5,
        strokeOpacity: 0.95,
        strokeStyle: "solid",
        lineJoin: "round",
        lineCap: "round",
        showDir: true,
      });
      map.add(shadow);
      map.add(line);
      overlaysRef.current.push(shadow, line);
    }

    if (path.length === 1) {
      map.setZoomAndCenter(15, path[0], false);
    } else {
      map.setFitView(overlaysRef.current, false, [70, 50, 70, 50]);
    }
  };

  const renderMe = (pos: [number, number]) => {
    const AMap = (typeof window !== "undefined" ? window.AMap : null) as any;
    const map = mapRef.current;
    if (!AMap || !map) return;

    overlaysRef.current.forEach((o) => map.remove(o));
    overlaysRef.current = [];

    if (myMarkerRef.current) map.remove(myMarkerRef.current);

    const dot = new AMap.CircleMarker({
      center: pos,
      radius: 10,
      strokeColor: "#fff",
      strokeWeight: 3,
      fillColor: themeColor,
      fillOpacity: 1,
      zIndex: 300,
    });
    const halo = new AMap.CircleMarker({
      center: pos,
      radius: 24,
      strokeColor: themeColor,
      strokeWeight: 1,
      strokeOpacity: 0.4,
      fillColor: themeColor,
      fillOpacity: 0.15,
      zIndex: 290,
    });
    const label = new AMap.Marker({
      position: pos,
      offset: new AMap.Pixel(-40, -36),
      content: `<div style="background:${themeColor};color:#fff;padding:3px 10px;border-radius:9999px;font-size:11px;font-weight:600;box-shadow:0 2px 6px rgba(0,0,0,0.25);">📍 我的位置</div>`,
      clickable: false,
      bubble: true,
      zIndex: 301,
    });

    map.add(halo);
    map.add(dot);
    map.add(label);
    myMarkerRef.current = label;
    overlaysRef.current.push(halo, dot, label);

    map.setZoomAndCenter(15, pos, false);
  };

  // Re-render whenever spots / routes / mode change
  useEffect(() => {
    if (!ready) return;
    if (mode === "spots") renderSpots();
    else if (myLocation) renderMe(myLocation);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, spots, showPath, mode, myLocation, themeColor, routes]);

  const locateMe = () => {
    const AMap = (typeof window !== "undefined" ? window.AMap : null) as any;
    if (!AMap) return;
    setLocating(true);
    AMap.plugin("AMap.Geolocation", () => {
      const geo = new AMap.Geolocation({
        enableHighAccuracy: true,
        timeout: 10000,
        convert: true,
        showButton: false,
      });
      geo.getCurrentPosition((status: string, result: any) => {
        setLocating(false);
        if (status === "complete" && result.position) {
          const pos: [number, number] = [
            result.position.lng,
            result.position.lat,
          ];
          setMyLocation(pos);
          setMode("me");
        } else {
          alert("定位失败：" + (result?.message ?? "未知错误"));
        }
      });
    });
  };

  if (error) {
    return (
      <div
        className="flex items-center justify-center rounded-xl bg-muted text-sm text-muted-foreground"
        style={{ height }}
      >
        地图加载失败：{error}
      </div>
    );
  }

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className={cn(
          "w-full overflow-hidden rounded-xl border bg-muted",
          className,
        )}
        style={{ height }}
      />

      <div className="absolute left-2 top-2 z-10 inline-flex overflow-hidden rounded-full bg-white/95 p-0.5 shadow-md backdrop-blur">
        <button
          onClick={() => setMode("spots")}
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
            mode === "spots"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground",
          )}
        >
          <MapPin className="size-3" />
          景点
        </button>
        <button
          onClick={() => (myLocation ? setMode("me") : locateMe())}
          disabled={locating}
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
            mode === "me"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground",
          )}
        >
          <Locate className={cn("size-3", locating && "animate-spin")} />
          我的位置
        </button>
      </div>

      <button
        onClick={() => {
          if (mode === "spots") renderSpots();
          else locateMe();
        }}
        className="absolute right-2 top-2 z-10 flex size-9 items-center justify-center rounded-full bg-white/95 shadow-md backdrop-blur active:scale-95"
        title="重新定位"
      >
        <Navigation className="size-4 text-primary" />
      </button>
    </div>
  );
}
