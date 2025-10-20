-- ============================================================================
-- OPTION 1: RLS with Service Role Pattern (RPC Functions)
-- ============================================================================
-- This allows RLS to be enabled while avoiding circular dependencies
-- by using RPC functions that run with elevated privileges
-- ============================================================================

BEGIN;

-- Step 1: Enable RLS on user_profiles
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Step 2: Create restrictive base policies (default deny)
DROP POLICY IF EXISTS "Service role only" ON public.user_profiles;
CREATE POLICY "Service role only"
ON public.user_profiles
FOR ALL
TO authenticated
USING (false);  -- Deny all direct access

-- Step 3: Create RPC function to get own profile (bypasses RLS)
CREATE OR REPLACE FUNCTION get_my_profile()
RETURNS TABLE (
    id UUID,
    email TEXT,
    full_name TEXT,
    role user_role,
    is_approved BOOLEAN
) 
LANGUAGE plpgsql
SECURITY DEFINER  -- Runs with function creator's privileges
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        p.email,
        p.full_name,
        p.role,
        p.is_approved
    FROM public.user_profiles p
    WHERE p.id = auth.uid();
END;
$$;

-- Step 4: Create RPC function to get approved assignees
CREATE OR REPLACE FUNCTION get_approved_assignees()
RETURNS TABLE (
    id UUID,
    full_name TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    current_user_role user_role;
    current_user_approved BOOLEAN;
BEGIN
    -- Check if current user has permission
    SELECT p.role, p.is_approved 
    INTO current_user_role, current_user_approved
    FROM public.user_profiles p
    WHERE p.id = auth.uid();

    -- Only task creators and above can see assignees
    IF current_user_approved AND current_user_role IN ('task_creator', 'limited_admin', 'full_admin') THEN
        RETURN QUERY
        SELECT 
            p.id,
            p.full_name
        FROM public.user_profiles p
        WHERE p.is_approved = true
        ORDER BY p.full_name;
    ELSE
        -- Return empty result for unauthorized users
        RETURN;
    END IF;
END;
$$;

-- Step 5: Create RPC function for admins to manage users
CREATE OR REPLACE FUNCTION admin_get_all_users()
RETURNS TABLE (
    id UUID,
    email TEXT,
    full_name TEXT,
    role user_role,
    is_approved BOOLEAN,
    created_at TIMESTAMP
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    current_user_role user_role;
    current_user_approved BOOLEAN;
BEGIN
    -- Check if current user is admin
    SELECT p.role, p.is_approved 
    INTO current_user_role, current_user_approved
    FROM public.user_profiles p
    WHERE p.id = auth.uid();

    IF current_user_approved AND current_user_role IN ('limited_admin', 'full_admin') THEN
        RETURN QUERY
        SELECT 
            p.id,
            p.email,
            p.full_name,
            p.role,
            p.is_approved,
            p.created_at
        FROM public.user_profiles p
        ORDER BY p.created_at DESC;
    ELSE
        RAISE EXCEPTION 'Unauthorized: Admin access required';
    END IF;
END;
$$;

-- Step 6: Create RPC function for admins to update user roles
CREATE OR REPLACE FUNCTION admin_update_user(
    target_user_id UUID,
    new_role user_role,
    new_approved BOOLEAN
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    current_user_role user_role;
    current_user_approved BOOLEAN;
BEGIN
    -- Check if current user is admin
    SELECT p.role, p.is_approved 
    INTO current_user_role, current_user_approved
    FROM public.user_profiles p
    WHERE p.id = auth.uid();

    IF NOT (current_user_approved AND current_user_role IN ('limited_admin', 'full_admin')) THEN
        RAISE EXCEPTION 'Unauthorized: Admin access required';
    END IF;

    -- Update the target user
    UPDATE public.user_profiles
    SET 
        role = new_role,
        is_approved = new_approved,
        updated_at = NOW()
    WHERE id = target_user_id;

    RETURN TRUE;
END;
$$;

COMMIT;

-- ============================================================================
-- USAGE IN YOUR APP:
-- ============================================================================
-- Instead of:
--   supabase.from('user_profiles').select('*').eq('id', userId)
-- 
-- Use:
--   supabase.rpc('get_my_profile')
--   supabase.rpc('get_approved_assignees')
--   supabase.rpc('admin_get_all_users')
--   supabase.rpc('admin_update_user', { target_user_id, new_role, new_approved })
--
-- This requires updating your app code:
--   - src/contexts/AuthContext.tsx (use get_my_profile)
--   - src/components/AddTaskDialog.tsx (use get_approved_assignees)
--   - src/pages/UserManagement.tsx (use admin functions)
-- ============================================================================
