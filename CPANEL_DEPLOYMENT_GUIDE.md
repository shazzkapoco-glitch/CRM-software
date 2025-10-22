# cPanel Deployment Guide

## ✅ Build Complete!

Your production build is ready in the `dist` folder.

## 📦 What to Upload

Upload the **entire `dist` folder contents** to your cPanel:
- `index.html`
- `assets/` folder (contains all CSS, JS, and images)
- `roadmap-tasks.json` (if it exists in the dist folder)

## 🚀 Deployment Steps

### Step 1: Prepare Your Files

1. **Locate the `dist` folder** in your project directory
2. **Copy all contents** from the `dist` folder (NOT the folder itself, just its contents)

### Step 2: Upload to cPanel

#### Option A: File Manager (Recommended)
1. Login to **cPanel**
2. Go to **File Manager**
3. Navigate to `public_html` (or your domain's root folder)
4. **Delete old files** if updating (keep `.htaccess` if it exists)
5. **Upload** all files from the `dist` folder
6. Click **Upload** button and select all files from dist folder
7. Wait for upload to complete

#### Option B: FTP
1. Use an FTP client (FileZilla, etc.)
2. Connect to your hosting
3. Navigate to `public_html`
4. Upload all files from `dist` folder

### Step 3: Configure Environment Variables

**IMPORTANT:** You need to update your Supabase URLs for production!

1. In cPanel File Manager, open `assets/index-*.js` (the large JS file)
2. Or better: Before building, update your `.env` file:

Create `.env.production` file in project root:
```env
VITE_SUPABASE_URL=your-production-supabase-url
VITE_SUPABASE_ANON_KEY=your-production-supabase-anon-key
```

Then rebuild:
```bash
npm run build
```

### Step 4: Update Supabase Redirect URLs

1. Go to **Supabase Dashboard**
2. Navigate to **Authentication → URL Configuration**
3. Add your production URLs:
   - **Site URL**: `https://yourdomain.com`
   - **Redirect URLs**: Add these:
     - `https://yourdomain.com`
     - `https://yourdomain.com/*`
     - `https://yourdomain.com/auth/callback`
     - `https://yourdomain.com/auth/reset-password`

### Step 5: Create .htaccess (Important for React Router)

Create a `.htaccess` file in `public_html` with this content:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteCond %{REQUEST_FILENAME} !-l
  RewriteRule . /index.html [L]
</IfModule>

# Compression
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript application/json
</IfModule>

# Browser Caching
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/jpg "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/gif "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType image/webp "access plus 1 year"
  ExpiresByType text/css "access plus 1 month"
  ExpiresByType application/javascript "access plus 1 month"
  ExpiresByType text/javascript "access plus 1 month"
</IfModule>
```

### Step 6: Test Your Deployment

1. Visit `https://yourdomain.com`
2. Try logging in with: `imshazz23@gmail.com` / `Shahzaib#123`
3. Test all features:
   - Login/Logout
   - Creating tasks
   - Managing clients
   - User management (as admin)

## 📁 Folder Structure on cPanel

```
public_html/
├── index.html
├── .htaccess (create this manually)
├── roadmap-tasks.json
└── assets/
    ├── index-C2AZeyGq.js (1.4 MB - main app)
    ├── index-Dc_vju6T.css (84 KB - styles)
    ├── napollo-logo-nGcdZ1Qs.webp (88 KB - logo)
    └── other assets...
```

## 🔒 Security Checklist

- [ ] Run `FIX_INFINITE_RECURSION.sql` in Supabase
- [ ] Verify your admin account works (`imshazz23@gmail.com`)
- [ ] Update Supabase redirect URLs to production domain
- [ ] Enable HTTPS (SSL) on your domain
- [ ] Test email verification (if enabled)
- [ ] Test password reset functionality
- [ ] Verify RLS policies are working

## 🐛 Troubleshooting

### Issue: Blank page after deployment
**Solution**: Check browser console (F12) for errors. Usually missing `.htaccess` file.

### Issue: 404 on page refresh
**Solution**: Add the `.htaccess` file with rewrite rules (see Step 5)

### Issue: Can't login
**Solution**:
1. Check Supabase redirect URLs include your production domain
2. Verify RLS policies are correct (run `FIX_INFINITE_RECURSION.sql`)
3. Check browser console for errors

### Issue: "Profile Not Found"
**Solution**: Run the fix scripts in Supabase:
1. `COMPLETE_FIX.sql`
2. `FIX_INFINITE_RECURSION.sql`

### Issue: Assets not loading
**Solution**:
1. Check all files from `dist/assets/` folder are uploaded
2. Verify file permissions (should be 644)

## 📊 File Sizes

- Total size: ~2 MB
- Main JS: 1.4 MB (consider code splitting if needed)
- CSS: 84 KB
- Logo: 88 KB

## 🔄 Updating After Changes

When you make changes:

1. Run `npm run build` locally
2. Delete old files from cPanel (except `.htaccess`)
3. Upload new files from `dist` folder
4. Clear browser cache or use Ctrl+F5

## 📞 Support

If you encounter issues:
1. Check browser console (F12)
2. Check Supabase logs
3. Verify all SQL scripts were run
4. Ensure production URLs are updated

---

**Built with:** React + Vite + Supabase + TailwindCSS + shadcn/ui

**Created by:** Shahzaib Ul Hassan for Napollo Digital Marketing & Software Development Company
