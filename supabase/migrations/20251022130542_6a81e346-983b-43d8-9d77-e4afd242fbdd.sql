-- Drop existing foreign key constraint if exists
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_category_id_fkey;

-- Add new foreign key with ON DELETE SET NULL
-- This means when a category is deleted, tasks will remain but their category_id will be set to NULL
ALTER TABLE tasks 
ADD CONSTRAINT tasks_category_id_fkey 
FOREIGN KEY (category_id) 
REFERENCES categories(id) 
ON DELETE SET NULL;