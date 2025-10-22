-- EMERGENCY: Check what's actually in your database
-- Run this to diagnose the issue

-- 1. Check if your profile exists
SELECT 
    id, 
    email, 
    full_name, 
    role, 
    is_approved,
    created_at
FROM public.user_profiles 
WHERE email = 'imshazz23@gmail.com'
OR id = 'fce46166-9719-45b6-91df-5de019f03b5'::uuid;

-- 2. Check ALL profiles
SELECT 
    id, 
    email, 
    full_name, 
    role, 
    is_approved
FROM public.user_profiles 
ORDER BY email;

-- 3. Check current RLS status
SELECT 
    relname as table_name,
    relrowsecurity as rls_enabled
FROM pg_class 
WHERE relname = 'user_profiles';

-- 4. Check what policies exist
SELECT 
    policyname,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'user_profiles';