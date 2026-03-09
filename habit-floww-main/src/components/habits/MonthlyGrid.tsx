import React from "react";
import { DayCompletion } from "@/types";
import { format, parseISO, startOfMonth, getDay, getDaysInMonth } from "date-fns";
import { cn } from "@/lib/utils";

interface MonthlyGridProps {
  data: DayCompletion[];
  colorClass?: string;
}

export function MonthlyGrid({ data, colorClass = "bg-primary" }: MonthlyGridProps) {
  const now = new Date();
  const daysInMonth = getDaysInMonth(now);
  const firstDayOfWeek = getDay(startOfMonth(now)); // 0=Sun

  const completedSet = new Set(data.filter((d) => d.completed).map((d) => d.date));

  const cells: (number | null)[] = [
    ...Array(firstDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const dayLabels = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-7 gap-0.5">
        {dayLabels.map((d) => (
          <div key={d} className="text-center text-[10px] text-muted-foreground font-medium py-1">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((day, i) => {
          if (!day) return <div key={`empty-${i}`} />;
          const dateStr = `${format(now, "yyyy-MM")}-${String(day).padStart(2, "0")}`;
          const completed = completedSet.has(dateStr);
          const isToday = day === now.getDate();
          return (
            <div
              key={dateStr}
              title={dateStr}
              className={cn(
                "aspect-square rounded-sm flex items-center justify-center text-[10px] transition-all",
                completed ? cn(colorClass, "text-primary-foreground font-semibold") : "bg-secondary text-muted-foreground",
                isToday && !completed && "ring-1 ring-primary/60"
              )}
            >
              {day}
            </div>
          );
        })}
      </div>
    </div>
  );
}
