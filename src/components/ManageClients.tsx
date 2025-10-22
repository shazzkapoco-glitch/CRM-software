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
import { Building, Plus, Trash2, Settings } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { ManageLookerStudio } from "./ManageLookerStudio";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Client {
  id: string;
  name: string;
  logo?: string;
  looker_studio_url?: string | null;
}

interface ManageClientsProps {
  clients: Client[];
  onAddClient: (name: string) => Promise<void>;
  onDeleteClient: (clientId: string) => void;
  currentClientId?: string;
  onRefresh?: () => void;
}

export function ManageClients({ clients, onAddClient, onDeleteClient, currentClientId, onRefresh }: ManageClientsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [deleteClientId, setDeleteClientId] = useState<string | null>(null);
  const [isAddingClient, setIsAddingClient] = useState(false);
  const [selectedClientForLooker, setSelectedClientForLooker] = useState<Client | null>(null);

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
      await onAddClient(newClientName);
      setNewClientName("");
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
            size="sm"
            className="w-full justify-start gap-2 h-auto py-2 px-3 font-normal hover:bg-accent"
          >
            <Building className="w-4 h-4" />
            <span>Manage Clients</span>
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[700px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Clients</DialogTitle>
            <DialogDescription>
              Add new clients, remove existing ones, or configure Looker Studio reports.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="clients" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="clients">Clients</TabsTrigger>
              <TabsTrigger value="looker">Looker Studio</TabsTrigger>
            </TabsList>

            <TabsContent value="clients" className="space-y-4">
              {/* Add New Client Form */}
              <form onSubmit={handleAddClient} className="space-y-4 py-4 border-b">
                <div className="space-y-2">
                  <Label htmlFor="clientName">Client Name</Label>
                  <Input
                    id="clientName"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    placeholder="Enter client name"
                    disabled={isAddingClient}
                  />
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
                          <Building className="w-4 h-4 text-muted-foreground" />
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
            </TabsContent>

            <TabsContent value="looker" className="space-y-4">
              <div className="space-y-4 py-4">
                {activeClients.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">
                    No clients available. Add a client first to configure Looker Studio reports.
                  </p>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label>Select Client</Label>
                      <div className="grid grid-cols-1 gap-2 max-h-[200px] overflow-y-auto">
                        {activeClients.map((client) => (
                          <Button
                            key={client.id}
                            variant={selectedClientForLooker?.id === client.id ? "default" : "outline"}
                            className="justify-start gap-2"
                            onClick={() => setSelectedClientForLooker(client)}
                          >
                            <Settings className="w-4 h-4" />
                            {client.name}
                            {client.looker_studio_url && (
                              <span className="ml-auto text-xs bg-green-500/10 text-green-600 px-2 py-0.5 rounded-full">
                                Configured
                              </span>
                            )}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {selectedClientForLooker && (
                      <ManageLookerStudio
                        clientId={selectedClientForLooker.id}
                        clientName={selectedClientForLooker.name}
                        currentUrl={selectedClientForLooker.looker_studio_url}
                        onUpdate={() => {
                          if (onRefresh) onRefresh();
                        }}
                      />
                    )}
                  </>
                )}
              </div>
            </TabsContent>
          </Tabs>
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
