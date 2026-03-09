import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatar_url?: string | null;
  joinedAt: string;
}

interface AuthContextType {
  user: UserProfile | null;
  session: Session | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadProfile = async (sbUser: { id: string; email?: string; created_at: string; user_metadata?: Record<string, any> }) => {
    const { data } = await supabase
      .from("profiles")
      .select("name, avatar_url")
      .eq("id", sbUser.id)
      .maybeSingle();

    setUser({
      id: sbUser.id,
      email: sbUser.email ?? "",
      name: (data as any)?.name ?? sbUser.user_metadata?.name ?? sbUser.email?.split("@")[0] ?? "User",
      avatar_url: (data as any)?.avatar_url ?? null,
      joinedAt: sbUser.created_at,
    });
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, sess) => {
      setSession(sess);
      if (sess?.user) {
        await loadProfile(sess.user);
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session: sess } }) => {
      setSession(sess);
      if (sess?.user) {
        loadProfile(sess.user);
      } else {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  };

  const signup = async (name: string, email: string, password: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) throw new Error(error.message);
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    const { error } = await (supabase.from("profiles") as any)
      .update({ name: data.name, avatar_url: data.avatar_url, updated_at: new Date().toISOString() })
      .eq("id", user.id);
    if (error) throw new Error((error as any).message);
    setUser({ ...user, ...data });
  };

  return (
    <AuthContext.Provider value={{ user, session, isLoading, login, signup, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
