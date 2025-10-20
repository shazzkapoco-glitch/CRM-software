import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MessageSquare, Save } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

interface ChatBoxPermission {
  role: string;
  can_use_chatbox: boolean;
}

const roles = [
  { value: "viewer", label: "Viewer", emoji: "👁️", description: "Can view tasks" },
  { value: "task_creator", label: "Task Creator", emoji: "✏️", description: "Can create and edit tasks" },
  { value: "limited_admin", label: "Limited Admin", emoji: "🔧", description: "Has admin capabilities" },
  { value: "full_admin", label: "Full Admin", emoji: "👑", description: "Complete system control" },
];

export const ChatBoxPermissions = () => {
  const [open, setOpen] = useState(false);
  const [permissions, setPermissions] = useState<ChatBoxPermission[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      loadPermissions();
    }
  }, [open]);

  const loadPermissions = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('chatbox_permissions')
        .select('*')
        .order('role');

      if (error) throw error;

      if (data) {
        setPermissions(data);
      }
    } catch (error) {
      console.error("Error loading ChatBox permissions:", error);
      toast.error("Failed to load ChatBox permissions");
    } finally {
      setLoading(false);
    }
  };

  const togglePermission = (role: string) => {
    setPermissions(prev => 
      prev.map(p => 
        p.role === role 
          ? { ...p, can_use_chatbox: !p.can_use_chatbox }
          : p
      )
    );
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      // Update each role's permission
      for (const permission of permissions) {
        const { error } = await supabase
          .from('chatbox_permissions')
          .update({ can_use_chatbox: permission.can_use_chatbox })
          .eq('role', permission.role);

        if (error) throw error;
      }

      toast.success("ChatBox permissions updated successfully!");
      setOpen(false);
    } catch (error) {
      console.error("Error saving ChatBox permissions:", error);
      toast.error("Failed to save ChatBox permissions");
    } finally {
      setSaving(false);
    }
  };

  const getPermission = (role: string) => {
    return permissions.find(p => p.role === role);
  };

  const enabledCount = permissions.filter(p => p.can_use_chatbox).length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="gap-2 h-auto py-2 px-3 font-normal justify-start w-full"
        >
          <MessageSquare className="w-4 h-4" />
          <div className="flex-1 text-left">
            <div className="text-sm font-medium">ChatBox Permissions</div>
            <div className="text-xs text-muted-foreground">
              Control who can see AI ChatBox
            </div>
          </div>
          <Badge variant="secondary" className="ml-auto">
            {enabledCount}/{roles.length}
          </Badge>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            ChatBox Permissions
          </DialogTitle>
          <DialogDescription>
            Control which user roles can see and use the AI ChatBox assistant. Disabled roles won't see the ChatBox icon.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="text-center py-12 text-muted-foreground">Loading...</div>
        ) : (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Role Access Control</CardTitle>
                <CardDescription>
                  Toggle ChatBox visibility for each role. Changes take effect immediately after users refresh.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {roles.map(role => {
                  const permission = getPermission(role.value);
                  const enabled = permission?.can_use_chatbox ?? true;

                  return (
                    <div
                      key={role.value}
                      className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-2xl">{role.emoji}</div>
                        <div className="space-y-0.5">
                          <Label
                            htmlFor={`chatbox-${role.value}`}
                            className="text-sm font-medium cursor-pointer"
                          >
                            {role.label}
                          </Label>
                          <p className="text-xs text-muted-foreground">
                            {role.description}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant={enabled ? "default" : "secondary"} className="min-w-[70px] justify-center">
                          {enabled ? "✅ Enabled" : "❌ Disabled"}
                        </Badge>
                        <Switch
                          id={`chatbox-${role.value}`}
                          checked={enabled}
                          onCheckedChange={() => togglePermission(role.value)}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Info Card */}
            <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
              <CardContent className="pt-4">
                <div className="flex gap-2 text-sm text-blue-900 dark:text-blue-100">
                  <span className="text-lg">💡</span>
                  <div className="space-y-1">
                    <p className="font-medium">How it works:</p>
                    <ul className="text-xs space-y-1 list-disc list-inside text-blue-800 dark:text-blue-200">
                      <li>Disabled roles won't see the ChatBox icon at all</li>
                      <li>They can still use all other CRM features normally</li>
                      <li>AI Settings menu is always admin-only (secure)</li>
                      <li>Users may need to refresh browser to see changes</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Save Button */}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <>
                    <Save className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
