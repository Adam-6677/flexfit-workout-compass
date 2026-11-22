import { ArrowRightLeft, Check } from "lucide-react";

import { CategoryBadge, ExerciseVisual } from "@/components/fit-ui";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EQUIPMENT_LABEL, LEVEL_LABEL, getExercise } from "@/lib/exercises";
import { getSwapOptions } from "@/lib/workout-logic";

export function SwapDialog({ open, onOpenChange, exerciseId, onSwap }: { open: boolean; onOpenChange: (v: boolean) => void; exerciseId: string | null; onSwap: (newId: string) => void }) {
  const current = exerciseId ? getExercise(exerciseId) : null;
  const options = exerciseId ? getSwapOptions(exerciseId) : [];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><ArrowRightLeft className="size-4 text-primary" /> สลับท่าทางเลือก</DialogTitle>
          <DialogDescription>
            รู้สึกไม่ไหวหรือเจ็บกับท่า <b className="text-foreground">{current?.name}</b>? เลือกท่าที่ทำได้ง่ายกว่า ระบบจะคงจำนวนเซ็ตและเวลาพักเดิมไว้
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {options.length === 0 && <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">ท่านี้ง่ายที่สุดในกลุ่มแล้ว ลองลดจำนวนครั้งแทน</p>}
          {options.map((o) => (
            <button
              key={o.id}
              onClick={() => onSwap(o.id)}
              className="group flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left transition hover:border-primary hover:bg-secondary"
            >
              <ExerciseVisual exercise={o} size="sm" paused />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{o.name}</p>
                <p className="text-xs text-muted-foreground">{o.muscle} · {EQUIPMENT_LABEL[o.equipment]} · {LEVEL_LABEL[o.level]}</p>
              </div>
              <CategoryBadge category={o.category} className="hidden sm:inline-flex" />
              <Check className="size-4 text-primary opacity-0 transition group-hover:opacity-100" />
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
