-- Supabase Authentication & User Management Schema
-- Run this in Supabase SQL Editor

-- 1. Enable email confirmation (Go to Authentication > Settings in Supabase dashboard)
-- Set "Enable email confirmations" to ON

-- 2. Create user_roles enum type
CREATE TYPE user_role AS ENUM ('viewer', 'task_creator', 'limited_admin', 'full_admin');

-- 3. Create user_profiles table (linked to auth.users)
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role user_role DEFAULT 'viewer',
  is_approved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 4. Create admin_credentials table (for secure credential storage)
CREATE TABLE IF NOT EXISTS admin_credentials (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 5. Create function to auto-create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email, full_name, role, is_approved)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    'viewer',
    FALSE
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Create trigger to auto-create profile on user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. Enable Row Level Security
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_credentials ENABLE ROW LEVEL SECURITY;

-- 8. Create RLS policies for user_profiles
-- Users can read their own profile
CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = id);

-- Full admins can view all profiles
CREATE POLICY "Admins can view all profiles"
  ON user_profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'full_admin' AND is_approved = TRUE
    )
  );

-- Full admins can update all profiles
CREATE POLICY "Admins can update all profiles"
  ON user_profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'full_admin' AND is_approved = TRUE
    )
  );

-- 9. Create RLS policies for admin_credentials
-- Only full admins can read credentials
CREATE POLICY "Only admins can view credentials"
  ON admin_credentials FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'full_admin' AND is_approved = TRUE
    )
  );

-- 10. Insert default admin credentials (you'll need to hash these properly)
-- For now, we'll use a simple hash. In production, use bcrypt or similar.
INSERT INTO admin_credentials (username, password_hash, role) VALUES
  ('napollocrm', 'hashed_Napollo#345#@', 'full_admin'),
  ('napollocrm', 'hashed_Napollo##786##@', 'limited_admin')
ON CONFLICT (username) DO NOTHING;

-- Note: You should replace 'hashed_*' with actual bcrypt hashes
-- We'll handle proper hashing in the application code

-- 11. Create function to check user permissions
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
DECLARE
  user_role_val user_role;
BEGIN
  SELECT role INTO user_role_val
  FROM user_profiles
  WHERE id = auth.uid() AND is_approved = TRUE;

  RETURN COALESCE(user_role_val, 'viewer');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. Update tasks table to track who completed tasks
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completed_by UUID REFERENCES auth.users(id);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP;

-- 13. Create activity log table
CREATE TABLE IF NOT EXISTS activity_log (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view activity log"
  ON activity_log FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role IN ('full_admin', 'limited_admin') AND is_approved = TRUE
    )
  );

-- 14. Success message
SELECT 'Authentication schema created successfully!' AS status;
