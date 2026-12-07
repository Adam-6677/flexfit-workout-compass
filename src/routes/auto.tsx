import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check, Dumbbell, Flame, HeartPulse, RefreshCw, Sparkles, Wind } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { CAT_STYLE, CategoryBadge, LoadingState, PageHeader } from "@/components/fit-ui";
import { Button } from "@/components/ui/button";
import { formatShort, todayISO } from "@/lib/dates";
import { EQUIPMENT_LABEL, getExercise, type Equipment, type Level } from "@/lib/exercises";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { GOAL_LABEL, generateRoutine, sessionMinutes, type Goal, type Session } from "@/lib/workout-logic";

export const Route = createFileRoute("/auto")({
  head: () => ({
    meta: [
      { title: "ให้ระบบจัดตารางให้ — FitFlow" },
      { name: "description", content: "สร้างแผนออกกำลังกาย 1–2 สัปดาห์หรือเซสชันวันนี้ ตามเป้าหมาย ระดับ เวลา และอุปกรณ์ที่มี" },
      { property: "og:title", content: "ให้ระบบจัดตารางให้ — FitFlow" },
      { property: "og:description", content: "แผนออกกำลังกายอัตโนมัติตามเป้าหมาย ระดับ เวลา และอุปกรณ์" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AutoPage,
});

const GOAL_ICON: Record<Goal, typeof Flame> = { fatloss: Flame, strength: Dumbbell, mobility: Wind, general: HeartPulse };
const GOAL_DESC: Record<Goal, string> = {
  fatloss: "เผาผลาญ คาร์ดิโอผสมเวท",
  strength: "เวทแยกส่วน บน/ล่าง",
  mobility: "ยืดเหยียด แกนกลาง",
  general: "สมดุลทุกด้าน",
};

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-semibold">{label}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function Seg<T extends string | number>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-1 rounded-xl bg-muted p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn("rounded-lg py-2 text-sm font-medium transition", value === o.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function AutoPage() {
  const store = useStore();
  const navigate = useNavigate();
  const [goal, setGoal] = useState<Goal>("general");
  const [level, setLevel] = useState<Level>("beginner");
  const [minutes, setMinutes] = useState(30);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [weeks, setWeeks] = useState<0 | 1 | 2>(1);
  const [days, setDays] = useState(3);
  const [plan, setPlan] = useState<Session[] | null>(null);

  if (!store) return <LoadingState />;

  const generate = () => {
    setPlan(generateRoutine({ goal, level, minutes, equipment, weeks, daysPerWeek: days, startDate: todayISO() }));
  };

  const toggleEquip = (e: Equipment) => setEquipment((list) => (list.includes(e) ? list.filter((x) => x !== e) : [...list, e]));

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader back
        eyebrow="โหมดที่ 2 · Auto-Generated Routine"
        title="ให้ระบบจัดตารางให้"
        description="บอกเป้าหมาย ระดับ เวลา และอุปกรณ์ ระบบจะจัดโครงสร้างวอร์มอัพ ท่าหลัก และปิดท้ายให้"
      />

      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <section className="surface-card space-y-6 p-5 sm:p-6">
          <Field label="เป้าหมาย">
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(GOAL_LABEL) as Goal[]).map((g) => {
                const Icon = GOAL_ICON[g];
                const active = goal === g;
                return (
                  <button
                    key={g}
                    onClick={() => setGoal(g)}
                    className={cn("relative rounded-xl border p-3 text-left transition", active ? "border-primary bg-secondary ring-2 ring-primary/15" : "bg-card hover:border-primary/40")}
                  >
                    <Icon className={cn("size-5", active ? "text-primary" : "text-muted-foreground")} />
                    <p className="mt-2 text-sm font-semibold">{GOAL_LABEL[g]}</p>
                    <p className="text-[11px] text-muted-foreground">{GOAL_DESC[g]}</p>
                    {active && <Check className="absolute right-3 top-3 size-4 text-primary" />}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label="ระดับความพร้อม">
            <Seg value={level} onChange={setLevel} options={[{ value: "beginner", label: "Beginner" }, { value: "intermediate", label: "Intermediate" }]} />
          </Field>

          <Field label="เวลาต่อเซสชัน" hint={`${minutes} นาที`}>
            <Seg value={minutes} onChange={setMinutes} options={[10, 20, 30, 45].map((m) => ({ value: m, label: `${m}` }))} />
          </Field>

          <Field label="อุปกรณ์ที่มี" hint="ไม่เลือก = ใช้น้ำหนักตัว">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(EQUIPMENT_LABEL) as Equipment[]).filter((e) => e !== "none").map((e) => {
                const on = equipment.includes(e);
                return (
                  <button
                    key={e}
                    onClick={() => toggleEquip(e)}
                    className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition", on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground")}
                  >
                    {on && <Check className="size-3.5" />} {EQUIPMENT_LABEL[e]}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label="ช่วงเวลาของแผน">
            <Seg value={weeks} onChange={setWeeks} options={[{ value: 0, label: "เฉพาะวันนี้" }, { value: 1, label: "1 สัปดาห์" }, { value: 2, label: "2 สัปดาห์" }]} />
          </Field>

          {weeks > 0 && (
            <Field label="จำนวนวันฝึกต่อสัปดาห์" hint={`${days} วัน`}>
              <Seg value={days} onChange={setDays} options={[2, 3, 4, 5].map((d) => ({ value: d, label: `${d} วัน` }))} />
            </Field>
          )}

          <Button variant="hero" size="xl" className="w-full" onClick={generate}>
            <Sparkles /> {plan ? "สร้างแผนใหม่" : "สร้างแผนให้ฉัน"}
          </Button>
        </section>

        <section className="min-w-0">
          {!plan ? (
            <div className="surface-card flex h-full min-h-80 flex-col items-center justify-center gap-3 p-10 text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary"><Sparkles className="size-6 text-primary" /></span>
              <p className="font-display text-lg font-semibold">ตัวอย่างแผนจะแสดงที่นี่</p>
              <p className="max-w-sm text-sm text-muted-foreground">ระบบจะกระจายวันฝึกให้มีวันพักคั่น และปรับจำนวนเซ็ตให้จบภายในเวลาที่เลือก</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="surface-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <p className="eyebrow">ตัวอย่างแผน</p>
                  <p className="mt-1 font-display text-lg font-bold">
                    {GOAL_LABEL[goal]} · {weeks === 0 ? "วันนี้" : `${weeks} สัปดาห์`} · {plan.length} เซสชัน
                  </p>
                  <p className="text-xs text-muted-foreground">{level === "beginner" ? "Beginner" : "Intermediate"} · ≤ {minutes} นาที/เซสชัน · {equipment.length ? equipment.map((e) => EQUIPMENT_LABEL[e]).join(", ") : "ไม่ใช้อุปกรณ์"}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={generate}><RefreshCw /> สุ่มใหม่</Button>
                  <Button
                    onClick={() => {
                      store.applyPlan(plan);
                      toast.success("เพิ่มแผนลงตารางแล้ว", { description: `${plan.length} เซสชัน — แก้ไขต่อได้ในหน้าจัดตารางเอง` });
                      void navigate({ to: "/" });
                    }}
                  >
                    <Check /> ใช้แผนนี้
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {plan.map((s, i) => (
                  <article key={s.id} className="surface-card overflow-hidden">
                    <div className={cn("flex items-center justify-between gap-2 border-b px-4 py-3", CAT_STYLE[s.category].soft)}>
                      <div>
                        <p className="text-[11px] font-semibold text-muted-foreground">วันที่ {i + 1} · {formatShort(s.date)}</p>
                        <p className="font-display font-bold">{s.title}</p>
                      </div>
                      <div className="text-right">
                        <p className="tabular text-lg font-bold">{sessionMinutes(s.items)}</p>
                        <p className="text-[10px] text-muted-foreground">นาที</p>
                      </div>
                    </div>
                    <ol className="space-y-1.5 p-4">
                      {s.items.map((it, n) => {
                        const e = getExercise(it.exerciseId);
                        const stage = n === 0 && !it.isMain ? "วอร์มอัพ" : !it.isMain ? "ปิดท้าย" : "ท่าหลัก";
                        return (
                          <li key={it.uid} className="flex items-center gap-2 text-sm">
                            <span className={cn("w-16 shrink-0 text-[10px] font-semibold uppercase", it.isMain ? "text-primary" : "text-muted-foreground")}>{stage}</span>
                            <span className="flex-1 truncate">{e.name}</span>
                            <span className="tabular text-xs text-muted-foreground">{it.sets}×{it.reps}{e.mode === "time" ? "s" : ""}</span>
                          </li>
                        );
                      })}
                    </ol>
                    <div className="px-4 pb-4"><CategoryBadge category={s.category} /></div>
                  </article>
                ))}
              </div>
              <p className="text-center text-xs text-muted-foreground">
                อยากปรับเอง? ใช้แผนนี้แล้วไปที่ <Link to="/builder" className="font-medium text-primary underline-offset-4 hover:underline">จัดตารางเอง</Link> เพื่อลาก-วางแก้ไขได้ทุกท่า
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
