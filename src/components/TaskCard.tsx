import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "./StatusBadge";
import { Clock } from "lucide-react";
import { Task } from "@/data/clients";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface TaskCardProps {
  task: Task;
  onStatusChange?: (id: number, status: Task["status"]) => void;
}

export const TaskCard = ({ task, onStatusChange }: TaskCardProps) => {
  return (
    <Card className="hover:shadow-lg transition-all duration-300 border-2 border-black/20 hover:border-primary/50 bg-gradient-to-br from-card to-secondary/20">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-md border border-primary/20">
                #{task.id}
              </span>
              <StatusBadge status={task.status} />
            </div>
            <CardTitle className="text-lg leading-tight text-foreground">{task.task}</CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <CardDescription className="text-sm leading-relaxed">
          {task.description}
        </CardDescription>
        
        {onStatusChange && (
          <div className="space-y-2 pt-2 border-t border-border">
            <Label className="text-xs text-muted-foreground">Change Status</Label>
            <Select
              value={task.status}
              onValueChange={(value: Task["status"]) => onStatusChange(task.id, value)}
            >
              <SelectTrigger className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Not Started">Not Started</SelectItem>
                <SelectItem value="In-progress">In-progress</SelectItem>
                <SelectItem value="In Review">In Review</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2 border-t border-border">
          <Clock className="w-4 h-4" />
          <span>{typeof task.estimatedDuration === 'number' ? `${task.estimatedDuration} ${task.estimatedDuration === 1 ? 'day' : 'days'}` : task.estimatedDuration}</span>
        </div>
      </CardContent>
    </Card>
  );
};
