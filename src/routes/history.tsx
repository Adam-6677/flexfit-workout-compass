import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRightLeft, CalendarCheck, ChevronLeft, ChevronRight, Clock, Copy, Flame, Pencil, Repeat2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { CAT_STYLE, CategoryBadge, ExerciseVisual, LoadingState, PageHeader } from "@/components/fit-ui";
import { Button } from "@/components/ui/button";
import { TH_DAYS_SHORT, TH_MONTHS, addDays, formatShort, formatThaiDate, fromISO, monthGrid, sameMonth, toISO, todayISO } from "@/lib/dates";
import { getExercise } from "@/lib/exercises";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { SOURCE_LABEL } from "@/lib/workout-logic";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "ประวัติการฝึกของฉัน — FitFlow" },
      { name: "description", content: "ปฏิทินย้อนหลังการออกกำลังกาย ดูท่า เซ็ต และเวลาที่ฝึก พร้อมปุ่มทำซ้ำตารางเดิมในคลิกเดียว" },
      { property: "og:title", content: "ประวัติการฝึกของฉัน — FitFlow" },
      { property: "og:description", content: "ปฏิทินย้อนหลังและการทำซ้ำตารางเดิมในคลิกเดียว" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const store = useStore();
  const navigate = useNavigate();
  const [month, setMonth] = useState(() => todayISO());
  const [selected, setSelected] = useState<string | null>(null);
  if (!store) return <LoadingState />;

  const { history } = store.state;
  const today = todayISO();
  const byDate = new Map<string, typeof history>();
  for (const h of history) byDate.set(h.date, [...(byDate.get(h.date) ?? []), h]);
  const sortedDates = [...byDate.keys()].sort().reverse();
  const activeDate = selected ?? sortedDates[0] ?? null;
  const entries = activeDate ? byDate.get(activeDate) ?? [] : [];

  const monthEntries = history.filter((h) => sameMonth(h.date, month));
  const monthMinutes = monthEntries.reduce((m, h) => m + h.durationMin, 0);
  let streak = 0;
  for (let d = today; ; d = addDays(d, -7)) {
    const weekHas = history.some((h) => h.date <= d && h.date > addDays(d, -7));
    if (!weekHas) break;
    streak++;
  }
  const m = fromISO(month);
  const shiftMonth = (dir: number) => setMonth(toISO(new Date(m.getFullYear(), m.getMonth() + dir, 1)));

  const repeat = (id: string, edit: boolean) => {
    const s = store.repeatWorkout(id, today);
    if (!s) return;
    if (edit) {
      void navigate({ to: "/builder", search: { session: s.id } });
      return;
    }
    toast.success(`เพิ่ม “${s.title}” ลงตารางวันนี้แล้ว`, {
      action: { label: "เริ่มเลย", onClick: () => void navigate({ to: "/player/$sessionId", params: { sessionId: s.id } }) },
    });
  };

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader back eyebrow="Workout History & Audit Log" title="ประวัติการฝึกของฉัน" description="คลิกวันที่ในปฏิทินเพื่อดูว่าเคยฝึกท่าไหน กี่เซ็ต ใช้เวลากี่นาที แล้วดึงกลับมาทำซ้ำได้ทันที" />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { icon: CalendarCheck, label: "เซสชันเดือนนี้", value: monthEntries.length, unit: "ครั้ง" },
          { icon: Clock, label: "เวลารวมเดือนนี้", value: monthMinutes, unit: "นาที" },
          { icon: Flame, label: "ฝึกต่อเนื่อง", value: streak, unit: "สัปดาห์" },
          { icon: Repeat2, label: "ทั้งหมด", value: history.length, unit: "เซสชัน" },
        ].map((s) => (
          <div key={s.label} className="surface-card p-4">
            <s.icon className="size-4 text-primary" />
            <p className="mt-2 text-xs text-muted-foreground">{s.label}</p>
            <p className="tabular text-2xl font-bold">{s.value} <span className="font-sans text-sm font-semibold text-muted-foreground">{s.unit}</span></p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0 space-y-6">
          <section className="surface-card p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold">{TH_MONTHS[m.getMonth()]} {m.getFullYear() + 543}</h2>
              <div className="flex gap-2">
                <Button variant="outline" size="icon" aria-label="เดือนก่อน" onClick={() => shiftMonth(-1)}><ChevronLeft /></Button>
                <Button variant="outline" size="icon" aria-label="เดือนถัดไป" disabled={sameMonth(month, today)} onClick={() => shiftMonth(1)}><ChevronRight /></Button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5 pb-1.5">
              {[1, 2, 3, 4, 5, 6, 0].map((i) => <p key={i} className="text-center text-xs text-muted-foreground">{TH_DAYS_SHORT[i]}</p>)}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {monthGrid(month).map((d) => {
                const list = byDate.get(d) ?? [];
                const has = list.length > 0;
                const first = list[0];
                const isSel = d === activeDate;
                return (
                  <button
                    key={d}
                    disabled={!has}
                    onClick={() => setSelected(d)}
                    className={cn(
                      "relative flex aspect-square flex-col items-center justify-center rounded-xl border text-sm transition sm:aspect-[1.2]",
                      !sameMonth(d, month) && "opacity-40",
                      has ? cn("font-semibold hover:-translate-y-px hover:shadow-card", first && CAT_STYLE[first.category].soft) : "bg-card text-muted-foreground",
                      d === today && "border-primary",
                      isSel && "ring-2 ring-primary",
                    )}
                  >
                    <span className="tabular">{fromISO(d).getDate()}</span>
                    {first && <span className={cn("mt-1 size-1.5 rounded-full", CAT_STYLE[first.category].dot)} />}
                    {first && <span className="mt-0.5 hidden text-[10px] font-normal text-muted-foreground sm:block">{first.durationMin} น.</span>}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
              {(["strength", "cardio", "mobility", "core"] as const).map((c) => <CategoryBadge key={c} category={c} />)}
            </div>
          </section>

          <section className="surface-card p-5">
            <h2 className="mb-1 font-bold">บันทึกกิจกรรม (Audit Log)</h2>
            <p className="mb-4 text-xs text-muted-foreground">ทุกเซสชันที่จบ พร้อมที่มาของตารางและการสลับท่าระหว่างฝึก</p>
            <ol className="relative space-y-4 border-l pl-5">
              {[...history].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map((h) => (
                <li key={h.id} className="relative">
                  <span className={cn("absolute -left-[26px] top-1 size-3 rounded-full border-2 border-card", CAT_STYLE[h.category].dot)} />
                  <button onClick={() => { setSelected(h.date); setMonth(h.date); }} className="text-left">
                    <p className="text-sm"><b>{h.title}</b> <span className="text-muted-foreground">· {formatShort(h.date)} · {h.durationMin} นาที</span></p>
                    <p className="text-xs text-muted-foreground">
                      ที่มา: {SOURCE_LABEL[h.source]} · ทำครบ {h.items.reduce((n, i) => n + i.setsDone, 0)}/{h.items.reduce((n, i) => n + i.sets, 0)} เซ็ต
                      {h.swaps?.map((s) => <span key={s.from} className="ml-1 inline-flex items-center gap-1 text-warning"><ArrowRightLeft className="size-3" />{getExercise(s.from).name} → {getExercise(s.to).name}</span>)}
                    </p>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="lg:sticky lg:top-22 lg:self-start">
          <section className="surface-card p-5">
            <p className="eyebrow">รายละเอียดวันที่เลือก</p>
            <h2 className="mt-1 text-lg font-bold">{activeDate ? formatThaiDate(activeDate) : "ยังไม่มีประวัติ"}</h2>
            {entries.map((h) => (
              <div key={h.id} className="mt-4 rounded-xl border p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-bold">{h.title}</p>
                    <p className="text-xs text-muted-foreground">{h.durationMin} นาที · {h.items.length} ท่า · {SOURCE_LABEL[h.source]}</p>
                  </div>
                  <CategoryBadge category={h.category} />
                </div>
                <ul className="mt-3 divide-y">
                  {h.items.map((it) => {
                    const e = getExercise(it.exerciseId);
                    return (
                      <li key={it.exerciseId} className="flex items-center gap-3 py-2">
                        <ExerciseVisual exercise={e} size="sm" paused />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{e.name}</p>
                          <p className="text-xs text-muted-foreground">{it.sets} เซ็ต × {it.reps} {e.mode === "time" ? "วินาที" : "ครั้ง"}</p>
                        </div>
                        <span className={cn("tabular rounded-md px-1.5 py-0.5 text-xs font-semibold", it.setsDone >= it.sets ? "bg-success-soft text-success" : "bg-warning-soft text-warning")}>
                          {it.setsDone}/{it.sets}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button variant="hero" onClick={() => repeat(h.id, false)}><Copy /> ทำซ้ำวันนี้</Button>
                  <Button variant="outline" onClick={() => repeat(h.id, true)}><Pencil /> คัดลอกไปแก้ไข</Button>
                </div>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
