import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/lib/supabase";
import { toast } from "@/hooks/use-toast";
import { Save, ExternalLink, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ManageLookerStudioProps {
  clientId: string;
  clientName: string;
  currentUrl?: string | null;
  onUpdate: () => void;
}

export const ManageLookerStudio = ({ clientId, clientName, currentUrl, onUpdate }: ManageLookerStudioProps) => {
  const [lookerUrl, setLookerUrl] = useState(currentUrl || "");
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    if (!lookerUrl.trim()) {
      toast({
        title: "Error",
        description: "Please enter a valid Looker Studio URL",
        variant: "destructive",
      });
      return;
    }

    // Validate URL format
    try {
      new URL(lookerUrl);
    } catch {
      toast({
        title: "Error",
        description: "Please enter a valid URL",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      // Convert clientId to number for database query
      const numericClientId = parseInt(clientId, 10);
      
      console.log("Saving Looker Studio URL:", {
        clientId: numericClientId,
        url: lookerUrl
      });
      
      const { data, error } = await supabase
        .from("clients")
        .update({ looker_studio_url: lookerUrl })
        .eq("id", numericClientId)
        .select();

      console.log("Update result:", { data, error });

      if (error) {
        console.error("Database error:", error);
        throw error;
      }

      toast({
        title: "Success",
        description: "Looker Studio URL saved successfully",
      });

      onUpdate();
    } catch (error) {
      console.error("Error saving Looker Studio URL:", error);
      toast({
        title: "Error",
        description: `Failed to save: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemove = async () => {
    setIsLoading(true);

    try {
      // Convert clientId to number for database query
      const numericClientId = parseInt(clientId, 10);
      
      const { error } = await supabase
        .from("clients")
        .update({ looker_studio_url: null })
        .eq("id", numericClientId);

      if (error) throw error;

      setLookerUrl("");
      toast({
        title: "Success",
        description: "Looker Studio URL removed successfully",
      });

      onUpdate();
    } catch (error) {
      console.error("Error removing Looker Studio URL:", error);
      toast({
        title: "Error",
        description: "Failed to remove Looker Studio URL",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ExternalLink className="w-5 h-5" />
          Looker Studio Report
        </CardTitle>
        <CardDescription>
          Manage embedded Looker Studio report for {clientName}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="looker-url">Looker Studio Embed URL</Label>
          <Input
            id="looker-url"
            type="url"
            placeholder="https://lookerstudio.google.com/embed/reporting/..."
            value={lookerUrl}
            onChange={(e) => setLookerUrl(e.target.value)}
            disabled={isLoading}
          />
          <p className="text-xs text-muted-foreground">
            To get the embed URL: Open your Looker Studio report → Click Share → Click Embed → Copy the URL from the iframe src attribute
          </p>
        </div>

        <div className="flex gap-2">
          <Button 
            onClick={handleSave} 
            disabled={isLoading || !lookerUrl.trim()}
            className="gap-2"
          >
            <Save className="w-4 h-4" />
            Save URL
          </Button>

          {currentUrl && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button 
                  variant="destructive" 
                  disabled={isLoading}
                  className="gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Remove
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remove Looker Studio URL?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will remove the embedded Looker Studio report from the Reports page. 
                    You can always add it back later.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleRemove}>Remove</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        {currentUrl && (
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <p className="text-xs font-medium mb-1">Current URL:</p>
            <p className="text-xs text-muted-foreground break-all">{currentUrl}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
