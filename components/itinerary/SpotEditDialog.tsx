"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type { Spot } from "@/lib/types";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  spot: Spot | null;
  onSave: (patch: Partial<Spot>) => void;
  onDelete?: () => void;
};

export function SpotEditDialog({ open, onOpenChange, spot, onSave, onDelete }: Props) {
  const [duration, setDuration] = useState(90);
  const [notes, setNotes] = useState("");
  const [photoTips, setPhotoTips] = useState<string[]>([]);
  const [visitTips, setVisitTips] = useState<string[]>([]);
  const [newPhoto, setNewPhoto] = useState("");
  const [newVisit, setNewVisit] = useState("");

  useEffect(() => {
    if (spot) {
      setDuration(spot.visitDuration);
      setNotes(spot.notes ?? "");
      setPhotoTips(spot.photoTips ?? []);
      setVisitTips(spot.visitTips ?? []);
      setNewPhoto("");
      setNewVisit("");
    }
  }, [spot]);

  if (!spot) return null;

  const submit = () => {
    onSave({
      visitDuration: duration,
      notes,
      photoTips,
      visitTips,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{spot.name}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">
              停留时间（分钟）
            </label>
            <Input
              type="number"
              min={10}
              max={600}
              step={10}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value) || 0)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-muted-foreground">
              拍照打卡点
            </label>
            <div className="flex flex-col gap-1.5">
              {photoTips.map((t, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-lg bg-accent/40 px-2 py-1.5 text-xs"
                >
                  <span className="flex-1">{t}</span>
                  <button
                    onClick={() =>
                      setPhotoTips((cur) => cur.filter((_, idx) => idx !== i))
                    }
                  >
                    <X className="size-3.5 text-muted-foreground" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <Input
                  placeholder="添加打卡点描述"
                  value={newPhoto}
                  onChange={(e) => setNewPhoto(e.target.value)}
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    if (newPhoto.trim()) {
                      setPhotoTips((cur) => [...cur, newPhoto.trim()]);
                      setNewPhoto("");
                    }
                  }}
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-muted-foreground">
              游览方式
            </label>
            <div className="flex flex-col gap-1.5">
              {visitTips.map((t, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-lg bg-muted px-2 py-1.5 text-xs"
                >
                  <span className="flex-1">{t}</span>
                  <button
                    onClick={() =>
                      setVisitTips((cur) => cur.filter((_, idx) => idx !== i))
                    }
                  >
                    <X className="size-3.5 text-muted-foreground" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <Input
                  placeholder="添加游览/餐饮建议"
                  value={newVisit}
                  onChange={(e) => setNewVisit(e.target.value)}
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    if (newVisit.trim()) {
                      setVisitTips((cur) => [...cur, newVisit.trim()]);
                      setNewVisit("");
                    }
                  }}
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-muted-foreground">
              备注
            </label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="个人备注，如门票预约提醒等"
            />
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <DialogClose asChild>
                <Button variant="outline">取消</Button>
              </DialogClose>
              <Button onClick={submit}>保存</Button>
            </div>
            {onDelete && (
              <Button
                variant="ghost"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => {
                  if (confirm("确定删除该景点？")) {
                    onDelete();
                    onOpenChange(false);
                  }
                }}
              >
                <Trash2 className="size-4" />
                从行程中删除
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
