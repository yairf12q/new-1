-- Create project_data_tables table for storing imported data tables
CREATE TABLE IF NOT EXISTS public.project_data_tables (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  table_name text NOT NULL,
  original_filename text NOT NULL,
  columns_schema jsonb NOT NULL DEFAULT '[]'::jsonb,
  data jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.project_data_tables ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view project data tables"
  ON public.project_data_tables
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = project_data_tables.project_id
    )
  );

CREATE POLICY "Users can create data tables"
  ON public.project_data_tables
  FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their data tables"
  ON public.project_data_tables
  FOR UPDATE
  USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their data tables"
  ON public.project_data_tables
  FOR DELETE
  USING (auth.uid() = created_by);

CREATE POLICY "Admins can manage all data tables"
  ON public.project_data_tables
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Add trigger for updated_at
CREATE TRIGGER update_project_data_tables_updated_at
  BEFORE UPDATE ON public.project_data_tables
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add index for faster queries
CREATE INDEX idx_project_data_tables_project_id ON public.project_data_tables(project_id);
CREATE INDEX idx_project_data_tables_created_by ON public.project_data_tables(created_by);