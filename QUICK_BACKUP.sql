-- ============================================================================
-- QUICK BACKUP: Copy All Important Data
-- ============================================================================
-- Run this in Supabase SQL Editor and save the output
-- ============================================================================

-- BACKUP TIMESTAMP
SELECT NOW() as backup_created_at;

-- ============================================================================
-- TABLE: user_profiles
-- ============================================================================
SELECT 
    'user_profiles' as table_name,
    json_agg(row_to_json(t)) as data
FROM (
    SELECT * FROM public.user_profiles ORDER BY created_at
) t;

-- ============================================================================
-- TABLE: tasks
-- ============================================================================
SELECT 
    'tasks' as table_name,
    json_agg(row_to_json(t)) as data
FROM (
    SELECT * FROM public.tasks ORDER BY created_at DESC LIMIT 1000
) t;

-- ============================================================================
-- TABLE: clients (if exists)
-- ============================================================================
SELECT 
    'clients' as table_name,
    json_agg(row_to_json(t)) as data
FROM (
    SELECT * FROM public.clients ORDER BY created_at
) t;

-- ============================================================================
-- SAVE THIS OUTPUT AS JSON
-- You can import it back using a script or manually
-- ============================================================================
