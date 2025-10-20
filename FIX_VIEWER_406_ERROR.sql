-- ============================================================================
-- QUICK FIX: Allow Viewers to Read AI Settings (Fix 406 Error)
-- ============================================================================
-- Problem: Viewers getting 406 error when trying to use ChatBox
-- Cause: RLS policy was blocking viewers from reading settings
-- Solution: Allow everyone to READ, only admins to MODIFY
-- ============================================================================

-- Drop the old admin-only SELECT policy
DROP POLICY IF EXISTS "Admins can view system AI settings" ON public.system_ai_settings;

-- Create new policy: Everyone can READ (but only admins can modify)
CREATE POLICY "Everyone can view system AI settings"
ON public.system_ai_settings
FOR SELECT
TO authenticated
USING (true);  -- All authenticated users can read global settings

-- Verify policies
SELECT 
    policyname,
    cmd as operation,
    CASE 
        WHEN qual LIKE '%true%' THEN 'All Users ✅'
        WHEN qual LIKE '%full_admin%' THEN 'Admins Only 🔒'
        ELSE 'Custom'
    END as who_can_access
FROM pg_policies 
WHERE tablename = 'system_ai_settings'
ORDER BY cmd;

-- Success message
DO $$
BEGIN
    RAISE NOTICE '✅ Fixed RLS policy!';
    RAISE NOTICE '✅ Viewers can now READ AI settings (needed for ChatBox)';
    RAISE NOTICE '✅ Only admins can UPDATE AI settings';
    RAISE NOTICE '';
    RAISE NOTICE '📝 Now refresh browser and test:';
    RAISE NOTICE '   - Viewer: ChatBox should work without 406 error';
    RAISE NOTICE '   - Admin: Can still modify AI Settings';
END $$;
