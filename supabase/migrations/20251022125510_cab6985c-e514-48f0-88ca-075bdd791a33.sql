-- Add text_color to tasks table if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'tasks' AND column_name = 'text_color'
  ) THEN
    ALTER TABLE tasks ADD COLUMN text_color text;
  END IF;
END $$;