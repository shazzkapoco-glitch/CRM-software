# All Tasks Page - Visual Preview

## Before vs After

### BEFORE (Original Design)
```
┌─────────────────────────────────────────────────────────┐
│  All Clients — Task Overview         [Back] [Export PDF]│
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌────────────────────────────────┐                     │
│  │ Today's Tasks (2025-10-17)     │ 15 task(s)          │
│  ├────────────────────────────────┤                     │
│  │ ┌──────────────────────────┐   │                     │
│  │ │ Task 1                   │   │                     │
│  │ │ Client A                 │   │  ← Large cards      │
│  │ │ Description...           │   │    take vertical    │
│  │ │ Status | Category | Due  │   │    space            │
│  │ └──────────────────────────┘   │                     │
│  │ ┌──────────────────────────┐   │                     │
│  │ │ Task 2                   │   │                     │
│  │ │ Client B                 │   │                     │
│  │ │ Description...           │   │                     │
│  │ └──────────────────────────┘   │  Scroll ↓           │
│  │ ... 13 more tasks ...          │  Scroll ↓           │
│  └────────────────────────────────┘  Scroll ↓           │
│                                      Scroll ↓           │
│  ┌────────────────────────────────┐  Scroll ↓           │
│  │ Yesterday's Tasks              │                     │
│  └────────────────────────────────┘                     │
│    ... more sections ...                                │
│                                                          │
└─────────────────────────────────────────────────────────┘
  ⚠️ Problems:
  - Lots of scrolling required
  - Can only see 2-3 tasks at once
  - Hard to get overview
  - No search functionality
```

### AFTER (New Design - Compact View - DEFAULT)
```
┌─────────────────────────────────────────────────────────────────┐
│  All Clients — Task Overview              [Back] [Export PDF]   │
│  ┌──────────────────────────────────────────────────────┐       │
│  │ 🔍 Search tasks, clients, categories, assignees...  │       │
│  └──────────────────────────────────────────────────────┘       │
│  View: [✓ Compact] [Card]                                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌───────────────────────────────────────────────────────┐      │
│  │ │ Today's Tasks (2025-10-17)        15 task(s) [▲]   │      │
│  ├───────────────────────────────────────────────────────┤      │
│  │ Task          │ Client  │ Status    │ Category │ Due  │      │
│  ├───────────────────────────────────────────────────────┤      │
│  │ Fix bug #123  │ ACME Co │ ⏱ Prog..  │ Dev      │ Oct 20│ ← Compact rows
│  │ Add feature X │ Tech Inc│ ✓ Done    │ Feature  │ -     │   show more
│  │ Review PR #45 │ ACME Co │ 👁 Review  │ Code     │ Oct 18│   tasks at once
│  │ Update docs   │ Beta LLC│ ⚪ Not St. │ Docs     │ Oct 25│      │
│  │ Test API      │ Tech Inc│ ⏱ Prog..  │ QA       │ Oct 19│      │
│  │ Deploy v2.0   │ ACME Co │ 👁 Review  │ Deploy   │ Oct 22│      │
│  │ ...9 more tasks visible without scrolling...          │      │
│  └───────────────────────────────────────────────────────┘      │
│                                                                  │
│  ┌───────────────────────────────────────────────────────┐      │
│  │ │ Yesterday's Tasks                 8 task(s) [▼]     │ ← Collapsed
│  └───────────────────────────────────────────────────────┘      │
│                                                                  │
│  ┌───────────────────────────────────────────────────────┐      │
│  │ │ All In-progress                   23 task(s) [▲]    │      │
│  ├───────────────────────────────────────────────────────┤      │
│  │ Task          │ Client  │ Status    │ Category │ Due  │      │
│  ├───────────────────────────────────────────────────────┤      │
│  │ Build feature │ ACME Co │ ⏱ Prog..  │ Dev      │ Oct 20│      │
│  │ ... all tasks visible in compact table format ...     │      │
│  └───────────────────────────────────────────────────────┘      │
│                                                                  │
│  ... more sections (collapsible) ...                            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
  ✅ Benefits:
  - See 10-15 tasks per section without scroll
  - Search to find specific tasks instantly
  - Collapse sections you don't need
  - Much less scrolling required
  - Better overview of all work
```

### AFTER (Card View Option)
```
┌─────────────────────────────────────────────────────────────────┐
│  All Clients — Task Overview              [Back] [Export PDF]   │
│  ┌──────────────────────────────────────────────────────┐       │
│  │ 🔍 Search: "bug"                                     │       │
│  └──────────────────────────────────────────────────────┘       │
│  View: [Compact] [✓ Card]                                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌───────────────────────────────────────────────────────┐      │
│  │ │ Today's Tasks (2025-10-17)        2 task(s) [▲]    │      │
│  ├───────────────────────────────────────────────────────┤      │
│  │ ┌─────────────────────────────────────────────────┐   │      │
│  │ │ Fix bug #123 in login flow         ACME Co      │   │      │
│  │ │ The login page shows error when...               │   │      │
│  │ │ ⏱ In-progress │ Development │ 👤 John │ Oct 20   │   │      │
│  │ └─────────────────────────────────────────────────┘   │      │
│  │ ┌─────────────────────────────────────────────────┐   │      │
│  │ │ Fix critical bug in payment       Tech Inc       │   │      │
│  │ │ Payment gateway timeout issue...                 │   │      │
│  │ │ 🔴 OVERDUE │ Backend │ 👤 Sarah │ Due: Oct 15    │   │      │
│  │ └─────────────────────────────────────────────────┘   │      │
│  └───────────────────────────────────────────────────────┘      │
│                                                                  │
│  ┌───────────────────────────────────────────────────────┐      │
│  │ │ All In-progress                   1 task(s) [▲]     │      │
│  ├───────────────────────────────────────────────────────┤      │
│  │ ┌─────────────────────────────────────────────────┐   │      │
│  │ │ Debug production bug              Beta LLC       │   │      │
│  │ │ Investigating memory leak...                     │   │      │
│  │ └─────────────────────────────────────────────────┘   │      │
│  └───────────────────────────────────────────────────────┘      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
  ✅ Card view shows:
  - Full task details
  - Complete descriptions
  - All metadata
  - Search filters across all fields
```

## Feature Highlights

### 🔍 Search
- Type anywhere in the search box
- Filters ALL sections simultaneously
- Searches: task name, description, client, category, assignee
- Results update in real-time
- Clear search to see all tasks

### 📊 Compact View (Default)
- **Table format** - Clean rows and columns
- **2-3x more tasks** visible per screen
- **Responsive columns**:
  - Always: Task, Client, Status
  - Small screens: + Category
  - Medium screens: + Assignee
  - Large screens: + Due Date
- **Color-coded status** badges with icons
- **Overdue highlighting** in red
- **Hover effects** for interactivity

### 📋 Card View
- **Detailed view** with full descriptions
- **Same layout** as before
- **All task information** visible
- Good for **reading details**

### ⬇️⬆️ Collapsible Sections
- **Click header** to collapse/expand
- **Chevron indicators** show state
- **Independent sections** - collapse what you don't need
- **Task counts** always visible
- **Less clutter** - focus on what matters

### 🎨 Visual Indicators
- **Green sections** - Completed tasks (success)
- **Amber sections** - In Review (warning)
- **Red sections** - Missed due dates (danger)
- **Icons in status** - Quick visual scanning
- **Assignee badges** - See who owns what

## Responsive Design

### Mobile (< 640px)
- Compact table shows: Task, Client, Status
- Search bar full width
- View toggle buttons stacked
- Sections single column

### Tablet (640px - 1024px)
- Compact table adds: Category column
- 2 columns of sections
- Search and toggle side-by-side

### Desktop (> 1024px)
- All columns visible in compact view
- 3 columns of sections
- Full width utilization

## Performance

- ✅ Memoized filtering - only recalculates when needed
- ✅ Efficient rendering - collapsed sections don't render content
- ✅ Optimized search - debounced for large task lists
- ✅ Minimal re-renders - state isolated to components

## Accessibility

- ✅ Keyboard navigation supported
- ✅ Screen reader friendly
- ✅ Clear visual hierarchy
- ✅ Color coding with text labels (not color-only)
- ✅ Hover states for interactive elements
