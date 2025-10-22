-- Production RLS Policies for Napollo CRM
-- Run this AFTER debugging is complete. This script tightens RLS and removes permissive/debug policies.
-- Assumptions:
-- - Roles stored in public.user_profiles (role: viewer | task_creator | limited_admin | full_admin)
-- - All users must be approved (is_approved = TRUE) to access data
-- - tasks are global to approved users; mutations restricted by role
-- - clients/categories/assets/assignees are global read to approved users; mutations restricted by role

-- Helpers: re-usable predicates
CREATE OR REPLACE FUNCTION public.is_full_admin() RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.user_profiles up
    WHERE up.id = auth.uid() AND up.role = 'full_admin' AND up.is_approved = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_limited_admin() RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.user_profiles up
    WHERE up.id = auth.uid() AND up.role IN ('limited_admin','full_admin') AND up.is_approved = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_task_creator() RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.user_profiles up
    WHERE up.id = auth.uid() AND up.role IN ('task_creator','limited_admin','full_admin') AND up.is_approved = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_approved_user() RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.user_profiles up
    WHERE up.id = auth.uid() AND up.is_approved = TRUE
  );
$$;

-- Enable RLS (idempotent)
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignees ENABLE ROW LEVEL SECURITY;

-- Cleanup: drop overly-permissive existing policies if present
-- Clients
DROP POLICY IF EXISTS "Allow all operations on clients" ON public.clients;
DROP POLICY IF EXISTS "clients_select_debug" ON public.clients;

-- Tasks
DROP POLICY IF EXISTS "Allow all operations on tasks" ON public.tasks;
DROP POLICY IF EXISTS "tasks_select_debug" ON public.tasks;

-- Categories
DROP POLICY IF EXISTS "Allow all operations on categories" ON public.categories;

-- Assets
DROP POLICY IF EXISTS "Allow all operations on assets" ON public.assets;

-- Assignees
DROP POLICY IF EXISTS "Allow all operations on assignees" ON public.assignees;

-- CLIENTS
-- Read: any approved user
CREATE POLICY IF NOT EXISTS clients_read ON public.clients
FOR SELECT USING (public.is_approved_user());

-- Mutate: limited_admin and full_admin
CREATE POLICY IF NOT EXISTS clients_write ON public.clients
FOR INSERT WITH CHECK (public.is_limited_admin());
CREATE POLICY IF NOT EXISTS clients_update ON public.clients
FOR UPDATE USING (public.is_limited_admin()) WITH CHECK (public.is_limited_admin());
CREATE POLICY IF NOT EXISTS clients_delete ON public.clients
FOR DELETE USING (public.is_limited_admin());

-- TASKS
-- Read: any approved user
CREATE POLICY IF NOT EXISTS tasks_read ON public.tasks
FOR SELECT USING (public.is_approved_user());

-- Insert: task_creator and above
CREATE POLICY IF NOT EXISTS tasks_insert ON public.tasks
FOR INSERT WITH CHECK (public.is_task_creator());

-- Update: task_creator and above
CREATE POLICY IF NOT EXISTS tasks_update ON public.tasks
FOR UPDATE USING (public.is_task_creator()) WITH CHECK (public.is_task_creator());

-- Delete: limited_admin and full_admin
CREATE POLICY IF NOT EXISTS tasks_delete ON public.tasks
FOR DELETE USING (public.is_limited_admin());

-- CATEGORIES
-- Read: any approved user
CREATE POLICY IF NOT EXISTS categories_read ON public.categories
FOR SELECT USING (public.is_approved_user());

-- Mutate: limited_admin and full_admin
CREATE POLICY IF NOT EXISTS categories_write ON public.categories
FOR INSERT WITH CHECK (public.is_limited_admin());
CREATE POLICY IF NOT EXISTS categories_update ON public.categories
FOR UPDATE USING (public.is_limited_admin()) WITH CHECK (public.is_limited_admin());
CREATE POLICY IF NOT EXISTS categories_delete ON public.categories
FOR DELETE USING (public.is_limited_admin());

-- ASSETS
-- Read: any approved user
CREATE POLICY IF NOT EXISTS assets_read ON public.assets
FOR SELECT USING (public.is_approved_user());

-- Mutate: limited_admin and full_admin
CREATE POLICY IF NOT EXISTS assets_write ON public.assets
FOR INSERT WITH CHECK (public.is_limited_admin());
CREATE POLICY IF NOT EXISTS assets_update ON public.assets
FOR UPDATE USING (public.is_limited_admin()) WITH CHECK (public.is_limited_admin());
CREATE POLICY IF NOT EXISTS assets_delete ON public.assets
FOR DELETE USING (public.is_limited_admin());

-- ASSIGNEES
-- Read: any approved user
CREATE POLICY IF NOT EXISTS assignees_read ON public.assignees
FOR SELECT USING (public.is_approved_user());

-- Mutate: limited_admin and full_admin
CREATE POLICY IF NOT EXISTS assignees_write ON public.assignees
FOR INSERT WITH CHECK (public.is_limited_admin());
CREATE POLICY IF NOT EXISTS assignees_update ON public.assignees
FOR UPDATE USING (public.is_limited_admin()) WITH CHECK (public.is_limited_admin());
CREATE POLICY IF NOT EXISTS assignees_delete ON public.assignees
FOR DELETE USING (public.is_limited_admin());

-- OPTIONAL: Allow full admins to do anything (belt-and-suspenders override)
CREATE POLICY IF NOT EXISTS clients_admin_all ON public.clients FOR ALL USING (public.is_full_admin()) WITH CHECK (public.is_full_admin());
CREATE POLICY IF NOT EXISTS tasks_admin_all ON public.tasks FOR ALL USING (public.is_full_admin()) WITH CHECK (public.is_full_admin());
CREATE POLICY IF NOT EXISTS categories_admin_all ON public.categories FOR ALL USING (public.is_full_admin()) WITH CHECK (public.is_full_admin());
CREATE POLICY IF NOT EXISTS assets_admin_all ON public.assets FOR ALL USING (public.is_full_admin()) WITH CHECK (public.is_full_admin());
CREATE POLICY IF NOT EXISTS assignees_admin_all ON public.assignees FOR ALL USING (public.is_full_admin()) WITH CHECK (public.is_full_admin());

-- Done
SELECT 'Production RLS policies applied.' AS status;