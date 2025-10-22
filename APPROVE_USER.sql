-- Approve a pending user account
-- Replace the email with the actual user's email

-- 1. Check all pending users
SELECT
  id,
  email,
  full_name,
  role,
  is_approved,
  created_at
FROM user_profiles
WHERE is_approved = false
ORDER BY created_at DESC;

-- 2. Approve specific user (replace email with actual email)
UPDATE user_profiles
SET
  is_approved = true,
  role = 'viewer'  -- Change to 'editor', 'admin', or 'full_admin' if needed
WHERE email = 'shazzkapco@gmail.com';

-- 3. Verify the user is now approved
SELECT
  id,
  email,
  full_name,
  role,
  is_approved
FROM user_profiles
WHERE email = 'shazzkapco@gmail.com';

-- Available roles:
-- 'viewer' - Can only view tasks
-- 'editor' - Can view and edit tasks
-- 'admin' - Can manage tasks and users
-- 'full_admin' - Full system access
