import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Eye, Edit, Share2, X, Save, Calendar as CalendarIcon, 
  User, Clock, Tag, FileText, Briefcase, Star, StarOff, Copy, Check, UserPlus
} from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { ShareTaskDialog } from "./ShareTaskDialog";
import { Task } from "@/data/clients";
import { useAuth } from "@/contexts/AuthContext";

interface Client {
  id: number;
  name: string;
}

interface TaskDetailModalProps {
  task: Task | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate?: () => void;
}

export const TaskDetailModal = ({ task, open, onOpenChange, onUpdate }: TaskDetailModalProps) => {
  const [editMode, setEditMode] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [clientName, setClientName] = useState<string>("");
  const [clients, setClients] = useState<Client[]>([]);
  const [assignees, setAssignees] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  
  // Get auth context for permissions
  const { profile, hasSpecificPermission } = useAuth();
  
  // Check permissions
  const canEditTaskPopup = hasSpecificPermission('edit_task_popup');
  const canEditStatusPopup = hasSpecificPermission('edit_status_popup');
  
  // Edit form state
  const [editedTask, setEditedTask] = useState<Partial<Task>>({});

  // Helper functions for multiple assignees
  const parseAssignees = (assignedTo: string): string[] => {
    if (!assignedTo) return [];
    try {
      const parsed = JSON.parse(assignedTo);
      return Array.isArray(parsed) ? parsed : [assignedTo];
    } catch {
      return [assignedTo];
    }
  };

  const formatAssigneesForUpdate = (assignees: string[]): string => {
    return assignees.length > 0 ? JSON.stringify(assignees) : "";
  };

  useEffect(() => {
    if (task) {
      loadTaskDetails();
      loadDropdownOptions();
      setEditedTask(task);
      // Parse and set selected assignees
      const currentAssignees = parseAssignees(task.assignedTo || '');
      setSelectedAssignees(currentAssignees);
    }
  }, [task]);

  const loadTaskDetails = async () => {
    if (!task) return;
    
    // Load client name
    if (task.client_id) {
      const { data } = await supabase
        .from('clients')
        .select('name')
        .eq('id', task.client_id)
        .single();
      
      if (data) {
        setClientName(data.name);
      }
    }
  };

  const loadDropdownOptions = async () => {
    // Load clients
    const { data: clientsData } = await supabase
      .from('clients')
      .select('*')
      .order('name');
    if (clientsData) setClients(clientsData);

    // Load assignees from user_profiles (all users who created accounts)
    const { data: assigneesData } = await supabase
      .from('user_profiles')
      .select('full_name')
      .order('full_name');
    if (assigneesData) setAssignees(assigneesData.map(a => a.full_name).filter(Boolean));

    // Load categories
    const { data: categoriesData } = await supabase
      .from('categories')
      .select('name')
      .order('name');
    if (categoriesData) setCategories(categoriesData.map(c => c.name));
  };

  const handleSave = async () => {
    if (!task) return;

    try {
      setLoading(true);

      const { error } = await supabase
        .from('tasks')
        .update({
          task: editedTask.task,
          description: editedTask.description,
          status: editedTask.status,
          category: editedTask.category,
          assigned_to: formatAssigneesForUpdate(selectedAssignees),
          estimated_duration: editedTask.estimatedDuration,
          comments: editedTask.comments,
          due_date: editedTask.dueDate,
          client_id: editedTask.client_id,
          starred: editedTask.starred
        })
        .eq('id', task.id);

      if (error) throw error;

      toast.success("Task updated successfully!");
      setEditMode(false);
      onUpdate?.();
    } catch (error) {
      console.error("Error updating task:", error);
      toast.error("Failed to update task");
    } finally {
      setLoading(false);
    }
  };

  const toggleStar = async () => {
    if (!task) return;

    try {
      const newStarred = !editedTask.starred;
      const { error } = await supabase
        .from('tasks')
        .update({ starred: newStarred })
        .eq('id', task.id);

      if (error) throw error;

      setEditedTask({ ...editedTask, starred: newStarred });
      toast.success(newStarred ? "Task starred!" : "Star removed");
      onUpdate?.();
    } catch (error) {
      console.error("Error updating star:", error);
      toast.error("Failed to update star");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed': return 'bg-green-500';
      case 'In-progress': return 'bg-blue-500';
      case 'In Review': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusEmoji = (status: string) => {
    switch (status) {
      case 'Completed': return '✅';
      case 'In-progress': return '🔄';
      case 'In Review': return '👀';
      default: return '⏸️';
    }
  };

  if (!task) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-[95vw] sm:max-w-3xl lg:max-w-4xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 pr-12">
          <DialogHeader className="pr-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-start justify-between gap-3 sm:gap-0">
              <div className="flex-1 w-full pr-2">
                <DialogTitle className="text-xl sm:text-2xl flex items-center gap-2 flex-wrap">
                  {editMode ? (
                    <Input
                      value={editedTask.task}
                      onChange={(e) => setEditedTask({ ...editedTask, task: e.target.value })}
                      className="text-lg sm:text-2xl font-bold w-full"
                      placeholder="Task title"
                    />
                  ) : (
                    <>
                      <span className="text-base sm:text-2xl">Task #{task.id}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={toggleStar}
                        className="h-8 w-8 p-0"
                      >
                        {editedTask.starred ? (
                          <Star className="w-4 h-4 sm:w-5 sm:h-5 fill-yellow-400 text-yellow-400" />
                        ) : (
                          <StarOff className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                        )}
                      </Button>
                    </>
                  )}
                </DialogTitle>
                {!editMode && (
                  <DialogDescription className="text-sm sm:text-lg mt-1 break-words">
                    {task.task}
                  </DialogDescription>
                )}
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-2 w-full sm:w-auto flex-wrap sm:flex-nowrap">
                {!editMode ? (
                  <>
                    {canEditTaskPopup && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditMode(true)}
                        className="flex-1 sm:flex-none text-xs sm:text-sm"
                      >
                        <Edit className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                        Edit
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShareDialogOpen(true)}
                      className="flex-1 sm:flex-none text-xs sm:text-sm"
                    >
                      <Share2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                      Share
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditMode(false);
                        setEditedTask(task);
                      }}
                      className="flex-1 sm:flex-none text-xs sm:text-sm"
                    >
                      <X className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleSave}
                      disabled={loading}
                      className="flex-1 sm:flex-none text-xs sm:text-sm"
                    >
                      <Save className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                      {loading ? "Saving..." : "Save"}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </DialogHeader>

          <Separator className="my-4" />

          {/* Status and Priority Section */}
          <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
            <div>
              <Label className="text-xs sm:text-sm text-muted-foreground mb-2 block">Status</Label>
              {editMode && canEditStatusPopup ? (
                <Select
                  value={editedTask.status}
                  onValueChange={(value: any) => setEditedTask({ ...editedTask, status: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Not Started">⏸️ Not Started</SelectItem>
                    <SelectItem value="In-progress">🔄 In Progress</SelectItem>
                    <SelectItem value="In Review">👀 In Review</SelectItem>
                    <SelectItem value="Completed">✅ Completed</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Badge className={`${getStatusColor(task.status)} text-white`}>
                  {getStatusEmoji(task.status)} {task.status}
                </Badge>
              )}
            </div>

            <div>
              <Label className="text-sm text-muted-foreground mb-2 block">Category</Label>
              {editMode ? (
                <Select
                  value={editedTask.category}
                  onValueChange={(value: any) => setEditedTask({ ...editedTask, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Badge variant="outline">
                  <Tag className="w-3 h-3 mr-1" />
                  {task.category}
                </Badge>
              )}
            </div>

            <div>
              <Label className="text-xs sm:text-sm text-muted-foreground mb-2 block">Duration</Label>
              {editMode ? (
                <Input
                  value={editedTask.estimatedDuration}
                  onChange={(e) => setEditedTask({ ...editedTask, estimatedDuration: e.target.value })}
                  placeholder="e.g., 2d, 5h"
                  className="text-sm"
                />
              ) : (
                <div className="flex items-center gap-1 text-xs sm:text-sm">
                  <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                  {task.estimatedDuration}
                </div>
              )}
            </div>

            <div>
              <Label className="text-xs sm:text-sm text-muted-foreground mb-2 block">Created</Label>
              <div className="flex items-center gap-1 text-xs sm:text-sm">
                <CalendarIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                {task.createdDate ? format(new Date(task.createdDate), 'MMM dd, yyyy') : 'N/A'}
              </div>
            </div>
          </div>

          {/* Assignment Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 mb-6">
            <div>
              <Label className="text-xs sm:text-sm font-medium mb-2 flex items-center gap-2">
                <UserPlus className="w-3 h-3 sm:w-4 sm:h-4" />
                Assigned To (Multiple)
              </Label>
              {editMode ? (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left text-sm h-auto min-h-[40px]">
                      <User className="mr-2 h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                      <span className="flex-1 truncate">
                        {selectedAssignees.length === 0 
                          ? 'Select assignees...' 
                          : selectedAssignees.length === 1
                            ? selectedAssignees[0]
                            : `${selectedAssignees.length} people assigned`}
                      </span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-3" align="start">
                    <div className="space-y-2 max-h-[300px] overflow-y-auto">
                      <div className="flex items-center justify-between pb-2 border-b">
                        <Label className="text-xs font-semibold">Select Assignees</Label>
                        {selectedAssignees.length > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedAssignees([])}
                            className="h-6 text-xs"
                          >
                            Clear all
                          </Button>
                        )}
                      </div>
                      {assignees.map((assignee) => (
                        <div key={assignee} className="flex items-center space-x-2 py-1">
                          <Checkbox
                            id={`assignee-${assignee}`}
                            checked={selectedAssignees.includes(assignee)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedAssignees([...selectedAssignees, assignee]);
                              } else {
                                setSelectedAssignees(selectedAssignees.filter(a => a !== assignee));
                              }
                            }}
                          />
                          <label
                            htmlFor={`assignee-${assignee}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                          >
                            {assignee}
                          </label>
                        </div>
                      ))}
                      {assignees.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          No assignees available. Add people in settings.
                        </p>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              ) : (
                <div className="text-xs sm:text-sm bg-muted p-2 rounded break-words">
                  {selectedAssignees.length === 0 ? (
                    <span className="text-muted-foreground">Unassigned</span>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {selectedAssignees.map((assignee, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {assignee}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <Label className="text-xs sm:text-sm font-medium mb-2 flex items-center gap-2">
                <Briefcase className="w-3 h-3 sm:w-4 sm:h-4" />
                Client
              </Label>
              {editMode ? (
                <Select
                  value={editedTask.client_id?.toString()}
                  onValueChange={(value) => setEditedTask({ ...editedTask, client_id: parseInt(value) })}
                >
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id.toString()} className="text-sm">
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-xs sm:text-sm bg-muted p-2 rounded break-words">{clientName || 'No client'}</p>
              )}
            </div>
          </div>

          {/* Due Date */}
          <div className="mb-6">
            <Label className="text-xs sm:text-sm font-medium mb-2 flex items-center gap-2">
              <CalendarIcon className="w-3 h-3 sm:w-4 sm:h-4" />
              Due Date
            </Label>
            {editMode ? (
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left text-sm">
                    <CalendarIcon className="mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                    {editedTask.dueDate ? format(new Date(editedTask.dueDate), 'PPP') : 'Pick a date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={editedTask.dueDate ? new Date(editedTask.dueDate) : undefined}
                    onSelect={(date) => setEditedTask({ 
                      ...editedTask, 
                      dueDate: date ? format(date, 'yyyy-MM-dd') : undefined 
                    })}
                  />
                </PopoverContent>
              </Popover>
            ) : (
              <p className="text-xs sm:text-sm bg-muted p-2 rounded break-words">
                {task.dueDate ? format(new Date(task.dueDate), 'MMMM dd, yyyy') : 'No due date set'}
              </p>
            )}
          </div>

          {/* Description */}
          <div className="mb-6">
            <Label className="text-xs sm:text-sm font-medium mb-2 flex items-center gap-2">
              <FileText className="w-3 h-3 sm:w-4 sm:h-4" />
              Description
            </Label>
            {editMode ? (
              <Textarea
                value={editedTask.description}
                onChange={(e) => setEditedTask({ ...editedTask, description: e.target.value })}
                rows={5}
                placeholder="Task description..."
                className="text-sm resize-none"
              />
            ) : (
              <div className="text-xs sm:text-sm bg-muted p-3 sm:p-4 rounded-lg whitespace-pre-wrap break-words">
                {task.description || 'No description provided'}
              </div>
            )}
          </div>

          {/* Comments */}
          <div className="mb-6">
            <Label className="text-xs sm:text-sm font-medium mb-2">Comments / Notes</Label>
            {editMode ? (
              <Textarea
                value={editedTask.comments || ''}
                onChange={(e) => setEditedTask({ ...editedTask, comments: e.target.value })}
                rows={3}
                placeholder="Add comments or notes..."
                className="text-sm resize-none"
              />
            ) : (
              <div className="text-sm bg-muted p-4 rounded-lg whitespace-pre-wrap">
                {task.comments || 'No comments'}
              </div>
            )}
          </div>

          {/* Metadata */}
          <Separator className="my-4" />
          <div className="text-xs text-muted-foreground">
            <p>Task ID: #{task.id}</p>
            <p>Created: {task.createdDate ? format(new Date(task.createdDate), 'MMMM dd, yyyy') : 'N/A'}</p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      {task && (
        <ShareTaskDialog
          taskId={task.id}
          taskTitle={task.task}
          open={shareDialogOpen}
          onOpenChange={setShareDialogOpen}
        />
      )}
    </>
  );
};
