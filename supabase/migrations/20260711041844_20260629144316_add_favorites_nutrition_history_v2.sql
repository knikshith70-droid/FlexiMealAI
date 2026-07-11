-- Add nutrition column to saved_recipes (nullable, safe for existing rows)
ALTER TABLE saved_recipes ADD COLUMN IF NOT EXISTS nutrition jsonb;

-- favorites
CREATE TABLE IF NOT EXISTS favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  recipe_title text NOT NULL,
  recipe_data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_favorites" ON favorites;
CREATE POLICY "select_own_favorites" ON favorites FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_favorites" ON favorites;
CREATE POLICY "insert_own_favorites" ON favorites FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_favorites" ON favorites;
CREATE POLICY "update_own_favorites" ON favorites FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_favorites" ON favorites;
CREATE POLICY "delete_own_favorites" ON favorites FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id, created_at DESC);

-- nutrition_history
CREATE TABLE IF NOT EXISTS nutrition_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  recipe_title text NOT NULL,
  meal_type text NOT NULL DEFAULT 'dinner',
  recipe_data jsonb NOT NULL,
  nutrition jsonb,
  generated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE nutrition_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_nutrition_history" ON nutrition_history;
CREATE POLICY "select_own_nutrition_history" ON nutrition_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_nutrition_history" ON nutrition_history;
CREATE POLICY "insert_own_nutrition_history" ON nutrition_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_nutrition_history" ON nutrition_history;
CREATE POLICY "update_own_nutrition_history" ON nutrition_history FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_nutrition_history" ON nutrition_history;
CREATE POLICY "delete_own_nutrition_history" ON nutrition_history FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_nutrition_history_user_id ON nutrition_history(user_id, generated_at DESC);
