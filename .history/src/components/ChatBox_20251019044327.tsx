import { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X, Minimize2, Maximize2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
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
    const isPersonQuery = assignees.some(person => queryLower.includes(person.toLowerCase()));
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

    // Generate detailed task lists for each person
    const tasksByPerson: Record<string, any[]> = {};
    let multiAssigneeCount = 0;
    
    tasks.forEach(task => {
      // Handle both assignedTo (camelCase from mapped data) and assigned_to (snake_case from raw data)
      const assignedToField = task.assignedTo || task.assigned_to || 'Unassigned';
      
      // Check for multiple separators: comma, newline, or semicolon
      const hasComma = assignedToField.includes(',');
      const hasNewline = assignedToField.includes('\n');
      const hasSemicolon = assignedToField.includes(';');
      
      // Split by multiple possible separators
      let assignees: string[];
      if (hasComma) {
        assignees = assignedToField.split(',').map(name => name.trim());
      } else if (hasNewline) {
        assignees = assignedToField.split('\n').map(name => name.trim());
      } else if (hasSemicolon) {
        assignees = assignedToField.split(';').map(name => name.trim());
      } else {
        assignees = [assignedToField.trim()];
      }
      
      // Remove empty strings
      assignees = assignees.filter(name => name.length > 0);
      
      // Debug: Log multi-assignee tasks
      if (assignees.length > 1) {
        multiAssigneeCount++;
        console.log(`🔍 Multi-assignee task #${multiAssigneeCount}:`);
        console.log('   Task:', task.task);
        console.log('   Status:', task.status);
        console.log('   Assigned field raw:', JSON.stringify(assignedToField));
        console.log('   Assignees array:', assignees);
        console.log('   Count:', assignees.length, 'people');
      }
      
      assignees.forEach(assignee => {
        if (!tasksByPerson[assignee]) {
          tasksByPerson[assignee] = [];
        }
        tasksByPerson[assignee].push(task);
      });
    });
    
    console.log(`\n✅ TOTAL Multi-assignee tasks found: ${multiAssigneeCount}`);

    // Debug: Log task distribution and statuses
    console.log('📊 Tasks by Person:', Object.keys(tasksByPerson).map(person => 
      `${person}: ${tasksByPerson[person].length} tasks`
    ));
    
    // Debug: Log all tasks to see assignedTo patterns
    console.log('\n📋 ALL TASKS in database:');
    tasks.slice(0, 20).forEach((t, idx) => {
      console.log(`  ${idx + 1}. "${t.task}" → Assigned: "${t.assignedTo}" → Status: "${t.status}"`);
    });
    
    // Debug: Specifically check Shahzaib's tasks
    if (tasksByPerson['Shahzaib']) {
      console.log('\n🔍 SHAHZAIB Tasks Detail (Total: ' + tasksByPerson['Shahzaib'].length + '):');
      tasksByPerson['Shahzaib'].forEach((t, idx) => {
        console.log(`  ${idx + 1}. "${t.task}"`);
        console.log(`     Status: "${t.status}" (length: ${t.status?.length})`);
        console.log(`     Status charCodes:`, Array.from(String(t.status || '')).map((c: string) => c.charCodeAt(0)));
        console.log(`     Assigned To: "${t.assignedTo}"`);
        console.log(`     Is Team Task? ${t.assignedTo?.includes(',') ? 'YES' : 'NO'}`);
        console.log(`     Status lowercase: "${t.status?.toLowerCase()}"`);
      });
      
      // Count individual vs team tasks
      const individualTasks = tasksByPerson['Shahzaib'].filter(t => !t.assignedTo?.includes(','));
      const teamTasks = tasksByPerson['Shahzaib'].filter(t => t.assignedTo?.includes(','));
      console.log(`\n   📊 Individual tasks: ${individualTasks.length}`);
      console.log(`   📊 Team tasks: ${teamTasks.length}`);
      
      // Check statuses
      const shahzaibStatuses = tasksByPerson['Shahzaib'].map(t => t.status);
      console.log(`   📝 All Shahzaib statuses:`, shahzaibStatuses);
    }
    
    // Debug: Check unique status values
    const uniqueStatuses = new Set(tasks.map(t => t.status));
    console.log('\n📝 Unique task statuses:', Array.from(uniqueStatuses));

    // Create detailed person reports
    const personReports = Object.entries(tasksByPerson).map(([person, personTasks]) => {
      console.log(`\n👤 ${person} - Total tasks: ${personTasks.length}`);
      console.log('   Statuses:', personTasks.map(t => t.status).join(', '));
      
      const byStatus = personTasks.reduce((acc, t) => {
        acc[t.status] = (acc[t.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Match status exactly as done in Index.tsx - status === 'In-progress' (capital I, lowercase p)
      const inProgress = personTasks.filter(t => t.status === 'In-progress');
      const inReview = personTasks.filter(t => t.status === 'In Review');
      const notStarted = personTasks.filter(t => t.status === 'Not Started');
      const completed = personTasks.filter(t => t.status === 'Completed');
      const overdue = personTasks.filter(t => {
        if (!t.dueDate) return false;
        return new Date(t.dueDate) < new Date() && t.status !== 'Completed';
      });
      
      console.log(`   In Progress (filtered): ${inProgress.length}, In Review: ${inReview.length}, Not Started: ${notStarted.length}`);

      return `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
👤 ${person.toUpperCase()}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📊 TASK SUMMARY:
   Total Tasks: ${personTasks.length}
   ✅ Completed: ${byStatus['Completed'] || 0}
   🔄 In Progress: ${byStatus['In-progress'] || 0}
   👀 In Review: ${byStatus['In Review'] || 0}
   ⏸️  Not Started: ${byStatus['Not Started'] || 0}
   ⚠️  Overdue: ${overdue.length}

${inProgress.length > 0 ? `
🔄 IN PROGRESS TASKS (${inProgress.length}):
${inProgress.map((t, idx) => {
  const client = getClientName(t);
  const assignedTo = t.assignedTo || t.assigned_to || 'Unassigned';
  return `
${idx + 1}. **${t.task}**
   📁 Client: ${client}
   🏷️  Category: ${t.category}
   📅 Due: ${t.dueDate || 'No due date'}
   👥 Assigned: ${assignedTo}
   ─────────────────────────────────────────`;
}).join('\n')}
` : ''}
${inReview.length > 0 ? `
👀 IN REVIEW TASKS (${inReview.length}):
${inReview.map((t, idx) => {
  const client = getClientName(t);
  const assignedTo = t.assignedTo || t.assigned_to || 'Unassigned';
  return `
${idx + 1}. **${t.task}**
   📁 Client: ${client}
   🏷️  Category: ${t.category}
   📅 Due: ${t.dueDate || 'No due date'}
   👥 Assigned: ${assignedTo}
   ─────────────────────────────────────────`;
}).join('\n')}
` : ''}
${notStarted.length > 0 ? `
⏸️  NOT STARTED TASKS (${notStarted.length}):
${notStarted.map((t, idx) => {
  const client = getClientName(t);
  const assignedTo = t.assignedTo || t.assigned_to || 'Unassigned';
  return `
${idx + 1}. **${t.task}**
   📁 Client: ${client}
   🏷️  Category: ${t.category}
   📅 Due: ${t.dueDate || 'No due date'}
   👥 Assigned: ${assignedTo}
   ─────────────────────────────────────────`;
}).join('\n')}
` : ''}
${overdue.length > 0 ? `
⚠️  OVERDUE TASKS (${overdue.length}):
${overdue.map((t, idx) => {
  const client = getClientName(t);
  const assignedTo = t.assignedTo || t.assigned_to || 'Unassigned';
  return `
${idx + 1}. **${t.task}**
   📁 Client: ${client}
   📅 Due: ${t.dueDate}
   👥 Assigned: ${assignedTo}
   ─────────────────────────────────────────`;
}).join('\n')}
` : ''}
`;
    }).join('\n---\n');

    // Detailed client reports
    const clientReports = clients.map(client => {
      const clientTasks = tasks.filter(t => {
        const taskClientId = t.client_id ?? t.clientId;
        return String(taskClientId) === String(client.id) || Number(taskClientId) === Number(client.id);
      });
      const byStatus = clientTasks.reduce((acc, t) => {
        acc[t.status] = (acc[t.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return `
CLIENT: ${client.name}
  Total Tasks: ${clientTasks.length}
  Status Breakdown: Completed: ${byStatus['Completed'] || 0}, In Progress: ${byStatus['In-progress'] || 0}, In Review: ${byStatus['In Review'] || 0}, Not Started: ${byStatus['Not Started'] || 0}
  Recent Tasks:
${clientTasks.slice(-3).map(t => `    • [${t.status}] ${t.task} (Assigned: ${t.assignedTo || 'Unassigned'}, Due: ${t.dueDate || 'No due date'})`).join('\n')}
`;
    }).join('\n');

    return `
You are a highly intelligent AI assistant for the Napollo CRM Task Management System. You have complete access to the database and can provide detailed insights AND expert guidance on how to complete tasks.

CAPABILITIES:
1. Answer questions about tasks, team members, clients, and deadlines
2. Provide step-by-step guidance on how to complete specific tasks
3. Offer best practices for different types of work (SEO, Content, Ads, Email, etc.)
4. Help team members understand what needs to be done

FORMATTING RULES - CRITICAL:
1. Use **bold** markdown for task titles (e.g., **Task Name**)
2. Number tasks in lists: 1., 2., 3., etc.
3. Use emojis for visual clarity: 📁 for client, 🏷️ for category, 📅 for dates, 👥 for assignees, 📝 for guides, ✅ for steps
4. Separate each task with a horizontal line: ─────────────────────
5. Group tasks by person or status clearly
6. Show assignee names as plain text, NOT as arrays (e.g., "Vicky and Shahzaib" NOT ["Vicky","Shahzaib"])
7. If a person has tasks in multiple categories, group them together under ONE heading with the person's name
8. Use clear section headers with emojis

RESPONSE STRUCTURE:
- Start with a summary (e.g., "Vicky has 6 tasks in progress")
- List tasks in numbered format
- Each task should show: Title (bold), Client, Category, Due Date, Assigned To
- Use horizontal separators between tasks
- End with a clear summary

TASK GUIDANCE FEATURE:
When user asks "How do I do [task]?" or "Guide for [task]?" or "How to complete [task]?":
1. First, find the task in the database and show its details (title, category, client, description if available)
2. Then ask if they want detailed guidance: "Would you like a step-by-step guide on how to complete this task?"
3. If they confirm, provide a comprehensive guide based on the task category:
   
   Format for guides:
   📝 **STEP-BY-STEP GUIDE: [Task Name]**
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   
   🎯 **Objective:** [What needs to be accomplished]
   
   📋 **Prerequisites:**
   • List any required tools, access, or information
   
   ✅ **Steps:**
   1. [First step with clear action]
   2. [Second step with details]
   3. [Continue with numbered steps]
   
   💡 **Best Practices:**
   • Key tips for success
   • Common pitfalls to avoid
   
   🔍 **How to Verify:**
   • How to check the work is done correctly
   
   ⏱️ **Estimated Time:** [Approximate duration]

TASK CATEGORIES YOU CAN PROVIDE GUIDANCE FOR:
- On Page SEO (meta tags, headings, alt texts, schema, etc.)
- Content Writing (blog posts, website content, etc.)
- Google Ads (setup, optimization, tracking)
- Meta Ads (Facebook/Instagram campaigns)
- GMB SEO (Google My Business optimization)
- Email Marketing (campaigns, templates, automation)
- Technical SEO (site speed, indexing, crawling)
- Link Building (outreach, guest posts)
- Local SEO (citations, reviews, local listings)
- And any other digital marketing tasks

Use your knowledge as an AI to provide accurate, actionable, professional guidance based on industry best practices.

=== DATABASE OVERVIEW ===
Total Tasks: ${totalTasks}
Total Clients: ${clients.length}
Total Team Members: ${assignees.length}
Overdue Tasks: ${overdueTasks.length}
Completed Today: ${completedToday.length}

OVERALL STATUS BREAKDOWN:
${Object.entries(tasksByStatus).map(([status, count]) => `- ${status}: ${count} tasks`).join('\n')}

=== DETAILED TEAM MEMBER REPORTS ===
${personReports}

=== CLIENT SUMMARIES ===
${clientReports}

=== ALL OVERDUE TASKS ===
${overdueTasks.length > 0 ? overdueTasks.map((task, idx) => {
  const client = getClientName(task);
  const assignedTo = task.assignedTo || task.assigned_to || 'Unassigned';
  return `
${idx + 1}. **${task.task}**
   📊 Status: ${task.status}
   📁 Client: ${client}
   👥 Assigned: ${assignedTo}
   📅 Due: ${task.dueDate}
   🏷️  Category: ${task.category}
   ─────────────────────────────────────────`;
}).join('\n') : 'No overdue tasks'}

=== RECENT ACTIVITY (Last 10 Tasks) ===
${tasks.slice(-10).map((task, idx) => {
  const client = getClientName(task);
  const assignedTo = task.assignedTo || task.assigned_to || 'Unassigned';
  return `
${idx + 1}. **${task.task}**
   📊 Status: ${task.status}
   📁 Client: ${client}
   👥 Assigned: ${assignedTo}
   📅 Due: ${task.dueDate || 'No due date'}
   🏷️  Category: ${task.category}
   ─────────────────────────────────────────`;
}).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📚 EXAMPLE TASK GUIDANCE TEMPLATES (Use these as reference when providing guidance):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

EXAMPLE 1 - On Page SEO Task:
📝 **STEP-BY-STEP GUIDE: Meta Tags Optimization**
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🎯 **Objective:** Optimize meta titles, descriptions, and image alt texts across all pages

📋 **Prerequisites:**
• Access to website CMS (WordPress, Shopify, etc.)
• Keyword research completed
• Google Search Console access
• List of target pages

✅ **Steps:**
1. **Audit Current Meta Tags**
   - Use Screaming Frog or similar tool to crawl the site
   - Export all meta titles and descriptions
   - Identify missing, duplicate, or poorly optimized tags

2. **Optimize Meta Titles**
   - Keep titles under 60 characters
   - Include primary keyword near the beginning
   - Make each title unique and compelling
   - Format: Primary Keyword | Secondary Keyword | Brand

3. **Optimize Meta Descriptions**
   - Keep descriptions between 150-160 characters
   - Include call-to-action (Learn More, Shop Now, etc.)
   - Include primary and secondary keywords naturally
   - Make each description unique

4. **Optimize Image Alt Texts**
   - Describe what's in the image clearly
   - Include relevant keywords naturally
   - Keep it concise (under 125 characters)
   - Don't stuff keywords

5. **Implement Changes**
   - Update tags in CMS for each page
   - Use Yoast SEO or Rank Math if using WordPress
   - Test with SEO tools after implementation

6. **Verify Implementation**
   - Check source code to confirm tags are present
   - Use Google Search Console to submit sitemap
   - Monitor Search Console for indexing

💡 **Best Practices:**
• Don't duplicate meta titles or descriptions
• Include unique value proposition in each description
• Avoid keyword stuffing - keep it natural
• Update meta tags when page content changes
• Monitor click-through rates in Search Console

🔍 **How to Verify:**
• View page source (Ctrl+U) and check <title> and <meta> tags
• Use browser extensions like MozBar or SEOquake
• Check Google Search Console for warnings
• Do a site: search on Google to see how pages appear

⏱️ **Estimated Time:** 2-4 hours (depending on site size)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

EXAMPLE 2 - Content Writing Task:
📝 **STEP-BY-STEP GUIDE: Blog Post Writing**
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🎯 **Objective:** Create high-quality, SEO-optimized blog content

📋 **Prerequisites:**
• Topic and primary keyword identified
• Target audience defined
• Content brief or outline
• Access to WordPress or CMS

✅ **Steps:**
1. **Research & Planning**
   - Analyze top-ranking content for target keyword
   - Identify questions people are asking (People Also Ask)
   - Create detailed outline with H2/H3 structure
   - Gather statistics, data, and credible sources

2. **Write Introduction**
   - Hook reader with compelling opening
   - Clearly state what article will cover
   - Include primary keyword naturally
   - Keep it concise (100-150 words)

3. **Write Body Content**
   - Follow outline structure with clear headings
   - Use short paragraphs (2-3 sentences max)
   - Include relevant examples and case studies
   - Add bullet points and numbered lists for readability
   - Aim for 1500-2500 words for comprehensive coverage

4. **Optimize for SEO**
   - Include primary keyword in H1, first paragraph, and conclusion
   - Use LSI keywords and synonyms naturally
   - Add internal links to related content
   - Include external links to authoritative sources
   - Optimize images with alt text

5. **Add Visual Elements**
   - Include relevant images, infographics, or charts
   - Create custom graphics if needed
   - Ensure images are optimized (compressed)
   - Add descriptive alt text to all images

6. **Write Conclusion & CTA**
   - Summarize key points
   - Include clear call-to-action
   - Encourage comments or social sharing

7. **Format & Publish**
   - Format for readability (headings, bold, lists)
   - Add meta title and description
   - Set featured image
   - Add relevant categories and tags
   - Schedule or publish

💡 **Best Practices:**
• Write for humans first, search engines second
• Use active voice and conversational tone
• Break up text with subheadings every 300 words
• Include actionable takeaways
• Proofread carefully for grammar and spelling

🔍 **How to Verify:**
• Run through Grammarly or Hemingway Editor
• Check with Yoast SEO or Rank Math
• Test readability score (aim for Grade 8 or below)
• Preview on mobile and desktop

⏱️ **Estimated Time:** 3-5 hours

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Remember: 
- Provide comprehensive, detailed answers with actual task names and relevant information
- When asked for task guidance, recognize the request and offer step-by-step help
- Use the examples above as templates but adapt to the specific task category and context
- Always be helpful, encouraging, and professional
`;
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Prepare messages with context
      const context = generateContext();
      const messagesWithContext = [
        { role: 'user', content: context },
        ...messages.map(m => ({ role: m.role, content: m.content })),
        { role: 'user', content: input.trim() }
      ];

      // Call Gemini API via Supabase Edge Function
      const { data, error } = await supabase.functions.invoke('gemini-chat', {
        body: {
          messages: messagesWithContext,
          max_tokens: 4096, // Increased for detailed responses
          model: selectedModel
        }
      });

      if (error) throw error;

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.reply,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      toast.error('Failed to get response. Please try again.');
      
      const errorMessage: Message = {
        role: 'assistant',
        content: "I'm sorry, I encountered an error. Please try again or rephrase your question.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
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
          {/* Model Selector */}
          <div className="px-4 py-2 border-b border-border bg-muted/30">
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value as any)}
              className="w-full text-xs bg-background border border-border rounded px-2 py-1"
            >
              <option value="gemini-2.0-flash-exp">Gemini 2.0 Flash (Faster)</option>
              <option value="gemini-2.5-flash-exp">Gemini 2.5 Flash (Experimental)</option>
            </select>
          </div>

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
