-- Allow task creators to read approved users from user_profiles (read-only)
-- Safe to run multiple times; drops existing policies if present.

-- 1) Ensure RLS is enabled on the table
alter table if exists public.user_profiles enable row level security;

-- 2) Allow every authenticated user to read their own profile (required for role checks)
drop policy if exists "users_can_read_own_profile" on public.user_profiles;
create policy "users_can_read_own_profile"
  on public.user_profiles
  for select
  to authenticated
  using (id = auth.uid());

-- 3) Allow task_creator (and higher) to read approved users list
--    This enables queries like:
--      select id, full_name from public.user_profiles where is_approved = true order by full_name;
--    for users whose own profile role is one of: task_creator, limited_admin, full_admin.
drop policy if exists "task_roles_can_read_approved_users" on public.user_profiles;
create policy "task_roles_can_read_approved_users"
  on public.user_profiles
  for select
  to authenticated
  using (
    -- Only expose approved users
    is_approved = true
    -- Only if the requesting user is task_creator or above (and approved)
    and exists (
      select 1 from public.user_profiles me
      where me.id = auth.uid()
        and me.is_approved = true
        and me.role in ('task_creator','limited_admin','full_admin')
    )
  );

-- NOTE:
--  - No INSERT/UPDATE/DELETE policies are created here, so task_creators remain read-only.
--  - If you already have admin policies, keep them; this one only adds read access.
--  - If you want to further limit visible columns to task_creators, consider creating a view that
--    exposes only (id, full_name) and granting SELECT on that view, or use column-level GRANTs.
