-- Create table for custom column data
CREATE TABLE IF NOT EXISTS public.task_custom_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  column_id TEXT NOT NULL,
  value JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(project_id, task_id, column_id)
);

-- Enable RLS
ALTER TABLE public.task_custom_data ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Authenticated users can view custom data"
  ON public.task_custom_data
  FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert custom data"
  ON public.task_custom_data
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects
      WHERE projects.id = task_custom_data.project_id
    )
  );

CREATE POLICY "Authenticated users can update custom data"
  ON public.task_custom_data
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete custom data"
  ON public.task_custom_data
  FOR DELETE
  USING (true);

CREATE POLICY "Admins can manage all custom data"
  ON public.task_custom_data
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Create index for better performance
CREATE INDEX idx_task_custom_data_project_task ON public.task_custom_data(project_id, task_id);
CREATE INDEX idx_task_custom_data_column ON public.task_custom_data(column_id);