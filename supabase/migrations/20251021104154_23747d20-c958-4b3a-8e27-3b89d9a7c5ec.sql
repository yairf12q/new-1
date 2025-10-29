-- Create project_folders table
CREATE TABLE IF NOT EXISTS public.project_folders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add folder_id column to projects table if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'projects' 
    AND column_name = 'folder_id'
  ) THEN
    ALTER TABLE public.projects ADD COLUMN folder_id UUID REFERENCES public.project_folders(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Enable Row Level Security
ALTER TABLE public.project_folders ENABLE ROW LEVEL SECURITY;

-- Create policies for project_folders
CREATE POLICY "Users can view all folders" 
ON public.project_folders 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create their own folders" 
ON public.project_folders 
FOR INSERT 
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own folders" 
ON public.project_folders 
FOR UPDATE 
USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own folders" 
ON public.project_folders 
FOR DELETE 
USING (auth.uid() = created_by);

-- Create trigger for automatic timestamp updates
CREATE OR REPLACE FUNCTION public.update_project_folders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_project_folders_updated_at
BEFORE UPDATE ON public.project_folders
FOR EACH ROW
EXECUTE FUNCTION public.update_project_folders_updated_at();