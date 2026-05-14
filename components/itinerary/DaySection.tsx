"use client";

import { useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { SpotCard } from "./SpotCard";
import { SpotEditDialog } from "./SpotEditDialog";
import { AddSpotDialog } from "./AddSpotDialog";
import { Button } from "@/components/ui/button";
import { useItineraryStore } from "@/lib/store";
import type { DaySchedule, Itinerary, Spot } from "@/lib/types";

type Props = {
  itinerary: Itinerary;
  dayIndex: number;
  day: DaySchedule;
  themeColor?: string;
};

/**
 * AI 经常返回带「第N天：」前缀的 title（如「第1天：人文与美食」），
 * 渲染时会和我们已有的「第 1 天」重复。这里清洗一下。
 */
function cleanDayTitle(raw?: string): string | undefined {
  if (!raw) return raw;
  return (
    raw
      .replace(/^第\s*[一二三四五六七八九十0-9]+\s*天\s*[:：、\-—]?\s*/, "")
      .trim() || undefined
  );
}

export function DaySection({ itinerary, dayIndex, day, themeColor }: Props) {
  const removeSpot = useItineraryStore((s) => s.removeSpot);
  const updateSpot = useItineraryStore((s) => s.updateSpot);
  const reorderSpots = useItineraryStore((s) => s.reorderSpots);
  const addSpot = useItineraryStore((s) => s.addSpot);

  const cleanedTitle = cleanDayTitle(day.title);

  const [editing, setEditing] = useState<Spot | null>(null);
  const [adding, setAdding] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = day.spots.findIndex((s) => s.id === active.id);
    const newIndex = day.spots.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    reorderSpots(itinerary.id, dayIndex, oldIndex, newIndex);
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold leading-snug">
            <span className="shrink-0">第 {dayIndex + 1} 天</span>
            {cleanedTitle && (
              <span className="text-muted-foreground">· {cleanedTitle}</span>
            )}
          </h2>
          {day.notes && (
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              {day.notes}
            </p>
          )}
        </div>
        <span className="mt-0.5 inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
          {day.spots.length} 个景点
        </span>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={day.spots.map((s) => s.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="flex flex-col gap-2">
            {day.spots.map((spot, idx) => (
              <SpotCard
                key={spot.id}
                spot={spot}
                index={idx}
                themeColor={themeColor}
                onDelete={() => removeSpot(itinerary.id, dayIndex, spot.id)}
                onEdit={() => setEditing(spot)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <Button
        variant="outline"
        onClick={() => setAdding(true)}
        className="border-dashed"
      >
        <Plus className="size-4" />
        添加景点到当天
      </Button>

      <SpotEditDialog
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
        spot={editing}
        onSave={(patch) =>
          editing && updateSpot(itinerary.id, dayIndex, editing.id, patch)
        }
        onDelete={() =>
          editing && removeSpot(itinerary.id, dayIndex, editing.id)
        }
      />
      <AddSpotDialog
        open={adding}
        onOpenChange={setAdding}
        city={itinerary.city}
        onAdd={(spot) => addSpot(itinerary.id, dayIndex, spot)}
      />
    </section>
  );
}
