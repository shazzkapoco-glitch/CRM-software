-- TEMPORARY DEBUG POLICIES (SELECT visibility)
-- Purpose: Make tasks and clients SELECT-able during debugging to localize RLS issues.
-- How to use: Run this in Supabase SQL editor to CREATE permissive SELECT policies.
-- IMPORTANT: Remove these after debugging by running the DROP statements below (kept here for convenience)
-- For hardened/production policies, use RLS_PRODUCTION_POLICIES.sql

-- Ensure RLS is enabled (safe to re-run)
ALTER TABLE IF EXISTS public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.clients ENABLE ROW LEVEL SECURITY;

-- Create permissive SELECT debug policy on tasks
DROP POLICY IF EXISTS "tasks_select_debug" ON public.tasks;
CREATE POLICY "tasks_select_debug"
	ON public.tasks
	FOR SELECT
	TO authenticated
	USING (true);

-- Create permissive SELECT debug policy on clients
DROP POLICY IF EXISTS "clients_select_debug" ON public.clients;
CREATE POLICY "clients_select_debug"
	ON public.clients
	FOR SELECT
	TO authenticated
	USING (true);

-- To remove these debug policies after testing, run the statements below:
-- DROP POLICY IF EXISTS "tasks_select_debug" ON public.tasks;
-- DROP POLICY IF EXISTS "clients_select_debug" ON public.clients;
