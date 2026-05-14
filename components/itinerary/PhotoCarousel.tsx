"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

type Props = {
  photos: string[];
  alt: string;
  height?: number;
  autoplay?: boolean;
  intervalMs?: number;
  className?: string;
  overlay?: React.ReactNode;
};

export function PhotoCarousel({
  photos,
  alt,
  height = 200,
  autoplay = true,
  intervalMs = 3500,
  className,
  overlay,
}: Props) {
  const list = useMemo(() => photos.filter(Boolean), [photos]);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [errored, setErrored] = useState<Set<number>>(new Set());
  const touchStart = useRef<number | null>(null);

  const visible = list.filter((_, i) => !errored.has(i));

  useEffect(() => {
    if (!autoplay || paused || visible.length < 2) return;
    const t = setInterval(() => {
      setIdx((i) => (i + 1) % visible.length);
    }, intervalMs);
    return () => clearInterval(t);
  }, [autoplay, paused, intervalMs, visible.length]);

  // 任一图片加载失败时，从可视列表里剔除；如果当前 idx 越界则回到 0
  useEffect(() => {
    if (idx >= visible.length) setIdx(0);
  }, [idx, visible.length]);

  const handleStart = (x: number) => {
    touchStart.current = x;
    setPaused(true);
  };
  const handleEnd = (x: number) => {
    if (touchStart.current == null) return;
    const dx = x - touchStart.current;
    if (Math.abs(dx) > 40) {
      setIdx((i) =>
        dx > 0
          ? (i - 1 + visible.length) % visible.length
          : (i + 1) % visible.length,
      );
    }
    touchStart.current = null;
    setTimeout(() => setPaused(false), 1500);
  };

  if (!visible.length) {
    return (
      <div
        className={cn(
          "relative flex items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-primary/15 via-accent/40 to-fuchsia-200/30 text-foreground/50",
          className,
        )}
        style={{ height }}
      >
        <motion.div
          aria-hidden
          className="absolute inset-0"
          animate={{
            background: [
              "radial-gradient(circle at 20% 30%, rgba(255,255,255,0.5), transparent 50%)",
              "radial-gradient(circle at 80% 60%, rgba(255,255,255,0.5), transparent 50%)",
              "radial-gradient(circle at 20% 70%, rgba(255,255,255,0.5), transparent 50%)",
            ],
          }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <div className="relative flex flex-col items-center gap-1.5">
          <ImageOff className="size-7 opacity-60" />
          <span className="text-[11px] font-medium">暂无景点示例图</span>
        </div>
        {overlay && (
          <div className="pointer-events-auto absolute inset-x-0 bottom-0 p-3">
            {overlay}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn("relative overflow-hidden rounded-2xl bg-muted", className)}
      style={{ height }}
      onTouchStart={(e) => handleStart(e.touches[0].clientX)}
      onTouchEnd={(e) => handleEnd(e.changedTouches[0].clientX)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="flex h-full transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${idx * 100}%)` }}
      >
        {visible.map((p, i) => {
          const originalIdx = list.indexOf(p);
          return (
            <img
              key={`${p}-${i}`}
              src={p}
              alt={`${alt}-${i}`}
              className="size-full shrink-0 object-cover"
              style={{ width: "100%" }}
              loading={i === 0 ? "eager" : "lazy"}
              draggable={false}
              referrerPolicy="no-referrer"
              onError={() => {
                setErrored((cur) => {
                  const next = new Set(cur);
                  next.add(originalIdx === -1 ? i : originalIdx);
                  return next;
                });
              }}
            />
          );
        })}
      </div>

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

      {overlay && (
        <div className="pointer-events-auto absolute inset-x-0 bottom-0 p-3">
          {overlay}
        </div>
      )}

      {visible.length > 1 && (
        <>
          <button
            onClick={() =>
              setIdx((i) => (i - 1 + visible.length) % visible.length)
            }
            className="absolute left-1.5 top-1/2 hidden size-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur md:flex"
            aria-label="prev"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            onClick={() => setIdx((i) => (i + 1) % visible.length)}
            className="absolute right-1.5 top-1/2 hidden size-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur md:flex"
            aria-label="next"
          >
            <ChevronRight className="size-4" />
          </button>

          <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-1">
            {visible.map((_, i) => (
              <button
                key={i}
                onClick={() => setIdx(i)}
                className={cn(
                  "h-1.5 rounded-full bg-white/60 transition-all",
                  idx === i ? "w-5 bg-white" : "w-1.5",
                )}
              />
            ))}
          </div>

          <div className="absolute right-2 top-2 z-10 rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
            {idx + 1}/{visible.length}
          </div>
        </>
      )}
    </div>
  );
}
