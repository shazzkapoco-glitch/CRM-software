# ✨ Quick AI Provider Switcher Added to ChatBox

## What's New

You can now **switch AI providers directly from the ChatBox** without going to settings!

### Location

Open the ChatBox → Look at the top bar below the header

You'll see:
```
AI Provider: [🔮 Gemini ▼]  gemini-2.0-flash-exp
```

### How to Use

1. **Open ChatBox** (click the chat icon in bottom-right)
2. **Click the dropdown** showing current provider
3. **Select your preferred AI:**
   - 🔮 **Gemini** - Fast, good for quick questions
   - 🧠 **ChatGPT** - Best reasoning, detailed answers
   - ⚡ **Groq** - Ultra-fast, good for simple queries

4. **Start chatting** - it will use the selected provider immediately!

---

## Features

### ✅ Smart Key Detection

The dropdown automatically disables providers that don't have API keys configured:

```
🔮 Gemini          ✅ Available
🧠 ChatGPT (No key) ❌ Disabled
⚡ Groq             ✅ Available
```

### ✅ Instant Switching

- No page refresh needed
- Changes saved to database automatically
- Toast notification confirms the switch
- Next message uses the new provider immediately

### ✅ Provider Info Display

Shows the current model being used:
- Gemini: `gemini-2.0-flash-exp`
- ChatGPT: `gpt-4o`
- Groq: `llama-3.3-70b-versatile`

---

## When to Use Each Provider

### 🔮 Gemini (Google)
**Best for:**
- Quick questions about your CRM data
- Task summaries and reports
- Client information queries
- Team member workload analysis

**Pros:**
- Fast responses (2-3 seconds)
- Good at structured data
- Free tier: 15 requests/minute

**Cons:**
- Rate limiting on free tier
- Need to wait 4 seconds between requests

---

### 🧠 ChatGPT (OpenAI)
**Best for:**
- Complex analysis and reasoning
- Detailed task breakdowns
- Strategic recommendations
- Writing assistance

**Pros:**
- Best quality responses
- Great at nuanced questions
- More conversational

**Cons:**
- Slower (4-6 seconds)
- Uses more tokens
- Costs money (no free tier)

---

### ⚡ Groq (Fastest)
**Best for:**
- Ultra-quick responses
- Simple data queries
- Real-time interactions
- High-volume usage

**Pros:**
- Blazing fast (1-2 seconds)
- Good free tier
- Low latency

**Cons:**
- Less sophisticated reasoning
- Better for straightforward queries

---

## Example Usage

### Scenario 1: Quick Check
**You:** "How many tasks does Shahzaib have?"  
**Best Provider:** ⚡ Groq (fastest for simple queries)

### Scenario 2: Detailed Analysis
**You:** "Analyze the workload distribution across the team and suggest optimizations"  
**Best Provider:** 🧠 ChatGPT (best reasoning)

### Scenario 3: Regular Updates
**You:** "Show me all overdue tasks"  
**Best Provider:** 🔮 Gemini (good balance of speed and quality)

---

## Configuration

### Setting Up API Keys

If you see "(No key)" next to a provider:

1. Click your **Profile** (top-right)
2. Click **AI Settings**
3. Go to the provider's tab
4. Enter your API key
5. Click **Save Settings**
6. Refresh the page
7. The provider will now be available in ChatBox!

### Getting API Keys

**Gemini:**
- Go to: https://aistudio.google.com/app/apikey
- Click "Create API key"
- Copy and paste into AI Settings

**ChatGPT:**
- Go to: https://platform.openai.com/api-keys
- Click "Create new secret key"
- Copy and paste into AI Settings

**Groq:**
- Go to: https://console.groq.com/keys
- Click "Create API Key"
- Copy and paste into AI Settings

---

## Technical Details

### What Changed

**File:** `src/components/ChatBox.tsx`

**Added:**
1. Import for Select component
2. `switchProvider()` function - Updates active provider in database
3. Provider dropdown in ChatBox header
4. Smart key detection (disables providers without keys)
5. Toast notifications for feedback

**Database:**
- Updates `user_ai_settings.active_provider` when you switch
- Changes persist across sessions
- No page refresh needed

---

## Keyboard Shortcuts

None yet, but you can still use:
- **Enter** - Send message
- **Shift+Enter** - New line

---

## Troubleshooting

### Provider is Disabled
**Issue:** Can't select a provider  
**Fix:** Configure the API key in Profile → AI Settings

### Switch Doesn't Work
**Issue:** Clicking dropdown does nothing  
**Fix:** 
1. Check you're logged in
2. Refresh the page
3. Check browser console for errors

### Still Using Old Provider
**Issue:** Switched but still using previous provider  
**Fix:**
1. Send a new message (current message might be queued)
2. Check the dropdown shows the correct provider
3. Look for toast notification confirming switch

---

## Coming Soon

🚧 Planned features:
- Model selection dropdown next to provider
- Token usage counter
- Response time indicator
- Cost estimate per message
- Provider recommendation based on query type

---

## Files Modified

- **`src/components/ChatBox.tsx`** - Added provider switcher
- **`CHATBOX_PROVIDER_SWITCHER.md`** - This documentation

---

## Quick Reference

**Switch Provider:**  
ChatBox → Top bar → Dropdown → Select provider

**Configure Keys:**  
Profile → AI Settings → Provider tab → Enter key → Save

**Check Status:**  
Look at model name shown next to dropdown

---

## Success Indicators

✅ You'll know it's working when:
- Dropdown shows all 3 providers
- Providers with keys are enabled
- Providers without keys show "(No key)"
- Clicking a provider shows toast notification
- Next message uses the selected provider

---

## Tips

💡 **Best Practice:**
- Keep at least 2 providers configured (backup)
- Use Groq for quick checks
- Use Gemini for regular work
- Use ChatGPT for important analysis

💡 **Save Money:**
- ChatGPT costs per token
- Use free providers (Gemini/Groq) when possible
- Only switch to ChatGPT for complex questions

💡 **Avoid Rate Limits:**
- Gemini: Wait 4 seconds between messages
- Switch to Groq if you hit limits
- Distribute usage across providers

---

That's it! Now you can easily switch between AI providers right from the ChatBox! 🎉
