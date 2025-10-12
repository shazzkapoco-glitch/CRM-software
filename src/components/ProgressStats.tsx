import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, Clock, TrendingUp, X, AlertTriangle } from "lucide-react";
import { Task } from "@/data/clients";
import { Progress } from "@/components/ui/progress";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from "recharts";
import { useState, useEffect } from "react";

interface ProgressStatsProps {
  tasks: Task[];
  clientName?: string;
}

export const ProgressStats = ({ tasks, clientName = "Project" }: ProgressStatsProps) => {
  const completed = tasks.filter(t => t.status === "Completed").length;
  const inProgress = tasks.filter(t => t.status === "In-progress").length;
  const notStarted = tasks.filter(t => t.status === "Not Started").length;
  const inReview = tasks.filter(t => t.status === "In Review").length;
  const missed = tasks.filter(t => {
    if (!t.dueDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [y, m, d] = t.dueDate.split('-').map(Number);
    const due = new Date(y, (m || 1) - 1, d || 1);
    return due < today && t.status !== "Completed";
  }).length;
  const total = tasks.length;
  const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  const [isHovered, setIsHovered] = useState(false);
  const [displayPercentage, setDisplayPercentage] = useState(completionPercentage);

  useEffect(() => {
    if (isHovered) {
      setDisplayPercentage(0);
      const duration = 1000;
      const steps = 50;
      const increment = completionPercentage / steps;
      const stepDuration = duration / steps;
      
      let currentStep = 0;
      const timer = setInterval(() => {
        currentStep++;
        if (currentStep <= steps) {
          setDisplayPercentage(Math.round(increment * currentStep));
        } else {
          setDisplayPercentage(completionPercentage);
          clearInterval(timer);
        }
      }, stepDuration);
      
      return () => clearInterval(timer);
    } else {
      setDisplayPercentage(completionPercentage);
    }
  }, [isHovered, completionPercentage]);

  const getEmoji = (percentage: number) => {
    if (percentage < 25) return { emoji: "😢", animation: "animate-crying" };
    if (percentage < 50) return { emoji: "😟", animation: "animate-worried" };
    if (percentage < 75) return { emoji: "😊", animation: "animate-happy" };
    return { emoji: "🤩", animation: "animate-excited" };
  };

  const stats = [
    {
      label: "Completed",
      value: completed,
      total: total,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      icon: CheckCircle2,
      gradient: "from-success/20 to-success/5",
      iconBg: "bg-gradient-to-br from-success to-success/80",
      textColor: "text-success-foreground",
      accentColor: "text-success",
      progressGradient: "from-success to-success/80"
    },
    {
      label: "In Progress", 
      value: inProgress,
      total: total,
      percentage: total > 0 ? Math.round((inProgress / total) * 100) : 0,
      icon: Clock,
      gradient: "from-warning/20 to-warning/5",
      iconBg: "bg-gradient-to-br from-warning to-warning/80",
      textColor: "text-warning-foreground",
      accentColor: "text-warning",
      progressGradient: "from-warning to-warning/80"
    },
    {
      label: "Not Started",
      value: notStarted,
      total: total,
      percentage: total > 0 ? Math.round((notStarted / total) * 100) : 0,
      icon: X,
      gradient: "from-muted/30 to-muted/10",
      iconBg: "bg-gradient-to-br from-muted-foreground/80 to-muted-foreground/60",
      textColor: "text-muted-foreground",
      accentColor: "text-muted-foreground",
      progressGradient: "from-muted-foreground/80 to-muted-foreground/60"
    },
    {
      label: "In Review",
      value: inReview,
      total: total,
      percentage: total > 0 ? Math.round((inReview / total) * 100) : 0,
      icon: TrendingUp,
      gradient: "from-info/20 to-info/5",
      iconBg: "bg-gradient-to-br from-info to-info/80",
      textColor: "text-info-foreground",
      accentColor: "text-info",
      progressGradient: "from-info to-info/80"
    },
    {
      label: "Missed",
      value: missed,
      total: total,
      percentage: total > 0 ? Math.round((missed / total) * 100) : 0,
      icon: AlertTriangle,
      gradient: "from-destructive/20 to-destructive/5",
      iconBg: "bg-gradient-to-br from-destructive to-destructive/80",
      textColor: "text-destructive-foreground",
      accentColor: "text-destructive",
      progressGradient: "from-destructive to-destructive/80"
    }
  ];

  return (
  <div className="mb-6 sm:mb-10">
      {/* Header Section */}
  <div className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-br from-primary via-accent to-primary p-4 sm:p-6 md:p-8 mb-4 sm:mb-6 shadow-xl">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjEiIHN0cm9rZS13aWR0aD0iMSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNncmlkKSIvPjwvc3ZnPg==')] opacity-30" />
        <div className="relative text-center">
          <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-extrabold text-white mb-1 sm:mb-2 drop-shadow-lg tracking-tight leading-tight px-2">
            {clientName} Project Progress
          </h2>
          <p className="text-white/90 text-xs sm:text-sm md:text-base font-medium max-w-2xl mx-auto px-2">
            Track your task completion across all categories
          </p>
        </div>
      </div>

      {/* Overall Progress Banner */}
      <div
        className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-br from-primary/10 via-accent/5 to-secondary/10 border border-border/50 backdrop-blur-sm mb-4 sm:mb-6 cursor-pointer transition-all duration-300 hover:shadow-xl hover:shadow-primary/10"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-accent/5 opacity-50" />
        <div className="relative p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-3 sm:mb-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 bg-gradient-to-br from-primary to-accent rounded-lg shadow-md">
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-semibold leading-tight">Overall Completion</h3>
                <p className="text-xs text-muted-foreground">{completed} of {total} tasks completed</p>
              </div>
            </div>
            <div className="text-right flex items-center gap-2 self-end sm:self-auto">
              <div className={`text-3xl sm:text-4xl transition-transform duration-300 hover:scale-110 ${getEmoji(completionPercentage).animation}`}>
                {getEmoji(completionPercentage).emoji}
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent leading-none">
                  {displayPercentage}%
                </div>
                <p className="text-xs text-muted-foreground">Complete</p>
              </div>
            </div>
          </div>
          <div className="relative h-2 sm:h-2.5 bg-muted/50 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary via-accent to-primary rounded-full transition-all duration-1000 ease-out shadow-sm"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.label}
              className={`group relative overflow-hidden border-border/50 bg-gradient-to-br ${stat.gradient} hover:shadow-lg transition-shadow duration-200 animate-fade-in`}
              style={{ animationDelay: `${index * 100}ms` }}
            >

              <CardContent className="relative p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-xl ${stat.iconBg} shadow-lg`}>
                    <Icon className={`w-5 h-5 ${stat.textColor}`} />
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-foreground">
                      {stat.value}
                    </div>
                    <div className={`text-sm font-medium ${stat.accentColor}`}>
                      {stat.percentage}%
                    </div>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-foreground">{stat.label}</h4>
                  </div>
                  
                  <div className="relative h-2 bg-muted/30 rounded-full overflow-hidden">
                    <div 
                      className={`h-full bg-gradient-to-r ${stat.progressGradient} rounded-full transition-all duration-1000 ease-out shadow-sm`}
                      style={{ 
                        width: `${stat.percentage}%`,
                        animationDelay: `${index * 200}ms`
                      }}
                    />
                  </div>
                  
                  <p className="text-xs text-muted-foreground">
                    {stat.value} of {stat.total} tasks
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
