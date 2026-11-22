import { Link } from "@tanstack/react-router";
import { CalendarClock, CheckCircle2, Clock, Pencil, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { CrunchToggle } from "@/components/crunch-toggle";
import { CategoryBadge, ExerciseVisual } from "@/components/fit-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatShort, formatThaiDate } from "@/lib/dates";
import { getExercise } from "@/lib/exercises";
import { useStore } from "@/lib/store";
import { SOURCE_LABEL, effectiveItems, sessionMinutes } from "@/lib/workout-logic";

export function SessionDialog({ sessionId, onOpenChange }: { sessionId: string | null; onOpenChange: (open: boolean) => void }) {
  const store = useStore();
  const session = store?.state.sessions.find((s) => s.id === sessionId);
  if (!store) return null;

  const items = session ? effectiveItems(session) : [];
  const fullMin = session ? sessionMinutes(session.items) : 0;
  const done = session?.status === "done";

  return (
    <Dialog open={!!session} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        {session && (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge category={session.category} />
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{SOURCE_LABEL[session.source]}</span>
                {done && <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success"><CheckCircle2 className="size-3" /> ฝึกแล้ว</span>}
              </div>
              <DialogTitle className="text-xl">{session.title}</DialogTitle>
              <DialogDescription>
                {formatThaiDate(session.date)} {session.time && `· ${session.time}`} · {sessionMinutes(items)} นาที
                {session.crunch && <span className="text-warning"> (ปกติ {fullMin} นาที)</span>}
              </DialogDescription>
              {session.movedFrom && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarClock className="size-3.5" /> ย้ายมาจาก {formatShort(session.movedFrom)}</p>
              )}
            </DialogHeader>

            {!done && (
              <div className="rounded-xl border border-dashed bg-muted/40 p-3">
                <CrunchToggle value={session.crunch} onChange={(v) => store.setCrunch(session.id, v)} />
                <p className="mt-2 text-xs text-muted-foreground">
                  {session.crunch ? "ตัดท่าวอร์มอัพ/เสริมออก เหลือเฉพาะท่าหลัก ลดเซ็ตและเวลาพัก" : "วันไหนเวลาน้อย เลือก 10 หรือ 15 นาที เพื่อเหลือเฉพาะท่าหลัก"}
                </p>
              </div>
            )}

            <ul className="divide-y">
              {items.map((it, i) => {
                const e = getExercise(it.exerciseId);
                return (
                  <li key={it.uid} className="flex items-center gap-3 py-2.5">
                    <span className="w-4 text-xs font-semibold text-muted-foreground">{i + 1}</span>
                    <ExerciseVisual exercise={e} size="sm" paused />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{e.name} {it.isMain && <span className="ml-1 rounded bg-secondary px-1.5 py-px text-[10px] font-semibold text-secondary-foreground">ท่าหลัก</span>}</p>
                      <p className="text-xs text-muted-foreground">{it.sets} เซ็ต × {it.reps} {e.mode === "time" ? "วินาที" : "ครั้ง"} · พัก {it.restSec} วิ</p>
                    </div>
                  </li>
                );
              })}
              {items.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">ยังไม่มีท่าในเซสชันนี้</li>}
            </ul>

            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:flex-wrap">
              {!done && items.length > 0 && (
                <Button asChild variant="hero" className="sm:flex-1">
                  <Link to="/player/$sessionId" params={{ sessionId: session.id }}><Play /> เริ่มฝึก</Link>
                </Button>
              )}
              <Button asChild variant="outline">
                <Link to="/builder" search={{ session: session.id }}><Pencil /> แก้ไข</Link>
              </Button>
              {!done && (
                <Button
                  variant="soft"
                  onClick={() => {
                    const moved = store.reschedule(session.id);
                    if (moved) toast.success(`ย้าย “${session.title}” ไปวันพักถัดไป`, { description: formatThaiDate(moved.date) });
                  }}
                >
                  <Clock /> เลื่อนไปวันพักถัดไป
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label="ลบเซสชัน"
                onClick={() => {
                  store.removeSession(session.id);
                  onOpenChange(false);
                  toast("ลบเซสชันแล้ว");
                }}
              >
                <Trash2 className="text-destructive" />
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
