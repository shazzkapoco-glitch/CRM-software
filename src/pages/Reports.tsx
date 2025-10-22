import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProgressStats } from "@/components/ProgressStats";
import { ArrowLeft, Download, TrendingUp, Clock, CheckCircle2, BarChart3 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TaskCategory } from "@/data/clients";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { useClientTasks } from "@/hooks/useClientTasks";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "@/hooks/use-toast";

const Reports = () => {
  const { clients, selectedClientId, currentClient, tasks, categories, switchClient } = useClientTasks();
  const navigate = useNavigate();

  // Categories are now dynamic from DB; provide static fallback to satisfy type
  const categoriesList: TaskCategory[] = (categories && categories.length > 0
    ? (categories as TaskCategory[])
    : ["On Page SEO", "GMB SEO", "Off Page SEO", "Social Media", "Content Writing"]);

  const completedTasks = tasks.filter(t => t.status === "Completed");
  const inProgressTasks = tasks.filter(t => t.status === "In-progress");
  const notStartedTasks = tasks.filter(t => t.status === "Not Started");
  
  const getDuration = (duration: number | string): number => typeof duration === 'number' ? duration : 0;
  
  const totalDuration = tasks.reduce((sum, task) => sum + getDuration(task.estimatedDuration), 0);
  const completedDuration = completedTasks.reduce((sum, task) => sum + getDuration(task.estimatedDuration), 0);
  const remainingDuration = totalDuration - completedDuration;

  // Chart data
  const chartData = categoriesList.map(category => {
    const categoryTasks = tasks.filter(t => t.category === category);
    const completed = categoryTasks.filter(t => t.status === "Completed").length;
    const inProgress = categoryTasks.filter(t => t.status === "In-progress").length;
    const notStarted = categoryTasks.filter(t => t.status === "Not Started").length;
    
    return {
      category: category.replace(" SEO", ""),
      Completed: completed,
      "In Progress": inProgress,
      "Not Started": notStarted,
      Total: categoryTasks.length
    };
  });

  const pieData = categoriesList.map(category => ({
    name: category,
    value: tasks.filter(t => t.category === category).length
  }));

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(var(--success))', 'hsl(var(--warning))', 'hsl(var(--info))'];

  const handleExport = () => {
    if (!currentClient) {
      toast({
        title: "Error",
        description: "No client selected",
        variant: "destructive",
      });
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Title
    doc.setFontSize(20);
    doc.text(`${currentClient.name} - SEO Report`, pageWidth / 2, 20, { align: "center" });
    
    // Date
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth / 2, 28, { align: "center" });

    // Summary Statistics
    doc.setFontSize(14);
    doc.text("Summary Statistics", 14, 40);
    
    const summaryData = [
      ["Total Tasks", tasks.length.toString()],
      ["Completed", completedTasks.length.toString()],
      ["In Progress", inProgressTasks.length.toString()],
      ["Not Started", notStartedTasks.length.toString()],
      ["Completion Rate", `${tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0}%`],
      ["Total Duration", `${totalDuration} days`],
      ["Completed Duration", `${completedDuration} days`],
      ["Remaining Duration", `${remainingDuration} days`],
    ];

    autoTable(doc, {
      startY: 45,
      head: [["Metric", "Value"]],
      body: summaryData,
      theme: "grid",
      headStyles: { fillColor: [79, 70, 229] },
    });

    // Category Breakdown
    doc.addPage();
    doc.setFontSize(14);
    doc.text("Tasks by Category", 14, 20);

    const categoryData = categories.map(category => {
      const categoryTasks = tasks.filter(t => t.category === category);
      const completed = categoryTasks.filter(t => t.status === "Completed").length;
      const inProgress = categoryTasks.filter(t => t.status === "In-progress").length;
      const notStarted = categoryTasks.filter(t => t.status === "Not Started").length;
      
      return [
        category,
        categoryTasks.length.toString(),
        completed.toString(),
        inProgress.toString(),
        notStarted.toString(),
      ];
    });

    autoTable(doc, {
      startY: 25,
      head: [["Category", "Total", "Completed", "In Progress", "Not Started"]],
      body: categoryData,
      theme: "grid",
      headStyles: { fillColor: [79, 70, 229] },
    });

    // Detailed Task List
    doc.addPage();
    doc.setFontSize(14);
    doc.text("Detailed Task List", 14, 20);

    const taskData = tasks.map(t => [
      t.id.toString(),
      t.task,
      t.category,
      t.status,
      t.assignedTo || "Unassigned",
      typeof t.estimatedDuration === 'number' ? `${t.estimatedDuration}d` : t.estimatedDuration,
    ]);

    autoTable(doc, {
      startY: 25,
      head: [["ID", "Task", "Category", "Status", "Assigned To", "Duration"]],
      body: taskData,
      theme: "grid",
      headStyles: { fillColor: [79, 70, 229] },
      styles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 15 },
        1: { cellWidth: 50 },
        2: { cellWidth: 35 },
        3: { cellWidth: 30 },
        4: { cellWidth: 30 },
        5: { cellWidth: 20 },
      },
    });

    // Save PDF
    doc.save(`${currentClient.name.toLowerCase()}-seo-report-${new Date().toISOString().split('T')[0]}.pdf`);
    
    toast({
      title: "Success",
      description: "Report exported successfully",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-3 xs:px-4 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3 sm:gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate("/")} className="h-8 w-8 sm:h-9 sm:w-9">
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold leading-tight">SEO Project Report</h1>
                <p className="text-xs sm:text-sm text-muted-foreground">Comprehensive progress analysis</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm text-muted-foreground">Client:</span>
                <Select value={selectedClientId} onValueChange={switchClient}>
                  <SelectTrigger className="w-[160px] sm:w-[200px] h-8 sm:h-10 text-xs sm:text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleExport} className="gap-2 h-8 sm:h-10 text-xs sm:text-sm justify-center shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all duration-300 hover:scale-105">
                <Download className="w-4 h-4" />
                <span className="hidden xs:inline">Export PDF</span>
                <span className="xs:hidden">Export</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
  <main className="container mx-auto px-3 xs:px-4 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* Debug Info - Remove after testing */}
        {currentClient && (
          <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
            Debug: Client ID: {currentClient.id}, Name: {currentClient.name}, 
            Looker URL: {currentClient.looker_studio_url || 'Not set'}
          </div>
        )}

        {/* Looker Studio Embedded Report */}
        {currentClient?.looker_studio_url && (
          <Card className="shadow-lg hover:shadow-xl transition-all duration-300 border-2 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" />
                Looker Studio Analytics Report
              </CardTitle>
              <CardDescription>
                Live analytics and insights for {currentClient.name}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 sm:p-6">
              <div className="w-full aspect-video bg-muted/30 rounded-lg overflow-hidden">
                <iframe
                  src={currentClient.looker_studio_url}
                  className="w-full h-full border-0"
                  allowFullScreen
                  sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                  title={`Looker Studio Report for ${currentClient.name}`}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-4 px-6 pb-2">
                This report is embedded from Looker Studio and shows real-time analytics data.
              </p>
            </CardContent>
          </Card>
        )}

        <ProgressStats tasks={tasks} clientName={currentClient?.name} />

        {/* Key Metrics */}
  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <Card className="border-2 border-success/20 shadow-lg shadow-success/10 hover:shadow-xl hover:shadow-success/20 transition-all duration-300 hover:scale-105 bg-gradient-to-br from-success/5 to-transparent">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-success" />
                Completion Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold bg-gradient-to-r from-success to-success/70 bg-clip-text text-transparent">
                {tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0}%
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {completedTasks.length} of {tasks.length} tasks completed
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 border-warning/20 shadow-lg shadow-warning/10 hover:shadow-xl hover:shadow-warning/20 transition-all duration-300 hover:scale-105 bg-gradient-to-br from-warning/5 to-transparent">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="w-4 h-4 text-warning" />
                Time Investment
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold bg-gradient-to-r from-warning to-warning/70 bg-clip-text text-transparent">{completedDuration}</div>
              <p className="text-xs text-muted-foreground mt-1">
                days completed of {totalDuration} total
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 border-info/20 shadow-lg shadow-info/10 hover:shadow-xl hover:shadow-info/20 transition-all duration-300 hover:scale-105 bg-gradient-to-br from-info/5 to-transparent">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-info" />
                Remaining Work
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold bg-gradient-to-r from-info to-info/70 bg-clip-text text-transparent">{remainingDuration}</div>
              <p className="text-xs text-muted-foreground mt-1">
                days estimated to complete
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Category Breakdown */}
  <Card className="shadow-lg hover:shadow-xl transition-all duration-300">
          <CardHeader>
            <CardTitle>Tasks by Category</CardTitle>
            <CardDescription>Distribution across all SEO categories</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
              {categoriesList.map(category => {
                const categoryTasks = tasks.filter(t => t.category === category);
                const categoryCompleted = categoryTasks.filter(t => t.status === "Completed");
                return (
                  <div key={category} className="p-4 border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg hover:shadow-lg hover:shadow-primary/20 hover:scale-105 transition-all duration-300 hover:border-primary/40">
                    <h4 className="font-semibold text-sm mb-2">{category}</h4>
                    <div className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">{categoryTasks.length}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {categoryCompleted.length} completed
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Task Details by Category */}
        <Tabs defaultValue="All" className="w-full">
          <div className="overflow-x-auto -mx-3 xs:-mx-4 px-3 xs:px-4 mb-4">
            <TabsList className="inline-flex sm:w-full justify-start h-auto gap-1 sm:gap-2 min-h-[44px]">
              <TabsTrigger
                key="All"
                value="All"
                className="text-xs sm:text-sm px-3 sm:px-4 py-2 touch-manipulation whitespace-nowrap font-semibold bg-gradient-to-r from-primary/10 to-accent/10 data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-white"
              >
                All
              </TabsTrigger>
              {categoriesList.map(category => (
                <TabsTrigger
                  key={category}
                  value={category}
                  className="text-xs sm:text-sm px-3 sm:px-4 py-2 touch-manipulation whitespace-nowrap"
                >
                  {category}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {/* All Tasks Tab */}
          <TabsContent key="All" value="All" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>All Completed Tasks</CardTitle>
                  <CardDescription>Successfully completed items across all categories</CardDescription>
                </CardHeader>
                <CardContent>
                  {completedTasks.length > 0 ? (
                    <ul className="space-y-2 max-h-80 overflow-y-auto">
                      {completedTasks.map(task => (
                        <li key={task.id} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="w-4 h-4 text-success mt-0.5 flex-shrink-0" />
                          <div className="flex-1">
                            <div className="font-medium">{task.task}</div>
                            <div className="text-xs text-muted-foreground">
                              {task.category} • {task.assignedTo || 'Unassigned'}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground text-sm">No completed tasks yet.</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>All In Progress Tasks</CardTitle>
                  <CardDescription>Currently active items across all categories</CardDescription>
                </CardHeader>
                <CardContent>
                  {inProgressTasks.length > 0 ? (
                    <ul className="space-y-2 max-h-80 overflow-y-auto">
                      {inProgressTasks.map(task => (
                        <li key={task.id} className="flex items-start gap-2 text-sm">
                          <Clock className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
                          <div className="flex-1">
                            <div className="font-medium">{task.task}</div>
                            <div className="text-xs text-muted-foreground">
                              {task.category} • {task.assignedTo || 'Unassigned'}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground text-sm">No tasks in progress.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {categoriesList.map(category => {
            const categoryCompleted = completedTasks.filter(t => t.category === category);
            const categoryInProgress = inProgressTasks.filter(t => t.category === category);
            
            return (
              <TabsContent key={category} value={category} className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Completed Tasks</CardTitle>
                      <CardDescription>Successfully completed items</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {categoryCompleted.length > 0 ? (
                        <ul className="space-y-2">
                          {categoryCompleted.map(task => (
                            <li key={task.id} className="flex items-start gap-2 text-sm">
                              <CheckCircle2 className="w-4 h-4 text-success mt-0.5 flex-shrink-0" />
                              <div className="flex-1">
                                <span>{task.task}</span>
                                <span className="text-xs text-muted-foreground ml-2">({task.category})</span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground">No completed tasks yet</p>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>In Progress</CardTitle>
                      <CardDescription>Currently active tasks</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {categoryInProgress.length > 0 ? (
                        <ul className="space-y-2">
                          {categoryInProgress.map(task => (
                            <li key={task.id} className="flex items-start gap-2 text-sm">
                              <Clock className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
                              <div className="flex-1">
                                <span>{task.task}</span>
                                <span className="text-xs text-muted-foreground ml-2">({task.category})</span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground">No tasks in progress</p>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            );
          })}
        </Tabs>

        {/* Visual Analytics */}
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Task Status by Category</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Visual breakdown of task progress across categories</CardDescription>
            </CardHeader>
            <CardContent className="px-2 sm:px-6">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Completed" fill="hsl(var(--success))" />
                  <Bar dataKey="In Progress" fill="hsl(var(--warning))" />
                  <Bar dataKey="Not Started" fill="hsl(var(--muted-foreground))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Task Distribution</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Total tasks per category</CardDescription>
            </CardHeader>
            <CardContent className="px-2 sm:px-6">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 12 }} />
                  <Legend
                    layout="horizontal"
                    align="center"
                    verticalAlign="bottom"
                    wrapperStyle={{ fontSize: 10, paddingTop: "10px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Reports;
