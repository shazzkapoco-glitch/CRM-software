import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Settings, Save, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/AuthContext";

interface RolePermission {
  role: string;
  permission_key: string;
  is_enabled: boolean;
}

interface PermissionGroup {
  title: string;
  description: string;
  permissions: {
    key: string;
    label: string;
    description: string;
  }[];
}

const permissionGroups: PermissionGroup[] = [
  {
    title: "Task Viewing",
    description: "Control access to view tasks",
    permissions: [
      { key: "view_tasks", label: "View Tasks", description: "Can view all tasks in the system" },
    ],
  },
  {
    title: "Task Editing",
    description: "Control what task properties can be modified",
    permissions: [
      { key: "edit_task_title", label: "Edit Task Title", description: "Can change the title of tasks" },
      { key: "edit_task_description", label: "Edit Task Description", description: "Can modify task descriptions" },
      { key: "change_status", label: "Change Status", description: "Can update task status (Not Started, In Progress, etc.)" },
      { key: "change_assigned_to", label: "Change Assigned To", description: "Can reassign tasks to different team members" },
      { key: "edit_task_popup", label: "Edit Task in Popup", description: "Can edit task details from the detail popup modal" },
      { key: "edit_status_popup", label: "Edit Status in Popup", description: "Can change task status from the detail popup modal" },
    ],
  },
  {
    title: "Task Management",
    description: "Create and delete tasks",
    permissions: [
      { key: "add_task", label: "Add Task", description: "Can create new tasks" },
      { key: "delete_task", label: "Delete Task", description: "Can delete existing tasks" },
    ],
  },
  {
    title: "Assets & Comments",
    description: "Manage task attachments and comments",
    permissions: [
      { key: "add_assets", label: "Add Assets", description: "Can upload files and attachments to tasks" },
      { key: "delete_assets", label: "Delete Assets", description: "Can remove files and attachments from tasks" },
      { key: "add_comments", label: "Add Comments", description: "Can add comments to tasks" },
    ],
  },
  {
    title: "Administrative",
    description: "System-level permissions",
    permissions: [
      { key: "add_client", label: "Add Client", description: "Can add new clients to the system" },
      { key: "delete_client", label: "Delete Client", description: "Can remove clients from the system" },
      { key: "manage_categories", label: "Manage Categories", description: "Can add/edit/delete task categories" },
      { key: "manage_users", label: "Manage Users", description: "Can approve/reject users and modify their roles" },
      { key: "manage_permissions", label: "Manage Permissions", description: "Can access and modify role permissions (this setting)" },
    ],
  },
];

const roles = [
  { value: "viewer", label: "Viewer", description: "Can view tasks but has limited editing capabilities" },
  { value: "task_creator", label: "Task Creator", description: "Can create and manage tasks" },
  { value: "limited_admin", label: "Limited Admin", description: "Has most admin capabilities except full system control" },
  { value: "full_admin", label: "Full Admin", description: "Has complete control over the system" },
];

export const PermissionsSettings = () => {
  const [open, setOpen] = useState(false);
  const [permissions, setPermissions] = useState<RolePermission[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedRole, setSelectedRole] = useState("viewer");
  const { toast } = useToast();
  const { reloadPermissions } = useAuth();

  useEffect(() => {
    if (open) {
      loadPermissions();
    }
  }, [open]);

  const loadPermissions = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('role_permissions')
        .select('*')
        .order('role', { ascending: true });

      if (error) throw error;
      setPermissions(data || []);
    } catch (error) {
      console.error("Error loading permissions:", error);
      toast({
        title: "Error",
        description: "Failed to load permissions. Make sure the role_permissions table exists.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const togglePermission = (role: string, permissionKey: string) => {
    setPermissions(prev =>
      prev.map(p =>
        p.role === role && p.permission_key === permissionKey
          ? { ...p, is_enabled: !p.is_enabled }
          : p
      )
    );
  };

  const savePermissions = async () => {
    try {
      setSaving(true);

      // Update all permissions
      for (const permission of permissions) {
        const { error } = await supabase
          .from('role_permissions')
          .update({ is_enabled: permission.is_enabled })
          .eq('role', permission.role)
          .eq('permission_key', permission.permission_key);

        if (error) throw error;
      }

      // Reload permissions in AuthContext to apply changes immediately
      await reloadPermissions();

      toast({
        title: "Success",
        description: "Permissions saved successfully. Changes applied immediately!",
      });
    } catch (error) {
      console.error("Error saving permissions:", error);
      toast({
        title: "Error",
        description: "Failed to save permissions",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const resetToDefaults = async () => {
    try {
      setSaving(true);

      // Define default permissions
      const defaults: Record<string, string[]> = {
        viewer: ['view_tasks'],
        task_creator: ['view_tasks', 'change_status', 'change_assigned_to', 'edit_task_title', 'edit_task_description', 'add_task', 'add_assets', 'add_comments'],
        limited_admin: ['view_tasks', 'change_status', 'change_assigned_to', 'edit_task_title', 'edit_task_description', 'add_task', 'delete_task', 'add_assets', 'delete_assets', 'add_comments', 'manage_categories', 'add_client'],
        full_admin: ['view_tasks', 'change_status', 'change_assigned_to', 'edit_task_title', 'edit_task_description', 'add_task', 'delete_task', 'add_assets', 'delete_assets', 'add_comments', 'manage_categories', 'add_client', 'delete_client', 'manage_users', 'manage_permissions'],
      };

      // Update all permissions to defaults
      for (const permission of permissions) {
        const isEnabled = defaults[permission.role]?.includes(permission.permission_key) || false;
        const { error } = await supabase
          .from('role_permissions')
          .update({ is_enabled: isEnabled })
          .eq('role', permission.role)
          .eq('permission_key', permission.permission_key);

        if (error) throw error;
      }

      // Reload permissions in UI
      await loadPermissions();
      
      // Reload permissions in AuthContext to apply changes immediately
      await reloadPermissions();

      toast({
        title: "Success",
        description: "Permissions reset to default values and applied immediately!",
      });
    } catch (error) {
      console.error("Error resetting permissions:", error);
      toast({
        title: "Error",
        description: "Failed to reset permissions",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const getRolePermissions = (role: string) => {
    return permissions.filter(p => p.role === role);
  };

  const isPermissionEnabled = (role: string, permissionKey: string) => {
    const permission = permissions.find(
      p => p.role === role && p.permission_key === permissionKey
    );
    return permission?.is_enabled || false;
  };

  const getEnabledCount = (role: string) => {
    return permissions.filter(p => p.role === role && p.is_enabled).length;
  };

  const getTotalCount = (role: string) => {
    return permissions.filter(p => p.role === role).length;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="w-full justify-start gap-2 h-auto py-2 px-3 font-normal hover:bg-accent"
        >
          <Settings className="w-4 h-4" />
          <span>Permissions Settings</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Role Permissions Settings
          </DialogTitle>
          <DialogDescription>
            Configure granular permissions for each role. Changes apply immediately after saving.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="text-center py-12 text-muted-foreground">Loading permissions...</div>
        ) : (
          <div className="space-y-4">
            <Tabs value={selectedRole} onValueChange={setSelectedRole} className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                {roles.map(role => (
                  <TabsTrigger key={role.value} value={role.value} className="relative">
                    <div className="flex flex-col items-center gap-1">
                      <span>{role.label}</span>
                      <Badge variant="secondary" className="text-xs">
                        {getEnabledCount(role.value)}/{getTotalCount(role.value)}
                      </Badge>
                    </div>
                  </TabsTrigger>
                ))}
              </TabsList>

              {roles.map(role => (
                <TabsContent key={role.value} value={role.value} className="space-y-4 mt-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">{role.label}</CardTitle>
                      <CardDescription>{role.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {permissionGroups.map((group, index) => (
                        <div key={group.title}>
                          <div className="mb-3">
                            <h4 className="text-sm font-semibold text-foreground">{group.title}</h4>
                            <p className="text-xs text-muted-foreground">{group.description}</p>
                          </div>
                          <div className="space-y-3 ml-2">
                            {group.permissions.map(permission => {
                              const hasPermission = permissions.some(
                                p => p.role === role.value && p.permission_key === permission.key
                              );

                              if (!hasPermission) return null;

                              const enabled = isPermissionEnabled(role.value, permission.key);

                              return (
                                <div
                                  key={permission.key}
                                  className="flex items-start justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                                >
                                  <div className="flex-1 space-y-1">
                                    <Label
                                      htmlFor={`${role.value}-${permission.key}`}
                                      className="text-sm font-medium cursor-pointer"
                                    >
                                      {permission.label}
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                      {permission.description}
                                    </p>
                                  </div>
                                  <Switch
                                    id={`${role.value}-${permission.key}`}
                                    checked={enabled}
                                    onCheckedChange={() =>
                                      togglePermission(role.value, permission.key)
                                    }
                                    disabled={saving}
                                  />
                                </div>
                              );
                            })}
                          </div>
                          {index < permissionGroups.length - 1 && (
                            <Separator className="mt-6" />
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </TabsContent>
              ))}
            </Tabs>

            <div className="flex justify-between items-center pt-4 border-t">
              <Button
                variant="outline"
                onClick={resetToDefaults}
                disabled={saving}
                className="gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Reset to Defaults
              </Button>
              <Button
                onClick={savePermissions}
                disabled={saving}
                className="gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
