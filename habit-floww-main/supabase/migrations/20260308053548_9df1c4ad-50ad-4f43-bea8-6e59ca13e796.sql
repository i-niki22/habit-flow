
-- ============================================================
-- HabitFlow Database Schema
-- ============================================================

-- ── 1. PROFILES (extends auth.users) ─────────────────────────
CREATE TABLE public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  name        TEXT NOT NULL DEFAULT '',
  avatar_url  TEXT,
  created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- ── 2. HABITS ────────────────────────────────────────────────
CREATE TABLE public.habits (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_name   TEXT NOT NULL,
  description  TEXT,
  frequency    TEXT NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily', 'weekly')),
  icon         TEXT NOT NULL DEFAULT '🎯',
  color        TEXT NOT NULL DEFAULT 'green',
  created_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own habits"
  ON public.habits FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own habits"
  ON public.habits FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own habits"
  ON public.habits FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own habits"
  ON public.habits FOR DELETE
  USING (auth.uid() = user_id);

-- Index for fast user habit lookups
CREATE INDEX idx_habits_user_id ON public.habits(user_id);

-- ── 3. HABIT_LOGS ─────────────────────────────────────────────
CREATE TABLE public.habit_logs (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id       UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  completed_date DATE NOT NULL,
  status         TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'missed')),
  created_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  -- One log per habit per day
  UNIQUE (habit_id, completed_date)
);

ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;

-- RLS uses JOIN to habits so users only access their own logs
CREATE POLICY "Users can view their own habit logs"
  ON public.habit_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.habits
      WHERE habits.id = habit_logs.habit_id
        AND habits.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own habit logs"
  ON public.habit_logs FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.habits
      WHERE habits.id = habit_logs.habit_id
        AND habits.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own habit logs"
  ON public.habit_logs FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.habits
      WHERE habits.id = habit_logs.habit_id
        AND habits.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their own habit logs"
  ON public.habit_logs FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.habits
      WHERE habits.id = habit_logs.habit_id
        AND habits.user_id = auth.uid()
    )
  );

-- Indexes for streak calculation — critical for performance
CREATE INDEX idx_habit_logs_habit_id        ON public.habit_logs(habit_id);
CREATE INDEX idx_habit_logs_completed_date  ON public.habit_logs(completed_date);
CREATE INDEX idx_habit_logs_habit_date      ON public.habit_logs(habit_id, completed_date DESC);
CREATE INDEX idx_habit_logs_status          ON public.habit_logs(habit_id, status, completed_date DESC);

-- ── 4. STREAK CALCULATION FUNCTION ──────────────────────────
-- Returns current streak (consecutive completed days up to today)
-- and longest streak from habit_logs for a given habit
CREATE OR REPLACE FUNCTION public.calculate_habit_streak(p_habit_id UUID)
RETURNS TABLE (current_streak INT, longest_streak INT)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current  INT := 0;
  v_longest  INT := 0;
  v_temp     INT := 0;
  v_prev     DATE;
  v_date     DATE;
BEGIN
  -- Calculate longest streak (any consecutive days with status='completed')
  v_prev := NULL;
  v_temp  := 0;

  FOR v_date IN
    SELECT completed_date
    FROM   public.habit_logs
    WHERE  habit_id = p_habit_id
      AND  status   = 'completed'
    ORDER  BY completed_date ASC
  LOOP
    IF v_prev IS NULL OR v_date - v_prev = 1 THEN
      v_temp := v_temp + 1;
    ELSE
      v_temp := 1;
    END IF;
    IF v_temp > v_longest THEN v_longest := v_temp; END IF;
    v_prev := v_date;
  END LOOP;

  -- Calculate current streak (consecutive completed days ending today or yesterday)
  v_prev := NULL;
  v_temp := 0;

  FOR v_date IN
    SELECT completed_date
    FROM   public.habit_logs
    WHERE  habit_id = p_habit_id
      AND  status   = 'completed'
    ORDER  BY completed_date DESC
  LOOP
    IF v_prev IS NULL THEN
      -- Allow streak to start from today or yesterday only
      IF v_date >= CURRENT_DATE - INTERVAL '1 day' THEN
        v_temp := 1;
        v_prev := v_date;
      ELSE
        EXIT;
      END IF;
    ELSIF v_prev - v_date = 1 THEN
      v_temp := v_temp + 1;
      v_prev := v_date;
    ELSE
      EXIT;
    END IF;
  END LOOP;

  v_current := v_temp;

  RETURN QUERY SELECT v_current, GREATEST(v_longest, v_current);
END;
$$;

-- ── 5. AUTO-UPDATED TIMESTAMPS TRIGGER ───────────────────────
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_habits_updated_at
  BEFORE UPDATE ON public.habits
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ── 6. AUTO-CREATE PROFILE ON SIGNUP ──────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
