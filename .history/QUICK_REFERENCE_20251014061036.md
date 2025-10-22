# 🎯 Permissions System - Quick Reference Card

## 🚀 Quick Setup (3 Steps)

### Step 1: Database
```bash
1. Open Supabase Dashboard → SQL Editor
2. Copy contents of ROLE_PERMISSIONS_SCHEMA.sql
3. Click RUN
```

### Step 2: Verify
```sql
SELECT COUNT(*) FROM role_permissions;
-- Should return ~50-60 rows
```

### Step 3: Access
```
Log in as Full Admin → Click "Permissions Settings" button → Start configuring!
```

---

## 🔑 Quick Permission Reference

### 📋 Task Operations
| Permission | What It Does |
|-----------|--------------|
| `view_tasks` | View all tasks |
| `add_task` | Create new tasks |
| `delete_task` | Remove tasks |
| `change_status` | Update task status |
| `change_assigned_to` | Reassign tasks |
| `edit_task_title` | Modify task names |
| `edit_task_description` | Update descriptions |

### 📎 Assets & Comments
| Permission | What It Does |
|-----------|--------------|
| `add_assets` | Upload files |
| `delete_assets` | Remove files |
| `add_comments` | Add task comments |

### 👔 Administrative
| Permission | What It Does |
|-----------|--------------|
| `add_client` | Create clients |
| `delete_client` | Remove clients |
| `manage_categories` | Manage task categories |
| `manage_users` | User approval & roles |
| `manage_permissions` | Access this settings page |

---

## 👥 Role Defaults At-A-Glance

### 👁️ VIEWER
**Purpose**: Read-only access  
**Can**: View tasks  
**Cannot**: Edit, create, or delete anything  
**Use for**: Clients, stakeholders

### ✏️ TASK CREATOR
**Purpose**: Create and manage own tasks  
**Can**: Add tasks, edit, change status, assign, add assets  
**Cannot**: Delete tasks, manage clients  
**Use for**: Team members

### 🎯 LIMITED ADMIN
**Purpose**: Project management  
**Can**: Everything Task Creator can + Delete tasks, manage clients/categories  
**Cannot**: Manage users, access permissions  
**Use for**: Team leads, managers

### 👑 FULL ADMIN
**Purpose**: System administrator  
**Can**: EVERYTHING (cannot be restricted)  
**Use for**: Business owners, sys admins

---

## 💡 Common Scenarios

### Scenario: Allow viewers to mark tasks complete
```
Settings → Viewer tab → Enable "Change Status" → Save
```

### Scenario: Prevent task creators from deleting
```
Settings → Task Creator tab → Disable "Delete Task" → Save
```

### Scenario: Let limited admins approve users
```
Settings → Limited Admin tab → Enable "Manage Users" → Save
```

---

## 🔍 Usage in Code

```typescript
// Import the hook
import { useAuth } from '@/contexts/AuthContext';

// Use in component
const { hasSpecificPermission } = useAuth();

// Check permission
const canAddTask = hasSpecificPermission('add_task');

// Conditional render
{canAddTask && <AddTaskButton />}
```

---

## ⚠️ Important Notes

- ✅ Full Admins ALWAYS have all permissions
- ✅ Changes apply immediately (no logout required)
- ✅ Only Full Admins can access settings
- ✅ Database RLS enforces security
- ✅ Permissions are cached for performance

---

## 📚 Need More Help?

| Document | What's Inside |
|----------|---------------|
| `SETUP_PERMISSIONS.md` | Installation guide |
| `PERMISSIONS_GUIDE.md` | Complete user manual |
| `PERMISSIONS_SUMMARY.md` | Technical details |
| `ROLE_PERMISSIONS_SCHEMA.sql` | Database setup |

---

## 🆘 Quick Troubleshooting

**Button not showing?**
→ Ensure you're logged in as Full Admin with `is_approved = true`

**Can't save changes?**
→ Check browser console, verify Supabase connection

**Permissions not working?**
→ Refresh page or verify database schema was run

**Database error?**
→ Re-run `ROLE_PERMISSIONS_SCHEMA.sql`

---

**Created by**: Shahzaib Ul Hassan  
**For**: Napollo Digital Marketing & Software Development  
**Version**: 1.0
