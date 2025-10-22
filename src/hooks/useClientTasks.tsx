import { useState, useEffect } from "react";
import { Task, Client } from "@/data/clients";
import { supabase } from "@/lib/supabase";
import { toast } from "@/hooks/use-toast";
import { formatPakistanTimeShort } from "@/lib/timezone";

const DEFAULT_CATEGORIES = ["On Page SEO", "GMB SEO", "Off Page SEO", "Social Media", "Content Writing"];

export interface RawUserProfile {
  id: string;
  full_name: string;
  email?: string;
  is_approved?: boolean;
  role?: string;
}

export const useClientTasks = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>('all');
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [allClients, setAllClients] = useState<any[]>([]);
  const [allTasks, setAllTasks] = useState<any[]>([]);
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<RawUserProfile[]>([]);

  // Diagnostic: ensure all categories in tasks exist in categories table, and warn about or fix missing clients
  const alignEntities = async () => {
    // Use latest state
    const missingCats = Array.from(new Set((allTasks ?? [])
      .map(t => t.category)
      .filter(cat => cat && !(allCategories ?? []).some((c: any) => c.name === cat))));

    for (const cat of missingCats) {
      try {
        await supabase.from('categories').insert({ name: cat });
        console.log('Added missing category:', cat);
      } catch (e) {
        console.warn('Failed to add category:', cat, e);
      }
    }

    const clientIds = new Set((allClients ?? []).map((c: any) => c.id));
    const missingClientIds = Array.from(new Set((allTasks ?? [])
      .map((t: any) => t.client_id)
      .filter((cid: any) => !clientIds.has(cid))));

    if (missingClientIds.length > 0) {
      console.warn('Missing clients for tasks:', missingClientIds);
      // Attempt to auto-create placeholder clients for missing ids
      for (const mcid of missingClientIds) {
        try {
          await supabase.from('clients').insert({ id: mcid, name: `Client ${mcid}` });
          console.log('Created placeholder client for id:', mcid);
        } catch (e) {
          console.warn('Failed to create placeholder client for id', mcid, e);
        }
      }
      toast({
        title: 'Alignment Performed',
        description: `Checked categories and created ${missingClientIds.length} placeholder client(s) if needed.`,
      });
    }
  };

  // Initialize selected client from localStorage (if available)
  useEffect(() => {
    try {
      const saved = localStorage.getItem("selectedClientId");
      if (saved) {
        setSelectedClientId(saved);
      }
    } catch (e) {
      // ignore storage errors
    }
  }, []);

  // Load all data from Supabase on mount
  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      console.log("🔄 LOADING ALL DATA FROM DATABASE");
      setLoading(true);


      // Load all entities in parallel
      const [
        { data: clientsData, error: clientsError },
        { data: tasksData, error: tasksError },
        { data: categoriesData, error: categoriesError },
        { data: usersData, error: usersError }
      ] = await Promise.all([
        supabase.from('clients').select('*').order('id'),
        // Load newest tasks first to surface recent additions
        supabase.from('tasks').select('*').order('id', { ascending: false }),
        supabase.from('categories').select('*').order('id'),
        supabase.from('user_profiles').select('*').order('full_name')
      ]);

      if (clientsError) throw clientsError;
      if (tasksError) throw tasksError;
      if (categoriesError) throw categoriesError;
      if (usersError) throw usersError;

      setAllClients(clientsData || []);
      setAllTasks(tasksData || []);
      setAllCategories(categoriesData || []);
      setAllUsers(usersData || []);

      // Build robust categories: union of categories table and distinct task categories
      const distinctTaskCats = Array.from(new Set((tasksData || []).map(t => t.category).filter(Boolean)));
      const tableCats = (categoriesData || []).map(c => c.name);
      const unifiedCategories = Array.from(new Set([...(tableCats || []), ...distinctTaskCats]));

      // Combine clients with their tasks
      console.log("🔗 MAPPING TASKS TO CLIENTS");
      const clientIdSet = new Set((clientsData || []).map(c => c.id));
      const orphanTasks = (tasksData || []).filter(t => !clientIdSet.has(t.client_id));
      if (orphanTasks.length > 0) {
        console.warn(`⚠️ Found ${orphanTasks.length} task(s) with client_id not present/visible in clients table. Example:`, orphanTasks.slice(0, 5).map(t => ({ id: t.id, client_id: t.client_id, task: t.task })));
        toast({
          title: "Warning",
          description: `${orphanTasks.length} task(s) reference hidden/missing clients. They won't appear in tabs until those clients are visible.`,
        });
      }

      const clientsWithTasks: Client[] = (clientsData || []).map(client => {
        const clientTasks = (tasksData || []).filter(task => task.client_id === client.id);
        console.log(`Client ${client.id} (${client.name}): found ${clientTasks.length} tasks`);
        if (clientTasks.length > 0) {
          console.log("Tasks for this client:", clientTasks.map(t => ({id: t.id, task: t.task})));
        }
        return {
          id: client.id.toString(),
          name: client.name,
          looker_studio_url: client.looker_studio_url || null,
          tasks: clientTasks.map(task => ({
            id: task.id,
            task: task.task,
            description: task.description,
            status: task.status as Task["status"],
            category: task.category,
            assignedTo: task.assigned_to || undefined,
            estimatedDuration: task.estimated_duration,
            comments: task.comments || undefined,
            starred: task.starred || false,
            createdDate: task.created_date || undefined,
            dueDate: task.due_date || undefined,
            createdAt: task.created_at || undefined,
            completedAt: task.completed_at || undefined,
            client_id: task.client_id,
          })),
          categories: unifiedCategories.length > 0 ? unifiedCategories : DEFAULT_CATEGORIES,
        };
      });

  setClients(clientsWithTasks);
      setCategories(unifiedCategories.length > 0 ? unifiedCategories : DEFAULT_CATEGORIES);

      // Validate selected client ID and fix if invalid
      const validClientIds = clientsWithTasks.map(c => c.id);
      console.log("📋 Available client IDs:", validClientIds);
      console.log("🔍 Current selectedClientId:", selectedClientId);
      
      if (clientsWithTasks.length > 0) {
        if (!selectedClientId || (!validClientIds.includes(selectedClientId) && selectedClientId !== 'all')) {
          console.log("⚠️ Invalid client selection, defaulting to All Clients");
          setSelectedClientId('all');
        } else {
          console.log("✅ Valid client selection:", selectedClientId);
        }
      }
    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "Error",
        description: "Failed to load data from database",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getCurrentClient = (): Client | undefined => {
    return clients.find(client => client.id === selectedClientId);
  };

  const getCurrentTasks = (): Task[] => {
    if (selectedClientId === 'all') {
      // Aggregate tasks across all clients
      const aggregated: Task[] = clients.flatMap(c => c.tasks || []);
      return aggregated;
    }
    const client = getCurrentClient();
    return client?.tasks || [];
  };

  const addTask = async (task: Omit<Task, "id">, targetClientId?: string) => {
    try {
      console.log("🚀 ADDING TASK DEBUG START");
      const useClientId = targetClientId || selectedClientId;
      console.log("Target client ID:", useClientId, "(type:", typeof useClientId, ")");
      console.log("Available clients:", clients.map(c => ({id: c.id, name: c.name, type: typeof c.id})));
      console.log("Task data:", task);

      const clientId = parseInt(useClientId);
      if (isNaN(clientId)) {
        throw new Error("Invalid client ID");
      }

      // Hard guard: ensure client exists in loaded clients list
      const clientExists = clients.some(c => c.id === useClientId.toString());
      if (!clientExists) {
        const msg = `Cannot add task: client ${useClientId} does not exist`;
        console.error(msg);
        toast({ title: "Invalid Client", description: msg, variant: "destructive" });
        throw new Error(msg);
      }

      const insertData = {
        client_id: clientId,
        task: task.task || "Untitled Task",
        description: task.description || "",
        status: task.status || "Not Started",
        category: task.category || "General",
        assigned_to: task.assignedTo || null,
        estimated_duration: task.estimatedDuration?.toString() || "1d",
        comments: task.comments || null,
        starred: Boolean(task.starred),
        created_date: task.createdDate || new Date().toISOString().split('T')[0],
        due_date: task.dueDate || null,
      };

      console.log("💾 DATABASE INSERT ATTEMPT");
      console.log("Insert data:", insertData);

      // Ensure category exists in categories table (best-effort upsert)
      try {
        const { error: catErr } = await supabase
          .from('categories')
          .insert({ name: insertData.category });
        if (catErr && catErr.code !== '23505') { // ignore unique violation
          console.warn('Category insert warning:', catErr);
        }
      } catch (e) {
        console.warn('Category upsert skipped due to error:', e);
      }

      const { data, error } = await supabase
        .from('tasks')
        .insert(insertData)
        .select()
        .single();

      console.log("💾 DATABASE INSERT RESULT");
      console.log("Success:", !!data);
      console.log("Error:", error);
      console.log("Returned data:", data);

      if (error) {
        console.error("❌ SUPABASE INSERT ERROR:", error);
        console.error("Error details:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        
        toast({
          title: "Database Error",
          description: `Failed to save task: ${error.message}`,
          variant: "destructive",
        });
        throw error;
      }

      if (!data) {
        console.error("❌ NO DATA RETURNED FROM INSERT");
        toast({
          title: "Insert Error", 
          description: "No data returned from database insert",
          variant: "destructive",
        });
        throw new Error("No data returned from insert");
      }

      console.log("Task created successfully:", data);

      // Verify the task was actually inserted by querying it back
      const { data: verifyData, error: verifyError } = await supabase
        .from('tasks')
        .select('*')
        .eq('id', data.id)
        .single();

      console.log("🔍 VERIFICATION QUERY");
      console.log("Verify success:", !!verifyData);
      console.log("Verify error:", verifyError);
      console.log("Verified data:", verifyData);

      // Update local state immediately
      const newTask: Task = {
        id: data.id,
        task: data.task,
        description: data.description,
        status: data.status as Task["status"],
        category: data.category,
        assignedTo: data.assigned_to || undefined,
        estimatedDuration: data.estimated_duration,
        comments: data.comments || undefined,
        starred: data.starred || false,
        createdDate: data.created_date || undefined,
        dueDate: data.due_date || undefined,
        createdAt: data.created_at || undefined,
        completedAt: data.completed_at || undefined,
        client_id: data.client_id,
      };

      // Force immediate state update
      setClients(prevClients => {
        console.log("=== STATE UPDATE DEBUG ===");
        console.log("Previous clients count:", prevClients.length);
        console.log("Looking for client with ID:", useClientId);
        
        const updatedClients = prevClients.map(client => {
          console.log(`Checking client: ${client.id} (${typeof client.id}) vs target: ${useClientId} (${typeof useClientId})`);
          if (client.id === useClientId.toString()) {
            console.log("✅ Found client:", client.name, "Previous task count:", client.tasks.length);
            console.log("Adding new task:", newTask.task);
            const updatedClient = { ...client, tasks: [...client.tasks, newTask] };
            console.log("Updated client task count:", updatedClient.tasks.length);
            return updatedClient;
          } else {
            console.log("❌ No match for client:", client.id, "type:", typeof client.id);
          }
          return client;
        });
        
        console.log("Final updated clients count:", updatedClients.length);
        console.log("=== END STATE UPDATE DEBUG ===");
        return updatedClients;
      });

      // Note: we intentionally avoid an immediate full reload here because it can
      // overwrite the optimistic state and make the new task appear to "disappear"
      // when filters/RLS hide it. A manual reload is still available elsewhere.
      
      // Force reload to ensure new task appears (temporary fix)
      console.log("🔄 Forcing reload after task creation...");
      await reloadData();

      toast({
        title: "Success",
        description: `Task "${task.task}" added successfully`,
      });

      return data;
    } catch (error) {
      console.error("Error adding task:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add task",
        variant: "destructive",
      });
      throw error;
    }
  };

  const updateTaskStatus = async (id: number, status: Task["status"]) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({
          status
        })
        .eq('id', id);

      if (error) throw error;

      setClients(prevClients =>
        prevClients.map(client => ({
          ...client,
          tasks: client.tasks.map(task => (task.id === id ? { ...task, status } : task)),
        }))
      );

      if (status === "Completed") {
        toast({
          title: "Task Completed! 🎉",
          description: `Completed at ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit', hour12: true })} PKT`,
        });
      }
    } catch (error) {
      console.error("Error updating task status:", error);
      toast({
        title: "Error",
        description: "Failed to update task status",
        variant: "destructive",
      });
    }
  };

  const updateTaskAssignee = async (id: number, assignedTo: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ assigned_to: assignedTo })
        .eq('id', id);

      if (error) throw error;

      setClients(prevClients =>
        prevClients.map(client => ({
          ...client,
          tasks: client.tasks.map(task => (task.id === id ? { ...task, assignedTo } : task)),
        }))
      );
    } catch (error) {
      console.error("Error updating task assignee:", error);
      toast({
        title: "Error",
        description: "Failed to update task assignee",
        variant: "destructive",
      });
    }
  };

  const updateTaskTitleAndDue = async (id: number, updates: { task?: string; dueDate?: string | null }) => {
    try {
      const payload: any = {};
      if (typeof updates.task === 'string') payload.task = updates.task;
      if (typeof updates.dueDate !== 'undefined') payload.due_date = updates.dueDate;

      const { error } = await supabase
        .from('tasks')
        .update(payload)
        .eq('id', id);

      if (error) throw error;

      setClients(prevClients =>
        prevClients.map(client => ({
          ...client,
          tasks: client.tasks.map(t =>
            t.id === id
              ? {
                  ...t,
                  task: typeof updates.task === 'string' ? updates.task : t.task,
                  dueDate: typeof updates.dueDate !== 'undefined' ? (updates.dueDate || undefined) : t.dueDate,
                }
              : t
          ),
        }))
      );

      toast({ title: 'Updated', description: 'Task title/due date updated' });
    } catch (error) {
      console.error('Error updating task title/due:', error);
      toast({ title: 'Error', description: 'Failed to update task', variant: 'destructive' });
    }
  };

  const updateTaskDescription = async (id: number, description: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ description })
        .eq('id', id);

      if (error) throw error;

      setClients(prevClients =>
        prevClients.map(client => ({
          ...client,
          tasks: client.tasks.map(t =>
            t.id === id ? { ...t, description } : t
          ),
        }))
      );

      toast({ title: 'Updated', description: 'Task description updated' });
    } catch (error) {
      console.error('Error updating task description:', error);
      toast({ title: 'Error', description: 'Failed to update description', variant: 'destructive' });
    }
  };

  const deleteTask = async (id: number) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setClients(prevClients =>
        prevClients.map(client => ({
          ...client,
          tasks: client.tasks.filter(task => task.id !== id),
        }))
      );

      toast({
        title: "Success",
        description: "Task deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting task:", error);
      toast({
        title: "Error",
        description: "Failed to delete task",
        variant: "destructive",
      });
    }
  };

  const switchClient = (clientId: string) => {
    setSelectedClientId(clientId);
  };

  // Persist selected client to localStorage for consistency across reloads
  useEffect(() => {
    if (selectedClientId) {
      try {
        localStorage.setItem("selectedClientId", selectedClientId);
      } catch (e) {
        // ignore storage errors
      }
    }
  }, [selectedClientId]);

  const addClient = async (client: Omit<Client, "tasks">, includeRoadmap: boolean = false) => {
    try {
      const { data, error } = await supabase
        .from('clients')
        .insert({ name: client.name })
        .select()
        .single();

      if (error) throw error;

      const newClientId = data.id;

      // If includeRoadmap is true, import roadmap tasks
      if (includeRoadmap) {
        try {
          const response = await fetch('/roadmap-tasks.json');
          const roadmapTasks = await response.json();

          // Insert roadmap tasks for this client
          const tasksToInsert = roadmapTasks.map((task: any) => ({
            client_id: newClientId,
            task: task.task,
            description: task.description,
            status: task.status,
            category: task.category,
            assigned_to: task.assignedTo,
            estimated_duration: task.estimatedDuration,
            comments: task.comments,
            starred: task.starred || false,
            created_date: task.createdDate,
            due_date: task.dueDate
          }));

          const { error: tasksError } = await supabase
            .from('tasks')
            .insert(tasksToInsert);

          if (tasksError) {
            console.error("Error adding roadmap tasks:", tasksError);
          }
        } catch (roadmapError) {
          console.error("Error loading roadmap tasks:", roadmapError);
        }
      }

      // Reload all data to get the new client with tasks
      await loadAllData();
      setSelectedClientId(newClientId.toString());

      toast({
        title: "Success",
        description: includeRoadmap
          ? "Client added with roadmap tasks successfully"
          : "Client added successfully",
      });
    } catch (error) {
      console.error("Error adding client:", error);
      toast({
        title: "Error",
        description: "Failed to add client",
        variant: "destructive",
      });
    }
  };

  const deleteClient = async (clientId: string) => {
    try {
      const { error } = await supabase
        .from('clients')
        .delete()
        .eq('id', parseInt(clientId));

      if (error) throw error;

      setClients(prevClients => {
        const filteredClients = prevClients.filter(client => client.id !== clientId);
        if (clientId === selectedClientId && filteredClients.length > 0) {
          setSelectedClientId(filteredClients[0].id);
        }
        return filteredClients;
      });

      toast({
        title: "Success",
        description: "Client deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting client:", error);
      toast({
        title: "Error",
        description: "Failed to delete client",
        variant: "destructive",
      });
    }
  };

  // Expose a manual reload function for UI controls
  const reloadData = async () => {
    await loadAllData();
  };

  const getCategories = (): string[] => {
    return categories;
  };

  const addCategory = async (category: string) => {
    try {
      const { error } = await supabase
        .from('categories')
        .insert({ name: category });

      if (error) throw error;

      setCategories(prev => [...prev, category]);

      toast({
        title: "Success",
        description: "Category added successfully",
      });
    } catch (error) {
      console.error("Error adding category:", error);
      toast({
        title: "Error",
        description: "Failed to add category",
        variant: "destructive",
      });
    }
  };

  const deleteCategory = async (category: string) => {
    try {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('name', category);

      if (error) throw error;

      setCategories(prev => prev.filter(c => c !== category));

      toast({
        title: "Success",
        description: "Category deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting category:", error);
      toast({
        title: "Error",
        description: "Failed to delete category",
        variant: "destructive",
      });
    }
  };

  const toggleTaskStar = async (id: number) => {
    try {
      const task = getCurrentTasks().find(t => t.id === id);
      if (!task) return;

      const newStarredValue = !task.starred;

      const { error } = await supabase
        .from('tasks')
        .update({ starred: newStarredValue })
        .eq('id', id);

      if (error) throw error;

      setClients(prevClients =>
        prevClients.map(client => ({
          ...client,
          tasks: client.tasks.map(task => (task.id === id ? { ...task, starred: newStarredValue } : task)),
        }))
      );
    } catch (error) {
      console.error("Error toggling task star:", error);
      toast({
        title: "Error",
        description: "Failed to update task",
        variant: "destructive",
      });
    }
  };

  const duplicateTask = async (taskId: number) => {
    try {
      const taskToDuplicate = getCurrentTasks().find(t => t.id === taskId);
      if (!taskToDuplicate) {
        throw new Error("Task not found");
      }

      const todayDate = new Date().toISOString().split('T')[0];

      // Create duplicate task with new creation date and timestamp
      const duplicateTaskData = {
        client_id: parseInt(selectedClientId),
        task: `${taskToDuplicate.task} (Copy)`,
        description: taskToDuplicate.description,
        status: "Not Started" as const,
        category: taskToDuplicate.category,
        assigned_to: taskToDuplicate.assignedTo || null,
        estimated_duration: taskToDuplicate.estimatedDuration.toString(),
        comments: taskToDuplicate.comments || null,
        starred: false,
        created_date: todayDate,
        due_date: taskToDuplicate.dueDate || null,

      };

      const { data, error } = await supabase
        .from('tasks')
        .insert(duplicateTaskData)
        .select()
        .single();

      if (error) throw error;

      const newTask: Task = {
        id: data.id,
        task: data.task,
        description: data.description,
        status: data.status as Task["status"],
        category: data.category,
        assignedTo: data.assigned_to || undefined,
        estimatedDuration: data.estimated_duration,
        comments: data.comments || undefined,
        starred: data.starred || false,
        createdDate: data.created_date || undefined,
        dueDate: data.due_date || undefined,
        createdAt: data.created_at || undefined,
        completedAt: data.completed_at || undefined,
        client_id: data.client_id,
      };

      // Update local state
      setClients(prevClients => {
        const updatedClients = prevClients.map(client => {
          if (client.id === selectedClientId) {
            return { ...client, tasks: [...client.tasks, newTask] };
          }
          return client;
        });
        return updatedClients;
      });

      // Temporarily disabled to prevent overriding task creation
      // setTimeout(() => {
      //   loadAllData();
      // }, 500);

      toast({
        title: "Success",
        description: `Task duplicated: "${newTask.task}"`,
      });

      return data;
    } catch (error) {
      console.error("Error duplicating task:", error);
      toast({
        title: "Error",
        description: "Failed to duplicate task",
        variant: "destructive",
      });
      throw error;
    }
  };

  const duplicateTaskWithEdit = async (
    taskId: number,
    overrides: { task: string; description: string; createdDate?: string; dueDate?: string | null }
  ) => {
    try {
      const src = getCurrentTasks().find(t => t.id === taskId);
      if (!src) throw new Error('Task not found');

      // Use provided created date or default to today
      const createdDate = overrides.createdDate || new Date().toISOString().split('T')[0];

      const payload = {
        client_id: parseInt(selectedClientId),
        task: overrides.task?.trim() || `${src.task} (Copy)`,
        description: overrides.description ?? src.description,
        status: 'Not Started' as const,
        category: src.category,
        assigned_to: src.assignedTo || null,
        estimated_duration: (src.estimatedDuration as any)?.toString?.() || '1d',
        comments: src.comments || null,
        starred: false,
        created_date: createdDate,
        due_date: typeof overrides.dueDate !== 'undefined' ? (overrides.dueDate || null) : (src.dueDate || null),
      };

      const { data, error } = await supabase
        .from('tasks')
        .insert(payload)
        .select()
        .single();

      if (error) throw error;

      const newTask: Task = {
        id: data.id,
        task: data.task,
        description: data.description,
        status: data.status as Task['status'],
        category: data.category,
        assignedTo: data.assigned_to || undefined,
        estimatedDuration: data.estimated_duration,
        comments: data.comments || undefined,
        starred: data.starred || false,
        createdDate: data.created_date || undefined,
        dueDate: data.due_date || undefined,
        createdAt: data.created_at || undefined,
        completedAt: data.completed_at || undefined,
        client_id: data.client_id,
      };

      setClients(prev => prev.map(c => c.id === selectedClientId ? { ...c, tasks: [...c.tasks, newTask] } : c));

      toast({ title: 'Success', description: `Task duplicated with changes: "${newTask.task}"` });
      return data;
    } catch (error) {
      console.error('Error duplicating with edit:', error);
      toast({ title: 'Error', description: 'Failed to duplicate task', variant: 'destructive' });
      throw error;
    }
  };

  return {
    clients,
    selectedClientId,
    currentClient: getCurrentClient(),
    tasks: getCurrentTasks(),
    categories: getCategories(),
    loading,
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
    reloadData,
    // Raw DB entities for diagnostics and mapping
    allClients,
    allTasks,
    allCategories,
    allUsers,
    alignEntities,
  };
};
