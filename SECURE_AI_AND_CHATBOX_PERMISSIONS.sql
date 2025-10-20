-- ============================================================================
-- SECURE AI SETTINGS + CHATBOX PERMISSIONS
-- ============================================================================
-- Part 1: Hide API keys from frontend (safe view)
-- Part 2: Add permission toggles to control ChatBox visibility per role
-- ============================================================================

-- ============================================================================
-- PART 1: CREATE SAFE VIEW (HIDE API KEYS FROM FRONTEND)
-- ============================================================================

-- Create safe view that exposes settings but NOT the actual API keys
CREATE OR REPLACE VIEW public.system_ai_settings_safe AS
SELECT 
    id,
    active_provider,
    gemini_model,
    gemini_rate_delay,
    chatgpt_model,
    groq_model,
    max_tokens,
    temperature,
    -- Boolean flags instead of actual keys (secure!)
    (gemini_api_key IS NOT NULL AND length(gemini_api_key) > 0) as has_gemini_key,
    (chatgpt_api_key IS NOT NULL AND length(chatgpt_api_key) > 0) as has_chatgpt_key,
    (groq_api_key IS NOT NULL AND length(groq_api_key) > 0) as has_groq_key,
    created_at,
    updated_at,
    updated_by
FROM public.system_ai_settings;

-- Grant SELECT on safe view to all authenticated users
GRANT SELECT ON public.system_ai_settings_safe TO authenticated;

-- Update RLS: Only admins can access the real table with keys
DROP POLICY IF EXISTS "Everyone can view system AI settings" ON public.system_ai_settings;
DROP POLICY IF EXISTS "Admins can view system AI settings" ON public.system_ai_settings;

CREATE POLICY "Admins can view system AI settings"
ON public.system_ai_settings
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('full_admin', 'limited_admin')
    )
);

-- ============================================================================
-- PART 2: CHATBOX PERMISSION TOGGLES
-- ============================================================================

-- Create permissions table for ChatBox visibility per role
CREATE TABLE IF NOT EXISTS public.chatbox_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role TEXT NOT NULL UNIQUE CHECK (role IN ('viewer', 'task_creator', 'limited_admin', 'full_admin')),
    can_use_chatbox BOOLEAN NOT NULL DEFAULT true,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    
    CONSTRAINT unique_role CHECK (role IN ('viewer', 'task_creator', 'limited_admin', 'full_admin'))
);

-- Insert default permissions (all roles can use ChatBox by default)
INSERT INTO public.chatbox_permissions (role, can_use_chatbox)
VALUES 
    ('viewer', true),
    ('task_creator', true),
    ('limited_admin', true),
    ('full_admin', true)
ON CONFLICT (role) DO NOTHING;

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_chatbox_permissions_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_chatbox_permissions_timestamp ON public.chatbox_permissions;

CREATE TRIGGER trigger_update_chatbox_permissions_timestamp
    BEFORE UPDATE ON public.chatbox_permissions
    FOR EACH ROW
    EXECUTE FUNCTION update_chatbox_permissions_timestamp();

-- ============================================================================
-- RLS POLICIES FOR CHATBOX PERMISSIONS
-- ============================================================================

ALTER TABLE public.chatbox_permissions ENABLE ROW LEVEL SECURITY;

-- Everyone can read permissions (to know if they can see ChatBox)
DROP POLICY IF EXISTS "Everyone can view chatbox permissions" ON public.chatbox_permissions;
CREATE POLICY "Everyone can view chatbox permissions"
ON public.chatbox_permissions
FOR SELECT
TO authenticated
USING (true);

-- Only admins can modify permissions
DROP POLICY IF EXISTS "Admins can update chatbox permissions" ON public.chatbox_permissions;
CREATE POLICY "Admins can update chatbox permissions"
ON public.chatbox_permissions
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

-- Grant permissions
GRANT SELECT, UPDATE ON public.chatbox_permissions TO authenticated;

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check safe view structure
SELECT 
    'Safe View Columns' as info,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name = 'system_ai_settings_safe'
ORDER BY ordinal_position;

-- Check ChatBox permissions
SELECT * FROM public.chatbox_permissions ORDER BY role;

-- Check RLS policies
SELECT 
    schemaname,
    tablename,
    policyname,
    cmd
FROM pg_policies 
WHERE tablename IN ('system_ai_settings', 'chatbox_permissions')
ORDER BY tablename, cmd;

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================
DO $$
BEGIN
    RAISE NOTICE '✅ Part 1: Safe view created (API keys hidden from frontend)';
    RAISE NOTICE '   - Admins: Can see actual keys in system_ai_settings';
    RAISE NOTICE '   - Others: Can only see has_xxx_key flags in system_ai_settings_safe';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Part 2: ChatBox permissions table created';
    RAISE NOTICE '   - Default: All roles can use ChatBox';
    RAISE NOTICE '   - Admins can toggle per role in Permissions Settings';
    RAISE NOTICE '';
    RAISE NOTICE '📝 Next Steps:';
    RAISE NOTICE '   1. Update ChatBox.tsx to use system_ai_settings_safe';
    RAISE NOTICE '   2. Add ChatBox toggle to Permissions Settings UI';
    RAISE NOTICE '   3. Check user permission before showing ChatBox';
END $$;
