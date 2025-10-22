-- Add new permissions for task detail popup editing
-- Run this in your Supabase SQL Editor

-- Add permissions for Viewer role
INSERT INTO role_permissions (role, permission_key, is_enabled) VALUES
  ('viewer', 'edit_task_popup', false),
  ('viewer', 'edit_status_popup', false)
ON CONFLICT (role, permission_key) DO NOTHING;

-- Add permissions for Task Creator role
INSERT INTO role_permissions (role, permission_key, is_enabled) VALUES
  ('task_creator', 'edit_task_popup', true),
  ('task_creator', 'edit_status_popup', true)
ON CONFLICT (role, permission_key) DO NOTHING;

-- Add permissions for Limited Admin role
INSERT INTO role_permissions (role, permission_key, is_enabled) VALUES
  ('limited_admin', 'edit_task_popup', true),
  ('limited_admin', 'edit_status_popup', true)
ON CONFLICT (role, permission_key) DO NOTHING;

-- Add permissions for Full Admin role
INSERT INTO role_permissions (role, permission_key, is_enabled) VALUES
  ('full_admin', 'edit_task_popup', true),
  ('full_admin', 'edit_status_popup', true)
ON CONFLICT (role, permission_key) DO NOTHING;

-- Verify the new permissions were added
SELECT role, permission_key, is_enabled 
FROM role_permissions 
WHERE permission_key IN ('edit_task_popup', 'edit_status_popup')
ORDER BY role, permission_key;
