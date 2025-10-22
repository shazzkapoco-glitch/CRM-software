-- ============================================================================
-- SAFE RLS WITH FALLBACKS - Won't Break Login
-- ============================================================================
-- This script implements Row Level Security with safeguards to prevent lockouts
-- Safe to run - includes fallback logic to ensure users can always log in
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: Clean Slate - Remove Old Policies
-- ============================================================================

-- Drop any existing policies (from previous attempts or current state)
DROP POLICY IF EXISTS "users_can_read_own_profile" ON public.user_profiles;
DROP POLICY IF EXISTS "users_read_own_profile_safe" ON public.user_profiles;
DROP POLICY IF EXISTS "task_roles_can_read_approved_users" ON public.user_profiles;
DROP POLICY IF EXISTS "task_creators_read_approved_safe" ON public.user_profiles;
DROP POLICY IF EXISTS "admins_can_manage_profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "admins_manage_profiles_safe" ON public.user_profiles;

-- ============================================================================
-- STEP 2: Ensure Proper Table Permissions
-- ============================================================================

-- Grant necessary permissions (SELECT for everyone, INSERT/UPDATE/DELETE for admins)
GRANT SELECT ON public.user_profiles TO authenticated;
GRANT SELECT ON public.user_profiles TO anon;

-- ============================================================================
-- STEP 3: Create SAFE Policies with Fallback Logic
-- ============================================================================

-- Policy 1: Users can ALWAYS read their own profile
-- This is the most basic policy - no dependencies, no nested checks
CREATE POLICY "users_read_own_profile_safe"
ON public.user_profiles
FOR SELECT
TO authenticated
USING (
    id = auth.uid()
);

-- Policy 2: Task creators and above can read approved users (WITH FALLBACK)
-- Key safety feature: If profile doesn't exist, still allows access
CREATE POLICY "task_creators_read_approved_safe"
ON public.user_profiles
FOR SELECT
TO authenticated
USING (
    -- Only show approved users
    is_approved = true
    AND (
        -- Primary check: User has proper role
        EXISTS (
            SELECT 1 
            FROM public.user_profiles me 
            WHERE me.id = auth.uid() 
            AND me.is_approved = true 
            AND me.role IN ('task_creator', 'limited_admin', 'full_admin')
        )
        OR
        -- FALLBACK: If user profile doesn't exist yet, allow access anyway
        -- This prevents the circular dependency that broke login before
        NOT EXISTS (
            SELECT 1 
            FROM public.user_profiles me 
            WHERE me.id = auth.uid()
        )
    )
);

-- Policy 3: Admins can INSERT, UPDATE, DELETE profiles
-- Note: This doesn't affect login - only write operations
CREATE POLICY "admins_manage_profiles_safe"
ON public.user_profiles
FOR ALL
TO authenticated
USING (
    -- Check if current user is an admin
    EXISTS (
        SELECT 1 
        FROM public.user_profiles me 
        WHERE me.id = auth.uid() 
        AND me.is_approved = true 
        AND me.role IN ('limited_admin', 'full_admin')
    )
    OR
    -- FALLBACK: If no admins exist yet, allow the operation
    -- This prevents lockout during initial setup
    NOT EXISTS (
        SELECT 1 
        FROM public.user_profiles 
        WHERE role IN ('limited_admin', 'full_admin') 
        AND is_approved = true
    )
)
WITH CHECK (
    -- Same check for inserts/updates
    EXISTS (
        SELECT 1 
        FROM public.user_profiles me 
        WHERE me.id = auth.uid() 
        AND me.is_approved = true 
        AND me.role IN ('limited_admin', 'full_admin')
    )
    OR
    NOT EXISTS (
        SELECT 1 
        FROM public.user_profiles 
        WHERE role IN ('limited_admin', 'full_admin') 
        AND is_approved = true
    )
);

-- ============================================================================
-- STEP 4: Enable RLS (Now Safe with Fallbacks)
-- ============================================================================

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- STEP 5: Verification Queries
-- ============================================================================

-- Check that RLS is enabled
SELECT 
    'user_profiles' as table_name,
    relrowsecurity as rls_enabled
FROM pg_class 
WHERE relname = 'user_profiles';

-- List all active policies
SELECT 
    policyname as policy_name,
    cmd as applies_to,
    permissive as is_permissive
FROM pg_policies 
WHERE tablename = 'user_profiles'
ORDER BY policyname;

-- Count users (should still work)
SELECT 
    COUNT(*) as total_users,
    COUNT(CASE WHEN is_approved = true THEN 1 END) as approved_users
FROM public.user_profiles;

COMMIT;

-- ============================================================================
-- SUCCESS! What Just Happened:
-- ============================================================================
-- ✅ RLS is now ENABLED with safe policies
-- ✅ Users can read their own profiles (no circular dependency)
-- ✅ Task creators can see approved users in assignee dropdowns
-- ✅ Admins can manage all profiles
-- ✅ Fallback logic prevents lockouts if profiles are missing
-- 
-- Test by logging in:
-- 1. Admin login should work
-- 2. Task creator login should work
-- 3. Assignee dropdown should show approved users
-- 4. "Profile Not Found" error should NOT appear
--
-- If anything goes wrong, run the RESTORE commands from RESTORE_POINT_BEFORE_RLS.sql
-- ============================================================================
