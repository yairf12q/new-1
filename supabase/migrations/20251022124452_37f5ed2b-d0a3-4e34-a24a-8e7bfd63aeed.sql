-- Allow tasks to exist without a category
ALTER TABLE tasks 
ALTER COLUMN category_id DROP NOT NULL;