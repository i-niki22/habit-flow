import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useHabits } from "@/context/HabitsContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatCard } from "@/components/habits/StatCard";
import { Target, Flame, BarChart2, Calendar, Mail, LogOut, Check, Pencil } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format, parseISO, subDays } from "date-fns";

export default function ProfilePage() {
  const { user, logout, updateProfile } = useAuth();
  const { habits, logs } = useHabits();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [saved, setSaved] = useState(false);

  const handleLogout = async () => { await logout(); navigate("/login"); };

  const handleSave = async () => {
    if (name.trim()) {
      await updateProfile({ name: name.trim() });
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  // Stats
  const totalCompletions = logs.filter((l) => l.status === "completed").length;
  const totalHabits = habits.length;

  const firstHabit = [...habits].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  const daysTracking = firstHabit
    ? Math.max(1, Math.floor((Date.now() - new Date(firstHabit.createdAt).getTime()) / 86400000))
    : 0;

  // Best current streak across all habits
  const bestStreak = habits.reduce((best, h) => {
    const datesSet = new Set(
      logs.filter((l) => l.habitId === h.id && l.status === "completed").map((l) => l.completedDate)
    );
    const todayStr = format(new Date(), "yyyy-MM-dd");
    const yesterdayStr = format(subDays(new Date(), 1), "yyyy-MM-dd");
    if (!datesSet.has(todayStr) && !datesSet.has(yesterdayStr)) return best;
    let streak = 0;
    let cur = datesSet.has(todayStr) ? new Date() : subDays(new Date(), 1);
    while (datesSet.has(format(cur, "yyyy-MM-dd"))) {
      streak++;
      cur = subDays(cur, 1);
    }
    return Math.max(best, streak);
  }, 0);

  const avgCompletionRate =
    habits.length > 0
      ? Math.round(
          habits.reduce((sum, h) => {
            const hCount = logs.filter((l) => l.habitId === h.id && l.status === "completed").length;
            return sum + Math.min(100, Math.round((hCount / Math.max(1, daysTracking)) * 100));
          }, 0) / habits.length
        )
      : 0;

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
        <h1 className="font-display font-bold text-2xl sm:text-3xl">Profile</h1>

        {/* Profile card */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow-sm">
                <span className="font-display font-bold text-2xl text-primary-foreground">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                {!editing ? (
                  <>
                    <h2 className="font-display font-bold text-xl text-foreground">{user?.name}</h2>
                    <p className="text-sm text-muted-foreground">{user?.email}</p>
                    {user?.joinedAt && (
                      <p className="text-xs text-muted-foreground/60 mt-0.5">
                        Member since {format(parseISO(user.joinedAt), "MMM yyyy")}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="space-y-3 w-56">
                    <div className="space-y-1">
                      <Label htmlFor="profile-name" className="text-xs">Display Name</Label>
                      <Input
                        id="profile-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="bg-secondary border-border focus:border-primary h-9 text-sm"
                        autoFocus
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleSave} className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1 h-8">
                        <Check className="w-3 h-3" /> Save
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => { setEditing(false); setName(user?.name || ""); }} className="border-border h-8">
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            {!editing && (
              <Button variant="outline" size="sm" onClick={() => setEditing(true)} className="border-border gap-1.5">
                <Pencil className="w-3.5 h-3.5" /> Edit
              </Button>
            )}
          </div>

          {saved && (
            <div className="flex items-center gap-2 text-sm text-primary mb-4 animate-fade-in">
              <Check className="w-4 h-4" /> Profile updated!
            </div>
          )}

          <div className="flex items-center gap-2 text-sm text-muted-foreground py-2 border-t border-border">
            <Mail className="w-4 h-4" />
            <span>{user?.email}</span>
          </div>
        </div>

        {/* Stats */}
        <div>
          <h2 className="font-display font-semibold text-lg mb-3">Your Stats</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard
              label="Active Habits"
              value={totalHabits}
              icon={<Target className="w-4 h-4 text-primary" />}
              highlight={totalHabits > 0}
            />
            <StatCard
              label="Best Streak"
              value={`${bestStreak}d`}
              icon={<Flame className="w-4 h-4 text-amber-400" />}
            />
            <StatCard
              label="Total Check-ins"
              value={totalCompletions}
              icon={<BarChart2 className="w-4 h-4 text-habit-blue" />}
            />
            <StatCard
              label="Avg. Rate"
              value={`${avgCompletionRate}%`}
              icon={<Calendar className="w-4 h-4 text-habit-purple" />}
            />
          </div>
        </div>

        {/* Habits overview */}
        {habits.length > 0 && (
          <div className="bg-card border border-border rounded-2xl p-5">
            <h2 className="font-display font-semibold text-lg mb-4">Habits Overview</h2>
            <div className="space-y-3">
              {habits.map((habit) => {
                const hCount = logs.filter((l) => l.habitId === habit.id && l.status === "completed").length;
                const rate = Math.min(100, Math.round((hCount / Math.max(1, daysTracking)) * 100));
                return (
                  <div key={habit.id} className="flex items-center gap-3">
                    <span className="text-xl w-8 text-center">{habit.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-foreground truncate">{habit.name}</span>
                        <span className="text-xs text-muted-foreground ml-2 shrink-0">{rate}%</span>
                      </div>
                      <div className="w-full bg-secondary rounded-full h-1.5">
                        <div className="bg-primary h-full rounded-full transition-all" style={{ width: `${rate}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Logout */}
        <Button
          variant="outline"
          onClick={handleLogout}
          className="w-full border-border text-destructive hover:border-destructive/50 hover:bg-destructive/5 gap-2"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </Button>
      </div>
    </AppLayout>
  );
}
