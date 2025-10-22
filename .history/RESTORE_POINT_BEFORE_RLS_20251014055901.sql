-- ============================================================================
-- RESTORE POINT: Save Current Working State (Before Applying RLS)
-- ============================================================================
-- Run this FIRST to create a backup of your working configuration
-- If anything goes wrong with the new RLS policies, use the restore commands below

-- Current timestamp for reference
SELECT NOW() as restore_point_created_at;

-- ============================================================================
-- CURRENT STATE SNAPSHOT
-- ============================================================================

-- 1. Check current RLS status
SELECT 
    'user_profiles' as table_name,
    relrowsecurity as rls_enabled,
    relforcerowsecurity as rls_forced
FROM pg_class 
WHERE relname = 'user_profiles';

-- 2. Current policies (should show none or old ones)
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'user_profiles';

-- 3. Current users in the system
SELECT 
    COUNT(*) as total_users,
    COUNT(CASE WHEN is_approved = true THEN 1 END) as approved_users,
    COUNT(CASE WHEN role = 'full_admin' THEN 1 END) as admins,
    COUNT(CASE WHEN role = 'task_creator' THEN 1 END) as task_creators
FROM public.user_profiles;

-- 4. List all users for reference
SELECT id, email, full_name, role, is_approved 
FROM public.user_profiles 
ORDER BY role DESC, email;

-- ============================================================================
-- EMERGENCY RESTORE COMMANDS
-- ============================================================================
-- If the new RLS policies break anything, run these commands:

/*
-- RESTORE STEP 1: Disable RLS completely
ALTER TABLE public.user_profiles DISABLE ROW LEVEL SECURITY;

-- RESTORE STEP 2: Drop any new policies
DROP POLICY IF EXISTS "users_read_own_profile_safe" ON public.user_profiles;
DROP POLICY IF EXISTS "task_creators_read_approved_safe" ON public.user_profiles;
DROP POLICY IF EXISTS "admins_manage_profiles_safe" ON public.user_profiles;

-- RESTORE STEP 3: Grant full access (working state)
GRANT ALL PRIVILEGES ON public.user_profiles TO authenticated;
GRANT ALL PRIVILEGES ON public.user_profiles TO anon;
GRANT ALL PRIVILEGES ON public.user_profiles TO postgres;

-- RESTORE STEP 4: Verify restore worked
SELECT COUNT(*) as users_accessible FROM public.user_profiles;

-- RESTORE STEP 5: Test login by checking your profile
SELECT id, email, full_name, role, is_approved 
FROM public.user_profiles 
WHERE email = 'imshazz23@gmail.com';

-- If you see your profile above, login should work again!
*/

-- ============================================================================
-- NOTES
-- ============================================================================
-- This restore point was created before applying SAFE_RLS_WITH_FALLBACKS.sql
-- Your current working state has:
--   - RLS DISABLED on user_profiles
--   - Full access granted to authenticated users
--   - No restrictive policies in place
--
-- This is a safe, functional state you can always return to
-- ============================================================================
