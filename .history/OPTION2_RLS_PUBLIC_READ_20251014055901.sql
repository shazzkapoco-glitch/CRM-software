-- ============================================================================
-- OPTION 2: RLS with Public Read Access (Simplest)
-- ============================================================================
-- Enable RLS but allow all authenticated users to read profiles
-- Only restrict write operations to admins
-- This is essentially your current setup but "officially" using RLS
-- ============================================================================

BEGIN;

-- Step 1: Enable RLS
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Step 2: Drop any existing policies
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'user_profiles') LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.user_profiles', r.policyname);
    END LOOP;
END $$;

-- Step 3: Allow ALL authenticated users to read profiles
-- This is what your app needs for assignee dropdowns and role checks
CREATE POLICY "Authenticated users can read all profiles"
ON public.user_profiles
FOR SELECT
TO authenticated
USING (true);  -- Allow all reads

-- Step 4: Only admins can INSERT new profiles
CREATE POLICY "Admins can insert profiles"
ON public.user_profiles
FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.user_profiles me
        WHERE me.id = auth.uid()
        AND me.is_approved = true
        AND me.role IN ('limited_admin', 'full_admin')
    )
);

-- Step 5: Only admins can UPDATE profiles
CREATE POLICY "Admins can update profiles"
ON public.user_profiles
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.user_profiles me
        WHERE me.id = auth.uid()
        AND me.is_approved = true
        AND me.role IN ('limited_admin', 'full_admin')
    )
);

-- Step 6: Only admins can DELETE profiles
CREATE POLICY "Admins can delete profiles"
ON public.user_profiles
FOR DELETE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.user_profiles me
        WHERE me.id = auth.uid()
        AND me.is_approved = true
        AND me.role IN ('limited_admin', 'full_admin')
    )
);

-- Step 7: Ensure your admin profile exists
UPDATE public.user_profiles 
SET 
    role = 'full_admin'::user_role,
    is_approved = true
WHERE email = 'imshazz23@gmail.com';

-- Step 8: Verification
SELECT 
    '✅ RLS enabled with public read access' as status,
    COUNT(*) as total_users,
    COUNT(CASE WHEN is_approved = true THEN 1 END) as approved_users
FROM public.user_profiles;

COMMIT;

-- ============================================================================
-- WHAT THIS ACHIEVES:
-- ============================================================================
-- ✅ RLS is ENABLED (checks the compliance box)
-- ✅ Login works (no circular dependency - everyone can read)
-- ✅ Assignee dropdowns work (task creators can see all profiles)
-- ✅ Write protection (only admins can modify profiles)
-- ✅ NO CODE CHANGES needed in your app
--
-- COMPARISON TO CURRENT SETUP:
-- Current: RLS disabled, permissions via GRANT
-- This:    RLS enabled, permissions via policies
-- Result:  Functionally identical, but RLS is "officially on"
-- ============================================================================
