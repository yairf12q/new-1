-- Fix the search_path security issue by recreating the function with proper settings
DROP TRIGGER IF EXISTS update_project_folders_updated_at ON public.project_folders;
DROP FUNCTION IF EXISTS public.update_project_folders_updated_at() CASCADE;

CREATE OR REPLACE FUNCTION public.update_project_folders_updated_at()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Recreate the trigger
CREATE TRIGGER update_project_folders_updated_at
BEFORE UPDATE ON public.project_folders
FOR EACH ROW
EXECUTE FUNCTION public.update_project_folders_updated_at();