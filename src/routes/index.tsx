import { Link, createFileRoute } from "@tanstack/react-router";
import { CalendarX2, LayoutGrid, ChevronLeft, ChevronRight, History, Play, Plus, Sparkles, Zap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { CrunchToggle } from "@/components/crunch-toggle";
import { CAT_STYLE, CategoryBadge, LoadingState, PageHeader, Stat } from "@/components/fit-ui";
import { SessionDialog } from "@/components/session-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { TH_DAYS_SHORT, TH_MONTHS, addDays, diffDays, formatShort, fromISO, startOfWeek, todayISO, weekDates } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { effectiveItems, sessionMinutes } from "@/lib/workout-logic";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ตารางออกกำลังกายของฉัน — FitFlow" },
      { name: "description", content: "ดูตารางฝึกรายสัปดาห์ เริ่มเซสชันวันนี้ เปิดโหมดด่วน 10–15 นาที หรือข้ามวันโดยไม่ทบงาน" },
      { property: "og:title", content: "ตารางออกกำลังกายของฉัน — FitFlow" },
      { property: "og:description", content: "ตารางฝึกรายสัปดาห์ พร้อมโหมดด่วนและการข้ามวันแบบยืดหยุ่น" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SchedulePage,
});

function SchedulePage() {
  const store = useStore();
  const [weekOffset, setWeekOffset] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  if (!store) return <LoadingState />;

  const { plan, sessions } = store.state;
  const today = todayISO();
  const anchor = addDays(today, weekOffset * 7);
  const days = weekDates(anchor);
  const weekNo = Math.floor(diffDays(startOfWeek(plan.startDate), startOfWeek(anchor)) / 7) + 1;
  const first = fromISO(days[0] ?? today);
  const last = fromISO(days[6] ?? today);
  const range = first.getMonth() === last.getMonth()
    ? `${first.getDate()}–${last.getDate()} ${TH_MONTHS[last.getMonth()]}`
    : `${first.getDate()} ${TH_MONTHS[first.getMonth()]} – ${last.getDate()} ${TH_MONTHS[last.getMonth()]}`;

  const weekSessions = sessions.filter((s) => days.includes(s.date));
  const weekMinutes = weekSessions.reduce((m, s) => m + sessionMinutes(effectiveItems(s)), 0);
  const planEnd = addDays(plan.startDate, plan.weeks * 7);
  const planSessions = sessions.filter((s) => s.date >= plan.startDate && s.date < planEnd);
  const doneCount = planSessions.filter((s) => s.status === "done").length + store.state.history.filter((h) => h.date >= plan.startDate && h.date < today && !sessions.some((s) => s.date === h.date && s.status === "done")).length;
  const totalCount = Math.max(planSessions.length, doneCount);
  const upcoming = sessions.filter((s) => s.date >= today && s.status === "planned").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const todaySession = sessions.find((s) => s.date === today && s.status === "planned");

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="FitFlow / ตารางของฉัน"
        title="ตารางออกกำลังกาย"
        description="จัดสัปดาห์ให้ลงตัวและมีวันพักอย่างพอดี"
        actions={
          <>
            <Button asChild variant="outline"><Link to="/auto"><Sparkles /> ให้ระบบจัดให้</Link></Button>
            <Button asChild variant="hero"><Link to="/builder"><Plus /> เพิ่มเซสชัน</Link></Button>
          </>
        }
      />

      <nav className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { to: "/builder" as const, label: "จัดตารางเอง", desc: "ค้นหาท่าและลาก-วางเอง", icon: LayoutGrid },
          { to: "/auto" as const, label: "ระบบจัดให้", desc: "ตามเป้าหมาย เวลา อุปกรณ์", icon: Sparkles },
          { to: "/history" as const, label: "ประวัติการฝึก", desc: "ดูและทำซ้ำตารางเดิม", icon: History },
        ].map((t) => (
          <Link key={t.to} to={t.to} className="surface-card flex items-center gap-3 p-4 transition hover:-translate-y-px hover:shadow-card">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"><t.icon className="size-5" /></span>
            <span className="min-w-0"><span className="block text-sm font-semibold">{t.label}</span><span className="block text-xs text-muted-foreground">{t.desc}</span></span>
          </Link>
        ))}
        <div className="rounded-2xl bg-gradient-primary p-4 text-primary-foreground shadow-glow">
          <p className="text-xs font-medium opacity-80">มีเวลาน้อยวันนี้?</p>
          <p className="mt-1 text-sm font-semibold leading-snug">เปิด Time-Crunch เหลือ 10–15 นาที ในการ์ดวันนี้ด้านล่าง</p>
        </div>
      </nav>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          {/* Today */}
          <section className="surface-card overflow-hidden">
            {todaySession ? (
              <div className="flex flex-col gap-5 p-5 sm:p-6 md:flex-row md:items-center">
                <div className="flex-1">
                  <p className="eyebrow">วันนี้ · {todaySession.time ?? "เลือกเวลา"}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold">{todaySession.title}</h2>
                    <CategoryBadge category={todaySession.category} />
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {effectiveItems(todaySession).length} ท่า · {sessionMinutes(effectiveItems(todaySession))} นาที
                    {todaySession.crunch && <span className="ml-1 font-medium text-warning">· โหมดด่วน</span>}
                  </p>
                  <div className="mt-4"><CrunchToggle value={todaySession.crunch} onChange={(v) => store.setCrunch(todaySession.id, v)} /></div>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row md:flex-col">
                  <Button asChild variant="hero" size="xl"><Link to="/player/$sessionId" params={{ sessionId: todaySession.id }}><Play /> เริ่มฝึกเลย</Link></Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      const n = store.skipDay(today);
                      if (n) toast.success("ข้ามวันนี้แล้ว", { description: "ย้ายเซสชันไปวันพักถัดไป ไม่ทบงานหนัก" });
                    }}
                  >
                    <CalendarX2 /> ข้ามวันนี้
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
                <div className="flex-1">
                  <p className="eyebrow">วันนี้</p>
                  <h2 className="mt-1 text-xl font-bold">วันพัก — หรืออยากขยับสักหน่อย?</h2>
                  <p className="mt-1 text-sm text-muted-foreground">ให้ระบบจัดเซสชันวันนี้ หรือดึงตารางที่เคยชอบกลับมาทำซ้ำ</p>
                </div>
                <div className="flex gap-2">
                  <Button asChild variant="soft"><Link to="/history"><History /> ทำซ้ำจากประวัติ</Link></Button>
                  <Button asChild><Link to="/auto"><Sparkles /> จัดให้วันนี้</Link></Button>
                </div>
              </div>
            )}
          </section>

          {/* Week */}
          <section className="surface-card p-4 sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">สัปดาห์ที่ {Math.max(1, weekNo)} จาก {plan.weeks}</h2>
                <p className="text-xs text-muted-foreground">{range} · {plan.name}</p>
              </div>
              <div className="flex gap-2">
                {weekOffset !== 0 && <Button variant="ghost" size="sm" onClick={() => setWeekOffset(0)}>วันนี้</Button>}
                <Button variant="outline" size="icon" aria-label="สัปดาห์ก่อน" onClick={() => setWeekOffset((w) => w - 1)}><ChevronLeft /></Button>
                <Button variant="outline" size="icon" aria-label="สัปดาห์ถัดไป" onClick={() => setWeekOffset((w) => w + 1)}><ChevronRight /></Button>
              </div>
            </div>

            <div className="-mx-1 overflow-x-auto px-1 pb-1">
              <div className="grid min-w-[640px] grid-cols-7 gap-2">
                {days.map((d) => {
                  const dt = fromISO(d);
                  const isToday = d === today;
                  return (
                    <div key={`h-${d}`} className={cn("rounded-xl border py-2.5 text-center transition", isToday ? "border-primary bg-primary text-primary-foreground shadow-glow" : "bg-card")}>
                      <p className={cn("text-xs", isToday ? "opacity-85" : "text-muted-foreground")}>{TH_DAYS_SHORT[dt.getDay()]}</p>
                      <p className="tabular text-lg font-bold">{dt.getDate()}</p>
                    </div>
                  );
                })}
                {days.map((d) => {
                  const list = sessions.filter((s) => s.date === d);
                  const isToday = d === today;
                  const isPast = d < today;
                  return (
                    <div key={`c-${d}`} className={cn("flex min-h-36 flex-col gap-2 rounded-xl border p-2", isToday ? "border-primary/40 bg-secondary/60" : "bg-card")}>
                      {list.map((s) => {
                        const items = effectiveItems(s);
                        return (
                          <button
                            key={s.id}
                            onClick={() => setOpenId(s.id)}
                            className={cn(
                              "rounded-lg border-l-[3px] px-2 py-1.5 text-left transition hover:-translate-y-px hover:shadow-card",
                              CAT_STYLE[s.category].chip,
                              s.status === "done" && "opacity-60",
                            )}
                          >
                            <p className="text-xs font-semibold leading-tight">{s.title}</p>
                            <p className="mt-0.5 text-[10px] text-muted-foreground">{s.time ?? ""} · {sessionMinutes(items)} นาที</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {s.status === "done" && <span className="text-[10px] font-semibold text-success">✓ ฝึกแล้ว</span>}
                              {s.crunch && <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-warning"><Zap className="size-2.5" />ด่วน</span>}
                              {s.movedFrom && <span className="text-[10px] text-muted-foreground">ย้ายมา</span>}
                            </div>
                          </button>
                        );
                      })}
                      {list.length === 0 && (
                        <span className="m-auto text-[11px] text-muted-foreground/70">{isPast ? "" : "วันพัก"}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Right rail */}
        <aside className="space-y-6">
          <section className="surface-card p-5">
            <h3 className="font-bold">ภาพรวมแผน</h3>
            <p className="text-xs text-muted-foreground">ความสม่ำเสมอคือเป้าหมายหลัก</p>
            <Progress value={totalCount ? (doneCount / totalCount) * 100 : 0} className="mt-4 h-2" />
            <p className="mt-2 text-xs text-muted-foreground">ทำแล้ว {doneCount} จาก {totalCount} เซสชัน</p>
            <div className="mt-3 divide-y border-t">
              <Stat label="สัปดาห์นี้" value={weekSessions.length} unit="เซสชัน" />
              <Stat label="เวลารวม" value={weekMinutes} unit="นาที" />
            </div>
          </section>

          <section className="surface-card p-5">
            <h3 className="mb-3 font-bold">เซสชันถัดไป</h3>
            <ul className="divide-y">
              {upcoming.map((s) => {
                const dt = fromISO(s.date);
                return (
                  <li key={s.id}>
                    <button onClick={() => setOpenId(s.id)} className="flex w-full items-center gap-3 py-3 text-left">
                      <span className={cn("tabular flex size-11 shrink-0 items-center justify-center rounded-xl text-base font-bold", CAT_STYLE[s.category].soft, CAT_STYLE[s.category].text)}>{dt.getDate()}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{s.title}</span>
                        <span className="block text-xs text-muted-foreground">{s.date === today ? "วันนี้" : formatShort(s.date)} · {s.time ?? "เลือกเวลา"} · {sessionMinutes(effectiveItems(s))} นาที</span>
                      </span>
                      {s.date === today && <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-secondary-foreground">พร้อมเริ่ม</span>}
                    </button>
                  </li>
                );
              })}
              {upcoming.length === 0 && <li className="py-4 text-sm text-muted-foreground">ยังไม่มีเซสชันที่วางแผนไว้</li>}
            </ul>
          </section>

          <section className="surface-card p-5">
            <h3 className="text-sm font-bold">ตารางไม่ลงตัว?</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">กดข้ามวันได้ ระบบจะย้ายเซสชันไปวันพักถัดไปให้อัตโนมัติ ไม่ให้สองเซสชันทบกันจนท้อ</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!todaySession}
                onClick={() => {
                  if (store.skipDay(today)) toast.success("ข้ามวันนี้แล้ว", { description: "ย้ายไปวันพักถัดไปเรียบร้อย" });
                }}
              >
                ข้ามวันนี้
              </Button>
              <Button asChild variant="ghost" size="sm"><Link to="/builder">ปรับตารางเอง</Link></Button>
            </div>
          </section>
        </aside>
      </div>

      <SessionDialog sessionId={openId} onOpenChange={(o) => !o && setOpenId(null)} />
    </div>
  );
}
