import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Activity, Dumbbell, HeartPulse, Loader2, Move, Wind } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { CATEGORY_LABEL, type Category, type Exercise } from "@/lib/exercises";

export const CAT_STYLE: Record<Category, { chip: string; dot: string; text: string; soft: string; bar: string }> = {
  strength: { chip: "bg-strength-soft border-strength", dot: "bg-strength", text: "text-strength", soft: "bg-strength-soft", bar: "bg-strength" },
  cardio: { chip: "bg-cardio-soft border-cardio", dot: "bg-cardio", text: "text-cardio", soft: "bg-cardio-soft", bar: "bg-cardio" },
  mobility: { chip: "bg-mobility-soft border-mobility", dot: "bg-mobility", text: "text-mobility", soft: "bg-mobility-soft", bar: "bg-mobility" },
  core: { chip: "bg-core-soft border-core", dot: "bg-core", text: "text-core", soft: "bg-core-soft", bar: "bg-core" },
};

export const CAT_ICON: Record<Category, typeof Dumbbell> = {
  strength: Dumbbell,
  cardio: HeartPulse,
  mobility: Wind,
  core: Activity,
};

export function CategoryBadge({ category, className }: { category: Category; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium", CAT_STYLE[category].soft, CAT_STYLE[category].text, className)}>
      <span className={cn("size-1.5 rounded-full", CAT_STYLE[category].dot)} />
      {CATEGORY_LABEL[category]}
    </span>
  );
}

export function PageHeader({ eyebrow, title, description, actions, back }: { back?: boolean; eyebrow: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {back && (
          <Link to="/" className="mb-3 inline-flex items-center gap-1 rounded-lg border bg-card px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground">
            <ChevronLeft className="size-4" /> กลับไปตารางของฉัน
          </Link>
        )}
        <p className="eyebrow mb-1.5">{eyebrow}</p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function LoadingState() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-muted-foreground">
      <Loader2 className="size-5 animate-spin" />
    </div>
  );
}

const DEMO_ANIM: Record<Category, string> = {
  strength: "animate-demo-squat",
  cardio: "animate-demo-bounce",
  mobility: "animate-demo-sway",
  core: "animate-demo-hold",
};

/** Animated demo of a move (stylised, category-driven). */
export function ExerciseVisual({ exercise, size = "md", paused = false, tone = "light" }: { exercise: Exercise; size?: "sm" | "md" | "lg"; paused?: boolean; tone?: "light" | "stage" }) {
  const Icon = CAT_ICON[exercise.category];
  const dims = size === "lg" ? "size-48 sm:size-56" : size === "md" ? "size-24" : "size-10";
  const icon = size === "lg" ? "size-20 sm:size-24" : size === "md" ? "size-10" : "size-5";
  return (
    <div className={cn("relative flex items-center justify-center rounded-full", dims, tone === "stage" ? "bg-stage-raised" : CAT_STYLE[exercise.category].soft)}>
      {size === "lg" && !paused && <span className={cn("absolute inset-0 rounded-full opacity-40 animate-ring-pulse", CAT_STYLE[exercise.category].dot)} />}
      <span className={cn("relative", !paused && DEMO_ANIM[exercise.category])}>
        <Icon className={cn(icon, tone === "stage" ? "text-stage-foreground" : CAT_STYLE[exercise.category].text)} strokeWidth={1.6} />
      </span>
      {size !== "sm" && <Move className="absolute bottom-[12%] right-[14%] size-4 text-muted-foreground/60" />}
    </div>
  );
}

export function Stat({ label, value, unit }: { label: string; value: ReactNode; unit?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2 py-2.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-lg font-bold">
        {value} {unit && <span className="text-sm font-semibold">{unit}</span>}
      </span>
    </div>
  );
}
