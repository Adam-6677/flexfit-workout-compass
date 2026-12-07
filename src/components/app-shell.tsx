import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight, Bell, CalendarDays, Search, Settings } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { formatThaiDate, todayISO } from "@/lib/dates";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "ตารางของฉัน", short: "ตาราง", icon: CalendarDays },
] as const;

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
        <ArrowUpRight className="size-5" strokeWidth={2.5} />
      </span>
      <span className="font-display text-xl font-bold tracking-tight">FitFlow</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [today, setToday] = useState("");
  useEffect(() => setToday(formatThaiDate(todayISO())), []);

  if (pathname.startsWith("/player")) return <>{children}</>;

  const isActive = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <div className="flex min-h-screen w-full">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-sidebar px-4 py-6 lg:flex">
        <div className="px-2"><Brand /></div>
        <p className="eyebrow mt-10 mb-3 px-3">Workspace</p>
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive(n.to) ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-muted",
              )}
            >
              <n.icon className="size-[18px]" />
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto border-t pt-4">
          <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-sidebar-foreground hover:bg-muted">
            <Settings className="size-[18px]" /> ตั้งค่า
          </button>
          <div className="mt-3 flex items-center gap-3 px-2">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">N</span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">Nitipong R.</p>
              <p className="text-xs text-muted-foreground">เลเวล 8 · Active Explorer</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-card/90 px-4 backdrop-blur sm:px-8">
          <div className="lg:hidden"><Brand /></div>
          <form
            className="relative hidden max-w-md flex-1 sm:block"
            onSubmit={(e) => {
              e.preventDefault();
              const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
              void navigate({ to: "/builder", search: q ? { q } : {} });
            }}
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              name="q"
              placeholder="ค้นหาท่าออกกำลังกายในคลัง…"
              className="h-10 w-full rounded-xl border bg-background pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </form>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground md:inline">{today}</span>
            <button aria-label="การแจ้งเตือน" className="relative flex size-10 items-center justify-center rounded-xl border bg-card hover:bg-muted">
              <Bell className="size-4" />
              <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-core" />
            </button>
            <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">N</span>
          </div>
        </header>

        <main className="flex-1 px-4 pb-10 pt-6 sm:px-8 lg:pb-10">{children}</main>
      </div>

    </div>
  );
}
