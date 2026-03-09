import React, { useState, useMemo } from "react";
import { useHabits, Habit } from "@/context/HabitsContext";
import { useAuth } from "@/context/AuthContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { HabitCard } from "@/components/habits/HabitCard";
import { HabitForm } from "@/components/habits/HabitForm";
import { StatsSection } from "@/components/habits/StatsSection";
import { Button } from "@/components/ui/button";
import { Plus, CheckCircle2, Sparkles, Target, Flame, TrendingUp } from "lucide-react";
import { format, subDays } from "date-fns";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const { user } = useAuth();
  const { habits, logs, addHabit, updateHabit, getTodayProgress, getHabitStats } = useHabits();
  const [formOpen, setFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const progress = getTodayProgress();
  const progressPct = progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0;

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  // Best streak across all habits
  const bestStreak = useMemo(() =>
    habits.reduce((best, h) => Math.max(best, getHabitStats(h.id).currentStreak), 0),
    [habits, logs]
  );

  // 7-day total completions
  const weekTotal = useMemo(() => {
    const cutoff = format(subDays(new Date(), 6), "yyyy-MM-dd");
    return logs.filter((l) => l.status === "completed" && l.completedDate >= cutoff).length;
  }, [logs]);

  const handleSubmit = async (data: Omit<Habit, "id" | "userId" | "createdAt">) => {
    if (editingHabit) {
      await updateHabit(editingHabit.id, data);
    } else {
      await addHabit(data);
    }
    setEditingHabit(null);
  };

  const handleEdit = (habit: Habit) => {
    setEditingHabit(habit);
    setFormOpen(true);
  };

  const allDone = progress.total > 0 && progress.completed === progress.total;

  // Sort: incomplete first, then completed
  const sortedHabits = useMemo(() => {
    const today = format(new Date(), "yyyy-MM-dd");
    const completedIds = new Set(logs.filter(l => l.completedDate === today && l.status === "completed").map(l => l.habitId));
    return [...habits].sort((a, b) => {
      const aD = completedIds.has(a.id) ? 1 : 0;
      const bD = completedIds.has(b.id) ? 1 : 0;
      return aD - bD;
    });
  }, [habits, logs]);

  return (
    <AppLayout>
      <div className="space-y-7 animate-fade-in">

        {/* ── Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <p className="text-muted-foreground text-sm font-medium">{format(new Date(), "EEEE, MMMM d")}</p>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-foreground mt-0.5">
              {greeting}, {user?.name?.split(" ")[0]} 👋
            </h1>
          </div>
          <Button
            onClick={() => { setEditingHabit(null); setFormOpen(true); }}
            className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-glow-sm gap-2 self-start sm:self-auto h-10 px-4 rounded-xl font-semibold"
          >
            <Plus className="w-4 h-4" />
            New Habit
          </Button>
        </div>

        {/* ── Stats Row ── */}
        {habits.length > 0 && (
          <div className="grid grid-cols-3 gap-3">
            {/* Today's progress */}
            <div className={cn(
              "col-span-3 sm:col-span-1 rounded-2xl border p-4 transition-all",
              allDone ? "bg-primary/8 border-primary/30 shadow-glow-sm" : "bg-card border-border"
            )}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  {allDone
                    ? <CheckCircle2 className="w-4 h-4 text-primary" />
                    : <Target className="w-4 h-4 text-muted-foreground" />
                  }
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Today</span>
                </div>
                <span className="text-sm font-bold text-foreground">{progress.completed}/{progress.total}</span>
              </div>
              {/* Segmented progress */}
              <div className="flex gap-1">
                {habits.map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      "h-2 flex-1 rounded-full transition-all duration-500",
                      i < progress.completed ? "bg-primary" : "bg-secondary"
                    )}
                  />
                ))}
              </div>
              <p className={cn(
                "text-xs font-medium mt-2",
                allDone ? "text-primary" : "text-muted-foreground"
              )}>
                {allDone ? "All habits complete! 🎉" : `${progress.total - progress.completed} remaining`}
              </p>
            </div>

            {/* Best streak */}
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 mb-1">
                <Flame className={cn("w-4 h-4", bestStreak >= 3 ? "text-amber-400" : "text-muted-foreground")} />
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Best Streak</span>
              </div>
              <p className={cn("text-2xl font-display font-bold", bestStreak >= 3 ? "text-amber-400" : "text-foreground")}>
                {bestStreak}<span className="text-sm font-normal text-muted-foreground ml-0.5">d</span>
              </p>
            </div>

            {/* This week */}
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-muted-foreground" />
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">This Week</span>
              </div>
              <p className="text-2xl font-display font-bold text-foreground">
                {weekTotal}<span className="text-sm font-normal text-muted-foreground ml-0.5">done</span>
              </p>
            </div>
          </div>
        )}

        {/* ── Statistics ── */}
        <StatsSection />

        {/* ── Habits List ── */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h2 className="font-display font-semibold text-lg text-foreground">Your Habits</h2>
              {habits.length > 0 && (
                <span className="text-xs font-medium bg-secondary text-muted-foreground px-2 py-0.5 rounded-full">
                  {habits.length}
                </span>
              )}
            </div>
            {habits.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Tap the ✓ to check off
              </p>
            )}
          </div>

          {habits.length === 0 ? (
            /* Empty state */
            <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border border-dashed border-border/60 bg-card/40">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-5 animate-float">
                <Sparkles className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-display font-bold text-xl text-foreground mb-2">No habits yet</h3>
              <p className="text-muted-foreground text-sm max-w-xs mb-7 leading-relaxed">
                Start building your routine. Add your first habit and begin tracking your progress daily.
              </p>
              <Button
                onClick={() => setFormOpen(true)}
                className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-glow-sm gap-2 h-10 px-5 rounded-xl font-semibold"
              >
                <Plus className="w-4 h-4" />
                Create First Habit
              </Button>
            </div>
          ) : (
            <div className="grid gap-3">
              {sortedHabits.map((habit, i) => (
                <div
                  key={habit.id}
                  className="animate-fade-in"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <HabitCard habit={habit} onEdit={handleEdit} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <HabitForm
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditingHabit(null); }}
        onSubmit={handleSubmit}
        initialData={editingHabit}
      />
    </AppLayout>
  );
}
