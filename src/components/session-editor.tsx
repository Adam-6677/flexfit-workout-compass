import { Link } from "@tanstack/react-router";
import { ArrowRightLeft, GripVertical, Play, Star, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { CAT_STYLE, ExerciseVisual } from "@/components/fit-ui";
import { SwapDialog } from "@/components/swap-dialog";
import { Button } from "@/components/ui/button";
import { formatThaiDate } from "@/lib/dates";
import { dragItem, readDrop } from "@/lib/dnd";
import { CATEGORY_LABEL, getExercise, type Category } from "@/lib/exercises";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { sessionMinutes, type Session } from "@/lib/workout-logic";

function NumField({ label, value, onChange, step = 1, min = 0, max = 999 }: { label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number }) {
  return (
    <label className="flex flex-col gap-0.5">
      <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        step={step}
        min={min}
        max={max}
        onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || 0)))}
        className="tabular h-8 w-16 rounded-lg border bg-background px-2 text-sm font-semibold outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </label>
  );
}

export function SessionEditor({ session, onDropped }: { session: Session; onDropped?: () => void }) {
  const store = useStore();
  const [over, setOver] = useState<number | null>(null);
  const [swapUid, setSwapUid] = useState<string | null>(null);
  if (!store) return null;

  const handleDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    setOver(null);
    const p = readDrop(e);
    if (!p) return;
    if (p.kind === "exercise") store.addItem(session.id, p.exerciseId, index);
    else {
      const fromIdx = store.state.sessions.find((s) => s.id === p.sessionId)?.items.findIndex((i) => i.uid === p.itemUid) ?? -1;
      const adj = p.sessionId === session.id && fromIdx >= 0 && fromIdx < index ? index - 1 : index;
      store.moveItem(p.sessionId, p.itemUid, session.id, adj);
    }
    onDropped?.();
  };

  const swapItem = session.items.find((i) => i.uid === swapUid);

  return (
    <div className="surface-card overflow-hidden">
      <div className={cn("flex flex-wrap items-center gap-3 border-b px-4 py-3", CAT_STYLE[session.category].soft)}>
        <span className={cn("size-2.5 rounded-full", CAT_STYLE[session.category].dot)} />
        <input
          value={session.title}
          onChange={(e) => store.updateSession(session.id, { title: e.target.value })}
          className="min-w-0 flex-1 bg-transparent font-display text-lg font-bold outline-none"
          aria-label="ชื่อเซสชัน"
        />
        <input
          type="time"
          value={/^\d\d:\d\d$/.test(session.time ?? "") ? session.time : ""}
          onChange={(e) => store.updateSession(session.id, { time: e.target.value })}
          className="h-8 rounded-lg border bg-card px-2 text-sm"
          aria-label="เวลา"
        />
        <select
          value={session.category}
          onChange={(e) => store.updateSession(session.id, { category: e.target.value as Category })}
          className="h-8 rounded-lg border bg-card px-2 text-sm"
          aria-label="ประเภท"
        >
          {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </select>
      </div>
      <p className="px-4 pt-3 text-xs text-muted-foreground">{formatThaiDate(session.date)} · {session.items.length} ท่า · ประมาณ {sessionMinutes(session.items)} นาที</p>

      <ol className="space-y-1.5 p-3">
        {session.items.map((it, idx) => {
          const e = getExercise(it.exerciseId);
          return (
            <li
              key={it.uid}
              draggable
              onDragStart={(ev) => dragItem(ev, session.id, it.uid)}
              onDragOver={(ev) => { ev.preventDefault(); ev.stopPropagation(); setOver(idx); }}
              onDragLeave={() => setOver(null)}
              onDrop={(ev) => handleDrop(ev, idx)}
              className={cn(
                "flex flex-wrap items-center gap-3 rounded-xl border bg-card p-2.5 transition",
                over === idx && "border-primary shadow-[inset_0_3px_0_var(--color-primary)]",
              )}
            >
              <GripVertical className="size-4 cursor-grab text-muted-foreground" />
              <ExerciseVisual exercise={e} size="sm" paused />
              <div className="min-w-[140px] flex-1">
                <p className="text-sm font-semibold">{e.name}</p>
                <p className="text-xs text-muted-foreground">{e.muscle}</p>
              </div>
              <div className="flex items-end gap-2">
                <NumField label="เซ็ต" value={it.sets} min={1} max={10} onChange={(v) => store.updateItem(session.id, it.uid, { sets: v })} />
                <NumField label={e.mode === "time" ? "วินาที" : "ครั้ง"} value={it.reps} min={1} max={600} step={e.mode === "time" ? 5 : 1} onChange={(v) => store.updateItem(session.id, it.uid, { reps: v })} />
                <NumField label="พัก (วิ)" value={it.restSec} min={0} max={300} step={5} onChange={(v) => store.updateItem(session.id, it.uid, { restSec: v })} />
              </div>
              <div className="flex items-center">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={it.isMain ? "ท่าหลัก (คงไว้ในโหมดด่วน)" : "ท่าเสริม"}
                  title={it.isMain ? "ท่าหลัก — คงไว้ในโหมดด่วน" : "ท่าเสริม — ตัดออกในโหมดด่วน"}
                  onClick={() => store.updateItem(session.id, it.uid, { isMain: !it.isMain })}
                >
                  <Star className={cn(it.isMain ? "fill-warning text-warning" : "text-muted-foreground")} />
                </Button>
                <Button variant="ghost" size="icon" aria-label="สลับท่า" title="สลับท่าทางเลือก" onClick={() => setSwapUid(it.uid)}>
                  <ArrowRightLeft className="text-muted-foreground" />
                </Button>
                <Button variant="ghost" size="icon" aria-label="ลบท่า" onClick={() => store.removeItem(session.id, it.uid)}>
                  <X className="text-muted-foreground" />
                </Button>
              </div>
            </li>
          );
        })}
        <li
          onDragOver={(ev) => { ev.preventDefault(); setOver(session.items.length); }}
          onDragLeave={() => setOver(null)}
          onDrop={(ev) => handleDrop(ev, session.items.length)}
          className={cn(
            "flex h-14 items-center justify-center rounded-xl border-2 border-dashed text-xs text-muted-foreground transition",
            over === session.items.length && "border-primary bg-secondary text-primary",
          )}
        >
          ลากท่าจากคลังมาวางที่นี่ หรือกด + ที่ท่าในคลัง
        </li>
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3">
        <p className="flex items-center gap-1 text-xs text-muted-foreground"><Star className="size-3 fill-warning text-warning" /> = ท่าหลัก คงไว้เมื่อเปิดโหมดด่วน</p>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              store.removeSession(session.id);
              toast("ลบเซสชันแล้ว");
            }}
          >
            <Trash2 className="text-destructive" /> ลบเซสชัน
          </Button>
          {session.items.length > 0 && (
            <Button asChild size="sm">
              <Link to="/player/$sessionId" params={{ sessionId: session.id }}><Play /> เริ่มฝึก</Link>
            </Button>
          )}
        </div>
      </div>

      <SwapDialog
        open={!!swapItem}
        onOpenChange={(o) => !o && setSwapUid(null)}
        exerciseId={swapItem?.exerciseId ?? null}
        onSwap={(id) => {
          if (swapItem) store.swapItem(session.id, swapItem.uid, id);
          setSwapUid(null);
          toast.success("สลับท่าเรียบร้อย");
        }}
      />
    </div>
  );
}
