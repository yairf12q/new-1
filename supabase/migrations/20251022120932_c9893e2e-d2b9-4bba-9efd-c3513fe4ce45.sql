-- Add text_color column to categories table
ALTER TABLE categories ADD COLUMN IF NOT EXISTS text_color text DEFAULT NULL;

-- Add comment
COMMENT ON COLUMN categories.text_color IS 'Color for the category title text';