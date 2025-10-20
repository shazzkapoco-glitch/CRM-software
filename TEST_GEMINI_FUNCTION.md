# 🧪 Test Gemini Edge Function Directly

This script lets you test your `gemini-chat` edge function directly, bypassing the UI to isolate issues.

---

## Method 1: Using Browser Console (Easiest)

1. **Open your app in browser**
2. **Press F12** to open DevTools
3. **Go to Console tab**
4. **Paste this code** (replace YOUR_API_KEY):

```javascript
// Test Gemini Edge Function
(async () => {
  try {
    console.log('🧪 Testing Gemini edge function...');
    
    const { data, error } = await window.supabase.functions.invoke('gemini-chat', {
      body: {
        messages: [
          { role: 'user', content: 'Say "Hello, this is a test!" if you can read this.' }
        ],
        max_tokens: 100,
        model: 'gemini-2.0-flash-exp',
        api_key: 'YOUR_API_KEY', // Replace with your actual key
        temperature: 0.7
      }
    });
    
    if (error) {
      console.error('❌ Error:', error);
    } else {
      console.log('✅ Success! Response:', data);
    }
  } catch (err) {
    console.error('❌ Exception:', err);
  }
})();
```

**Expected Output:**
```
🧪 Testing Gemini edge function...
✅ Success! Response: { reply: "Hello, this is a test!" }
```

**If you see error:** The edge function has an issue or API key is wrong

---

## Method 2: Using curl (Terminal)

Get your Supabase URL and ANON key from dashboard, then run:

```bash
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

**Success Response:**
```json
HTTP/2 200
{
  "reply": "Hello! This is a test response from Gemini..."
}
```

**Error Responses:**

```json
// API key invalid
HTTP/2 403
{
  "error": "API key not valid. Please pass a valid API key."
}
```

```json
// Edge function not deployed
HTTP/2 404
{
  "message": "Function not found"
}
```

```json
// Model not found
HTTP/2 400
{
  "error": "models/gemini-xyz not found"
}
```

---

## Method 3: Test from ChatBox with Debug

Add this temporarily to your ChatBox component:

```typescript
// In handleSend function, after line 402
console.log('🧪 DEBUG: Full request body:', {
  messages: messagesWithContext,
  max_tokens: maxTokens,
  model: aiSettings.gemini_model,
  api_key: apiKey ? '***' + apiKey.slice(-4) : 'MISSING',
  temperature: aiSettings.temperature
});
```

This will log what's being sent to the edge function.

---

## Common Test Results

### ✅ Test Pass: Function works!
```
Response: { reply: "Hello, this is a test!" }
```
**Meaning:** Edge function and API key are working. Issue is elsewhere.

**Next steps:**
- Check AI settings are loading in ChatBox
- Check API key is being retrieved from database
- Run diagnostic SQL queries

---

### ❌ Test Fail: "API key not valid"
```
Error: { error: "API key not valid. Please pass a valid API key." }
```
**Meaning:** Your Gemini API key is wrong or expired.

**Fix:**
1. Go to https://aistudio.google.com/app/apikey
2. Create new API key
3. Update in AI Settings
4. Test again

---

### ❌ Test Fail: "Function not found"
```
Error: { message: "Function not found" }
```
**Meaning:** Edge function not deployed or wrong name.

**Fix:**
1. Go to Supabase Dashboard → Edge Functions
2. Check if `gemini-chat` exists
3. If not, deploy using DEPLOY_gemini-chat.ts
4. Wait 30 seconds
5. Test again

---

### ❌ Test Fail: "Resource exhausted"
```
Error: { error: "Resource has been exhausted (e.g. check quota)." }
```
**Meaning:** You hit Gemini's free tier rate limit.

**Limits:**
- 15 requests per minute
- 1,500 requests per day

**Fix:**
- Wait 4 seconds between requests
- Check you're not spamming the API
- Upgrade to paid tier if needed

---

### ❌ Test Fail: "models/gemini-xyz not found"
```
Error: { error: "models/gemini-2.0-flash-exp not found" }
```
**Meaning:** Model name is wrong or not available.

**Fix:**
Try these working models:
- `gemini-2.0-flash-exp`
- `gemini-1.5-flash`
- `gemini-1.5-pro`

---

### ❌ Test Fail: Network error
```
Error: Failed to fetch
```
**Meaning:** CORS or network issue.

**Fix:**
- Check internet connection
- Verify Supabase project URL
- Check edge function deployment status

---

## Automated Test Script

Save this as `test-gemini.html` and open in browser:

```html
<!DOCTYPE html>
<html>
<head>
  <title>Gemini Edge Function Test</title>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
</head>
<body>
  <h1>🧪 Gemini Edge Function Tester</h1>
  
  <div>
    <label>Supabase URL:</label><br>
    <input type="text" id="supabaseUrl" style="width: 500px" 
           placeholder="https://your-project.supabase.co">
  </div>
  
  <div style="margin-top: 10px">
    <label>Anon Key:</label><br>
    <input type="text" id="anonKey" style="width: 500px">
  </div>
  
  <div style="margin-top: 10px">
    <label>Gemini API Key:</label><br>
    <input type="text" id="apiKey" style="width: 500px">
  </div>
  
  <div style="margin-top: 10px">
    <label>Test Message:</label><br>
    <input type="text" id="message" style="width: 500px" 
           value="Hello, this is a test!">
  </div>
  
  <button onclick="testFunction()" style="margin-top: 20px; padding: 10px 20px">
    🚀 Test Function
  </button>
  
  <div id="result" style="margin-top: 20px; padding: 10px; 
                          border: 1px solid #ccc; min-height: 100px">
    Results will appear here...
  </div>
  
  <script>
    async function testFunction() {
      const resultDiv = document.getElementById('result');
      resultDiv.innerHTML = '⏳ Testing...';
      
      try {
        const supabaseUrl = document.getElementById('supabaseUrl').value;
        const anonKey = document.getElementById('anonKey').value;
        const apiKey = document.getElementById('apiKey').value;
        const message = document.getElementById('message').value;
        
        if (!supabaseUrl || !anonKey || !apiKey) {
          resultDiv.innerHTML = '❌ Please fill in all fields';
          return;
        }
        
        const supabase = window.supabase.createClient(supabaseUrl, anonKey);
        
        const startTime = Date.now();
        
        const { data, error } = await supabase.functions.invoke('gemini-chat', {
          body: {
            messages: [{ role: 'user', content: message }],
            max_tokens: 100,
            model: 'gemini-2.0-flash-exp',
            api_key: apiKey,
            temperature: 0.7
          }
        });
        
        const duration = Date.now() - startTime;
        
        if (error) {
          resultDiv.innerHTML = `
            <h3 style="color: red">❌ Error (${duration}ms)</h3>
            <pre>${JSON.stringify(error, null, 2)}</pre>
          `;
        } else {
          resultDiv.innerHTML = `
            <h3 style="color: green">✅ Success! (${duration}ms)</h3>
            <p><strong>Reply:</strong> ${data.reply}</p>
            <details>
              <summary>Full Response</summary>
              <pre>${JSON.stringify(data, null, 2)}</pre>
            </details>
          `;
        }
      } catch (err) {
        resultDiv.innerHTML = `
          <h3 style="color: red">❌ Exception</h3>
          <pre>${err.message}\n\n${err.stack}</pre>
        `;
      }
    }
  </script>
</body>
</html>
```

---

## Interpreting Results

### ✅ Everything works in test but not in app
**Diagnosis:** Database settings not loading correctly

**Fix:**
1. Run AI_SETTINGS_DIAGNOSTIC.sql queries
2. Check API key is in database
3. Check loadAISettings() is being called
4. Check console for "🤖 Using provider: gemini"

---

### ❌ Nothing works, even direct test
**Diagnosis:** Edge function or API key issue

**Fix:**
1. Verify edge function deployed correctly
2. Get fresh API key from Google
3. Check Supabase logs for errors

---

### ✅ Works sometimes, fails other times
**Diagnosis:** Rate limiting

**Fix:**
- Increase gemini_rate_delay to 4000ms
- Wait 1 minute between tests
- Check quota not exceeded

---

## Next Steps After Testing

**If test succeeds:**
- Issue is in the app (database loading, state management)
- Focus on ChatBox.tsx and AI settings loading
- Run diagnostic SQL queries

**If test fails:**
- Issue is with edge function or API key
- Re-deploy edge function
- Get fresh API key
- Check Supabase logs

---

## Quick Reference

**Edge Function Endpoint:**
```
https://YOUR_PROJECT.supabase.co/functions/v1/gemini-chat
```

**Required Headers:**
```
Authorization: Bearer YOUR_ANON_KEY
Content-Type: application/json
```

**Required Body:**
```json
{
  "messages": [{"role": "user", "content": "test"}],
  "max_tokens": 100,
  "model": "gemini-2.0-flash-exp",
  "api_key": "YOUR_API_KEY",
  "temperature": 0.7
}
```

**Expected Response:**
```json
{
  "reply": "Response text here..."
}
```
