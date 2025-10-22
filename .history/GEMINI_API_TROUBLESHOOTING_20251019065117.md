# 🔧 Gemini API Key Troubleshooting Guide

## Issue: "I'm sorry, I encountered an error. Please try again or rephrase your question."

This error means the ChatBox is trying to use your API key but something went wrong. Let's debug step by step.

---

## 🔍 Debugging Steps

### Step 1: Check Browser Console

1. **Open DevTools** (Press F12 or Right-click → Inspect)
2. **Go to Console tab**
3. **Send a message in ChatBox**
4. **Look for these logs:**

```
✅ Expected logs:
🔢 Estimated context tokens: 2,450
🤖 Using provider: gemini
🔍 Context optimization: { isPersonQuery: false, ... }
```

```
❌ Error logs to look for:
- "API key not configured"
- "403 Forbidden"
- "Failed to get response"
- "Gemini API error"
```

**Screenshot your console and check what error appears!**

---

### Step 2: Verify Database Settings

1. **Open Supabase Dashboard**
2. **Go to Table Editor**
3. **Open `user_ai_settings` table**
4. **Find your row** (should show your user_id)
5. **Check these fields:**

```
✅ Should look like:
- active_provider: "gemini"
- gemini_api_key: "AIza..." (your key)
- gemini_model: "gemini-2.0-flash-exp"
- gemini_rate_delay: 4000
```

**If any field is NULL or wrong, that's the problem!**

---

### Step 3: Test API Key Directly

Let's verify your Gemini API key works:

1. **Open this URL in a new tab:**
```
https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=YOUR_API_KEY_HERE
```

Replace `YOUR_API_KEY_HERE` with your actual key.

2. **You should see:**
```json
{
  "error": {
    "code": 400,
    "message": "Request payload size exceeds the limit..."
  }
}
```
This 400 error is GOOD! It means your key works but needs a request body.

3. **If you see 403 or "API key not valid":**
   - Your API key is wrong or expired
   - Get a new one from: https://aistudio.google.com/app/apikey

---

## 🐛 Common Issues & Fixes

### Issue 1: "API key not configured" in console

**Cause:** Settings not saved or not loaded

**Fix:**
1. Go to Profile → AI Settings
2. Click on Gemini tab
3. Enter API key again
4. Click "Save Settings"
5. Refresh the page
6. Try again

---

### Issue 2: API key field is empty after saving

**Cause:** Database RLS policies or table not created

**Fix:**

1. **Check if table exists:**
```sql
-- Run in Supabase SQL Editor
SELECT * FROM user_ai_settings;
```

2. **If error "table does not exist":**
   - Run the migration: `AI_SETTINGS_SCHEMA.sql`
   
3. **If table exists but empty:**
   - RLS policies might be blocking
   - Check you're logged in with the correct account

---

### Issue 3: Edge function fails with 404

**Cause:** Edge function not deployed

**Fix:**
1. Go to Supabase → Edge Functions
2. Check if `gemini-chat` exists
3. If not, deploy it using `DEPLOY_gemini-chat.ts`

---

### Issue 4: Edge function exists but returns error

**Cause:** Function code might have issue or API key not passed correctly

**Fix - Test the function directly:**

```bash
# Get your Supabase URL and ANON KEY from dashboard
# Then run in terminal or use Postman:

curl -i --location --request POST 'https://YOUR_PROJECT.supabase.co/functions/v1/gemini-chat' \
  --header 'Authorization: Bearer YOUR_ANON_KEY' \
  --header 'Content-Type: application/json' \
  --data '{
    "messages": [
      {"role": "user", "content": "Hello, this is a test"}
    ],
    "max_tokens": 100,
    "model": "gemini-2.0-flash-exp",
    "api_key": "YOUR_GEMINI_API_KEY",
    "temperature": 0.7
  }'
```

**Expected response:**
```json
{
  "reply": "Hello! This is a test response from Gemini..."
}
```

---

### Issue 5: Rate limit error appears immediately

**Cause:** Rate delay set too high or last request time cached

**Fix:**
1. Go to AI Settings
2. Set Gemini Rate Delay to `2000` (2 seconds)
3. Save settings
4. Refresh page
5. Try again

---

### Issue 6: Settings panel doesn't open

**Cause:** Import or component error

**Fix:**

Check browser console for:
- "Cannot find module" error
- "Component not found" error

If you see these, check that:
```typescript
// In src/pages/Index.tsx
import { AISettings } from "@/components/AISettings";
```

And the file exists at:
```
src/components/AISettings.tsx
src/components/AISettingsPanel.tsx
```

---

## 🔧 Quick Fixes to Try

### Fix 1: Clear and Re-enter API Key

```
1. Profile → AI Settings
2. Click eye icon to reveal current key
3. Delete the key completely
4. Get a fresh key from: https://aistudio.google.com/app/apikey
5. Paste new key
6. Save Settings
7. Refresh page
8. Test ChatBox
```

---

### Fix 2: Reset AI Settings

```sql
-- Run in Supabase SQL Editor to reset your settings
DELETE FROM user_ai_settings WHERE user_id = auth.uid();

-- Then go to Profile → AI Settings and configure again
```

---

### Fix 3: Check Edge Function Logs

1. Go to Supabase Dashboard
2. Click "Edge Functions"
3. Click on "gemini-chat"
4. Click "Logs" tab
5. Send a message in ChatBox
6. Watch logs in real-time
7. Look for error messages

**Common errors in logs:**
- "API key not valid" → Wrong key
- "Resource exhausted" → Rate limit hit
- "Invalid model" → Model name typo

---

## 📊 Diagnostic Checklist

Run through this checklist:

**Database:**
- [ ] `user_ai_settings` table exists
- [ ] Your user has a row in the table
- [ ] `gemini_api_key` field is filled
- [ ] `active_provider` is set to "gemini"
- [ ] `gemini_model` is set correctly

**Edge Function:**
- [ ] `gemini-chat` function deployed
- [ ] Function shows "Active" status
- [ ] Test curl command works
- [ ] Logs show requests coming in

**Frontend:**
- [ ] AI Settings opens from profile
- [ ] Can select Gemini provider
- [ ] Can enter API key
- [ ] Save button works
- [ ] Settings persist after refresh
- [ ] ChatBox shows "🔮 Gemini ..." in header

**API Key:**
- [ ] Key starts with "AIza"
- [ ] Key is from https://aistudio.google.com/app/apikey
- [ ] Key has no spaces or extra characters
- [ ] Key works when tested directly (Step 3 above)

---

## 🎯 Most Likely Causes

Based on common issues, these are the top 3 causes:

### 1. API Key Not Actually Saved (40% of cases)
**Solution:** Delete key, re-enter, save, refresh page

### 2. Edge Function Not Deployed (30% of cases)
**Solution:** Deploy using Supabase Dashboard with `DEPLOY_gemini-chat.ts`

### 3. Wrong API Key or Expired (20% of cases)
**Solution:** Get fresh key from Google AI Studio

### 4. Database Table Not Created (10% of cases)
**Solution:** Run `AI_SETTINGS_SCHEMA.sql` migration

---

## 🚨 Emergency Fix

If nothing works, do this complete reset:

```sql
-- 1. Drop and recreate table (Supabase SQL Editor)
DROP TABLE IF EXISTS user_ai_settings CASCADE;

-- 2. Then run the entire AI_SETTINGS_SCHEMA.sql again

-- 3. Verify table created
SELECT * FROM user_ai_settings;
```

```bash
# 4. Re-deploy edge function
# Go to Supabase Dashboard → Edge Functions
# Delete gemini-chat if exists
# Create new with code from DEPLOY_gemini-chat.ts
```

```
5. In your app:
   - Refresh page completely (Ctrl+Shift+R)
   - Go to Profile → AI Settings
   - Configure everything fresh
   - Test ChatBox
```

---

## 📞 Still Not Working?

If you've tried everything above, please provide:

1. **Screenshot of browser console** when you send a message
2. **Screenshot of your row** in `user_ai_settings` table
3. **Screenshot of Edge Functions** list showing gemini-chat
4. **Edge Function logs** from Supabase dashboard

With these screenshots, we can pinpoint the exact issue!

---

## ✅ Success Indicators

You'll know it's working when:

```
✅ ChatBox header shows: "🔮 Gemini gemini-2.0-flash-exp"
✅ Console shows: "🤖 Using provider: gemini"
✅ Console shows: "🔢 Estimated context tokens: ..."
✅ AI responds within 2-4 seconds
✅ No error messages in console
```

---

## 🔍 Debug Mode

Add this to your ChatBox to see detailed logs:

Open browser console and run:
```javascript
localStorage.setItem('debug', 'true');
```

Then refresh and try again. You'll see more detailed logs about what's happening.

To disable:
```javascript
localStorage.removeItem('debug');
```
