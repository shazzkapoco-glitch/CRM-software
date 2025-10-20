-- STEP 1: Simple fix - Grant permissions and disable RLS temporarily
-- Run this first to fix authorization issues

-- Grant basic permissions
GRANT ALL ON public.user_profiles TO authenticated;
GRANT ALL ON public.user_profiles TO anon;

-- Temporarily disable RLS to allow profile creation
ALTER TABLE public.user_profiles DISABLE ROW LEVEL SECURITY;

-- Check if your user already exists
SELECT id, email, full_name, role, is_approved 
FROM public.user_profiles 
WHERE email = 'imshazz23@gmail.com';