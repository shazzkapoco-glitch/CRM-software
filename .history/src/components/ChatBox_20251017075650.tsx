import { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X, Minimize2, Maximize2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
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
      content: "Hi! I'm your Napollo CRM assistant. Ask me anything about your tasks, clients, or team members. For example:\n\n• How many tasks are in progress?\n• Show me overdue tasks\n• Which tasks are assigned to John?\n• What's the status of Client X?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<'gemini-2.0-flash-exp' | 'gemini-2.5-flash-exp'>('gemini-2.0-flash-exp');
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Generate context about the database for Gemini
  const generateContext = () => {
    const totalTasks = tasks.length;
    const tasksByStatus = tasks.reduce((acc, task) => {
      acc[task.status] = (acc[task.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const tasksByClient = tasks.reduce((acc, task) => {
      const clientName = clients.find(c => c.id === task.client_id)?.name || 'Unknown';
      acc[clientName] = (acc[clientName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const tasksByAssignee = tasks.reduce((acc, task) => {
      const assigneeName = task.assigned_to || 'Unassigned';
      acc[assigneeName] = (acc[assigneeName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const overdueTasks = tasks.filter(task => {
      if (!task.due_date) return false;
      const dueDate = new Date(task.due_date);
      return dueDate < new Date() && task.status !== 'Completed';
    });

    const completedToday = tasks.filter(task => {
      if (!task.completed_date) return false;
      const completed = new Date(task.completed_date);
      const today = new Date();
      return completed.toDateString() === today.toDateString();
    });

    return `
You are a helpful assistant for the Napollo CRM Task Management System. Here's the current database state:

SUMMARY:
- Total Tasks: ${totalTasks}
- Total Clients: ${clients.length}
- Total Team Members: ${assignees.length}
- Overdue Tasks: ${overdueTasks.length}
- Completed Today: ${completedToday.length}

TASKS BY STATUS:
${Object.entries(tasksByStatus).map(([status, count]) => `- ${status}: ${count}`).join('\n')}

TASKS BY CLIENT:
${Object.entries(tasksByClient).slice(0, 10).map(([client, count]) => `- ${client}: ${count} tasks`).join('\n')}

TASKS BY ASSIGNEE:
${Object.entries(tasksByAssignee).map(([assignee, count]) => `- ${assignee}: ${count} tasks`).join('\n')}

RECENT TASKS (Last 5):
${tasks.slice(-5).map(task => {
  const client = clients.find(c => c.id === task.client_id)?.name || 'Unknown';
  return `- [${task.status}] ${task.title} (Client: ${client}, Due: ${task.due_date || 'No due date'})`;
}).join('\n')}

OVERDUE TASKS:
${overdueTasks.slice(0, 5).map(task => {
  const client = clients.find(c => c.id === task.client_id)?.name || 'Unknown';
  return `- ${task.title} (Client: ${client}, Due: ${task.due_date})`;
}).join('\n')}

Please answer questions about this data in a friendly, conversational way. When providing numbers or lists, format them clearly. If asked about specific tasks or clients, provide detailed information.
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
          max_tokens: 2048,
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
            <div className="space-y-4" ref={scrollRef}>
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    <p className="text-xs opacity-70 mt-1">
                      {message.timestamp.toLocaleTimeString([], { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </p>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-muted rounded-lg p-3">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Input */}
          <div className="p-4 border-t border-border">
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask about your tasks..."
                disabled={isLoading}
                className="flex-1"
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                size="icon"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
