# Role-Based Permissions System Guide

## Overview
The CRM now includes a comprehensive role-based permissions system that allows full admins to configure granular access controls for each user role.

## Installation Steps

### 1. Database Setup
First, run the SQL schema to create the permissions table:

```sql
-- Run this in your Supabase SQL editor
-- File: ROLE_PERMISSIONS_SCHEMA.sql
```

This will:
- Create the `role_permissions` table
- Set up Row Level Security (RLS) policies
- Insert default permissions for all roles

### 2. Verify Installation
Check that the table was created successfully:

```sql
SELECT * FROM role_permissions ORDER BY role, permission_key;
```

## User Roles

### 1. **Viewer**
- **Default Permissions**: View tasks only
- **Typical Use**: External stakeholders, clients who need read-only access

### 2. **Task Creator**
- **Default Permissions**: View, create, and edit tasks
- **Typical Use**: Team members who manage their own tasks

### 3. **Limited Admin**
- **Default Permissions**: All task operations + manage categories and clients
- **Typical Use**: Team leads, project managers

### 4. **Full Admin**
- **Default Permissions**: Complete system access
- **Typical Use**: System administrators, business owners
- **Note**: Full admins ALWAYS have all permissions regardless of settings

## Available Permissions

### Task Viewing
- `view_tasks` - Can view all tasks in the system

### Task Editing
- `edit_task_title` - Can change the title of tasks
- `edit_task_description` - Can modify task descriptions
- `change_status` - Can update task status (Not Started, In Progress, etc.)
- `change_assigned_to` - Can reassign tasks to different team members

### Task Management
- `add_task` - Can create new tasks
- `delete_task` - Can delete existing tasks

### Assets & Comments
- `add_assets` - Can upload files and attachments to tasks
- `delete_assets` - Can remove files and attachments from tasks
- `add_comments` - Can add comments to tasks

### Administrative
- `add_client` - Can add new clients to the system
- `delete_client` - Can remove clients from the system
- `manage_categories` - Can add/edit/delete task categories
- `manage_users` - Can approve/reject users and modify their roles
- `manage_permissions` - Can access and modify role permissions

## Using the Permissions Settings

### Accessing Settings
1. Log in as a **Full Admin**
2. Look for the **"Permissions Settings"** button in the header (next to "Manage Users")
3. Click to open the settings dialog

### Configuring Permissions
1. Select a role from the tabs (Viewer, Task Creator, Limited Admin, Full Admin)
2. Toggle permissions on/off using the switches
3. Click **"Save Changes"** to apply
4. Changes take effect immediately for all users with that role

### Resetting to Defaults
- Click **"Reset to Defaults"** button at the bottom
- This restores the original permission configuration for all roles
- Useful if you want to start fresh

## Default Permission Matrix

| Permission | Viewer | Task Creator | Limited Admin | Full Admin |
|-----------|--------|--------------|---------------|------------|
| View Tasks | ✅ | ✅ | ✅ | ✅ |
| Change Status | ❌ | ✅ | ✅ | ✅ |
| Change Assigned To | ❌ | ✅ | ✅ | ✅ |
| Edit Task Title | ❌ | ✅ | ✅ | ✅ |
| Edit Task Description | ❌ | ✅ | ✅ | ✅ |
| Add Task | ❌ | ✅ | ✅ | ✅ |
| Delete Task | ❌ | ❌ | ✅ | ✅ |
| Add Assets | ❌ | ✅ | ✅ | ✅ |
| Delete Assets | ❌ | ❌ | ✅ | ✅ |
| Add Comments | ❌ | ✅ | ✅ | ✅ |
| Add Client | ❌ | ❌ | ✅ | ✅ |
| Delete Client | ❌ | ❌ | ❌ | ✅ |
| Manage Categories | ❌ | ❌ | ✅ | ✅ |
| Manage Users | ❌ | ❌ | ❌ | ✅ |
| Manage Permissions | ❌ | ❌ | ❌ | ✅ |

## Common Use Cases

### Example 1: Allow Viewers to Change Status
**Scenario**: You want viewers to mark tasks as complete

1. Open Permissions Settings
2. Select the "Viewer" tab
3. Enable "Change Status" permission
4. Save changes

### Example 2: Restrict Task Creators from Deleting Tasks
**Scenario**: Task creators should only be able to add, not delete

1. Open Permissions Settings
2. Select the "Task Creator" tab
3. Disable "Delete Task" permission (if enabled)
4. Save changes

### Example 3: Give Limited Admins Full Task Control
**Scenario**: Limited admins should manage everything except users

1. Open Permissions Settings
2. Select the "Limited Admin" tab
3. Enable all task-related permissions
4. Keep "Manage Users" disabled
5. Save changes

## Technical Implementation

### Frontend Permission Check
The system provides two functions:

```typescript
// Role-based check (legacy, still supported)
hasPermission('task_creator') // Returns true if user's role >= task_creator

// Granular permission check (new)
hasSpecificPermission('add_task') // Returns true if user has this specific permission
```

### Database Structure
```sql
CREATE TABLE role_permissions (
  id UUID PRIMARY KEY,
  role TEXT NOT NULL,           -- 'viewer', 'task_creator', 'limited_admin', 'full_admin'
  permission_key TEXT NOT NULL,  -- 'add_task', 'edit_task_title', etc.
  is_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  UNIQUE(role, permission_key)
);
```

### Security
- Only Full Admins can access the permissions settings
- Row Level Security (RLS) policies enforce this at the database level
- Full Admins always have all permissions (cannot be restricted)
- Changes apply immediately without requiring users to re-login

## Troubleshooting

### Permissions Settings Button Not Visible
- Ensure you're logged in as a Full Admin
- Check your user profile in the database: `role = 'full_admin'` and `is_approved = true`

### Changes Not Taking Effect
- Refresh the page
- Check browser console for errors
- Verify the `role_permissions` table exists in your database

### Cannot Access Settings
- Ensure the SQL schema was run successfully
- Check RLS policies are enabled
- Verify you have Full Admin privileges

### Permissions Not Loading
- Check Supabase connection
- Verify the table has data: `SELECT COUNT(*) FROM role_permissions;` should return > 0
- Look for errors in browser console

## Best Practices

1. **Start with Defaults**: Use the default permission set and adjust as needed
2. **Test Changes**: After modifying permissions, test with a user of that role
3. **Document Custom Permissions**: Keep track of changes you make from defaults
4. **Regular Audits**: Periodically review permissions to ensure they match your needs
5. **Principle of Least Privilege**: Only grant permissions that users actually need

## Support

For issues or questions:
- Check the browser console for errors
- Review the Supabase logs
- Contact: Shahzaib Ul Hassan (Developer)
- Company: Napollo Digital Marketing & Software Development

## Version History

- **v1.0** (Current) - Initial granular permissions system
  - 15 configurable permissions
  - 4 user roles
  - Real-time permission updates
  - Settings UI for Full Admins
