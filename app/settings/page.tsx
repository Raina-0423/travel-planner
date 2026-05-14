"use client";

import Link from "next/link";
import {
  Database,
  ExternalLink,
  Github,
  Info,
  MapPin,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useItineraryStore } from "@/lib/store";

const PLUGINS = [
  {
    name: "高德开放平台 - Web 服务",
    desc: "POI 搜索、地理编码、路径规划（驾车/公交/步行）",
    url: "https://lbs.amap.com/api/webservice/summary",
    env: ["AMAP_WEB_KEY"],
  },
  {
    name: "高德开放平台 - JS API 2.0",
    desc: "地图渲染、AutoComplete、客户端 PlaceSearch",
    url: "https://lbs.amap.com/api/javascript-api-v2/summary",
    env: ["NEXT_PUBLIC_AMAP_JS_KEY", "NEXT_PUBLIC_AMAP_JS_SECURITY"],
  },
  {
    name: "DeepSeek 大模型",
    desc: "deepseek-chat，JSON Mode 结构化输出",
    url: "https://platform.deepseek.com/",
    env: ["DEEPSEEK_API_KEY"],
  },
  {
    name: "localforage（IndexedDB）",
    desc: "本地存储所有行程数据，无需登录",
    url: "https://localforage.github.io/localForage/",
    env: [],
  },
];

export default function SettingsPage() {
  const itineraries = useItineraryStore((s) => s.itineraries);
  const removeItinerary = useItineraryStore((s) => s.removeItinerary);
  const count = Object.keys(itineraries).length;

  return (
    <Page>
      <PageHeader title="设置" />
      <div className="flex flex-col gap-4 px-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Info className="size-4 text-primary" />
            关于「行迹」
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            国内旅游智能规划助手。基于高德地图的 POI 与路径规划能力，结合
            DeepSeek 大模型生成结构化行程，所有数据存储在你的手机本地浏览器，
            无需登录、无需上传任何信息。
          </p>
        </Card>

        <section>
          <h3 className="mb-2 px-1 text-xs font-semibold text-muted-foreground">
            数据
          </h3>
          <Card className="divide-y">
            <div className="flex items-center justify-between p-3">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-lg bg-accent">
                  <Database className="size-4 text-primary" />
                </div>
                <div>
                  <div className="text-sm font-medium">本地行程</div>
                  <div className="text-xs text-muted-foreground">
                    {count} 条行程，已保存到 IndexedDB
                  </div>
                </div>
              </div>
              {count > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (confirm("清空所有本地行程？此操作不可恢复")) {
                      Object.keys(itineraries).forEach((id) =>
                        removeItinerary(id),
                      );
                    }
                  }}
                >
                  <Trash2 className="size-3.5" />
                  清空
                </Button>
              )}
            </div>
          </Card>
        </section>

        <section>
          <h3 className="mb-2 px-1 text-xs font-semibold text-muted-foreground">
            依赖的插件 / 服务
          </h3>
          <Card className="divide-y">
            {PLUGINS.map((p) => (
              <a
                key={p.name}
                href={p.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-3 p-3 hover:bg-accent/30"
              >
                <div className="flex size-9 items-center justify-center rounded-lg bg-accent">
                  {p.name.includes("DeepSeek") ? (
                    <Sparkles className="size-4 text-primary" />
                  ) : (
                    <MapPin className="size-4 text-primary" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-sm font-medium">
                    {p.name}
                    <ExternalLink className="size-3 text-muted-foreground" />
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    {p.desc}
                  </div>
                  {p.env.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {p.env.map((e) => (
                        <code
                          key={e}
                          className="rounded bg-muted px-1.5 py-0.5 text-[10px]"
                        >
                          {e}
                        </code>
                      ))}
                    </div>
                  )}
                </div>
              </a>
            ))}
          </Card>
        </section>

        <p className="pb-2 text-center text-[10px] text-muted-foreground">
          v0.1.0 · Made with Next.js 14
        </p>
      </div>
    </Page>
  );
}
