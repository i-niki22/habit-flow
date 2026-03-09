import React from "react";
import { DayCompletion } from "@/types";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";

interface WeeklyChartProps {
  data: DayCompletion[];
  color?: string;
  colorClass?: string;
}

export function WeeklyChart({ data, colorClass = "bg-primary" }: WeeklyChartProps) {
  return (
    <div className="flex items-end gap-1.5 h-14">
      {data.map((day, i) => {
        const label = format(parseISO(day.date), "EEE");
        const isToday = i === data.length - 1;
        return (
          <div key={day.date} className="flex flex-col items-center gap-1 flex-1">
            <div
              className={cn(
                "w-full rounded-t-sm transition-all",
                day.completed ? cn(colorClass, "opacity-90") : "bg-secondary",
                isToday && "ring-1 ring-offset-1 ring-offset-card ring-primary/50"
              )}
              style={{ height: day.completed ? "100%" : "20%" }}
            />
            <span className={cn("text-[10px]", isToday ? "text-foreground font-semibold" : "text-muted-foreground")}>
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
