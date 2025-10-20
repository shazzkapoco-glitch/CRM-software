import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Share2, Copy, Check, Eye, Clock, Trash2, Link as LinkIcon,
  Calendar, Shield, MessageSquare, ExternalLink
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { format } from "date-fns";

interface ShareTaskDialogProps {
  taskId: number;
  taskTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface TaskShare {
  id: string;
  share_token: string;
  created_at: string;
  expires_at: string | null;
  is_active: boolean;
  view_count: number;
  last_viewed_at: string | null;
  custom_message: string | null;
  allow_comments: boolean;
}

export const ShareTaskDialog = ({ taskId, taskTitle, open, onOpenChange }: ShareTaskDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [existingShares, setExistingShares] = useState<TaskShare[]>([]);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  
  // Create share form
  const [expiryDays, setExpiryDays] = useState<string>("7");
  const [customMessage, setCustomMessage] = useState("");
  const [allowComments, setAllowComments] = useState(false);

  useEffect(() => {
    if (open) {
      loadExistingShares();
    }
  }, [open, taskId]);

  const loadExistingShares = async () => {
    try {
      const { data, error } = await supabase
        .from('task_shares')
        .select('*')
        .eq('task_id', taskId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setExistingShares(data || []);
    } catch (error) {
      console.error("Error loading shares:", error);
    }
  };

  const generateShareToken = (): string => {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let token = '';
    for (let i = 0; i < 12; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return token;
  };

  const createShare = async () => {
    try {
      setLoading(true);

      // Calculate expiration date
      let expiresAt = null;
      if (expiryDays !== "never") {
        const days = parseInt(expiryDays);
        const expiry = new Date();
        expiry.setDate(expiry.getDate() + days);
        expiresAt = expiry.toISOString();
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();

      const shareData = {
        task_id: taskId,
        share_token: generateShareToken(),
        created_by: user?.id,
        expires_at: expiresAt,
        is_active: true,
        custom_message: customMessage || null,
        allow_comments: allowComments,
      };

      const { error } = await supabase
        .from('task_shares')
        .insert([shareData]);

      if (error) throw error;

      toast.success("Share link created successfully!");
      
      // Reset form
      setExpiryDays("7");
      setCustomMessage("");
      setAllowComments(false);
      
      // Reload shares
      await loadExistingShares();
    } catch (error) {
      console.error("Error creating share:", error);
      toast.error("Failed to create share link");
    } finally {
      setLoading(false);
    }
  };

  const copyShareLink = (token: string) => {
    const shareUrl = `${window.location.origin}/shared/task/${token}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedToken(token);
    toast.success("Link copied to clipboard!");
    
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const revokeShare = async (shareId: string) => {
    try {
      const { error } = await supabase
        .from('task_shares')
        .update({ is_active: false })
        .eq('id', shareId);

      if (error) throw error;

      toast.success("Share link revoked");
      await loadExistingShares();
    } catch (error) {
      console.error("Error revoking share:", error);
      toast.error("Failed to revoke share link");
    }
  };

  const deleteShare = async (shareId: string) => {
    try {
      const { error } = await supabase
        .from('task_shares')
        .delete()
        .eq('id', shareId);

      if (error) throw error;

      toast.success("Share link deleted");
      await loadExistingShares();
    } catch (error) {
      console.error("Error deleting share:", error);
      toast.error("Failed to delete share link");
    }
  };

  const getShareUrl = (token: string) => {
    return `${window.location.origin}/shared/task/${token}`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-2xl lg:max-w-3xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <Share2 className="w-4 h-4 sm:w-5 sm:h-5" />
            Share Task
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Create a public shareable link for: <strong className="break-words">{taskTitle}</strong>
          </DialogDescription>
        </DialogHeader>

        <Separator className="my-4" />

        {/* Create New Share */}
        <div className="space-y-4">
          <h3 className="text-base sm:text-lg font-semibold">Create New Share Link</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {/* Expiration */}
            <div>
              <Label className="mb-2 flex items-center gap-2 text-xs sm:text-sm">
                <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                Expiration
              </Label>
              <Select value={expiryDays} onValueChange={setExpiryDays}>
                <SelectTrigger className="text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1" className="text-sm">1 day</SelectItem>
                  <SelectItem value="7" className="text-sm">7 days</SelectItem>
                  <SelectItem value="30" className="text-sm">30 days</SelectItem>
                  <SelectItem value="90" className="text-sm">90 days</SelectItem>
                  <SelectItem value="never" className="text-sm">Never expires</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Allow Comments */}
            <div className="flex items-end">
              <div className="flex items-center space-x-2">
                <Switch
                  id="allow-comments"
                  checked={allowComments}
                  onCheckedChange={setAllowComments}
                />
                <Label htmlFor="allow-comments" className="cursor-pointer flex items-center gap-2 text-xs sm:text-sm">
                  <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4" />
                  Allow Comments
                </Label>
              </div>
            </div>
          </div>

          {/* Custom Message */}
          <div>
            <Label className="mb-2 text-xs sm:text-sm">Custom Message (Optional)</Label>
            <Textarea
              placeholder="Add a note for people viewing this shared task..."
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              rows={3}
              className="text-sm resize-none"
            />
          </div>

          {/* Create Button */}
          <Button 
            onClick={createShare} 
            disabled={loading}
            className="w-full text-sm"
          >
            <LinkIcon className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
            {loading ? "Creating..." : "Create Share Link"}
          </Button>
        </div>

        <Separator className="my-6" />

        {/* Existing Shares */}
        <div className="space-y-4">
          <h3 className="text-base sm:text-lg font-semibold flex items-center gap-2">
            <Eye className="w-4 h-4 sm:w-5 sm:h-5" />
            Existing Shares ({existingShares.length})
          </h3>

          {existingShares.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Share2 className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">No share links created yet</p>
              <p className="text-xs sm:text-sm">Create your first share link above</p>
            </div>
          ) : (
            <div className="space-y-3">
              {existingShares.map((share) => {
                const shareUrl = getShareUrl(share.share_token);
                const isExpired = share.expires_at && new Date(share.expires_at) < new Date();
                const isActive = share.is_active && !isExpired;

                return (
                  <div
                    key={share.id}
                    className={`border rounded-lg p-3 sm:p-4 ${
                      !isActive ? 'opacity-60 bg-muted' : 'bg-card'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row items-start justify-between gap-3 mb-3">
                      <div className="flex-1 w-full">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <Badge variant={isActive ? "default" : "secondary"} className="text-xs">
                            {isActive ? "✅ Active" : isExpired ? "⏰ Expired" : "❌ Revoked"}
                          </Badge>
                          <Badge variant="outline" className="gap-1 text-xs">
                            <Eye className="w-3 h-3" />
                            {share.view_count} views
                          </Badge>
                        </div>
                        
                        {/* Share URL */}
                        <div className="flex items-center gap-2 bg-muted p-2 rounded text-xs sm:text-sm font-mono overflow-hidden">
                          <LinkIcon className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground flex-shrink-0" />
                          <span className="flex-1 truncate break-all">{shareUrl}</span>
                          {isActive && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => copyShareLink(share.share_token)}
                              className="flex-shrink-0 h-7 w-7 p-0"
                            >
                              {copiedToken === share.share_token ? (
                                <Check className="w-3 h-3 sm:w-4 sm:h-4 text-green-500" />
                              ) : (
                                <Copy className="w-3 h-3 sm:w-4 sm:h-4" />
                              )}
                            </Button>
                          )}
                        </div>

                        {/* Details */}
                        <div className="mt-3 text-xs sm:text-sm text-muted-foreground space-y-1">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3 h-3" />
                            Created: {format(new Date(share.created_at), 'MMM dd, yyyy')}
                          </div>
                          {share.expires_at && (
                            <div className="flex items-center gap-2">
                              <Clock className="w-3 h-3" />
                              Expires: {format(new Date(share.expires_at), 'MMM dd, yyyy')}
                            </div>
                          )}
                          {share.last_viewed_at && (
                            <div className="flex items-center gap-2">
                              <Eye className="w-3 h-3" />
                              Last viewed: {format(new Date(share.last_viewed_at), 'MMM dd, yyyy HH:mm')}
                            </div>
                          )}
                          {share.custom_message && (
                            <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-950 rounded text-blue-900 dark:text-blue-100 text-xs break-words">
                              💬 {share.custom_message}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2 w-full sm:w-auto sm:ml-4">
                        {isActive && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => window.open(shareUrl, '_blank')}
                              className="flex-1 sm:flex-none h-8"
                            >
                              <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => revokeShare(share.id)}
                            >
                              <Shield className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteShare(share.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
          <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2 flex items-center gap-2">
            <Shield className="w-4 h-4" />
            How Share Links Work
          </h4>
          <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1 list-disc list-inside">
            <li>Anyone with the link can view the task (no login required)</li>
            <li>They see live task status and all details</li>
            <li>View counts and analytics are tracked</li>
            <li>Links can be revoked or deleted anytime</li>
            <li>Expired links stop working automatically</li>
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
};
