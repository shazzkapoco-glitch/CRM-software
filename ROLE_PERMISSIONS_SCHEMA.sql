-- Create role_permissions table to store granular permissions for each role
CREATE TABLE IF NOT EXISTS role_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role TEXT NOT NULL,
  permission_key TEXT NOT NULL,
  is_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(role, permission_key)
);

-- Enable RLS
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

-- Only full_admin can read and modify role_permissions
CREATE POLICY "Full admins can read role_permissions"
  ON role_permissions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.id = auth.uid()
      AND user_profiles.role = 'full_admin'
      AND user_profiles.is_approved = true
    )
  );

CREATE POLICY "Full admins can insert role_permissions"
  ON role_permissions FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.id = auth.uid()
      AND user_profiles.role = 'full_admin'
      AND user_profiles.is_approved = true
    )
  );

CREATE POLICY "Full admins can update role_permissions"
  ON role_permissions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.id = auth.uid()
      AND user_profiles.role = 'full_admin'
      AND user_profiles.is_approved = true
    )
  );

CREATE POLICY "Full admins can delete role_permissions"
  ON role_permissions FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.id = auth.uid()
      AND user_profiles.role = 'full_admin'
      AND user_profiles.is_approved = true
    )
  );

-- Insert default permissions for each role
-- Viewer permissions
INSERT INTO role_permissions (role, permission_key, is_enabled) VALUES
  ('viewer', 'view_tasks', true),
  ('viewer', 'change_status', false),
  ('viewer', 'change_assigned_to', false),
  ('viewer', 'edit_task_title', false),
  ('viewer', 'edit_task_description', false),
  ('viewer', 'add_task', false),
  ('viewer', 'delete_task', false),
  ('viewer', 'add_assets', false),
  ('viewer', 'delete_assets', false),
  ('viewer', 'add_comments', false)
ON CONFLICT (role, permission_key) DO NOTHING;

-- Task Creator permissions
INSERT INTO role_permissions (role, permission_key, is_enabled) VALUES
  ('task_creator', 'view_tasks', true),
  ('task_creator', 'change_status', true),
  ('task_creator', 'change_assigned_to', true),
  ('task_creator', 'edit_task_title', true),
  ('task_creator', 'edit_task_description', true),
  ('task_creator', 'add_task', true),
  ('task_creator', 'delete_task', false),
  ('task_creator', 'add_assets', true),
  ('task_creator', 'delete_assets', false),
  ('task_creator', 'add_comments', true)
ON CONFLICT (role, permission_key) DO NOTHING;

-- Limited Admin permissions
INSERT INTO role_permissions (role, permission_key, is_enabled) VALUES
  ('limited_admin', 'view_tasks', true),
  ('limited_admin', 'change_status', true),
  ('limited_admin', 'change_assigned_to', true),
  ('limited_admin', 'edit_task_title', true),
  ('limited_admin', 'edit_task_description', true),
  ('limited_admin', 'add_task', true),
  ('limited_admin', 'delete_task', true),
  ('limited_admin', 'add_assets', true),
  ('limited_admin', 'delete_assets', true),
  ('limited_admin', 'add_comments', true),
  ('limited_admin', 'manage_categories', true),
  ('limited_admin', 'add_client', true)
ON CONFLICT (role, permission_key) DO NOTHING;

-- Full Admin permissions (all enabled by default)
INSERT INTO role_permissions (role, permission_key, is_enabled) VALUES
  ('full_admin', 'view_tasks', true),
  ('full_admin', 'change_status', true),
  ('full_admin', 'change_assigned_to', true),
  ('full_admin', 'edit_task_title', true),
  ('full_admin', 'edit_task_description', true),
  ('full_admin', 'add_task', true),
  ('full_admin', 'delete_task', true),
  ('full_admin', 'add_assets', true),
  ('full_admin', 'delete_assets', true),
  ('full_admin', 'add_comments', true),
  ('full_admin', 'manage_categories', true),
  ('full_admin', 'add_client', true),
  ('full_admin', 'delete_client', true),
  ('full_admin', 'manage_users', true),
  ('full_admin', 'manage_permissions', true)
ON CONFLICT (role, permission_key) DO NOTHING;

-- Create an updated_at trigger
CREATE OR REPLACE FUNCTION update_role_permissions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER role_permissions_updated_at
  BEFORE UPDATE ON role_permissions
  FOR EACH ROW
  EXECUTE FUNCTION update_role_permissions_updated_at();
