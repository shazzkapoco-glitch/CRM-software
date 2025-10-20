-- ============================================================================
-- OPTION 3: Separate Auth Table Pattern (Enterprise)
-- ============================================================================
-- Split user data into public and private tables
-- Apply strict RLS only where needed
-- ============================================================================

BEGIN;

-- Step 1: Disable RLS on user_profiles (public data)
ALTER TABLE public.user_profiles DISABLE ROW LEVEL SECURITY;

-- Step 2: Create separate table for sensitive user data
CREATE TABLE IF NOT EXISTS user_credentials (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    address TEXT,
    sensitive_notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Step 3: Enable RLS on credentials table
ALTER TABLE public.user_credentials ENABLE ROW LEVEL SECURITY;

-- Step 4: Only allow users to see their own credentials
CREATE POLICY "Users can view own credentials"
ON public.user_credentials
FOR SELECT
TO authenticated
USING (id = auth.uid());

-- Step 5: Only admins can see all credentials
CREATE POLICY "Admins can view all credentials"
ON public.user_credentials
FOR SELECT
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

-- ============================================================================
-- ARCHITECTURE:
-- ============================================================================
-- user_profiles (NO RLS):
--   - id, email, full_name, role, is_approved
--   - Everyone can read (needed for app functionality)
--   - Contains no sensitive data
--
-- user_credentials (RLS ENABLED):
--   - id, email, phone, address, sensitive_notes
--   - Users can only see their own
--   - Admins can see all
--   - Contains sensitive information
--
-- BENEFITS:
-- ✅ Public data is freely accessible (no circular dependency)
-- ✅ Sensitive data is properly protected by RLS
-- ✅ Clean separation of concerns
-- ✅ Follows enterprise security patterns
-- ============================================================================
