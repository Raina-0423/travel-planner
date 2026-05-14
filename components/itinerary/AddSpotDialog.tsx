"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PoiSearch } from "@/components/map/PoiSearch";
import type { AmapPoi } from "@/lib/amap";
import type { Spot } from "@/lib/types";
import { newId } from "@/lib/store";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  city: string;
  onAdd: (spot: Spot) => void;
};

export function AddSpotDialog({ open, onOpenChange, city, onAdd }: Props) {
  const [error, setError] = useState<string | null>(null);

  const handleSelect = (poi: AmapPoi) => {
    if (!poi.location) {
      setError("该地点暂无坐标信息");
      return;
    }
    const [lng, lat] = poi.location.split(",").map(Number);
    const spot: Spot = {
      id: newId(),
      name: poi.name,
      address:
        poi.address ||
        `${poi.pname ?? ""}${poi.cityname ?? ""}${poi.adname ?? ""}`,
      location: { lng, lat },
      amapId: poi.id,
      visitDuration: 90,
      photoTips: [],
      visitTips: [],
      photos: (poi.photos ?? []).map((p) => p.url).slice(0, 3),
      category: poi.type?.split(";")?.[0],
    };
    onAdd(spot);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>添加景点</DialogTitle>
        </DialogHeader>
        <PoiSearch city={city} onSelect={handleSelect} autoFocus />
        {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
