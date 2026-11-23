import { describe, expect, it } from "vitest";

import { getExercise } from "../exercises";
import {
  applyTimeCrunch,
  generateRoutine,
  getSwapOptions,
  makeItem,
  repeatFromHistory,
  rescheduleToNextRestDay,
  sessionSeconds,
  skipDay,
  type HistoryEntry,
  type Session,
} from "../workout-logic";

const fullSession = () => [
  makeItem("cat-cow", { isMain: false }),
  makeItem("goblet-squat", { isMain: true, sets: 4 }),
  makeItem("push-up", { isMain: true, sets: 4 }),
  makeItem("db-row", { isMain: true, sets: 4 }),
  makeItem("lunge", { isMain: true, sets: 3 }),
  makeItem("plank", { isMain: false }),
];

const session = (id: string, date: string): Session => ({
  id,
  title: id,
  date,
  category: "strength",
  source: "manual",
  status: "planned",
  items: [makeItem("bw-squat")],
});

describe("Time-Crunch Mode", () => {
  it("fits a session into 15 minutes", () => {
    expect(sessionSeconds(applyTimeCrunch(fullSession(), 15))).toBeLessThanOrEqual(15 * 60);
  });

  it("fits a session into 10 minutes", () => {
    expect(sessionSeconds(applyTimeCrunch(fullSession(), 10))).toBeLessThanOrEqual(10 * 60);
  });

  it("keeps only main exercises (cuts warm-up and accessory sets)", () => {
    const out = applyTimeCrunch(fullSession(), 15);
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((i) => i.isMain)).toBe(true);
  });
});

describe("Skip day / reschedule", () => {
  it("moves a session to the next free (rest) day", () => {
    const sessions = [session("a", "2026-11-23"), session("b", "2026-11-24"), session("c", "2026-11-26")];
    const out = rescheduleToNextRestDay(sessions, "a");
    expect(out.find((s) => s.id === "a")?.date).toBe("2026-11-25");
    expect(out.find((s) => s.id === "a")?.movedFrom).toBe("2026-11-23");
  });

  it("never stacks two sessions on one day when skipping", () => {
    const sessions = [session("a", "2026-11-23"), session("b", "2026-11-24"), session("c", "2026-11-25")];
    const out = skipDay(sessions, "2026-11-23");
    const dates = out.map((s) => s.date);
    expect(new Set(dates).size).toBe(dates.length);
    expect(out.find((s) => s.id === "a")?.date).toBe("2026-11-26");
  });
});

describe("Auto-generated routine", () => {
  it("creates days-per-week × weeks sessions for a 2-week plan", () => {
    const out = generateRoutine({ goal: "general", level: "beginner", minutes: 30, equipment: [], weeks: 2, daysPerWeek: 3, startDate: "2026-11-23" });
    expect(out).toHaveLength(6);
  });

  it("creates a single session for today-only mode", () => {
    const out = generateRoutine({ goal: "fatloss", level: "beginner", minutes: 20, equipment: [], weeks: 0, daysPerWeek: 3, startDate: "2026-11-23" });
    expect(out).toHaveLength(1);
    expect(out[0]?.date).toBe("2026-11-23");
  });

  it("only uses equipment the user owns", () => {
    const out = generateRoutine({ goal: "strength", level: "intermediate", minutes: 45, equipment: ["band"], weeks: 1, daysPerWeek: 3, startDate: "2026-11-23" });
    for (const s of out) for (const i of s.items) expect(["none", "band"]).toContain(getExercise(i.exerciseId).equipment);
  });

  it("gives beginners only beginner exercises", () => {
    const out = generateRoutine({ goal: "fatloss", level: "beginner", minutes: 45, equipment: ["dumbbell", "kettlebell"], weeks: 1, daysPerWeek: 4, startDate: "2026-11-23" });
    for (const s of out) for (const i of s.items) expect(getExercise(i.exerciseId).level).toBe("beginner");
  });

  it("keeps every session within the chosen time", () => {
    const out = generateRoutine({ goal: "general", level: "intermediate", minutes: 20, equipment: ["dumbbell"], weeks: 1, daysPerWeek: 3, startDate: "2026-11-23" });
    for (const s of out) expect(sessionSeconds(s.items)).toBeLessThanOrEqual(20 * 60);
  });
});

describe("Swap exercise", () => {
  it("offers the easier listed alternatives first", () => {
    const ids = getSwapOptions("push-up").map((e) => e.id);
    expect(ids.slice(0, 2)).toEqual(["knee-push-up", "incline-push-up"]);
    expect(ids).not.toContain("push-up");
  });

  it("only suggests moves for the same muscles", () => {
    const ids = getSwapOptions("bw-squat").map((e) => e.id);
    expect(ids).toContain("box-squat");
    expect(ids).not.toContain("knee-push-up");
  });
});

describe("Repeat past workout", () => {
  it("copies a past workout into a planned session for the chosen day", () => {
    const entry: HistoryEntry = {
      id: "h1", date: "2026-11-01", title: "Leg Day", category: "strength", durationMin: 30, source: "manual",
      items: [{ exerciseId: "goblet-squat", sets: 4, reps: 8, restSec: 60, setsDone: 4 }],
    };
    const s = repeatFromHistory(entry, "2026-11-22");
    expect(s.date).toBe("2026-11-22");
    expect(s.status).toBe("planned");
    expect(s.items[0]).toMatchObject({ exerciseId: "goblet-squat", sets: 4, reps: 8, restSec: 60 });
  });
});
