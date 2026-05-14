"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  GripVertical,
  ImageIcon,
  Navigation2,
  Pencil,
  Shirt,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react";
import { motion } from "framer-motion";
import { PhotoCarousel } from "./PhotoCarousel";
import { PetBadge } from "./PetBadge";
import { buildNavigationUrl, openAmapUrl } from "@/lib/amap-uri";
import type { Spot } from "@/lib/types";
import { cn, formatDuration } from "@/lib/utils";

const INSTAGRAMMABLE_CONFIG = {
  viral: {
    label: "🔥 现象级出片",
    bg: "bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-sm",
  },
  high: {
    label: "📸 出片地",
    bg: "bg-rose-50 text-rose-700",
  },
  normal: null,
} as const;

type Props = {
  spot: Spot;
  index: number;
  onDelete: () => void;
  onEdit: () => void;
  themeColor?: string;
};

export function SpotCard({ spot, index, onDelete, onEdit, themeColor }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: spot.id });

  const [swipeX, setSwipeX] = useState(0);
  const [startX, setStartX] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : "auto",
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setStartX(e.touches[0].clientX);
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    if (startX == null) return;
    const dx = e.touches[0].clientX - startX;
    if (dx < 0) setSwipeX(Math.max(dx, -90));
  };
  const handleTouchEnd = () => {
    if (swipeX < -50) setSwipeX(-80);
    else setSwipeX(0);
    setStartX(null);
  };

  const photos = (spot.photos ?? []).filter(Boolean);
  const richTips = spot.photoTipsRich ?? [];
  const flatTips = spot.photoTips ?? [];
  const tipsToShow = expanded ? richTips : richTips.slice(0, 2);
  const flatTipsToShow = expanded ? flatTips : flatTips.slice(0, 2);
  const hasRich = richTips.length > 0;
  const photoCount = Math.max(richTips.length, flatTips.length);
  const visitTipsToShow = expanded ? spot.visitTips : spot.visitTips.slice(0, 1);

  const instaCfg =
    spot.instagrammable && spot.instagrammable !== "normal"
      ? INSTAGRAMMABLE_CONFIG[spot.instagrammable]
      : null;
  const vibeTags = (spot.vibeTags ?? []).slice(0, 3);

  /**
   * 安全获取每个 tip 对应的占位图。
   * 修复 bug：之前直接用 photos[i % photos.length]，photos 为空时会 NaN 取索引导致前端
   * 各打卡点共用同一张图甚至显示破损图标。改为返回 string | null，前端按需走占位 UI。
   */
  const getTipPhoto = (i: number): string | null => {
    if (!photos.length) return null;
    return photos[i % photos.length] ?? null;
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
      className={cn(
        "relative overflow-hidden rounded-2xl",
        isDragging && "opacity-80 shadow-lg",
      )}
    >
      <div className="absolute inset-y-0 right-0 flex items-center bg-destructive px-4">
        <button
          onClick={onDelete}
          className="flex flex-col items-center gap-1 text-xs text-destructive-foreground"
        >
          <Trash2 className="size-4" />
          删除
        </button>
      </div>

      <div
        className="relative flex flex-col bg-card transition-transform"
        style={{ transform: `translateX(${swipeX}px)` }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Hero carousel */}
        {photos.length > 0 ? (
          <PhotoCarousel
            photos={photos}
            alt={spot.name}
            height={180}
            autoplay
            intervalMs={4000}
            overlay={
              <div className="flex items-end justify-between gap-2">
                <div className="min-w-0 text-white">
                  <h3 className="truncate text-base font-bold drop-shadow">
                    {spot.name}
                  </h3>
                  <p className="truncate text-[11px] opacity-90 drop-shadow">
                    {spot.category ? `${spot.category} · ` : ""}
                    {spot.address}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const url = buildNavigationUrl(null, {
                        location: spot.location,
                        name: spot.name,
                      });
                      openAmapUrl(url);
                    }}
                    aria-label="高德地图导航至此"
                    className="flex size-8 items-center justify-center rounded-full bg-white/95 text-primary shadow active:scale-95"
                  >
                    <Navigation2 className="size-4" />
                  </button>
                  <button
                    onClick={onEdit}
                    aria-label="编辑景点"
                    className="flex size-8 items-center justify-center rounded-full bg-white/90 text-foreground shadow active:scale-95"
                  >
                    <Pencil className="size-4" />
                  </button>
                </div>
              </div>
            }
          />
        ) : (
          <div className="flex gap-3 p-3">
            <div className="flex flex-col items-center pt-1 text-muted-foreground">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {index + 1}
              </span>
              <GripVertical className="mt-2 size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-semibold">{spot.name}</h3>
              <p className="truncate text-[11px] text-muted-foreground">
                {spot.category ? `${spot.category} · ` : ""}
                {spot.address}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const url = buildNavigationUrl(null, {
                    location: spot.location,
                    name: spot.name,
                  });
                  openAmapUrl(url);
                }}
                aria-label="高德地图导航至此"
                className="flex size-8 items-center justify-center rounded-full text-primary hover:bg-accent active:scale-95"
              >
                <Navigation2 className="size-4" />
              </button>
              <button
                onClick={onEdit}
                aria-label="编辑景点"
                className="flex size-8 items-center justify-center rounded-full hover:bg-accent"
              >
                <Pencil className="size-4 text-muted-foreground" />
              </button>
            </div>
          </div>
        )}

        {/* Index pill + grip handle (always visible on top-left of hero) */}
        {photos.length > 0 && (
          <div className="absolute left-3 top-3 z-20 flex items-center gap-2">
            <span
              className="flex size-7 items-center justify-center rounded-full text-xs font-bold text-white shadow"
              style={{ background: themeColor ?? "hsl(var(--primary))" }}
            >
              {index + 1}
            </span>
            <span
              {...attributes}
              {...listeners}
              className="flex size-7 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur"
            >
              <GripVertical className="size-3.5" />
            </span>
          </div>
        )}

        <div className="space-y-1.5 px-3 pb-3 pt-2.5">
          {/* Row 1: 客观属性（时长/打卡点/宠物/出片地） */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" />
              {formatDuration(spot.visitDuration)}
            </span>
            {photoCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <Camera className="size-3" />
                {photoCount} 个打卡点
              </span>
            )}
            <PetBadge value={spot.petFriendly} note={spot.petNote} />
            {instaCfg && (
              <motion.span
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 280, damping: 18 }}
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                  instaCfg.bg,
                )}
              >
                {spot.instagrammable === "viral" && (
                  <Flame className="size-2.5" />
                )}
                {instaCfg.label}
              </motion.span>
            )}
          </div>

          {/* Row 2: 氛围短标签独立一行，避免与第一行混排造成空旷感 */}
          {vibeTags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {vibeTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-full bg-fuchsia-50 px-1.5 py-0.5 text-[10px] text-fuchsia-700"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* 打卡点结构化卡片：缩略图 + 位置 + 描述 + 穿搭/时段建议 */}
          {hasRich && (
            <div className="mt-3 space-y-2">
              {tipsToShow.map((t, i) => {
                const pic = getTipPhoto(i);
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    whileHover={{ x: 2 }}
                    className="flex items-stretch gap-2 overflow-hidden rounded-xl border border-border/60 bg-gradient-to-br from-accent/40 to-accent/10"
                  >
                    <TipThumb pic={pic} idx={i} spotName={spot.name} />
                    <div className="min-w-0 flex-1 p-2">
                      {t.spot && (
                        <p className="truncate text-[12px] font-semibold text-foreground">
                          {t.spot}
                        </p>
                      )}
                      {t.text && (
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                          {t.text}
                        </p>
                      )}
                      <div className="mt-1 flex flex-wrap gap-1">
                        {t.outfit && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] text-rose-700">
                            <Shirt className="size-2.5" />
                            {t.outfit}
                          </span>
                        )}
                        {t.timing && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] text-amber-700">
                            <Sun className="size-2.5" />
                            {t.timing}
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Fallback: simple flat tips when rich tips missing */}
          {!hasRich && flatTipsToShow.length > 0 && (
            <div className="mt-3 space-y-2">
              {flatTipsToShow.map((t, i) => {
                const pic = getTipPhoto(i);
                return (
                  <div
                    key={i}
                    className="flex items-start gap-2 rounded-lg bg-accent/50 p-2"
                  >
                    <TipThumb pic={pic} idx={i} spotName={spot.name} size="sm" />
                    <p className="flex-1 pt-0.5 text-[12px] leading-snug text-accent-foreground">
                      {t}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {visitTipsToShow.length > 0 && (
            <div className="mt-2 space-y-1">
              {visitTipsToShow.map((t, i) => (
                <p
                  key={i}
                  className="flex gap-1.5 text-[11px] text-muted-foreground"
                >
                  <Sparkles className="size-3 shrink-0 translate-y-0.5 text-primary" />
                  <span>{t}</span>
                </p>
              ))}
            </div>
          )}

          {(photoCount > 2 || spot.visitTips.length > 1) && (
            <button
              onClick={() => setExpanded((v) => !v)}
              className="mt-2 flex w-full items-center justify-center gap-1 rounded-md py-1 text-[11px] text-muted-foreground hover:bg-accent/30"
            >
              {expanded ? (
                <>
                  <ChevronUp className="size-3" />
                  收起
                </>
              ) : (
                <>
                  <ChevronDown className="size-3" />
                  展开全部 ({photoCount} 个打卡点 · {spot.visitTips.length}{" "}
                  条游览贴士)
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/**
 * 拍照打卡点的缩略图。
 * - 若有真实图片：自然展示；onError 回退到占位图（处理 amap 图片 410/403 的场景）
 * - 若没有图片：用渐变占位 + 相机图标，避免「破损图标」或「跨景点共用同张图」的视觉灾难
 *
 * 这是「拿不到示例图就用占位图」降级策略的核心实现。
 */
function TipThumb({
  pic,
  idx,
  spotName,
  size = "md",
}: {
  pic: string | null;
  idx: number;
  spotName: string;
  size?: "sm" | "md";
}) {
  const [errored, setErrored] = useState(false);
  const dim = size === "sm" ? "size-14" : "size-20";
  const showImg = pic && !errored;

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden",
        size === "sm" ? "rounded-md" : "",
        dim,
      )}
    >
      {showImg ? (
        <img
          src={pic!}
          alt={`${spotName} 打卡点 ${idx + 1}`}
          className="size-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setErrored(true)}
        />
      ) : (
        <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/20 via-fuchsia-200/40 to-amber-200/40">
          <div className="flex flex-col items-center gap-0.5 text-foreground/50">
            <ImageIcon className={size === "sm" ? "size-4" : "size-5"} />
            {size !== "sm" && (
              <span className="text-[9px] font-medium">暂无示例图</span>
            )}
          </div>
        </div>
      )}
      <span className="absolute left-1 top-1 rounded bg-black/60 px-1 text-[9px] font-bold text-white">
        📍 {idx + 1}
      </span>
    </div>
  );
}
