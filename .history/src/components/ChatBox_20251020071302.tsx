import { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X, Minimize2, Maximize2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChatBoxProps {
  tasks: any[];
  clients: any[];
  assignees: any[];
}

export function ChatBox({ tasks, clients, assignees }: ChatBoxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hi! I'm your Napollo CRM assistant with complete access to your database. I can provide detailed insights about:\n\n• Individual team member tasks (e.g., 'Show me all tasks for Shahzaib')\n• Task status breakdowns ('How many tasks are in progress?')\n• Overdue tasks ('What tasks are overdue?')\n• Client-specific information ('Show me tasks for Client X')\n• Detailed task lists with categories and due dates\n• Team workload analysis\n\nAsk me anything about your tasks, team members, or clients!",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<'gemini-2.0-flash-exp' | 'gemini-2.5-flash-exp'>('gemini-2.0-flash-exp');
  const scrollRef = useRef<HTMLDivElement>(null);
  const [aiSettings, setAiSettings] = useState<any>(null);
  const [lastRequestTime, setLastRequestTime] = useState<number>(0);
  const [canUseChatBox, setCanUseChatBox] = useState<boolean>(true);
  const [userRole, setUserRole] = useState<string | null>(null);

  // Load AI settings and check permissions
  useEffect(() => {
    checkChatBoxPermission();
    loadAISettings();
  }, []);

  const checkChatBoxPermission = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get user's role
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile) {
        setUserRole(profile.role);

        // Check if this role can use ChatBox
        const { data: permission } = await supabase
          .from('chatbox_permissions')
          .select('can_use_chatbox')
          .eq('role', profile.role)
          .single();

        if (permission) {
          setCanUseChatBox(permission.can_use_chatbox);
        }
      }
    } catch (error) {
      console.error('Error checking ChatBox permission:', error);
    }
  };

  const loadAISettings = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Check if user is admin
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      const isAdmin = profile && ['full_admin', 'limited_admin'].includes(profile.role);

      // Admins load from full table (with keys for AI Settings panel)
      // Others load from safe view (no keys exposed)
      const tableName = isAdmin ? 'system_ai_settings' : 'system_ai_settings_safe';
      
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .eq('id', '00000000-0000-0000-0000-000000000001')
        .single();

      if (!error && data) {
        setAiSettings(data);
        // Update model if using Gemini
        if (data.active_provider === 'gemini') {
          setSelectedModel(data.gemini_model);
        }
      }
    } catch (error) {
      console.error('Error loading AI settings:', error);
    }
  };

  // Switch AI provider quickly from ChatBox
  const switchProvider = async (provider: 'gemini' | 'chatgpt' | 'groq') => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Check if API key is configured for this provider
      // For non-admins, check has_xxx_key flags; for admins, check actual keys
      const hasKey = aiSettings?.gemini_api_key !== undefined 
        ? (provider === 'gemini' ? aiSettings.gemini_api_key : 
           provider === 'chatgpt' ? aiSettings.chatgpt_api_key : 
           aiSettings.groq_api_key)
        : (provider === 'gemini' ? aiSettings?.has_gemini_key :
           provider === 'chatgpt' ? aiSettings?.has_chatgpt_key :
           aiSettings?.has_groq_key);

      if (!hasKey) {
        toast.error(`${provider.toUpperCase()} API key not configured. Please contact your administrator.`);
        return;
      }

      // Update global system settings
      const { error } = await supabase
        .from('system_ai_settings')
        .update({ 
          active_provider: provider,
          updated_by: user.id 
        })
        .eq('id', '00000000-0000-0000-0000-000000000001');

      if (error) throw error;

      // Update local state
      setAiSettings({ ...aiSettings, active_provider: provider });
      
      const providerNames = {
        gemini: '🔮 Gemini',
        chatgpt: '🧠 ChatGPT',
        groq: '⚡ Groq'
      };
      
      toast.success(`Switched to ${providerNames[provider]}`);
    } catch (error) {
      console.error('Error switching provider:', error);
      toast.error('Failed to switch provider');
    }
  };

  // Helper function to find client name - handles both string and number IDs, and both camelCase and snake_case
  const getClientName = (task: any): string => {
    // Try to get client_id or clientId from task
    const clientId = task?.client_id ?? task?.clientId;
    
    if (!clientId && clientId !== 0) return 'Unknown';
    
    // Try direct match first
    let client = clients.find(c => c.id === clientId);
    
    // If not found and clientId is a number, try comparing with string
    if (!client && typeof clientId === 'number') {
      client = clients.find(c => String(c.id) === String(clientId) || Number(c.id) === clientId);
    }
    
    // If not found and clientId is a string, try comparing with number
    if (!client && typeof clientId === 'string') {
      client = clients.find(c => String(c.id) === clientId || c.id === parseInt(clientId) || Number(c.id) === Number(clientId));
    }
    
    return client?.name || `Unknown (ID: ${clientId})`;
  };

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      // Use setTimeout to ensure DOM is updated
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
      }, 100);
    }
  }, [messages]);

  // Generate context about the database for Gemini
  // Smart context generation - only send relevant data based on query
  const generateContext = (userQuery: string = '') => {
    // Parse query to determine what data to include
    const queryLower = userQuery.toLowerCase();
    const isTaskGuidanceQuery = queryLower.includes('how to') || queryLower.includes('guide') || 
                                 queryLower.includes('step') || queryLower.includes('how do');
    
    // Safe check for assignees - ensure they are strings
    const assigneeNames = assignees
      .filter(a => a && typeof a === 'string')
      .map(a => a.toLowerCase());
    const isPersonQuery = assigneeNames.some(person => queryLower.includes(person));
    
    const isClientQuery = clients.some(client => queryLower.includes(client.name.toLowerCase()));
    const isStatusQuery = queryLower.includes('progress') || queryLower.includes('overdue') || 
                          queryLower.includes('completed') || queryLower.includes('review');
    
    console.log('🔍 Context optimization:', { isTaskGuidanceQuery, isPersonQuery, isClientQuery, isStatusQuery });

    const totalTasks = tasks.length;
    const tasksByStatus = tasks.reduce((acc, task) => {
      acc[task.status] = (acc[task.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const tasksByClient = tasks.reduce((acc, task) => {
      const clientName = getClientName(task);
      acc[clientName] = (acc[clientName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const tasksByAssignee = tasks.reduce((acc, task) => {
      const assigneeName = task.assignedTo || 'Unassigned';
      acc[assigneeName] = (acc[assigneeName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const overdueTasks = tasks.filter(task => {
      if (!task.dueDate) return false;
      const dueDate = new Date(task.dueDate);
      return dueDate < new Date() && task.status !== 'Completed';
    });

    const completedToday = tasks.filter(task => {
      if (!task.completedDate) return false;
      const completed = new Date(task.completedDate);
      const today = new Date();
      return completed.toDateString() === today.toDateString();
    });

    // Helper function to clean assignee names - removes array notation and extra characters
    const cleanAssigneeName = (name: string): string => {
      if (!name) return 'Unassigned';
      
      // Remove array notation: ["Shahzaib"] or ['Shahzaib'] -> Shahzaib
      let cleaned = name
        .replace(/^\["|^\['|"?\]$|'?\]$/g, '')  // Remove [" or [' from start, "] or '] from end
        .replace(/^"|^'|"$|'$/g, '')             // Remove remaining quotes
        .replace(/\\/g, '')                       // Remove backslashes
        .trim();
      
      return cleaned || 'Unassigned';
    };

    // Generate detailed task lists for each person
    const tasksByPerson: Record<string, any[]> = {};
    let multiAssigneeCount = 0;
    
    tasks.forEach(task => {
      const assignedToField = task.assignedTo || task.assigned_to || 'Unassigned';
      
      // Split by multiple possible separators
      const hasComma = assignedToField.includes(',');
      const hasNewline = assignedToField.includes('\n');
      const hasSemicolon = assignedToField.includes(';');
      
      let assigneesList: string[];
      if (hasComma) {
        assigneesList = assignedToField.split(',').map(name => cleanAssigneeName(name));
      } else if (hasNewline) {
        assigneesList = assignedToField.split('\n').map(name => cleanAssigneeName(name));
      } else if (hasSemicolon) {
        assigneesList = assignedToField.split(';').map(name => cleanAssigneeName(name));
      } else {
        assigneesList = [cleanAssigneeName(assignedToField)];
      }
      
      assigneesList = assigneesList.filter(name => name.length > 0 && name !== 'Unassigned');
      if (assigneesList.length > 1) multiAssigneeCount++;
      
      // If no valid assignees, mark as Unassigned
      if (assigneesList.length === 0) {
        assigneesList = ['Unassigned'];
      }
      
      assigneesList.forEach(assignee => {
        if (!tasksByPerson[assignee]) {
          tasksByPerson[assignee] = [];
        }
        tasksByPerson[assignee].push(task);
      });
    });

    // Generate COMPLETE person reports - ALWAYS include all team members with accurate counts
    // This ensures AI has full context for accurate answers
    const allPeopleData = Object.entries(tasksByPerson)
      .map(([person, personTasks]) => {
        const inProgress = personTasks.filter(t => t.status === 'In-progress');
        const inReview = personTasks.filter(t => t.status === 'In Review');
        const notStarted = personTasks.filter(t => t.status === 'Not Started');
        const completed = personTasks.filter(t => t.status === 'Completed');
        const overdue = personTasks.filter(t => {
          if (!t.dueDate) return false;
          return new Date(t.dueDate) < new Date() && t.status !== 'Completed';
        });

        return {
          person,
          total: personTasks.length,
          completed: completed.length,
          inProgress: inProgress.length,
          inReview: inReview.length,
          notStarted: notStarted.length,
          overdue: overdue.length,
          tasks: personTasks
        };
      })
      .filter(p => p.person !== 'Unassigned')
      .sort((a, b) => b.total - a.total);

    // If specific person is queried, show their details first, then summary of others
    let personReports = '';
    const queriedPerson = assignees
      .filter(person => person && typeof person === 'string')
      .find(person => queryLower.includes(person.toLowerCase()));

    if (isPersonQuery && queriedPerson) {
      const personData = allPeopleData.find(p => p.person === queriedPerson);
      if (personData) {
        const completionRate = Math.round((personData.completed / personData.total) * 100);
        const remainingTasks = personData.inProgress + personData.inReview + personData.notStarted;
        
        personReports = `
╔════════════════════════════════════════╗
║  👤 ${queriedPerson.toUpperCase()} - DETAILED OVERVIEW
╚════════════════════════════════════════╝

📊 **Task Statistics:**

┌─ Total Tasks ────────────── ${personData.total}
├─ ✅ Completed ──────────── ${personData.completed} (${completionRate}%)
├─ 🔄 In Progress ────────── ${personData.inProgress}
├─ 👀 In Review ──────────── ${personData.inReview}
├─ ⏸️  Not Started ──────────  ${personData.notStarted}
└─ ⚠️  Overdue ───────────────  ${personData.overdue}

💼 **Work Status:** ${remainingTasks} tasks remaining

${personData.inProgress > 0 ? `
╔════════════════════════════════════════╗
║  🔄 IN PROGRESS (${personData.inProgress} tasks)
╚════════════════════════════════════════╝

${personData.tasks.filter(t => t.status === 'In-progress').map((t, idx) => `
  ${idx + 1}. **${t.task}**
     📁 ${getClientName(t)}
     🏷️  ${t.category}
     📅 ${t.dueDate || 'No deadline'}
`).join('\n')}
` : ''}
${personData.overdue > 0 ? `
╔════════════════════════════════════════╗
║  ⚠️  OVERDUE TASKS (${personData.overdue})
╚════════════════════════════════════════╝

${personData.tasks.filter(t => {
  if (!t.dueDate) return false;
  return new Date(t.dueDate) < new Date() && t.status !== 'Completed';
}).map((t, idx) => `
  ${idx + 1}. **${t.task}**
     📁 ${getClientName(t)}
     📅 ${t.dueDate}
`).join('\n')}
` : ''}
`;
      }
    }

    // Build detailed person-client-task mapping
    const personClientMapping = allPeopleData.map(personData => {
      // Get all clients this person works on
      const clientsForPerson = personData.tasks.reduce((acc, task) => {
        const clientName = getClientName(task);
        if (!acc[clientName]) {
          acc[clientName] = {
            total: 0,
            inProgress: 0,
            completed: 0,
            tasks: []
          };
        }
        acc[clientName].total++;
        if (task.status === 'Completed') acc[clientName].completed++;
        if (task.status === 'In-progress') acc[clientName].inProgress++;
        acc[clientName].tasks.push({
          title: task.task,
          status: task.status,
          dueDate: task.dueDate,
          category: task.category
        });
        return acc;
      }, {} as Record<string, any>);

      return {
        person: personData.person,
        clients: clientsForPerson,
        clientNames: Object.keys(clientsForPerson)
      };
    });

    // ALWAYS include complete team overview with accurate counts
    personReports += `
╔════════════════════════════════════════╗
║  👥 TEAM OVERVIEW - ALL MEMBERS
╚════════════════════════════════════════╝

${allPeopleData.map((p, idx) => {
  const remaining = p.inProgress + p.inReview + p.notStarted;
  const completionRate = Math.round((p.completed / p.total) * 100);
  const personMapping = personClientMapping.find(pm => pm.person === p.person);
  const clientCount = personMapping ? personMapping.clientNames.length : 0;
  return `
${idx + 1}. **${p.person}**
   ├─ 📊 Total: ${p.total} tasks (${completionRate}% complete)
   ├─ ✅ Done: ${p.completed} | � Active: ${remaining} | ⚠️ Overdue: ${p.overdue}
   ├─ Status: 🔄 ${p.inProgress} in progress · 👀 ${p.inReview} in review · ⏸️ ${p.notStarted} not started
   └─ 📁 Working on ${clientCount} client${clientCount !== 1 ? 's' : ''}: ${personMapping?.clientNames.join(', ') || 'None'}
`;
}).join('\n')}

**✓ These counts are EXACT and CURRENT** - Updated in real-time from database.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
👤 PERSON → CLIENT → TASKS MAPPING
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${personClientMapping.map((pm, idx) => `
${idx + 1}. **${pm.person}** - Working on ${pm.clientNames.length} client(s)
${Object.entries(pm.clients).map(([clientName, clientData]: [string, any]) => `
   📁 **${clientName}** (${clientData.total} tasks: ${clientData.completed} done, ${clientData.inProgress} in progress)
   ${clientData.tasks.slice(0, 5).map((t: any, taskIdx: number) => `
      ${taskIdx + 1}. [${t.status}] ${t.title}
         └─ 🏷️ ${t.category} ${t.dueDate ? `· 📅 ${t.dueDate}` : ''}`).join('\n')}
   ${clientData.tasks.length > 5 ? `      ... and ${clientData.tasks.length - 5} more tasks` : ''}
`).join('\n')}
`).join('\n')}


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📁 TASKS BY CLIENT (COMPLETE LIST)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${Object.entries(tasksByClient)
  .sort((a, b) => (b[1] as number) - (a[1] as number))
  .map(([client, count]) => `  ${client}: ${count} tasks`)
  .join('\n')}
`;

    // Generate detailed client report if specific client is queried
    let clientReports = '';
    if (isClientQuery) {
      const queriedClient = clients.find(c => queryLower.includes(c.name.toLowerCase()));
      if (queriedClient) {
        const clientTasks = tasks.filter(t => {
          const taskClientId = t.client_id ?? t.clientId;
          return String(taskClientId) === String(queriedClient.id) || Number(taskClientId) === Number(queriedClient.id);
        });
        const byStatus = clientTasks.reduce((acc, t) => {
          acc[t.status] = (acc[t.status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        clientReports = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📁 CLIENT DETAILS: ${queriedClient.name.toUpperCase()}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total Tasks: ${clientTasks.length}
✅ Completed: ${byStatus['Completed'] || 0}
🔄 In Progress: ${byStatus['In-progress'] || 0}
👀 In Review: ${byStatus['In Review'] || 0}
⏸️  Not Started: ${byStatus['Not Started'] || 0}

Recent Tasks:
${clientTasks.slice(-5).map(t => `• [${t.status}] ${t.task} (${t.assignedTo || t.assigned_to})`).join('\n')}
`;
      }
    }

    // Task guidance examples - ONLY include if query asks for guidance
    const guidanceExamples = isTaskGuidanceQuery ? `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📚 TASK GUIDANCE TEMPLATE (adapt to the specific task):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📝 **STEP-BY-STEP GUIDE: [Task Name]**
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🎯 **Objective:** [What needs to be accomplished]

📋 **Prerequisites:**
• [List required tools, access, information]

✅ **Steps:**
1. [First step with clear action]
2. [Second step with details]
3. [Continue with numbered steps]

💡 **Best Practices:**
• [Key tips for success]
• [Common pitfalls to avoid]

🔍 **How to Verify:**
• [How to check the work is correct]

⏱️ **Estimated Time:** [Approximate duration]

Categories I can provide guidance for: SEO, Content Writing, Google Ads, Meta Ads, GMB, Email Marketing, Technical SEO, Link Building, Local SEO, and more.
` : '';

    return `
You are a highly intelligent AI assistant for the Napollo CRM Task Management System with COMPLETE DATABASE ACCESS.

⚠️ CRITICAL ACCURACY & FORMATTING RULES ⚠️
1. Use ONLY the exact numbers provided in the "TEAM OVERVIEW" section below
2. Do NOT estimate, guess, or calculate task counts - use the provided data EXACTLY
3. When asked about a person's tasks, look at their specific breakdown
4. When asked about remaining/incomplete tasks, use the "Active" count or calculate: In Progress + In Review + Not Started
5. Never say "approximately" or "about" - give EXACT numbers from the data
6. NEVER show raw array notation like ["Name"] or **["Name"]** - always use clean names like "Name"
7. Present information in a clean, easy-to-read format

CAPABILITIES:
1. Answer questions about tasks, team members, clients, and deadlines with 100% accuracy
2. Provide step-by-step guidance on how to complete specific tasks
3. Offer best practices for different types of work (SEO, Content, Ads, Email, etc.)
4. **NEW: Tell which clients each person is working on and list their specific tasks**
5. **NEW: Answer questions like "Which clients is [person] working on?" or "What tasks does [person] have for [client]?"**

HOW TO USE THE DATA:
- For person-specific queries: Look at the "PERSON → CLIENT → TASKS MAPPING" section
- To find which clients someone works on: Check their client list under their name
- To see specific task titles: Look at the task list under each client for that person
- Client names, task titles, statuses, and due dates are all provided

RESPONSE FORMATTING RULES:
1. Use **bold** for emphasis (names, totals, client names)
2. Use bullet points (•) or numbers (1., 2., 3.) for lists
3. Use emojis strategically: ✅ done, 🔄 in progress, 👀 review, ⏸️ not started, ⚠️ overdue, 📁 client
4. Keep responses concise but complete
5. Use line breaks for readability
6. When showing task counts, format like: "Shahzaib has 7 tasks in progress" (NOT **["Shahzaib"]**: 7)
7. When listing clients, format like: "Arham is working on: ClientA, ClientB, ClientC"
8. When showing task titles, format clearly with status and client context
9. Group related information together

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 DATABASE OVERVIEW (CURRENT STATE)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total Tasks in Database: ${totalTasks}
Total Clients: ${clients.length}
Total Team Members: ${assignees.length}
Overdue Tasks: ${overdueTasks.length}
Completed Today: ${completedToday.length}

STATUS BREAKDOWN (All Tasks):
${Object.entries(tasksByStatus).map(([status, count]) => `  ${status}: ${count} tasks`).join('\n')}

${personReports}

${clientReports}

${isStatusQuery ? `
=== OVERDUE TASKS ===
${overdueTasks.length > 0 ? overdueTasks.slice(0, 10).map((task, idx) => `
${idx + 1}. **${task.task}**
   📊 Status: ${task.status}
   📁 Client: ${getClientName(task)}
   👥 Assigned: ${task.assignedTo || task.assigned_to || 'Unassigned'}
    Due: ${task.dueDate}
   ─────────────────────────────────────────`).join('\n') : 'No overdue tasks'}
` : ''}

${guidanceExamples}

Remember: Be helpful, concise, and professional. Only include relevant data based on the query.
`;
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    // Check if AI settings are configured
    if (!aiSettings) {
      toast.error('AI settings not loaded. Please contact your administrator.');
      return;
    }

    const activeProvider = aiSettings.active_provider;
    const apiKey = activeProvider === 'gemini' ? aiSettings.gemini_api_key :
                   activeProvider === 'chatgpt' ? aiSettings.chatgpt_api_key :
                   aiSettings.groq_api_key;

    if (!apiKey) {
      toast.error(`${activeProvider.toUpperCase()} API key not configured. Please contact your administrator.`);
      return;
    }

    // Rate limiting for Gemini
    if (activeProvider === 'gemini' && aiSettings.gemini_rate_delay > 0) {
      const now = Date.now();
      const timeSinceLastRequest = now - lastRequestTime;
      if (timeSinceLastRequest < aiSettings.gemini_rate_delay) {
        const waitTime = Math.ceil((aiSettings.gemini_rate_delay - timeSinceLastRequest) / 1000);
        toast.info(`Please wait ${waitTime} seconds (rate limit)`);
        return;
      }
      setLastRequestTime(now);
    }

    const userMessage: Message = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const userQuery = input.trim(); // Store before clearing
    setInput('');
    setIsLoading(true);

    try {
      // Generate smart context based on user query
      const context = generateContext(userQuery);
      
      // Log token estimate for monitoring
      const estimatedTokens = Math.ceil(context.length / 4);
      console.log(`🔢 Estimated context tokens: ${estimatedTokens}`);
      console.log(`🤖 Using provider: ${activeProvider}`);
      
      const messagesWithContext = [
        { role: 'user', content: context },
        ...messages.map(m => ({ role: m.role, content: m.content })),
        { role: 'user', content: userQuery }
      ];

      // Adjust max_tokens based on query type and user settings
      const isSimpleQuery = userQuery.split(' ').length <= 10 && !userQuery.includes('how to');
      const maxTokens = Math.min(
        isSimpleQuery ? 1500 : aiSettings.max_tokens,
        aiSettings.max_tokens
      );

      // Call appropriate AI provider
      let reply: string;
      
      console.log(`📡 Calling ${activeProvider} edge function...`);
      console.log(`🔑 API Key present:`, !!apiKey);
      console.log(`📊 Model:`, activeProvider === 'gemini' ? aiSettings.gemini_model : 
                              activeProvider === 'chatgpt' ? aiSettings.chatgpt_model : 
                              aiSettings.groq_model);
      
      if (activeProvider === 'gemini') {
        const { data, error } = await supabase.functions.invoke('gemini-chat', {
          body: {
            messages: messagesWithContext,
            max_tokens: maxTokens,
            model: aiSettings.gemini_model,
            api_key: apiKey,
            temperature: aiSettings.temperature
          }
        });
        
        console.log('✅ Gemini response:', { data, error });
        
        if (error) {
          console.error('❌ Gemini edge function error:', error);
          throw new Error(`Gemini API error: ${error.message || JSON.stringify(error)}`);
        }
        
        if (!data || !data.reply) {
          console.error('❌ Invalid response from Gemini:', data);
          throw new Error('Invalid response from Gemini API');
        }
        
        reply = data.reply;
      } else if (activeProvider === 'chatgpt') {
        const { data, error } = await supabase.functions.invoke('chatgpt-chat', {
          body: {
            messages: messagesWithContext,
            max_tokens: maxTokens,
            model: aiSettings.chatgpt_model,
            api_key: apiKey,
            temperature: aiSettings.temperature
          }
        });
        
        console.log('✅ ChatGPT response:', { data, error });
        
        if (error) {
          console.error('❌ ChatGPT edge function error:', error);
          throw new Error(`ChatGPT API error: ${error.message || JSON.stringify(error)}`);
        }
        
        if (!data || !data.reply) {
          console.error('❌ Invalid response from ChatGPT:', data);
          throw new Error('Invalid response from ChatGPT API');
        }
        
        reply = data.reply;
      } else if (activeProvider === 'groq') {
        const { data, error } = await supabase.functions.invoke('groq-chat', {
          body: {
            messages: messagesWithContext,
            max_tokens: maxTokens,
            model: aiSettings.groq_model,
            api_key: apiKey,
            temperature: aiSettings.temperature
          }
        });
        
        console.log('✅ Groq response:', { data, error });
        
        if (error) {
          console.error('❌ Groq edge function error:', error);
          throw new Error(`Groq API error: ${error.message || JSON.stringify(error)}`);
        }
        
        if (!data || !data.reply) {
          console.error('❌ Invalid response from Groq:', data);
          throw new Error('Invalid response from Groq API');
        }
        
        reply = data.reply;
      } else {
        throw new Error('Unknown AI provider');
      }

      const assistantMessage: Message = {
        role: 'assistant',
        content: reply,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('❌ Chat error:', error);
      
      // Get detailed error message
      let errorMessage = "I'm sorry, I encountered an error. ";
      
      if (error instanceof Error) {
        errorMessage += error.message;
        console.error('Error details:', error.message);
      } else {
        errorMessage += "Please try again or check your AI settings.";
        console.error('Unknown error:', error);
      }
      
      // Show user-friendly toast
      if (errorMessage.includes('API key')) {
        toast.error('Invalid API key. Please check your AI Settings.');
      } else if (errorMessage.includes('Resource exhausted')) {
        toast.error('Rate limit exceeded. Please wait a moment and try again.');
      } else if (errorMessage.includes('not found') || errorMessage.includes('404')) {
        toast.error('Edge function not deployed. Please check deployment.');
      } else {
        toast.error(`Failed to get response: ${errorMessage}`);
      }
      
      const errorMsg: Message = {
        role: 'assistant',
        content: errorMessage + "\n\n💡 Tip: Check browser console (F12) for detailed error information.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50 bg-primary hover:bg-primary/90"
        size="icon"
      >
        <MessageSquare className="h-6 w-6" />
      </Button>
    );
  }

  // Don't render ChatBox if user doesn't have permission
  if (!canUseChatBox) {
    return null;
  }

  return (
    <div
      className={`fixed bottom-6 right-6 bg-card border border-border rounded-lg shadow-2xl z-50 flex flex-col transition-all duration-300 ${
        isMinimized ? 'h-14 w-80' : 'h-[600px] w-96'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-primary/5 rounded-t-lg">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          <div>
            <h3 className="font-semibold text-sm">CRM Assistant</h3>
            <p className="text-xs text-muted-foreground">Powered by Gemini AI</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setIsMinimized(!isMinimized)}
          >
            {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setIsOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* AI Provider Selector */}
          {aiSettings && (
            <div className="px-4 py-2 border-b border-border bg-muted/30">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-xs text-muted-foreground whitespace-nowrap">AI Provider:</span>
                  <Select
                    value={aiSettings.active_provider}
                    onValueChange={(value) => switchProvider(value as 'gemini' | 'chatgpt' | 'groq')}
                  >
                    <SelectTrigger className="h-7 text-xs w-[160px]">
                      <SelectValue>
                        {aiSettings.active_provider === 'gemini' && '🔮 Gemini'}
                        {aiSettings.active_provider === 'chatgpt' && '🧠 ChatGPT'}
                        {aiSettings.active_provider === 'groq' && '⚡ Groq'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gemini" disabled={!aiSettings.gemini_api_key}>
                        <div className="flex items-center gap-2">
                          <span>🔮 Gemini</span>
                          {!aiSettings.gemini_api_key && <span className="text-xs text-muted-foreground">(No key)</span>}
                        </div>
                      </SelectItem>
                      <SelectItem value="chatgpt" disabled={!aiSettings.chatgpt_api_key}>
                        <div className="flex items-center gap-2">
                          <span>🧠 ChatGPT</span>
                          {!aiSettings.chatgpt_api_key && <span className="text-xs text-muted-foreground">(No key)</span>}
                        </div>
                      </SelectItem>
                      <SelectItem value="groq" disabled={!aiSettings.groq_api_key}>
                        <div className="flex items-center gap-2">
                          <span>⚡ Groq</span>
                          {!aiSettings.groq_api_key && <span className="text-xs text-muted-foreground">(No key)</span>}
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {aiSettings.active_provider === 'gemini' && aiSettings.gemini_model}
                  {aiSettings.active_provider === 'chatgpt' && aiSettings.chatgpt_model}
                  {aiSettings.active_provider === 'groq' && aiSettings.groq_model}
                </span>
              </div>
            </div>
          )}

          {/* Messages */}
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {message.role === 'assistant' && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center mt-1">
                      <MessageSquare className="h-4 w-4 text-primary" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-lg p-3 shadow-sm ${
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-card border border-border'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
                    <p className={`text-xs mt-2 ${message.role === 'user' ? 'opacity-70' : 'text-muted-foreground'}`}>
                      {message.timestamp.toLocaleTimeString([], { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </p>
                  </div>
                  {message.role === 'user' && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center mt-1">
                      <span className="text-xs text-primary-foreground font-semibold">You</span>
                    </div>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="flex gap-2 justify-start">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <MessageSquare className="h-4 w-4 text-primary" />
                  </div>
                  <div className="bg-card border border-border rounded-lg p-3 shadow-sm">
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span className="text-sm text-muted-foreground">Thinking...</span>
                    </div>
                  </div>
                </div>
              )}
              {/* Invisible div for scrolling to bottom */}
              <div ref={scrollRef}></div>
            </div>
          </ScrollArea>

          {/* Input */}
          <div className="p-4 border-t border-border bg-muted/20">
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask about your tasks..."
                disabled={isLoading}
                className="flex-1 bg-background"
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                size="icon"
                className="h-10 w-10"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Press Enter to send, Shift+Enter for new line
            </p>
          </div>
        </>
      )}
    </div>
  );
}
