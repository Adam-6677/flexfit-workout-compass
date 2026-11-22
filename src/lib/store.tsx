import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { addDays, startOfWeek, todayISO } from "./dates";
import { getExercise, type Category } from "./exercises";
import {
  makeItem,
  repeatFromHistory,
  rescheduleToNextRestDay,
  sessionMinutes,
  skipDay as skipDayLogic,
  swapItemExercise,
  uid,
  type HistoryEntry,
  type Session,
  type SessionItem,
} from "./workout-logic";

export interface Plan {
  name: string;
  startDate: string;
  weeks: number;
}

export interface AppState {
  plan: Plan;
  sessions: Session[];
  history: HistoryEntry[];
}

const STORAGE_KEY = "fitflow-v1";

function seed(): AppState {
  const today = todayISO();
  const planStart = addDays(startOfWeek(today), -7);
  const s = (offset: number, title: string, category: Category, time: string, ids: [string, Partial<SessionItem>?][], status: Session["status"] = "planned"): Session => ({
    id: uid("ss"),
    title,
    date: addDays(today, offset),
    time,
    category,
    source: "manual",
    status,
    items: ids.map(([id, o]) => makeItem(id, o)),
  });
  const fullBody: [string, Partial<SessionItem>?][] = [["cat-cow", { isMain: false }], ["bw-squat"], ["knee-push-up", { isMain: true }], ["band-row"], ["glute-bridge"], ["plank", { isMain: false }]];
  const cardioCore: [string, Partial<SessionItem>?][] = [["worlds-greatest", { isMain: false }], ["jumping-jack", { isMain: true }], ["high-knees", { isMain: true }], ["dead-bug", { isMain: true }], ["plank", { isMain: false }]];
  const mobility: [string, Partial<SessionItem>?][] = [["cat-cow", { isMain: true }], ["worlds-greatest", { isMain: true }], ["hip-flexor", { isMain: true }], ["childs-pose", { isMain: false }]];

  const sessions: Session[] = [
    s(-2, "Lower Body", "strength", "07:30", [["bw-squat"], ["lunge"], ["glute-bridge"]], "done"),
    s(0, "Full Body Starter", "strength", "09:00", fullBody),
    s(2, "Cardio & Core", "cardio", "18:30", cardioCore),
    s(4, "Mobility Recovery", "mobility", "เลือกเวลา", mobility),
    s(7, "Full Body Starter", "strength", "09:00", fullBody),
    s(9, "Cardio & Core", "cardio", "18:30", cardioCore),
    s(11, "Mobility Recovery", "mobility", "เลือกเวลา", mobility),
  ];

  const past: [number, string, Category, string[], number?][] = [
    [-2, "Lower Body", "strength", ["bw-squat", "lunge", "glute-bridge"]],
    [-4, "Cardio & Core", "cardio", ["jumping-jack", "high-knees", "dead-bug", "plank"]],
    [-6, "Full Body Starter", "strength", ["bw-squat", "knee-push-up", "band-row", "glute-bridge"]],
    [-8, "Mobility Recovery", "mobility", ["cat-cow", "worlds-greatest", "hip-flexor", "childs-pose"], 1],
    [-9, "Quick HIIT 15", "cardio", ["jumping-jack", "squat-thrust", "slow-climber"]],
    [-11, "Upper Strength", "strength", ["knee-push-up", "band-row", "band-pull-apart"]],
    [-13, "Cardio & Core", "cardio", ["step-jack", "high-knees", "dead-bug"]],
    [-15, "Full Body Starter", "strength", ["bw-squat", "knee-push-up", "band-row", "glute-bridge"]],
    [-18, "Mobility Recovery", "mobility", ["cat-cow", "hip-flexor", "childs-pose"], 1],
    [-20, "Lower Body", "strength", ["box-squat", "lunge", "glute-bridge"]],
    [-22, "Cardio & Core", "cardio", ["march", "step-jack", "knee-plank"]],
    [-25, "Full Body Starter", "strength", ["box-squat", "incline-push-up", "band-row"]],
    [-27, "Mobility Recovery", "mobility", ["cat-cow", "worlds-greatest", "childs-pose"], 1],
    [-30, "Full Body Starter", "strength", ["box-squat", "incline-push-up", "glute-bridge"]],
  ];
  const history: HistoryEntry[] = past.map(([offset, title, category, ids, sets]) => {
    const items = ids.map((id, n) => {
      const e = getExercise(id);
      const st = sets ?? e.defaultSets;
      return { exerciseId: id, sets: st, reps: e.defaultReps, restSec: e.defaultRest, setsDone: n === ids.length - 1 && offset % 3 === 0 ? st - 1 : st };
    });
    const mins = sessionMinutes(items.map((i) => ({ ...i, uid: "x", isMain: true })));
    return {
      id: uid("h"),
      date: addDays(today, offset),
      title,
      category,
      durationMin: mins,
      source: offset === -9 ? "auto" : "manual",
      items,
      ...(offset === -6 ? { swaps: [{ from: "push-up", to: "knee-push-up" }] } : {}),
    };
  });

  return { plan: { name: "แผนเริ่มต้น 8 สัปดาห์", startDate: planStart, weeks: 8 }, sessions, history };
}

interface Actions {
  addSession: (date: string, init?: Partial<Session>) => Session;
  updateSession: (id: string, patch: Partial<Session>) => void;
  removeSession: (id: string) => void;
  addItem: (sessionId: string, exerciseId: string, index?: number) => void;
  moveItem: (fromSessionId: string, itemUid: string, toSessionId: string, index?: number) => void;
  updateItem: (sessionId: string, itemUid: string, patch: Partial<SessionItem>) => void;
  removeItem: (sessionId: string, itemUid: string) => void;
  swapItem: (sessionId: string, itemUid: string, newExerciseId: string) => void;
  reschedule: (sessionId: string) => Session | undefined;
  skipDay: (date: string) => number;
  setCrunch: (sessionId: string, crunch: 10 | 15 | null) => void;
  applyPlan: (sessions: Session[]) => void;
  repeatWorkout: (historyId: string, date: string) => Session | undefined;
  completeSession: (sessionId: string, entry: Omit<HistoryEntry, "id">) => void;
  reset: () => void;
}

type Store = { state: AppState; ready: boolean } & Actions;

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setStateRaw] = useState<AppState | null>(null);
  const stateRef = useRef<AppState | null>(null);
  const setState = useCallback((next: AppState) => {
    stateRef.current = next;
    setStateRaw(next);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      setState(raw ? (JSON.parse(raw) as AppState) : seed());
    } catch {
      setState(seed());
    }
  }, [setState]);

  useEffect(() => {
    if (state) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Apply changes synchronously so actions can return what they created.
  const mutate = useCallback(
    (fn: (s: AppState) => AppState) => {
      const cur = stateRef.current;
      if (cur) setState(fn(cur));
    },
    [setState],
  );

  const mapSession = useCallback(
    (id: string, fn: (s: Session) => Session) =>
      mutate((st) => ({ ...st, sessions: st.sessions.map((s) => (s.id === id ? fn(s) : s)) })),
    [mutate],
  );

  const actions = useMemo<Actions>(
    () => ({
      addSession: (date, init) => {
        const session: Session = {
          id: uid("ss"),
          title: "เซสชันใหม่",
          date,
          category: "strength",
          source: "manual",
          status: "planned",
          items: [],
          ...init,
        };
        mutate((st) => ({ ...st, sessions: [...st.sessions, session] }));
        return session;
      },
      updateSession: (id, patch) => mapSession(id, (s) => ({ ...s, ...patch })),
      removeSession: (id) => mutate((st) => ({ ...st, sessions: st.sessions.filter((s) => s.id !== id) })),
      addItem: (sessionId, exerciseId, index) =>
        mapSession(sessionId, (s) => {
          const items = [...s.items];
          items.splice(index ?? items.length, 0, makeItem(exerciseId));
          return { ...s, items };
        }),
      moveItem: (fromId, itemUid, toId, index) =>
        mutate((st) => {
          const from = st.sessions.find((s) => s.id === fromId);
          const item = from?.items.find((i) => i.uid === itemUid);
          if (!item) return st;
          return {
            ...st,
            sessions: st.sessions.map((s) => {
              let items = s.items;
              if (s.id === fromId) items = items.filter((i) => i.uid !== itemUid);
              if (s.id === toId) {
                items = [...items];
                items.splice(Math.min(index ?? items.length, items.length), 0, item);
              }
              return items === s.items ? s : { ...s, items };
            }),
          };
        }),
      updateItem: (sessionId, itemUid, patch) =>
        mapSession(sessionId, (s) => ({ ...s, items: s.items.map((i) => (i.uid === itemUid ? { ...i, ...patch } : i)) })),
      removeItem: (sessionId, itemUid) =>
        mapSession(sessionId, (s) => ({ ...s, items: s.items.filter((i) => i.uid !== itemUid) })),
      swapItem: (sessionId, itemUid, newExerciseId) =>
        mapSession(sessionId, (s) => ({ ...s, items: swapItemExercise(s.items, itemUid, newExerciseId) })),
      reschedule: (sessionId) => {
        let moved: Session | undefined;
        mutate((st) => {
          const sessions = rescheduleToNextRestDay(st.sessions, sessionId);
          moved = sessions.find((s) => s.id === sessionId);
          return { ...st, sessions };
        });
        return moved;
      },
      skipDay: (date) => {
        let count = 0;
        mutate((st) => {
          count = st.sessions.filter((s) => s.date === date && s.status === "planned").length;
          return { ...st, sessions: skipDayLogic(st.sessions, date) };
        });
        return count;
      },
      setCrunch: (sessionId, crunch) =>
        mapSession(sessionId, (s) => {
          const next = { ...s };
          if (crunch) next.crunch = crunch;
          else delete next.crunch;
          return next;
        }),
      applyPlan: (incoming) =>
        mutate((st) => {
          const dates = new Set(incoming.map((s) => s.date));
          return {
            ...st,
            sessions: [...st.sessions.filter((s) => !(dates.has(s.date) && s.status === "planned")), ...incoming],
          };
        }),
      repeatWorkout: (historyId, date) => {
        let created: Session | undefined;
        mutate((st) => {
          const entry = st.history.find((h) => h.id === historyId);
          if (!entry) return st;
          created = repeatFromHistory(entry, date);
          return { ...st, sessions: [...st.sessions, created] };
        });
        return created;
      },
      completeSession: (sessionId, entry) =>
        mutate((st) => ({
          ...st,
          sessions: st.sessions.map((s) => (s.id === sessionId ? { ...s, status: "done" } : s)),
          history: [{ ...entry, id: uid("h") }, ...st.history],
        })),
      reset: () => setState(seed()),
    }),
    [mutate, mapSession, setState],
  );

  const value = useMemo<Store | null>(
    () => (state ? { state, ready: true, ...actions } : null),
    [state, actions],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/** Returns null until the saved data has loaded in the browser. */
export function useStore(): Store | null {
  return useContext(StoreContext);
}
