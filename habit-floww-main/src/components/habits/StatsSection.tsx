import React, { useMemo } from "react";
import { useHabits } from "@/context/HabitsContext";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { format, subDays } from "date-fns";
import { cn } from "@/lib/utils";
import { Target, TrendingUp, Trophy, Flame } from "lucide-react";

/* ── Stat tile ── */
function Tile({
  icon,
  label,
  value,
  sub,
  accent = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4 flex flex-col gap-3 transition-all",
        accent
          ? "bg-primary/8 border-primary/30 shadow-glow-sm"
          : "bg-card border-border"
      )}
    >
      <div
        className={cn(
          "w-8 h-8 rounded-xl flex items-center justify-center",
          accent ? "bg-primary/15" : "bg-secondary"
        )}
      >
        {icon}
      </div>
      <div>
        <p
          className={cn(
            "text-2xl font-display font-bold leading-none",
            accent ? "text-primary" : "text-foreground"
          )}
        >
          {value}
        </p>
        <p className="text-xs font-medium text-muted-foreground mt-1">{label}</p>
        {sub && (
          <p className="text-xs text-muted-foreground/60 mt-0.5">{sub}</p>
        )}
      </div>
    </div>
  );
}

/* ── Custom bar tooltip ── */
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 shadow-card text-xs">
      <p className="font-semibold text-foreground mb-0.5">{label}</p>
      <p className="text-primary font-medium">{payload[0].value} completed</p>
    </div>
  );
};

/* ── Main component ── */
export function StatsSection() {
  const { habits, logs, getHabitStats } = useHabits();

  /* Overall completion rate (last 30 days, all habits) */
  const completionRate = useMemo(() => {
    if (habits.length === 0) return 0;
    const cutoff = format(subDays(new Date(), 29), "yyyy-MM-dd");
    const today = format(new Date(), "yyyy-MM-dd");
    let total = 0;
    let done = 0;
    habits.forEach((h) => {
      const stats = getHabitStats(h.id);
      // days active in last 30
      const habitStart = format(new Date(h.createdAt), "yyyy-MM-dd");
      const start = habitStart > cutoff ? habitStart : cutoff;
      const startDate = new Date(start);
      const endDate = new Date(today);
      const days =
        Math.round((endDate.getTime() - startDate.getTime()) / 86400000) + 1;
      total += days;
      done += stats.totalCompletions; // already filtered by habit
    });
    if (total === 0) return 0;
    return Math.min(100, Math.round((done / total) * 100));
  }, [habits, logs]);

  /* Longest streak across all habits */
  const longestStreak = useMemo(
    () =>
      habits.reduce(
        (best, h) => Math.max(best, getHabitStats(h.id).longestStreak),
        0
      ),
    [habits, logs]
  );

  /* Weekly bar chart — last 7 days, total completions per day */
  const weekData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = format(subDays(new Date(), 6 - i), "yyyy-MM-dd");
      const label = format(subDays(new Date(), 6 - i), "EEE");
      const count = logs.filter(
        (l) => l.completedDate === date && l.status === "completed"
      ).length;
      const isToday = i === 6;
      return { date, label, count, isToday };
    });
  }, [logs]);

  if (habits.length === 0) return null;

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Section header */}
      <div className="flex items-center gap-2">
        <h2 className="font-display font-semibold text-lg text-foreground">
          Statistics
        </h2>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-3 gap-3">
        <Tile
          icon={<Target className="w-4 h-4 text-muted-foreground" />}
          label="Total habits"
          value={habits.length}
        />
        <Tile
          icon={
            <TrendingUp
              className={cn(
                "w-4 h-4",
                completionRate >= 70 ? "text-primary" : "text-muted-foreground"
              )}
            />
          }
          label="Completion rate"
          value={`${completionRate}%`}
          sub="last 30 days"
          accent={completionRate >= 70}
        />
        <Tile
          icon={
            <Trophy
              className={cn(
                "w-4 h-4",
                longestStreak >= 7 ? "text-amber-400" : "text-muted-foreground"
              )}
            />
          }
          label="Longest streak"
          value={
            <span>
              {longestStreak}
              <span className="text-sm font-normal text-muted-foreground ml-0.5">
                d
              </span>
            </span>
          }
          accent={longestStreak >= 7}
        />
      </div>

      {/* Weekly bar chart */}
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center gap-2 mb-4">
          <Flame className="w-4 h-4 text-muted-foreground" />
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Weekly completions
          </span>
        </div>
        <div className="h-32">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={weekData}
              barSize={28}
              margin={{ top: 4, right: 4, left: -28, bottom: 0 }}
            >
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
                width={28}
              />
              <Tooltip content={<CustomTooltip />} cursor={false} />
              <Bar dataKey="count" radius={[6, 6, 4, 4]}>
                {weekData.map((entry) => (
                  <Cell
                    key={entry.date}
                    fill={
                      entry.isToday
                        ? "hsl(var(--primary))"
                        : entry.count > 0
                        ? "hsl(var(--primary) / 0.5)"
                        : "hsl(var(--secondary))"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-muted-foreground mt-2 text-right">
          {weekData.reduce((s, d) => s + d.count, 0)} total this week
        </p>
      </div>
    </div>
  );
}
