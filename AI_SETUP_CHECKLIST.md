# AI Multi-Provider Setup - Quick Checklist

## ✅ Setup Steps (Required)

### 1. Database Migration
- [ ] Open Supabase Dashboard → SQL Editor
- [ ] Copy contents of `AI_SETTINGS_SCHEMA.sql`
- [ ] Execute the SQL
- [ ] Verify `user_ai_settings` table created
- [ ] Check RLS policies are active

### 2. Deploy Supabase Edge Functions
```bash
# From project root
supabase functions deploy gemini-chat
supabase functions deploy chatgpt-chat
supabase functions deploy groq-chat
```

- [ ] Deploy gemini-chat function
- [ ] Deploy chatgpt-chat function
- [ ] Deploy groq-chat function
- [ ] Verify functions in Supabase Dashboard

### 3. User Configuration (Each User)
- [ ] Login to the application
- [ ] Click Profile icon (top right)
- [ ] Click "AI Settings" (Sparkles icon)
- [ ] Select AI provider (Gemini/ChatGPT/Groq)
- [ ] Enter API key
- [ ] Select model
- [ ] Adjust settings (rate delay, max tokens, temperature)
- [ ] Click "Save Settings"

### 4. Test ChatBox
- [ ] Click ChatBox icon (bottom right)
- [ ] Verify provider shown in header
- [ ] Send a test message
- [ ] Verify AI responds correctly

## 📋 Files Created/Modified

### New Files Created:
```
✅ AI_SETTINGS_SCHEMA.sql
✅ src/components/AISettingsPanel.tsx
✅ src/components/AISettings.tsx
✅ supabase/functions/gemini-chat/index.ts
✅ supabase/functions/chatgpt-chat/index.ts
✅ supabase/functions/groq-chat/index.ts
✅ AI_MULTI_PROVIDER_GUIDE.md
✅ AI_SETUP_CHECKLIST.md (this file)
```

### Files Modified:
```
✅ src/components/ChatBox.tsx
   - Added AI settings loading
   - Added rate limiting
   - Added multi-provider support
   - Updated provider indicator

✅ src/pages/Index.tsx
   - Added AISettings import
   - Added AISettings to profile dropdown
```

## 🔑 Getting API Keys

### Gemini (Google)
- URL: https://aistudio.google.com/app/apikey
- Free Tier: 15 RPM, 1,500 RPD
- Recommended Model: gemini-2.0-flash-exp
- Recommended Delay: 4000ms

### ChatGPT (OpenAI)
- URL: https://platform.openai.com/api-keys
- Pricing: GPT-4o-mini ~$0.20/1K requests
- Recommended Model: gpt-4o-mini
- No rate delay needed

### Groq
- URL: https://console.groq.com/keys
- Free Tier: 30 RPM, 6,000 RPD
- Recommended Model: llama-3.3-70b-versatile
- No rate delay needed

## 🎯 Verification Steps

### Database Verification
```sql
-- Check table exists
SELECT * FROM user_ai_settings LIMIT 1;

-- Check RLS policies
SELECT * FROM pg_policies WHERE tablename = 'user_ai_settings';
```

### Edge Function Verification
```bash
# Test Gemini function
curl -i --location --request POST 'https://YOUR_PROJECT.supabase.co/functions/v1/gemini-chat' \
  --header 'Authorization: Bearer YOUR_ANON_KEY' \
  --header 'Content-Type: application/json' \
  --data '{"messages":[{"role":"user","content":"Hello"}],"max_tokens":100,"model":"gemini-2.0-flash-exp","api_key":"YOUR_GEMINI_KEY","temperature":0.7}'
```

### Frontend Verification
- [ ] Profile dropdown shows "AI Settings" option
- [ ] AI Settings dialog opens correctly
- [ ] All three provider tabs visible
- [ ] API key fields are password-protected
- [ ] Eye icon reveals/hides keys
- [ ] Save button works
- [ ] Settings persist after page refresh
- [ ] ChatBox shows selected provider
- [ ] ChatBox responds with selected AI

## ⚠️ Common Issues & Solutions

### Issue: "API key not configured"
**Solution:** Enter API key in AI Settings for the selected provider

### Issue: "Rate limit" message
**Solution:** Increase rate delay in Gemini settings or wait

### Issue: Edge function fails
**Check:**
- API key is valid
- Edge function deployed correctly
- CORS headers present in function
- Check Supabase function logs

### Issue: Settings not saving
**Check:**
- Database migration ran successfully
- RLS policies are enabled
- User is authenticated
- Check browser console for errors

## 📊 Expected Results

### After Setup:
1. **Database:** user_ai_settings table with RLS policies
2. **Edge Functions:** 3 functions deployed and active
3. **UI:** AI Settings option in profile dropdown
4. **ChatBox:** Shows selected provider and responds

### User Experience:
1. User opens AI Settings
2. Selects provider (e.g., Gemini)
3. Enters API key
4. Saves settings
5. Opens ChatBox
6. Sees "🔮 Gemini gemini-2.0-flash-exp" in header
7. Sends message
8. Receives AI response within 2-4 seconds

## 🎉 Success Criteria

✅ Database table created with RLS
✅ All 3 edge functions deployed
✅ AI Settings accessible from profile
✅ Users can enter and save API keys
✅ ChatBox loads user settings
✅ ChatBox uses selected provider
✅ Rate limiting works (Gemini)
✅ Responses received successfully
✅ Settings persist across sessions

## 📞 Need Help?

### Debugging Steps:
1. Open browser DevTools (F12)
2. Check Console for errors
3. Check Network tab for API calls
4. Check Supabase Dashboard → Edge Functions → Logs
5. Check Supabase Dashboard → Database → user_ai_settings table

### Console Logs to Look For:
```
🔢 Estimated context tokens: 2,450
🤖 Using provider: gemini
🔍 Context optimization: { isPersonQuery: true, ... }
```

### Common Console Errors:
- "API key not configured" → Add API key
- "403 Forbidden" → Check RLS policies
- "404 Not Found" → Check edge function deployed
- "Rate limit exceeded" → Wait or adjust delay

## 🚀 Ready to Go!

Once all checkboxes are checked:
- ✅ Your AI multi-provider system is ready!
- ✅ Users can configure their own AI preferences
- ✅ ChatBox will use selected provider
- ✅ Token usage optimized (70-80% reduction)
- ✅ Rate limiting protects free tier usage

---

**Next Steps:**
1. Share AI_MULTI_PROVIDER_GUIDE.md with users
2. Help users get API keys
3. Monitor usage and adjust settings as needed
4. Consider adding more providers in future

**Documentation:**
- Full Guide: `AI_MULTI_PROVIDER_GUIDE.md`
- Token Optimization: `TOKEN_OPTIMIZATION.md`
- Quick Reference: `TOKEN_USAGE_QUICK_REF.md`
