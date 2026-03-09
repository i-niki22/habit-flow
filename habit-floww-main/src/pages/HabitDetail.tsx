import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useHabits, Habit } from "@/context/HabitsContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { HabitForm } from "@/components/habits/HabitForm";
import { ProgressCalendar } from "@/components/habits/ProgressCalendar";
import { StatCard } from "@/components/habits/StatCard";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Flame, Trophy, BarChart2, Target, Pencil, Trash2, Check } from "lucide-react";
import { format, parseISO } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

// Fully spelled out so Tailwind picks them up — no dynamic class strings
const HABIT_COLORS: Record<string, { iconBg: string; colorText: string; colorBg: string }> = {
  green:  { iconBg: "bg-habit-green/15",  colorText: "text-habit-green",  colorBg: "bg-habit-green" },
  blue:   { iconBg: "bg-habit-blue/15",   colorText: "text-habit-blue",   colorBg: "bg-habit-blue" },
  purple: { iconBg: "bg-habit-purple/15", colorText: "text-habit-purple", colorBg: "bg-habit-purple" },
  orange: { iconBg: "bg-habit-orange/15", colorText: "text-habit-orange", colorBg: "bg-habit-orange" },
  rose:   { iconBg: "bg-habit-rose/15",   colorText: "text-habit-rose",   colorBg: "bg-habit-rose" },
  teal:   { iconBg: "bg-habit-teal/15",   colorText: "text-habit-teal",   colorBg: "bg-habit-teal" },
  amber:  { iconBg: "bg-habit-amber/15",  colorText: "text-habit-amber",  colorBg: "bg-habit-amber" },
  indigo: { iconBg: "bg-habit-indigo/15", colorText: "text-habit-indigo", colorBg: "bg-habit-indigo" },
};

export default function HabitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { habits, logs, updateHabit, deleteHabit, getHabitStats, toggleCompletion, isCompletedToday } = useHabits();
  const [editOpen, setEditOpen] = useState(false);

  const habit = habits.find((h) => h.id === id);

  if (!habit) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-muted-foreground text-lg mb-4">Habit not found.</p>
          <Button variant="outline" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
          </Button>
        </div>
      </AppLayout>
    );
  }

  const stats = getHabitStats(habit.id);
  const completed = isCompletedToday(habit.id);
  const { iconBg, colorText, colorBg } = HABIT_COLORS[habit.color] || HABIT_COLORS.green;

  const handleUpdate = async (data: Omit<Habit, "id" | "userId" | "createdAt">) => {
    await updateHabit(habit.id, data);
  };

  const handleDelete = async () => {
    await deleteHabit(habit.id);
    navigate("/dashboard");
  };

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
        {/* Back */}
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        {/* Hero card */}
        <div className="rounded-2xl border border-border p-6 bg-card">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center text-3xl", iconBg)}>
                {habit.icon}
              </div>
              <div>
                <h1 className="font-display font-bold text-2xl text-foreground">{habit.name}</h1>
                {habit.description && (
                  <p className="text-muted-foreground text-sm mt-0.5">{habit.description}</p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  Started {format(parseISO(habit.createdAt), "MMM d, yyyy")} · {habit.frequency}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)} className="border-border">
                <Pencil className="w-3.5 h-3.5" />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-border hover:border-destructive/50 hover:text-destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-card border-border">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this habit?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete "{habit.name}" and all its completion data. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="border-border">Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {/* Complete today button */}
          <div className="mt-5 pt-5 border-t border-border">
            <Button
              onClick={() => toggleCompletion(habit.id)}
              className={cn(
                "w-full gap-2 h-12 font-semibold text-base transition-all",
                completed
                  ? "bg-secondary text-muted-foreground hover:bg-secondary/80"
                  : cn(colorBg, "text-primary-foreground hover:opacity-90 shadow-glow-sm")
              )}
            >
              <Check className="w-5 h-5" strokeWidth={3} />
              {completed ? "Completed today ✓" : "Mark as Complete"}
            </Button>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard
            label="Current Streak"
            value={`${stats.currentStreak}d`}
            icon={<Flame className={cn("w-4 h-4", stats.currentStreak > 0 ? "text-amber-400" : "text-muted-foreground")} />}
            highlight={stats.currentStreak > 0}
          />
          <StatCard
            label="Best Streak"
            value={`${stats.longestStreak}d`}
            icon={<Trophy className="w-4 h-4 text-amber-400" />}
          />
          <StatCard
            label="Total Done"
            value={stats.totalCompletions}
            icon={<Target className={cn("w-4 h-4", colorText)} />}
          />
          <StatCard
            label="Completion"
            value={`${stats.completionRate}%`}
            icon={<BarChart2 className={cn("w-4 h-4", colorText)} />}
          />
        </div>

        {/* Progress calendar */}
        <div className="bg-card border border-border rounded-2xl p-5">
          <h2 className="font-display font-semibold text-lg mb-5">Progress Calendar</h2>
          <ProgressCalendar
            logs={logs}
            habitId={habit.id}
            habitColor={habit.color}
            createdAt={habit.createdAt}
            currentStreak={stats.currentStreak}
            longestStreak={stats.longestStreak}
          />
        </div>
      </div>

      <HabitForm
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
        initialData={habit}
      />
    </AppLayout>
  );
}
