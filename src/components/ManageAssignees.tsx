import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";

interface ManageAssigneesProps {
  isAdmin?: boolean;
}

export const ManageAssignees = ({ isAdmin = false }: ManageAssigneesProps) => {
  const [open, setOpen] = useState(false);
  const [assignees, setAssignees] = useState<string[]>([]);
  const [newAssignee, setNewAssignee] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    loadAssignees();
  }, []);

  const loadAssignees = async () => {
    try {
      const { data, error } = await supabase
        .from('assignees')
        .select('*')
        .order('name');

      if (error) throw error;

      setAssignees(data?.map(a => a.name) || []);
    } catch (error) {
      console.error("Error loading assignees:", error);
    }
  };

  const handleAddAssignee = async () => {
    if (!newAssignee.trim()) {
      toast({
        title: "Error",
        description: "Please enter a name",
        variant: "destructive",
      });
      return;
    }

    if (assignees.includes(newAssignee.trim())) {
      toast({
        title: "Error",
        description: "This person already exists",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('assignees')
        .insert({ name: newAssignee.trim() });

      if (error) throw error;

      setAssignees([...assignees, newAssignee.trim()]);
      setNewAssignee("");
      toast({
        title: "Success",
        description: "Person added successfully",
      });
    } catch (error) {
      console.error("Error adding assignee:", error);
      toast({
        title: "Error",
        description: "Failed to add person",
        variant: "destructive",
      });
    }
  };

  const handleDeleteAssignee = async (assignee: string) => {
    try {
      const { error } = await supabase
        .from('assignees')
        .delete()
        .eq('name', assignee);

      if (error) throw error;

      setAssignees(assignees.filter(a => a !== assignee));
      toast({
        title: "Success",
        description: "Person removed successfully",
      });
    } catch (error) {
      console.error("Error deleting assignee:", error);
      toast({
        title: "Error",
        description: "Failed to remove person",
        variant: "destructive",
      });
    }
  };

  if (!isAdmin) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="w-full justify-start gap-2 h-auto py-2 px-3 font-normal hover:bg-accent"
        >
          <Users className="w-4 h-4" />
          <span>Manage People</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Manage Assigned People</DialogTitle>
          <DialogDescription>
            Add or remove people who can be assigned to tasks
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="newAssignee">Add New Person</Label>
            <div className="flex gap-2">
              <Input
                id="newAssignee"
                placeholder="Enter person's name"
                value={newAssignee}
                onChange={(e) => setNewAssignee(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleAddAssignee();
                  }
                }}
              />
              <Button onClick={handleAddAssignee} className="gap-2">
                <Plus className="w-4 h-4" />
                Add
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Current People ({assignees.length})</Label>
            <div className="border rounded-lg max-h-[300px] overflow-y-auto">
              {assignees.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground text-sm">
                  No people added yet
                </div>
              ) : (
                <div className="divide-y">
                  {assignees.map((assignee) => (
                    <div
                      key={assignee}
                      className="flex items-center justify-between p-3 hover:bg-accent/50 transition-colors"
                    >
                      <span className="font-medium">{assignee}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteAssignee(assignee)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
