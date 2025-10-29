-- Add color columns to task_custom_data table
ALTER TABLE task_custom_data 
ADD COLUMN IF NOT EXISTS background_color text,
ADD COLUMN IF NOT EXISTS text_color text;