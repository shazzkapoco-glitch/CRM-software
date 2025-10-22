import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { 
  FileText, User, Clock, Tag, Briefcase, Calendar, 
  Eye, Shield, AlertCircle, ExternalLink, MessageSquare, Send
} from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

interface SharedTaskData {
  task_id: number;
  task_title: string;
  task_description: string;
  task_status: string;
  task_category: string;
  assigned_to: string | null;
  estimated_duration: string;
  created_date: string;
  due_date: string | null;
  client_name: string | null;
  share_created_at: string;
  share_expires_at: string | null;
  share_custom_message: string | null;
  share_allow_comments: boolean;
}

export const PublicTaskView = () => {
  const { token } = useParams<{ token: string }>();
  const [task, setTask] = useState<SharedTaskData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commenterName, setCommenterName] = useState("");
  const [commentMessage, setCommentMessage] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (token) {
      loadSharedTask();
      recordView();
    }
  }, [token]);

  const loadSharedTask = async () => {
    try {
      setLoading(true);
      setError(null);

      // Call the helper function from database
      const { data, error: fetchError } = await supabase
        .rpc('get_shared_task', { token });

      if (fetchError) throw fetchError;

      if (!data || data.length === 0) {
        setError("This share link is invalid, expired, or has been revoked.");
        return;
      }

      setTask(data[0]);
    } catch (err) {
      console.error("Error loading shared task:", err);
      setError("Failed to load task. Please check the link and try again.");
    } finally {
      setLoading(false);
    }
  };

  const recordView = async () => {
    try {
      // Get share ID from token
      const { data: shareData } = await supabase
        .from('task_shares')
        .select('id')
        .eq('share_token', token)
        .eq('is_active', true)
        .single();

      if (!shareData) return;

      // Record the view
      await supabase
        .from('task_share_views')
        .insert([{
          share_id: shareData.id,
          ip_address: null, // Could be populated from server
          user_agent: navigator.userAgent,
          referrer: document.referrer || null,
        }]);
    } catch (error) {
      console.error("Error recording view:", error);
      // Don't show error to user, this is background tracking
    }
  };

  const handleSubmitComment = async () => {
    if (!commenterName.trim() || !commentMessage.trim()) {
      toast.error("Please enter both your name and message");
      return;
    }

    if (!task) return;

    try {
      setSubmittingComment(true);

      // Add comment to the task
      const commentText = `[Public Comment from ${commenterName}]\n${commentMessage}`;
      
      const { error } = await supabase
        .from('tasks')
        .update({
          comments: task.task_description 
            ? `${task.task_description}\n\n${commentText}` 
            : commentText
        })
        .eq('id', task.task_id);

      if (error) throw error;

      toast.success("Comment submitted successfully!");
      setCommenterName("");
      setCommentMessage("");
    } catch (error) {
      console.error("Error submitting comment:", error);
      toast.error("Failed to submit comment. Please try again.");
    } finally {
      setSubmittingComment(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed': return 'bg-green-500';
      case 'In-progress': return 'bg-blue-500';
      case 'In Review': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusEmoji = (status: string) => {
    switch (status) {
      case 'Completed': return '✅';
      case 'In-progress': return '🔄';
      case 'In Review': return '👀';
      default: return '⏸️';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <Card className="w-full max-w-2xl mx-4">
          <CardContent className="p-12 text-center">
            <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-lg text-muted-foreground">Loading shared task...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-100 dark:from-gray-900 dark:to-gray-800 p-4">
        <Card className="w-full max-w-2xl">
          <CardContent className="p-12 text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Link Not Available</h2>
            <p className="text-muted-foreground mb-6">
              {error || "This share link is no longer available."}
            </p>
            <div className="text-sm text-muted-foreground">
              <p>Possible reasons:</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>The link has expired</li>
                <li>The link has been revoked</li>
                <li>The task has been deleted</li>
                <li>The link is invalid</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isExpired = task.share_expires_at && new Date(task.share_expires_at) < new Date();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-white dark:bg-gray-800 px-4 py-2 rounded-full shadow-sm mb-4">
            <Eye className="w-4 h-4 text-blue-500" />
            <span className="text-sm font-medium">Shared Task View</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Task Preview</h1>
          <p className="text-muted-foreground">Read-only public view</p>
        </div>

        {/* Custom Message */}
        {task.share_custom_message && (
          <Card className="mb-6 border-blue-200 bg-blue-50 dark:bg-blue-950">
            <CardContent className="p-4">
              <div className="flex gap-3">
                <div className="text-2xl">💬</div>
                <div>
                  <p className="font-semibold text-blue-900 dark:text-blue-100">Message from Task Collaborator:</p>
                  <p className="text-blue-800 dark:text-blue-200 mt-1">{task.share_custom_message}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Task Card */}
        <Card className="shadow-xl">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-2xl mb-2">
                  Task #{task.task_id}: {task.task_title}
                </CardTitle>
                <CardDescription className="text-base">
                  Live task status and details
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Status Section */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Status</p>
                <Badge className={`${getStatusColor(task.task_status)} text-white`}>
                  {getStatusEmoji(task.task_status)} {task.task_status}
                </Badge>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Category</p>
                <Badge variant="outline">
                  <Tag className="w-3 h-3 mr-1" />
                  {task.task_category}
                </Badge>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Duration</p>
                <div className="flex items-center gap-1 text-sm">
                  <Clock className="w-4 h-4" />
                  {task.estimated_duration}
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Created</p>
                <div className="flex items-center gap-1 text-sm">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(task.created_date), 'MMM dd, yyyy')}
                </div>
              </div>
            </div>

            <Separator />

            {/* Assignment Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <p className="text-sm font-medium">Assigned To</p>
                </div>
                <p className="text-sm bg-muted p-3 rounded-lg">
                  {task.assigned_to || 'Unassigned'}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Briefcase className="w-4 h-4 text-muted-foreground" />
                  <p className="text-sm font-medium">Client</p>
                </div>
                <p className="text-sm bg-muted p-3 rounded-lg">
                  {task.client_name || 'No client assigned'}
                </p>
              </div>
            </div>

            {/* Due Date */}
            {task.due_date && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <p className="text-sm font-medium">Due Date</p>
                </div>
                <p className="text-sm bg-muted p-3 rounded-lg">
                  {format(new Date(task.due_date), 'MMMM dd, yyyy')}
                </p>
              </div>
            )}

            <Separator />

            {/* Description */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-5 h-5 text-muted-foreground" />
                <h3 className="font-semibold text-lg">Description</h3>
              </div>
              <div className="bg-muted p-4 rounded-lg whitespace-pre-wrap text-sm">
                {task.task_description || 'No description provided'}
              </div>
            </div>

            <Separator />

            {/* Share Info */}
            <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-blue-500" />
                <h4 className="font-semibold text-sm">Share Information</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-muted-foreground">
                <div>
                  <span className="font-medium">Shared on:</span>{' '}
                  {format(new Date(task.share_created_at), 'MMM dd, yyyy')}
                </div>
                {task.share_expires_at && (
                  <div>
                    <span className="font-medium">Expires:</span>{' '}
                    {format(new Date(task.share_expires_at), 'MMM dd, yyyy')}
                    {isExpired && <Badge variant="destructive" className="ml-2">Expired</Badge>}
                  </div>
                )}
              </div>
            </div>

            {/* Public Comment Section */}
            {task.share_allow_comments && (
              <>
                <Separator />
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950 p-6 rounded-lg border border-green-200 dark:border-green-800">
                  <div className="flex items-center gap-2 mb-4">
                    <MessageSquare className="w-5 h-5 text-green-600" />
                    <h3 className="font-semibold text-lg">Add Your Comment</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Share your thoughts or feedback about this task. Your comment will be visible to the task collaborators.
                  </p>
                  
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="commenterName" className="text-sm font-medium">
                        Your Name <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="commenterName"
                        placeholder="Enter your name"
                        value={commenterName}
                        onChange={(e) => setCommenterName(e.target.value)}
                        className="mt-1.5"
                        disabled={submittingComment}
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="commentMessage" className="text-sm font-medium">
                        Your Comment <span className="text-red-500">*</span>
                      </Label>
                      <Textarea
                        id="commentMessage"
                        placeholder="Write your comment here..."
                        value={commentMessage}
                        onChange={(e) => setCommentMessage(e.target.value)}
                        className="mt-1.5 min-h-[100px]"
                        disabled={submittingComment}
                      />
                    </div>
                    
                    <Button
                      onClick={handleSubmitComment}
                      disabled={submittingComment || !commenterName.trim() || !commentMessage.trim()}
                      className="w-full sm:w-auto"
                    >
                      <Send className="w-4 h-4 mr-2" />
                      {submittingComment ? "Submitting..." : "Submit Comment"}
                    </Button>
                  </div>
                </div>
              </>
            )}

            {/* CTA to access full CRM */}
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white p-6 rounded-lg text-center">
              <h3 className="text-xl font-bold mb-2">Want full access?</h3>
              <p className="mb-4 opacity-90">
                Login to the CRM to manage tasks, create new ones, and collaborate with your team.
              </p>
              <Button 
                variant="secondary" 
                size="lg"
                onClick={() => window.location.href = '/'}
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Access Full CRM
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-8 text-sm text-muted-foreground">
          <p>This is a read-only public view of a shared task.</p>
          <p className="mt-1">Task data is updated in real-time from the CRM system.</p>
        </div>
      </div>
    </div>
  );
};
