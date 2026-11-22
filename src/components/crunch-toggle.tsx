import { Zap } from "lucide-react";

import { cn } from "@/lib/utils";

const OPTIONS: { value: 10 | 15 | null; label: string }[] = [
  { value: null, label: "ปกติ" },
  { value: 15, label: "15 นาที" },
  { value: 10, label: "10 นาที" },
];

export function CrunchToggle({ value, onChange, tone = "light" }: { value: 10 | 15 | undefined; onChange: (v: 10 | 15 | null) => void; tone?: "light" | "stage" }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn("flex items-center gap-1 text-xs font-semibold", tone === "stage" ? "text-stage-muted" : "text-muted-foreground")}>
        <Zap className="size-3.5" /> Time-Crunch
      </span>
      <div className={cn("inline-flex rounded-lg p-0.5", tone === "stage" ? "bg-stage-raised" : "bg-muted")}>
        {OPTIONS.map((o) => {
          const active = (value ?? null) === o.value;
          return (
            <button
              key={o.label}
              type="button"
              onClick={() => onChange(o.value)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition",
                active
                  ? o.value
                    ? "bg-warning text-foreground shadow-sm"
                    : tone === "stage" ? "bg-stage text-stage-foreground" : "bg-card text-foreground shadow-sm"
                  : tone === "stage" ? "text-stage-muted hover:text-stage-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
