# COMPLETE CODE CHANGES - Admin-Only AI Settings

## ✅ Step 1: Database Migration (DONE)
The `SYSTEM_AI_SETTINGS_SCHEMA.sql` file has been fixed and is ready to run.

---

## 🔧 Step 2: Hide AI Settings Menu from Non-Admins

**File:** `src/pages/Index.tsx`

**Find this code** (around line 665-669):
```tsx
                    {/* AI Settings - For configuring AI assistant */}
                    <div className="px-2 py-1.5">
                      <AISettings />
                    </div>
```

**Replace with:**
```tsx
                    {/* AI Settings - For configuring AI assistant (Admin only) */}
                    {canManageUsers && (
                      <div className="px-2 py-1.5">
                        <AISettings />
                      </div>
                    )}
```

**Explanation:** This wraps the AI Settings menu item with `{canManageUsers &&`, which already checks for `full_admin` or `limited_admin` roles.

---

## 🔧 Step 3: Update Chat Box to Use Global Settings

**File:** `src/components/ChatBox.tsx`

### Change 1: Update Settings Fetching (around line 40-60)

**Find this code:**
```typescript
  useEffect(() => {
    const fetchAISettings = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('user_ai_settings')  // ❌ OLD
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) {
        console.error('Error fetching AI settings:', error);
        return;
      }

      setAiSettings(data);
    };

    fetchAISettings();
  }, []);
```

**Replace with:**
```typescript
  useEffect(() => {
    const fetchAISettings = async () => {
      // Fetch global system settings (all users share these)
      const { data, error } = await supabase
        .from('system_ai_settings')  // ✅ NEW: Global settings
        .select('*')
        .eq('id', '00000000-0000-0000-0000-000000000001')  // Fixed singleton ID
        .single();

      if (error) {
        console.error('Error fetching AI settings:', error);
        // If no settings found, show helpful message
        if (error.code === 'PGRST116') {
          console.warn('No AI settings configured. Admin needs to configure AI settings.');
        }
        return;
      }

      setAiSettings(data);
    };

    fetchAISettings();
  }, []);
```

### Change 2: Update Provider Switcher (around line 89-100)

**Find this code:**
```typescript
  const switchProvider = async (provider: 'gemini' | 'chatgpt' | 'groq') => {
    // Validate that the provider has an API key
    const providerKey = `${provider}_api_key` as keyof typeof aiSettings;
    if (!aiSettings[providerKey]) {
      toast.error(`Please configure ${provider.toUpperCase()} API key in AI Settings first`);
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('user_ai_settings')  // ❌ OLD
        .update({ active_provider: provider })
        .eq('user_id', user.id);

      if (error) throw error;

      setAiSettings({ ...aiSettings, active_provider: provider });
      toast.success(`Switched to ${provider.toUpperCase()}`);
    } catch (error) {
      console.error('Error switching provider:', error);
      toast.error('Failed to switch provider');
    }
  };
```

**Replace with:**
```typescript
  const switchProvider = async (provider: 'gemini' | 'chatgpt' | 'groq') => {
    // Validate that the provider has an API key
    const providerKey = `${provider}_api_key` as keyof typeof aiSettings;
    if (!aiSettings[providerKey]) {
      toast.error(`Please ask admin to configure ${provider.toUpperCase()} API key in AI Settings first`);
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Update global system settings
      const { error } = await supabase
        .from('system_ai_settings')  // ✅ NEW: Global settings
        .update({ 
          active_provider: provider,
          updated_by: user.id
        })
        .eq('id', '00000000-0000-0000-0000-000000000001');

      if (error) {
        // If user doesn't have permission, show appropriate message
        if (error.code === 'PGRST301' || error.message.includes('permission')) {
          toast.error('Only admins can switch AI providers');
          return;
        }
        throw error;
      }

      setAiSettings({ ...aiSettings, active_provider: provider });
      toast.success(`Switched to ${provider.toUpperCase()} for all users`);
    } catch (error) {
      console.error('Error switching provider:', error);
      toast.error('Failed to switch provider');
    }
  };
```

---

## 🔧 Step 4: Update AI Settings Panel

**File:** `src/components/AISettingsPanel.tsx`

### Change 1: Add Admin Role Check (at the top of component)

**Find this code:**
```typescript
export function AISettingsPanel() {
  const [settings, setSettings] = useState<AISettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showChatGPTKey, setShowChatGPTKey] = useState(false);
  const [showGroqKey, setShowGroqKey] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);
```

**Replace with:**
```typescript
export function AISettingsPanel() {
  const [settings, setSettings] = useState<AISettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showChatGPTKey, setShowChatGPTKey] = useState(false);
  const [showGroqKey, setShowGroqKey] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);  // ✅ ADD

  useEffect(() => {
    checkAdminRole();  // ✅ ADD
    loadSettings();
  }, []);

  // ✅ ADD: Check if user is admin
  const checkAdminRole = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    setUserRole(profile?.role || null);
  };

  // ✅ ADD: Show access denied for non-admins
  if (!loading && userRole && userRole !== 'full_admin' && userRole !== 'limited_admin') {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <div className="mb-4 text-6xl">🔒</div>
        <h2 className="text-2xl font-bold text-red-600 mb-4">
          Access Denied
        </h2>
        <p className="text-gray-600 mb-2">
          Only administrators can access AI Settings.
        </p>
        <p className="text-sm text-gray-500">
          Contact your administrator if you need to configure AI providers.
        </p>
      </div>
    );
  }
```

### Change 2: Update loadSettings Function

**Find this code:**
```typescript
  const loadSettings = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error('Please log in to configure AI settings');
        return;
      }

      const { data, error } = await supabase
        .from('user_ai_settings')  // ❌ OLD
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No settings found, create default
          const newSettings = { ...DEFAULT_SETTINGS, user_id: user.id };
          const { data: created, error: createError } = await supabase
            .from('user_ai_settings')  // ❌ OLD
            .insert(newSettings)
            .select()
            .single();

          if (createError) throw createError;
          setSettings(created);
        } else {
          throw error;
        }
      } else {
        setSettings(data);
      }
    } catch (error) {
      console.error('Error loading AI settings:', error);
      toast.error('Failed to load AI settings');
    } finally {
      setLoading(false);
    }
  };
```

**Replace with:**
```typescript
  const loadSettings = async () => {
    try {
      setLoading(true);
      
      // Fetch global system settings
      const { data, error } = await supabase
        .from('system_ai_settings')  // ✅ NEW: Global settings
        .select('*')
        .eq('id', '00000000-0000-0000-0000-000000000001')
        .single();

      if (error) {
        console.error('Error loading AI settings:', error);
        if (error.code === 'PGRST116') {
          toast.error('AI settings table not found. Please run the database migration first.');
        } else if (error.message.includes('permission')) {
          toast.error('You do not have permission to view AI settings');
        } else {
          toast.error('Failed to load AI settings');
        }
      } else {
        setSettings(data);
      }
    } catch (error) {
      console.error('Error loading AI settings:', error);
      toast.error('Failed to load AI settings');
    } finally {
      setLoading(false);
    }
  };
```

### Change 3: Update handleSave Function

**Find this code:**
```typescript
  const handleSave = async () => {
    if (!settings) return;

    try {
      setSaving(true);
      
      const { error } = await supabase
        .from('user_ai_settings')  // ❌ OLD
        .update({
          active_provider: settings.active_provider,
          gemini_api_key: settings.gemini_api_key,
          gemini_model: settings.gemini_model,
          gemini_rate_delay: settings.gemini_rate_delay,
          chatgpt_api_key: settings.chatgpt_api_key,
          chatgpt_model: settings.chatgpt_model,
          groq_api_key: settings.groq_api_key,
          groq_model: settings.groq_model,
          max_tokens: settings.max_tokens,
          temperature: settings.temperature,
        })
        .eq('user_id', settings.user_id);

      if (error) throw error;

      toast.success('AI settings saved successfully!');
    } catch (error) {
      console.error('Error saving AI settings:', error);
      toast.error('Failed to save AI settings');
    } finally {
      setSaving(false);
    }
  };
```

**Replace with:**
```typescript
  const handleSave = async () => {
    if (!settings) return;

    try {
      setSaving(true);
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Please log in to save settings');
        return;
      }

      // Update global system settings
      const { error } = await supabase
        .from('system_ai_settings')  // ✅ NEW: Global settings
        .update({
          active_provider: settings.active_provider,
          gemini_api_key: settings.gemini_api_key,
          chatgpt_api_key: settings.chatgpt_api_key,
          groq_api_key: settings.groq_api_key,
          updated_by: user.id,  // Track who made changes
          updated_at: new Date().toISOString()
        })
        .eq('id', '00000000-0000-0000-0000-000000000001');

      if (error) {
        if (error.message.includes('permission')) {
          toast.error('Only admins can modify AI settings');
        } else {
          throw error;
        }
        return;
      }

      toast.success('Global AI settings saved! All users will use these API keys.');
    } catch (error) {
      console.error('Error saving AI settings:', error);
      toast.error('Failed to save AI settings');
    } finally {
      setSaving(false);
    }
  };
```

---

## 📝 Testing Checklist

### Before Code Changes:
- [ ] Run `SYSTEM_AI_SETTINGS_SCHEMA.sql` in Supabase SQL Editor
- [ ] Verify table created: `SELECT * FROM system_ai_settings;`
- [ ] Verify RLS policies: `SELECT * FROM pg_policies WHERE tablename = 'system_ai_settings';`

### After Code Changes:

#### As Admin (full_admin or limited_admin):
- [ ] Open profile dropdown → See "AI Settings" menu item
- [ ] Click AI Settings → Opens successfully
- [ ] Enter API keys for all providers
- [ ] Save settings → Success toast appears
- [ ] Open ChatBox → Works without asking for API key
- [ ] Provider switcher dropdown → Can switch between providers
- [ ] All providers work with global keys

#### As Viewer (viewer or task_creator):
- [ ] Open profile dropdown → **DO NOT** see "AI Settings" menu item
- [ ] Try to access `/ai-settings` directly → Shows "Access Denied"
- [ ] Open ChatBox → Works immediately (uses admin's keys)
- [ ] Provider switcher visible but uses admin's global settings
- [ ] Can ask questions and get AI responses

### Database Verification:
```sql
-- Check that settings are global (only 1 row)
SELECT COUNT(*) FROM system_ai_settings;
-- Should return: 1

-- Check who last updated settings
SELECT updated_by, updated_at FROM system_ai_settings;

-- Test as viewer (should return empty)
SELECT * FROM system_ai_settings;
-- When run as viewer: Returns 0 rows (RLS blocks them)

-- Test as admin (should return data)
SELECT * FROM system_ai_settings;
-- When run as admin: Returns 1 row with API keys
```

---

## 🎉 Expected Results

### Admin Experience:
1. Sees "AI Settings" in profile menu
2. Can open and configure all AI providers
3. Saves API keys once
4. All users in the system use these keys
5. Can switch active provider for everyone

### Viewer Experience:
1. No "AI Settings" in menu (clean UI)
2. ChatBox opens immediately
3. No API key configuration needed
4. Can use AI assistant right away
5. Always uses admin's configured provider

### Benefits:
- ✅ Single point of configuration
- ✅ Cost control (one API key)
- ✅ Security (viewers can't see keys)
- ✅ Consistency (same AI quality for all)
- ✅ Simplicity (no user setup needed)

---

## 🚨 Common Issues & Solutions

### Issue: "permission denied for table system_ai_settings"
**Solution:** User is not admin. Check their role:
```sql
SELECT id, email, role FROM user_profiles WHERE email = 'user@example.com';
```

### Issue: ChatBox asks for API key
**Solution:** Global settings not configured yet. Admin needs to:
1. Click profile → AI Settings
2. Enter at least one provider's API key
3. Save settings

### Issue: Viewer can still see AI Settings
**Solution:** Code changes not applied. Verify:
- Index.tsx has `{canManageUsers &&` wrapper
- Refresh browser (Ctrl+Shift+R)

### Issue: Settings not saving
**Solution:** Check RLS policies exist:
```sql
SELECT * FROM pg_policies WHERE tablename = 'system_ai_settings';
-- Should show 3 policies
```

---

## 📦 Files Modified Summary

1. **SYSTEM_AI_SETTINGS_SCHEMA.sql** (✅ Ready to run)
2. **src/pages/Index.tsx** - Hide AI Settings menu from viewers
3. **src/components/ChatBox.tsx** - Use global settings for all users
4. **src/components/AISettingsPanel.tsx** - Admin check + global settings CRUD

**Total Changes:** 4 files, ~100 lines of code changes

**Risk Level:** Low - All changes are backward compatible. Old `user_ai_settings` table preserved as backup.

**Rollback:** Simply revert code changes and drop `system_ai_settings` table if needed.
