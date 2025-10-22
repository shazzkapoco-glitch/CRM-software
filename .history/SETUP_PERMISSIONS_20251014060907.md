# Permissions System Setup Instructions

## Quick Start

### Step 1: Run Database Schema
1. Open your Supabase project dashboard
2. Navigate to the SQL Editor
3. Copy and paste the entire contents of `ROLE_PERMISSIONS_SCHEMA.sql`
4. Click "Run" to execute

### Step 2: Verify Installation
Run this query to confirm the table was created:
```sql
SELECT role, permission_key, is_enabled 
FROM role_permissions 
ORDER BY role, permission_key;
```

You should see approximately 50-60 rows representing all permissions for all roles.

### Step 3: Access the Settings
1. Log in to your CRM as a Full Admin
2. Look for the **"Permissions Settings"** button in the header (next to "Manage Users")
3. Click to open and start configuring!

## What You Get

### Features
✅ Granular permission control for each role  
✅ Real-time permission updates  
✅ User-friendly settings interface  
✅ Default configurations for all roles  
✅ Reset to defaults option  
✅ Secure (Full Admin only access)  

### Configurable Permissions
- View Tasks
- Change Status
- Change Assigned To
- Edit Task Title
- Edit Task Description
- Add Task
- Delete Task
- Add Assets
- Delete Assets
- Add Comments
- Add Client
- Delete Client
- Manage Categories
- Manage Users
- Manage Permissions

## Roles Overview

### Viewer (Default: View Only)
Perfect for clients or stakeholders who just need to see task progress.

### Task Creator (Default: Create & Edit Tasks)
Ideal for team members who manage their own work.

### Limited Admin (Default: Most Admin Features)
Great for team leads who need to manage projects but not system settings.

### Full Admin (Default: Everything)
Complete system control. Cannot be restricted.

## Need Help?

See `PERMISSIONS_GUIDE.md` for:
- Detailed permission descriptions
- Common use case examples
- Troubleshooting guide
- Technical implementation details

## Testing Your Setup

After installation, test with these steps:

1. **Test as Full Admin**: Ensure you can open Permissions Settings
2. **Modify a Permission**: Toggle a permission for "Viewer" role
3. **Save Changes**: Click "Save Changes"
4. **Verify**: Log in as a Viewer and confirm the change took effect

## Support

Created by: Shahzaib Ul Hassan  
For: Napollo Digital Marketing & Software Development Company  
