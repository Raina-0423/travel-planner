"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MapPin, Search } from "lucide-react";
import type { AmapPoi } from "@/lib/amap";
import { cn } from "@/lib/utils";

type Props = {
  city?: string;
  onSelect: (poi: AmapPoi) => void;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
};

export function PoiSearch({
  city,
  onSelect,
  placeholder = "搜索景点 / 地址",
  autoFocus,
  className,
}: Props) {
  const [keywords, setKeywords] = useState("");
  const [pois, setPois] = useState<AmapPoi[]>([]);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!keywords.trim()) {
      setPois([]);
      return;
    }
    const t = setTimeout(() => {
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      setLoading(true);
      const url = new URL("/api/amap/poi", window.location.origin);
      url.searchParams.set("keywords", keywords.trim());
      if (city) url.searchParams.set("city", city);
      fetch(url.toString(), { signal: ac.signal })
        .then((r) => r.json())
        .then((d) => setPois(d.pois ?? []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(t);
  }, [keywords, city]);

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          className="h-11 w-full rounded-xl border border-input bg-background pl-9 pr-9 text-sm outline-none ring-offset-background focus:ring-2 focus:ring-ring"
          placeholder={placeholder}
          value={keywords}
          autoFocus={autoFocus}
          onChange={(e) => setKeywords(e.target.value)}
        />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
      </div>
      {pois.length > 0 && (
        <div className="max-h-72 overflow-y-auto rounded-xl border bg-card">
          {pois.map((p) => (
            <button
              key={p.id}
              onClick={() => onSelect(p)}
              className="flex w-full items-start gap-3 border-b border-border/60 px-3 py-3 text-left last:border-b-0 hover:bg-accent/50"
            >
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              <div className="flex-1 min-w-0">
                <div className="truncate text-sm font-medium">{p.name}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {p.pname ?? ""}
                  {p.cityname ?? ""} · {p.address || p.adname}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
