import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Users, CheckCircle, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import { UserRole } from "@/contexts/AuthContext";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_approved: boolean;
  created_at: string;
}

export const UserManagement = () => {
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      loadUsers();
    }
  }, [open]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error("Error loading users:", error);
      toast({
        title: "Error",
        description: "Failed to load users",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateUserApproval = async (userId: string, isApproved: boolean) => {
    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ is_approved: isApproved })
        .eq('id', userId);

      if (error) throw error;

      setUsers(users.map(user =>
        user.id === userId ? { ...user, is_approved: isApproved } : user
      ));

      toast({
        title: "Success",
        description: `User ${isApproved ? 'approved' : 'rejected'} successfully`,
      });
    } catch (error) {
      console.error("Error updating user approval:", error);
      toast({
        title: "Error",
        description: "Failed to update user approval",
        variant: "destructive",
      });
    }
  };

  const rejectUserAndRemove = async (userId: string) => {
    try {
      setLoading(true);
      // Delete the user from our user_profiles table
      const { error } = await supabase
        .from('user_profiles')
        .delete()
        .eq('id', userId);

      if (error) throw error;

      // Remove from local state so it disappears from the list immediately
      setUsers(prev => prev.filter(u => u.id !== userId));

      toast({
        title: 'User Rejected',
        description: 'The user was removed from the list and database (user_profiles).',
      });
    } catch (error) {
      console.error('Error rejecting user:', error);
      toast({
        title: 'Error',
        description: 'Failed to reject and remove user',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const updateUserRole = async (userId: string, role: UserRole) => {
    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ role })
        .eq('id', userId);

      if (error) throw error;

      setUsers(users.map(user =>
        user.id === userId ? { ...user, role } : user
      ));

      toast({
        title: "Success",
        description: "User role updated successfully",
      });
    } catch (error) {
      console.error("Error updating user role:", error);
      toast({
        title: "Error",
        description: "Failed to update user role",
        variant: "destructive",
      });
    }
  };

  const getRoleBadgeVariant = (role: UserRole) => {
    switch (role) {
      case 'full_admin': return 'default';
      case 'limited_admin': return 'secondary';
      case 'task_creator': return 'outline';
      default: return 'outline';
    }
  };

  return (
    <>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="w-full justify-start gap-2 h-auto py-2 px-3 font-normal hover:bg-accent"
        >
          <Users className="w-4 h-4" />
          <span>Manage Users</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>User Management</DialogTitle>
          <DialogDescription>
            Approve users and manage their roles and permissions
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading users...</div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No users found</div>
          ) : (
            <>
              {/* Pending Users Section */}
              {users.filter(u => !u.is_approved).length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-orange-600 dark:text-orange-400 flex items-center gap-2">
                    <XCircle className="w-4 h-4" />
                    Pending Approval ({users.filter(u => !u.is_approved).length})
                  </h3>
                  <div className="space-y-3">
                    {users.filter(u => !u.is_approved).map((user) => (
                      <div
                        key={user.id}
                        className="border-2 border-orange-300 dark:border-orange-700 rounded-lg p-4 space-y-3 bg-orange-50/50 dark:bg-orange-950/20"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">{user.full_name}</h4>
                              <Badge variant="destructive" className="gap-1">
                                <XCircle className="w-3 h-3" />
                                Pending
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">{user.email}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Registered: {new Date(user.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 items-center">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">Assign Role:</span>
                            <Select
                              value={user.role}
                              onValueChange={(value) => updateUserRole(user.id, value as UserRole)}
                            >
                              <SelectTrigger className="w-[160px] h-8">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="viewer">Viewer</SelectItem>
                                <SelectItem value="task_creator">Task Creator</SelectItem>
                                <SelectItem value="limited_admin">Limited Admin</SelectItem>
                                <SelectItem value="full_admin">Full Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="flex gap-2 ml-auto">
                            <Button
                              size="sm"
                              onClick={() => updateUserApproval(user.id, true)}
                              className="gap-1 bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="w-4 h-4" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setRejectId(user.id)}
                              className="gap-1"
                            >
                              <XCircle className="w-4 h-4" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Approved Users Section */}
              {users.filter(u => u.is_approved).length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-green-600 dark:text-green-400 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Approved Users ({users.filter(u => u.is_approved).length})
                  </h3>
                  <div className="space-y-3">
                    {users.filter(u => u.is_approved).map((user) => (
                      <div
                        key={user.id}
                        className="border rounded-lg p-4 space-y-3 hover:bg-accent/30 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">{user.full_name}</h4>
                              <Badge variant="default" className="gap-1 bg-green-600">
                                <CheckCircle className="w-3 h-3" />
                                Approved
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">{user.email}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Registered: {new Date(user.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 items-center">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">Role:</span>
                            <Select
                              value={user.role}
                              onValueChange={(value) => updateUserRole(user.id, value as UserRole)}
                            >
                              <SelectTrigger className="w-[160px] h-8">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="viewer">Viewer</SelectItem>
                                <SelectItem value="task_creator">Task Creator</SelectItem>
                                <SelectItem value="limited_admin">Limited Admin</SelectItem>
                                <SelectItem value="full_admin">Full Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => updateUserApproval(user.id, false)}
                            className="ml-auto text-destructive hover:text-destructive"
                          >
                            Revoke Access
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
  </Dialog>

    {/* Confirm Reject Dialog */}
    <AlertDialog open={!!rejectId} onOpenChange={(o) => !o && setRejectId(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reject User?</AlertDialogTitle>
          <AlertDialogDescription>
            This will remove the user from the Manage Users list and delete their profile from the database (user_profiles). This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={loading}
            onClick={async () => {
              if (!rejectId) return;
              await rejectUserAndRemove(rejectId);
              setRejectId(null);
            }}
          >
            Reject & Remove
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
};
