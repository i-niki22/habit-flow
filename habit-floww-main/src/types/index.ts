export type HabitColor =
  | "green" | "blue" | "purple" | "orange"
  | "rose"  | "teal" | "amber"  | "indigo";

export type HabitFrequency = "daily" | "weekly";

export interface Habit {
  id: string;
  name: string;
  description?: string;
  color: HabitColor;
  icon: string;
  frequency: HabitFrequency;
  createdAt: string;
  userId: string;
}

export interface HabitLog {
  id: string;
  habitId: string;
  completedDate: string;
  status: "completed" | "missed";
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url?: string | null;
  joinedAt: string;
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

export interface DayCompletion {
  date: string;
  completed: boolean;
  count: number;
}
