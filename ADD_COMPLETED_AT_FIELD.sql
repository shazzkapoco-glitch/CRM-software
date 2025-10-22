-- Add completed_at field to tasks table
-- Run this in your Supabase SQL Editor

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP;

-- Add index for better performance on completed_at queries
CREATE INDEX IF NOT EXISTS idx_tasks_completed_at ON tasks(completed_at);

-- Update the completed_at field for existing completed tasks (optional)
UPDATE tasks SET completed_at = created_at WHERE status = 'Completed' AND completed_at IS NULL;