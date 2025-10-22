import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, Circle } from "lucide-react";

interface StatusBadgeProps {
  status: "Completed" | "In-progress" | "In Review" | "Not Started";
}

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  const config = {
    "Completed": {
      variant: "default" as const,
      icon: CheckCircle2,
      className: "bg-success text-success-foreground hover:bg-success/90"
    },
    "In-progress": {
      variant: "default" as const,
      icon: Clock,
      className: "bg-warning text-warning-foreground hover:bg-warning/90"
    },
    "In Review": {
      variant: "default" as const,
      icon: CheckCircle2,
      className: "bg-info text-info-foreground hover:bg-info/90"
    },
    "Not Started": {
      variant: "default" as const,
      icon: Circle,
      className: "bg-destructive text-destructive-foreground hover:bg-destructive/90"
    }
  };

  const { icon: Icon, className } = config[status];

  return (
    <Badge variant="default" className={`${className} whitespace-nowrap`}>
      <Icon className="w-3 h-3 mr-1 flex-shrink-0" />
      <span className="whitespace-nowrap">{status}</span>
    </Badge>
  );
};
