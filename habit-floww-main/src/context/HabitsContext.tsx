import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthContext";
import { format, subDays, startOfMonth, eachDayOfInterval, parseISO } from "date-fns";
import type { HabitColor, HabitFrequency } from "@/types";

export interface Habit {
  id: string;
  userId: string;
  name: string;
  description?: string;
  frequency: HabitFrequency;
  icon: string;
  color: HabitColor;
  createdAt: string;
}

export interface HabitLog {
  id: string;
  habitId: string;
  completedDate: string;
  status: "completed" | "missed";
  createdAt: string;
}

export interface DayCompletion {
  date: string;
  completed: boolean;
  count: number;
}

export interface HabitStats {
  habitId: string;
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
  completionRate: number;
  weeklyCompletions: DayCompletion[];
  monthlyCompletions: DayCompletion[];
}

interface HabitsContextType {
  habits: Habit[];
  logs: HabitLog[];
  isLoading: boolean;
  addHabit: (data: Omit<Habit, "id" | "userId" | "createdAt">) => Promise<void>;
  updateHabit: (id: string, data: Partial<Omit<Habit, "id" | "userId" | "createdAt">>) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  toggleCompletion: (habitId: string, date?: string) => Promise<void>;
  isCompletedToday: (habitId: string) => boolean;
  getHabitStats: (habitId: string) => HabitStats;
  getTodayProgress: () => { completed: number; total: number };
  refreshLogs: () => Promise<void>;
}

const HabitsContext = createContext<HabitsContextType | null>(null);

// Use `any` casts on the supabase client to avoid generated-types issues
const db = supabase as any;

export function HabitsProvider({ children }: { children: ReactNode }) {
  const { user, session } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const mapHabit = (row: any): Habit => ({
    id: row.id,
    userId: row.user_id,
    name: row.habit_name,
    description: row.description ?? undefined,
    frequency: row.frequency as HabitFrequency,
    icon: row.icon,
    color: row.color as HabitColor,
    createdAt: row.created_at,
  });

  const mapLog = (row: any): HabitLog => ({
    id: row.id,
    habitId: row.habit_id,
    completedDate: row.completed_date,
    status: row.status as "completed" | "missed",
    createdAt: row.created_at,
  });

  const fetchHabits = useCallback(async () => {
    if (!user) return;
    const { data, error } = await db
      .from("habits")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });
    if (!error && data) setHabits(data.map(mapHabit));
  }, [user]);

  const refreshLogs = useCallback(async () => {
    if (!user) return;
    const currentHabitIds = habits.map((h) => h.id);
    if (currentHabitIds.length === 0) { setLogs([]); return; }
    const oneYearAgo = format(subDays(new Date(), 365), "yyyy-MM-dd");
    const { data, error } = await db
      .from("habit_logs")
      .select("*")
      .in("habit_id", currentHabitIds)
      .gte("completed_date", oneYearAgo)
      .order("completed_date", { ascending: false });
    if (!error && data) setLogs(data.map(mapLog));
  }, [user, habits]);

  useEffect(() => {
    if (user && session) {
      setIsLoading(true);
      fetchHabits().finally(() => setIsLoading(false));
    } else {
      setHabits([]);
      setLogs([]);
    }
  }, [user?.id, session?.access_token]);

  useEffect(() => {
    refreshLogs();
  }, [habits.length]);

  const addHabit = async (data: Omit<Habit, "id" | "userId" | "createdAt">) => {
    if (!user) return;
    const { data: row, error } = await db
      .from("habits")
      .insert({
        user_id: user.id,
        habit_name: data.name,
        description: data.description || null,
        frequency: data.frequency,
        icon: data.icon,
        color: data.color,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    if (row) setHabits((prev) => [...prev, mapHabit(row)]);
  };

  const updateHabit = async (id: string, data: Partial<Omit<Habit, "id" | "userId" | "createdAt">>) => {
    const updates: Record<string, any> = {};
    if (data.name !== undefined)        updates.habit_name   = data.name;
    if (data.description !== undefined) updates.description  = data.description || null;
    if (data.frequency !== undefined)   updates.frequency    = data.frequency;
    if (data.icon !== undefined)        updates.icon         = data.icon;
    if (data.color !== undefined)       updates.color        = data.color;

    const { data: row, error } = await db
      .from("habits")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    if (row) setHabits((prev) => prev.map((h) => (h.id === id ? mapHabit(row) : h)));
  };

  const deleteHabit = async (id: string) => {
    const { error } = await db.from("habits").delete().eq("id", id);
    if (error) throw new Error(error.message);
    setHabits((prev) => prev.filter((h) => h.id !== id));
    setLogs((prev) => prev.filter((l) => l.habitId !== id));
  };

  const toggleCompletion = async (habitId: string, date?: string) => {
    const today = date || format(new Date(), "yyyy-MM-dd");
    const existing = logs.find((l) => l.habitId === habitId && l.completedDate === today);

    if (existing) {
      const { error } = await db.from("habit_logs").delete().eq("id", existing.id);
      if (error) throw new Error(error.message);
      setLogs((prev) => prev.filter((l) => l.id !== existing.id));
    } else {
      const { data: row, error } = await db
        .from("habit_logs")
        .insert({ habit_id: habitId, completed_date: today, status: "completed" })
        .select()
        .single();
      if (error) throw new Error(error.message);
      if (row) setLogs((prev) => [mapLog(row), ...prev]);
    }
  };

  const isCompletedToday = useCallback(
    (habitId: string): boolean => {
      const today = format(new Date(), "yyyy-MM-dd");
      return logs.some((l) => l.habitId === habitId && l.completedDate === today && l.status === "completed");
    },
    [logs]
  );

  const getHabitStats = useCallback(
    (habitId: string): HabitStats => {
      const habit = habits.find((h) => h.id === habitId);
      const habitLogs = logs
        .filter((l) => l.habitId === habitId && l.status === "completed")
        .sort((a, b) => a.completedDate.localeCompare(b.completedDate));

      const completedDates = new Set(habitLogs.map((l) => l.completedDate));
      const totalCompletions = habitLogs.length;

      // Current streak: consecutive days backwards from today/yesterday
      let currentStreak = 0;
      const today = format(new Date(), "yyyy-MM-dd");
      const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");
      const startDate = completedDates.has(today)
        ? new Date()
        : completedDates.has(yesterday)
        ? subDays(new Date(), 1)
        : null;

      if (startDate) {
        let cur = startDate;
        while (completedDates.has(format(cur, "yyyy-MM-dd"))) {
          currentStreak++;
          cur = subDays(cur, 1);
        }
      }

      // Longest streak
      let longestStreak = 0;
      if (habitLogs.length > 0) {
        let streak = 1;
        longestStreak = 1;
        for (let i = 1; i < habitLogs.length; i++) {
          const prev = parseISO(habitLogs[i - 1].completedDate);
          const curr = parseISO(habitLogs[i].completedDate);
          const diff = Math.round((curr.getTime() - prev.getTime()) / 86400000);
          if (diff === 1) { streak++; if (streak > longestStreak) longestStreak = streak; }
          else streak = 1;
        }
      }

      // Weekly (last 7 days)
      const weeklyCompletions: DayCompletion[] = Array.from({ length: 7 }, (_, i) => {
        const date = format(subDays(new Date(), 6 - i), "yyyy-MM-dd");
        return { date, completed: completedDates.has(date), count: completedDates.has(date) ? 1 : 0 };
      });

      // Monthly (current month up to today)
      const monthStart = startOfMonth(new Date());
      const monthDays = eachDayOfInterval({ start: monthStart, end: new Date() });
      const monthlyCompletions: DayCompletion[] = monthDays.map((day) => {
        const date = format(day, "yyyy-MM-dd");
        return { date, completed: completedDates.has(date), count: completedDates.has(date) ? 1 : 0 };
      });

      const daysActive = habit
        ? Math.max(1, Math.round((Date.now() - new Date(habit.createdAt).getTime()) / 86400000) + 1)
        : 1;
      const completionRate = Math.min(100, Math.round((totalCompletions / daysActive) * 100));

      return {
        habitId,
        currentStreak,
        longestStreak: Math.max(longestStreak, currentStreak),
        totalCompletions,
        completionRate,
        weeklyCompletions,
        monthlyCompletions,
      };
    },
    [habits, logs]
  );

  const getTodayProgress = useCallback(() => {
    const today = format(new Date(), "yyyy-MM-dd");
    const completed = logs.filter((l) => l.completedDate === today && l.status === "completed").length;
    return { completed, total: habits.length };
  }, [habits, logs]);

  return (
    <HabitsContext.Provider value={{
      habits, logs, isLoading,
      addHabit, updateHabit, deleteHabit,
      toggleCompletion, isCompletedToday,
      getHabitStats, getTodayProgress, refreshLogs,
    }}>
      {children}
    </HabitsContext.Provider>
  );
}

export function useHabits() {
  const ctx = useContext(HabitsContext);
  if (!ctx) throw new Error("useHabits must be used within HabitsProvider");
  return ctx;
}
