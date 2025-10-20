# 🎯 Napollo SEO Task Management System

A comprehensive task management CRM built with React, TypeScript, and Supabase, specifically designed for SEO departments and agencies.

![Made with React](https://img.shields.io/badge/React-18.3.1-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6.3-blue?logo=typescript)
![Supabase](https://img.shields.io/badge/Supabase-Powered-green?logo=supabase)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4.19-06B6D4?logo=tailwindcss)

## 🌟 Features

### 📋 Task Management
- ✅ Create, edit, and delete tasks
- ✅ Assign tasks to team members (dropdown + custom names)
- ✅ Set due dates and priorities
- ✅ Track task status (Not Started, In Progress, In Review, Completed)
- ✅ Categorize tasks (On Page SEO, GMB SEO, Off Page SEO, Social Media, Content Writing)
- ✅ Filter by status, category, and assignee
- ✅ Star/bookmark important tasks
- ✅ Add comments and notes

### 👥 User Management
- ✅ Role-based access control (Viewer, Task Creator, Limited Admin, Full Admin)
- ✅ **NEW: Granular Permissions System** - Configure 15+ specific permissions for each role
- ✅ User approval workflow
- ✅ Profile management
- ✅ Team member directory
- ✅ Real-time permission updates

### 🏢 Client Management
- ✅ Add and manage multiple clients
- ✅ Client-specific task views
- ✅ Upload project assets
- ✅ Client dashboard with progress tracking

### 📊 Reporting & Analytics
- ✅ Task completion statistics
- ✅ Progress tracking with visual charts
- ✅ Export to PDF reports
- ✅ Export to Excel spreadsheets
- ✅ Screenshot capture of reports

### 🔔 Integrations
- ✅ **Microsoft Teams** notifications via Power Automate
- ✅ Real-time task notifications
- ✅ Formatted message cards with task details

### 🎨 UI/UX
- ✅ Modern, responsive design
- ✅ Mobile-friendly interface
- ✅ Dark mode support (Tailwind CSS)
- ✅ Accessible components (Radix UI)
- ✅ Toast notifications
- ✅ Loading states and error handling

## 🛠️ Tech Stack

### Frontend
- **React 18.3.1** - UI library
- **TypeScript 5.6.3** - Type safety
- **Vite 5.4.19** - Build tool & dev server
- **Tailwind CSS 3.4.19** - Utility-first styling
- **Shadcn/UI** - Component library
- **Radix UI** - Accessible primitives
- **Lucide Icons** - Icon set

### Backend & Database
- **Supabase** - Backend as a Service (BaaS)
  - PostgreSQL database
  - Authentication & authorization
  - Row Level Security (RLS)
  - Real-time subscriptions
  - File storage

### Additional Libraries
- **React Router DOM 7.1.3** - Client-side routing
- **jsPDF** - PDF generation
- **xlsx** - Excel export
- **html2canvas** - Screenshot capture
- **date-fns** - Date formatting
- **sonner** - Toast notifications

## 📦 Installation

### Prerequisites
- Node.js 18+
- npm or yarn
- Supabase account

### Setup Steps

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/task-manager.git
cd task-manager
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure Supabase**
Update `src/lib/supabase.ts` with your credentials

4. **Start development server**
```bash
npm run dev
```

5. **Build for production**
```bash
npm run build
```

## 🗄️ Database Schema

See database tables: user_profiles, clients, tasks, assets, assignees, categories

## 🔐 Authentication & Security

- Row Level Security (RLS)
- JWT authentication via Supabase
- Role-based access control
- Password hashing (bcrypt)

## 🚀 Deployment

```bash
npm run build
```

Upload `dist/` folder to your hosting provider.

## 📱 MS Teams Integration

Configure Power Automate webhook in `src/lib/teams-notification.ts`

## 🤝 Contributing

Developed by **Napollo** by Shahzaib Ul Hassan

## 📄 License

© 2025 Napollo. All rights reserved.

---

**🎉 Built using React, TypeScript, and Supabase**
