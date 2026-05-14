"use client";

import { useMemo } from "react";
import {
  Bike,
  Bus,
  Car,
  CircleDollarSign,
  Footprints,
  Navigation2,
  Train,
  TrendingDown,
  Zap,
} from "lucide-react";
import {
  buildNavigationUrl,
  openAmapUrl,
  toAmapMode,
} from "@/lib/amap-uri";

const MODE_STYLE: Record<
  string,
  {
    label: string;
    icon: typeof Bus;
    color: string;
    bg: string;
    dash: string;
  }
> = {
  driving: {
    label: "驾车",
    icon: Car,
    color: "#0ea5e9",
    bg: "bg-sky-50 text-sky-700",
    dash: "solid",
  },
  taxi: {
    label: "打车",
    icon: Car,
    color: "#f59e0b",
    bg: "bg-amber-50 text-amber-700",
    dash: "solid",
  },
  walking: {
    label: "步行",
    icon: Footprints,
    color: "#10b981",
    bg: "bg-emerald-50 text-emerald-700",
    dash: "dotted",
  },
  transit: {
    label: "公交",
    icon: Bus,
    color: "#a855f7",
    bg: "bg-violet-50 text-violet-700",
    dash: "solid",
  },
  metro: {
    label: "地铁",
    icon: Train,
    color: "#6366f1",
    bg: "bg-indigo-50 text-indigo-700",
    dash: "dashed",
  },
  cycling: {
    label: "骑行",
    icon: Bike,
    color: "#14b8a6",
    bg: "bg-teal-50 text-teal-700",
    dash: "dashed",
  },
};

function detectMode(mode: string, summary: string, steps: string[] = []) {
  const all = [summary, ...steps].join(" ");
  if (/地铁|号线/.test(all)) return MODE_STYLE.metro;
  return MODE_STYLE[mode] ?? MODE_STYLE.driving;
}
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import {
  ROUTE_PREFERENCE_LABEL,
  RoutePreference,
  RouteSegment,
  Spot,
} from "@/lib/types";
import { cn, formatCost, formatDistance, formatDuration } from "@/lib/utils";

type Props = {
  segments: RouteSegment[];
  value?: RoutePreference;
  onValueChange?: (v: RoutePreference) => void;
};

export type SegmentPick = {
  seg: RouteSegment;
  mode: RouteSegment["modes"][number];
  styleKey: "driving" | "taxi" | "walking" | "transit" | "metro" | "cycling";
};

export function pickForPreference(
  seg: RouteSegment,
  pref: RoutePreference,
): SegmentPick | null {
  const pick =
    pref === "time"
      ? pickFastest(seg)
      : pref === "cost"
        ? pickCheapest(seg)
        : pickMetro(seg);
  if (!pick) return null;
  const styleKey: SegmentPick["styleKey"] = /地铁|号线/.test(
    [pick.summary, ...(pick.steps ?? [])].join(" "),
  )
    ? "metro"
    : pick.mode === "transit"
      ? "transit"
      : pick.mode === "walking"
        ? "walking"
        : pick.mode === "taxi"
          ? "taxi"
          : "driving";
  return { seg, mode: pick, styleKey };
}

type Choice = {
  preference: RoutePreference;
  modeKey: "driving" | "walking" | "transit" | "metroTransit";
  label: string;
  icon: typeof Bus;
};

const CHOICES: Choice[] = [
  { preference: "time", modeKey: "driving", label: "省时间", icon: Zap },
  {
    preference: "cost",
    modeKey: "transit",
    label: "省路费",
    icon: TrendingDown,
  },
  {
    preference: "metro",
    modeKey: "metroTransit",
    label: "地铁优先",
    icon: Train,
  },
];

function pickFastest(seg: RouteSegment) {
  return [...seg.modes].sort((a, b) => a.duration - b.duration)[0];
}
function pickCheapest(seg: RouteSegment) {
  const preferred = seg.modes.filter(
    (m) => m.mode === "transit" || m.mode === "walking",
  );
  if (!preferred.length) return [...seg.modes].sort((a, b) => a.cost - b.cost)[0];
  return preferred.sort((a, b) => a.cost - b.cost)[0];
}
function pickMetro(seg: RouteSegment) {
  const metro = seg.modes.find(
    (m) =>
      m.mode === "transit" &&
      (m.summary.includes("地铁") ||
        (m.steps ?? []).some(
          (s) => s.includes("地铁") || /\d+号线/.test(s),
        )),
  );
  return metro ?? seg.modes.find((m) => m.mode === "transit") ?? pickFastest(seg);
}

function isPreferenceSatisfied(
  seg: RouteSegment,
  pref: RoutePreference,
): boolean {
  if (pref === "time") return seg.modes.length > 0;
  if (pref === "cost")
    return seg.modes.some(
      (m) => m.mode === "transit" || m.mode === "walking",
    );
  if (pref === "metro")
    return seg.modes.some(
      (m) =>
        m.mode === "transit" &&
        (m.summary.includes("地铁") ||
          (m.steps ?? []).some(
            (s) => s.includes("地铁") || /\d+号线/.test(s),
          )),
    );
  return true;
}


export function RouteCompare({ segments, value, onValueChange }: Props) {
  const totals = useMemo(() => {
    return {
      time: segments.reduce((acc, s) => {
        const m = pickFastest(s);
        return {
          duration: acc.duration + (m?.duration ?? 0),
          cost: acc.cost + (m?.cost ?? 0),
          distance: acc.distance + (m?.distance ?? 0),
        };
      }, { duration: 0, cost: 0, distance: 0 }),
      cost: segments.reduce((acc, s) => {
        const m = pickCheapest(s);
        return {
          duration: acc.duration + (m?.duration ?? 0),
          cost: acc.cost + (m?.cost ?? 0),
          distance: acc.distance + (m?.distance ?? 0),
        };
      }, { duration: 0, cost: 0, distance: 0 }),
      metro: segments.reduce((acc, s) => {
        const m = pickMetro(s);
        return {
          duration: acc.duration + (m?.duration ?? 0),
          cost: acc.cost + (m?.cost ?? 0),
          distance: acc.distance + (m?.distance ?? 0),
        };
      }, { duration: 0, cost: 0, distance: 0 }),
    };
  }, [segments]);

  if (!segments.length) {
    return (
      <p className="rounded-lg bg-muted px-3 py-4 text-center text-xs text-muted-foreground">
        至少需要 2 个景点才能规划交通
      </p>
    );
  }

  const controlled = value !== undefined;
  return (
    <Tabs
      defaultValue={controlled ? undefined : "time"}
      value={value}
      onValueChange={(v) => onValueChange?.(v as RoutePreference)}
    >
      <TabsList className="w-full">
        <TabsTrigger value="time">
          <Zap className="mr-1 size-3.5" />
          省时间
        </TabsTrigger>
        <TabsTrigger value="cost">
          <TrendingDown className="mr-1 size-3.5" />
          省路费
        </TabsTrigger>
        <TabsTrigger value="metro">
          <Train className="mr-1 size-3.5" />
          地铁优先
        </TabsTrigger>
      </TabsList>

      {(["time", "cost", "metro"] as RoutePreference[]).map((pref) => {
        const pick =
          pref === "time"
            ? pickFastest
            : pref === "cost"
              ? pickCheapest
              : pickMetro;
        const total = totals[pref];
        return (
          <TabsContent key={pref} value={pref}>
            <Card className="mb-3 grid grid-cols-3 divide-x p-3 text-center">
              <div>
                <div className="text-[11px] text-muted-foreground">总耗时</div>
                <div className="text-sm font-semibold">
                  {formatDuration(total.duration / 60)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-muted-foreground">总距离</div>
                <div className="text-sm font-semibold">
                  {formatDistance(total.distance)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-muted-foreground">预估费用</div>
                <div className="text-sm font-semibold">
                  {formatCost(total.cost)}
                </div>
              </div>
            </Card>

            <div className="flex flex-col gap-2">
              {segments.map((seg, idx) => {
                const m = pick(seg);
                if (!m) return null;
                const style = detectMode(m.mode, m.summary, m.steps);
                const Icon = style.icon;
                const satisfied = isPreferenceSatisfied(seg, pref);
                const lastIdx = segments.length - 1;
                return (
                  <div key={idx} className="relative">
                    <Card className="p-3">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="rounded-md bg-primary/10 px-1.5 py-0.5 font-medium text-primary">
                          {idx + 1} → {idx + 2}
                        </span>
                        <span className="truncate font-medium">
                          {seg.from.name}
                        </span>
                        <span className="text-muted-foreground">→</span>
                        <span className="truncate font-medium">
                          {seg.to.name}
                        </span>
                      </div>

                      {!satisfied && (
                        <p className="mt-2 rounded-md bg-amber-50 px-2 py-1 text-[11px] text-amber-700">
                          ⚠️ 此段
                          {pref === "metro" ? "无地铁可达" : "无公交方案"}
                          ，已切换为 {style.label}
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",
                            style.bg,
                          )}
                        >
                          <Icon className="size-3" />
                          {style.label}
                        </span>
                        <span className="text-muted-foreground">
                          {formatDuration(m.duration / 60)} ·{" "}
                          {formatDistance(m.distance)}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-muted-foreground">
                          <CircleDollarSign className="size-3" />
                          {formatCost(m.cost)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const isMetro = style === MODE_STYLE.metro;
                            const url = buildNavigationUrl(
                              {
                                lng: seg.from.location.lng,
                                lat: seg.from.location.lat,
                              },
                              {
                                location: seg.to.location,
                                name: seg.to.name,
                              },
                              toAmapMode(isMetro ? "metro" : m.mode),
                            );
                            openAmapUrl(url);
                          }}
                          className="ml-auto inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary active:scale-95"
                        >
                          <Navigation2 className="size-3" />
                          高德导航
                        </button>
                      </div>

                      {m.steps && m.steps.length > 0 && (
                        <div className="mt-2 space-y-1.5">
                          {m.steps.slice(0, 5).map((step, i) => {
                            const stepStyle = /地铁|号线/.test(step)
                              ? MODE_STYLE.metro
                              : /公交|路|线/.test(step) && step.includes("乘")
                                ? MODE_STYLE.transit
                                : /步行/.test(step)
                                  ? MODE_STYLE.walking
                                  : /打车/.test(step)
                                    ? MODE_STYLE.taxi
                                    : null;
                            const StepIcon = stepStyle?.icon;
                            return (
                              <div
                                key={i}
                                className="flex items-start gap-1.5 text-[11px]"
                              >
                                <span
                                  className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full"
                                  style={{
                                    background: stepStyle?.color
                                      ? `${stepStyle.color}20`
                                      : "transparent",
                                  }}
                                >
                                  {StepIcon ? (
                                    <StepIcon
                                      className="size-2.5"
                                      style={{ color: stepStyle.color }}
                                    />
                                  ) : (
                                    <span className="size-1 rounded-full bg-primary/60" />
                                  )}
                                </span>
                                <span className="text-muted-foreground">
                                  {step}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </Card>
                    {idx < lastIdx && (
                      <div
                        className="ml-3 h-3 w-0.5"
                        style={{
                          background: `repeating-linear-gradient(to bottom, ${style.color}, ${style.color} 3px, transparent 3px, transparent 6px)`,
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
