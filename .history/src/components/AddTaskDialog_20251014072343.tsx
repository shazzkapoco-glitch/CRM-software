import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, X } from "lucide-react";
import { Task } from "@/data/clients";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { notifyTeamsTaskCreated } from "@/lib/teams-notification";
import { supabase } from "@/lib/supabase";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";

interface AddTaskDialogProps {
  onAddTask: (task: Omit<Task, "id">, clientId?: string) => Promise<any> | void;
  clientName?: string;
  clients?: Array<{ id: string; name: string; }>;
  selectedClientId?: string;
  categories?: string[];
  currentCategory?: string;
}

interface TeamMember {
  id: string;
  full_name: string;
}

export const AddTaskDialog = ({ onAddTask, clientName, clients = [], selectedClientId, categories = ["On Page SEO", "GMB SEO", "Off Page SEO", "Social Media", "Content Writing"], currentCategory }: AddTaskDialogProps) => {
  const [open, setOpen] = useState(false);
  const { profile } = useAuth();
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [showCustomInput, setShowCustomInput] = useState(false);

  const [formData, setFormData] = useState({
    task: "",
    description: "",
    estimatedDuration: 1,
    status: "Not Started" as Task["status"],
    assignedTo: "",
    comments: "",
    // default to first available category if provided
    category: (categories[0] || "On Page SEO") as Task["category"],
    dueDate: "",
    clientId: selectedClientId === "all" ? "" : (selectedClientId || clients[0]?.id || ""),
    notifyTeams: true,
  });

  // State for multiple assignees
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [customAssignee, setCustomAssignee] = useState("");

  // Load team members and auto-assign to current user when dialog opens
  useEffect(() => {
    if (open) {
      loadTeamMembers();
      // Keep client selection in sync when dialog opens
      if (selectedClientId || clients.length > 0) {
        setFormData(prev => ({
          ...prev,
          clientId: selectedClientId === "all" ? "" : (selectedClientId || prev.clientId || clients[0]?.id || ""),
        }));
      }
      // Ensure category is in sync with provided categories list
      if (categories && categories.length > 0) {
        setFormData(prev => ({
          ...prev,
          category: (
            // if a currentCategory is provided (e.g., from the active tab) and exists in the list, prefer it
            (currentCategory && categories.includes(currentCategory))
              ? (currentCategory as unknown as Task["category"]) 
              : (categories.includes(prev.category as unknown as string) ? prev.category : (categories[0] as unknown as Task["category"]))
          )
        }));
      }
    }
  }, [open, profile, selectedClientId, clients, categories, currentCategory]);

  const loadTeamMembers = async () => {
    try {
      // Primary: read approved users from user_profiles (preferred source)
      const { data, error } = await supabase
        .from('user_profiles')
        .select('id, full_name, is_approved')
        .eq('is_approved', true)
        .order('full_name');

      if (error) {
        console.warn('user_profiles read failed, falling back to names from tasks:', error);
      }

      if (data && data.length > 0) {
        const cleaned = (data as Array<{id: string; full_name: string | null}>)
          .filter(u => typeof u.full_name === 'string' && !!u.full_name?.trim())
          .map(u => ({ id: u.id, full_name: (u.full_name as string).trim() }));
        setTeamMembers(cleaned);
        // Optional: debug toast to confirm source; comment out later if noisy
        toast({ title: 'Assignees Loaded', description: `Source: approved users (${cleaned.length})` });
        return;
      }

      // Fallback: derive distinct assignee names from tasks' assigned_to that are visible
      // Broaden fallback: look across all visible tasks to collect names (not just current client)
      const { data: taskRows, error: tasksErr } = await supabase
        .from('tasks')
        .select('assigned_to')
        .limit(2000);
      if (tasksErr) {
        console.warn('tasks fallback read failed:', tasksErr);
        setTeamMembers([]);
        return;
      }

      const namesSet = new Set<string>();
      for (const row of taskRows || []) {
        const raw = (row as any).assigned_to as string | null;
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            parsed.forEach((n) => {
              if (typeof n === 'string' && n.trim()) namesSet.add(n.trim());
            });
          } else if (typeof parsed === 'string' && parsed.trim()) {
            namesSet.add(parsed.trim());
          }
        } catch {
          if (typeof raw === 'string' && raw.trim()) namesSet.add(raw.trim());
        }
      }

      // Always include current user as a candidate
      if (profile?.full_name) namesSet.add(profile.full_name);

      const derived: TeamMember[] = Array.from(namesSet)
        .sort((a, b) => a.localeCompare(b))
        .map((n) => ({ id: n, full_name: n }));
  setTeamMembers(derived);
  toast({ title: 'Assignees Loaded', description: `Source: tasks fallback (${derived.length})` });
    } catch (error) {
      console.error("Error loading team members:", error);
      setTeamMembers([]);
    }
  };

  const hasClients = clients.length > 0;
  const isClientValid = hasClients ? clients.some(c => c.id === formData.clientId) : false;
  const canSubmit = Boolean(formData.task.trim() && formData.description.trim() && isClientValid);

  // Helper functions for assignee management
  const addAssignee = (assignee: string) => {
    if (assignee && !selectedAssignees.includes(assignee)) {
      setSelectedAssignees([...selectedAssignees, assignee]);
    }
  };

  const removeAssignee = (assignee: string) => {
    setSelectedAssignees(selectedAssignees.filter(a => a !== assignee));
  };

  const addCustomAssignee = () => {
    if (customAssignee.trim()) {
      addAssignee(customAssignee.trim());
      setCustomAssignee("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.task.trim() || !formData.description.trim()) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (!isClientValid) {
      toast({
        title: "Invalid Client",
        description: hasClients ? "Please select a valid client." : "No clients available. Please add a client first.",
        variant: "destructive",
      });
      return;
    }

    // Resolve the client name based on current selection
    const chosenClientName = clients.find(c => c.id === formData.clientId)?.name || clientName || "Unknown Client";

    try {
      // Prepare task data with multiple assignees stored as JSON string
      const taskWithAssignees = {
        ...formData,
        assignedTo: selectedAssignees.length > 0 ? JSON.stringify(selectedAssignees) : ""
      };

      // Add the task and wait for completion to ensure persistence
      await Promise.resolve(onAddTask(taskWithAssignees, formData.clientId));

      // Optionally send Teams notification
      if (formData.notifyTeams) {
        try {
          await notifyTeamsTaskCreated({
            taskName: formData.task,
            description: formData.description,
            assignedTo: selectedAssignees.length > 0 ? selectedAssignees.join(", ") : "Unassigned",
            clientName: chosenClientName,
            category: formData.category,
            status: formData.status,
            dueDate: formData.dueDate,
            createdBy: profile?.full_name || "Unknown",
          });
          toast({
            title: "Success",
            description: "Task added and MS Teams notified",
          });
        } catch (notifyErr) {
          console.error("Failed to send Teams notification:", notifyErr);
          toast({
            title: "Task Added",
            description: "Task was added, but MS Teams notification failed",
          });
        }
      } else {
        toast({
          title: "Success",
          description: "Task added successfully",
        });
      }

      // Reset form after success
      setFormData({
        task: "",
        description: "",
        estimatedDuration: 1,
        status: "Not Started",
        assignedTo: "",
        comments: "",
        category: "On Page SEO",
        dueDate: "",
        clientId: selectedClientId === "all" ? "" : (selectedClientId || clients[0]?.id || ""),
        notifyTeams: formData.notifyTeams,
      });
      setSelectedAssignees([]);
      setCustomAssignee("");
      setOpen(false);
    } catch (addErr) {
      console.error("Failed to add task:", addErr);
      toast({
        title: "Error",
        description: addErr instanceof Error ? addErr.message : "Failed to add task",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5 h-7 text-xs px-2 shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 transition-all duration-300">
          <Plus className="w-3 h-3" />
          Add Task
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] w-[95vw] p-4 sm:p-6 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg">Add New Task</DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Create a new task for your SEO project
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div className="space-y-2">
            <Label htmlFor="task">Task Name *</Label>
            <Input
              id="task"
              value={formData.task}
              onChange={(e) => setFormData({ ...formData, task: e.target.value })}
              placeholder="Enter task name"
            />
          </div>

          {clients.length > 0 ? (
            <div className="space-y-2">
              <Label htmlFor="client">Client *</Label>
              <Select
                value={formData.clientId}
                onValueChange={(value) => setFormData({ ...formData, clientId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!isClientValid && (
                <p className="text-xs text-destructive">Please select a valid client.</p>
              )}
            </div>
          ) : (
            <div className="space-y-1">
              <Label htmlFor="client">Client *</Label>
              <p className="text-xs text-muted-foreground">No clients available. Please add a client before creating a task.</p>
            </div>
          )}
          
          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Enter task description"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-2">
              <Label htmlFor="duration">Duration (days)</Label>
              <Input
                id="duration"
                type="number"
                min="1"
                value={formData.estimatedDuration}
                onChange={(e) => setFormData({ ...formData, estimatedDuration: parseInt(e.target.value) })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value: Task["status"]) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Not Started">Not Started</SelectItem>
                  <SelectItem value="In-progress">In-progress</SelectItem>
                  <SelectItem value="In Review">In Review</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({ ...formData, category: value as unknown as Task["category"] })}
              >
                <SelectTrigger id="category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(categories && categories.length > 0
                    ? categories
                    : ["On Page SEO", "GMB SEO", "Off Page SEO", "Social Media", "Content Writing"]
                  ).map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-2">
              <Label htmlFor="assignedTo">Assigned To</Label>
              
              {/* Selected Assignees Display */}
              {selectedAssignees.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {selectedAssignees.map((assignee) => (
                    <Badge key={assignee} variant="secondary" className="flex items-center gap-1">
                      {assignee}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                        onClick={() => removeAssignee(assignee)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  ))}
                </div>
              )}

              {/* Assignee Selection */}
              <div className="flex gap-2">
                <Select
                  value=""
                  onValueChange={(value) => {
                    if (value && value !== "custom") {
                      addAssignee(value);
                    }
                  }}
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Add team member" />
                  </SelectTrigger>
                  <SelectContent>
                    {teamMembers
                      .filter(member => !selectedAssignees.includes(member.full_name))
                      .map((member) => (
                        <SelectItem key={member.id} value={member.full_name}>
                          {member.full_name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              {teamMembers.length === 0 && (
                <p className="text-[11px] text-muted-foreground mt-1">
                  No team list available. Type a custom assignee below.
                </p>
              )}

              {/* Custom Assignee Input */}
              <div className="flex gap-2">
                <Input
                  value={customAssignee}
                  onChange={(e) => setCustomAssignee(e.target.value)}
                  placeholder="Add custom assignee"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomAssignee();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addCustomAssignee}
                  disabled={!customAssignee.trim()}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dueDate">Due Date</Label>
              <Input
                id="dueDate"
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="comments">Comments</Label>
            <Textarea
              id="comments"
              value={formData.comments}
              onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
              placeholder="Optional comments"
              rows={2}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="notifyTeams"
              checked={formData.notifyTeams}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, notifyTeams: Boolean(checked) })
              }
            />
            <Label htmlFor="notifyTeams">Notify on Microsoft Teams</Label>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 justify-end pt-2 sm:pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" className="w-full sm:w-auto" disabled={!canSubmit}>
              Add Task
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
