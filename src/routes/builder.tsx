import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { CAT_STYLE, ExerciseVisual, LoadingState, PageHeader } from "@/components/fit-ui";
import { SessionEditor } from "@/components/session-editor";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { TH_DAYS_SHORT, TH_MONTHS, addDays, formatThaiDate, fromISO, monthGrid, sameMonth, toISO, todayISO, weekDates } from "@/lib/dates";
import { dragExercise, readDrop } from "@/lib/dnd";
import { CATEGORY_LABEL, EQUIPMENT_LABEL, EXERCISES, LEVEL_LABEL, type Category, type Equipment } from "@/lib/exercises";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { sessionMinutes } from "@/lib/workout-logic";

type View = "day" | "week" | "month";

export const Route = createFileRoute("/builder")({
  validateSearch: (s: Record<string, unknown>): { q?: string; session?: string } => ({
    ...(typeof s.q === "string" && s.q ? { q: s.q } : {}),
    ...(typeof s.session === "string" && s.session ? { session: s.session } : {}),
  }),
  head: () => ({
    meta: [
      { title: "จัดตารางเอง — FitFlow" },
      { name: "description", content: "ค้นหาท่าจากคลัง ลาก-วางลงวัน/สัปดาห์/เดือน และกำหนดเซ็ต ครั้ง เวลาพักได้ตามใจ" },
      { property: "og:title", content: "จัดตารางเอง — FitFlow" },
      { property: "og:description", content: "สร้างตารางออกกำลังกายส่วนตัวด้วยการลาก-วางจากคลังท่า" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BuilderPage,
});

function BuilderPage() {
  const store = useStore();
  const search = Route.useSearch();
  const [view, setView] = useState<View>("week");
  const [anchor, setAnchor] = useState(() => todayISO());
  const [selectedId, setSelectedId] = useState<string | null>(search.session ?? null);
  const [query, setQuery] = useState(search.q ?? "");
  const [cat, setCat] = useState<Category | "all">("all");
  const [equip, setEquip] = useState<Equipment | "all">("all");
  const [overDate, setOverDate] = useState<string | null>(null);

  useEffect(() => setQuery(search.q ?? ""), [search.q]);
  useEffect(() => {
    if (!search.session || !store) return;
    const s = store.state.sessions.find((x) => x.id === search.session);
    if (s) {
      setSelectedId(s.id);
      setAnchor(s.date);
    }
    // only when arriving with a session link
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.session, !!store]);

  const library = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXERCISES.filter(
      (e) =>
        (cat === "all" || e.category === cat) &&
        (equip === "all" || e.equipment === equip) &&
        (!q || e.name.toLowerCase().includes(q) || e.nameEn.toLowerCase().includes(q) || e.muscle.includes(q)),
    );
  }, [query, cat, equip]);

  if (!store) return <LoadingState />;
  const { sessions } = store.state;
  const selected = sessions.find((s) => s.id === selectedId) ?? null;
  const today = todayISO();

  const createOn = (date: string, exerciseId?: string) => {
    const s = store.addSession(date, { title: "เซสชันใหม่" });
    if (exerciseId) store.addItem(s.id, exerciseId);
    setSelectedId(s.id);
    return s;
  };

  const dropOnDay = (e: React.DragEvent, date: string) => {
    e.preventDefault();
    setOverDate(null);
    const p = readDrop(e);
    if (!p) return;
    if (p.kind === "exercise") {
      const s = createOn(date, p.exerciseId);
      toast.success("สร้างเซสชันใหม่", { description: formatThaiDate(date) });
      setSelectedId(s.id);
    } else {
      const s = store.addSession(date, { title: "เซสชันใหม่" });
      store.moveItem(p.sessionId, p.itemUid, s.id);
      setSelectedId(s.id);
    }
  };

  const dropOnSession = (e: React.DragEvent, sessionId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setOverDate(null);
    const p = readDrop(e);
    if (!p) return;
    if (p.kind === "exercise") store.addItem(sessionId, p.exerciseId);
    else store.moveItem(p.sessionId, p.itemUid, sessionId);
    setSelectedId(sessionId);
  };

  const quickAdd = (exerciseId: string) => {
    if (selected) {
      store.addItem(selected.id, exerciseId);
      toast.success("เพิ่มท่าแล้ว", { description: selected.title });
    } else {
      const date = view === "day" ? anchor : today;
      createOn(date, exerciseId);
      toast.success("สร้างเซสชันใหม่", { description: formatThaiDate(date) });
    }
  };

  const shift = (dir: number) =>
    setAnchor((a) => {
      if (view === "day") return addDays(a, dir);
      if (view === "week") return addDays(a, dir * 7);
      const d = fromISO(a);
      return toISO(new Date(d.getFullYear(), d.getMonth() + dir, 1));
    });

  const a = fromISO(anchor);
  const rangeLabel =
    view === "day" ? formatThaiDate(anchor) : view === "month" ? `${TH_MONTHS[a.getMonth()]} ${a.getFullYear() + 543}` : (() => {
      const w = weekDates(anchor);
      const f = fromISO(w[0] ?? anchor);
      const l = fromISO(w[6] ?? anchor);
      return `${f.getDate()} ${TH_MONTHS[f.getMonth()]} – ${l.getDate()} ${TH_MONTHS[l.getMonth()]}`;
    })();

  const dayZoneProps = (date: string) => ({
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setOverDate(date); },
    onDragLeave: () => setOverDate((d) => (d === date ? null : d)),
    onDrop: (e: React.DragEvent) => dropOnDay(e, date),
  });

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        eyebrow="โหมดที่ 1 · Build My Own Routine"
        title="จัดตารางเอง"
        description="ค้นหาท่าจากคลัง ลาก-วางลงวันที่ต้องการ แล้วกำหนดเซ็ต/ครั้ง/เวลาพักได้ตามใจ"
        actions={
          <div className="inline-flex rounded-xl border bg-card p-1">
            {(["day", "week", "month"] as View[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={cn("rounded-lg px-4 py-1.5 text-sm font-medium transition", view === v ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                {v === "day" ? "วัน" : v === "week" ? "สัปดาห์" : "เดือน"}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Library */}
        <aside className="surface-card flex flex-col lg:sticky lg:top-22 lg:h-[calc(100vh-7rem)]">
          <div className="border-b p-4">
            <h2 className="font-bold">คลังท่าออกกำลังกาย</h2>
            <p className="text-xs text-muted-foreground">{library.length} ท่า · ลากไปวางในตาราง</p>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหา เช่น สควอท, หลัง, plank"
                className="h-10 w-full rounded-xl border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(["all", ...Object.keys(CATEGORY_LABEL)] as (Category | "all")[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  className={cn("rounded-full border px-2.5 py-1 text-xs font-medium transition", cat === c ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground")}
                >
                  {c === "all" ? "ทั้งหมด" : CATEGORY_LABEL[c]}
                </button>
              ))}
            </div>
            <select
              value={equip}
              onChange={(e) => setEquip(e.target.value as Equipment | "all")}
              className="mt-2 h-9 w-full rounded-lg border bg-background px-2 text-sm"
              aria-label="อุปกรณ์"
            >
              <option value="all">อุปกรณ์ทั้งหมด</option>
              {(Object.keys(EQUIPMENT_LABEL) as Equipment[]).map((k) => <option key={k} value={k}>{EQUIPMENT_LABEL[k]}</option>)}
            </select>
          </div>
          <ScrollArea className="max-h-[420px] flex-1 lg:max-h-none">
            <ul className="space-y-1.5 p-3">
              {library.map((e) => (
                <li
                  key={e.id}
                  draggable
                  onDragStart={(ev) => dragExercise(ev, e.id)}
                  className="group flex cursor-grab items-center gap-3 rounded-xl border bg-card p-2.5 transition hover:border-primary/50 hover:shadow-card active:cursor-grabbing"
                >
                  <ExerciseVisual exercise={e} size="sm" paused />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{e.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{e.muscle} · {EQUIPMENT_LABEL[e.equipment]} · {LEVEL_LABEL[e.level]}</p>
                  </div>
                  <Button variant="soft" size="icon" className="size-8 shrink-0" aria-label={`เพิ่ม ${e.name}`} onClick={() => quickAdd(e.id)}>
                    <Plus />
                  </Button>
                </li>
              ))}
              {library.length === 0 && <li className="py-8 text-center text-sm text-muted-foreground">ไม่พบท่าที่ค้นหา</li>}
            </ul>
          </ScrollArea>
        </aside>

        {/* Calendar + editor */}
        <div className="min-w-0 space-y-6">
          <section className="surface-card p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-bold">{rangeLabel}</h2>
                <p className="text-xs text-muted-foreground">{selected ? `กำลังแก้ไข: ${selected.title}` : "เลือกเซสชันเพื่อแก้ไข หรือวางท่าลงวันว่างเพื่อสร้างใหม่"}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setAnchor(today)}>วันนี้</Button>
                <Button variant="outline" size="icon" aria-label="ก่อนหน้า" onClick={() => shift(-1)}><ChevronLeft /></Button>
                <Button variant="outline" size="icon" aria-label="ถัดไป" onClick={() => shift(1)}><ChevronRight /></Button>
              </div>
            </div>

            {view === "week" && (
              <div className="-mx-1 overflow-x-auto px-1">
                <div className="grid min-w-[760px] grid-cols-7 gap-2">
                  {weekDates(anchor).map((d) => {
                    const dt = fromISO(d);
                    const list = sessions.filter((s) => s.date === d);
                    return (
                      <div key={d} {...dayZoneProps(d)} className={cn("flex min-h-64 flex-col rounded-xl border p-2 transition", d === today ? "bg-secondary/50" : "bg-card", overDate === d && "border-primary bg-secondary ring-2 ring-primary/20")}>
                        <button onClick={() => { setAnchor(d); setView("day"); }} className="mb-2 flex items-baseline justify-between px-1">
                          <span className="text-xs text-muted-foreground">{TH_DAYS_SHORT[dt.getDay()]}</span>
                          <span className={cn("tabular text-base font-bold", d === today && "text-primary")}>{dt.getDate()}</span>
                        </button>
                        <div className="flex flex-1 flex-col gap-2">
                          {list.map((s) => (
                            <div
                              key={s.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => setSelectedId(s.id)}
                              onKeyDown={(e) => e.key === "Enter" && setSelectedId(s.id)}
                              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                              onDrop={(e) => dropOnSession(e, s.id)}
                              className={cn(
                                "cursor-pointer rounded-lg border-l-[3px] p-2 text-left transition hover:shadow-card",
                                CAT_STYLE[s.category].chip,
                                selectedId === s.id && "ring-2 ring-primary",
                              )}
                            >
                              <p className="text-xs font-semibold leading-tight">{s.title}</p>
                              <p className="text-[10px] text-muted-foreground">{sessionMinutes(s.items)} นาที · {s.items.length} ท่า</p>
                              <ul className="mt-1.5 space-y-0.5">
                                {s.items.slice(0, 4).map((it) => (
                                  <li key={it.uid} className="truncate text-[10px] text-foreground/80">• {EXERCISES.find((x) => x.id === it.exerciseId)?.name} <span className="text-muted-foreground">{it.sets}×{it.reps}</span></li>
                                ))}
                                {s.items.length > 4 && <li className="text-[10px] text-muted-foreground">+{s.items.length - 4} ท่า</li>}
                              </ul>
                            </div>
                          ))}
                          <button
                            onClick={() => createOn(d)}
                            className="mt-auto flex items-center justify-center gap-1 rounded-lg border border-dashed py-2 text-[11px] text-muted-foreground transition hover:border-primary hover:text-primary"
                          >
                            <Plus className="size-3" /> เซสชัน
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {view === "month" && (
              <div>
                <div className="grid grid-cols-7 gap-1.5 pb-1.5">
                  {[1, 2, 3, 4, 5, 6, 0].map((i) => <p key={i} className="text-center text-xs text-muted-foreground">{TH_DAYS_SHORT[i]}</p>)}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {monthGrid(anchor).map((d) => {
                    const list = sessions.filter((s) => s.date === d);
                    const inMonth = sameMonth(d, anchor);
                    return (
                      <div
                        key={d}
                        {...dayZoneProps(d)}
                        onClick={() => { setAnchor(d); setView("day"); }}
                        className={cn(
                          "min-h-20 cursor-pointer rounded-lg border p-1.5 transition hover:border-primary/50",
                          inMonth ? "bg-card" : "bg-muted/40 text-muted-foreground",
                          d === today && "border-primary",
                          overDate === d && "border-primary bg-secondary",
                        )}
                      >
                        <p className={cn("tabular text-xs font-semibold", d === today && "text-primary")}>{fromISO(d).getDate()}</p>
                        <div className="mt-1 space-y-1">
                          {list.slice(0, 2).map((s) => (
                            <p key={s.id} className={cn("truncate rounded px-1 py-0.5 text-[10px] font-medium", CAT_STYLE[s.category].soft, CAT_STYLE[s.category].text)}>{s.title}</p>
                          ))}
                          {list.length > 2 && <p className="text-[10px] text-muted-foreground">+{list.length - 2}</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">ลากท่ามาวางบนวันเพื่อสร้างเซสชัน หรือคลิกวันเพื่อแก้ไขแบบรายวัน</p>
              </div>
            )}

            {view === "day" && (
              <div {...dayZoneProps(anchor)} className={cn("rounded-xl border-2 border-dashed p-4 text-center text-sm text-muted-foreground transition", overDate === anchor && "border-primary bg-secondary text-primary")}>
                {sessions.filter((s) => s.date === anchor).length === 0 ? "วันนี้ยังว่าง — ลากท่ามาวางเพื่อสร้างเซสชัน" : "ลากท่ามาวางที่นี่เพื่อสร้างอีกเซสชันในวันเดียวกัน"}
                <div className="mt-3">
                  <Button variant="soft" size="sm" onClick={() => createOn(anchor)}><Plus /> เพิ่มเซสชันวันนี้</Button>
                </div>
              </div>
            )}
          </section>

          {view === "day"
            ? sessions.filter((s) => s.date === anchor).map((s) => <SessionEditor key={s.id} session={s} />)
            : selected
              ? <SessionEditor session={selected} />
              : (
                <div className="surface-card flex flex-col items-center gap-2 p-10 text-center">
                  <p className="font-semibold">ยังไม่ได้เลือกเซสชัน</p>
                  <p className="text-sm text-muted-foreground">คลิกเซสชันในตารางด้านบนเพื่อปรับเซ็ต ครั้ง และเวลาพัก</p>
                </div>
              )}
        </div>
      </div>
    </div>
  );
}
