import { addDays } from "./dates";
import {
  EXERCISES,
  findExercise,
  getExercise,
  type Category,
  type Equipment,
  type Exercise,
  type Level,
} from "./exercises";

export interface SessionItem {
  uid: string;
  exerciseId: string;
  sets: number;
  /** reps, or seconds for timed exercises */
  reps: number;
  restSec: number;
  /** main lifts survive Time-Crunch mode; accessories are cut */
  isMain: boolean;
}

export type SessionSource = "manual" | "auto" | "repeat";
export type SessionStatus = "planned" | "done";

export interface Session {
  id: string;
  title: string;
  date: string;
  time?: string;
  category: Category;
  source: SessionSource;
  status: SessionStatus;
  items: SessionItem[];
  /** when set, the player runs the Time-Crunch version capped at this many minutes */
  crunch?: 10 | 15;
  /** original date when the session was moved by Skip/Reschedule */
  movedFrom?: string;
}

export interface HistoryItem {
  exerciseId: string;
  sets: number;
  reps: number;
  restSec: number;
  setsDone: number;
}

export interface HistoryEntry {
  id: string;
  date: string;
  title: string;
  category: Category;
  durationMin: number;
  source: SessionSource;
  items: HistoryItem[];
  swaps?: { from: string; to: string }[];
}

let counter = 0;
export function uid(prefix = "id"): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function makeItem(exerciseId: string, overrides: Partial<SessionItem> = {}): SessionItem {
  const e = getExercise(exerciseId);
  return {
    uid: uid("it"),
    exerciseId,
    sets: e.defaultSets,
    reps: e.defaultReps,
    restSec: e.defaultRest,
    isMain: e.category === "strength" || (e.category === "cardio" && e.level === "intermediate"),
    ...overrides,
  };
}

const TRANSITION_SEC = 15;

export function itemSeconds(item: Pick<SessionItem, "exerciseId" | "sets" | "reps" | "restSec">): number {
  const e = findExercise(item.exerciseId);
  if (!e) return 0;
  const work = e.mode === "time" ? item.reps : item.reps * e.secPerRep;
  return item.sets * work + Math.max(0, item.sets - 1) * item.restSec + TRANSITION_SEC;
}

export function sessionSeconds(items: SessionItem[]): number {
  return items.reduce((sum, it) => sum + itemSeconds(it), 0);
}

export function sessionMinutes(items: SessionItem[]): number {
  return Math.max(1, Math.round(sessionSeconds(items) / 60));
}

/**
 * Time-Crunch Mode: keep only main exercises, trim sets and rest
 * until the session fits within `targetMin` minutes.
 */
export function applyTimeCrunch(items: SessionItem[], targetMin: 10 | 15 = 15): SessionItem[] {
  const target = targetMin * 60;
  let main = items.filter((i) => i.isMain);
  if (main.length === 0) main = items.slice(0, 3);
  let out = main.map((i) => ({ ...i, sets: Math.min(i.sets, 2), restSec: Math.min(i.restSec, 30) }));

  while (sessionSeconds(out) > target) {
    const biggest = out.reduce<SessionItem | null>(
      (best, i) => (i.sets > 1 && (!best || itemSeconds(i) > itemSeconds(best)) ? i : best),
      null,
    );
    if (biggest) {
      out = out.map((i) => (i.uid === biggest.uid ? { ...i, sets: i.sets - 1 } : i));
      continue;
    }
    if (out.length > 1) {
      out = out.slice(0, -1);
      continue;
    }
    // single item, single set — shorten the work itself
    const only = out[0];
    if (!only) break;
    out = [{ ...only, reps: Math.max(1, Math.floor(only.reps * 0.8)) }];
  }
  return out;
}

/**
 * Skip/Reschedule: move a session to the next rest day (a day with no other session)
 * so workload never stacks two sessions on the same day.
 */
export function rescheduleToNextRestDay(sessions: Session[], sessionId: string, maxDays = 21): Session[] {
  const target = sessions.find((s) => s.id === sessionId);
  if (!target) return sessions;
  const busy = new Set(sessions.filter((s) => s.id !== sessionId).map((s) => s.date));
  let next = addDays(target.date, 1);
  for (let i = 0; i < maxDays && busy.has(next); i++) next = addDays(next, 1);
  return sessions.map((s) =>
    s.id === sessionId ? { ...s, date: next, movedFrom: s.movedFrom ?? s.date } : s,
  );
}

/** Skip a whole day: every planned session on that date moves to its own next rest day. */
export function skipDay(sessions: Session[], date: string): Session[] {
  let out = sessions;
  const ids = sessions.filter((s) => s.date === date && s.status === "planned").map((s) => s.id);
  for (const id of ids) out = rescheduleToNextRestDay(out, id);
  return out;
}

/** Swap options: the exercise's listed easier alternatives, then same-category beginner moves. */
export function getSwapOptions(exerciseId: string, limit = 4): Exercise[] {
  const e = findExercise(exerciseId);
  if (!e) return [];
  const listed = e.alternatives.map(findExercise).filter((x): x is Exercise => !!x);
  const muscles = e.muscle.split(" · ");
  const similar = EXERCISES.filter(
    (x) =>
      x.id !== e.id &&
      x.category === e.category &&
      x.level === "beginner" &&
      (x.equipment === "none" || x.equipment === e.equipment) &&
      muscles.some((m) => x.muscle.includes(m)) &&
      !listed.some((l) => l.id === x.id),
  );
  return [...listed, ...similar].slice(0, limit);
}

export function swapItemExercise(items: SessionItem[], itemUid: string, newExerciseId: string): SessionItem[] {
  const e = getExercise(newExerciseId);
  return items.map((i) =>
    i.uid === itemUid
      ? { ...i, exerciseId: newExerciseId, reps: e.mode === getExercise(i.exerciseId).mode ? i.reps : e.defaultReps }
      : i,
  );
}

/** Repeat Past Workout: clone a history entry into a fresh planned session on `date`. */
export function repeatFromHistory(entry: HistoryEntry, date: string): Session {
  return {
    id: uid("ss"),
    title: entry.title,
    date,
    category: entry.category,
    source: "repeat",
    status: "planned",
    items: entry.items.map((h) => makeItem(h.exerciseId, { sets: h.sets, reps: h.reps, restSec: h.restSec })),
  };
}

// ---------- Auto-generated routine ----------

export type Goal = "fatloss" | "strength" | "mobility" | "general";

export const GOAL_LABEL: Record<Goal, string> = {
  fatloss: "ลดไขมัน",
  strength: "เพิ่มความแข็งแรง",
  mobility: "ความยืดหยุ่น",
  general: "สุขภาพทั่วไป",
};

export interface GenerateOptions {
  goal: Goal;
  level: Level;
  minutes: number;
  equipment: Equipment[];
  /** 0 = today only */
  weeks: 0 | 1 | 2;
  daysPerWeek: number;
  startDate: string;
}

const DAY_OFFSETS: Record<number, number[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
};

interface Template {
  title: string;
  category: Category;
  main: Category[];
  muscles?: string[];
}

const TEMPLATES: Record<Goal, Template[]> = {
  fatloss: [
    { title: "Full Body Burn", category: "cardio", main: ["strength", "cardio", "strength", "cardio"] },
    { title: "Cardio & Core", category: "cardio", main: ["cardio", "cardio", "core"] },
    { title: "Lower Body Sweat", category: "strength", main: ["strength", "cardio", "strength"], muscles: ["ขา", "ก้น", "สะโพก"] },
  ],
  strength: [
    { title: "Upper Strength", category: "strength", main: ["strength", "strength", "strength"], muscles: ["อก", "หลัง", "ไหล่", "แขน"] },
    { title: "Lower Strength", category: "strength", main: ["strength", "strength", "strength"], muscles: ["ขา", "ก้น", "สะโพก", "หลังขา"] },
    { title: "Full Body Strength", category: "strength", main: ["strength", "strength", "core"] },
  ],
  mobility: [
    { title: "Mobility Flow", category: "mobility", main: ["mobility", "mobility", "core"] },
    { title: "Core & Stretch", category: "core", main: ["core", "mobility", "core"] },
  ],
  general: [
    { title: "Full Body Starter", category: "strength", main: ["strength", "strength", "cardio"] },
    { title: "Cardio & Core", category: "cardio", main: ["cardio", "core", "cardio"] },
    { title: "Mobility Recovery", category: "mobility", main: ["mobility", "core", "mobility"] },
  ],
};

export function exercisePool(level: Level, equipment: Equipment[]): Exercise[] {
  return EXERCISES.filter(
    (e) =>
      (e.equipment === "none" || equipment.includes(e.equipment)) &&
      (level === "intermediate" || e.level === "beginner"),
  );
}

function pick(pool: Exercise[], cat: Category, used: Set<string>, seed: number, muscles?: string[]): Exercise | undefined {
  let candidates = pool.filter((e) => e.category === cat && !used.has(e.id));
  if (muscles) {
    const m = candidates.filter((e) => muscles.some((mu) => e.muscle.includes(mu)));
    if (m.length) candidates = m;
  }
  // prefer equipment-based moves when the user owns equipment
  candidates.sort((a, b) => Number(b.equipment !== "none") - Number(a.equipment !== "none"));
  if (!candidates.length) return undefined;
  return candidates[seed % candidates.length];
}

export function generateRoutine(opts: GenerateOptions): Session[] {
  const pool = exercisePool(opts.level, opts.equipment);
  const templates = TEMPLATES[opts.goal];
  const dates: string[] =
    opts.weeks === 0
      ? [opts.startDate]
      : Array.from({ length: opts.weeks }, (_, w) =>
          (DAY_OFFSETS[Math.min(6, Math.max(1, opts.daysPerWeek))] ?? [0]).map((o) => addDays(opts.startDate, w * 7 + o)),
        ).flat();

  return dates.map((date, idx) => {
    const tpl = templates[idx % templates.length] as Template;
    const used = new Set<string>();
    const items: SessionItem[] = [];
    const warm = pick(pool, "mobility", used, idx);
    if (warm) {
      used.add(warm.id);
      items.push(makeItem(warm.id, { isMain: false }));
    }
    tpl.main.forEach((cat, j) => {
      const e = pick(pool, cat, used, idx + j * 3, tpl.muscles);
      if (!e) return;
      used.add(e.id);
      const sets = opts.level === "beginner" ? Math.min(e.defaultSets, 3) : e.defaultSets + (e.category === "strength" ? 1 : 0);
      items.push(makeItem(e.id, { isMain: true, sets }));
    });
    const finisher = pick(pool, "core", used, idx + 1);
    if (finisher) {
      used.add(finisher.id);
      items.push(makeItem(finisher.id, { isMain: false }));
    }
    const fitted = fitToMinutes(items, opts.minutes);
    return {
      id: uid("ss"),
      title: tpl.title,
      date,
      category: tpl.category,
      source: "auto" as const,
      status: "planned" as const,
      items: fitted,
    };
  });
}

/** Trim accessories, then sets, until the session fits within `minutes`. */
export function fitToMinutes(items: SessionItem[], minutes: number): SessionItem[] {
  const target = minutes * 60;
  let out = [...items];
  while (sessionSeconds(out) > target) {
    const accessoryIdx = out.map((i) => i.isMain).lastIndexOf(false);
    if (accessoryIdx >= 0) {
      out.splice(accessoryIdx, 1);
      continue;
    }
    const maxSets = Math.max(...out.map((i) => i.sets));
    if (maxSets > 1) {
      const k = out.findIndex((i) => i.sets === maxSets);
      out = out.map((i, n) => (n === k ? { ...i, sets: i.sets - 1 } : i));
      continue;
    }
    if (out.length > 1) {
      out = out.slice(0, -1);
      continue;
    }
    break;
  }
  return out;
}

/** Items the player actually runs: the Time-Crunch version when enabled. */
export function effectiveItems(session: Pick<Session, "items" | "crunch">): SessionItem[] {
  return session.crunch ? applyTimeCrunch(session.items, session.crunch) : session.items;
}

export const SOURCE_LABEL: Record<SessionSource, string> = {
  manual: "จัดเอง",
  auto: "ระบบจัดให้",
  repeat: "ทำซ้ำจากประวัติ",
};
