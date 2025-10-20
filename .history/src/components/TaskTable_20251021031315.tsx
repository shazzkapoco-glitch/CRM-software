import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "./StatusBadge";
import { Clock, User, Trash2, Star, Copy, Pencil, Check, X } from "lucide-react";
import { Task } from "@/data/clients";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { formatPakistanTimeShort } from "@/lib/timezone";
import { TaskDetailModal } from "./TaskDetailModal";

interface TaskTableProps {
  tasks: Task[];
  onStatusChange?: (id: number, status: Task["status"]) => void;
  onAssignedToChange?: (id: number, assignedTo: string) => void;
  onUpdateTitleAndDue?: (id: number, updates: { task?: string; dueDate?: string | null }) => void;
  onUpdateDescription?: (id: number, description: string) => void;
  onDeleteTask?: (id: number) => void;
  onToggleStar?: (id: number) => void;
  onDuplicateTask?: (id: number) => void;
  // can edit includes full status changes and assigning; used to show editing controls
  isAdmin?: boolean;
  // allows basic status changes (viewer can mark as complete)
  canChangeStatus?: boolean;
  // allows editing descriptions (admin, limited_admin, task_creator)
  canEditDescription?: boolean;
  // allows changing assignees (admin, limited_admin)
  canChangeAssignee?: boolean;
  // if a task is missed (overdue & not completed), only full admins can mark it as Completed
  canMarkMissedComplete?: boolean;
  // client selection info for showing client names in All Clients view
  selectedClientId?: string;
  clients?: Array<{ id: string | number; name: string; }>;
  // if user is task creator, they can only change to "Not Started" and "Completed"
  isTaskCreatorRole?: boolean;
}

export const TaskTable = ({ tasks, onStatusChange, onAssignedToChange, onUpdateTitleAndDue, onUpdateDescription, onDeleteTask, onToggleStar, onDuplicateTask, isAdmin = false, canChangeStatus = false, canEditDescription = false, canChangeAssignee = false, canMarkMissedComplete = false, selectedClientId, clients = [], isTaskCreatorRole = false }: TaskTableProps) => {
  const [deleteTaskId, setDeleteTaskId] = useState<number | null>(null);
  const [assignees, setAssignees] = useState<string[]>([]);
  const { profile } = useAuth();
  const [editingTitleId, setEditingTitleId] = useState<number | null>(null);
  const [titleDraft, setTitleDraft] = useState<string>("");
  const [editingDueId, setEditingDueId] = useState<number | null>(null);
  const [dueDraft, setDueDraft] = useState<string>("");
  const [editingDescId, setEditingDescId] = useState<number | null>(null);
  const [descDraft, setDescDraft] = useState<string>("");
  // Duplicate-and-Edit modal state
  const [dupModalFor, setDupModalFor] = useState<Task | null>(null);
  const [dupTitle, setDupTitle] = useState<string>("");
  const [dupDescription, setDupDescription] = useState<string>("");
  const [dupCreated, setDupCreated] = useState<string>("");
  const [dupDue, setDupDue] = useState<string>("");
  const [dupSubmitting, setDupSubmitting] = useState(false);
  // Task detail modal state
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  // Determine if we should show duplicate button:
  // - Admins always can if onDuplicateTask provided by parent
  // - Task creators can on specific client views even if parent didn't pass onDuplicateTask
  const isTaskCreator = profile?.role === 'task_creator';
  const canDuplicateAsCreator = isTaskCreator && selectedClientId !== 'all';
  const showDuplicate = Boolean(onDuplicateTask) || canDuplicateAsCreator;

  useEffect(() => {
    loadAssignees();
  }, []);

  // Helper function to get client name for a task
  const getClientName = (task: Task) => {
    if (selectedClientId !== "all") return null; // Only show client names in All Clients view
    
    // If task has no client_id, it's an orphaned task
    if (!task.client_id || task.client_id === null || task.client_id === undefined) {
      return "Unassigned";
    }
    
    // Find the client by matching client_id (convert both to numbers for comparison)
    const client = clients.find(c => Number(c.id) === Number(task.client_id));
    
    return client ? client.name : `Unknown Client (${task.client_id})`;
  };

  const loadAssignees = async () => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('full_name')
        .eq('is_approved', true)
        .order('full_name');

      if (error) throw error;

      setAssignees(data?.map(u => u.full_name).filter(Boolean) || []);
    } catch (error) {
      console.error("Error loading assignees:", error);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // Helper functions for multiple assignees
  const parseAssignees = (assignedTo: string): string[] => {
    if (!assignedTo) return [];
    try {
      // Try to parse as JSON array first (new format)
      const parsed = JSON.parse(assignedTo);
      return Array.isArray(parsed) ? parsed : [assignedTo];
    } catch {
      // Fallback to single assignee (old format)
      return [assignedTo];
    }
  };

  const formatAssigneesForUpdate = (assignees: string[]): string => {
    return assignees.length > 0 ? JSON.stringify(assignees) : "";
  };

  const handleStatusChange = (taskId: number, newStatus: Task["status"], currentTask: Task) => {
    // Call the original status change handler
    onStatusChange?.(taskId, newStatus);

    // Auto-assign user when marking as complete and not already assigned
    const currentAssignees = parseAssignees(currentTask.assignedTo);
    if (newStatus === "Completed" && currentAssignees.length === 0 && profile?.full_name) {
      onAssignedToChange?.(taskId, formatAssigneesForUpdate([profile.full_name]));
    }
  };

  const isMissed = (task: Task) => {
    if (!task.dueDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [y, m, d] = task.dueDate.split('-').map(Number);
    const due = new Date(y, (m || 1) - 1, d || 1);
    return due < today && task.status !== 'Completed';
  };

  const beginEditTitle = (t: Task) => {
    setEditingTitleId(t.id);
    setTitleDraft(t.task);
  };
  const cancelEditTitle = () => {
    setEditingTitleId(null);
    setTitleDraft("");
  };
  const saveEditTitle = (id: number) => {
    if (!onUpdateTitleAndDue) return;
    const trimmed = titleDraft.trim();
    if (!trimmed) return cancelEditTitle();
    onUpdateTitleAndDue(id, { task: trimmed });
    setEditingTitleId(null);
  };

  const beginEditDue = (t: Task) => {
    setEditingDueId(t.id);
    setDueDraft(t.dueDate || "");
  };
  const cancelEditDue = () => {
    setEditingDueId(null);
    setDueDraft("");
  };
  const saveEditDue = (id: number) => {
    if (!onUpdateTitleAndDue) return;
    const payload = dueDraft ? { dueDate: dueDraft } : { dueDate: null as null };
    onUpdateTitleAndDue(id, payload);
    setEditingDueId(null);
  };

  const beginEditDesc = (t: Task) => {
    setEditingDescId(t.id);
    setDescDraft(t.description || "");
  };
  const cancelEditDesc = () => {
    setEditingDescId(null);
    setDescDraft("");
  };
  const saveEditDesc = (id: number) => {
    if (!onUpdateDescription) return;
    onUpdateDescription(id, descDraft.trim());
    setEditingDescId(null);
  };

  const openDuplicateModal = (t: Task) => {
    setDupModalFor(t);
    setDupTitle(t.task);
    setDupDescription(t.description || "");
    // Set created date to today's date
    const todayDate = new Date().toISOString().split('T')[0];
    setDupCreated(todayDate);
    setDupDue(t.dueDate || "");
  };

  const submitDuplicate = async () => {
    if (!dupModalFor) return;
    try {
      setDupSubmitting(true);
      // Task creators do not have onUpdateTitleAndDue; duplication handled via backend hook exposed elsewhere
      // To keep component generic, call a custom event through window if provided, else fallback to simple duplicate
      const anyWindow: any = window as any;
      if (anyWindow.__duplicateTaskWithEdit) {
        await anyWindow.__duplicateTaskWithEdit(dupModalFor.id, {
          task: dupTitle.trim(),
          description: dupDescription,
          createdDate: dupCreated,
          dueDate: dupDue || null,
        });
      } else if (onDuplicateTask) {
        await onDuplicateTask(dupModalFor.id);
      }
      setDupModalFor(null);
    } finally {
      setDupSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border-2 border-primary/20 bg-gradient-to-br from-card to-secondary/30 shadow-xl shadow-primary/10 hover:shadow-2xl hover:shadow-primary/20 transition-all duration-500 overflow-hidden w-full">
      {/* Desktop / medium+ table view */}
  {/* Reduce default paddings for a denser table on desktop */}
  <div className="w-full overflow-x-auto">
  <Table className="hidden md:table [&_td]:py-2 [&_td]:px-1.5 [&_th]:py-2 [&_th]:px-1.5 w-full min-w-[900px]">
        <colgroup>
          <col className="w-10" />
          <col className="w-10" />
          <col className={selectedClientId === "all" ? "w-[16%]" : "w-[18%]"} />
          <col className={selectedClientId === "all" ? "w-[20%] hidden lg:table-column" : "w-[22%] hidden lg:table-column"} />
          <col className="w-[100px]" />
          <col className="w-[130px]" />
          <col className="w-[135px]" />
          <col className="w-[75px]" />
          {(isAdmin || showDuplicate) && <col className="w-[85px]" />}
        </colgroup>
        <TableHeader>
          <TableRow className="bg-gradient-to-r from-primary/10 to-accent/10 hover:from-primary/15 hover:to-accent/15 border-b-2 border-primary/20">
            <TableHead className="font-semibold text-center text-xs">
              <Star className="w-3.5 h-3.5 mx-auto" />
            </TableHead>
            <TableHead className="font-semibold text-xs">No</TableHead>
            <TableHead className="font-semibold text-xs">Task</TableHead>
            <TableHead className="font-semibold hidden lg:table-cell text-xs">Description</TableHead>
            <TableHead className="font-semibold text-xs">Status</TableHead>
            <TableHead className="font-semibold text-xs">Assigned</TableHead>
            <TableHead className="font-semibold text-center text-xs">Dates</TableHead>
            <TableHead className="font-semibold text-center text-xs">Days</TableHead>
            {(isAdmin || showDuplicate) && <TableHead className="font-semibold text-center text-xs">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((task, index) => (
            <TableRow
              key={task.id}
              onClick={(e) => {
                // Don't open modal if clicking on buttons/inputs
                const target = e.target as HTMLElement;
                if (target.closest('button') || target.closest('select') || target.closest('input')) return;
                setSelectedTask(task);
                setDetailModalOpen(true);
              }}
              className={`group transition-all duration-200 animate-fade-in cursor-pointer ${
                isMissed(task)
                  ? 'bg-red-50 dark:bg-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/40 border-l-4 border-l-red-500'
                  : task.starred
                    ? 'bg-yellow-200 dark:bg-yellow-800/60 hover:bg-yellow-300 dark:hover:bg-yellow-700/70 border-l-4 border-l-yellow-600 shadow-lg shadow-yellow-400/50 dark:shadow-yellow-900/50'
                    : 'hover:bg-accent/5'
              }`}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <TableCell className="text-center">
                <button
                  onClick={() => onToggleStar?.(task.id)}
                  className={`transition-all duration-300 hover:scale-125 ${task.starred ? 'text-yellow-500' : 'text-muted-foreground hover:text-yellow-500'}`}
                >
                  <Star className={`w-4 h-4 ${task.starred ? 'fill-yellow-500' : ''}`} />
                </button>
              </TableCell>
              <TableCell className="font-mono text-xs">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20 text-primary font-bold text-[10px] group-hover:scale-110 group-hover:shadow-lg group-hover:shadow-primary/30 transition-all duration-300 border border-primary/30" title={`Row ${index + 1}`}>
                  {index + 1}
                </span>
              </TableCell>
              
              <TableCell className={task.starred ? 'font-bold' : 'font-medium'}>
                <div className="flex flex-col gap-0.5 overflow-hidden">
                  <div className="flex items-start justify-between gap-1">
                    <span className={`transition-colors ${task.starred ? 'text-foreground font-bold' : 'text-foreground group-hover:text-primary'} flex items-center gap-1.5 min-w-0 flex-1 text-xs` }>
                      {isMissed(task) && (
                        <span title="Missed (overdue)" className="inline-block w-2 h-2 rounded-full bg-destructive shadow-[0_0_0_2px_rgba(239,68,68,0.2)] flex-shrink-0" />
                      )}
                      {task.starred && <span className="mr-1 flex-shrink-0 text-sm">🚨</span>}
                      {editingTitleId === task.id ? (
                        <input
                          className="w-full px-2 py-1 border rounded-md text-xs"
                          value={titleDraft}
                          onChange={(e) => setTitleDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEditTitle(task.id);
                            if (e.key === 'Escape') cancelEditTitle();
                          }}
                          onBlur={() => saveEditTitle(task.id)}
                          autoFocus
                        />
                      ) : (
                        <div className="truncate min-w-0 flex-1">
                          <span className="break-words text-xs">{task.task}</span>
                          {getClientName(task) && (
                            <div className="text-[10px] text-muted-foreground mt-0.5 truncate">
                              ({getClientName(task)})
                            </div>
                          )}
                        </div>
                      )}
                    </span>
                    {onUpdateTitleAndDue && (
                      editingTitleId === task.id ? (
                        <div className="flex items-center gap-0.5 flex-shrink-0">
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-green-600 hover:text-green-700" onClick={() => saveEditTitle(task.id)}>
                            <Check className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive" onClick={cancelEditTitle}>
                            <X className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <Button variant="ghost" size="icon" className="h-6 w-6 flex-shrink-0" onClick={() => beginEditTitle(task)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      )
                    )}
                  </div>
                  <span className="md:hidden text-xs text-muted-foreground line-clamp-2">
                    {task.description}
                  </span>
                  {task.comments && (
                    <div className="md:hidden text-xs mt-1">
                      <span className="font-semibold text-muted-foreground">Comment: </span>
                      <span className="text-muted-foreground">{task.comments}</span>
                    </div>
                  )}
                </div>
              </TableCell>
              
              <TableCell className="hidden lg:table-cell text-xs text-muted-foreground overflow-hidden">
                <div className="flex items-start gap-1">
                  <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                    {editingDescId === task.id ? (
                      <Textarea
                        value={descDraft}
                        onChange={(e) => setDescDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') cancelEditDesc();
                        }}
                        onBlur={() => saveEditDesc(task.id)}
                        className="text-xs min-h-[60px]"
                        autoFocus
                      />
                    ) : (
                      <span className="line-clamp-2 break-words">{task.description}</span>
                    )}
                    {task.comments && (
                      <div className="text-[10px] mt-0.5">
                        <span className="font-semibold">Comment: </span>
                        <span className="line-clamp-1">{task.comments}</span>
                      </div>
                    )}
                  </div>
                  {onUpdateDescription && canEditDescription && (
                    editingDescId === task.id ? (
                      <div className="flex items-center gap-0.5 flex-shrink-0">
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-green-600 hover:text-green-700" onClick={() => saveEditDesc(task.id)}>
                          <Check className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive" onClick={cancelEditDesc}>
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <Button variant="ghost" size="icon" className="h-6 w-6 flex-shrink-0" onClick={() => beginEditDesc(task)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                    )
                  )}
                </div>
              </TableCell>
              
              <TableCell>
                {onStatusChange && (isAdmin || canChangeStatus) ? (
                  <Select
                    value={task.status}
                    onValueChange={(value: Task["status"]) => handleStatusChange(task.id, value, task)}
                  >
                    <SelectTrigger className="h-8 border-0 bg-transparent hover:bg-accent/10 transition-colors">
                      <SelectValue>
                        <StatusBadge status={task.status} />
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {isAdmin ? (
                        <>
                          <SelectItem value="Not Started">
                            <StatusBadge status="Not Started" />
                          </SelectItem>
                          <SelectItem value="In-progress">
                            <StatusBadge status="In-progress" />
                          </SelectItem>
                          <SelectItem value="In Review">
                            <StatusBadge status="In Review" />
                          </SelectItem>
                          <SelectItem value="Completed" disabled={isMissed(task) && !canMarkMissedComplete}>
                            <StatusBadge status="Completed" />
                          </SelectItem>
                        </>
                      ) : isTaskCreatorRole ? (
                        // For task creators: only allow "Not Started" and "Completed"
                        <>
                          <SelectItem value="Not Started">
                            <StatusBadge status="Not Started" />
                          </SelectItem>
                          <SelectItem value="Completed" disabled={isMissed(task) && !canMarkMissedComplete}>
                            <StatusBadge status="Completed" />
                          </SelectItem>
                        </>
                      ) : (
                        // For viewers: only allow marking as completed
                        <SelectItem value="Completed" disabled={isMissed(task) && !canMarkMissedComplete}>
                          <StatusBadge status="Completed" />
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                ) : (
                  <StatusBadge status={task.status} />
                )}
              </TableCell>
              
              <TableCell>
                {(isAdmin || canChangeAssignee) && onAssignedToChange ? (
                  <Select
                    value={task.assignedTo || "unassigned"}
                    onValueChange={(value) => {
                      if (value !== "unassigned") {
                        // For single selection (keeping existing behavior for now)
                        onAssignedToChange(task.id, formatAssigneesForUpdate([value]));
                      }
                    }}
                  >
                    <SelectTrigger className="h-9 border-0 bg-transparent hover:bg-accent/10 transition-colors">
                      <SelectValue>
                        {(() => {
                          const assignees = parseAssignees(task.assignedTo);
                          if (assignees.length === 0) {
                            return (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <User className="w-4 h-4" />
                                <span className="text-sm">Assign</span>
                              </div>
                            );
                          } else if (assignees.length === 1) {
                            return (
                              <div className="flex items-center gap-2">
                                <Avatar className="w-6 h-6 border-2 border-primary/20">
                                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                                    {getInitials(assignees[0])}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-sm font-medium">{assignees[0]}</span>
                              </div>
                            );
                          } else if (assignees.length === 2) {
                            return (
                              <div className="flex items-center gap-2">
                                <div className="flex flex-col gap-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <Avatar className="w-5 h-5 border border-primary/20">
                                      <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                                        {getInitials(assignees[0])}
                                      </AvatarFallback>
                                    </Avatar>
                                    <span className="text-xs font-medium truncate max-w-[80px]">{assignees[0]}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <Avatar className="w-5 h-5 border border-primary/20">
                                      <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                                        {getInitials(assignees[1])}
                                      </AvatarFallback>
                                    </Avatar>
                                    <span className="text-xs font-medium truncate max-w-[80px]">{assignees[1]}</span>
                                  </div>
                                </div>
                              </div>
                            );
                          } else {
                            return (
                              <div className="flex items-center gap-2">
                                <div className="flex -space-x-2">
                                  {assignees.slice(0, 3).map((assignee, index) => (
                                    <Avatar key={index} className="w-6 h-6 border-2 border-background">
                                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                                        {getInitials(assignee)}
                                      </AvatarFallback>
                                    </Avatar>
                                  ))}
                                  {assignees.length > 3 && (
                                    <Avatar className="w-6 h-6 border-2 border-background">
                                      <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                                        +{assignees.length - 3}
                                      </AvatarFallback>
                                    </Avatar>
                                  )}
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[11px] font-medium leading-tight">
                                    {assignees.slice(0, 2).join(', ')}
                                  </span>
                                  {assignees.length > 2 && (
                                    <span className="text-[10px] text-muted-foreground leading-tight" title={assignees.join(', ')}>
                                      +{assignees.length - 2} more
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          }
                        })()}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <User className="w-4 h-4" />
                          <span>Unassigned</span>
                        </div>
                      </SelectItem>
                      {assignees.map((assignee) => (
                        <SelectItem key={assignee} value={assignee}>
                          <div className="flex items-center gap-2">
                            <Avatar className="w-6 h-6 border-2 border-primary/20">
                              <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                                {getInitials(assignee)}
                              </AvatarFallback>
                            </Avatar>
                            <span>{assignee}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (() => {
                  const assignees = parseAssignees(task.assignedTo);
                  if (assignees.length === 0) {
                    return <span className="text-sm text-muted-foreground px-2">-</span>;
                  } else if (assignees.length === 1) {
                    return (
                      <div className="flex items-center gap-2 rounded-lg px-2 py-1">
                        <Avatar className="w-7 h-7 border-2 border-primary/20">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                            {getInitials(assignees[0])}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium">{assignees[0]}</span>
                      </div>
                    );
                  } else if (assignees.length === 2) {
                    return (
                      <div className="flex items-center gap-2 rounded-lg px-2 py-1">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5">
                            <Avatar className="w-5 h-5 border border-primary/20">
                              <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                                {getInitials(assignees[0])}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-medium truncate max-w-[100px]">{assignees[0]}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Avatar className="w-5 h-5 border border-primary/20">
                              <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                                {getInitials(assignees[1])}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-medium truncate max-w-[100px]">{assignees[1]}</span>
                          </div>
                        </div>
                      </div>
                    );
                  } else {
                    return (
                      <div className="flex items-center gap-2 rounded-lg px-2 py-1">
                        <div className="flex -space-x-2">
                          {assignees.slice(0, 3).map((assignee, index) => (
                            <Avatar key={index} className="w-6 h-6 border-2 border-background" title={assignee}>
                              <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                                {getInitials(assignee)}
                              </AvatarFallback>
                            </Avatar>
                          ))}
                          {assignees.length > 3 && (
                            <Avatar className="w-6 h-6 border-2 border-background" title={assignees.slice(3).join(', ')}>
                              <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                                +{assignees.length - 3}
                              </AvatarFallback>
                            </Avatar>
                          )}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[11px] font-medium leading-tight" title={assignees.join(', ')}>
                            {assignees.slice(0, 2).join(', ')}
                          </span>
                          {assignees.length > 2 && (
                            <span className="text-[10px] text-muted-foreground leading-tight">
                              +{assignees.length - 2} more
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  }
                })()}
              </TableCell>

              <TableCell className="text-center">
                {/* Improved date display with clear labels for Created, Due, and Completed */}
                <div className="flex flex-col gap-0.5 items-center text-[10px]">
                  {task.createdDate && (
                    <div className="flex items-center gap-0.5 w-full justify-center">
                      <span className="text-muted-foreground font-medium text-[9px]">C:</span>
                      <span
                        className="px-1 py-0.5 rounded bg-muted/60 text-foreground/80 font-mono text-[10px]"
                        title={task.createdAt ? `Created ${formatPakistanTimeShort(task.createdAt)} PKT` : "Created"}
                      >
                        {new Date(task.createdDate).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                      </span>
                    </div>
                  )}

                  {editingDueId === task.id && onUpdateTitleAndDue ? (
                    <div className="flex items-center gap-0.5">
                      <input
                        type="date"
                        className="h-6 px-1.5 py-0.5 border rounded-md text-[10px] w-24"
                        value={dueDraft}
                        onChange={(e) => setDueDraft(e.target.value)}
                      />
                      <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600 hover:text-green-700" onClick={() => saveEditDue(task.id)}>
                        <Check className="w-3 h-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-5 w-5 text-destructive hover:text-destructive" onClick={cancelEditDue}>
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-0.5 w-full justify-center">
                      <span className="text-muted-foreground font-medium text-[9px]">D:</span>
                      <span
                        className={`px-1 py-0.5 rounded font-mono text-[10px] ${
                          isMissed(task)
                            ? 'bg-destructive/10 text-destructive font-semibold'
                            : 'bg-primary/10 text-primary'
                        }`}
                      >
                        {task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '-'}
                      </span>
                      {onUpdateTitleAndDue && editingDueId !== task.id && (
                        <Button variant="ghost" size="icon" className="h-4 w-4 p-0" onClick={() => beginEditDue(task)}>
                          <Pencil className="w-2.5 h-2.5" />
                        </Button>
                      )}
                    </div>
                  )}

                  {task.status === 'Completed' && task.completedAt && (
                    <div className="flex items-center gap-0.5 w-full justify-center">
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium text-[9px]">✓:</span>
                      <span
                        className="px-1 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 font-mono text-[10px]"
                        title={`Completed ${formatPakistanTimeShort(task.completedAt)} PKT`}
                      >
                        {new Date(task.completedAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                      </span>
                    </div>
                  )}
                </div>
              </TableCell>

              <TableCell className="text-center">
                <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-muted/50 text-[10px] font-medium">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <span>{typeof task.estimatedDuration === 'number' ? `${task.estimatedDuration}d` : task.estimatedDuration}</span>
                </div>
              </TableCell>

              {(isAdmin || showDuplicate) && (
                <TableCell className="text-center">
                  <div className="flex items-center justify-center gap-0.5">
                    {showDuplicate && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => (isAdmin && onDuplicateTask ? onDuplicateTask(task.id) : openDuplicateModal(task))}
                        className="h-6 w-6 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                        title="Duplicate task"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                    )}
                    {isAdmin && onDeleteTask && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTaskId(task.id)}
                        className="h-6 w-6 text-destructive hover:text-destructive hover:bg-destructive/10"
                        title="Delete task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </div>

      {/* Mobile card list */}
      <div className="md:hidden divide-y divide-border/40">
        {tasks.map((task, index) => (
          <div
            key={task.id}
            className={`p-4 flex flex-col gap-3 animate-fade-in ${
              isMissed(task)
                ? 'bg-red-50 dark:bg-red-900/30 border-l-4 border-l-red-500'
                : task.starred
                  ? 'bg-yellow-200 dark:bg-yellow-800/60 border-l-4 border-l-yellow-600 shadow-lg shadow-yellow-400/50 dark:shadow-yellow-900/50'
                  : ''
            }`}
            style={{ animationDelay: `${index * 50}ms` }}
          >
            {/* Status Badge at the top right */}
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-gradient-to-br from-primary/20 to-accent/20 text-primary font-bold text-[10px] border border-primary/30" title={`Row ${index + 1}`}>
                  {index + 1}
                </span>
                {isMissed(task) && (
                  <span title="Missed (overdue)" className="inline-block w-2 h-2 rounded-full bg-destructive shadow-[0_0_0_2px_rgba(239,68,68,0.2)]" />
                )}
                {task.starred && <span className="text-sm">🚨</span>}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {onStatusChange && (isAdmin || canChangeStatus) ? (
                  <Select
                    value={task.status}
                    onValueChange={(value: Task["status"]) => handleStatusChange(task.id, value, task)}
                  >
                    <SelectTrigger className="h-7 w-auto border border-border/50 bg-background/60 text-[10px] pl-1.5 pr-1 py-0.5 gap-0.5 [&>span]:line-clamp-none [&_svg]:h-3 [&_svg]:w-3 [&_svg]:flex-shrink-0">
                      <SelectValue className="flex-1 min-w-0">
                        <div className="flex items-center whitespace-nowrap text-[10px]">
                          <StatusBadge status={task.status} />
                        </div>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {isAdmin ? (
                        <>
                          <SelectItem value="Not Started">
                            <StatusBadge status="Not Started" />
                          </SelectItem>
                          <SelectItem value="In-progress">
                            <StatusBadge status="In-progress" />
                          </SelectItem>
                          <SelectItem value="In Review">
                            <StatusBadge status="In Review" />
                          </SelectItem>
                          <SelectItem value="Completed" disabled={isMissed(task) && !canMarkMissedComplete}>
                            <StatusBadge status="Completed" />
                          </SelectItem>
                        </>
                      ) : isTaskCreator ? (
                        // For task creators: only allow "Not Started" and "Completed"
                        <>
                          <SelectItem value="Not Started">
                            <StatusBadge status="Not Started" />
                          </SelectItem>
                          <SelectItem value="Completed" disabled={isMissed(task) && !canMarkMissedComplete}>
                            <StatusBadge status="Completed" />
                          </SelectItem>
                        </>
                      ) : (
                        <SelectItem value="Completed" disabled={isMissed(task) && !canMarkMissedComplete}>
                          <StatusBadge status="Completed" />
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="flex justify-end">
                    <StatusBadge status={task.status} />
                  </div>
                )}
                <div className="flex items-center gap-1 text-[10px] bg-muted/40 rounded-md px-1.5 py-0.5 font-medium">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <span>{typeof task.estimatedDuration === 'number' ? `${task.estimatedDuration}d` : task.estimatedDuration}</span>
                </div>
              </div>
            </div>

            {/* Title and Content Section */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-2 mb-1">
                  <div className="flex-1 min-w-0">
                    {editingTitleId === task.id ? (
                      <input
                        className="w-full px-2 py-1 border rounded-md text-sm"
                        value={titleDraft}
                        onChange={(e) => setTitleDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEditTitle(task.id);
                          if (e.key === 'Escape') cancelEditTitle();
                        }}
                        onBlur={() => saveEditTitle(task.id)}
                        autoFocus
                      />
                    ) : (
                      <div>
                        <h3 className={`text-sm leading-snug line-clamp-2 ${task.starred ? 'font-bold' : 'font-semibold'}`}>{task.task}</h3>
                        {getClientName(task) && (
                          <div className="text-xs text-muted-foreground mt-0.5">
                            ({getClientName(task)})
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                    {onUpdateTitleAndDue && (
                      editingTitleId === task.id ? (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-green-600 hover:text-green-700" onClick={() => saveEditTitle(task.id)}>
                            <Check className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive" onClick={cancelEditTitle}>
                            <X className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <Button variant="ghost" size="icon" className="h-6 w-6 flex-shrink-0" onClick={() => beginEditTitle(task)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      )
                    )}
                </div>
                <div className="flex items-start gap-2 mb-1">
                  <div className="flex-1 min-w-0">
                    {editingDescId === task.id ? (
                      <Textarea
                        value={descDraft}
                        onChange={(e) => setDescDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') cancelEditDesc();
                        }}
                        onBlur={() => saveEditDesc(task.id)}
                        className="text-xs min-h-[60px]"
                        autoFocus
                      />
                    ) : (
                      <p className="text-xs text-muted-foreground line-clamp-3">
                        {task.description}
                      </p>
                    )}
                  </div>
                  {onUpdateDescription && canEditDescription && (
                    editingDescId === task.id ? (
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-green-600 hover:text-green-700" onClick={() => saveEditDesc(task.id)}>
                          <Check className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive" onClick={cancelEditDesc}>
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <Button variant="ghost" size="icon" className="h-6 w-6 flex-shrink-0" onClick={() => beginEditDesc(task)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                    )
                  )}
                </div>
                {task.comments && (
                  <p className="text-[11px] text-muted-foreground/80">
                    <span className="font-medium">Comment:</span> {task.comments}
                  </p>
                )}
              </div>
            </div>

            {(task.createdDate || task.dueDate || task.createdAt || task.completedAt) && (
              <div className="flex flex-col gap-1.5 text-[10px] text-muted-foreground pt-2 border-t border-border/40">
                <div className="flex items-center justify-between">
                  {task.createdDate && (
                    <div className="flex flex-col">
                      <span>Created: {new Date(task.createdDate).toLocaleDateString()}</span>
                      {task.createdAt && (
                        <span className="text-[9px] text-muted-foreground/60">
                          {formatPakistanTimeShort(task.createdAt)} PKT
                        </span>
                      )}
                    </div>
                  )}
                  <div className="flex flex-col text-right">
                    {editingDueId === task.id && onUpdateTitleAndDue ? (
                      <div className="flex items-center gap-1 justify-end">
                        <input
                          type="date"
                          className="h-7 px-2 py-1 border rounded-md text-[11px]"
                          value={dueDraft}
                          onChange={(e) => setDueDraft(e.target.value)}
                        />
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-green-600 hover:text-green-700" onClick={() => saveEditDue(task.id)}>
                          <Check className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive" onClick={cancelEditDue}>
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <span className="font-medium text-foreground">Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '-'}</span>
                        {onUpdateTitleAndDue && (
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => beginEditDue(task)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    )}
                    {task.status === 'Completed' && task.completedAt && (
                      <span className="text-[9px] text-green-600 font-medium">
                        ✓ Completed: {formatPakistanTimeShort(task.completedAt)} PKT
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleStar?.(task.id)}
                  className={`transition-all duration-300 hover:scale-125 ${task.starred ? 'text-yellow-500' : 'text-muted-foreground hover:text-yellow-500'}`}
                >
                  <Star className={`w-4 h-4 ${task.starred ? 'fill-yellow-500' : ''}`} />
                </button>
              </div>
              <div className="flex items-center gap-2">
                {showDuplicate && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => (isAdmin && onDuplicateTask ? onDuplicateTask(task.id) : openDuplicateModal(task))}
                    className="h-7 w-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    title="Duplicate task"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </Button>
                )}
                {(isAdmin || canChangeAssignee) && onAssignedToChange ? (
                  <Select
                    value={task.assignedTo || "unassigned"}
                    onValueChange={(value) => {
                      if (value !== "unassigned") {
                        // For single selection (keeping existing behavior for now)
                        onAssignedToChange(task.id, formatAssigneesForUpdate([value]));
                      }
                    }}
                  >
                    <SelectTrigger className="h-8 w-auto border-0 bg-transparent hover:bg-accent/10 transition-colors text-xs">
                      <SelectValue>
                        {(() => {
                          const assignees = parseAssignees(task.assignedTo);
                          if (assignees.length === 0) {
                            return (
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <User className="w-3.5 h-3.5" />
                                <span>Assign</span>
                              </div>
                            );
                          } else if (assignees.length === 1) {
                            return (
                              <div className="flex items-center gap-1.5">
                                <Avatar className="w-5 h-5 border border-primary/20">
                                  <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                                    {getInitials(assignees[0])}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="font-medium truncate max-w-[80px]">{assignees[0]}</span>
                              </div>
                            );
                          } else if (assignees.length === 2) {
                            return (
                              <div className="flex flex-col gap-0.5">
                                <div className="flex items-center gap-1">
                                  <Avatar className="w-4 h-4 border border-primary/20">
                                    <AvatarFallback className="bg-primary/10 text-primary text-[8px] font-semibold">
                                      {getInitials(assignees[0])}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="font-medium text-[9px] truncate max-w-[60px]">{assignees[0]}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Avatar className="w-4 h-4 border border-primary/20">
                                    <AvatarFallback className="bg-primary/10 text-primary text-[8px] font-semibold">
                                      {getInitials(assignees[1])}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="font-medium text-[9px] truncate max-w-[60px]">{assignees[1]}</span>
                                </div>
                              </div>
                            );
                          } else {
                            return (
                              <div className="flex items-center gap-1.5">
                                <div className="flex -space-x-1">
                                  {assignees.slice(0, 2).map((assignee, index) => (
                                    <Avatar key={index} className="w-5 h-5 border border-background" title={assignee}>
                                      <AvatarFallback className="bg-primary/10 text-primary text-[9px] font-semibold">
                                        {getInitials(assignee)}
                                      </AvatarFallback>
                                    </Avatar>
                                  ))}
                                  {assignees.length > 2 && (
                                    <Avatar className="w-5 h-5 border border-background" title={assignees.slice(2).join(', ')}>
                                      <AvatarFallback className="bg-muted text-muted-foreground text-[9px]">
                                        +{assignees.length - 2}
                                      </AvatarFallback>
                                    </Avatar>
                                  )}
                                </div>
                                <div className="flex flex-col">
                                  <span className="font-medium text-[10px] leading-tight" title={assignees.join(', ')}>
                                    {assignees.slice(0, 2).join(', ')}
                                  </span>
                                  {assignees.length > 2 && (
                                    <span className="text-[9px] text-muted-foreground leading-tight">
                                      +{assignees.length - 2} more
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          }
                        })()}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">
                        <div className="flex items-center gap-2 text-muted-foreground text-xs">
                          <User className="w-3.5 h-3.5" />
                          <span>Unassigned</span>
                        </div>
                      </SelectItem>
                      {assignees.map((assignee) => (
                        <SelectItem key={assignee} value={assignee}>
                          <div className="flex items-center gap-2 text-xs">
                            <Avatar className="w-5 h-5 border border-primary/20">
                              <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                                {getInitials(assignee)}
                              </AvatarFallback>
                            </Avatar>
                            <span>{assignee}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (() => {
                  const assignees = parseAssignees(task.assignedTo);
                  if (assignees.length === 0) {
                    return <span className="text-xs text-muted-foreground px-2">-</span>;
                  } else if (assignees.length === 1) {
                    return (
                      <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-accent/5">
                        <Avatar className="w-6 h-6 border border-primary/20">
                          <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                            {getInitials(assignees[0])}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-xs font-medium truncate max-w-[80px]">{assignees[0]}</span>
                      </div>
                    );
                  } else if (assignees.length === 2) {
                    return (
                      <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-accent/5">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1">
                            <Avatar className="w-4 h-4 border border-primary/20">
                              <AvatarFallback className="bg-primary/10 text-primary text-[8px] font-semibold">
                                {getInitials(assignees[0])}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-[9px] font-medium truncate max-w-[60px]">{assignees[0]}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Avatar className="w-4 h-4 border border-primary/20">
                              <AvatarFallback className="bg-primary/10 text-primary text-[8px] font-semibold">
                                {getInitials(assignees[1])}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-[9px] font-medium truncate max-w-[60px]">{assignees[1]}</span>
                          </div>
                        </div>
                      </div>
                    );
                  } else {
                    return (
                      <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-accent/5">
                        <div className="flex -space-x-1">
                          {assignees.slice(0, 2).map((assignee, index) => (
                            <Avatar key={index} className="w-5 h-5 border border-background" title={assignee}>
                              <AvatarFallback className="bg-primary/10 text-primary text-[9px] font-semibold">
                                {getInitials(assignee)}
                              </AvatarFallback>
                            </Avatar>
                          ))}
                          {assignees.length > 2 && (
                            <Avatar className="w-5 h-5 border border-background" title={assignees.slice(2).join(', ')}>
                              <AvatarFallback className="bg-muted text-muted-foreground text-[9px]">
                                +{assignees.length - 2}
                              </AvatarFallback>
                            </Avatar>
                          )}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] font-medium leading-tight" title={assignees.join(', ')}>
                            {assignees.slice(0, 2).join(', ')}
                          </span>
                          {assignees.length > 2 && (
                            <span className="text-[9px] text-muted-foreground leading-tight">
                              +{assignees.length - 2} more
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  }
                })()}
              </div>

              {isAdmin && onDeleteTask && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeleteTaskId(task.id)}
                  className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <AlertDialog open={deleteTaskId !== null} onOpenChange={(open) => !open && setDeleteTaskId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Task</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this task? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteTaskId && onDeleteTask) {
                  onDeleteTask(deleteTaskId);
                  setDeleteTaskId(null);
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Duplicate and Edit Dialog for task creators */}
      <Dialog open={dupModalFor !== null} onOpenChange={(o) => !o && setDupModalFor(null)}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Duplicate Task</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Title</label>
              <Input value={dupTitle} onChange={(e) => setDupTitle(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Description</label>
              <Textarea rows={3} value={dupDescription} onChange={(e) => setDupDescription(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Created Date</label>
                <Input type="date" value={dupCreated} onChange={(e) => setDupCreated(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Due Date</label>
                <Input type="date" value={dupDue} onChange={(e) => setDupDue(e.target.value)} />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">Note: Created date is automatically set to today. You can adjust both dates during duplication. Admins can edit later as needed.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDupModalFor(null)} disabled={dupSubmitting}>Cancel</Button>
            <Button onClick={submitDuplicate} disabled={dupSubmitting || !dupTitle.trim()}>Duplicate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Task Detail Modal */}
      <TaskDetailModal 
        task={selectedTask}
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        onUpdate={() => {
          setDetailModalOpen(false);
          // Parent components will refresh on their own
        }}
      />
    </div>
  );
};
