-- ============================================================================
-- QUICK FIX: Add Missing Columns to system_ai_settings
-- ============================================================================
-- Run this if you already created the table with the old schema
-- This adds the missing model and configuration columns
-- ============================================================================

-- Add missing columns if they don't exist
ALTER TABLE public.system_ai_settings 
ADD COLUMN IF NOT EXISTS gemini_model TEXT NOT NULL DEFAULT 'gemini-2.0-flash-exp';

ALTER TABLE public.system_ai_settings 
ADD COLUMN IF NOT EXISTS gemini_rate_delay INTEGER NOT NULL DEFAULT 2000;

ALTER TABLE public.system_ai_settings 
ADD COLUMN IF NOT EXISTS chatgpt_model TEXT NOT NULL DEFAULT 'gpt-4o-mini';

ALTER TABLE public.system_ai_settings 
ADD COLUMN IF NOT EXISTS groq_model TEXT NOT NULL DEFAULT 'llama-3.3-70b-versatile';

ALTER TABLE public.system_ai_settings 
ADD COLUMN IF NOT EXISTS max_tokens INTEGER NOT NULL DEFAULT 3000;

ALTER TABLE public.system_ai_settings 
ADD COLUMN IF NOT EXISTS temperature NUMERIC NOT NULL DEFAULT 0.7;

-- Verify all columns exist
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'system_ai_settings'
ORDER BY ordinal_position;

-- Success message
DO $$
BEGIN
    RAISE NOTICE '✅ Missing columns added successfully!';
    RAISE NOTICE '✅ Now refresh your browser and test saving Groq API key';
END $$;
