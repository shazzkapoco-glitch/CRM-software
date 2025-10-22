-- STEP 2 (ALTERNATIVE): Create admin profile without specific UUID
-- Run this after STEP 1

-- First, let's see what's currently in the table
SELECT * FROM public.user_profiles LIMIT 5;

-- Try to create a profile using the current authenticated user's ID
-- This will work if you're logged in to Supabase
INSERT INTO public.user_profiles (id, email, full_name, role, is_approved)
VALUES (
    auth.uid(), -- This gets your current user ID automatically
    'imshazz23@gmail.com',
    'Admin User',
    'full_admin',
    true
)
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    role = 'full_admin',
    is_approved = true;

-- If that doesn't work, try this manual approach:
-- (Uncomment and replace YOUR_USER_ID_HERE with your actual UUID)
/*
INSERT INTO public.user_profiles (id, email, full_name, role, is_approved)
VALUES (
    'YOUR_USER_ID_HERE'::uuid,
    'imshazz23@gmail.com',
    'Admin User', 
    'full_admin',
    true
)
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    role = 'full_admin',
    is_approved = true;
*/

-- Verify profile was created
SELECT id, email, full_name, role, is_approved 
FROM public.user_profiles 
WHERE email = 'imshazz23@gmail.com';