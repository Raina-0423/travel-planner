"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Map, Trash2 } from "lucide-react";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AmapView } from "@/components/map/AmapView";
import { DaySection } from "@/components/itinerary/DaySection";
import {
  SkeletonSpotCard,
  TravelLoader,
} from "@/components/ui/LoadingAnimation";
import { useItineraryStore } from "@/lib/store";
import { DURATION_LABEL, PREFERENCE_EMOJI, PREFERENCE_LABEL } from "@/lib/types";
import { getCityTheme } from "@/lib/city-theme";
import { cn } from "@/lib/utils";

export default function PlanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const itinerary = useItineraryStore((s) => s.itineraries[id]);
  const hydrated = useItineraryStore((s) => s.hydrated);
  const removeItinerary = useItineraryStore((s) => s.removeItinerary);

  const [activeDay, setActiveDay] = useState(0);
  const [showMap, setShowMap] = useState(true);

  useEffect(() => {
    if (hydrated && !itinerary) router.replace("/itineraries");
  }, [hydrated, itinerary, router]);

  if (!hydrated || !itinerary) {
    return (
      <Page>
        <PageHeader title="加载中…" back="/" />
        <div className="flex flex-col gap-3 px-4">
          <TravelLoader text="正在打开你的行程…" />
          <SkeletonSpotCard />
          <SkeletonSpotCard />
        </div>
      </Page>
    );
  }

  const day = itinerary.days[activeDay];
  const theme = getCityTheme(itinerary.city);

  return (
    <Page>
      <PageHeader
        title={itinerary.title}
        subtitle={`${itinerary.city} · ${DURATION_LABEL[itinerary.durationType]}`}
        back="/"
        right={
          <button
            onClick={() => {
              if (confirm("确定删除此行程？")) {
                removeItinerary(itinerary.id);
                router.replace("/itineraries");
              }
            }}
            className="flex size-9 items-center justify-center rounded-full hover:bg-accent"
          >
            <Trash2 className="size-5 text-muted-foreground" />
          </button>
        }
      />

      <div className="flex flex-col gap-4 px-4">
        {itinerary.summary && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card
              className={cn(
                "relative overflow-hidden bg-gradient-to-br p-3 text-xs text-white",
                theme.gradient,
              )}
            >
              <motion.span
                className="absolute -right-2 -top-2 text-4xl opacity-30"
                animate={{ rotate: [0, 10, 0] }}
                transition={{ duration: 6, repeat: Infinity }}
              >
                {theme.emoji}
              </motion.span>
              <p className="relative">✨ {itinerary.summary}</p>
            </Card>
          </motion.div>
        )}

        {itinerary.preferences.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {itinerary.preferences.map((p) => (
              <span
                key={p}
                className="inline-flex items-center gap-0.5 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground"
              >
                <span>{PREFERENCE_EMOJI[p]}</span>
                {PREFERENCE_LABEL[p]}
              </span>
            ))}
          </div>
        )}

        {/* Day Tabs */}
        <div className="-mx-4 overflow-x-auto px-4 scrollbar-hidden">
          <div className="flex gap-2">
            {itinerary.days.map((_, i) => (
              <motion.button
                key={i}
                whileTap={{ scale: 0.95 }}
                onClick={() => setActiveDay(i)}
                className={cn(
                  "h-9 shrink-0 rounded-full px-4 text-xs font-medium transition-colors",
                  activeDay === i
                    ? "text-white shadow"
                    : "bg-muted text-muted-foreground",
                )}
                style={
                  activeDay === i ? { background: theme.primary } : undefined
                }
              >
                第 {i + 1} 天 · {day.title ?? ""}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Map */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              <Map className="mr-1 inline-block size-3.5" />
              地图预览
            </span>
            <button
              onClick={() => setShowMap((v) => !v)}
              className="text-[11px] text-primary"
            >
              {showMap ? "收起" : "展开"}
            </button>
          </div>
          {showMap && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              transition={{ duration: 0.25 }}
            >
              <AmapView
                spots={day.spots}
                height={240}
                themeColor={theme.primary}
              />
            </motion.div>
          )}
        </div>

        <DaySection
          itinerary={itinerary}
          dayIndex={activeDay}
          day={day}
          themeColor={theme.primary}
        />

        <Button
          variant="secondary"
          onClick={() => {
            const url = new URL("/connect", window.location.origin);
            url.searchParams.set("from", itinerary.id);
            url.searchParams.set("day", String(activeDay));
            router.push(url.pathname + url.search);
          }}
        >
          为本日景点规划最优交通
        </Button>
      </div>
    </Page>
  );
}
