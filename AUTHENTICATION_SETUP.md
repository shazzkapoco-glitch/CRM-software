# Authentication System Setup Instructions

This guide will help you set up the authentication system for the Napollo CRM Task Management application.

## Overview

The authentication system includes:
- User registration with email verification
- Role-based access control (RBAC) with 4 user roles
- Admin dashboard for user management
- Automatic user assignment to tasks
- Secure credential storage

## User Roles & Permissions

### 1. Viewer (Default)
- View all tasks
- Mark tasks as complete
- Automatically assigned to tasks they complete

### 2. Task Creator
- All Viewer permissions
- Add new tasks
- Automatically assigned to tasks they create

### 3. Limited Admin
- All Task Creator permissions
- Add new clients
- Add new assets
- Manage categories
- Manage assignees

### 4. Full Admin
- All Limited Admin permissions
- Delete clients
- Delete tasks
- Manage user accounts (approve/reject, assign roles)
- Access user management dashboard

## Setup Steps

### Step 1: Set up Supabase Authentication

1. **Run the SQL Schema in Supabase**
   - Open your Supabase project dashboard
   - Go to SQL Editor
   - Copy and paste the contents of `SUPABASE_AUTH_SCHEMA.sql`
   - Click "Run" to execute the schema

2. **Enable Email Confirmation**
   - In Supabase dashboard, go to Authentication → Settings
   - Under "Email Auth" section:
     - Enable "Enable email confirmations"
     - Set "Email confirmation redirect URL" to: `${YOUR_APP_URL}/auth/callback`
   - Save changes

3. **Configure Email Templates (Optional)**
   - Go to Authentication → Email Templates
   - Customize the "Confirm signup" email template
   - Customize the "Magic Link" template if needed

### Step 2: Configure Environment Variables

1. Make sure your `.env` file has the correct Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your-supabase-url
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

### Step 3: Create Initial Admin Account

#### Method 1: Through Supabase Dashboard (Recommended for first admin)
1. Go to Supabase Dashboard → Authentication → Users
2. Click "Invite User"
3. Enter admin email address
4. After user signs up, go to SQL Editor and run:
   ```sql
   UPDATE user_profiles
   SET role = 'full_admin', is_approved = true
   WHERE email = 'admin@example.com';
   ```

#### Method 2: Through Application
1. Visit `/auth` route
2. Click "Sign Up"
3. Fill in admin details and submit
4. Check email for verification link
5. Once verified, manually update the database using SQL Editor (see Method 1, step 4)

### Step 4: Set Up Admin Credentials (Optional - for backward compatibility)

If you want to use the old admin login system alongside the new authentication:

1. Go to Supabase SQL Editor
2. Run:
   ```sql
   INSERT INTO admin_credentials (username, password_hash, role, full_name)
   VALUES
     ('napollocrm', crypt('Napollo#345#@', gen_salt('bf')), 'full_admin', 'Full Admin'),
     ('napollocrm', crypt('Napollo##786##@', gen_salt('bf')), 'limited_admin', 'Limited Admin');
   ```

Note: The current implementation uses the new auth system. The old credentials are no longer used in the code.

## User Workflow

### For New Users:
1. Navigate to `/auth`
2. Click "Sign Up"
3. Enter full name, email, and password
4. Check email for verification link
5. Click verification link
6. Wait for admin approval
7. Once approved, login and access based on assigned role

### For Admins:
1. Login with admin account
2. Click "Manage Users" button in header
3. View all registered users
4. Approve pending users
5. Assign appropriate roles
6. Revoke access if needed

## Security Features

1. **Email Verification**: All users must verify their email before logging in
2. **Admin Approval**: New users are pending by default and require admin approval
3. **Password Hashing**: Passwords are hashed using bcrypt via Supabase Auth
4. **Row Level Security (RLS)**: Database access is controlled at the database level
5. **Role-Based Access**: UI elements are shown/hidden based on user permissions
6. **Activity Logging**: All user actions are logged for audit purposes

## Testing the Setup

1. **Test Sign Up Flow**:
   - Visit `/auth`
   - Create a test account
   - Check email for verification
   - Try to login before approval (should show pending message)

2. **Test Admin Approval**:
   - Login as admin
   - Open User Management
   - Approve the test user
   - Assign a role
   - Logout and login as test user

3. **Test Permissions**:
   - As Viewer: Should only see tasks and mark complete
   - As Task Creator: Should see "Add Task" button
   - As Limited Admin: Should see client/asset management
   - As Full Admin: Should see all management options

## Troubleshooting

### Issue: Email verification not working
- Check Supabase email settings
- Verify SMTP configuration in Supabase
- Check spam/junk folder

### Issue: User can't login after verification
- Check if user is approved in user_profiles table
- Verify RLS policies are enabled
- Check browser console for errors

### Issue: Permissions not working correctly
- Verify role hierarchy in AuthContext
- Check that profile is loaded correctly
- Ensure hasPermission function is being called

### Issue: Auto-assignment not working
- Check that profile.full_name is set
- Verify updateTaskAssignee is being called
- Check browser console for errors

## Database Schema Reference

### Tables Created:
- `user_profiles`: Stores user profile information and roles
- `admin_credentials`: (Optional) Legacy admin credentials
- `activity_log`: Tracks user actions

### Triggers:
- `on_auth_user_created`: Automatically creates user profile on signup

### Functions:
- `handle_new_user()`: Trigger function for profile creation
- `log_activity()`: Logs user actions

### Enum Types:
- `user_role`: Defines available user roles

## Support

For issues or questions, please contact the development team.

---
Created by Shahzaib Ul Hassan for Napollo Digital Marketing & Software Development Company
