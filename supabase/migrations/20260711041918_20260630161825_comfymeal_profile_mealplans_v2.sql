-- 1. Add theme columns to profiles (idempotent)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name = 'profiles' AND column_name = 'cuisine_theme') THEN
    ALTER TABLE profiles ADD COLUMN cuisine_theme text[] NOT NULL DEFAULT '{}';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name = 'profiles' AND column_name = 'comfort_style') THEN
    ALTER TABLE profiles ADD COLUMN comfort_style text[] NOT NULL DEFAULT '{}';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name = 'profiles' AND column_name = 'adventure_level') THEN
    ALTER TABLE profiles ADD COLUMN adventure_level text[] NOT NULL DEFAULT '{}';
  END IF;
END $$;

-- 2. Extend custom_options category CHECK to include all known categories
ALTER TABLE custom_options DROP CONSTRAINT IF EXISTS custom_options_category_check;
ALTER TABLE custom_options ADD CONSTRAINT custom_options_category_check
  CHECK (category IN ('allergy', 'lifestyle', 'cuisine', 'goal', 'cuisine_theme', 'comfort_style', 'adventure_level', 'cooking_skill', 'meal_occasion', 'flavor_profile', 'meal_type'));

-- 3. Seed the new onboarding chip options (idempotent via ON CONFLICT)
INSERT INTO custom_options (category, value) VALUES
  ('cuisine_theme', 'south indian'),
  ('cuisine_theme', 'north indian'),
  ('cuisine_theme', 'continental'),
  ('cuisine_theme', 'asian'),
  ('cuisine_theme', 'mixed'),
  ('comfort_style', 'homestyle comfort'),
  ('comfort_style', 'high-protein'),
  ('comfort_style', 'light & healthy'),
  ('comfort_style', 'spicy & flavorful'),
  ('comfort_style', 'experimental'),
  ('adventure_level', 'familiar favorites'),
  ('adventure_level', 'open to some variety'),
  ('adventure_level', 'love trying new')
ON CONFLICT (category, value) DO NOTHING;

-- 4. meal_plans table
CREATE TABLE IF NOT EXISTS meal_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  duration text NOT NULL,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  plan_data jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE meal_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_meal_plans" ON meal_plans;
CREATE POLICY "select_own_meal_plans" ON meal_plans FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_meal_plans" ON meal_plans;
CREATE POLICY "insert_own_meal_plans" ON meal_plans FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_meal_plans" ON meal_plans;
CREATE POLICY "update_own_meal_plans" ON meal_plans FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_meal_plans" ON meal_plans;
CREATE POLICY "delete_own_meal_plans" ON meal_plans FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_meal_plans_user_id ON meal_plans(user_id, created_at DESC);
