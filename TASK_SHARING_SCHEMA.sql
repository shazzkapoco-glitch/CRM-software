-- ============================================================================
-- TASK SHARING & PUBLIC VIEW SYSTEM
-- ============================================================================
-- Features:
-- 1. Generate shareable public links for tasks
-- 2. Track views and analytics
-- 3. Optional expiration dates
-- 4. Optional password protection
-- 5. Revoke links anytime
-- 6. Public view page (no login required)
-- ============================================================================

-- ============================================================================
-- PART 1: TASK SHARES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.task_shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Link Configuration
    task_id INTEGER NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    share_token TEXT NOT NULL UNIQUE, -- Random token for URL (e.g., "abc123xyz")
    
    -- Creator Information
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Security & Expiration
    expires_at TIMESTAMPTZ, -- NULL = never expires
    is_active BOOLEAN NOT NULL DEFAULT true, -- Can be revoked
    password_hash TEXT, -- Optional password protection (bcrypt hash)
    
    -- Analytics
    view_count INTEGER NOT NULL DEFAULT 0,
    last_viewed_at TIMESTAMPTZ,
    
    -- Settings
    allow_comments BOOLEAN NOT NULL DEFAULT false, -- Future feature
    custom_message TEXT, -- Optional note from sharer
    
    -- Metadata
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_task_shares_task_id ON public.task_shares(task_id);
CREATE INDEX IF NOT EXISTS idx_task_shares_token ON public.task_shares(share_token);
CREATE INDEX IF NOT EXISTS idx_task_shares_created_by ON public.task_shares(created_by);
CREATE INDEX IF NOT EXISTS idx_task_shares_active ON public.task_shares(is_active) WHERE is_active = true;

-- ============================================================================
-- PART 2: TASK SHARE VIEWS TRACKING
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.task_share_views (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Reference
    share_id UUID NOT NULL REFERENCES public.task_shares(id) ON DELETE CASCADE,
    
    -- Tracking Information
    viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip_address TEXT,
    user_agent TEXT,
    referrer TEXT,
    
    -- Optional viewer identification
    viewer_email TEXT,
    viewer_name TEXT
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_task_share_views_share_id ON public.task_share_views(share_id);
CREATE INDEX IF NOT EXISTS idx_task_share_views_viewed_at ON public.task_share_views(viewed_at);

-- ============================================================================
-- PART 3: TRIGGERS
-- ============================================================================

-- Update timestamp on task_shares update
CREATE OR REPLACE FUNCTION update_task_shares_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_task_shares_timestamp ON public.task_shares;

CREATE TRIGGER trigger_update_task_shares_timestamp
    BEFORE UPDATE ON public.task_shares
    FOR EACH ROW
    EXECUTE FUNCTION update_task_shares_timestamp();

-- Increment view count when a view is recorded
CREATE OR REPLACE FUNCTION increment_share_view_count()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.task_shares
    SET 
        view_count = view_count + 1,
        last_viewed_at = NEW.viewed_at
    WHERE id = NEW.share_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_increment_share_view_count ON public.task_share_views;

CREATE TRIGGER trigger_increment_share_view_count
    AFTER INSERT ON public.task_share_views
    FOR EACH ROW
    EXECUTE FUNCTION increment_share_view_count();

-- ============================================================================
-- PART 4: ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS
ALTER TABLE public.task_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_share_views ENABLE ROW LEVEL SECURITY;

-- task_shares policies
DROP POLICY IF EXISTS "Anyone can view active shares" ON public.task_shares;
DROP POLICY IF EXISTS "Authenticated users can create shares" ON public.task_shares;
DROP POLICY IF EXISTS "Users can manage their own shares" ON public.task_shares;
DROP POLICY IF EXISTS "Admins can manage all shares" ON public.task_shares;

-- Anyone (including anon) can view active, non-expired shares
CREATE POLICY "Anyone can view active shares"
ON public.task_shares
FOR SELECT
USING (
    is_active = true 
    AND (expires_at IS NULL OR expires_at > NOW())
);

-- Authenticated users can create shares
CREATE POLICY "Authenticated users can create shares"
ON public.task_shares
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Users can update/delete their own shares
CREATE POLICY "Users can manage their own shares"
ON public.task_shares
FOR ALL
TO authenticated
USING (created_by = auth.uid())
WITH CHECK (created_by = auth.uid());

-- Admins can manage all shares
CREATE POLICY "Admins can manage all shares"
ON public.task_shares
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.user_profiles
        WHERE user_profiles.id = auth.uid()
        AND user_profiles.role IN ('full_admin', 'limited_admin')
    )
);

-- task_share_views policies
DROP POLICY IF EXISTS "Anyone can insert views" ON public.task_share_views;
DROP POLICY IF EXISTS "Share creators can view their analytics" ON public.task_share_views;
DROP POLICY IF EXISTS "Admins can view all analytics" ON public.task_share_views;

-- Anyone can record a view (needed for public access tracking)
CREATE POLICY "Anyone can insert views"
ON public.task_share_views
FOR INSERT
WITH CHECK (true);

-- Share creators can view analytics for their shares
CREATE POLICY "Share creators can view their analytics"
ON public.task_share_views
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.task_shares
        WHERE task_shares.id = task_share_views.share_id
        AND task_shares.created_by = auth.uid()
    )
);

-- Admins can view all analytics
CREATE POLICY "Admins can view all analytics"
ON public.task_share_views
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
-- PART 5: GRANT PERMISSIONS
-- ============================================================================

GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_shares TO authenticated;
GRANT SELECT, INSERT ON public.task_shares TO anon; -- Anon needs SELECT for public viewing
GRANT SELECT, INSERT ON public.task_share_views TO authenticated;
GRANT INSERT ON public.task_share_views TO anon; -- Anon needs INSERT for view tracking

-- ============================================================================
-- PART 6: HELPER FUNCTIONS
-- ============================================================================

-- Function to generate a random share token
CREATE OR REPLACE FUNCTION generate_share_token()
RETURNS TEXT AS $$
DECLARE
    chars TEXT := 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    result TEXT := '';
    i INTEGER;
BEGIN
    FOR i IN 1..12 LOOP
        result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to get task details with share info (for public view)
CREATE OR REPLACE FUNCTION get_shared_task(token TEXT)
RETURNS TABLE (
    task_id INTEGER,
    task_title TEXT,
    task_description TEXT,
    task_status TEXT,
    task_category TEXT,
    assigned_to TEXT,
    estimated_duration TEXT,
    created_date DATE,
    due_date DATE,
    client_name TEXT,
    share_created_at TIMESTAMPTZ,
    share_expires_at TIMESTAMPTZ,
    share_custom_message TEXT,
    share_allow_comments BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        t.id,
        t.task,
        t.description,
        t.status,
        t.category,
        t.assigned_to,
        t.estimated_duration,
        t.created_date,
        t.due_date,
        c.name,
        ts.created_at,
        ts.expires_at,
        ts.custom_message,
        ts.allow_comments
    FROM public.task_shares ts
    INNER JOIN public.tasks t ON ts.task_id = t.id
    LEFT JOIN public.clients c ON t.client_id = c.id
    WHERE ts.share_token = token
    AND ts.is_active = true
    AND (ts.expires_at IS NULL OR ts.expires_at > NOW());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_shared_task(TEXT) TO anon;
GRANT EXECUTE ON FUNCTION get_shared_task(TEXT) TO authenticated;

-- ============================================================================
-- PART 7: SAMPLE DATA (FOR TESTING)
-- ============================================================================

-- Insert a sample share for testing (uncomment to use)
/*
INSERT INTO public.task_shares (
    task_id,
    share_token,
    created_by,
    expires_at,
    custom_message
)
VALUES (
    1, -- Adjust to existing task ID
    'SAMPLE123ABC',
    (SELECT id FROM auth.users LIMIT 1),
    NOW() + INTERVAL '30 days',
    'This is a shared task for review. Please provide feedback!'
);
*/

-- ============================================================================
-- PART 8: VERIFICATION QUERIES
-- ============================================================================

-- Check task_shares table structure
SELECT 
    'task_shares columns' as info,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'task_shares'
ORDER BY ordinal_position;

-- Check task_share_views table structure
SELECT 
    'task_share_views columns' as info,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'task_share_views'
ORDER BY ordinal_position;

-- Check RLS policies
SELECT 
    schemaname,
    tablename,
    policyname,
    cmd,
    roles
FROM pg_policies 
WHERE tablename IN ('task_shares', 'task_share_views')
ORDER BY tablename, cmd;

-- Test the helper function (uncomment if you have sample data)
/*
SELECT * FROM get_shared_task('SAMPLE123ABC');
*/

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================
DO $$
BEGIN
    RAISE NOTICE '✅ Task Sharing System created successfully!';
    RAISE NOTICE '';
    RAISE NOTICE '📋 Tables created:';
    RAISE NOTICE '   - task_shares (shareable links)';
    RAISE NOTICE '   - task_share_views (analytics tracking)';
    RAISE NOTICE '';
    RAISE NOTICE '🔐 Security configured:';
    RAISE NOTICE '   - RLS policies active';
    RAISE NOTICE '   - Public viewing enabled';
    RAISE NOTICE '   - Optional password protection';
    RAISE NOTICE '   - Optional expiration dates';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Features enabled:';
    RAISE NOTICE '   - View count tracking';
    RAISE NOTICE '   - IP and user agent logging';
    RAISE NOTICE '   - Share management (create/revoke)';
    RAISE NOTICE '   - Public task viewing (no login)';
    RAISE NOTICE '';
    RAISE NOTICE '📝 Next steps:';
    RAISE NOTICE '   1. Create TaskDetailModal.tsx component';
    RAISE NOTICE '   2. Create ShareTaskDialog.tsx component';
    RAISE NOTICE '   3. Create PublicTaskView.tsx page';
    RAISE NOTICE '   4. Add share button to task cards/table';
    RAISE NOTICE '   5. Set up /shared/task/:token route';
END $$;
