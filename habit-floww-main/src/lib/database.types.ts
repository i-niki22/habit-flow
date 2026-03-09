export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          name: string;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          name?: string;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          name?: string;
          avatar_url?: string | null;
          updated_at?: string;
        };
      };
      habits: {
        Row: {
          id: string;
          user_id: string;
          habit_name: string;
          description: string | null;
          frequency: "daily" | "weekly";
          icon: string;
          color: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          habit_name: string;
          description?: string | null;
          frequency?: "daily" | "weekly";
          icon?: string;
          color?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          habit_name?: string;
          description?: string | null;
          frequency?: "daily" | "weekly";
          icon?: string;
          color?: string;
          updated_at?: string;
        };
      };
      habit_logs: {
        Row: {
          id: string;
          habit_id: string;
          completed_date: string;
          status: "completed" | "missed";
          created_at: string;
        };
        Insert: {
          id?: string;
          habit_id: string;
          completed_date: string;
          status?: "completed" | "missed";
          created_at?: string;
        };
        Update: {
          status?: "completed" | "missed";
        };
      };
    };
    Functions: {
      calculate_habit_streak: {
        Args: { p_habit_id: string };
        Returns: { current_streak: number; longest_streak: number }[];
      };
    };
  };
}
