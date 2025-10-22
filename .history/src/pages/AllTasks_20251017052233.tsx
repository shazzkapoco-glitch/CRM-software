import { useMemo, useState } from "react";
import { useClientTasks } from "@/hooks/useClientTasks";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
  CheckCircle2, 
  Timer, 
  Eye, 
  CircleDot, 
  User as UserIcon, 
  Download, 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  LayoutList, 
  LayoutGrid,
  Search
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

function formatDate(dateStr?: string | null) {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString();
  } catch {
    return String(dateStr);
  }
}

const AllTasks = () => {
  const navigate = useNavigate();
  const { allTasks = [], allClients = [], loading } = useClientTasks();
  
  // View mode state
  const [viewMode, setViewMode] = useState<'card' | 'compact'>('compact');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());

  const clientNameById = useMemo(() => {
    const m = new Map<string | number, string>();
    allClients.forEach((c: any) => m.set(c.id, c.name));
    return m;
  }, [allClients]);

  const today = useMemo(() => new Date().toISOString().split("T")[0], []);
  const yesterday = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split("T")[0];
  }, []);

  const tasksWithClient = useMemo(() => {
    return (allTasks || []).map((t: any) => ({
      id: t.id,
      task: t.task,
      description: t.description,
      status: t.status,
      category: t.category,
      client_id: t.client_id,
      client_name: clientNameById.get(t.client_id) || `Client ${t.client_id}`,
      created_date: t.created_date,
      due_date: t.due_date,
      created_at: t.created_at,
      completed_at: t.completed_at,
      starred: t.starred,
      assigned_to: t.assigned_to,
      estimated_duration: t.estimated_duration,
    }));
  }, [allTasks, clientNameById]);

  // Filter tasks based on search query
  const filteredTasks = useMemo(() => {
    if (!searchQuery) return tasksWithClient;
    const query = searchQuery.toLowerCase();
    return tasksWithClient.filter(t => 
      t.task?.toLowerCase().includes(query) ||
      t.description?.toLowerCase().includes(query) ||
      t.client_name?.toLowerCase().includes(query) ||
      t.category?.toLowerCase().includes(query) ||
      t.assigned_to?.toLowerCase().includes(query)
    );
  }, [tasksWithClient, searchQuery]);

  const toggleSection = (sectionId: string) => {
    setCollapsedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  };

  const todaysTasks = useMemo(
    () => filteredTasks.filter(t => t.created_date === today),
    [filteredTasks, today]
  );

  const inProgressTasks = useMemo(
    () => filteredTasks.filter(t => t.status === "In-progress"),
    [filteredTasks]
  );

  const inReviewTasks = useMemo(
    () => filteredTasks.filter(t => t.status === "In Review"),
    [filteredTasks]
  );

  const todaysCompletedTasks = useMemo(() => {
    return filteredTasks.filter(t => {
      if (t.status !== "Completed") return false;
      if (t.completed_at) {
        const d = String(t.completed_at).slice(0, 10);
        return d === today;
      }
      // Fallback: consider created_date when completed_at not available
      return t.created_date === today;
    });
  }, [tasksWithClient, today]);

  const missedDueDateTasks = useMemo(() => {
    return filteredTasks.filter(t => t.due_date && String(t.due_date) < today && t.status !== "Completed");
  }, [filteredTasks, today]);

  const yesterdaysTasks = useMemo(
    () => filteredTasks.filter(t => t.created_date === yesterday),
    [filteredTasks, yesterday]
  );

  const statusClass = (status: string) => {
    switch (status) {
      case "Completed":
        return "bg-emerald-100 text-emerald-700 border border-emerald-200";
      case "In-progress":
        return "bg-amber-100 text-amber-700 border border-amber-200";
      case "In Review":
        return "bg-sky-100 text-sky-700 border border-sky-200";
      default:
        return "bg-muted text-muted-foreground border border-border/60";
    }
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case "Completed":
        return <CheckCircle2 className="w-3.5 h-3.5" />;
      case "In-progress":
        return <Timer className="w-3.5 h-3.5" />;
      case "In Review":
        return <Eye className="w-3.5 h-3.5" />;
      default:
        return <CircleDot className="w-3.5 h-3.5" />;
    }
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const sections: { title: string; items: any[] }[] = [
      { title: `Today's Tasks (${today})`, items: todaysTasks },
      { title: `Yesterday's Tasks (${yesterday})`, items: yesterdaysTasks },
      { title: "All In-progress", items: inProgressTasks },
      { title: "All In Review", items: inReviewTasks },
      { title: "Today's Completed", items: todaysCompletedTasks },
      { title: "Missed Due Date", items: missedDueDateTasks },
    ];

    let startY = 16;
    doc.setFontSize(16);
    doc.text("All Clients — Task Overview", 14, startY);
    startY += 6;

    sections.forEach((sec, idx) => {
      if (!sec.items || sec.items.length === 0) return;
      const y = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 10 : startY + (idx === 0 ? 4 : 0);
      doc.setFontSize(12);
      doc.text(`${sec.title} (${sec.items.length})`, 14, y);
      autoTable(doc, {
        startY: y + 2,
        head: [["Task", "Client", "Status", "Category", "Assignee", "Created", "Due", "Completed"]],
        body: sec.items.map((t) => [
          t.task,
          t.client_name,
          t.status,
          t.category || "-",
          t.assigned_to || "-",
          t.created_date ? String(t.created_date) : "-",
          t.due_date ? String(t.due_date) : "-",
          t.completed_at ? String(t.completed_at).slice(0, 10) : "-",
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [99, 102, 241] },
        alternateRowStyles: { fillColor: [245, 247, 255] },
        margin: { left: 14, right: 14 },
      });
    });

    const filename = `all-clients-overview-${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(filename);
  };

  const Section = ({ 
    title, 
    items, 
    variant = "default",
    sectionId 
  }: { 
    title: string; 
    items: any[]; 
    variant?: 'default' | 'danger' | 'success' | 'warning';
    sectionId: string;
  }) => {
    const isCollapsed = collapsedSections.has(sectionId);
    
    return (
      <Card
        className={
          "shadow-sm border " +
          (variant === 'danger'
            ? "border-red-200 bg-red-50 dark:bg-red-950/10"
            : variant === 'success'
            ? "border-emerald-200 bg-emerald-50 dark:bg-emerald-950/10"
            : variant === 'warning'
            ? "border-amber-200 bg-amber-50 dark:bg-amber-950/10"
            : "border-border/60")
        }
      >
        <CardHeader className="pb-3 cursor-pointer hover:bg-muted/30 transition-colors" onClick={() => toggleSection(sectionId)}>
          <CardTitle className="flex items-center justify-between text-base sm:text-lg font-semibold">
            <span className="flex items-center gap-2">
              {variant === 'danger' && <AlertTriangle className="w-4 h-4 text-red-600" />}
              <span className="inline-block w-1.5 h-5 rounded bg-primary/60" />
              <span>{title}</span>
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm text-muted-foreground">{items.length} task(s)</span>
              {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </div>
          </CardTitle>
        </CardHeader>
        
        {!isCollapsed && (
          <CardContent className="pt-0">
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">No tasks</p>
            ) : viewMode === 'compact' ? (
              // Compact Table View
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-border">
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="pb-2 font-medium">Task</th>
                      <th className="pb-2 font-medium">Client</th>
                      <th className="pb-2 font-medium">Status</th>
                      <th className="pb-2 font-medium hidden sm:table-cell">Category</th>
                      <th className="pb-2 font-medium hidden md:table-cell">Assignee</th>
                      <th className="pb-2 font-medium hidden lg:table-cell">Due</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((t) => (
                      <tr key={t.id} className="border-b border-border/50 hover:bg-muted/40 transition-colors">
                        <td className="py-2 pr-2">
                          <div className="font-medium text-sm leading-tight">{t.task}</div>
                          {t.description && (
                            <div className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{t.description}</div>
                          )}
                        </td>
                        <td className="py-2 px-2">
                          <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary whitespace-nowrap">
                            {t.client_name}
                          </span>
                        </td>
                        <td className="py-2 px-2">
                          <span className={"inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs whitespace-nowrap " + statusClass(t.status)}>
                            {statusIcon(t.status)}
                            <span className="font-medium">{t.status}</span>
                          </span>
                        </td>
                        <td className="py-2 px-2 hidden sm:table-cell">
                          <span className="text-xs text-muted-foreground">{t.category || '-'}</span>
                        </td>
                        <td className="py-2 px-2 hidden md:table-cell">
                          {t.assigned_to ? (
                            <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border border-primary/20 bg-primary/10 text-primary whitespace-nowrap">
                              <UserIcon className="w-3 h-3" />
                              {t.assigned_to}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="py-2 px-2 hidden lg:table-cell">
                          {t.due_date ? (
                            <span className={"text-xs " + ((t.due_date < today && t.status !== 'Completed') ? 'text-destructive font-medium' : 'text-muted-foreground')}>
                              {formatDate(t.due_date)}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              // Card View
              <div className="grid gap-3">
                {items.map((t) => (
                  <div key={t.id} className="p-3 rounded-lg border border-border/60 bg-background hover:bg-muted/40 hover:shadow-sm transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold leading-snug">
                          {t.task}
                          <span className="ml-2 inline-block text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary align-middle">{t.client_name}</span>
                        </p>
                        {t.description && (
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{t.description}</p>
                        )}
                        <div className="text-[11px] text-muted-foreground flex flex-wrap gap-2 mt-1 items-center">
                          {/* Status pill */}
                          <span className={"inline-flex items-center gap-1 px-2 py-0.5 rounded-full " + statusClass(t.status)}>
                            {statusIcon(t.status)}
                            <span className="font-medium">{t.status}</span>
                          </span>
                          {/* Category text (optional) */}
                          {t.category && (
                            <span className="px-2 py-0.5 rounded-full border border-border/50 bg-background/60">{t.category}</span>
                          )}
                          {/* Assignee pill */}
                          {t.assigned_to && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-primary/20 bg-primary/10 text-primary">
                              <UserIcon className="w-3.5 h-3.5" />
                              <span className="font-medium">{t.assigned_to}</span>
                            </span>
                          )}
                          {/* Due date, with highlight if overdue */}
                          {t.due_date && (
                            <span className={(t.due_date < today && t.status !== 'Completed') ? 'text-destructive font-medium' : ''}>
                              Due: {formatDate(t.due_date)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-[11px] text-muted-foreground shrink-0 text-right">
                        <div>Created: {formatDate(t.created_date)}</div>
                        {t.completed_at && <div>Completed: {formatDate(String(t.completed_at))}</div>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        )}
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-gradient-to-r from-primary/10 to-accent/10">
        <div className="container mx-auto px-3 xs:px-4 py-3 sm:py-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h1 className="text-xl sm:text-2xl font-extrabold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              All Clients — Task Overview
            </h1>
            <div className="flex gap-2 w-full sm:w-auto flex-wrap">
              <Button variant="outline" size="sm" className="h-8 sm:h-9" onClick={() => navigate('/')}>Back</Button>
              <Button variant="outline" size="sm" className="h-8 sm:h-9 gap-2" onClick={handleExportPDF}>
                <Download className="w-4 h-4" />
                <span className="hidden xs:inline">Export PDF</span>
                <span className="xs:hidden">PDF</span>
              </Button>
            </div>
          </div>
          
          {/* Search and View Toggle */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search tasks, clients, categories, assignees..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
            
            <div className="flex gap-2 items-center">
              <span className="text-xs text-muted-foreground hidden sm:inline">View:</span>
              <div className="flex gap-1 border border-border rounded-md p-1">
                <Button
                  variant={viewMode === 'compact' ? 'default' : 'ghost'}
                  size="sm"
                  className="h-7 px-2 gap-1.5"
                  onClick={() => setViewMode('compact')}
                >
                  <LayoutList className="w-3.5 h-3.5" />
                  <span className="text-xs">Compact</span>
                </Button>
                <Button
                  variant={viewMode === 'card' ? 'default' : 'ghost'}
                  size="sm"
                  className="h-7 px-2 gap-1.5"
                  onClick={() => setViewMode('card')}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="text-xs">Card</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 xs:px-4 py-6 sm:py-8 space-y-6">
        {loading ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            <Section title={`Today's Tasks (${today})`} items={todaysTasks} sectionId="today" />
            <Section title={`Yesterday's Tasks (${yesterday})`} items={yesterdaysTasks} sectionId="yesterday" />
            <Section title="All In-progress" items={inProgressTasks} sectionId="in-progress" />
            <Section title="All In Review" items={inReviewTasks} variant="warning" sectionId="in-review" />
            <Section title="Today's Completed" items={todaysCompletedTasks} variant="success" sectionId="completed" />
            <Section title="Missed Due Date" items={missedDueDateTasks} variant="danger" sectionId="missed" />
          </div>
        )}
      </main>
    </div>
  );
};

export default AllTasks;
