-- 1. Users Profile Table (linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'parent', 'teacher')),
  grade_level TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Graded Malayalam Reading Exercises
CREATE TABLE IF NOT EXISTS public.reading_exercises (
  exercise_id SERIAL PRIMARY KEY,
  level TEXT NOT NULL CHECK (level IN ('letter', 'word', 'sentence')),
  malayalam_text TEXT NOT NULL,
  difficulty_tag TEXT DEFAULT 'beginner',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Student Reading Attempts
CREATE TABLE IF NOT EXISTS public.reading_attempts (
  attempt_id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  exercise_id INT NOT NULL REFERENCES public.reading_exercises(exercise_id) ON DELETE CASCADE,
  accuracy_score NUMERIC(5,2) DEFAULT 100.00,
  time_taken_sec INT DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('completed', 'retry')),
  attempted_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Difficult Letters / Conjuncts Tracker
CREATE TABLE IF NOT EXISTS public.difficult_units (
  unit_id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  grapheme TEXT NOT NULL,
  error_count INT DEFAULT 1,
  last_practiced TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, grapheme)
);

-- Seed initial graded Malayalam reading exercises
INSERT INTO public.reading_exercises (level, malayalam_text, difficulty_tag) VALUES
  ('letter', 'അ ആ ഇ ഈ ഉ ഊ', 'vowels'),
  ('letter', 'ക ഖ ഗ ഘ ങ', 'consonants'),
  ('word', 'കമലം', 'simple_word'),
  ('word', 'മഴവില്ല്', 'chillu_word'),
  ('word', 'വിദ്യാലയം', 'conjunct_word'),
  ('word', 'നമസ്കാരം', 'conjunct_word'),
  ('word', 'ചന്ദ്രക്കല', 'conjunct_word'),
  ('sentence', 'കുട്ടികൾ പുസ്തകം വായിക്കുന്നു.', 'sentence_basic'),
  ('sentence', 'അമ്മ മധുരമുള്ള പഴങ്ങൾ കൊണ്ടുവന്നു.', 'sentence_intermediate');