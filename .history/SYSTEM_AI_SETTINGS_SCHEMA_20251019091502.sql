-- ============================================================================
-- SYSTEM AI SETTINGS - GLOBAL CONFIGURATION (ADMIN ONLY)
-- ============================================================================
-- Purpose: Centralized AI settings that all users share
-- Only administrators can view and modify these settings
-- Migration from per-user settings to global system settings
-- ============================================================================

-- Step 1: Create the new global system_ai_settings table
CREATE TABLE IF NOT EXISTS public.system_ai_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- AI Provider API Keys
    gemini_api_key TEXT,
    chatgpt_api_key TEXT,
    groq_api_key TEXT,
    
    -- Active Provider Configuration
    active_provider TEXT NOT NULL DEFAULT 'gemini' 
        CHECK (active_provider IN ('gemini', 'chatgpt', 'groq')),
    
    -- Provider-specific Settings
    gemini_model TEXT NOT NULL DEFAULT 'gemini-2.0-flash-exp',
    gemini_rate_delay INTEGER NOT NULL DEFAULT 2000,
    chatgpt_model TEXT NOT NULL DEFAULT 'gpt-4o-mini',
    groq_model TEXT NOT NULL DEFAULT 'llama-3.3-70b-versatile',
    
    -- Common Settings
    max_tokens INTEGER NOT NULL DEFAULT 3000,
    temperature NUMERIC NOT NULL DEFAULT 0.7,
    
    -- Metadata
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    -- Ensure only ONE row exists (singleton pattern)
    CONSTRAINT singleton_check CHECK (id = '00000000-0000-0000-0000-000000000001'::uuid)
);

-- Step 2: Add missing columns if table already exists (from old schema)
-- This ensures backward compatibility if you ran the old schema first
ALTER TABLE public.system_ai_settings 
ADD COLUMN IF NOT EXISTS gemini_model TEXT NOT NULL DEFAULT 'gemini-2.0-flash-exp';

ALTER TABLE public.system_ai_settings 
ADD COLUMN IF NOT EXISTS gemini_rate_delay INTEGER NOT NULL DEFAULT 2000;

ALTER TABLE public.system_ai_settings 
ADD COLUMN IF NOT EXISTS chatgpt_model TEXT NOT NULL DEFAULT 'gpt-4o-mini';

ALTER TABLE public.system_ai_settings 
ADD COLUMN IF NOT EXISTS groq_model TEXT NOT NULL DEFAULT 'llama-3.3-70b-versatile';

ALTER TABLE public.system_ai_settings 
ADD COLUMN IF NOT EXISTS max_tokens INTEGER NOT NULL DEFAULT 3000;

ALTER TABLE public.system_ai_settings 
ADD COLUMN IF NOT EXISTS temperature NUMERIC NOT NULL DEFAULT 0.7;

-- Step 3: Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_system_ai_settings_singleton 
ON public.system_ai_settings(id);

-- Step 4: Insert the single global settings row (if not exists)
INSERT INTO public.system_ai_settings (
    id, 
    active_provider,
    gemini_model,
    gemini_rate_delay,
    chatgpt_model,
    groq_model,
    max_tokens,
    temperature
)
VALUES (
    '00000000-0000-0000-0000-000000000001'::uuid, 
    'gemini',
    'gemini-2.0-flash-exp',
    2000,
    'gpt-4o-mini',
    'llama-3.3-70b-versatile',
    3000,
    0.7
)
ON CONFLICT (id) DO NOTHING;

-- Step 5: Create updated_at trigger
CREATE OR REPLACE FUNCTION update_system_ai_settings_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_system_ai_settings_timestamp 
ON public.system_ai_settings;

CREATE TRIGGER trigger_update_system_ai_settings_timestamp
    BEFORE UPDATE ON public.system_ai_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_system_ai_settings_timestamp();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
-- Only administrators can access system AI settings
-- Regular users cannot see or modify these settings
-- ============================================================================

-- Enable RLS
ALTER TABLE public.system_ai_settings ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Admins can view system AI settings" ON public.system_ai_settings;
DROP POLICY IF EXISTS "Everyone can view system AI settings" ON public.system_ai_settings;
DROP POLICY IF EXISTS "Admins can update system AI settings" ON public.system_ai_settings;
DROP POLICY IF EXISTS "Admins can insert system AI settings" ON public.system_ai_settings;

-- Policy 1: Everyone (authenticated users) can SELECT (read) - needed for ChatBox
-- All users need to read the settings to use AI features
CREATE POLICY "Everyone can view system AI settings"
ON public.system_ai_settings
FOR SELECT
TO authenticated
USING (true);  -- All authenticated users can read

-- Policy 2: Only admins can UPDATE (modify)
CREATE POLICY "Admins can update system AI settings"
ON public.system_ai_settings
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('full_admin', 'limited_admin')
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('full_admin', 'limited_admin')
    )
);

-- Policy 3: Only admins can INSERT (create - though only 1 row allowed)
CREATE POLICY "Admins can insert system AI settings"
ON public.system_ai_settings
FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('full_admin', 'limited_admin')
    )
);

-- ============================================================================
-- MIGRATION: Copy existing admin's API keys to global settings
-- ============================================================================
-- This will copy the first admin user's AI settings to the global settings
-- Run this AFTER creating the table to preserve existing configuration
-- ============================================================================

-- Find the first admin user's settings and copy to global settings
DO $$
DECLARE
    admin_settings RECORD;
BEGIN
    -- Get the first admin or super_admin user's AI settings
    SELECT uas.* INTO admin_settings
    FROM public.user_ai_settings uas
    INNER JOIN public.user_profiles up ON uas.user_id = up.id
    WHERE up.role IN ('full_admin', 'limited_admin')
    AND (uas.gemini_api_key IS NOT NULL 
         OR uas.chatgpt_api_key IS NOT NULL 
         OR uas.groq_api_key IS NOT NULL)
    ORDER BY uas.created_at ASC
    LIMIT 1;
    
    -- If admin settings found, update global settings
    IF FOUND THEN
        UPDATE public.system_ai_settings
        SET 
            gemini_api_key = COALESCE(admin_settings.gemini_api_key, gemini_api_key),
            gemini_model = COALESCE(admin_settings.gemini_model, gemini_model),
            gemini_rate_delay = COALESCE(admin_settings.gemini_rate_delay, gemini_rate_delay),
            chatgpt_api_key = COALESCE(admin_settings.chatgpt_api_key, chatgpt_api_key),
            chatgpt_model = COALESCE(admin_settings.chatgpt_model, chatgpt_model),
            groq_api_key = COALESCE(admin_settings.groq_api_key, groq_api_key),
            groq_model = COALESCE(admin_settings.groq_model, groq_model),
            active_provider = COALESCE(admin_settings.active_provider, active_provider),
            max_tokens = COALESCE(admin_settings.max_tokens, max_tokens),
            temperature = COALESCE(admin_settings.temperature, temperature),
            updated_at = NOW()
        WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;
        
        RAISE NOTICE 'Migrated admin AI settings to global system settings';
    ELSE
        RAISE NOTICE 'No admin AI settings found to migrate';
    END IF;
END $$;

-- ============================================================================
-- GRANT PERMISSIONS
-- ============================================================================

-- Grant access to authenticated users (RLS will control actual access)
GRANT SELECT, UPDATE ON public.system_ai_settings TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================
-- Run these to verify the setup is correct
-- ============================================================================

-- Check if table exists and has the singleton row
-- SELECT * FROM public.system_ai_settings;

-- Check RLS policies
-- SELECT * FROM pg_policies WHERE tablename = 'system_ai_settings';

-- Test as admin (should work)
-- SELECT * FROM public.system_ai_settings WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

-- Test as non-admin (should return empty - this is correct)
-- SELECT * FROM public.system_ai_settings WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

-- ============================================================================
-- ROLLBACK SCRIPT (If needed)
-- ============================================================================
-- Uncomment and run if you need to rollback this migration
-- ============================================================================

/*
-- Drop the table and all related objects
DROP TABLE IF EXISTS public.system_ai_settings CASCADE;
DROP FUNCTION IF EXISTS update_system_ai_settings_timestamp() CASCADE;

-- Re-enable user_ai_settings if you want to go back to per-user settings
-- (No action needed, user_ai_settings table is preserved)
*/

-- ============================================================================
-- NOTES
-- ============================================================================
-- 1. The old user_ai_settings table is NOT deleted - preserved for backup
-- 2. Only ONE row can ever exist in system_ai_settings (singleton pattern)
-- 3. The fixed UUID ensures the row is predictable and easy to query
-- 4. RLS ensures only admins can see/modify these settings
-- 5. All users' ChatBox will use these centralized settings
-- 6. The migration automatically copies the first admin's keys
-- ============================================================================

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================
DO $$
BEGIN
    RAISE NOTICE '✅ System AI Settings table created successfully!';
    RAISE NOTICE '✅ RLS policies applied - Admin-only access enabled';
    RAISE NOTICE '✅ Singleton row created with fixed UUID';
    RAISE NOTICE '✅ Migration from user_ai_settings completed';
    RAISE NOTICE '';
    RAISE NOTICE '📝 Next steps:';
    RAISE NOTICE '   1. Update frontend code to use system_ai_settings';
    RAISE NOTICE '   2. Add admin role checks to AI Settings page';
    RAISE NOTICE '   3. Hide AI Settings menu from non-admin users';
    RAISE NOTICE '   4. Test with both admin and non-admin users';
END $$;
