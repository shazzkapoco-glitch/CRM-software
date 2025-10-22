-- STEP 3: Create basic RLS policies and re-enable security
-- Run this after STEP 2

-- Drop existing policies if any
DROP POLICY IF EXISTS "users_can_read_own_profile" ON public.user_profiles;
DROP POLICY IF EXISTS "task_roles_can_read_approved_users" ON public.user_profiles;
DROP POLICY IF EXISTS "admins_can_manage_profiles" ON public.user_profiles;

-- Create basic policies
CREATE POLICY "users_can_read_own_profile" 
ON public.user_profiles 
FOR SELECT 
TO authenticated 
USING (id = auth.uid());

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

-- Re-enable RLS
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Test query - should show approved users
SELECT id, full_name, email, role 
FROM public.user_profiles 
WHERE is_approved = true 
ORDER BY full_name;