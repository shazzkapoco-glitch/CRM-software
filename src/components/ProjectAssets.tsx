import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ExternalLink, Plus, Trash2, Link as LinkIcon, RefreshCw } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";

interface Asset {
  id: number;
  name: string;
  url: string;
  client_id: number;
}

interface Client {
  id: string;
  name: string;
}

interface ProjectAssetsProps {
  isAdmin?: boolean;
  canDelete?: boolean;
  clientId?: string;
  clients?: Client[];
}

export const ProjectAssets = ({ isAdmin = false, canDelete = true, clientId, clients = [] }: ProjectAssetsProps) => {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", url: "" });
  const [selectedClientForAsset, setSelectedClientForAsset] = useState<string>("");
  const [loading, setLoading] = useState(false);
  
  const isAllClientsView = clientId === "all";
  // Simple in-memory cache across client switches { clientId -> { assets, fetchedAt } }
  const cacheRef = useRef(new Map<string, { assets: Asset[]; fetchedAt: number }>());
  const inflightRef = useRef<string | null>(null);
  const TTL_MS = 2 * 60 * 1000; // 2 minutes

  useEffect(() => {
    if (!clientId) return;
    // Instant show from cache if available
    const cached = cacheRef.current.get(clientId);
    if (cached) {
      setAssets(cached.assets);
    } else {
      setAssets([]);
    }
    // Background refresh if stale or missing
    const isStale = !cached || Date.now() - cached.fetchedAt > TTL_MS;
    if (isStale) {
      loadAssets(false);
    }
  }, [clientId]);

  const loadAssets = async (force: boolean = false) => {
    if (!clientId) return;
    // Avoid duplicate requests when switching quickly
    inflightRef.current = clientId;
    if (force) setLoading(true);
    try {
      let query = supabase
        .from('assets')
        .select('*')
        .order('created_at', { ascending: false });
      
      // If viewing "All Clients", load all assets, otherwise filter by client
      if (clientId !== "all") {
        query = query.eq('client_id', parseInt(clientId));
      }
      
      const { data, error } = await query;

      if (error) throw error;

      // Ignore if a newer clientId was selected during the fetch
      if (inflightRef.current !== clientId) return;

      const list = data || [];
      setAssets(list);
      cacheRef.current.set(clientId, { assets: list, fetchedAt: Date.now() });
    } catch (error) {
      console.error("Error loading assets:", error);
    } finally {
      if (force) setLoading(false);
    }
  };

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.url.trim()) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    // Determine which client ID to use
    const targetClientId = isAllClientsView ? selectedClientForAsset : clientId;
    
    if (!targetClientId) {
      toast({
        title: "Error",
        description: isAllClientsView ? "Please select a client" : "No client selected",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data, error } = await supabase
        .from('assets')
        .insert({
          client_id: parseInt(targetClientId),
          name: formData.name.trim(),
          url: formData.url.trim(),
        })
        .select()
        .single();

      if (error) throw error;

      setAssets([data, ...assets]);
      setFormData({ name: "", url: "" });
      setSelectedClientForAsset("");
      setOpen(false);
      toast({
        title: "Success",
        description: "Asset added successfully",
      });
    } catch (error) {
      console.error("Error adding asset:", error);
      toast({
        title: "Error",
        description: "Failed to add asset",
        variant: "destructive",
      });
    }
  };

  const handleDeleteAsset = async (id: number) => {
    try {
      const { error } = await supabase
        .from('assets')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setAssets(assets.filter(asset => asset.id !== id));
      toast({
        title: "Success",
        description: "Asset removed successfully",
      });
    } catch (error) {
      console.error("Error deleting asset:", error);
      toast({
        title: "Error",
        description: "Failed to remove asset",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="border-primary/20 shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2 leading-tight">
              <LinkIcon className="w-4 h-4 text-primary flex-shrink-0" />
              <span className="truncate">All Important Assets for Project</span>
            </CardTitle>
            <CardDescription className="text-[11px] sm:text-xs">
              Quick access to docs & resources
            </CardDescription>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              title="Refresh assets"
              onClick={() => loadAssets(true)}
              disabled={loading}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          {isAdmin && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1.5 h-7 text-xs self-start sm:self-auto">
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden xs:inline">Add</span>
                  <span className="xs:hidden">Add</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[95vw] sm:max-w-md p-4 sm:p-6">
                <DialogHeader>
                  <DialogTitle className="text-base sm:text-lg">Add New Asset</DialogTitle>
                  <DialogDescription className="text-xs sm:text-sm">
                    Add a link to a project document or resource
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddAsset} className="space-y-4 text-sm">
                  <div className="space-y-2">
                    <Label htmlFor="assetName" className="text-xs sm:text-sm">Asset Name</Label>
                    <Input
                      id="assetName"
                      placeholder="e.g., Project Documentation"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="h-9 text-xs sm:text-sm"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="assetUrl" className="text-xs sm:text-sm">URL</Label>
                    <Input
                      id="assetUrl"
                      type="url"
                      placeholder="https://..."
                      value={formData.url}
                      onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                      className="h-9 text-xs sm:text-sm"
                      required
                    />
                  </div>
                  {isAllClientsView && (
                    <div className="space-y-2">
                      <Label htmlFor="assetClient" className="text-xs sm:text-sm">Client</Label>
                      <Select
                        value={selectedClientForAsset}
                        onValueChange={setSelectedClientForAsset}
                        required
                      >
                        <SelectTrigger className="h-9 text-xs sm:text-sm">
                          <SelectValue placeholder="Select client for asset" />
                        </SelectTrigger>
                        <SelectContent>
                          {clients.map((client) => (
                            <SelectItem key={client.id} value={client.id.toString()}>
                              {client.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="flex gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setOpen(false);
                        setFormData({ name: "", url: "" });
                        setSelectedClientForAsset("");
                      }}
                      className="w-full sm:w-auto text-xs sm:text-sm h-9"
                    >
                      Cancel
                    </Button>
                    <Button type="submit" className="w-full sm:w-auto text-xs sm:text-sm h-9">Add Asset</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {assets.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
            {assets.map((asset) => (
              <div
                key={asset.id}
                className="group flex items-center justify-between p-2 rounded-md border border-border hover:border-primary/50 hover:bg-accent/5 transition-all duration-200"
              >
                <a
                  href={asset.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 flex-1 min-w-0"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  <span className="text-xs font-medium truncate group-hover:text-primary transition-colors">
                    {asset.name}
                  </span>
                </a>
                {isAdmin && canDelete && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteAsset(asset.id)}
                    className="opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity ml-1 h-6 w-6 p-0"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            {loading ? (
              <div className="flex flex-col items-center gap-3">
                <RefreshCw className="w-6 h-6 animate-spin opacity-40" />
                <p>Loading assets…</p>
              </div>
            ) : (
              <>
                <LinkIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>No assets added yet</p>
                <p className="text-sm mt-1">Click "Add Asset" to get started</p>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
