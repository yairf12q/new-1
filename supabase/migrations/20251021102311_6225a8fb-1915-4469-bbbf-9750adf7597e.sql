-- Trigger types regeneration
-- This is a no-op migration to force Supabase types to regenerate
-- All tables already exist and are properly configured

COMMENT ON TABLE public.projects IS 'Projects table - stores project information';
COMMENT ON TABLE public.tasks IS 'Tasks table - stores task templates';
COMMENT ON TABLE public.project_tasks IS 'Project tasks table - links tasks to projects';
COMMENT ON TABLE public.categories IS 'Categories table - stores task categories';
COMMENT ON TABLE public.task_attachments IS 'Task attachments table - stores file attachments';
COMMENT ON TABLE public.task_reminders IS 'Task reminders table - stores task reminders';
COMMENT ON TABLE public.task_notifications IS 'Task notifications table - stores notifications';
COMMENT ON TABLE public.task_dependencies IS 'Task dependencies table - stores task dependencies';
COMMENT ON TABLE public.project_backups IS 'Project backups table - stores project backups';
COMMENT ON TABLE public.kanban_statuses IS 'Kanban statuses table - stores kanban board statuses';
COMMENT ON TABLE public.profiles IS 'Profiles table - stores user profile information';
COMMENT ON TABLE public.user_roles IS 'User roles table - stores user role assignments';