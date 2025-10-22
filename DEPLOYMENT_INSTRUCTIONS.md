# 🚀 How to Deploy Edge Functions in Supabase Dashboard

## ✅ Quick Fix for the Import Error

The error you're seeing is because the Supabase Dashboard editor doesn't support file imports from `_shared` folder. I've created standalone versions with CORS headers inlined.

## 📝 Step-by-Step Deployment Instructions

### Function 1: ChatGPT Function

1. **In Supabase Dashboard:**
   - Go to Edge Functions
   - Click "Create new edge function"
   
2. **Enter Function Details:**
   - Function name: `chatgpt-chat`
   
3. **Copy Code:**
   - Open the file: `DEPLOY_chatgpt-chat.ts` (in your project root)
   - Select ALL code (Ctrl+A)
   - Copy it (Ctrl+C)
   
4. **Paste in Editor:**
   - Delete any existing code in the Supabase editor
   - Paste the copied code (Ctrl+V)
   
5. **Deploy:**
   - Click "Deploy function" button (bottom right)
   - Wait for success message

---

### Function 2: Gemini Function

1. **Create New Function:**
   - Click "Create new edge function" again
   
2. **Enter Function Details:**
   - Function name: `gemini-chat`
   
3. **Copy Code:**
   - Open the file: `DEPLOY_gemini-chat.ts`
   - Select ALL code (Ctrl+A)
   - Copy it (Ctrl+C)
   
4. **Paste in Editor:**
   - Delete any existing code
   - Paste the copied code (Ctrl+V)
   
5. **Deploy:**
   - Click "Deploy function" button
   - Wait for success message

---

### Function 3: Groq Function

1. **Create New Function:**
   - Click "Create new edge function" again
   
2. **Enter Function Details:**
   - Function name: `groq-chat`
   
3. **Copy Code:**
   - Open the file: `DEPLOY_groq-chat.ts`
   - Select ALL code (Ctrl+A)
   - Copy it (Ctrl+C)
   
4. **Paste in Editor:**
   - Delete any existing code
   - Paste the copied code (Ctrl+V)
   
5. **Deploy:**
   - Click "Deploy function" button
   - Wait for success message

---

## ✅ Verification

After deploying all 3 functions, you should see:

```
✅ chatgpt-chat  (Active)
✅ gemini-chat   (Active)
✅ groq-chat     (Active)
```

## 🎯 What Changed?

**Before (caused error):**
```typescript
import { corsHeaders } from "../_shared/cors.ts"  // ❌ Doesn't work in dashboard
```

**After (fixed):**
```typescript
// CORS headers inlined (no external imports needed)
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}  // ✅ Works in dashboard!
```

## 📋 Files to Use for Deployment

Use these standalone files (CORS headers are inlined):

1. ✅ `DEPLOY_chatgpt-chat.ts` → Copy/paste for chatgpt-chat function
2. ✅ `DEPLOY_gemini-chat.ts` → Copy/paste for gemini-chat function  
3. ✅ `DEPLOY_groq-chat.ts` → Copy/paste for groq-chat function

**Do NOT use** the files in `supabase/functions/` folder - those are for CLI deployment only!

## 🐛 Troubleshooting

### If you still get errors:

**Error: "Module not found"**
- Make sure you're using the `DEPLOY_*.ts` files, not the ones in `supabase/functions/`

**Error: "Syntax error"**
- Make sure you copied ALL the code
- Check that no characters were missed at the beginning or end

**Error: "Failed to deploy"**
- Try refreshing the page
- Clear the editor and try again
- Check your internet connection

## 🎉 Success!

Once all 3 functions are deployed:
- Go to your app
- Click Profile → AI Settings
- Configure your AI provider
- Test the ChatBox!

---

**Next Step:** Configure AI Settings in your profile! 🚀
