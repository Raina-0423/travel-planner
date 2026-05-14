"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CityAutoComplete } from "@/components/map/CityAutoComplete";
import {
  FullPageLoader,
  LoadingDots,
} from "@/components/ui/LoadingAnimation";
import { useItineraryStore } from "@/lib/store";
import {
  DURATION_LABEL,
  DurationType,
  Itinerary,
  PREFERENCE_EMOJI,
  PREFERENCE_LABEL,
  PreferenceTag,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { getCityTheme } from "@/lib/city-theme";

const DURATIONS: DurationType[] = ["half-day", "1d", "2d", "3d", "4d", "5d"];
const PREFS: PreferenceTag[] = [
  "nature",
  "culture",
  "food",
  "family",
  "pet",
  "niche",
  "shopping",
  "nightlife",
];

export default function HomePage() {
  const router = useRouter();
  const upsertItinerary = useItineraryStore((s) => s.upsertItinerary);

  const [city, setCity] = useState("");
  const [duration, setDuration] = useState<DurationType>("1d");
  const [prefs, setPrefs] = useState<PreferenceTag[]>(["culture", "food"]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const theme = getCityTheme(city);

  const togglePref = (p: PreferenceTag) =>
    setPrefs((cur) =>
      cur.includes(p) ? cur.filter((c) => c !== p) : [...cur, p],
    );

  const handleGenerate = async () => {
    if (!city.trim()) {
      setError("请先选择城市");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city: city.trim(),
          durationType: duration,
          preferences: prefs,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "生成失败");
      const itinerary = data.itinerary as Itinerary;
      upsertItinerary(itinerary);
      router.push(`/plan/${itinerary.id}`);
    } catch (e: any) {
      setError(e.message ?? "生成失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page>
      <PageHeader title="行迹" subtitle="国内旅游 · 智能规划" />
      <div className="flex flex-col gap-5 px-4 pt-2">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Card
            className={cn(
              "relative overflow-hidden bg-gradient-to-br p-5 text-white transition-all duration-500",
              theme.gradient,
            )}
          >
            <motion.div
              className="absolute -right-6 -top-6 text-7xl opacity-20"
              animate={{ rotate: [0, 12, -8, 0] }}
              transition={{
                duration: 8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              {theme.emoji}
            </motion.div>
            <div className="relative flex items-center gap-2">
              <Sparkles className="size-5" />
              <span className="text-sm/none opacity-90">AI 行程助手</span>
            </div>
            <h2 className="relative mt-3 text-xl font-semibold">
              {city ? `${theme.emoji} ${theme.name === "default" ? city : theme.name}之旅` : "告诉我你想去哪"}
              <br />
              {city ? "AI 为你安排每一天" : "我来安排好每一天"}
            </h2>
            <p className="relative mt-2 text-xs text-white/80">
              基于高德地图与 DeepSeek，按地理位置就近聚合每日行程
            </p>
          </Card>
        </motion.div>

        <section className="flex flex-col gap-2">
          <label className="text-sm font-medium">想去哪个城市？</label>
          <CityAutoComplete value={city} onChange={setCity} />
        </section>

        <section className="flex flex-col gap-2">
          <label className="text-sm font-medium">玩多久？</label>
          <div className="grid grid-cols-3 gap-2">
            {DURATIONS.map((d) => (
              <button
                key={d}
                onClick={() => setDuration(d)}
                className={cn(
                  "h-11 rounded-xl border text-sm transition-all active:scale-[0.98]",
                  duration === d
                    ? "border-primary bg-accent font-semibold text-primary"
                    : "border-input bg-background text-foreground",
                )}
              >
                {DURATION_LABEL[d]}
              </button>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <label className="text-sm font-medium">偏好标签（可多选）</label>
          <div className="flex flex-wrap gap-2">
            {PREFS.map((p) => {
              const active = prefs.includes(p);
              return (
                <motion.button
                  key={p}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => togglePref(p)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-background",
                  )}
                >
                  <span>{PREFERENCE_EMOJI[p]}</span>
                  {PREFERENCE_LABEL[p]}
                </motion.button>
              );
            })}
          </div>
        </section>

        {error && (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}

        <motion.div whileTap={{ scale: 0.97 }} className="mt-2">
          <Button
            size="lg"
            disabled={loading}
            onClick={handleGenerate}
            className="w-full"
          >
            {loading ? (
              <>
                <LoadingDots size={5} />
                AI 正在排行程…
              </>
            ) : (
              <>
                <Sparkles className="size-4" />
                生成我的行程
              </>
            )}
          </Button>
        </motion.div>

        <p className="pt-2 text-center text-[11px] text-muted-foreground">
          已有行程？
          <button
            onClick={() => router.push("/itineraries")}
            className="ml-1 text-primary underline-offset-2 hover:underline"
          >
            查看我的行程
          </button>
        </p>
      </div>

      <AnimatePresence>
        {loading && (
          <FullPageLoader
            text={`${theme.emoji} 正在为你定制${city || "本地"}行程`}
            emoji={theme.emoji}
          />
        )}
      </AnimatePresence>
    </Page>
  );
}
