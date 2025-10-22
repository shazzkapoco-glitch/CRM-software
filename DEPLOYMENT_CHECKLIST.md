# 🚀 Deployment Checklist

## ✅ Pre-Deployment (Complete these BEFORE uploading)

- [ ] Run `FIX_INFINITE_RECURSION.sql` in Supabase SQL Editor
- [ ] Verify your profile exists (run `COMPLETE_FIX.sql`)
- [ ] Test login on localhost (should work without "Profile Not Found" error)
- [ ] Build is complete (`npm run build` - already done ✓)

## 📦 Files Ready in `dist` Folder

Your production files are ready:
- ✅ `index.html` (1.45 KB)
- ✅ `.htaccess` (for React Router)
- ✅ `roadmap-tasks.json` (92 tasks)
- ✅ `assets/` folder containing:
  - `index-C2AZeyGq.js` (1.4 MB - main app)
  - `index-Dc_vju6T.css` (84 KB - styles)
  - `napollo-logo-nGcdZ1Qs.webp` (88 KB)
  - Other asset files

**Total size: ~2 MB**

## 🌐 Upload to cPanel

### Method 1: File Manager (Recommended)
1. [ ] Login to cPanel
2. [ ] Go to **File Manager**
3. [ ] Navigate to `public_html` (or your domain folder)
4. [ ] **Select ALL files in the `dist` folder** (not the folder itself)
5. [ ] **Drag and drop** or click **Upload**
6. [ ] Wait for upload to complete
7. [ ] Verify all files are there (check assets folder)

### Method 2: Compress & Upload (Faster)
1. [ ] Compress the `dist` folder contents to `deployment.zip`
2. [ ] Upload `deployment.zip` to cPanel File Manager
3. [ ] Right-click → Extract
4. [ ] Delete `deployment.zip` after extraction

## 🔧 Configure Supabase for Production

1. [ ] Go to Supabase Dashboard
2. [ ] Navigate to **Authentication → URL Configuration**
3. [ ] Update **Site URL**: `https://yourdomain.com`
4. [ ] Add **Redirect URLs**:
   - `https://yourdomain.com`
   - `https://yourdomain.com/*`
   - `https://yourdomain.com/auth/callback`
   - `https://yourdomain.com/auth/reset-password`
5. [ ] Save changes

## 🔒 Final Supabase SQL Checks

Run these in order in Supabase SQL Editor:

### 1. Fix RLS Policies (CRITICAL!)
```sql
-- Copy from FIX_INFINITE_RECURSION.sql
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON user_profiles;

CREATE POLICY "enable_select_own_profile" ON user_profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "enable_update_own_profile" ON user_profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "enable_insert_profile" ON user_profiles FOR INSERT WITH CHECK (auth.uid() = id);
```

### 2. Verify Your Admin Account
```sql
SELECT id, email, full_name, role, is_approved
FROM user_profiles
WHERE email = 'imshazz23@gmail.com';
```

Should show:
- role: `full_admin`
- is_approved: `true`

## 🧪 Test Deployment

1. [ ] Visit `https://yourdomain.com`
2. [ ] Page loads correctly (no blank screen)
3. [ ] Click "Sign Up" and "Login" buttons (they work)
4. [ ] Login with: `imshazz23@gmail.com` / `Shahzaib#123`
5. [ ] Verify you see the dashboard (not "Profile Not Found")
6. [ ] Test creating a task
7. [ ] Test creating a client
8. [ ] Test "Manage Users" button (full admin feature)
9. [ ] Refresh page - still works (tests .htaccess)
10. [ ] Open browser console (F12) - no red errors

## ⚠️ Common Issues & Fixes

### Issue: Blank page
**Fix**: Check if `.htaccess` file is uploaded and browser console for errors

### Issue: "Profile Not Found"
**Fix**: Run `FIX_INFINITE_RECURSION.sql` in Supabase

### Issue: Can't login
**Fix**: Verify Supabase redirect URLs include production domain

### Issue: 404 on refresh
**Fix**: Upload `.htaccess` file to root folder

### Issue: Assets not loading
**Fix**: Verify `assets/` folder is uploaded with all files

## 📱 Test on Different Devices

- [ ] Desktop browser (Chrome/Firefox/Edge)
- [ ] Mobile browser
- [ ] Tablet
- [ ] Different screen sizes

## 🎉 Post-Deployment

- [ ] Clear browser cache (Ctrl+F5)
- [ ] Test all major features
- [ ] Enable HTTPS/SSL if not already
- [ ] Update any documentation with production URL
- [ ] Create backup of `dist` folder
- [ ] Celebrate! 🎊

## 📞 Support Commands

If you need to debug issues:

**Check if logged in:**
```javascript
// In browser console
localStorage.getItem('supabase.auth.token')
```

**View current user:**
```javascript
// In browser console
await supabase.auth.getUser()
```

---

**Your production URL will be:** `https://yourdomain.com`
**Admin Login:** `imshazz23@gmail.com` / `Shahzaib#123`
