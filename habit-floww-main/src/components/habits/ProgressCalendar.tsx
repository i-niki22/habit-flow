import React, { useState, useMemo } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  subMonths,
  addMonths,
  isFuture,
  isToday,
  parseISO,
  isSameMonth,
} from "date-fns";
import { ChevronLeft, ChevronRight, Flame, Trophy, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { HabitLog } from "@/context/HabitsContext";

const DAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

// Fully spelled-out Tailwind colour maps (no dynamic class strings)
const COLOR_COMPLETED: Record<string, string> = {
  green:  "bg-habit-green text-primary-foreground",
  blue:   "bg-habit-blue text-primary-foreground",
  purple: "bg-habit-purple text-primary-foreground",
  orange: "bg-habit-orange text-primary-foreground",
  rose:   "bg-habit-rose text-primary-foreground",
  teal:   "bg-habit-teal text-primary-foreground",
  amber:  "bg-habit-amber text-primary-foreground",
  indigo: "bg-habit-indigo text-primary-foreground",
};

const COLOR_RING: Record<string, string> = {
  green:  "ring-habit-green",
  blue:   "ring-habit-blue",
  purple: "ring-habit-purple",
  orange: "ring-habit-orange",
  rose:   "ring-habit-rose",
  teal:   "ring-habit-teal",
  amber:  "ring-habit-amber",
  indigo: "ring-habit-indigo",
};

const COLOR_TEXT: Record<string, string> = {
  green:  "text-habit-green",
  blue:   "text-habit-blue",
  purple: "text-habit-purple",
  orange: "text-habit-orange",
  rose:   "text-habit-rose",
  teal:   "text-habit-teal",
  amber:  "text-habit-amber",
  indigo: "text-habit-indigo",
};

const COLOR_BG_SOFT: Record<string, string> = {
  green:  "bg-habit-green/10",
  blue:   "bg-habit-blue/10",
  purple: "bg-habit-purple/10",
  orange: "bg-habit-orange/10",
  rose:   "bg-habit-rose/10",
  teal:   "bg-habit-teal/10",
  amber:  "bg-habit-amber/10",
  indigo: "bg-habit-indigo/10",
};

interface ProgressCalendarProps {
  logs: HabitLog[];
  habitId: string;
  habitColor?: string;
  createdAt: string;
  currentStreak: number;
  longestStreak: number;
}

export function ProgressCalendar({
  logs,
  habitId,
  habitColor = "green",
  createdAt,
  currentStreak,
  longestStreak,
}: ProgressCalendarProps) {
  const [viewMonth, setViewMonth] = useState(new Date());

  const habitStart = useMemo(() => parseISO(createdAt), [createdAt]);

  // Build sets for quick lookup
  const completedSet = useMemo(
    () =>
      new Set(
        logs
          .filter((l) => l.habitId === habitId && l.status === "completed")
          .map((l) => l.completedDate)
      ),
    [logs, habitId]
  );

  // Days of the viewed month
  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const leadingBlanks = getDay(monthStart); // Sunday = 0

  const today = new Date();
  const canGoForward = isSameMonth(viewMonth, today)
    ? false
    : addMonths(viewMonth, 1) <= endOfMonth(today);

  // Stats for this month only
  const monthStats = useMemo(() => {
    const pastDaysThisMonth = days.filter(
      (d) => !isFuture(d) && d >= habitStart
    );
    const completedThisMonth = pastDaysThisMonth.filter((d) =>
      completedSet.has(format(d, "yyyy-MM-dd"))
    ).length;
    const missedThisMonth = pastDaysThisMonth.length - completedThisMonth;
    return { total: pastDaysThisMonth.length, completedThisMonth, missedThisMonth };
  }, [days, completedSet, habitStart]);

  const completedCls = COLOR_COMPLETED[habitColor] || COLOR_COMPLETED.green;
  const ringCls = COLOR_RING[habitColor] || COLOR_RING.green;
  const textCls = COLOR_TEXT[habitColor] || COLOR_TEXT.green;
  const softBgCls = COLOR_BG_SOFT[habitColor] || COLOR_BG_SOFT.green;

  return (
    <div className="space-y-5">
      {/* ── Streak summary banner ── */}
      <div className={cn("rounded-xl p-4 flex items-center justify-between gap-3", softBgCls)}>
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-center">
            <Flame
              className={cn(
                "w-6 h-6 transition-colors",
                currentStreak > 0 ? "text-amber-400" : "text-muted-foreground"
              )}
            />
            <span className={cn("text-xl font-display font-bold", currentStreak > 0 ? "text-amber-400" : "text-muted-foreground")}>
              {currentStreak}
            </span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wide">streak</span>
          </div>
          <div className="w-px h-10 bg-border" />
          <div className="flex flex-col items-center">
            <Trophy className="w-6 h-6 text-amber-400" />
            <span className="text-xl font-display font-bold text-foreground">{longestStreak}</span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wide">best</span>
          </div>
        </div>

        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className={cn("w-4 h-4", textCls)} />
            <span className="font-semibold text-foreground">{monthStats.completedThisMonth}</span>
            <span className="text-muted-foreground text-xs">done</span>
          </div>
          <div className="flex items-center gap-1.5">
            <XCircle className="w-4 h-4 text-destructive/70" />
            <span className="font-semibold text-foreground">{monthStats.missedThisMonth}</span>
            <span className="text-muted-foreground text-xs">missed</span>
          </div>
        </div>
      </div>

      {/* ── Month navigation ── */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setViewMonth((m) => subMonths(m, 1))}
          disabled={isSameMonth(viewMonth, habitStart)}
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-secondary transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <h3 className="font-display font-semibold text-base">
          {format(viewMonth, "MMMM yyyy")}
        </h3>

        <button
          onClick={() => setViewMonth((m) => addMonths(m, 1))}
          disabled={!canGoForward && isSameMonth(viewMonth, today)}
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-secondary transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* ── Calendar grid ── */}
      <div>
        {/* Day-of-week headers */}
        <div className="grid grid-cols-7 mb-1">
          {DAY_LABELS.map((d) => (
            <div key={d} className="text-center text-[10px] font-medium text-muted-foreground py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7 gap-1">
          {/* Leading blank cells */}
          {Array.from({ length: leadingBlanks }).map((_, i) => (
            <div key={`blank-${i}`} />
          ))}

          {days.map((day) => {
            const dateStr = format(day, "yyyy-MM-dd");
            const future = isFuture(day) && !isToday(day);
            const beforeHabit = day < habitStart;
            const inactive = future || beforeHabit;
            const completed = completedSet.has(dateStr);
            const todayDay = isToday(day);
            // A day is "missed" if it's in the past, after habit creation, not today, and not completed
            const missed = !future && !beforeHabit && !todayDay && !completed;

            return (
              <div
                key={dateStr}
                title={dateStr}
                className={cn(
                  "aspect-square rounded-lg flex items-center justify-center text-[11px] font-medium transition-all select-none",
                  inactive
                    ? "text-muted-foreground/25"
                    : completed
                    ? cn(completedCls, "shadow-sm")
                    : missed
                    ? "bg-destructive/15 text-destructive/80"
                    : todayDay
                    ? cn("bg-secondary text-foreground ring-1 ring-offset-1 ring-offset-card", ringCls)
                    : "bg-secondary/50 text-muted-foreground"
                )}
              >
                {inactive ? (
                  <span className="opacity-40">{day.getDate()}</span>
                ) : completed ? (
                  <span>{day.getDate()}</span>
                ) : missed ? (
                  <span>{day.getDate()}</span>
                ) : (
                  <span>{day.getDate()}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Legend ── */}
      <div className="flex items-center justify-center gap-5 text-[11px] text-muted-foreground pt-1">
        <div className="flex items-center gap-1.5">
          <div className={cn("w-3 h-3 rounded-sm", completedCls.split(" ")[0])} />
          Completed
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-destructive/20" />
          Missed
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-secondary/50" />
          Upcoming
        </div>
      </div>
    </div>
  );
}
