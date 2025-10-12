// MS Teams Notification Service
// Sends notifications to MS Teams via secure Supabase Edge Function

import { supabase } from "./supabase";

// Supabase Edge Function URL
const EDGE_FUNCTION_URL = `https://wuvszmuvxmaxtkmacboe.supabase.co/functions/v1/teams-notify`;

export interface TaskNotification {
  taskName: string;
  description?: string;
  assignedTo: string;
  clientName: string;
  category: string;
  status: string;
  dueDate?: string;
  createdBy: string;
}

/**
 * Send task creation notification to MS Teams
 */
export async function notifyTeamsTaskCreated(task: TaskNotification): Promise<boolean> {
  try {
    const { data: { session } } = await supabase.auth.getSession();

    const response = await fetch(EDGE_FUNCTION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session?.access_token || ''}`,
      },
      body: JSON.stringify({
        type: "task_created",
        data: {
          taskName: task.taskName,
          description: task.description,
          assignedTo: task.assignedTo,
          clientName: task.clientName,
          category: task.category,
          status: task.status,
          dueDate: task.dueDate,
          createdBy: task.createdBy,
        },
      }),
    });

    if (!response.ok) {
      console.error("Failed to send Teams notification:", response.statusText);
      return false;
    }

    console.log("Teams notification sent successfully");
    return true;
  } catch (error) {
    console.error("Error sending Teams notification:", error);
    return false;
  }
}

/**
 * Send task update notification to MS Teams
 */
export async function notifyTeamsTaskUpdated(
  taskName: string,
  field: string,
  oldValue: string,
  newValue: string,
  updatedBy: string
): Promise<boolean> {
  try {
    const { data: { session } } = await supabase.auth.getSession();

    const response = await fetch(EDGE_FUNCTION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session?.access_token || ''}`,
      },
      body: JSON.stringify({
        type: "task_updated",
        data: {
          taskName,
          field,
          oldValue,
          newValue,
          updatedBy,
        },
      }),
    });

    if (!response.ok) {
      console.error("Failed to send Teams update notification:", response.statusText);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error sending Teams update notification:", error);
    return false;
  }
}

/**
 * Send task completion notification to MS Teams
 */
export async function notifyTeamsTaskCompleted(
  taskName: string,
  assignedTo: string,
  completedBy: string,
  clientName: string
): Promise<boolean> {
  try {
    const { data: { session } } = await supabase.auth.getSession();

    const response = await fetch(EDGE_FUNCTION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session?.access_token || ''}`,
      },
      body: JSON.stringify({
        type: "task_completed",
        data: {
          taskName,
          assignedTo,
          completedBy,
          clientName,
        },
      }),
    });

    if (!response.ok) {
      console.error("Failed to send Teams completion notification:", response.statusText);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error sending Teams completion notification:", error);
    return false;
  }
}
