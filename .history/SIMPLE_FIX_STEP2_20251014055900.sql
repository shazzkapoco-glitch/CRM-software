-- STEP 2: Create your admin profile manually
-- Run this after STEP 1

-- Create/update your admin profile
INSERT INTO public.user_profiles (id, email, full_name, role, is_approved)
VALUES (
    'fce46166-9719-45b6-91df-5de019f03b5'::uuid, -- Your user ID from the error message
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

-- Verify your profile was created
SELECT id, email, full_name, role, is_approved 
FROM public.user_profiles 
WHERE email = 'imshazz23@gmail.com';