# Admin-Only Global AI Settings - Implementation Guide

## Overview

This guide provides complete instructions for implementing centralized, admin-only AI settings that all users share.

## Changes Required

### 1. Database Migration (COMPLETED ✅)

File: `SYSTEM_AI_SETTINGS_SCHEMA.sql`

**What it does:**
- Creates new `system_ai_settings` table with singleton pattern (only 1 row)
- Migrates existing admin's API keys to global settings
- Sets up RLS policies so only admins can access
- Preserves old `user_ai_settings` table as backup

**To run:**
```sql
-- In Supabase SQL Editor, execute:
-- Paste entire contents of SYSTEM_AI_SETTINGS_SCHEMA.sql
```

### 2. Update ChatBox Component

**File:** `src/components/ChatBox.tsx`

**Changes needed:**

**Line ~40-60** - Change settings loading:
```typescript
// OLD CODE (Remove):
useEffect(() => {
  const fetchAISettings = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('user_ai_settings')  // ❌ OLD: Per-user settings
      .select('*')
      .eq('user_id', user.id)
      .single();

// NEW CODE (Replace with):
useEffect(() => {
  const fetchAISettings = async () => {
    // Fetch global system settings (no user ID needed)
    const { data, error } = await supabase
      .from('system_ai_settings')  // ✅ NEW: Global settings
      .select('*')
      .eq('id', '00000000-0000-0000-0000-000000000001')  // Fixed singleton ID
      .single();
```

**Line ~89-100** - Change provider switcher update:
```typescript
// OLD CODE (Remove):
const { error } = await supabase
  .from('user_ai_settings')  // ❌ OLD
  .update({ active_provider: provider })
  .eq('user_id', user.id);

// NEW CODE (Replace with):
const { error } = await supabase
  .from('system_ai_settings')  // ✅ NEW
  .update({ active_provider: provider })
  .eq('id', '00000000-0000-0000-0000-000000000001');
```

### 3. Update AI Settings Panel Component

**File:** `src/components/AISettingsPanel.tsx`

**Add admin check at top:**
```typescript
export function AISettingsPanel() {
  const [settings, setSettings] = useState<AISettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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
      .eq('user_id', user.id)
      .single();

    setUserRole(profile?.role || null);
  };

  // ✅ ADD: Show error if not admin
  if (loading) return <div>Loading...</div>;
  
  if (userRole !== 'admin' && userRole !== 'super_admin') {
    return (
      <div className="p-8 text-center">
        <h2 className="text-2xl font-bold text-red-600 mb-4">
          🔒 Access Denied
        </h2>
        <p className="text-gray-600">
          Only administrators can access AI Settings.
        </p>
      </div>
    );
  }
```

**Change loadSettings function:**
```typescript
// OLD CODE (Remove):
const loadSettings = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data, error } = await supabase
    .from('user_ai_settings')  // ❌ OLD
    .select('*')
    .eq('user_id', user.id)
    .single();

// NEW CODE (Replace with):
const loadSettings = async () => {
  // Fetch global system settings
  const { data, error } = await supabase
    .from('system_ai_settings')  // ✅ NEW
    .select('*')
    .eq('id', '00000000-0000-0000-0000-000000000001')
    .single();

  if (error) {
    console.error('Error loading AI settings:', error);
    toast.error('Failed to load AI settings');
  } else {
    setSettings(data);
  }
  setLoading(false);
};
```

**Change handleSave function:**
```typescript
// OLD CODE (Remove):
const handleSave = async () => {
  const { error } = await supabase
    .from('user_ai_settings')  // ❌ OLD
    .update({ ...settings })
    .eq('user_id', settings.user_id);

// NEW CODE (Replace with):
const handleSave = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { error } = await supabase
    .from('system_ai_settings')  // ✅ NEW
    .update({
      gemini_api_key: settings.gemini_api_key,
      chatgpt_api_key: settings.chatgpt_api_key,
      groq_api_key: settings.groq_api_key,
      active_provider: settings.active_provider,
      updated_by: user.id,  // Track who made changes
      updated_at: new Date().toISOString()
    })
    .eq('id', '00000000-0000-0000-0000-000000000001');

  if (error) {
    toast.error('Failed to save AI settings');
  } else {
    toast.success('Global AI settings saved! All users will use these keys.');
  }
};
```

### 4. Update Profile Dropdown (Hide AI Settings from non-admins)

**File:** `src/components/ProfileDropdown.tsx`

**Find the AI Settings menu item and add role check:**
```typescript
// ✅ ADD: Check user role state
const [isAdmin, setIsAdmin] = useState(false);

useEffect(() => {
  checkIfAdmin();
}, []);

const checkIfAdmin = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('user_id', user.id)
    .single();

  setIsAdmin(profile?.role === 'admin' || profile?.role === 'super_admin');
};

// In the menu items section, wrap AI Settings:
{isAdmin && (  // ✅ ADD: Only show to admins
  <DropdownMenuItem onClick={() => navigate('/ai-settings')}>
    <Sparkles className="mr-2 h-4 w-4" />
    <span>AI Settings</span>
  </DropdownMenuItem>
)}
```

## Testing Checklist

### Before Running SQL:
- [ ] Backup current database
- [ ] Note down current admin's API keys

### After Running SQL:
- [ ] Verify `system_ai_settings` table exists
- [ ] Check table has exactly 1 row
- [ ] Verify RLS policies created (3 policies)
- [ ] Confirm admin's keys migrated successfully

### After Code Changes:
- [ ] Test as admin: Can see AI Settings in menu
- [ ] Test as admin: Can access AI Settings page
- [ ] Test as admin: Can save settings
- [ ] Test as non-admin: Cannot see AI Settings in menu
- [ ] Test as non-admin: Accessing `/ai-settings` shows "Access Denied"
- [ ] Test ChatBox: Uses global settings for all users
- [ ] Test provider switching: Updates global settings
- [ ] Test multiple users: All see same AI responses (using same keys)

## Benefits

### ✅ What You Get:

1. **Single API Key Setup** - Admin saves keys once, all users benefit
2. **Security** - Only admins can see/modify keys
3. **Cost Control** - One set of keys = easier to track usage
4. **Simplified Management** - No per-user configuration needed
5. **Consistency** - All users get same AI experience

### 🔒 Security Features:

- RLS policies prevent non-admins from reading keys
- Role-based UI access control
- Audit trail (updated_by field tracks who made changes)
- Original user_ai_settings preserved as backup

## Rollback Plan

If something goes wrong:

```sql
-- Restore old system
DROP TABLE IF EXISTS public.system_ai_settings CASCADE;

-- Code will fall back to user_ai_settings automatically
-- (No code changes needed if you keep old queries commented)
```

## File Summary

### Created Files:
1. `SYSTEM_AI_SETTINGS_SCHEMA.sql` - Database migration
2. `ADMIN_ONLY_AI_SETTINGS_GUIDE.md` - This file

### Files to Modify:
1. `src/components/ChatBox.tsx` - Use global settings
2. `src/components/AISettingsPanel.tsx` - Add admin check + use global settings
3. `src/components/ProfileDropdown.tsx` - Hide menu from non-admins

## Implementation Order

1. ✅ Run `SYSTEM_AI_SETTINGS_SCHEMA.sql` in Supabase
2. ⏳ Update `ChatBox.tsx`
3. ⏳ Update `AISettingsPanel.tsx`
4. ⏳ Update `ProfileDropdown.tsx`
5. ⏳ Test with admin user
6. ⏳ Test with non-admin user
7. ⏳ Verify all users share same AI responses

## Common Issues & Solutions

### Issue: "permission denied for table system_ai_settings"
**Solution:** User is not admin. Check `user_profiles.role` column.

### Issue: Settings not saving
**Solution:** Verify RLS policies exist:
```sql
SELECT * FROM pg_policies WHERE tablename = 'system_ai_settings';
-- Should show 3 policies (SELECT, UPDATE, INSERT)
```

### Issue: Non-admin can still see AI Settings
**Solution:** Check ProfileDropdown role check is implemented correctly.

### Issue: ChatBox not working
**Solution:** Verify global settings exist:
```sql
SELECT * FROM system_ai_settings WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;
-- Should return 1 row with API keys
```

## Next Steps

After implementation, consider:
1. Add audit log to track who changes settings
2. Add email notification when AI keys are changed
3. Add usage monitoring per provider
4. Add rate limit dashboard for admins
5. Add ability to temporarily disable providers

---

**Status:** SQL Schema Ready ✅ | Code Updates Pending ⏳

**Need Help?** Check Supabase logs and browser console for error details.
