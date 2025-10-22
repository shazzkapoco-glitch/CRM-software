-- EMERGENCY FIX: Restore login access and assignee lists
-- Run this in Supabase SQL Editor to fix "Profile Not Found" and empty assignee dropdowns

BEGIN;

-- Step 1: Ensure table exists and grant basic access
GRANT SELECT, INSERT, UPDATE ON public.user_profiles TO authenticated;

-- Step 2: Temporarily disable RLS to create missing profiles
ALTER TABLE public.user_profiles DISABLE ROW LEVEL SECURITY;

-- Step 3: Create missing profile rows for all auth.users who don't have profiles
INSERT INTO public.user_profiles (id, email, full_name, role, is_approved)
SELECT 
    u.id,
    COALESCE(u.email, ''),
    COALESCE(u.raw_user_meta_data->>'full_name', split_part(COALESCE(u.email, ''), '@', 1)),
    'viewer' as role,
    false as is_approved
FROM auth.users u
LEFT JOIN public.user_profiles p ON p.id = u.id
WHERE p.id IS NULL;

-- Step 4: Promote specific admin user (replace with your email)
-- IMPORTANT: Change 'YOUR_ADMIN_EMAIL@gmail.com' to your actual admin email
UPDATE public.user_profiles 
SET role = 'full_admin', is_approved = true 
WHERE email = 'imshazz23@gmail.com';

-- Step 5: Auto-approve any existing users for immediate access
-- (You can manually revoke approval later via UI)
UPDATE public.user_profiles 
SET is_approved = true 
WHERE is_approved = false;

-- Step 6: Re-enable RLS and create proper policies
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Drop any existing policies that might conflict
DROP POLICY IF EXISTS "users_can_read_own_profile" ON public.user_profiles;
DROP POLICY IF EXISTS "task_roles_can_read_approved_users" ON public.user_profiles;
DROP POLICY IF EXISTS "admins_can_manage_profiles" ON public.user_profiles;

-- Policy 1: Any authenticated user can read their own profile
CREATE POLICY "users_can_read_own_profile" 
ON public.user_profiles 
FOR SELECT 
TO authenticated 
USING (id = auth.uid());

-- Policy 2: Task creators and above can read approved users (for assignee lists)
CREATE POLICY "task_roles_can_read_approved_users" 
ON public.user_profiles 
FOR SELECT 
TO authenticated 
USING (
    is_approved = true 
    AND EXISTS (
        SELECT 1 FROM public.user_profiles me 
        WHERE me.id = auth.uid() 
        AND me.is_approved = true 
        AND me.role IN ('task_creator', 'limited_admin', 'full_admin')
    )
);

-- Policy 3: Admins can manage all profiles
CREATE POLICY "admins_can_manage_profiles" 
ON public.user_profiles 
FOR ALL 
TO authenticated 
USING (
    EXISTS (
        SELECT 1 FROM public.user_profiles me 
        WHERE me.id = auth.uid() 
        AND me.is_approved = true 
        AND me.role IN ('limited_admin', 'full_admin')
    )
);

COMMIT;

-- Verification queries (run these after the above)
-- 1. Check your profile exists:
-- SELECT id, email, full_name, role, is_approved FROM public.user_profiles WHERE email = 'imshazz23@gmail.com';

-- 2. Check total profiles created:
-- SELECT COUNT(*) as total_profiles FROM public.user_profiles;

-- 3. Check approved users (what task creators will see in assignee dropdown):
-- SELECT id, full_name FROM public.user_profiles WHERE is_approved = true ORDER BY full_name;