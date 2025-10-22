import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface AddClientDialogProps {
  onAddClient: (client: { id: string; name: string }, includeRoadmap: boolean) => void;
}

export const AddClientDialog = ({ onAddClient }: AddClientDialogProps) => {
  const [open, setOpen] = useState(false);
  const [clientName, setClientName] = useState("");
  const [includeRoadmapTasks, setIncludeRoadmapTasks] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!clientName.trim()) {
      toast({
        title: "Error",
        description: "Please enter a client name",
        variant: "destructive",
      });
      return;
    }

    const clientId = clientName.toLowerCase().replace(/\s+/g, "-");

    onAddClient({
      id: clientId,
      name: clientName.trim(),
    }, includeRoadmapTasks);

    toast({
      title: "Success",
      description: includeRoadmapTasks
        ? `Client "${clientName}" has been added with 92 roadmap tasks`
        : `Client "${clientName}" has been added`,
    });

    setClientName("");
    setIncludeRoadmapTasks(true);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="default" size="sm" className="gap-1.5 h-7 text-xs px-2">
          <Plus className="w-3 h-3" />
          Add Client
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] w-[95vw] p-4 sm:p-6 max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg">Add New Client</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-3 text-sm">
          <div className="space-y-2">
            <Label htmlFor="clientName">Client Name</Label>
            <Input
              id="clientName"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Enter client name"
              autoFocus
            />
          </div>

          <div className="flex items-start space-x-3 rounded-lg border p-4 bg-muted/50">
            <Checkbox
              id="roadmapTasks"
              checked={includeRoadmapTasks}
              onCheckedChange={(checked) => setIncludeRoadmapTasks(checked as boolean)}
            />
            <div className="space-y-1 leading-none">
              <Label
                htmlFor="roadmapTasks"
                className="text-sm font-medium cursor-pointer"
              >
                Include One-Time Roadmap Tasks
              </Label>
              <p className="text-xs text-muted-foreground">
                Automatically add 92 pre-defined roadmap tasks to this client (recommended for new clients)
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" className="w-full sm:w-auto">Add Client</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
