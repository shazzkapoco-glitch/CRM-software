# 🔐 OPTION 2: Hide API Keys from Frontend (Enhanced Security)

## Current Risk
Viewers can see API keys in browser DevTools Network tab.

## Solution
Don't send API keys to frontend. Use Edge Functions to proxy AI requests.

---

## Architecture

### Before (Current - Keys Visible):
```
Frontend → Read API keys from DB → Call AI APIs directly
                ↓
         Keys visible in DevTools ⚠️
```

### After (Secured - Keys Hidden):
```
Frontend → Call Edge Function → Edge Function reads keys → Call AI APIs
                                        ↓
                              Keys stay server-side ✅
```

---

## Changes Required

### 1. Update system_ai_settings Table
Add column to indicate if keys are configured (without exposing keys):

```sql
-- Add computed columns (virtual - not stored)
CREATE OR REPLACE VIEW public.system_ai_settings_safe AS
SELECT 
    id,
    active_provider,
    gemini_model,
    gemini_rate_delay,
    chatgpt_model,
    groq_model,
    max_tokens,
    temperature,
    -- Don't expose actual keys, just indicate if configured
    (gemini_api_key IS NOT NULL AND gemini_api_key != '') as has_gemini_key,
    (chatgpt_api_key IS NOT NULL AND chatgpt_api_key != '') as has_chatgpt_key,
    (groq_api_key IS NOT NULL AND groq_api_key != '') as has_groq_key,
    created_at,
    updated_at,
    updated_by
FROM public.system_ai_settings;

-- Grant access to safe view
GRANT SELECT ON public.system_ai_settings_safe TO authenticated;

-- Create RLS policy for safe view
ALTER VIEW public.system_ai_settings_safe SET (security_invoker = true);
```

### 2. Update ChatBox.tsx
Change to use safe view:

```tsx
// Load settings without exposing keys
const { data, error } = await supabase
  .from('system_ai_settings_safe')  // Use safe view
  .select('*')
  .eq('id', '00000000-0000-0000-0000-000000000001')
  .single();

// Check if provider has key configured
if (!data[`has_${activeProvider}_key`]) {
  toast.error(`${activeProvider} not configured. Contact admin.`);
  return;
}

// Send message through Edge Function instead of direct API call
const response = await supabase.functions.invoke('chat', {
  body: { 
    message: userMessage, 
    provider: activeProvider,
    context: { tasks, clients, assignees }
  }
});
```

### 3. Create Edge Function
Create `supabase/functions/chat/index.ts`:

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  try {
    const { message, provider, context } = await req.json()
    
    // Create Supabase client (server-side, has access to keys)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''  // Service role bypasses RLS
    )
    
    // Fetch API keys server-side (hidden from frontend)
    const { data: settings } = await supabase
      .from('system_ai_settings')
      .select('*')
      .eq('id', '00000000-0000-0000-0000-000000000001')
      .single()
    
    if (!settings) throw new Error('Settings not found')
    
    // Get the appropriate API key
    const apiKey = provider === 'gemini' ? settings.gemini_api_key :
                   provider === 'chatgpt' ? settings.chatgpt_api_key :
                   settings.groq_api_key
    
    if (!apiKey) throw new Error(`${provider} API key not configured`)
    
    // Call AI API with the key (keys stay server-side)
    let response
    if (provider === 'gemini') {
      response = await callGeminiAPI(apiKey, message, context, settings)
    } else if (provider === 'chatgpt') {
      response = await callChatGPTAPI(apiKey, message, context, settings)
    } else {
      response = await callGroqAPI(apiKey, message, context, settings)
    }
    
    return new Response(JSON.stringify({ response }), {
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    })
  }
})

async function callGeminiAPI(apiKey: string, message: string, context: any, settings: any) {
  // Implementation here
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${settings.gemini_model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: message }] }],
        generationConfig: {
          temperature: settings.temperature,
          maxOutputTokens: settings.max_tokens
        }
      })
    }
  )
  const data = await response.json()
  return data.candidates[0].content.parts[0].text
}

// Similar for ChatGPT and Groq...
```

### 4. Update AISettingsPanel.tsx (Admin Only)
Admins still need to see/edit keys, so keep admin panel as-is:

```tsx
// Admin loads from full table (not safe view)
const { data } = await supabase
  .from('system_ai_settings')  // Full table with keys
  .select('*')
  .eq('id', '00000000-0000-0000-0000-000000000001')
  .single();
```

---

## Security Comparison

| Aspect | Current (Option 1) | Edge Functions (Option 2) |
|--------|-------------------|---------------------------|
| Keys visible in DevTools | ⚠️ Yes | ✅ No |
| Implementation complexity | ✅ Simple | ⚠️ Complex |
| Performance | ✅ Fast (direct) | ⚠️ Slower (extra hop) |
| Cost | ✅ Free | ⚠️ Edge Function costs |
| Security | 🟡 Medium | 🟢 High |
| Trusted team | ✅ Good enough | ⚠️ Overkill |
| Public facing | ⚠️ Risk | ✅ Secure |

---

## Recommendation by Use Case

### Stick with Option 1 (Current) if:
- ✅ Small trusted team
- ✅ Internal company CRM
- ✅ All users are verified employees
- ✅ Low budget / want simplicity

### Upgrade to Option 2 (Edge Functions) if:
- ⚠️ Large team with unknown users
- ⚠️ Contractors or temporary access
- ⚠️ High-value API keys
- ⚠️ Public or semi-public access
- ⚠️ Regulatory compliance requirements

---

## Hybrid Approach (Best of Both)

Use **safe view for regular users**, but allow **admins to see keys**:

```sql
-- Regular users: No keys, just flags
CREATE VIEW public.system_ai_settings_safe AS ...

-- Admins: Full access with keys
-- (Use system_ai_settings table directly)
```

Then frontend code:
```tsx
// Check if user is admin
if (isAdmin) {
  // Load full settings with keys
  const { data } = await supabase.from('system_ai_settings')...
} else {
  // Load safe view without keys
  const { data } = await supabase.from('system_ai_settings_safe')...
}
```

---

## Do You Want Me to Implement Option 2?

Let me know if you want the enhanced security (Edge Functions), and I'll:
1. Create the Edge Function code
2. Update ChatBox.tsx to use it
3. Create safe view for non-admins
4. Keep admin panel with full access

Or if Option 1 (current) is fine for your use case, we're good to go! 👍
