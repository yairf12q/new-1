-- Fix the foreign key constraint to allow category deletion
-- First drop the existing constraint
ALTER TABLE public.tasks 
DROP CONSTRAINT IF EXISTS tasks_category_id_fkey;

-- Add it back with ON DELETE SET NULL
ALTER TABLE public.tasks
ADD CONSTRAINT tasks_category_id_fkey 
FOREIGN KEY (category_id) 
REFERENCES public.categories(id) 
ON DELETE SET NULL;