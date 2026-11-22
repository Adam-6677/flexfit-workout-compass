import type { DragEvent } from "react";

const EX = "application/x-fitflow-exercise";
const ITEM = "application/x-fitflow-item";

export type DragPayload =
  | { kind: "exercise"; exerciseId: string }
  | { kind: "item"; sessionId: string; itemUid: string };

export function dragExercise(e: DragEvent, exerciseId: string) {
  e.dataTransfer.setData(EX, exerciseId);
  e.dataTransfer.setData("text/plain", exerciseId);
  e.dataTransfer.effectAllowed = "copyMove";
}

export function dragItem(e: DragEvent, sessionId: string, itemUid: string) {
  e.stopPropagation();
  e.dataTransfer.setData(ITEM, JSON.stringify({ sessionId, itemUid }));
  e.dataTransfer.effectAllowed = "move";
}

export function readDrop(e: DragEvent): DragPayload | null {
  const item = e.dataTransfer.getData(ITEM);
  if (item) {
    try {
      const p = JSON.parse(item) as { sessionId: string; itemUid: string };
      return { kind: "item", ...p };
    } catch {
      return null;
    }
  }
  const ex = e.dataTransfer.getData(EX);
  return ex ? { kind: "exercise", exerciseId: ex } : null;
}
