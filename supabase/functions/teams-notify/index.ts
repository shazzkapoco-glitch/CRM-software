// Supabase Edge Function to securely send MS Teams notifications
// This keeps the webhook URL secret on the server-side

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const TEAMS_WEBHOOK_URL = Deno.env.get("TEAMS_WEBHOOK_URL");

interface TaskNotificationRequest {
  type: "task_created" | "task_updated" | "task_completed";
  data: {
    taskName: string;
    description?: string;
    assignedTo?: string;
    clientName?: string;
    category?: string;
    status?: string;
    dueDate?: string;
    createdBy?: string;
    field?: string;
    oldValue?: string;
    newValue?: string;
    updatedBy?: string;
    completedBy?: string;
  };
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Verify webhook URL is configured
    if (!TEAMS_WEBHOOK_URL) {
      throw new Error("TEAMS_WEBHOOK_URL environment variable is not set");
    }

    // Parse request body
    const { type, data }: TaskNotificationRequest = await req.json();

    // Build message based on notification type
    let message: any;

    switch (type) {
      case "task_created":
        message = {
          text: `🎯 **New Task Created**\n\n**Task Name:** ${data.taskName}\n**Description:** ${data.description || "No description provided"}\n**Assigned To:** ${data.assignedTo}\n**Client:** ${data.clientName}\n**Category:** ${data.category}\n**Status:** ${data.status}\n**Due Date:** ${data.dueDate || "Not set"}\n**Created By:** ${data.createdBy}\n**Time:** ${new Date().toLocaleString()}`,
          taskName: data.taskName,
          description: data.description || "No description provided",
          assignedTo: data.assignedTo,
          clientName: data.clientName,
          category: data.category,
          status: data.status,
          dueDate: data.dueDate || "Not set",
          createdBy: data.createdBy,
        };
        break;

      case "task_updated":
        message = {
          title: "📝 Task Updated",
          taskName: data.taskName,
          field: data.field,
          oldValue: data.oldValue,
          newValue: data.newValue,
          updatedBy: data.updatedBy,
          timestamp: new Date().toLocaleString(),
        };
        break;

      case "task_completed":
        message = {
          title: "✅ Task Completed",
          taskName: data.taskName,
          assignedTo: data.assignedTo,
          completedBy: data.completedBy,
          clientName: data.clientName,
          timestamp: new Date().toLocaleString(),
        };
        break;

      default:
        throw new Error(`Unknown notification type: ${type}`);
    }

    // Send to MS Teams webhook
    const response = await fetch(TEAMS_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(message),
    });

    if (!response.ok) {
      throw new Error(`Teams API error: ${response.statusText}`);
    }

    return new Response(
      JSON.stringify({ success: true, message: "Notification sent successfully" }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error sending Teams notification:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});