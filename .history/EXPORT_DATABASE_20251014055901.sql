-- ============================================================================
-- EXPORT YOUR SUPABASE DATABASE
-- ============================================================================
-- Copy-paste these queries into Supabase SQL Editor to export your data
-- ============================================================================

-- 1. EXPORT SCHEMA (Table Structures)
-- This shows you how to recreate all your tables
SELECT 
    schemaname,
    tablename,
    pg_get_tabledef(schemaname || '.' || tablename) AS create_statement
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- ============================================================================

-- 2. EXPORT USER_PROFILES TABLE DATA
-- Copy the results and save as a SQL INSERT script
SELECT 
    'INSERT INTO public.user_profiles (id, email, full_name, role, is_approved, created_at, updated_at) VALUES ' ||
    string_agg(
        format(
            '(%L, %L, %L, %L, %L, %L, %L)',
            id, email, full_name, role::text, is_approved, created_at, updated_at
        ),
        ', '
    ) || ';' AS insert_statement
FROM public.user_profiles;

-- ============================================================================

-- 3. EXPORT TASKS TABLE DATA
SELECT 
    'INSERT INTO public.tasks (id, title, description, status, priority, due_date, created_by, assigned_to, client_id, created_at, updated_at) VALUES ' ||
    string_agg(
        format(
            '(%L, %L, %L, %L, %L, %L, %L, %L, %L, %L, %L)',
            id, title, description, status, priority, due_date, created_by, assigned_to, client_id, created_at, updated_at
        ),
        ', '
    ) || ';' AS insert_statement
FROM public.tasks;

-- ============================================================================

-- 4. EXPORT CLIENTS TABLE DATA (if you have one)
SELECT 
    'INSERT INTO public.clients (id, name, email, phone, company, created_at, updated_at) VALUES ' ||
    string_agg(
        format(
            '(%L, %L, %L, %L, %L, %L, %L)',
            id, name, email, phone, company, created_at, updated_at
        ),
        ', '
    ) || ';' AS insert_statement
FROM public.clients;

-- ============================================================================

-- 5. EXPORT ALL TABLE NAMES (to see what you have)
SELECT 
    schemaname,
    tablename,
    (SELECT COUNT(*) FROM pg_class WHERE relname = tablename) AS row_count
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- ============================================================================
-- HOW TO USE:
-- 1. Run each query above in Supabase SQL Editor
-- 2. Copy the results
-- 3. Save to .sql files
-- 4. These files can recreate your database structure and data
-- ============================================================================
