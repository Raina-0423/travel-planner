"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2, MapPin } from "lucide-react";
import { loadAMap } from "@/lib/amap-loader";

type CitySuggestion = {
  name: string;
  district?: string;
  adcode?: string;
};

type Props = {
  value: string;
  onChange: (v: string) => void;
  onSelect?: (city: CitySuggestion) => void;
  placeholder?: string;
};

/**
 * 把用户输入归一化成「最常用的城市名」。
 *
 * - "石家庄"   → "石家庄市"
 * - "石家庄市" → "石家庄市"
 * - "北京"     → "北京"（直辖市，不强行加"市"）
 * - 直辖市识别后保留原样
 *
 * 用 AMap 返回的 district / adcode 信息能帮我们判断到底是哪个城市。
 */
const MUNICIPALITIES = ["北京", "上海", "天津", "重庆"];

export function normalizeCityName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return trimmed;
  if (MUNICIPALITIES.some((m) => trimmed === m || trimmed === `${m}市`)) {
    return trimmed.replace(/市$/, "");
  }
  // 已经带"市/省/区"后缀的：保留
  if (/[市省自治区自治州盟]$/.test(trimmed)) return trimmed;
  // 末尾是省/直辖市名，但用户没加"市"——大多数情况是地级市，自动补"市"
  return `${trimmed}市`;
}

export function CityAutoComplete({
  value,
  onChange,
  onSelect,
  placeholder = "城市，如：杭州 / 北京 / 石家庄",
}: Props) {
  const autoRef = useRef<any>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [list, setList] = useState<CitySuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    loadAMap(["AMap.AutoComplete"])
      .then((AMap) => {
        autoRef.current = new AMap.AutoComplete({
          type: "190100|190101|190102|190103|190104|190105|190106|190107",
          citylimit: false,
        });
        setReady(true);
      })
      .catch(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready || !autoRef.current) return;
    if (!value.trim()) {
      setList([]);
      return;
    }
    setLoading(true);
    autoRef.current.search(value.trim(), (status: string, result: any) => {
      setLoading(false);
      if (status === "complete" && result?.tips) {
        const tips: CitySuggestion[] = (result.tips ?? [])
          .filter((t: any) => t.name)
          .slice(0, 8)
          .map((t: any) => ({
            name: t.name,
            district: t.district,
            adcode: t.adcode,
          }));
        setList(tips);
      } else {
        setList([]);
      }
    });
  }, [value, ready]);

  /**
   * 点击搜索框外的任意位置都收起下拉框；这样下面的「玩多久 / 偏好标签」
   * 不会因为下拉框遮挡而无法点击。
   */
  useEffect(() => {
    if (!open) return;
    const onDocPointer = (e: MouseEvent | TouchEvent) => {
      const wrap = wrapRef.current;
      if (!wrap) return;
      const target = e.target as Node | null;
      if (target && !wrap.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocPointer);
    document.addEventListener("touchstart", onDocPointer, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onDocPointer);
      document.removeEventListener("touchstart", onDocPointer);
    };
  }, [open]);

  const handleSelect = (c: CitySuggestion) => {
    const normalized = c.name; // 高德返回的本来就是规范的城市名
    onChange(normalized);
    setOpen(false);
    setList([]);
    onSelect?.({ ...c, name: normalized });
  };

  const hasInput = !!value.trim();
  const showDropdown = open && hasInput;
  const showNoResults =
    showDropdown && !loading && list.length === 0 && touched;

  /**
   * 用户按回车 / 失焦时：如果有建议，自动接受第一条；没有的话，尝试 normalize 后接受。
   * 这样 "石家庄" 按回车也能落到 "石家庄市"。
   */
  const acceptBest = () => {
    if (list.length > 0) {
      handleSelect(list[0]);
      return;
    }
    if (!hasInput) return;
    const normalized = normalizeCityName(value);
    onChange(normalized);
    setOpen(false);
    onSelect?.({ name: normalized });
  };

  return (
    <div ref={wrapRef} className="relative">
      <input
        className="h-12 w-full rounded-xl border border-input bg-background px-4 text-base outline-none focus:ring-2 focus:ring-ring"
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setTouched(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            acceptBest();
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {loading && (
        <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
      )}

      {showDropdown && list.length > 0 && (
        <div className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border bg-card shadow-lg">
          {list.map((c, i) => (
            <button
              key={`${c.name}-${i}`}
              type="button"
              className="flex w-full items-center gap-2 border-b border-border/60 px-3 py-3 text-left last:border-b-0 hover:bg-accent/50"
              onClick={() => handleSelect(c)}
            >
              <MapPin className="size-4 shrink-0 text-primary" />
              <span className="text-sm">{c.name}</span>
              {c.district && (
                <span className="truncate text-xs text-muted-foreground">
                  {c.district}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {showNoResults && (
        <div className="absolute z-30 mt-1 w-full rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 shadow-lg">
          <div className="mb-1 flex items-center gap-1.5 font-medium">
            <AlertCircle className="size-3.5" />
            没找到匹配的城市
          </div>
          <p className="leading-relaxed">
            试试只输入城市名（如「杭州」「成都」），或检查一下拼写。
            <button
              type="button"
              onClick={() => {
                onChange("");
                setTouched(false);
              }}
              className="ml-1 font-medium text-amber-900 underline-offset-2 hover:underline"
            >
              清空重新输入
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
