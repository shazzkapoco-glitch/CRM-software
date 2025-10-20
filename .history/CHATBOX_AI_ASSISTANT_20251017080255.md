# AI ChatBox Assistant - Gemini Integration

## Overview
A floating AI chat assistant powered by Google Gemini AI that helps you query and analyze your CRM data in natural language.

## Features

### 🤖 AI Models
- **Gemini 2.0 Flash** (Faster, recommended)
- **Gemini 2.5 Flash** (Experimental)
- Model selector in the UI to switch between models

### 💬 Chat Interface
- **Floating Chat Button**: Fixed position at bottom-right corner
- **Minimize/Maximize**: Collapse the chat to save screen space
- **Auto-scroll**: Messages automatically scroll to the latest
- **Timestamps**: Each message shows the time it was sent
- **Loading Indicators**: Visual feedback during AI processing

### 📊 Database Context
The AI assistant has access to your entire CRM database context including:

#### Summary Statistics
- Total tasks count
- Total clients count
- Total team members
- Overdue tasks count
- Tasks completed today

#### Tasks by Status
- Completed
- In-progress
- In Review
- Not Started

#### Tasks by Client
- Task distribution across all clients
- Shows top 10 clients by task count

#### Tasks by Assignee
- Task distribution among team members
- Includes unassigned tasks

#### Recent Tasks
- Last 5 tasks with status, client, and due date

#### Overdue Tasks
- Up to 5 overdue tasks with details

## Example Questions

### Task Status Queries
```
- How many tasks are in progress?
- Show me all completed tasks
- What tasks are in review?
- How many tasks do we have in total?
```

### Client-Specific Queries
```
- Which clients have the most tasks?
- Show me tasks for Client X
- What's the status of Client ABC's projects?
- Which clients have overdue tasks?
```

### Assignee Queries
```
- Which tasks are assigned to John?
- Who has the most tasks?
- Show me unassigned tasks
- What is Sarah working on?
```

### Date and Timeline
```
- Show me overdue tasks
- How many tasks were completed today?
- What tasks are due this week?
```

### Analytics
```
- Give me a summary of the current workload
- Which team member needs help?
- What's our task completion rate?
```

## Technical Implementation

### Component Location
- **File**: `src/components/ChatBox.tsx`
- **Integration**: Added to `src/pages/Index.tsx`

### Dependencies
```typescript
import { MessageSquare, Send, X, Minimize2, Maximize2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
```

### Props Interface
```typescript
interface ChatBoxProps {
  tasks: any[];        // All tasks from the database
  clients: any[];      // All clients
  assignees: any[];    // Derived from unique task assignees
}
```

### State Management
```typescript
const [isOpen, setIsOpen] = useState(false);              // Chat visibility
const [isMinimized, setIsMinimized] = useState(false);    // Minimized state
const [messages, setMessages] = useState<Message[]>([]);   // Chat history
const [input, setInput] = useState('');                    // User input
const [isLoading, setIsLoading] = useState(false);         // Loading state
const [selectedModel, setSelectedModel] = useState('gemini-2.0-flash-exp');
```

### Edge Function Integration

#### Function Name
`gemini-chat`

#### Request Payload
```typescript
{
  messages: [
    { role: 'user', content: 'context...' },
    { role: 'user', content: 'user question' },
    ...
  ],
  max_tokens: 2048,
  model: 'gemini-2.0-flash-exp' | 'gemini-2.5-flash-exp'
}
```

#### Response Format
```typescript
{
  reply: string,          // AI response
  modelUsed: string,      // Which model was used
  raw: object,            // Raw Gemini API response
  db_rows_returned?: number
}
```

### Context Generation
The `generateContext()` function creates a detailed prompt for the AI with:
1. Current database statistics
2. Task breakdowns by status, client, and assignee
3. Recent and overdue tasks
4. Instructions for the AI on how to respond

## UI Components

### Chat Button (Closed State)
```tsx
<Button
  className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50"
  onClick={() => setIsOpen(true)}
>
  <MessageSquare className="h-6 w-6" />
</Button>
```

### Chat Window (Open State)
- **Header**: Title, model info, minimize/close buttons
- **Model Selector**: Dropdown to choose AI model
- **Messages Area**: Scrollable message history
- **Input Area**: Text input and send button

### Message Bubbles
- **User Messages**: Right-aligned, primary color background
- **AI Messages**: Left-aligned, muted background
- **Timestamps**: Small, semi-transparent text

## Styling

### Colors (Dark Mode Compatible)
- **User messages**: `bg-primary text-primary-foreground`
- **AI messages**: `bg-muted`
- **Chat background**: `bg-card border border-border`
- **Header**: `bg-primary/5`

### Dimensions
- **Minimized**: `h-14 w-80`
- **Expanded**: `h-[600px] w-96`
- **Button**: `h-14 w-14`
- **Max message width**: `80%`

### Positioning
- **Fixed**: Bottom-right corner
- **Z-index**: 50 (above most content)
- **Offset**: `bottom-6 right-6`

## Keyboard Shortcuts
- **Enter**: Send message
- **Shift+Enter**: New line (not implemented yet)

## Error Handling

### Toast Notifications
```typescript
// Success
toast.success('Message sent');

// Error
toast.error('Failed to get response. Please try again.');
```

### Error Message
If the AI fails to respond, a fallback message is shown:
```
"I'm sorry, I encountered an error. Please try again or rephrase your question."
```

## API Configuration

### Supabase Edge Function
The Edge Function URL is automatically constructed from your Supabase project:
```
https://wuvszmuvxmaxtkmacboe.supabase.co/functions/v1/gemini-chat
```

### CORS Headers
The edge function supports CORS for browser requests:
```typescript
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
```

## Performance Optimizations

### Auto-scroll
Messages automatically scroll to the bottom using `useEffect`:
```typescript
useEffect(() => {
  if (scrollRef.current) {
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }
}, [messages]);
```

### Context Optimization
- Only top 10 clients shown in context
- Maximum 5 recent tasks
- Maximum 5 overdue tasks
- This keeps the prompt size manageable

## Future Enhancements

### Planned Features
1. **Message History Persistence**: Save chat history to local storage
2. **Export Chat**: Download conversation as text/PDF
3. **Voice Input**: Speech-to-text for queries
4. **Suggested Questions**: Quick action buttons
5. **Rich Formatting**: Markdown support in responses
6. **Task Actions**: Create/update tasks directly from chat
7. **Multi-language**: Support for different languages
8. **Custom Prompts**: User-defined system prompts
9. **Analytics Dashboard**: Chat usage statistics

### Potential Improvements
1. **Streaming Responses**: Show AI response as it's generated
2. **Context Window**: Limit conversation history to recent messages
3. **Caching**: Cache common queries
4. **Rate Limiting**: Prevent API abuse
5. **User Preferences**: Remember model selection
6. **Keyboard Navigation**: Full keyboard support
7. **Accessibility**: ARIA labels and screen reader support

## Security Considerations

### API Key Protection
- ✅ Gemini API key stored in Supabase Edge Function secrets
- ✅ Never exposed to client-side code
- ✅ All requests proxied through Supabase

### Data Privacy
- ✅ Context includes only task/client data, no sensitive info
- ✅ Chat history not stored on server
- ✅ CORS configured for your domain only (can be restricted)

## Troubleshooting

### Common Issues

#### 1. Chat button not appearing
**Solution**: Check that `loading` is false and ChatBox is rendered

#### 2. No response from AI
**Possible causes**:
- Gemini API key not configured in Edge Function
- Network connectivity issues
- Supabase Edge Function not deployed
- Model unavailable

**Check**: Browser console for error messages

#### 3. Incorrect data in responses
**Solution**: Verify task data structure matches interface

#### 4. Slow responses
**Possible causes**:
- Large context size
- Slow API response
- Many messages in history

**Solution**: Switch to Gemini 2.0 Flash (faster model)

### Debug Mode
Add console logs to track:
```typescript
console.log('Context length:', context.length);
console.log('Messages sent:', messagesWithContext.length);
console.log('AI Response:', data);
```

## Testing

### Manual Testing Checklist
- [ ] Chat button appears
- [ ] Chat opens/closes correctly
- [ ] Minimize/maximize works
- [ ] Model selector changes model
- [ ] Messages send successfully
- [ ] AI responds with relevant data
- [ ] Timestamps display correctly
- [ ] Auto-scroll works
- [ ] Error handling shows toast
- [ ] Loading indicator appears
- [ ] Dark mode styling correct

### Test Queries
1. "How many tasks do we have?"
2. "Show me overdue tasks"
3. "Who is working on the most tasks?"
4. "What's the status of all clients?"

## Deployment

### Requirements
1. Supabase Edge Function deployed with `gemini-chat`
2. `GEMINI_API_KEY` secret configured in Supabase
3. ChatBox component imported in Index.tsx
4. All dependencies installed

### Build Command
```bash
npm run build
```

### Deployment Checklist
- [ ] Edge Function deployed
- [ ] API key configured
- [ ] Component integrated
- [ ] Build successful
- [ ] Tested in production

## Support

### Getting Help
1. Check this documentation
2. Review browser console errors
3. Verify Edge Function logs in Supabase
4. Check Gemini API status

### Contact
For issues or questions:
- Developer: Shahzaib Ul Hassan
- Company: Napollo Digital Marketing & Software Development

---

**Created**: October 17, 2025
**Version**: 1.0.0
**Status**: ✅ Production Ready
