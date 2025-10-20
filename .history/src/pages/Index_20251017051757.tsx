import { useState, useMemo, useEffect, useTransition, useDeferredValue, useRef } from "react";
import { TaskTable } from "@/components/TaskTable";
import { ProgressStats } from "@/components/ProgressStats";
import { FilterBar } from "@/components/FilterBar";
import { AddTaskDialog } from "@/components/AddTaskDialog";
import { AddClientDialog } from "@/components/AddClientDialog";
import { ProjectAssets } from "@/components/ProjectAssets";
import { ManageCategories } from "@/components/ManageCategories";
import { ManageAssignees } from "@/components/ManageAssignees";
import { UserManagement } from "@/components/UserManagement";
import { PermissionsSettings } from "@/components/PermissionsSettings";
import { AppSettings } from "@/components/AppSettings";
import { FileBarChart, Building, FlaskConical, Trash2, LogOut, Power, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, User, Settings, Shield, Users, Users2, Tag } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useClientTasks } from "@/hooks/useClientTasks";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import napolloLogo from "@/assets/napollo-logo.webp";
import { toast } from "@/hooks/use-toast";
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

const IndexContent = ({ user, profile, hasPermission, hasSpecificPermission, handleLogout }: {
  user: any;
  profile: any;
  hasPermission: (permission: string) => boolean;
  hasSpecificPermission: (permissionKey: string) => boolean;
  handleLogout: () => void;
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [dateField, setDateField] = useState<'created' | 'due'>('created');
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [showDeleteClientDialog, setShowDeleteClientDialog] = useState(false);
  const { clientLayout } = useTheme();

  const navigate = useNavigate();

  const {
    clients,
    selectedClientId,
    currentClient,
    tasks,
    categories,
    
    addTask,
    updateTaskStatus,
    updateTaskAssignee,
    updateTaskTitleAndDue,
    updateTaskDescription,
    deleteTask,
    switchClient,
    addClient,
    deleteClient,
    addCategory,
    deleteCategory,
    toggleTaskStar,
    duplicateTask,
    duplicateTaskWithEdit,
  } = useClientTasks();

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [page, setPage] = useState<number>(1);
  const pageSize = 10;
  const [isSwitchingClient, startSwitchTransition] = useTransition();
  const categoryTabsRef = useRef<HTMLDivElement>(null);
  const clientListRef = useRef<HTMLDivElement>(null);
  const [showScrollUp, setShowScrollUp] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);

  // Calculate notification badge count (In-progress + In Review) for each client
  const getClientNotificationCount = (clientId: string): number => {
    if (clientId === 'all') {
      // For "All Clients", count all in-progress and in review tasks
      return tasks.filter(task => 
        task.status === 'In-progress' || task.status === 'In Review'
      ).length;
    }
    
    // For specific client, count their in-progress and in review tasks
    const client = clients.find(c => c.id === clientId);
    if (!client) return 0;
    
    return client.tasks.filter(task => 
      task.status === 'In-progress' || task.status === 'In Review'
    ).length;
  };

  // Scroll category tabs left or right
  const scrollCategoryTabs = (direction: 'left' | 'right') => {
    if (categoryTabsRef.current) {
      const scrollAmount = 300;
      const newScrollLeft = direction === 'left' 
        ? categoryTabsRef.current.scrollLeft - scrollAmount
        : categoryTabsRef.current.scrollLeft + scrollAmount;
      
      categoryTabsRef.current.scrollTo({
        left: newScrollLeft,
        behavior: 'smooth'
      });
    }
  };

  // Scroll client list up or down
  const scrollClientList = (direction: 'up' | 'down') => {
    if (clientListRef.current) {
      const scrollAmount = 200;
      const newScrollTop = direction === 'up'
        ? clientListRef.current.scrollTop - scrollAmount
        : clientListRef.current.scrollTop + scrollAmount;
      
      clientListRef.current.scrollTo({
        top: newScrollTop,
        behavior: 'smooth'
      });
    }
  };

  // Check if client list is scrollable and update arrow visibility
  const checkClientListScroll = () => {
    if (clientListRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = clientListRef.current;
      
      // Show up arrow if scrolled down
      setShowScrollUp(scrollTop > 10);
      
      // Show down arrow if there's more content below
      setShowScrollDown(scrollTop < scrollHeight - clientHeight - 10);
    }
  };

  // Check scroll on mount and when clients change
  useEffect(() => {
    if (clientLayout === 'sidebar') {
      checkClientListScroll();
      
      // Add scroll listener
      const listElement = clientListRef.current;
      if (listElement) {
        listElement.addEventListener('scroll', checkClientListScroll);
        return () => listElement.removeEventListener('scroll', checkClientListScroll);
      }
    }
  }, [clientLayout, clients]);

  // Defer expensive filter inputs to keep UI responsive
  const dSearch = useDeferredValue(searchQuery);
  const dStatus = useDeferredValue(selectedStatus);
  const dCategory = useDeferredValue(selectedCategory);
  const dTasks = useDeferredValue(tasks);

  const handleDeleteClient = () => {
    if (clients.length <= 1) {
      toast({
        title: "Error",
        description: "Cannot delete the last client",
        variant: "destructive",
      });
      setShowDeleteClientDialog(false);
      return;
    }

    deleteClient(selectedClientId);
    setShowDeleteClientDialog(false);
    toast({
      title: "Success",
      description: "Client deleted successfully",
    });
  };

  const filteredTasks = useMemo(() => {
    // Helper to check if a task is missed (overdue and not completed)
    const isMissed = (task: typeof dTasks[number]) => {
      if (!task.dueDate) return false;
      // Normalize to local midnight to avoid timezone off-by-one
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const [y, m, d] = task.dueDate.split('-').map(Number);
      const due = new Date(y, (m || 1) - 1, d || 1);
      return due < today && task.status !== "Completed";
    };

    const filtered = dTasks.filter((task) => {
      const matchesCategory = dCategory === "All" ? true : task.category === dCategory;

      const matchesSearch =
        task.task.toLowerCase().includes(dSearch.toLowerCase()) ||
        task.description.toLowerCase().includes(dSearch.toLowerCase()) ||
        (task.assignedTo && task.assignedTo.toLowerCase().includes(dSearch.toLowerCase()));

      const matchesStatus =
        dStatus === "All" ? true :
        dStatus === "Remaining" ? task.status !== "Completed" :
        dStatus === "Missed" ? isMissed(task) :
        task.status === dStatus;

      // Date filters: inclusive range if from/to provided (exact date input hidden)
      const getField = (t: typeof dTasks[number]) => (dateField === 'created' ? t.createdDate : t.dueDate) || '';
      const fieldValue = getField(task);
      const inRange = (() => {
        if (!fromDate && !toDate) return true;
        if (!fieldValue) return false;
        const gte = fromDate ? fieldValue >= fromDate : true;
        const lte = toDate ? fieldValue <= toDate : true;
        return gte && lte;
      })();

      const matchesDate = inRange;

      return matchesCategory && matchesSearch && matchesStatus && matchesDate;
    });

    // Sort: newest created first; then by due date (newest first); keep starred ahead when equal
    const parseYmd = (dateStr?: string) => {
      if (!dateStr) return 0;
      const [y, m, d] = dateStr.split('-').map(Number);
      return new Date(y || 0, (m || 1) - 1, d || 1).getTime();
    };
    const getCreatedTime = (t: typeof dTasks[number]) => {
      // Prefer precise createdAt timestamp if available, else createdDate (YYYY-MM-DD)
      if (t.createdAt) {
        const ts = Date.parse(t.createdAt);
        return isNaN(ts) ? 0 : ts;
      }
      return parseYmd(t.createdDate);
    };
    const getDueTime = (t: typeof dTasks[number]) => parseYmd(t.dueDate);

    return filtered.sort((a, b) => {
      // FIRST: Starred tasks always on top
      if (a.starred && !b.starred) return -1;
      if (!a.starred && b.starred) return 1;

      // THEN: Sort by created date (newest first)
      const ca = getCreatedTime(a);
      const cb = getCreatedTime(b);
      if (cb !== ca) return cb - ca; // newer created first

      // FINALLY: Sort by due date (newest first)
      const da = getDueTime(a);
      const db = getDueTime(b);
      if (db !== da) return db - da; // newer due first

      return 0;
    });
  }, [dSearch, dStatus, dCategory, dTasks, fromDate, toDate, dateField]);

  // Pagination computations
  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / pageSize));
  const pagedTasks = useMemo(() => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return filteredTasks.slice(start, end);
  }, [filteredTasks, page]);

  // Reset to first page when filters or client/category change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, selectedStatus, selectedCategory, fromDate, toDate, dateField, selectedClientId]);

  // Render pagination with page numbers and ellipsis
  const PaginationControls = ({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) => {
    const getItems = (): (number | string)[] => {
      const items: (number | string)[] = [];
      if (totalPages <= 7) {
        for (let i = 1; i <= totalPages; i++) items.push(i);
        return items;
      }
      const add = (v: number | string) => items.push(v);
      add(1);
      if (page > 4) add('…');
      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);
      for (let i = start; i <= end; i++) add(i);
      if (page < totalPages - 3) add('…');
      add(totalPages);
      return items;
    };

    const items = getItems();
    return (
      <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onChange(Math.max(1, page - 1))}
        >
          Previous
        </Button>
        {items.map((it, idx) =>
          typeof it === 'number' ? (
            <Button
              key={`${it}-${idx}`}
              variant={it === page ? 'default' : 'outline'}
              size="sm"
              onClick={() => onChange(it)}
            >
              {it}
            </Button>
          ) : (
            <span key={`dots-${idx}`} className="px-2 text-muted-foreground">{it}</span>
          )
        )}
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onChange(Math.min(totalPages, page + 1))}
        >
          Next
        </Button>
      </div>
    );
  };

  const categoryTasks = useMemo(() => {
    return selectedCategory === "All" ? tasks : tasks.filter(task => task.category === selectedCategory);
  }, [tasks, selectedCategory]);

  // Compute overdue (missed) tasks for the current client regardless of filters
  const missedTasksForClient = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isMissed = (t: typeof tasks[number]) => {
      if (!t.dueDate) return false;
      const [y, m, d] = t.dueDate.split('-').map(Number);
      const due = new Date(y, (m || 1) - 1, d || 1);
      return due < today && t.status !== "Completed";
    };
    const list = tasks.filter(isMissed);
    // Sort: starred tasks first, then by earliest due date
    return list.sort((a, b) => {
      // FIRST: Starred tasks always on top
      if (a.starred && !b.starred) return -1;
      if (!a.starred && b.starred) return 1;
      
      // THEN: Sort by due date (earliest first)
      const aDateParts = (a.dueDate || '').split('-').map(Number);
      const bDateParts = (b.dueDate || '').split('-').map(Number);
      const aDate = new Date(aDateParts[0] || 0, (aDateParts[1] || 1) - 1, aDateParts[2] || 1).getTime();
      const bDate = new Date(bDateParts[0] || 0, (bDateParts[1] || 1) - 1, bDateParts[2] || 1).getTime();
      if (aDate !== bDate) return aDate - bDate;
      
      return 0;
    });
  }, [tasks]);

  const getClientIcon = (clientId: string) => {
    switch (clientId) {
      case "napollo":
        return Building;
      case "omnibiotics":
        return FlaskConical;
      default:
        return Building;
    }
  };

  // Top client tabs: compute columns to aim for two neat rows
  const clientColumns = Math.max(1, Math.ceil((clients?.length || 1) / 2));

  const handleSwitchClient = (id: string) => {
    startSwitchTransition(() => {
      switchClient(id);
    });
  };

  // Use granular permissions with fallback to role-based permissions
  const canAddTask = hasSpecificPermission('add_task') || hasPermission('task_creator');
  const canAddClient = hasSpecificPermission('add_client') || hasPermission('limited_admin');
  const canDeleteClient = hasSpecificPermission('delete_client') || hasPermission('full_admin');
  const canManageUsers = hasSpecificPermission('manage_users') || hasPermission('full_admin');
  const canManageCategories = hasSpecificPermission('manage_categories') || hasPermission('limited_admin');
  const canChangeStatus = hasSpecificPermission('change_status') || hasPermission('viewer');
  // Change assignees - controlled by toggle, full admin always has access
  const canChangeAssignedTo = hasSpecificPermission('change_assigned_to') || hasPermission('full_admin');
  // Edit title - controlled by toggle, full admin always has access
  const canEditTaskTitle = hasSpecificPermission('edit_task_title') || hasPermission('full_admin');
  // Edit description - controlled by toggle, full admin always has access
  const canEditTaskDescription = hasSpecificPermission('edit_task_description') || hasPermission('full_admin');
  const canDeleteTask = hasSpecificPermission('delete_task');
  const canAddAssets = hasSpecificPermission('add_assets');
  const canDeleteAssets = hasSpecificPermission('delete_assets');
  const canAddComments = hasSpecificPermission('add_comments');
  
  // Editing is allowed if can edit title or description
  const canEditTask = canEditTaskTitle || canEditTaskDescription;
  // Title/Due editing
  const canEditTitleDue = canEditTaskTitle;
  const headerClientName = selectedClientId === 'all' ? 'All Clients' : currentClient?.name;

  // Expose the duplicate-with-edit for task creators (used by TaskTable modal)
  useEffect(() => {
    (window as any).__duplicateTaskWithEdit = async (taskId: number, overrides: { task: string; description: string; dueDate?: string | null }) => {
      if (selectedClientId === 'all') {
        toast({ title: 'Not allowed in All Clients', description: 'Switch to a specific client to duplicate.' });
        return;
      }
      await duplicateTaskWithEdit(taskId, overrides);
    };
    return () => {
      delete (window as any).__duplicateTaskWithEdit;
    };
  }, [duplicateTaskWithEdit, selectedClientId]);

  return (
  <div className="min-h-screen bg-background w-full max-w-full overflow-x-hidden flex">
    {/* Sidebar for Client Layout */}
    {clientLayout === 'sidebar' && (
      <aside className="hidden sm:block w-64 border-r border-border bg-card/50 backdrop-blur-sm h-screen fixed top-0 left-0 z-50">
        <div className="h-full flex flex-col">
          {/* Logo Header at Top */}
          <div className="p-4 border-b border-border bg-gradient-to-br from-primary/10 to-accent/10 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-1.5 bg-gradient-to-br from-primary/20 to-accent/20 rounded-xl">
                <img src={napolloLogo} alt="Napollo Logo" className="w-8 h-8 object-contain" />
              </div>
              <div>
                <h1 className="text-base font-bold leading-tight">Napollo Project CRM</h1>
                <p className="text-[10px] text-muted-foreground">
                  Task Management System
                </p>
              </div>
            </div>
          </div>
          
          {/* Clients Header */}
          <div className="p-3 border-b border-border bg-card flex-shrink-0">
            <h2 className="text-sm font-semibold flex items-center gap-2 text-muted-foreground uppercase tracking-wide">
              <Building className="w-4 h-4" />
              Clients
            </h2>
          </div>
          
          {/* Scrollable Client List Container - with relative positioning for arrows */}
          <div className="flex-1 relative overflow-hidden">
            {/* Scroll Up Arrow */}
            {showScrollUp && (
              <button
                onClick={() => scrollClientList('up')}
                className="absolute top-2 left-1/2 -translate-x-1/2 z-20 bg-background/60 backdrop-blur-sm border border-border/50 text-foreground p-1 rounded-full shadow-md hover:bg-accent/70 transition-all opacity-60 hover:opacity-100"
                aria-label="Scroll up"
              >
                <ChevronUp className="w-3 h-3" />
              </button>
            )}
            
            {/* Scrollable Client List */}
            <nav 
              ref={clientListRef}
              className="h-full overflow-y-auto overflow-x-hidden p-2 space-y-1 scroll-smooth sidebar-scroll"
              style={{ scrollbarWidth: 'thin' }}
            >
              {/* All Clients Option */}
              <button
                onClick={() => handleSwitchClient('all')}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg transition-all relative ${
                  selectedClientId === 'all'
                    ? 'bg-gradient-to-r from-primary to-accent text-white shadow-md'
                    : 'hover:bg-accent/50 text-foreground'
                }`}
              >
                <Building className="w-4 h-4 flex-shrink-0" />
                <span className="font-medium text-sm flex-1 text-left">All Clients</span>
                {(() => {
                  const count = getClientNotificationCount('all');
                  return count > 0 ? (
                    <span className="flex-shrink-0 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                      {count}
                    </span>
                  ) : null;
                })()}
              </button>
              
              {/* Client List */}
              {clients.map((client) => {
                const Icon = getClientIcon(client.id);
                const notificationCount = getClientNotificationCount(client.id);
                return (
                  <button
                    key={client.id}
                    onClick={() => handleSwitchClient(client.id)}
                    className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg transition-all relative ${
                      selectedClientId === client.id
                        ? 'bg-gradient-to-r from-primary to-accent text-white shadow-md'
                        : 'hover:bg-accent/50 text-foreground'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="font-medium text-sm truncate flex-1 text-left">{client.name}</span>
                    {notificationCount > 0 && (
                      <span className="flex-shrink-0 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                        {notificationCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            
            {/* Scroll Down Arrow */}
            {showScrollDown && (
              <button
                onClick={() => scrollClientList('down')}
                className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 bg-background/60 backdrop-blur-sm border border-border/50 text-foreground p-1 rounded-full shadow-md hover:bg-accent/70 transition-all opacity-60 hover:opacity-100"
                aria-label="Scroll down"
              >
                <ChevronDown className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </aside>
    )}
    
    {/* Main Content Area */}
    <div className={`flex-1 min-w-0 ${clientLayout === 'sidebar' ? 'sm:ml-64' : ''}`}>
  {/* Header (removed sticky positioning as requested) */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm w-full">
        <div className="container mx-auto px-3 xs:px-4 py-3 sm:py-5 max-w-full">
          <div className="flex flex-col gap-3 sm:gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
              {/* Hide logo when sidebar is active on desktop */}
              {clientLayout !== 'sidebar' && (
                <div className="flex items-center gap-3">
                  <div className="p-1.5 sm:p-2 bg-gradient-to-br from-primary/20 to-accent/20 rounded-xl">
                    <img src={napolloLogo} alt="Napollo Logo" className="w-7 h-7 sm:w-10 sm:h-10 object-contain" />
                  </div>
                  <div>
                    <h1 className="text-lg sm:text-2xl font-bold leading-snug">Napollo Project CRM</h1>
                    <p className="text-[11px] sm:text-sm text-muted-foreground">
                      Task Management System
                    </p>
                  </div>
                </div>
              )}
              <div className="flex gap-1.5 w-full sm:w-auto flex-wrap items-center">
                <Button
                  variant="outline"
                  onClick={() => navigate("/reports")}
                  className="gap-1 h-6 text-[11px] px-1.5"
                  size="sm"
                >
                  <FileBarChart className="w-3 h-3" />
                  <span className="hidden sm:inline">Reports</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate("/all-tasks")}
                  className="gap-1 h-6 text-[11px] px-1.5"
                  size="sm"
                >
                  <span className="hidden sm:inline">All Tasks</span>
                  <span className="sm:hidden">All</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate("/assignee-tasks")}
                  className="gap-1 h-6 text-[11px] px-1.5"
                  size="sm"
                >
                  <span className="hidden sm:inline">Assignee Tasks</span>
                  <span className="sm:hidden">Assignees</span>
                </Button>
                {canDeleteClient && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDeleteClientDialog(true)}
                    className="gap-1 h-6 text-[11px] px-1.5 text-destructive hover:text-destructive hover:bg-destructive/10"
                    disabled={clients.length <= 1}
                  >
                    <Trash2 className="w-3 h-3" />
                    <span className="hidden sm:inline">Delete Client</span>
                    <span className="sm:hidden">Delete</span>
                  </Button>
                )}
                {canAddClient && (
                  <AddClientDialog onAddClient={addClient} />
                )}
                {canAddTask && (
                  <AddTaskDialog 
                    onAddTask={(task, clientId) => 
                      addTask(task, clientId).then(() => setPage(1))
                    } 
                    clientName={currentClient?.name} 
                    clients={clients.map(c => ({ id: c.id, name: c.name }))}
                    selectedClientId={selectedClientId}
                    categories={categories}
                    // provide current tab category to preselect in the form
                    // (AddTaskDialog will keep it in sync only on open)
                    currentCategory={selectedCategory}
                  />
                )}
                
                {/* Profile Dropdown Menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 h-7 px-2"
                    >
                      <User className="w-4 h-4" />
                      <span className="hidden lg:inline text-xs">{profile.full_name}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium">{profile.full_name}</p>
                        <p className="text-xs text-muted-foreground capitalize">{profile.role}</p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    
                    {/* Settings - rendered as its own dialog */}
                    <div className="px-2 py-1.5">
                      <AppSettings />
                    </div>
                    
                    {/* Permissions Settings - Only for users who can manage */}
                    {canManageUsers && (
                      <div className="px-2 py-1.5">
                        <PermissionsSettings />
                      </div>
                    )}
                    
                    {/* Manage Users - Only for users who can manage */}
                    {canManageUsers && (
                      <div className="px-2 py-1.5">
                        <UserManagement />
                      </div>
                    )}
                    
                    {/* Manage People (Assignees) */}
                    {canManageCategories && (
                      <div className="px-2 py-1.5">
                        <ManageAssignees isAdmin={true} />
                      </div>
                    )}
                    
                    {/* Manage Categories */}
                    {canManageCategories && (
                      <div className="px-2 py-1.5">
                        <ManageCategories
                          categories={categories}
                          onAddCategory={addCategory}
                          onDeleteCategory={deleteCategory}
                        />
                      </div>
                    )}
                    
                    <DropdownMenuSeparator />
                    
                    {/* Logout */}
                    <DropdownMenuItem
                      onClick={handleLogout}
                      className="text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950/20 cursor-pointer"
                    >
                      <Power className="w-4 h-4 mr-2" />
                      Logout
                    </DropdownMenuItem>
                    >
                      <Power className="w-4 h-4 mr-2" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Client Selection - Only show in horizontal mode */}
      {clientLayout === 'horizontal' && (
      <div className="border-b border-border bg-gradient-to-r from-primary/5 to-accent/5 w-full">
        <div className="container mx-auto px-3 xs:px-4 py-2 max-w-full">
          {/* Mobile: Client Select Dropdown */}
          <div className="sm:hidden">
            <Select value={selectedClientId} onValueChange={handleSwitchClient}>
              <SelectTrigger className="w-full h-11 bg-background/80 border border-border/60 rounded-lg shadow-sm">
                <SelectValue>
                  {(() => {
                    if (selectedClientId === "all") {
                      return (
                        <div className="flex items-center gap-2">
                          <Building className="w-4 h-4 text-primary/90" />
                          <span className="font-medium text-sm">All Clients</span>
                        </div>
                      );
                    }
                    const selectedClient = clients.find(c => c.id === selectedClientId);
                    if (selectedClient) {
                      const Icon = getClientIcon(selectedClient.id);
                      return (
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-primary/90" />
                          <span className="font-medium text-sm">{selectedClient.name}</span>
                        </div>
                      );
                    }
                    return <span>Select Client</span>;
                  })()}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4 text-primary/90" />
                    <span className="font-medium flex-1">All Clients</span>
                    {(() => {
                      const count = getClientNotificationCount('all');
                      return count > 0 ? (
                        <span className="ml-2 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                          {count}
                        </span>
                      ) : null;
                    })()}
                  </div>
                </SelectItem>
                {clients.map((client) => {
                  const Icon = getClientIcon(client.id);
                  const notificationCount = getClientNotificationCount(client.id);
                  return (
                    <SelectItem key={client.id} value={client.id}>
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4 text-primary/90" />
                        <span className="font-medium flex-1">{client.name}</span>
                        {notificationCount > 0 && (
                          <span className="ml-2 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                            {notificationCount}
                          </span>
                        )}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Desktop: Client Tabs */}
          <div className="hidden sm:block">
            <Tabs value={selectedClientId} onValueChange={handleSwitchClient} className="w-full">
              <TabsList
                className="bg-transparent border-0 h-auto p-0 w-full"
                style={{ display: 'grid', gap: '0.375rem', gridTemplateColumns: `repeat(${clientColumns}, minmax(0, 1fr))` }}
              >
                <TabsTrigger
                  key="all-clients"
                  value="all"
                  title="All Clients"
                  className="w-full justify-center items-center data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-white data-[state=active]:ring-1 data-[state=active]:ring-primary/50 data-[state=active]:shadow bg-background/80 hover:bg-background/90 rounded-md border border-border/60 data-[state=active]:border-transparent px-2 py-1 gap-1 shadow-sm font-medium text-xs sm:text-[11px] text-foreground/90 transition-all duration-150 h-9 sm:h-8 touch-manipulation overflow-visible focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 relative"
                >
                  <Building className="w-3 h-3 text-primary/90" />
                  <span className="truncate">All Clients</span>
                  {(() => {
                    const count = getClientNotificationCount('all');
                    return count > 0 ? (
                      <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center shadow-md">
                        {count}
                      </span>
                    ) : null;
                  })()}
                </TabsTrigger>
                {clients.map((client) => {
                  const Icon = getClientIcon(client.id);
                  const notificationCount = getClientNotificationCount(client.id);
                  return (
                    <TabsTrigger
                      key={client.id}
                      value={client.id}
                      title={client.name}
                      className="w-full justify-center items-center data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-white data-[state=active]:ring-1 data-[state=active]:ring-primary/50 data-[state=active]:shadow bg-background/80 hover:bg-background/90 rounded-md border border-border/60 data-[state=active]:border-transparent px-2 py-1 gap-1 shadow-sm font-medium text-xs sm:text-[11px] text-foreground/90 transition-all duration-150 h-9 sm:h-8 touch-manipulation overflow-visible focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 relative"
                    >
                      <Icon className="w-3 h-3 text-primary/90" />
                      <span className="truncate">{client.name}</span>
                      {notificationCount > 0 && (
                        <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center shadow-md">
                          {notificationCount}
                        </span>
                      )}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </Tabs>
          </div>
        </div>
      </div>
      )}
      {/* End Client Selection */}

      {/* Main Content */}
  <main className="container mx-auto px-3 xs:px-4 py-6 sm:py-8 max-w-full w-full">
          <section className="space-y-6 sm:space-y-8 min-w-0 max-w-full">
            {isSwitchingClient && (
              <div className="h-1 w-full bg-primary/10 rounded overflow-hidden">
                <div className="h-full w-1/3 bg-primary animate-[progress_1.2s_ease-in-out_infinite]" />
              </div>
            )}
            <ProgressStats tasks={categoryTasks} clientName={headerClientName} />

            <ProjectAssets isAdmin={canAddClient} canDelete={canDeleteClient} clientId={selectedClientId} clients={clients || []} />
            
            <Tabs defaultValue="All" className="w-full" onValueChange={setSelectedCategory}>
          <div className="mb-6">
            <div className="relative flex items-center gap-2">
              {/* Left Arrow Button */}
              <Button
                variant="outline"
                size="icon"
                onClick={() => scrollCategoryTabs('left')}
                className="flex-shrink-0 h-[44px] w-[44px] bg-background/95 hover:bg-primary/10 border-2 border-primary/20 shadow-md z-10"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>

              {/* Scrollable Tabs Container */}
              <div 
                ref={categoryTabsRef}
                className="overflow-x-auto scrollbar-hide flex-1"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                <TabsList className="bg-gradient-to-r from-primary/10 to-accent/10 p-1 inline-flex min-h-[44px] w-max">
                  <TabsTrigger
                    key="All"
                    value="All"
                    className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-white text-xs sm:text-sm px-3 sm:px-4 py-2 touch-manipulation whitespace-nowrap font-semibold"
                  >
                    All
                  </TabsTrigger>
                  {categories.map((category) => (
                    <TabsTrigger
                      key={category}
                      value={category}
                      className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-white text-xs sm:text-sm px-3 sm:px-4 py-2 touch-manipulation whitespace-nowrap"
                    >
                      {category}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>

              {/* Right Arrow Button */}
              <Button
                variant="outline"
                size="icon"
                onClick={() => scrollCategoryTabs('right')}
                className="flex-shrink-0 h-[44px] w-[44px] bg-background/95 hover:bg-primary/10 border-2 border-primary/20 shadow-md z-10"
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Task Categories Content */}
          <TabsContent key="All" value="All" className="space-y-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-4">All Tasks</h2>
              <FilterBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                selectedStatus={selectedStatus}
                onStatusChange={setSelectedStatus}
                dateFilter={dateFilter}
                onDateFilterChange={setDateFilter}
                dateField={dateField}
                onDateFieldChange={setDateField}
                fromDate={fromDate}
                toDate={toDate}
                onFromDateChange={setFromDate}
                onToDateChange={setToDate}
                onClearDates={() => { setDateFilter(''); setFromDate(''); setToDate(''); }}
                hideExactDate
              />
            </div>

            {pagedTasks.length > 0 ? (
              <TaskTable
                tasks={pagedTasks}
                onStatusChange={updateTaskStatus}
                onAssignedToChange={updateTaskAssignee}
                onUpdateTitleAndDue={canEditTitleDue ? updateTaskTitleAndDue : undefined}
                onUpdateDescription={canEditTaskDescription ? updateTaskDescription : undefined}
                onDeleteTask={canDeleteClient ? deleteTask : undefined}
                onToggleStar={canEditTask ? toggleTaskStar : undefined}
                onDuplicateTask={(selectedClientId !== "all" && (canEditTask || canAddTask)) ? duplicateTask : undefined}
                isAdmin={canEditTask}
                canChangeStatus={canChangeStatus}
                canEditDescription={canEditTaskDescription}
                canChangeAssignee={canChangeAssignedTo}
                canMarkMissedComplete={canManageUsers}
                selectedClientId={selectedClientId}
                clients={clients}
              />
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground text-lg">No tasks found</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Try adjusting your filters or search query
                </p>
              </div>
            )}

            {filteredTasks.length > pageSize && (
              <PaginationControls page={page} totalPages={totalPages} onChange={setPage} />
            )}
          </TabsContent>

          {categories.map((category) => (
            <TabsContent key={category} value={category} className="space-y-6">
              <div className="mb-6">
                <h2 className="text-xl font-semibold mb-4">{category} Tasks</h2>
                <FilterBar
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  selectedStatus={selectedStatus}
                  onStatusChange={setSelectedStatus}
                  dateFilter={dateFilter}
                  onDateFilterChange={setDateFilter}
                  dateField={dateField}
                  onDateFieldChange={setDateField}
                  fromDate={fromDate}
                  toDate={toDate}
                  onFromDateChange={setFromDate}
                  onToDateChange={setToDate}
                  onClearDates={() => { setDateFilter(''); setFromDate(''); setToDate(''); }}
                  hideExactDate
                />
              </div>

              {pagedTasks.length > 0 ? (
                <TaskTable
                  tasks={pagedTasks}
                  onStatusChange={updateTaskStatus}
                  onAssignedToChange={updateTaskAssignee}
                  onUpdateTitleAndDue={canEditTitleDue ? updateTaskTitleAndDue : undefined}
                  onUpdateDescription={canEditTaskDescription ? updateTaskDescription : undefined}
                  onDeleteTask={canDeleteClient ? deleteTask : undefined}
                  onToggleStar={canEditTask ? toggleTaskStar : undefined}
                  onDuplicateTask={(selectedClientId !== "all" && (canEditTask || canAddTask)) ? duplicateTask : undefined}
                  isAdmin={canEditTask}
                  canChangeStatus={canChangeStatus}
                  canEditDescription={canEditTaskDescription}
                  canChangeAssignee={canChangeAssignedTo}
                  canMarkMissedComplete={canManageUsers}
                  selectedClientId={selectedClientId}
                  clients={clients}
                />
              ) : (
                <div className="text-center py-12">
                  <p className="text-muted-foreground text-lg">No tasks found</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Try adjusting your filters or search query
                  </p>
                </div>
              )}

              {filteredTasks.length > pageSize && (
                <PaginationControls page={page} totalPages={totalPages} onChange={setPage} />
              )}
            </TabsContent>
          ))}
            </Tabs>
          </section>
      </main>

      {/* Delete Client Alert Dialog */}
      <AlertDialog open={showDeleteClientDialog} onOpenChange={setShowDeleteClientDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Client</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{currentClient?.name}"? This will permanently delete all tasks associated with this client. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteClient}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Client
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Copyright Footer */}
      <footer className="mt-12 pb-4 text-center">
        <p className="text-[10px] text-muted-foreground/60">
          CRM is created by Shahzaib Ul Hassan, for Napollo Digital Marketing & Software Development Company. All rights reserved.
        </p>
      </footer>
    </div>
    {/* End Main Content Area */}
  </div>
  );
};

const Index = () => {
  const { user, profile, loading, signOut, hasPermission, hasSpecificPermission } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut();
      navigate("/auth");
    } catch (error) {
      console.error("Error signing out:", error);
      toast({
        title: "Error",
        description: "Failed to sign out",
        variant: "destructive",
      });
    }
  };

  // Redirect to auth if not logged in
  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  // Check if user is approved
  useEffect(() => {
    if (!loading && user && profile && !profile.is_approved) {
      toast({
        title: "Account Pending",
        description: "Your account is pending approval from an administrator",
        variant: "destructive",
      });
    }
  }, [loading, user, profile]);

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // If no user, redirect to auth (will be handled by useEffect)
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  // If user exists but no profile, show error message
  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="text-center space-y-4 max-w-md">
          <h2 className="text-2xl font-bold text-destructive">Profile Not Found</h2>
          <p className="text-muted-foreground">
            Your user profile could not be loaded. This might be because:
          </p>
          <ul className="text-sm text-left text-muted-foreground space-y-2">
            <li>• Your account is not properly set up in the database</li>
            <li>• The user profile trigger didn't run</li>
            <li>• There's a database connection issue</li>
          </ul>
          <p className="text-sm text-muted-foreground">
            Email: <span className="font-mono">{user.email}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            User ID: <span className="font-mono text-xs">{user.id}</span>
          </p>
          <div className="flex gap-2 justify-center">
            <Button onClick={handleLogout} variant="outline">
              Logout
            </Button>
            <Button onClick={() => window.location.reload()} variant="default">
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Show pending approval message
  if (!profile.is_approved) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold">Account Pending Approval</h2>
          <p className="text-muted-foreground">
            Your account is waiting for administrator approval.
          </p>
          <p className="text-sm text-muted-foreground">
            Email: <span className="font-mono">{profile.email}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            Current Role: <span className="font-mono">{profile.role}</span>
          </p>
          <Button onClick={handleLogout} variant="outline">
            Logout
          </Button>
        </div>
      </div>
    );
  }

  // All checks passed, render the main content
  return (
    <IndexContent 
      user={user} 
      profile={profile} 
      hasPermission={hasPermission}
      hasSpecificPermission={hasSpecificPermission}
      handleLogout={handleLogout}
    />
  );
};

export default Index;
