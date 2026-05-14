"use client";

import Link from "next/link";
import { useMemo } from "react";
import { CalendarDays, ChevronRight, MapPin, Plus } from "lucide-react";
import { format } from "date-fns";
import { Page } from "@/components/layout/Page";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useItineraryStore } from "@/lib/store";
import { DURATION_LABEL } from "@/lib/types";

export default function ItinerariesPage() {
  const list = useItineraryStore((s) => s.itineraries);
  const hydrated = useItineraryStore((s) => s.hydrated);

  const items = useMemo(
    () =>
      Object.values(list).sort((a, b) => b.updatedAt - a.updatedAt),
    [list],
  );

  return (
    <Page>
      <PageHeader title="我的行程" />
      <div className="flex flex-col gap-3 px-4">
        {hydrated && items.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm text-muted-foreground">还没有任何行程</p>
            <Button asChild>
              <Link href="/">
                <Plus className="size-4" />
                创建第一个行程
              </Link>
            </Button>
          </Card>
        ) : (
          items.map((it) => {
            const spotCount = it.days.reduce(
              (n, d) => n + d.spots.length,
              0,
            );
            return (
              <Link
                key={it.id}
                href={`/plan/${it.id}`}
                className="block active:scale-[0.99]"
              >
                <Card className="flex items-center gap-3 p-3">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent">
                    <MapPin className="size-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold">
                      {it.title}
                    </h3>
                    <p className="truncate text-xs text-muted-foreground">
                      {it.city} · {DURATION_LABEL[it.durationType]} ·{" "}
                      {spotCount} 个景点
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                      <CalendarDays className="size-3" />
                      {format(it.updatedAt, "yyyy-MM-dd HH:mm")} 更新
                    </p>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </Card>
              </Link>
            );
          })
        )}
      </div>
    </Page>
  );
}
