ALTER TABLE custom_options
  ALTER COLUMN created_by SET DEFAULT auth.uid();

DROP POLICY IF EXISTS "insert_custom_options" ON custom_options;
CREATE POLICY "insert_custom_options" ON custom_options FOR INSERT
  TO authenticated WITH CHECK (true);
