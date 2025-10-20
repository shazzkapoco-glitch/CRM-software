# 🚨 Quick Fix Guide - API Key Not Working

## What to do RIGHT NOW:

### Step 1: Open Browser Console (F12)

1. **Press F12** in your browser
2. **Click "Console" tab**
3. **Send a message** in ChatBox (type "hi")
4. **Look for these logs:**

```
Expected logs:
🔢 Estimated context tokens: 2450
🤖 Using provider: gemini
📡 Calling gemini edge function...
🔑 API Key present: true
📊 Model: gemini-2.0-flash-exp
✅ Gemini response: { data: {...}, error: null }
```

**IMPORTANT:** Screenshot what you see and tell me what the error says!

---

### Step 2: Quick Database Check

1. **Go to Supabase Dashboard**
2. **Click SQL Editor**
3. **Paste this and run:**

```sql
SELECT 
  active_provider,
  gemini_model,
  CASE 
    WHEN gemini_api_key IS NOT NULL 
    THEN '✅ Key exists (length: ' || LENGTH(gemini_api_key) || ')'
    ELSE '❌ Key missing'
  END as key_status,
  SUBSTRING(gemini_api_key, 1, 10) || '...' as key_preview
FROM user_ai_settings
WHERE user_id = auth.uid();
```

**What to check:**
- ✅ `key_status` should say "✅ Key exists (length: 39)" or similar
- ✅ `key_preview` should show "AIza..." 
- ✅ `active_provider` should be "gemini"
- ✅ `gemini_model` should be set

**If key is missing:** Re-enter in Profile → AI Settings

---

### Step 3: Test Edge Function Directly

1. **Stay in browser console (F12)**
2. **Paste this code** (replace YOUR_API_KEY with your actual Gemini key):

```javascript
(async () => {
  const { data, error } = await window.supabase.functions.invoke('gemini-chat', {
    body: {
      messages: [{ role: 'user', content: 'Test message' }],
      max_tokens: 100,
      model: 'gemini-2.0-flash-exp',
      api_key: 'YOUR_API_KEY',  // 👈 Put your actual key here
      temperature: 0.7
    }
  });
  
  console.log('Result:', { data, error });
})();
```

**Expected result:**
```
Result: { data: { reply: "..." }, error: null }
```

**If you see error:** Tell me what error message appears!

---

## Common Issues & Quick Fixes

### Issue 1: Console shows "API key not configured"

**Fix:** Settings not loaded from database

```typescript
// In browser console, check:
localStorage.getItem('supabase.auth.token')  // Should show token

// If null, you're not logged in!
// Logout and login again
```

---

### Issue 2: Console shows "gemini-chat function not found"

**Fix:** Edge function not deployed

1. Go to Supabase → Edge Functions
2. Check if `gemini-chat` exists
3. If not, click "New Function"
4. Name: `gemini-chat`
5. Copy code from `DEPLOY_gemini-chat.ts`
6. Deploy
7. Wait 30 seconds
8. Test again

---

### Issue 3: Console shows "API key not valid"

**Fix:** Wrong API key

1. Go to https://aistudio.google.com/app/apikey
2. Click "Create API key"
3. Copy the new key
4. Go to Profile → AI Settings
5. Paste in Gemini tab
6. Save
7. Refresh page
8. Test again

---

### Issue 4: Console shows "Resource exhausted"

**Fix:** Rate limit hit

Gemini free tier limits:
- 15 requests per minute
- 1,500 requests per day

**Solution:**
- Wait 1 minute
- Set rate delay to 4000ms in AI Settings
- Try again

---

### Issue 5: Key shows in database but ChatBox says "not configured"

**Fix:** Settings not reloading

```typescript
// Force reload settings (paste in browser console):
window.location.reload();

// Or clear cache:
localStorage.clear();
window.location.reload();
```

---

## The 3 Most Likely Problems:

### 1. 🔑 API Key Issue (70% of cases)

**Symptoms:**
- Console shows "API key not valid"
- Or key field is empty in database

**Fix:**
1. Get fresh key: https://aistudio.google.com/app/apikey
2. Go to Profile → AI Settings → Gemini tab
3. **DELETE** old key completely
4. Paste new key (make sure no spaces!)
5. Click "Save Settings"
6. **Refresh page** (Ctrl+R)
7. Test ChatBox

---

### 2. 🚀 Edge Function Not Deployed (20% of cases)

**Symptoms:**
- Console shows "Function not found" or 404
- Or no function named `gemini-chat` in Supabase dashboard

**Fix:**
1. Supabase Dashboard → Edge Functions
2. Click "New Function"
3. Name: `gemini-chat`
4. Copy ALL code from `DEPLOY_gemini-chat.ts`
5. Click "Deploy function"
6. Wait for "Deployed successfully"
7. Go back to your app
8. Test ChatBox

---

### 3. 💾 Database Settings Not Saving (10% of cases)

**Symptoms:**
- SQL query shows key_status = "❌ Key missing"
- Or no rows returned from query

**Fix:**

Run this in Supabase SQL Editor (replace YOUR_API_KEY):

```sql
-- First, try to insert
INSERT INTO user_ai_settings (
  user_id,
  active_provider,
  gemini_api_key,
  gemini_model,
  gemini_rate_delay,
  max_tokens,
  temperature
) VALUES (
  auth.uid(),
  'gemini',
  'YOUR_API_KEY',
  'gemini-2.0-flash-exp',
  4000,
  3000,
  0.7
)
ON CONFLICT (user_id) 
DO UPDATE SET
  gemini_api_key = EXCLUDED.gemini_api_key,
  gemini_model = EXCLUDED.gemini_model,
  active_provider = EXCLUDED.active_provider,
  gemini_rate_delay = EXCLUDED.gemini_rate_delay;
```

Then refresh your app and test.

---

## Still Not Working?

If you've tried everything above, provide these details:

### 1. Console Output
```
Send message in ChatBox, then screenshot console
```

### 2. Database Query Result
```sql
SELECT * FROM user_ai_settings WHERE user_id = auth.uid();
```
Screenshot the result

### 3. Edge Function Status
```
Supabase → Edge Functions → Screenshot showing gemini-chat
```

### 4. Direct Test Result
```javascript
// Result from the direct test in Step 3
```

With these 4 screenshots, I can pinpoint the exact issue!

---

## Emergency Nuclear Reset

If absolutely nothing works, do this complete reset:

### 1. Drop table
```sql
DROP TABLE IF EXISTS user_ai_settings CASCADE;
```

### 2. Recreate table
Run the entire `AI_SETTINGS_SCHEMA.sql` file

### 3. Re-deploy function
Delete `gemini-chat` from dashboard
Deploy fresh copy from `DEPLOY_gemini-chat.ts`

### 4. Clear browser cache
```
Ctrl+Shift+Delete → Clear all → OK
```

### 5. Logout and login again

### 6. Configure AI Settings fresh
Profile → AI Settings → Enter key → Save

### 7. Test ChatBox

---

## Files to Help You:

- **GEMINI_API_TROUBLESHOOTING.md** - Full troubleshooting guide
- **AI_SETTINGS_DIAGNOSTIC.sql** - SQL queries to check database
- **TEST_GEMINI_FUNCTION.md** - How to test edge function directly
- **DEPLOY_gemini-chat.ts** - Edge function code to deploy

---

## Next Steps:

1. ✅ Do Step 1 (console check) - **MOST IMPORTANT**
2. ✅ Do Step 2 (database check)
3. ✅ Do Step 3 (direct test)
4. ✅ Screenshot results
5. ✅ Tell me what you see!

**The console output will tell us exactly what's wrong!** 🎯
