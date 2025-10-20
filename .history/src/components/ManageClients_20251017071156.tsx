import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building, Plus, Trash2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface Client {
  id: string;
  name: string;
  logo?: string;
}

interface ManageClientsProps {
  clients: Client[];
  onAddClient: (name: string, logo?: string) => Promise<void>;
  onDeleteClient: (clientId: string) => void;
  currentClientId?: string;
}

export function ManageClients({ clients, onAddClient, onDeleteClient, currentClientId }: ManageClientsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientIcon, setNewClientIcon] = useState("");
  const [deleteClientId, setDeleteClientId] = useState<string | null>(null);
  const [isAddingClient, setIsAddingClient] = useState(false);

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName.trim()) {
      toast({
        title: "Error",
        description: "Please enter a client name",
        variant: "destructive",
      });
      return;
    }

    setIsAddingClient(true);
    try {
      await onAddClient(newClientName, newClientIcon || undefined);
      setNewClientName("");
      setNewClientIcon("");
      toast({
        title: "Success",
        description: "Client added successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add client",
        variant: "destructive",
      });
    } finally {
      setIsAddingClient(false);
    }
  };

  const handleDeleteClient = (clientId: string) => {
    // Prevent deleting "All Clients"
    if (clientId === 'all') {
      toast({
        title: "Cannot Delete",
        description: "Cannot delete 'All Clients' view",
        variant: "destructive",
      });
      return;
    }

    // Check if it's the currently selected client
    if (clientId === currentClientId) {
      toast({
        title: "Cannot Delete",
        description: "Cannot delete the currently selected client. Please switch to another client first.",
        variant: "destructive",
      });
      return;
    }

    setDeleteClientId(clientId);
  };

  const confirmDeleteClient = () => {
    if (deleteClientId) {
      onDeleteClient(deleteClientId);
      setDeleteClientId(null);
      toast({
        title: "Success",
        description: "Client deleted successfully",
      });
    }
  };

  const activeClients = clients.filter(c => c.id !== 'all');

  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button
            variant="ghost"
            className="w-full justify-start font-normal px-2 py-1.5 h-auto"
          >
            <Building className="w-4 h-4 mr-2" />
            Manage Clients
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[600px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Clients</DialogTitle>
            <DialogDescription>
              Add new clients or remove existing ones. You can organize your projects by client.
            </DialogDescription>
          </DialogHeader>

          {/* Add New Client Form */}
          <form onSubmit={handleAddClient} className="space-y-4 py-4 border-b">
            <div className="space-y-2">
              <Label htmlFor="clientName">New Client Name</Label>
              <Input
                id="clientName"
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                placeholder="Enter client name"
                disabled={isAddingClient}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clientIcon">Icon (Emoji - Optional)</Label>
              <div className="flex items-center gap-2">
                {newClientIcon && (
                  <span className="text-2xl">{newClientIcon}</span>
                )}
                <Input
                  id="clientIcon"
                  value={newClientIcon}
                  onChange={(e) => setNewClientIcon(e.target.value)}
                  placeholder="Paste emoji here (e.g., 🏢 🏭 🏪 💼)"
                  maxLength={4}
                  disabled={isAddingClient}
                  className="flex-1"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Paste any emoji to display before the client name. Leave empty for default icon.
              </p>
            </div>
            <Button type="submit" disabled={isAddingClient} className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              {isAddingClient ? "Adding..." : "Add Client"}
            </Button>
          </form>

          {/* Existing Clients List */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Existing Clients ({activeClients.length})</h4>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {activeClients.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  No clients yet. Add your first client above.
                </p>
              ) : (
                activeClients.map((client) => (
                  <div
                    key={client.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {client.logo && client.logo.trim() ? (
                        <span className="text-lg">{client.logo}</span>
                      ) : (
                        <Building className="w-4 h-4 text-muted-foreground" />
                      )}
                      <span className="font-medium">{client.name}</span>
                      {client.id === currentClientId && (
                        <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                          Current
                        </span>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteClient(client.id)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20"
                      disabled={client.id === currentClientId}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteClientId !== null} onOpenChange={(open) => !open && setDeleteClientId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this client and all associated tasks. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteClient}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              Delete Client
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
