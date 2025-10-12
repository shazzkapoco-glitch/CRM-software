-- Migration: Add timestamp fields to tasks table
-- Run this in Supabase SQL Editor

-- Add created_at_pk (Pakistan time) column if it doesn't exist
ALTER TABLE tasks
ADD COLUMN IF NOT EXISTS created_at_pk TIMESTAMPTZ DEFAULT (NOW() AT TIME ZONE 'Asia/Karachi');

-- Add completed_at_pk (Pakistan time) column if it doesn't exist
ALTER TABLE tasks
ADD COLUMN IF NOT EXISTS completed_at_pk TIMESTAMPTZ;

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_tasks_created_at_pk ON tasks(created_at_pk);
CREATE INDEX IF NOT EXISTS idx_tasks_completed_at_pk ON tasks(completed_at_pk);

-- Update existing tasks to have created_at_pk based on created_at
UPDATE tasks
SET created_at_pk = created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Karachi'
WHERE created_at_pk IS NULL AND created_at IS NOT NULL;

-- Comment on columns
COMMENT ON COLUMN tasks.created_at_pk IS 'Task creation timestamp in Pakistan timezone (GMT+5)';
COMMENT ON COLUMN tasks.completed_at_pk IS 'Task completion timestamp in Pakistan timezone (GMT+5)';
