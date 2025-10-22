# Create Super Admin Account

Follow these steps to create a super admin account in Supabase:

## Method 1: Using Supabase Dashboard (Recommended)

### Step 1: Create the User in Supabase Auth

1. Go to your Supabase Dashboard
2. Navigate to **Authentication** → **Users**
3. Click **"Add User"** button (or "Invite User")
4. Fill in the details:
   - **Email**: `imshazz23@gmail.com`
   - **Password**: `Shahzaib#123`
   - **Auto Confirm User**: ✅ Check this box (to bypass email verification)
5. Click **"Create User"** or **"Send Invitation"**

### Step 2: Set User as Super Admin

1. Go to **SQL Editor** in Supabase
2. Run this SQL command:

```sql
-- Update the user profile to be a full admin and approved
UPDATE user_profiles
SET
  role = 'full_admin',
  is_approved = true
WHERE email = 'imshazz23@gmail.com';
```

3. Click **"Run"**

### Step 3: Verify the Account

1. Go back to **Authentication** → **Users**
2. You should see the user `imshazz23@gmail.com`
3. The user should be confirmed (green checkmark)

## Method 2: If User Profile Wasn't Created Automatically

If the profile wasn't created by the trigger, manually create it:

```sql
-- First, get the user ID
SELECT id, email FROM auth.users WHERE email = 'imshazz23@gmail.com';

-- Then insert the profile manually (replace USER_ID_HERE with the actual ID from above)
INSERT INTO user_profiles (id, email, full_name, role, is_approved)
VALUES (
  'USER_ID_HERE',  -- Replace with actual user ID from the query above
  'imshazz23@gmail.com',
  'Shahzaib',
  'full_admin',
  true
);
```

## Method 3: Create via Application (if email verification is disabled)

1. Go to `http://localhost:8082/auth`
2. Click **"Sign Up"**
3. Fill in:
   - **Full Name**: Shahzaib
   - **Email**: imshazz23@gmail.com
   - **Password**: Shahzaib#123
4. Click **"Sign Up"**
5. Then immediately go to Supabase SQL Editor and run:

```sql
UPDATE user_profiles
SET
  role = 'full_admin',
  is_approved = true
WHERE email = 'imshazz23@gmail.com';
```

## Testing the Account

1. Go to `http://localhost:8082/auth`
2. Login with:
   - **Email**: imshazz23@gmail.com
   - **Password**: Shahzaib#123
3. You should be redirected to the main page
4. You should see:
   - "Manage Users" button (full admin feature)
   - "Delete Client" button
   - All other admin features

## Troubleshooting

### Issue: "Account Pending Approval" message
**Solution**: Run this SQL:
```sql
UPDATE user_profiles SET is_approved = true WHERE email = 'imshazz23@gmail.com';
```

### Issue: No profile found
**Solution**: Check if profile exists:
```sql
SELECT * FROM user_profiles WHERE email = 'imshazz23@gmail.com';
```

If no results, manually create the profile using Method 2.

### Issue: User not found in auth.users
**Solution**: The user wasn't created. Go back to Step 1 and create the user in Authentication → Users.

## Quick SQL Script (All-in-One)

If you want to do everything at once, run this in SQL Editor:

```sql
-- This will work if the user already exists in auth.users
-- If not, create the user first via the dashboard

DO $$
DECLARE
  user_id UUID;
BEGIN
  -- Get the user ID
  SELECT id INTO user_id FROM auth.users WHERE email = 'imshazz23@gmail.com';

  IF user_id IS NULL THEN
    RAISE NOTICE 'User not found in auth.users. Please create the user first via Authentication > Users.';
  ELSE
    -- Check if profile exists
    IF EXISTS (SELECT 1 FROM user_profiles WHERE id = user_id) THEN
      -- Update existing profile
      UPDATE user_profiles
      SET
        role = 'full_admin',
        is_approved = true,
        full_name = 'Shahzaib'
      WHERE id = user_id;
      RAISE NOTICE 'Profile updated successfully!';
    ELSE
      -- Create new profile
      INSERT INTO user_profiles (id, email, full_name, role, is_approved)
      VALUES (user_id, 'imshazz23@gmail.com', 'Shahzaib', 'full_admin', true);
      RAISE NOTICE 'Profile created successfully!';
    END IF;
  END IF;
END $$;
```

---

**Note**: Make sure you've already run the `SUPABASE_AUTH_SCHEMA.sql` file before creating this user!
