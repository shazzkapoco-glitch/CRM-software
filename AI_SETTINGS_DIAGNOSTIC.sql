-- 🔍 AI SETTINGS DIAGNOSTIC QUERIES
-- Run these in Supabase SQL Editor to diagnose issues

-- ===================================
-- 1. Check if table exists
-- ===================================
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'user_ai_settings'
) AS table_exists;

-- Expected: table_exists = true


-- ===================================
-- 2. View your AI settings
-- ===================================
SELECT 
  id,
  user_id,
  active_provider,
  CASE 
    WHEN gemini_api_key IS NOT NULL 
    THEN '✅ Set (length: ' || LENGTH(gemini_api_key) || ')'
    ELSE '❌ Not set'
  END as gemini_key_status,
  gemini_model,
  gemini_rate_delay,
  CASE 
    WHEN chatgpt_api_key IS NOT NULL 
    THEN '✅ Set (length: ' || LENGTH(chatgpt_api_key) || ')'
    ELSE '❌ Not set'
  END as chatgpt_key_status,
  chatgpt_model,
  CASE 
    WHEN groq_api_key IS NOT NULL 
    THEN '✅ Set (length: ' || LENGTH(groq_api_key) || ')'
    ELSE '❌ Not set'
  END as groq_key_status,
  groq_model,
  max_tokens,
  temperature,
  created_at,
  updated_at
FROM user_ai_settings
WHERE user_id = auth.uid();

-- Expected: One row with your settings
-- Check: gemini_key_status should show "✅ Set (length: 39)" or similar
-- Check: active_provider should be "gemini"
-- Check: gemini_model should be set


-- ===================================
-- 3. Check RLS policies
-- ===================================
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'user_ai_settings';

-- Expected: 4 policies (SELECT, INSERT, UPDATE, DELETE)
-- All should use: auth.uid() = user_id


-- ===================================
-- 4. Count total settings records
-- ===================================
SELECT COUNT(*) as total_records FROM user_ai_settings;

-- If you see 0, settings were never saved
-- If you see multiple, there might be duplicate records


-- ===================================
-- 5. Check for NULL or empty API keys
-- ===================================
SELECT 
  user_id,
  active_provider,
  gemini_api_key IS NULL as gemini_key_null,
  gemini_api_key = '' as gemini_key_empty,
  chatgpt_api_key IS NULL as chatgpt_key_null,
  chatgpt_api_key = '' as chatgpt_key_empty,
  groq_api_key IS NULL as groq_key_null,
  groq_api_key = '' as groq_key_empty
FROM user_ai_settings
WHERE user_id = auth.uid();

-- All should be false for your active provider


-- ===================================
-- 6. Get current authenticated user
-- ===================================
SELECT 
  auth.uid() as current_user_id,
  (SELECT email FROM auth.users WHERE id = auth.uid()) as current_email;

-- Make sure this matches your logged-in account


-- ===================================
-- 7. Test insert (if no settings exist)
-- ===================================
-- ONLY RUN THIS IF YOUR SETTINGS DON'T EXIST
-- Replace YOUR_API_KEY with your actual Gemini key

-- INSERT INTO user_ai_settings (
--   user_id,
--   active_provider,
--   gemini_api_key,
--   gemini_model,
--   gemini_rate_delay,
--   max_tokens,
--   temperature
-- ) VALUES (
--   auth.uid(),
--   'gemini',
--   'YOUR_API_KEY',
--   'gemini-2.0-flash-exp',
--   4000,
--   3000,
--   0.7
-- );


-- ===================================
-- 8. Update existing settings
-- ===================================
-- Use this to manually set your API key if UI save isn't working
-- Replace YOUR_API_KEY with your actual Gemini key

-- UPDATE user_ai_settings
-- SET 
--   gemini_api_key = 'YOUR_API_KEY',
--   gemini_model = 'gemini-2.0-flash-exp',
--   active_provider = 'gemini',
--   gemini_rate_delay = 4000
-- WHERE user_id = auth.uid();


-- ===================================
-- 9. Delete and start fresh
-- ===================================
-- Use this to completely reset your settings

-- DELETE FROM user_ai_settings WHERE user_id = auth.uid();


-- ===================================
-- 10. Check if RLS is blocking reads
-- ===================================
-- Run this to see if RLS is preventing you from seeing your data

SELECT 
  tablename,
  rowsecurity
FROM pg_tables
WHERE tablename = 'user_ai_settings';

-- rowsecurity should be 'true'
-- If false, RLS is disabled (not good)


-- ===================================
-- 11. Test API key format
-- ===================================
-- Check if your API key looks valid

SELECT 
  user_id,
  active_provider,
  SUBSTRING(gemini_api_key, 1, 5) as key_prefix,
  LENGTH(gemini_api_key) as key_length,
  gemini_api_key LIKE 'AIza%' as has_correct_prefix
FROM user_ai_settings
WHERE user_id = auth.uid();

-- Expected: 
-- - key_prefix: "AIza..."
-- - key_length: 39 (typical length)
-- - has_correct_prefix: true


-- ===================================
-- 12. Check for whitespace issues
-- ===================================
-- API keys with spaces won't work

SELECT 
  user_id,
  active_provider,
  gemini_api_key LIKE '% %' as has_spaces,
  gemini_api_key != TRIM(gemini_api_key) as has_leading_trailing_space
FROM user_ai_settings
WHERE user_id = auth.uid();

-- Both should be false


-- ===================================
-- COMMON ISSUES & SOLUTIONS
-- ===================================

/*
❌ ISSUE: Query returns 0 rows
✅ SOLUTION: Settings never saved. Run query #7 (insert) or save via UI

❌ ISSUE: gemini_key_status shows "❌ Not set"
✅ SOLUTION: API key is NULL. Re-enter in AI Settings UI

❌ ISSUE: key_length is wrong (not ~39 chars)
✅ SOLUTION: Invalid key. Get fresh key from https://aistudio.google.com/app/apikey

❌ ISSUE: has_spaces = true
✅ SOLUTION: Key has spaces. Remove spaces with:
   UPDATE user_ai_settings 
   SET gemini_api_key = REPLACE(gemini_api_key, ' ', '') 
   WHERE user_id = auth.uid();

❌ ISSUE: has_correct_prefix = false
✅ SOLUTION: Key doesn't start with "AIza". Wrong key or corrupted.

❌ ISSUE: RLS policies missing
✅ SOLUTION: Re-run AI_SETTINGS_SCHEMA.sql

❌ ISSUE: Multiple rows returned
✅ SOLUTION: Duplicate settings. Delete duplicates:
   DELETE FROM user_ai_settings 
   WHERE id NOT IN (
     SELECT MAX(id) FROM user_ai_settings GROUP BY user_id
   );
*/


-- ===================================
-- EMERGENCY RESET (NUCLEAR OPTION)
-- ===================================
-- Only use if everything is broken

/*
-- Step 1: Drop table
DROP TABLE IF EXISTS user_ai_settings CASCADE;

-- Step 2: Re-run AI_SETTINGS_SCHEMA.sql completely

-- Step 3: Refresh your app

-- Step 4: Configure settings fresh via UI
*/
