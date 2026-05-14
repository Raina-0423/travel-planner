"use client";

import { useState } from "react";
import { PawPrint, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  value?: "yes" | "no" | "conditional" | "unknown";
  note?: string;
  className?: string;
};

const CONFIG = {
  yes: { label: "可带宠物", color: "bg-emerald-50 text-emerald-700" },
  conditional: { label: "限制入园", color: "bg-amber-50 text-amber-700" },
  no: { label: "禁止宠物", color: "bg-rose-50 text-rose-700" },
  unknown: { label: "宠物未知", color: "bg-muted text-muted-foreground" },
} as const;

export function PetBadge({ value, note, className }: Props) {
  const [open, setOpen] = useState(false);
  if (!value) return null;
  const cfg = CONFIG[value];

  return (
    <>
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (note) setOpen(true);
        }}
        className={cn(
          "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px]",
          cfg.color,
          className,
        )}
      >
        <PawPrint className="size-2.5" />
        {cfg.label}
      </button>
      {open && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto w-full max-w-phone rounded-t-2xl bg-background p-4 pb-8"
            style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 24px)" }}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                <PawPrint className="size-4 text-primary" />
                宠物政策
              </h3>
              <button onClick={() => setOpen(false)}>
                <X className="size-4 text-muted-foreground" />
              </button>
            </div>
            <span
              className={cn(
                "inline-flex rounded-full px-2 py-1 text-xs font-medium",
                cfg.color,
              )}
            >
              {cfg.label}
            </span>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {note}
            </p>
            <p className="mt-3 text-[10px] text-muted-foreground/70">
              · 信息由 AI 基于公开资料生成，出行前请通过景区官方渠道核实
            </p>
          </div>
        </div>
      )}
    </>
  );
}
