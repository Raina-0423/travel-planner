"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * 一组围绕产品调性的可爱 loading 组件，给等待 AI / 路径规划的时段
 * 添加视觉缓冲，避免空白的「按钮 spinner」体验。
 */

type DotsProps = {
  size?: number;
  className?: string;
  color?: string;
};

/** 三个跳动的小点，可塞在按钮里替代 Loader2 */
export function LoadingDots({ size = 6, className, color }: DotsProps) {
  return (
    <span
      className={cn("inline-flex items-center gap-1", className)}
      aria-label="loading"
    >
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="block rounded-full"
          style={{
            width: size,
            height: size,
            background: color ?? "currentColor",
          }}
          animate={{ y: [0, -size * 0.7, 0], opacity: [0.5, 1, 0.5] }}
          transition={{
            duration: 0.9,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.15,
          }}
        />
      ))}
    </span>
  );
}

/** 旅行主题的 hero loader：行李箱 + 飞机绕一圈，文字滚动 */
export function TravelLoader({
  text = "AI 正在为你排行程…",
  subText,
  className,
}: {
  text?: string;
  subText?: string;
  className?: string;
}) {
  const tips = subText
    ? [subText]
    : [
        "正在挑选小红书 2024 高分打卡机位…",
        "对照高德地图校准每个景点坐标…",
        "把同区域景点串成不绕路的动线…",
        "为每个景点搭配出片的穿搭与时段…",
      ];
  return (
    <div
      className={cn(
        "relative flex flex-col items-center gap-3 rounded-2xl bg-gradient-to-br from-primary/10 via-background to-accent/30 p-5",
        className,
      )}
    >
      <div className="relative size-24">
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-dashed border-primary/40"
          animate={{ rotate: 360 }}
          transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute left-1/2 top-1/2 text-3xl"
          style={{ transformOrigin: "0 0" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        >
          <span
            style={{
              display: "inline-block",
              transform: "translate(-50%, -50%) translateY(-40px)",
            }}
          >
            ✈️
          </span>
        </motion.div>
        <motion.div
          className="absolute inset-0 flex items-center justify-center text-3xl"
          animate={{ rotate: [0, -6, 6, 0], y: [0, -2, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        >
          🧳
        </motion.div>
      </div>
      <motion.p
        className="text-sm font-semibold"
        animate={{ opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 1.6, repeat: Infinity }}
      >
        {text}
      </motion.p>
      <RotatingTips tips={tips} />
    </div>
  );
}

function RotatingTips({ tips }: { tips: string[] }) {
  return (
    <div className="relative h-4 w-full overflow-hidden text-center">
      {tips.map((t, i) => (
        <motion.p
          key={`${t}-${i}`}
          className="absolute inset-x-0 text-[11px] text-muted-foreground"
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: [16, 0, 0, -16], opacity: [0, 1, 1, 0] }}
          transition={{
            duration: tips.length * 2.4,
            times: [0, 0.05, 0.95 / tips.length, 1 / tips.length],
            repeat: Infinity,
            delay: i * (tips.length === 1 ? 0 : 2.4),
            ease: "easeInOut",
          }}
        >
          {t}
        </motion.p>
      ))}
    </div>
  );
}

/** 卡片骨架屏，用于 Day Tab 切换 / 等待数据时占位 */
export function SkeletonSpotCard() {
  return (
    <div className="overflow-hidden rounded-2xl bg-card">
      <div className="h-40 animate-pulse bg-gradient-to-r from-muted via-muted/60 to-muted" />
      <div className="space-y-2 p-3">
        <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-muted/70" />
        <div className="flex gap-2 pt-1">
          <div className="h-5 w-14 animate-pulse rounded-full bg-muted/70" />
          <div className="h-5 w-14 animate-pulse rounded-full bg-muted/70" />
        </div>
      </div>
    </div>
  );
}

/** 整页 overlay：在 AI 生成主行程时半透明覆盖，更有沉浸感 */
export function FullPageLoader({
  text,
  emoji = "✈️",
}: {
  text: string;
  emoji?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-sm"
    >
      <div className="mx-4 flex w-full max-w-xs flex-col items-center gap-4 rounded-3xl bg-card p-6 shadow-xl">
        <div className="relative flex size-28 items-center justify-center">
          <motion.span
            className="absolute text-5xl"
            animate={{
              y: [0, -8, 0],
              rotate: [-4, 6, -4],
            }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          >
            {emoji}
          </motion.span>
          <motion.svg
            className="absolute inset-0"
            viewBox="0 0 100 100"
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          >
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="2"
              strokeDasharray="4 8"
              strokeLinecap="round"
              opacity="0.45"
            />
          </motion.svg>
        </div>
        <p className="text-sm font-semibold">{text}</p>
        <RotatingTips
          tips={[
            "DeepSeek 正在融合本地经验…",
            "比对小红书 2024 出片机位…",
            "确认每个景点的宠物政策…",
            "用高德地图校准每个景点坐标…",
          ]}
        />
        <LoadingDots size={6} className="text-primary" />
      </div>
    </motion.div>
  );
}
