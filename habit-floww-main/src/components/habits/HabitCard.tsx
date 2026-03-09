import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Habit } from "@/context/HabitsContext";
import { useHabits } from "@/context/HabitsContext";
import { Button } from "@/components/ui/button";
import { Check, Flame, MoreVertical, Pencil, Trash2, ArrowRight } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { format, subDays } from "date-fns";

// All color classes fully spelled out for Tailwind JIT
const COLOR_MAP: Record<string, {
  text: string; border: string; checkBg: string; glow: string;
  iconBg: string; barFill: string; streakBg: string;
}> = {
  green:  { text: "text-habit-green",  border: "border-habit-green/35",  checkBg: "bg-habit-green",  glow: "shadow-[0_0_24px_rgba(34,197,94,0.22)]",  iconBg: "bg-habit-green/12",  barFill: "bg-habit-green",  streakBg: "bg-habit-green/15" },
  blue:   { text: "text-habit-blue",   border: "border-habit-blue/35",   checkBg: "bg-habit-blue",   glow: "shadow-[0_0_24px_rgba(14,165,233,0.22)]",  iconBg: "bg-habit-blue/12",   barFill: "bg-habit-blue",   streakBg: "bg-habit-blue/15" },
  purple: { text: "text-habit-purple", border: "border-habit-purple/35", checkBg: "bg-habit-purple", glow: "shadow-[0_0_24px_rgba(139,92,246,0.22)]", iconBg: "bg-habit-purple/12", barFill: "bg-habit-purple", streakBg: "bg-habit-purple/15" },
  orange: { text: "text-habit-orange", border: "border-habit-orange/35", checkBg: "bg-habit-orange", glow: "shadow-[0_0_24px_rgba(249,115,22,0.22)]", iconBg: "bg-habit-orange/12", barFill: "bg-habit-orange", streakBg: "bg-habit-orange/15" },
  rose:   { text: "text-habit-rose",   border: "border-habit-rose/35",   checkBg: "bg-habit-rose",   glow: "shadow-[0_0_24px_rgba(244,63,94,0.22)]",   iconBg: "bg-habit-rose/12",   barFill: "bg-habit-rose",   streakBg: "bg-habit-rose/15" },
  teal:   { text: "text-habit-teal",   border: "border-habit-teal/35",   checkBg: "bg-habit-teal",   glow: "shadow-[0_0_24px_rgba(20,184,166,0.22)]",  iconBg: "bg-habit-teal/12",   barFill: "bg-habit-teal",   streakBg: "bg-habit-teal/15" },
  amber:  { text: "text-habit-amber",  border: "border-habit-amber/35",  checkBg: "bg-habit-amber",  glow: "shadow-[0_0_24px_rgba(245,158,11,0.22)]",  iconBg: "bg-habit-amber/12",  barFill: "bg-habit-amber",  streakBg: "bg-habit-amber/15" },
  indigo: { text: "text-habit-indigo", border: "border-habit-indigo/35", checkBg: "bg-habit-indigo", glow: "shadow-[0_0_24px_rgba(99,102,241,0.22)]",  iconBg: "bg-habit-indigo/12", barFill: "bg-habit-indigo", streakBg: "bg-habit-indigo/15" },
};

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

interface HabitCardProps {
  habit: Habit;
  onEdit: (habit: Habit) => void;
}

export function HabitCard({ habit, onEdit }: HabitCardProps) {
  const { toggleCompletion, isCompletedToday, getHabitStats, deleteHabit } = useHabits();
  const completed = isCompletedToday(habit.id);
  const stats = getHabitStats(habit.id);
  const colors = COLOR_MAP[habit.color] || COLOR_MAP.green;
  const [animating, setAnimating] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  // Last 7 days labels (Sun–Sat letters matching actual day)
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = subDays(new Date(), 6 - i);
    return {
      label: DAY_LABELS[d.getDay()],
      date: format(d, "yyyy-MM-dd"),
      isToday: i === 6,
    };
  });

  const completedDates = new Set(stats.weeklyCompletions.filter((d) => d.completed).map((d) => d.date));

  const handleCheck = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isChecking) return;
    setAnimating(true);
    setIsChecking(true);
    await toggleCompletion(habit.id);
    setIsChecking(false);
    setTimeout(() => setAnimating(false), 350);
  };

  return (
    <div
      className={cn(
        "group relative rounded-2xl border bg-card transition-all duration-300",
        "hover:-translate-y-0.5 hover:shadow-card",
        completed
          ? cn(colors.border, colors.glow)
          : "border-border hover:border-border/80"
      )}
    >
      {/* Completion accent strip */}
      {completed && (
        <div className={cn("absolute left-0 top-3 bottom-3 w-1 rounded-full", colors.checkBg)} />
      )}

      <div className="flex items-stretch gap-0 p-4 pl-5">
        {/* Left: icon + complete button */}
        <div className="flex flex-col items-center gap-2 mr-4 shrink-0">
          {/* Habit icon badge */}
          <div className={cn(
            "w-10 h-10 rounded-xl flex items-center justify-center text-xl transition-all",
            colors.iconBg
          )}>
            {habit.icon}
          </div>

          {/* Complete button */}
          <button
            onClick={handleCheck}
            disabled={isChecking}
            aria-label={completed ? "Mark incomplete" : "Mark complete"}
            className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 border-2",
              animating && "animate-check-pop",
              completed
                ? cn(colors.checkBg, "border-transparent text-primary-foreground")
                : cn("border-border/60 bg-secondary/40 hover:border-current", colors.text)
            )}
          >
            <Check className="w-4 h-4" strokeWidth={3} />
          </button>
        </div>

        {/* Center: main content */}
        <Link to={`/habits/${habit.id}`} className="flex-1 min-w-0 py-0.5">
          {/* Name + streak */}
          <div className="flex items-center gap-2 mb-1">
            <h3 className={cn(
              "font-semibold text-base leading-tight truncate transition-colors",
              completed ? "text-muted-foreground line-through" : "text-foreground"
            )}>
              {habit.name}
            </h3>
            {stats.currentStreak >= 1 && (
              <div className={cn(
                "flex items-center gap-0.5 px-1.5 py-0.5 rounded-md shrink-0",
                colors.streakBg
              )}>
                <Flame className={cn("w-3 h-3", stats.currentStreak >= 7 ? "text-amber-400" : colors.text)} />
                <span className={cn("text-xs font-bold", stats.currentStreak >= 7 ? "text-amber-400" : colors.text)}>
                  {stats.currentStreak}
                </span>
              </div>
            )}
          </div>

          {/* Description */}
          {habit.description && (
            <p className="text-xs text-muted-foreground truncate mb-2">{habit.description}</p>
          )}

          {/* Weekly progress — 7 day dots with labels */}
          <div className="flex items-end gap-1 mt-1.5">
            {weekDays.map((day) => {
              const isDone = completedDates.has(day.date);
              return (
                <div key={day.date} className="flex flex-col items-center gap-1">
                  <div
                    className={cn(
                      "w-5 h-5 rounded-md flex items-center justify-center transition-all",
                      isDone ? cn(colors.checkBg, "shadow-sm") : "bg-secondary/60",
                      day.isToday && !isDone && "ring-1 ring-offset-1 ring-offset-card ring-border"
                    )}
                  >
                    {isDone && <Check className="w-2.5 h-2.5 text-primary-foreground" strokeWidth={3} />}
                  </div>
                  <span className={cn(
                    "text-[9px] font-medium",
                    day.isToday ? "text-foreground" : "text-muted-foreground/50"
                  )}>
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </Link>

        {/* Right: stats + menu */}
        <div className="flex flex-col items-end justify-between ml-3 shrink-0">
          {/* Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="w-7 h-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity -mr-1"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-card border-border w-40">
              <DropdownMenuItem
                onClick={(e) => { e.stopPropagation(); onEdit(habit); }}
                className="cursor-pointer text-sm"
              >
                <Pencil className="w-3.5 h-3.5 mr-2" /> Edit
              </DropdownMenuItem>
              <Link to={`/habits/${habit.id}`}>
                <DropdownMenuItem className="cursor-pointer text-sm">
                  <ArrowRight className="w-3.5 h-3.5 mr-2" /> Details
                </DropdownMenuItem>
              </Link>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={(e) => { e.stopPropagation(); deleteHabit(habit.id); }}
                className="text-destructive focus:text-destructive cursor-pointer text-sm"
              >
                <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Completion rate */}
          <div className="text-right mt-2">
            <div className={cn("text-lg font-display font-bold", completed ? colors.text : "text-muted-foreground")}>
              {stats.completionRate}%
            </div>
            <div className="text-[10px] text-muted-foreground leading-none">rate</div>
          </div>
        </div>
      </div>
    </div>
  );
}
