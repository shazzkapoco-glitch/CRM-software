# ✅ ERROR FIXED - Schema Now Works for Both New & Existing Tables

**Error:** `column "gemini_model" of relation "system_ai_settings" does not exist`

**Root Cause:** The SQL was using `CREATE TABLE IF NOT EXISTS`, so if you already ran the old schema, the table existed but didn't have the new columns. Then the INSERT tried to insert into columns that didn't exist.

**Fix Applied:** Added `ALTER TABLE` statements that run BEFORE the INSERT to add any missing columns.

---

## ✅ What Changed in SYSTEM_AI_SETTINGS_SCHEMA.sql

### NEW: Step 2 - Add Missing Columns (Backward Compatible)

```sql
-- Step 2: Add missing columns if table already exists (from old schema)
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
```

This means:
- ✅ If table is NEW → Columns created in CREATE TABLE, ALTER TABLE does nothing
- ✅ If table EXISTS from old schema → ALTER TABLE adds missing columns
- ✅ Works either way!

---

## 🚀 Now Just Run It!

The updated `SYSTEM_AI_SETTINGS_SCHEMA.sql` now:

1. **Creates table** (if doesn't exist)
2. **Adds missing columns** (if table already exists from old schema) ✅ NEW
3. **Creates index**
4. **Inserts singleton row** (now columns exist)
5. **Creates trigger**
6. **Sets up RLS policies**
7. **Migrates admin's settings**

---

## 📝 Instructions

### No Need to Drop the Table!

Just run the updated `SYSTEM_AI_SETTINGS_SCHEMA.sql`:

1. Open Supabase SQL Editor
2. Copy ALL of `SYSTEM_AI_SETTINGS_SCHEMA.sql`
3. Paste and click "Run"
4. ✅ Should complete without errors!

The script is now smart enough to:
- Work with a fresh database (no table exists)
- Work with existing table (adds missing columns)
- Not break anything if you run it multiple times

---

## ✅ After Running SQL

1. **Hard refresh browser:** `Ctrl + Shift + R`
2. **Test as Admin:**
   - Go to Profile → AI Settings
   - Save Groq API key → ✅ Should work
   - Save ChatGPT API key → ✅ Should work
   - Save Gemini API key → ✅ Should work

3. **Test as Viewer:**
   - Open ChatBox → ✅ Should NOT ask for API config
   - Send message → ✅ Should work using admin's keys

---

## 🎯 Summary

**Problem:** INSERT failed because columns didn't exist in old table  
**Solution:** Added ALTER TABLE to add columns before INSERT  
**Status:** ✅ FIXED - Run the updated SQL now!

No need to drop anything. Just run it! 🎉
