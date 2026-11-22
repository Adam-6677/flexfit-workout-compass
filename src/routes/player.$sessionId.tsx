import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRightLeft, Check, ChevronRight, Pause, Play, Plus, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { CrunchToggle } from "@/components/crunch-toggle";
import { ExerciseVisual, LoadingState } from "@/components/fit-ui";
import { SwapDialog } from "@/components/swap-dialog";
import { Button } from "@/components/ui/button";
import { todayISO } from "@/lib/dates";
import { getExercise } from "@/lib/exercises";
import { sounds, unlockAudio } from "@/lib/sound";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { effectiveItems, sessionMinutes } from "@/lib/workout-logic";

export const Route = createFileRoute("/player/$sessionId")({
  head: () => ({
    meta: [
      { title: "เครื่องเล่นนำการออกกำลังกาย — FitFlow" },
      { name: "description", content: "จับเวลาเซ็ตและเวลาพักพร้อมเสียงสัญญาณ จังหวะท่าและการหายใจ และสลับท่าทางเลือกได้ระหว่างฝึก" },
      { property: "og:title", content: "เครื่องเล่นนำการออกกำลังกาย — FitFlow" },
      { property: "og:description", content: "เครื่องเล่นนำการฝึกพร้อมเสียงนับถอยหลังและสลับท่า" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlayerPage,
});

type Phase = "ready" | "countdown" | "work" | "rest" | "done";
const TEMPO_LABEL = ["ลง", "ค้าง", "ขึ้น"];

function fmt(sec: number) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function PlayerPage() {
  const { sessionId } = Route.useParams();
  const store = useStore();
  const navigate = useNavigate();

  const [phase, setPhase] = useState<Phase>("ready");
  const [itemIdx, setItemIdx] = useState(0);
  const [setNo, setSetNo] = useState(1);
  const [remaining, setRemaining] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [total, setTotal] = useState(0);
  const [paused, setPaused] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [swapOpen, setSwapOpen] = useState(false);
  const [setsDone, setSetsDone] = useState<Record<string, number>>({});
  const [swaps, setSwaps] = useState<{ from: string; to: string }[]>([]);
  const savedRef = useRef(false);

  const session = store?.state.sessions.find((s) => s.id === sessionId);
  const items = session ? effectiveItems(session) : [];
  const item = items[Math.min(itemIdx, Math.max(0, items.length - 1))];
  const ex = item ? getExercise(item.exerciseId) : null;
  // during rest the upcoming move is shown (next set of the same move, or the next move)
  const restIsBetweenItems = phase === "rest" && item && setNo > item.sets;
  const nextItem = restIsBetweenItems ? items[itemIdx + 1] : item;
  const shownItem = phase === "rest" ? nextItem ?? item : item;
  const shownEx = shownItem ? getExercise(shownItem.exerciseId) : ex;

  const repDur = ex ? Math.max(1, ex.tempo[0] + ex.tempo[1] + ex.tempo[2]) || ex.secPerRep : 1;
  const totalSets = items.reduce((n, i) => n + i.sets, 0);
  const doneSets = Object.values(setsDone).reduce((a, b) => a + b, 0);

  const play = (fn: () => void) => soundOn && fn();

  const startWork = () => {
    if (!ex || !item) return;
    setElapsed(0);
    setRemaining(ex.mode === "time" ? item.reps : item.reps * repDur);
    setPhase("work");
    play(sounds.go);
  };

  const finishSet = () => {
    if (!item) return;
    setSetsDone((d) => ({ ...d, [item.uid]: (d[item.uid] ?? 0) + 1 }));
    const lastSet = setNo >= item.sets;
    const lastItem = itemIdx >= items.length - 1;
    if (lastSet && lastItem) {
      setPhase("done");
      play(sounds.done);
      return;
    }
    setSetNo((n) => n + 1);
    setRemaining(lastSet ? Math.max(15, item.restSec) : item.restSec);
    setPhase("rest");
  };

  const endRest = () => {
    if (!item) return;
    if (setNo > item.sets) {
      setItemIdx((i) => i + 1);
      setSetNo(1);
    }
    setPhase("countdown");
    setRemaining(3);
  };

  // master clock
  useEffect(() => {
    if (paused || phase === "ready" || phase === "done") return;
    const t = setInterval(() => {
      setTotal((x) => x + 1);
      setRemaining((r) => r - 1);
      setElapsed((e) => e + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [paused, phase]);

  // phase transitions + audio cues
  useEffect(() => {
    if (phase === "countdown") {
      if (remaining <= 0) startWork();
      else play(sounds.tick);
    } else if (phase === "rest") {
      if (remaining <= 0) endRest();
      else if (remaining <= 3) play(sounds.tick);
    } else if (phase === "work") {
      if (remaining <= 0) finishSet();
      else if (ex?.mode === "time" && remaining <= 3) play(sounds.tick);
      else if (ex?.mode === "reps" && elapsed > 0) {
        const within = elapsed % repDur;
        const [a, b] = ex.tempo;
        if (within === 0 || within === a || within === a + b) play(sounds.tempo);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  // save to history once finished
  useEffect(() => {
    if (phase !== "done" || !session || savedRef.current || !store) return;
    savedRef.current = true;
    store.completeSession(session.id, {
      date: todayISO(),
      title: session.title,
      category: session.category,
      durationMin: Math.max(1, Math.round(total / 60)),
      source: session.source,
      items: items.map((i) => ({ exerciseId: i.exerciseId, sets: i.sets, reps: i.reps, restSec: i.restSec, setsDone: setsDone[i.uid] ?? 0 })),
      ...(swaps.length ? { swaps } : {}),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (!store) return <div className="min-h-screen bg-stage"><LoadingState /></div>;
  if (!session || !item || !ex || !shownEx || !shownItem) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gradient-stage p-6 text-center text-stage-foreground">
        <p className="font-display text-xl font-bold">ไม่พบเซสชันนี้ หรือยังไม่มีท่า</p>
        <Button asChild variant="stage"><Link to="/">กลับหน้าตาราง</Link></Button>
      </div>
    );
  }

  const repNow = Math.min(item.reps, Math.floor(elapsed / repDur) + 1);
  const within = elapsed % repDur;
  const tempoIdx = within < ex.tempo[0] ? 0 : within < ex.tempo[0] + ex.tempo[1] ? 1 : 2;
  const breath =
    phase === "rest" ? "หายใจลึกๆ ผ่อนคลาย"
      : phase === "work" && ex.mode === "reps" ? (tempoIdx === 2 ? "หายใจออก" : "หายใจเข้า")
      : Math.floor(elapsed / 4) % 2 === 0 ? "หายใจเข้า" : "หายใจออก";
  const workTotal = ex.mode === "time" ? item.reps : item.reps * repDur;
  const ringProgress = phase === "work" ? 1 - remaining / workTotal : phase === "rest" ? remaining / Math.max(1, shownItem.restSec || 15) : 0;

  return (
    <div className="flex min-h-screen flex-col bg-gradient-stage text-stage-foreground">
      {/* Top bar */}
      <header className="flex items-center gap-3 px-4 py-4 sm:px-8">
        <Button asChild variant="stage" size="icon" aria-label="ออกจากเครื่องเล่น"><Link to="/"><X /></Link></Button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display font-semibold">{session.title}{session.crunch && <span className="ml-2 text-xs text-warning">⚡ โหมดด่วน {session.crunch} นาที</span>}</p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-stage-raised">
            <div className="h-full rounded-full bg-gradient-primary transition-all" style={{ width: `${(doneSets / Math.max(1, totalSets)) * 100}%` }} />
          </div>
        </div>
        <span className="tabular hidden text-sm text-stage-muted sm:block">{fmt(total)}</span>
        <Button variant="stage" size="icon" aria-label={soundOn ? "ปิดเสียง" : "เปิดเสียง"} onClick={() => setSoundOn((s) => !s)}>
          {soundOn ? <Volume2 /> : <VolumeX />}
        </Button>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 pb-8 sm:px-8 lg:grid-cols-[1fr_300px]">
        <main className="flex flex-col items-center justify-center text-center">
          {phase === "ready" && (
            <div className="flex flex-col items-center">
              <ExerciseVisual exercise={ex} size="lg" tone="stage" />
              <p className="eyebrow mt-8 text-stage-muted">พร้อมเริ่ม</p>
              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{session.title}</h1>
              <p className="mt-2 text-stage-muted">{items.length} ท่า · {totalSets} เซ็ต · ประมาณ {sessionMinutes(items)} นาที</p>
              <div className="mt-6"><CrunchToggle tone="stage" value={session.crunch} onChange={(v) => store.setCrunch(session.id, v)} /></div>
              <Button
                variant="hero"
                size="xl"
                className="mt-8 min-w-56"
                onClick={() => {
                  unlockAudio();
                  setPhase("countdown");
                  setRemaining(3);
                }}
              >
                <Play /> เริ่มฝึก
              </Button>
            </div>
          )}

          {phase === "countdown" && (
            <div className="flex flex-col items-center">
              <p className="text-stage-muted">เตรียมตัว · {ex.name}</p>
              <p key={remaining} className="tabular mt-4 text-[9rem] font-bold leading-none animate-in zoom-in-50 duration-300">{Math.max(1, remaining)}</p>
            </div>
          )}

          {(phase === "work" || phase === "rest") && (
            <div className="flex w-full flex-col items-center">
              <p className={cn("rounded-full px-3 py-1 text-xs font-semibold", phase === "work" ? "bg-primary text-primary-foreground" : "bg-cardio text-foreground")}>
                {phase === "work" ? `เซ็ต ${setNo} / ${item.sets}` : restIsBetweenItems ? "พัก · ต่อไปท่าใหม่" : `พักก่อนเซ็ต ${setNo}`}
              </p>
              <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{phase === "rest" ? `ถัดไป: ${shownEx.name}` : ex.name}</h1>
              <p className="mt-1 text-sm text-stage-muted">{shownEx.cue}</p>

              <div className="relative mt-6 flex items-center justify-center">
                <svg className="absolute size-64 -rotate-90 sm:size-72" viewBox="0 0 100 100" aria-hidden>
                  <circle cx="50" cy="50" r="46" fill="none" strokeWidth="3" className="stroke-stage-raised" />
                  <circle
                    cx="50" cy="50" r="46" fill="none" strokeWidth="3" strokeLinecap="round"
                    className={cn("transition-all duration-1000 ease-linear", phase === "work" ? "stroke-primary-glow" : "stroke-cardio")}
                    strokeDasharray={289}
                    strokeDashoffset={289 * (1 - Math.min(1, Math.max(0, ringProgress)))}
                  />
                </svg>
                <div className="flex size-64 flex-col items-center justify-center sm:size-72">
                  {phase === "rest" ? (
                    <>
                      <span className="absolute size-40 rounded-full bg-cardio/15 animate-breathe" />
                      <span className="tabular relative text-6xl font-bold">{fmt(remaining)}</span>
                      <span className="relative mt-1 text-sm text-stage-muted">{breath}</span>
                    </>
                  ) : (
                    <>
                      <ExerciseVisual exercise={ex} size="md" tone="stage" paused={paused} />
                      <span className="tabular mt-3 text-5xl font-bold">
                        {ex.mode === "time" ? fmt(remaining) : <>{repNow}<span className="text-2xl text-stage-muted">/{item.reps}</span></>}
                      </span>
                      <span className="mt-1 text-xs text-stage-muted">{ex.mode === "time" ? "วินาที" : "ครั้ง"} · {breath}</span>
                    </>
                  )}
                </div>
              </div>

              {phase === "work" && ex.mode === "reps" && (
                <div className="mt-6 flex gap-2">
                  {ex.tempo.map((sec, i) => (
                    <div key={i} className={cn("w-20 rounded-xl px-3 py-2 transition", tempoIdx === i ? "bg-primary text-primary-foreground scale-105" : "bg-stage-raised text-stage-muted")}>
                      <p className="text-sm font-semibold">{TEMPO_LABEL[i]}</p>
                      <p className="tabular text-xs">{sec} วิ</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button variant="stageOutline" onClick={() => setSwapOpen(true)}><ArrowRightLeft /> สลับท่าทางเลือก</Button>
                <Button variant="hero" size="iconLg" aria-label={paused ? "เล่นต่อ" : "หยุดชั่วคราว"} onClick={() => setPaused((p) => !p)}>
                  {paused ? <Play /> : <Pause />}
                </Button>
                {phase === "work" ? (
                  <Button variant="stage" onClick={finishSet}><Check /> จบเซ็ตนี้</Button>
                ) : (
                  <>
                    <Button variant="stage" onClick={() => setRemaining((r) => r + 15)}><Plus /> 15 วิ</Button>
                    <Button variant="stage" onClick={endRest}><SkipForward /> ข้ามพัก</Button>
                  </>
                )}
              </div>
            </div>
          )}

          {phase === "done" && (
            <div className="flex flex-col items-center">
              <span className="flex size-24 items-center justify-center rounded-full bg-cardio text-foreground"><Check className="size-12" /></span>
              <h1 className="mt-6 text-3xl font-bold">เยี่ยมมาก! จบเซสชันแล้ว</h1>
              <p className="mt-2 text-stage-muted">{session.title} · {Math.max(1, Math.round(total / 60))} นาที · {doneSets}/{totalSets} เซ็ต</p>
              {swaps.length > 0 && <p className="mt-1 text-sm text-warning">สลับท่า {swaps.length} ครั้ง — บันทึกไว้ในประวัติแล้ว</p>}
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button variant="hero" size="xl" onClick={() => void navigate({ to: "/history" })}>ดูประวัติการฝึก</Button>
                <Button variant="stage" size="xl" onClick={() => void navigate({ to: "/" })}>กลับหน้าตาราง</Button>
              </div>
            </div>
          )}
        </main>

        {/* Up next */}
        <aside className="hidden self-center rounded-2xl bg-stage-raised/60 p-4 lg:block">
          <p className="eyebrow mb-3 text-stage-muted">ลำดับท่า</p>
          <ol className="space-y-1.5">
            {items.map((it, i) => {
              const e = getExercise(it.exerciseId);
              const done = (setsDone[it.uid] ?? 0) >= it.sets;
              const current = i === itemIdx && phase !== "ready" && phase !== "done";
              return (
                <li key={it.uid} className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm", current ? "bg-primary text-primary-foreground" : done ? "text-stage-muted line-through" : "")}>
                  <span className="tabular w-4 text-xs opacity-70">{i + 1}</span>
                  <span className="flex-1 truncate">{e.name}</span>
                  <span className="tabular text-xs opacity-80">{setsDone[it.uid] ?? 0}/{it.sets}</span>
                  {current && <ChevronRight className="size-4" />}
                </li>
              );
            })}
          </ol>
        </aside>
      </div>

      <SwapDialog
        open={swapOpen}
        onOpenChange={setSwapOpen}
        exerciseId={shownItem.exerciseId}
        onSwap={(newId) => {
          setSwaps((s) => [...s, { from: shownItem.exerciseId, to: newId }]);
          store.swapItem(session.id, shownItem.uid, newId);
          setSwapOpen(false);
          toast.success(`สลับเป็น “${getExercise(newId).name}” แล้ว`);
          if (phase === "work") startWork();
        }}
      />
    </div>
  );
}
